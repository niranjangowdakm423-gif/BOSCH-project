#!/usr/bin/env python3
"""
Configure 2026 Hackathon - FastAPI & Condense (Apache Kafka) Streaming Backend
Consumes streams from Condense (`ev-processed`, `ev-alerts`, `ev-telemetry`, `charger-status`),
computes the 4 EV Battery & Charging Intelligence Modules in real time,
and broadcasts updates to the React dashboard via WebSockets (`/ws`).
"""

import asyncio
import collections
import json
import logging
import os
import sys
import threading
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional, Set

from confluent_kafka import Consumer, KafkaError, KafkaException, Producer
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# Import shared simulator & routes
SIM_DIR = Path(__file__).resolve().parent.parent / "simulator"
if str(SIM_DIR) not in sys.path:
    sys.path.insert(0, str(SIM_DIR))

from intelligence_engine import EVIntelligenceEngine  # noqa: E402
from routes_data import ROUTES, build_world_route  # noqa: E402
from simulate_ev import EVRouteSimulator, build_kafka_config  # noqa: E402

load_dotenv(Path(__file__).resolve().parent / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | [CONDENSE-BACKEND] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("bosch_ev_backend")


class TriggerRequest(BaseModel):
    trigger: str
    route_id: Optional[str] = None
    eco_speed_cap: Optional[float] = None
    eco_ac_cap: Optional[float] = None


class WorldRouteRequest(BaseModel):
    origin_query: Optional[str] = None
    destination_query: Optional[str] = None
    origin_lat: Optional[float] = None
    origin_lon: Optional[float] = None
    dest_lat: Optional[float] = None
    dest_lon: Optional[float] = None
    start_soc: float = 65.0


class WebSocketHub:
    """Manages active WebSocket connections for `/ws` real-time telemetry broadcasts."""

    def __init__(self) -> None:
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info("WebSocket client connected (%d active)", len(self.active_connections))

    def disconnect(self, websocket: WebSocket) -> None:
        self.active_connections.discard(websocket)
        logger.info("WebSocket client disconnected (%d active)", len(self.active_connections))

    async def broadcast_json(self, payload: Dict[str, Any]) -> None:
        if not self.active_connections:
            return
        dead: List[WebSocket] = []
        message_text = json.dumps(payload)
        for ws in list(self.active_connections):
            try:
                await ws.send_text(message_text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.active_connections.discard(ws)


class CondenseStreamManager:
    """
    Manages Condense (Apache Kafka) Consumer & Producer threads for topics:
    - ev-telemetry
    - charger-status
    - ev-processed
    - ev-alerts
    With built-in live simulation continuity when running standalone.
    """

    def __init__(self) -> None:
        self.engine = EVIntelligenceEngine()
        self.embedded_sim = EVRouteSimulator(
            route_id=os.getenv("DEFAULT_ROUTE", "nandi_hills"),
            vehicle_id=os.getenv("VEHICLE_ID", "BOSCH-EV-2026-01"),
            interval_sec=1.5,
        )
        self.ws_hub = WebSocketHub()

        self.topic_telemetry = os.getenv("KAFKA_TOPIC_TELEMETRY", "ev-telemetry")
        self.topic_charger = os.getenv("KAFKA_TOPIC_CHARGER", "charger-status")
        self.topic_processed = os.getenv("KAFKA_TOPIC_PROCESSED", "ev-processed")
        self.topic_alerts = os.getenv("KAFKA_TOPIC_ALERTS", "ev-alerts")
        self.topic_maintenance = os.getenv("KAFKA_TOPIC_MAINTENANCE", "charger-maintenance")

        self.bootstrap_servers = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
        self.security_protocol = os.getenv("KAFKA_SECURITY_PROTOCOL", "SASL_SSL")
        self.consumer_group = os.getenv("KAFKA_CONSUMER_GROUP", "bosch-ev-intelligence-group-2026")

        self.latest_state: Optional[Dict[str, Any]] = None
        self.alert_feed: Deque[Dict[str, Any]] = collections.deque(maxlen=40)
        self.telemetry_history: Deque[Dict[str, Any]] = collections.deque(maxlen=60)
        self.pending_ext_commands: Deque[Dict[str, Any]] = collections.deque(maxlen=25)

        self.last_external_ingest_ts: float = 0.0
        self.kafka_broker_online: bool = False
        self.stream_Counters: Dict[str, int] = {
            self.topic_telemetry: 0,
            self.topic_charger: 0,
            self.topic_processed: 0,
            self.topic_alerts: 0,
            self.topic_maintenance: 0,
        }
        self.last_topic_payloads: Dict[str, Any] = {}
        self.running = True
        self.paused = False

        self.producer: Optional[Producer] = None
        self.consumer: Optional[Consumer] = None
        self._init_kafka_clients()

        # Generate initial frame immediately
        step_data = self.embedded_sim.step()
        self.process_raw_event(step_data["telemetry"], step_data["chargers"], source="condense-init")

    def _init_kafka_clients(self) -> None:
        base_conf = build_kafka_config()
        try:
            self.producer = Producer(base_conf)
        except KafkaException as exc:
            logger.warning("Kafka producer init warning: %s", exc)
            self.producer = None

        consumer_conf = dict(base_conf)
        consumer_conf.update({
            "group.id": self.consumer_group,
            "auto.offset.reset": "latest",
            "enable.auto.commit": True,
            "session.timeout.ms": 6000,
        })
        consumer_conf.pop("linger.ms", None)
        consumer_conf.pop("message.timeout.ms", None)

        try:
            self.consumer = Consumer(consumer_conf)
            self.consumer.subscribe([
                self.topic_processed,
                self.topic_alerts,
                self.topic_telemetry,
                self.topic_charger,
                self.topic_maintenance,
            ])
            logger.info(
                "Subscribed Confluent Kafka Consumer to [%s, %s, %s, %s, %s] on %s (%s)",
                self.topic_processed,
                self.topic_alerts,
                self.topic_telemetry,
                self.topic_charger,
                self.topic_maintenance,
                self.bootstrap_servers,
                self.security_protocol,
            )
        except Exception as exc:
            logger.warning("Kafka consumer subscription warning: %s", exc)
            self.consumer = None

    def _delivery_cb(self, err: Optional[KafkaError], msg: Any) -> None:
        if err is None:
            self.kafka_broker_online = True
        else:
            self.kafka_broker_online = False

    def _publish_processed_to_kafka(
        self,
        processed_frame: Dict[str, Any],
        alerts: List[Dict[str, Any]],
    ) -> None:
        if not self.producer:
            return
        try:
            vehicle_key = processed_frame["vehicle_id"].encode("utf-8")
            compact_processed = {
                "timestamp": processed_frame["timestamp"],
                "vehicle_id": processed_frame["vehicle_id"],
                "telemetry": processed_frame["telemetry"],
                "modules": processed_frame["modules"],
            }
            self.producer.produce(
                topic=self.topic_processed,
                key=vehicle_key,
                value=json.dumps(compact_processed).encode("utf-8"),
                callback=self._delivery_cb,
            )
            for alt in alerts:
                self.producer.produce(
                    topic=self.topic_alerts,
                    key=vehicle_key,
                    value=json.dumps(alt).encode("utf-8"),
                    callback=self._delivery_cb,
                )
            maint_payload = processed_frame["modules"].get("module_5_predictive_maintenance")
            if maint_payload:
                self.producer.produce(
                    topic=self.topic_maintenance,
                    key=vehicle_key,
                    value=json.dumps({
                        "timestamp": processed_frame["timestamp"],
                        "fleet_status": maint_payload["fleet_status"],
                        "avg_risk_score": maint_payload["avg_risk_score"],
                        "stations": [
                            {
                                "charger_id": st["charger_id"],
                                "name": st["name"],
                                "health_risk_score": st["health_risk_score"],
                                "health_status": st["health_status"],
                                "is_anomaly": st["is_anomaly"],
                                "recommended_actions": st["recommended_actions"],
                            }
                            for st in maint_payload.get("stations", [])
                        ],
                    }).encode("utf-8"),
                    callback=self._delivery_cb,
                )
            self.producer.poll(0)
        except Exception:
            pass

    def process_raw_event(
        self,
        telemetry: Dict[str, Any],
        chargers: Optional[List[Dict[str, Any]]] = None,
        source: str = "condense-stream",
    ) -> Dict[str, Any]:
        t_route_id = telemetry.get("route_id", self.embedded_sim.route_id)
        if chargers is None or any(c.get("route_id", t_route_id) != t_route_id for c in chargers):
            if t_route_id == self.embedded_sim.route_id:
                chargers = self.embedded_sim.chargers
            else:
                chargers = ROUTES.get(t_route_id, ROUTES["nandi_hills"])["chargers"]

        processed_frame, new_alerts = self.engine.evaluate_all(telemetry, chargers)

        # Update counters and latest topic snapshots for Condense Pipeline Monitor
        self.stream_Counters[self.topic_telemetry] += 1
        self.stream_Counters[self.topic_charger] += len(chargers)
        self.stream_Counters[self.topic_processed] += 1
        self.stream_Counters[self.topic_alerts] += len(new_alerts)
        self.stream_Counters[self.topic_maintenance] += 1

        self.last_topic_payloads[self.topic_telemetry] = telemetry
        self.last_topic_payloads[self.topic_charger] = chargers[0] if chargers else {}
        m5 = processed_frame["modules"]["module_5_predictive_maintenance"]
        self.last_topic_payloads[self.topic_maintenance] = {
            "timestamp": processed_frame["timestamp"],
            "fleet_status": m5["fleet_status"],
            "avg_risk_score": m5["avg_risk_score"],
            "healthy_count": m5["healthy_count"],
            "warning_count": m5["warning_count"],
            "critical_count": m5["critical_count"],
        }
        self.last_topic_payloads[self.topic_processed] = {
            "vehicle_id": processed_frame["vehicle_id"],
            "timestamp": processed_frame["timestamp"],
            "m1_status": processed_frame["modules"]["module_1_range"]["status_code"],
            "m1_required_soc_pct": processed_frame["modules"]["module_1_range"]["required_soc_pct"],
            "m2_reroute_status": processed_frame["modules"]["module_2_rerouter"]["reroute_status"],
            "m3_thermal_state": processed_frame["modules"]["module_3_thermal"]["thermal_state"],
            "m4_eco_speed_cap_kmh": processed_frame["modules"]["module_4_eco_coach"]["recommended_max_speed_kmh"],
            "m5_fleet_status": m5["fleet_status"],
            "m5_avg_risk_score": m5["avg_risk_score"],
        }
        if new_alerts:
            self.last_topic_payloads[self.topic_alerts] = new_alerts[0]

        # Prepend non-duplicate alerts to live alert feed; auto-clear when nominal
        active_scen = telemetry.get("active_scenarios", {})
        any_scenario_on = any(
            bool(active_scen.get(k))
            for k in ("steep_climb", "heatwave_high_ac", "charger_fault", "critical_low_soc")
        )
        if not new_alerts and not any_scenario_on:
            self.alert_feed.clear()
        else:
            existing_ids = {a.get("alert_id") for a in self.alert_feed}
            for alt in reversed(new_alerts):
                if alt.get("alert_id") in existing_ids:
                    continue
                if not self.alert_feed or (
                    self.alert_feed[0].get("code") != alt.get("code")
                    or self.alert_feed[0].get("title") != alt.get("title")
                ):
                    self.alert_feed.appendleft(alt)
                    existing_ids.add(alt.get("alert_id"))

        # Record history point for sparkline charts
        self.telemetry_history.append({
            "step_index": telemetry.get("step_index", 0),
            "distance_km": telemetry.get("distance_traveled_km", 0.0),
            "elevation_m": telemetry.get("elevation_m", 900.0),
            "soc": telemetry.get("soc", 50.0),
            "required_soc": processed_frame["modules"]["module_1_range"]["required_soc_pct"],
            "battery_temp_c": telemetry.get("battery_temp_c", 32.0),
            "speed_kmh": telemetry.get("speed_kmh", 60.0),
            "ac_kw": telemetry.get("ac_kw", 1.8),
            "power_kw": telemetry.get("power_kw", 30.0),
            "curvature_deg": telemetry.get("curvature_deg", 10.0),
        })

        self._publish_processed_to_kafka(processed_frame, new_alerts)

        charger_maintenance_payload = {
            "fleet_status": m5["fleet_status"],
            "severity": m5["severity"],
            "avg_risk_score": m5["avg_risk_score"],
            "healthy_count": m5["healthy_count"],
            "warning_count": m5["warning_count"],
            "critical_count": m5["critical_count"],
            "anomaly_count": m5["anomaly_count"],
            "health_scores": {
                st["charger_id"]: {
                    "name": st["name"],
                    "health_risk_score": st["health_risk_score"],
                    "health_status": st["health_status"],
                    "is_anomaly": st["is_anomaly"],
                }
                for st in m5["stations"]
            },
            "anomaly_alerts": m5["maintenance_alerts"],
            "maintenance_recommendations": [
                {
                    "charger_id": st["charger_id"],
                    "name": st["name"],
                    "health_status": st["health_status"],
                    "actions": st["recommended_actions"],
                }
                for st in m5["stations"]
                if st["recommended_actions"]
            ],
            "stations": m5["stations"],
        }

        envelope: Dict[str, Any] = {
            "type": "TELEMETRY_INTELLIGENCE_UPDATE",
            "timestamp": processed_frame["timestamp"],
            "vehicle_id": processed_frame["vehicle_id"],
            "route": processed_frame["route"],
            "telemetry": processed_frame["telemetry"],
            "chargers": processed_frame["chargers"],
            "modules": processed_frame["modules"],
            "charger_maintenance": charger_maintenance_payload,
            "alerts": list(self.alert_feed)[:25],
            "history": list(self.telemetry_history),
            "condense_meta": {
                "bootstrap_servers": self.bootstrap_servers,
                "security_protocol": self.security_protocol,
                "consumer_group": self.consumer_group,
                "broker_connected": self.kafka_broker_online,
                "stream_source": source,
                "interval_sec": 1.5,
                "paused": self.paused,
                "topic_counts": dict(self.stream_Counters),
                "last_payloads": self.last_topic_payloads,
            },
        }
        self.latest_state = envelope
        return envelope

    def kafka_consumer_thread(self, loop: asyncio.AbstractEventLoop) -> None:
        """Background thread polling Confluent Kafka topics (`ev-processed`, `ev-alerts`, `ev-telemetry`, `charger-status`)."""
        if not self.consumer:
            return
        while self.running:
            try:
                msg = self.consumer.poll(timeout=0.4)
                if msg is None:
                    continue
                if msg.error():
                    if msg.error().code() != KafkaError._PARTITION_EOF:
                        self.kafka_broker_online = False
                    continue

                self.kafka_broker_online = True
                topic = msg.topic()
                payload = json.loads(msg.value().decode("utf-8"))

                if topic == self.topic_telemetry:
                    if payload.get("route_id") == self.embedded_sim.route_id and (
                        time.time() - self.last_external_ingest_ts
                    ) < 2.8:
                        env = self.process_raw_event(payload, None, source="kafka:ev-telemetry")
                        asyncio.run_coroutine_threadsafe(self.ws_hub.broadcast_json(env), loop)
                elif topic == self.topic_charger:
                    if payload.get("route_id") == self.embedded_sim.route_id:
                        cid = payload.get("charger_id")
                        for idx, chg in enumerate(self.embedded_sim.chargers):
                            if chg["charger_id"] == cid:
                                self.embedded_sim.chargers[idx].update(payload)
                elif topic == self.topic_alerts:
                    self.last_topic_payloads[self.topic_alerts] = payload
            except Exception:
                time.sleep(0.5)


stream_manager = CondenseStreamManager()


async def periodic_simulation_task() -> None:
    """
    Ensures 1.5-second real-time stream updates continuously flow to `/ws`
    even when `simulate_ev.py` is not run as a separate process.
    """
    while stream_manager.running:
        await asyncio.sleep(1.5)
        if stream_manager.paused:
            continue
        # If an external simulator pushed within the last 2.8 seconds, let it drive
        if (time.time() - stream_manager.last_external_ingest_ts) < 2.8:
            continue
        step_data = stream_manager.embedded_sim.step()
        stream_manager.embedded_sim.publish_to_kafka(step_data)
        envelope = stream_manager.process_raw_event(
            step_data["telemetry"],
            step_data["chargers"],
            source="condense-embedded-producer",
        )
        await stream_manager.ws_hub.broadcast_json(envelope)


@asynccontextmanager
async def lifespan(app: FastAPI):
    loop = asyncio.get_running_loop()
    consumer_thread = threading.Thread(
        target=stream_manager.kafka_consumer_thread,
        args=(loop,),
        daemon=True,
    )
    consumer_thread.start()
    sim_task = asyncio.create_task(periodic_simulation_task())
    logger.info("Condense EV Battery & Charging Intelligence Backend started.")
    yield
    stream_manager.running = False
    sim_task.cancel()


app = FastAPI(
    title="Configure 2026 — EV Battery & Charging Intelligence Engine",
    description="Real-time Condense (Apache Kafka) streaming backend with 4 EV intelligence modules and WebSocket telemetry.",
    version="2026.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check() -> Dict[str, Any]:
    return {
        "status": "healthy",
        "service": "ev-battery-charging-intelligence-backend",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "active_ws_clients": len(stream_manager.ws_hub.active_connections),
    }


@app.get("/api/state")
async def get_current_state() -> Dict[str, Any]:
    return stream_manager.latest_state or {}


@app.get("/api/charger-maintenance")
async def get_charger_maintenance() -> Dict[str, Any]:
    state = stream_manager.latest_state or {}
    return state.get("charger_maintenance") or (
        state.get("modules", {}).get("module_5_predictive_maintenance", {})
    )


@app.get("/api/routes")
async def get_routes_catalog() -> Dict[str, Any]:
    return {
        "routes": [
            {
                "id": r_id,
                "name": r_data["name"],
                "country": r_data.get("country", "Global"),
                "region": r_data["region"],
                "total_distance_km": r_data["total_distance_km"],
                "description": r_data["description"],
                "default_start_soc": r_data["default_start_soc"],
            }
            for r_id, r_data in ROUTES.items()
        ]
    }


@app.post("/api/world-route")
async def create_custom_world_route(req: WorldRouteRequest) -> Dict[str, Any]:
    """
    Dynamically plans a real-world route between ANY origin and destination on Earth
    (by city/landmark name OR map-click lat/lon coordinates) using:
    - OpenStreetMap Nominatim Geocoding
    - OSRM Global Road Geometry
    - Open-Meteo 90m SRTM Digital Elevation Model
    """
    try:
        o_coords = (req.origin_lat, req.origin_lon) if (req.origin_lat is not None and req.origin_lon is not None) else None
        d_coords = (req.dest_lat, req.dest_lon) if (req.dest_lat is not None and req.dest_lon is not None) else None

        route_obj = await asyncio.to_thread(
            build_world_route,
            origin_query=req.origin_query,
            destination_query=req.destination_query,
            origin_coords=o_coords,
            destination_coords=d_coords,
            start_soc=req.start_soc,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    route_id = route_obj["id"]
    stream_manager.telemetry_history.clear()
    # Register dense points in engine and switch simulator
    stream_manager.engine.dense_routes.pop(route_id, None)
    stream_manager.engine.get_dense_route(route_id)
    stream_manager.embedded_sim.load_route(route_id)

    # Queue for standalone simulator if running
    stream_manager.pending_ext_commands.append({
        "trigger": "custom_world_route",
        "route_id": route_id,
        "custom_route_data": route_obj,
    })

    step_data = stream_manager.embedded_sim.step()
    envelope = stream_manager.process_raw_event(
        step_data["telemetry"],
        step_data["chargers"],
        source=f"global-route:{route_id}",
    )
    await stream_manager.ws_hub.broadcast_json(envelope)
    return {"status": "ok", "route": route_obj, "state": envelope}


@app.post("/api/trigger")
async def trigger_simulation_scenario(req: TriggerRequest) -> Dict[str, Any]:
    """
    Interactive simulation control endpoint for:
    - `steep_climb`: Injects Steep Climb (+85m grade / 48°+ hairpin load)
    - `heatwave_high_ac`: Injects Heatwave / High AC (>43.5°C cell temp & 5.4 kW AC load)
    - `charger_fault`: Injects Charger Fault on primary upcoming station
    - `critical_low_soc`: Drops battery SoC to 18.4%
    - `apply_eco_coach`: Applies Module 4 Dynamic Eco-Coach speed cap & AC reduction
    - `switch_route`: Switches between `nandi_hills` and `mysuru`
    - `toggle_pause`: Pauses / resumes automatic 1.5s stepping
    - `reset`: Resets current route simulation to nominal state
    """
    t_key = req.trigger.lower().strip()
    if t_key == "toggle_pause":
        stream_manager.paused = not stream_manager.paused
        if stream_manager.latest_state:
            stream_manager.latest_state["condense_meta"]["paused"] = stream_manager.paused
            await stream_manager.ws_hub.broadcast_json(stream_manager.latest_state)
        return {"status": "ok", "paused": stream_manager.paused}

    if t_key in ("switch_route", "reset"):
        stream_manager.telemetry_history.clear()

    # Queue for external standalone simulator if running
    stream_manager.pending_ext_commands.append(req.model_dump())

    # Apply immediately to embedded simulator & broadcast updated intelligence frame
    m4 = (
        stream_manager.latest_state["modules"]["module_4_eco_coach"]
        if stream_manager.latest_state
        else {}
    )
    eco_spd = req.eco_speed_cap or m4.get("recommended_max_speed_kmh", 60.0)
    eco_ac = req.eco_ac_cap if req.eco_ac_cap is not None else m4.get("recommended_ac_kw", 0.9)

    result = stream_manager.embedded_sim.apply_trigger(
        trigger=t_key,
        route_id=req.route_id,
        eco_speed_cap=eco_spd,
        eco_ac_cap=eco_ac,
    )

    # Re-evaluate current step immediately so UI updates with zero lag
    if stream_manager.embedded_sim.step_idx > 0:
        stream_manager.embedded_sim.step_idx -= 1
    step_data = stream_manager.embedded_sim.step()
    envelope = stream_manager.process_raw_event(
        step_data["telemetry"],
        step_data["chargers"],
        source=f"interactive-trigger:{t_key}",
    )
    await stream_manager.ws_hub.broadcast_json(envelope)
    return {"status": "ok", "trigger_result": result, "state": envelope}


@app.post("/api/ingest")
async def ingest_from_standalone_simulator(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Ingests live 1.5s telemetry & charger events from standalone `/simulator/simulate_ev.py`."""
    stream_manager.last_external_ingest_ts = time.time()
    telemetry = payload.get("telemetry", {})
    chargers = payload.get("chargers", [])
    envelope = stream_manager.process_raw_event(
        telemetry=telemetry,
        chargers=chargers,
        source="standalone-simulator:ev-telemetry",
    )
    await stream_manager.ws_hub.broadcast_json(envelope)
    return {"status": "ingested", "timestamp": envelope["timestamp"]}


@app.get("/api/sim-pending-commands")
async def get_pending_sim_commands() -> Dict[str, Any]:
    cmds = list(stream_manager.pending_ext_commands)
    stream_manager.pending_ext_commands.clear()
    return {"commands": cmds}


@app.websocket("/ws")
async def websocket_telemetry_endpoint(websocket: WebSocket) -> None:
    await stream_manager.ws_hub.connect(websocket)
    try:
        # Immediately push the latest state upon connection
        if stream_manager.latest_state:
            await websocket.send_text(json.dumps(stream_manager.latest_state))

        while True:
            raw_msg = await websocket.receive_text()
            try:
                cmd = json.loads(raw_msg)
                if "trigger" in cmd:
                    await trigger_simulation_scenario(TriggerRequest(**cmd))
            except Exception:
                pass
    except WebSocketDisconnect:
        stream_manager.ws_hub.disconnect(websocket)
    except Exception:
        stream_manager.ws_hub.disconnect(websocket)


# Serve production React build (`frontend/dist`) directly from FastAPI when available
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("main:app", host=host, port=port, reload=False)
