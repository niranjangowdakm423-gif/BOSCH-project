#!/usr/bin/env python3
"""
Configure 2026 Hackathon - EV Telemetry & Charger Stream Simulator
Streams real-time EV driving telemetry every 1.5s to Condense (Apache Kafka)
topic `ev-telemetry` and live fast-charger station events to `charger-status`.

Supports:
- Real routes: Bengaluru -> Nandi Hills (nandi_hills) & Bengaluru -> Mysuru (mysuru)
- Confluent Kafka SASL_SSL / PLAINTEXT streaming configured via .env
- Interactive scenario injection (Steep Climb, Heatwave/High AC, Charger Fault)
"""

import argparse
import copy
import json
import logging
import math
import os
import random
import sys
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import requests
from confluent_kafka import KafkaError, KafkaException, Producer
from pathlib import Path
from dotenv import load_dotenv

from routes_data import ROUTES, build_world_route, interpolate_route_points

load_dotenv(Path(__file__).resolve().parent / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | [CONDENSE-SIM] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("simulate_ev")


def build_kafka_config() -> Dict[str, Any]:
    """Builds Confluent Kafka Producer configuration from .env variables."""
    bootstrap_servers = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    security_protocol = os.getenv("KAFKA_SECURITY_PROTOCOL", "SASL_SSL").upper()
    sasl_mechanism = os.getenv("KAFKA_SASL_MECHANISM", "PLAIN")
    sasl_username = os.getenv("KAFKA_SASL_USERNAME", "")
    sasl_password = os.getenv("KAFKA_SASL_PASSWORD", "")

    conf: Dict[str, Any] = {
        "bootstrap.servers": bootstrap_servers,
        "client.id": f"bosch-ev-sim-{os.getenv('VEHICLE_ID', 'BOSCH-EV-2026-01')}",
        "socket.timeout.ms": 3000,
        "message.timeout.ms": 4000,
        "linger.ms": 10,
        "log_level": 0,
    }

    if security_protocol in ("SASL_SSL", "SASL_PLAINTEXT"):
        conf["security.protocol"] = security_protocol
        conf["sasl.mechanism"] = sasl_mechanism
        if sasl_username:
            conf["sasl.username"] = sasl_username
        if sasl_password:
            conf["sasl.password"] = sasl_password
    elif security_protocol == "SSL":
        conf["security.protocol"] = "SSL"
    else:
        conf["security.protocol"] = "PLAINTEXT"

    return conf


class EVRouteSimulator:
    """
    Physics-informed EV telemetry & charging network simulator for
    Bengaluru -> Nandi Hills and Bengaluru -> Mysuru routes.
    """

    def __init__(
        self,
        route_id: str = "nandi_hills",
        vehicle_id: str = "BOSCH-EV-2026-01",
        interval_sec: float = 1.5,
        backend_url: Optional[str] = None,
    ):
        self.vehicle_id = vehicle_id
        self.interval_sec = interval_sec
        self.backend_url = backend_url or os.getenv("BACKEND_SYNC_URL", "http://127.0.0.1:8000")

        self.topic_telemetry = os.getenv("KAFKA_TOPIC_TELEMETRY", "ev-telemetry")
        self.topic_charger = os.getenv("KAFKA_TOPIC_CHARGER", "charger-status")
        self.topic_processed = os.getenv("KAFKA_TOPIC_PROCESSED", "ev-processed")
        self.topic_alerts = os.getenv("KAFKA_TOPIC_ALERTS", "ev-alerts")

        # Initialize Confluent Kafka Producer
        self.kafka_conf = build_kafka_config()
        self.producer: Optional[Producer] = None
        self.kafka_connected = False
        self.messages_produced = 0
        self._init_kafka_producer()

        # Active scenario flags (can be toggled interactively)
        self.scenarios: Dict[str, bool] = {
            "steep_climb": False,
            "heatwave_high_ac": False,
            "charger_fault": False,
            "critical_low_soc": False,
            "eco_mode_active": False,
        }
        self.eco_speed_cap_kmh: Optional[float] = None
        self.eco_ac_cap_kw: Optional[float] = None

        # Route & physics state
        self.route_id = route_id if route_id in ROUTES else "nandi_hills"
        self.points: List[Dict[str, Any]] = []
        self.chargers: List[Dict[str, Any]] = []
        self.step_idx = 0
        self.soc = 58.0
        self.battery_temp_c = 31.8
        self.ac_kw = 1.6
        self.speed_kmh = 52.0
        self.pack_voltage_v = 392.0
        self.current_draw_a = 95.0
        self.load_route(self.route_id)

    def _init_kafka_producer(self) -> None:
        try:
            self.producer = Producer(self.kafka_conf)
            logger.info(
                "Initialized Confluent Kafka Producer (%s | protocol=%s)",
                self.kafka_conf.get("bootstrap.servers"),
                self.kafka_conf.get("security.protocol"),
            )
        except KafkaException as exc:
            logger.warning("Kafka producer init warning (fallback bridge active): %s", exc)
            self.producer = None

    def _delivery_callback(self, err: Optional[KafkaError], msg: Any) -> None:
        if err is not None:
            self.kafka_connected = False
        else:
            self.kafka_connected = True
            self.messages_produced += 1

    def load_route(self, route_id: str, start_step: int = 0) -> None:
        if route_id not in ROUTES:
            route_id = "nandi_hills"
        self.route_id = route_id
        route_meta = ROUTES[route_id]
        self.points = interpolate_route_points(route_id, num_steps=120)
        self.chargers = copy.deepcopy(route_meta["chargers"])
        self.step_idx = max(0, min(start_step, len(self.points) - 1))
        self.soc = float(route_meta["default_start_soc"])
        self.battery_temp_c = 32.2
        self.ac_kw = 1.8
        self.scenarios = {
            "steep_climb": False,
            "heatwave_high_ac": False,
            "charger_fault": False,
            "critical_low_soc": False,
            "eco_mode_active": False,
        }
        self.eco_speed_cap_kmh = None
        self.eco_ac_cap_kw = None
        logger.info("Loaded route '%s' (%s km, %d telemetry steps)", route_meta["name"], route_meta["total_distance_km"], len(self.points))

    def apply_trigger(
        self,
        trigger: str,
        route_id: Optional[str] = None,
        eco_speed_cap: Optional[float] = None,
        eco_ac_cap: Optional[float] = None,
        custom_route_data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Applies an interactive scenario trigger to the live simulation."""
        trigger_key = trigger.lower().strip()

        if custom_route_data and "id" in custom_route_data:
            ROUTES[custom_route_data["id"]] = custom_route_data
            self.load_route(custom_route_data["id"])
            return {"status": "ok", "action": f"Loaded custom world route {custom_route_data['name']}"}

        if trigger_key == "switch_route" and route_id:
            self.load_route(route_id)
            return {"status": "ok", "action": f"Switched route to {route_id}"}

        if trigger_key == "reset":
            self.load_route(self.route_id)
            return {"status": "ok", "action": "Reset simulation to nominal parameters"}

        if trigger_key == "steep_climb":
            self.scenarios["steep_climb"] = not self.scenarios["steep_climb"]
            if self.scenarios["steep_climb"] and self.route_id == "nandi_hills" and self.step_idx < 90:
                # Jump to approach of Nandi Hills hairpin ghat climb if early in route
                self.step_idx = 92
            return {
                "status": "ok",
                "scenario": "steep_climb",
                "enabled": self.scenarios["steep_climb"],
            }

        if trigger_key == "heatwave_high_ac":
            self.scenarios["heatwave_high_ac"] = not self.scenarios["heatwave_high_ac"]
            if self.scenarios["heatwave_high_ac"]:
                self.battery_temp_c = max(self.battery_temp_c, 43.4)
                self.ac_kw = 5.4
                self.scenarios["eco_mode_active"] = False
            else:
                self.battery_temp_c = 34.5
                self.ac_kw = 1.8
            return {
                "status": "ok",
                "scenario": "heatwave_high_ac",
                "enabled": self.scenarios["heatwave_high_ac"],
            }

        if trigger_key == "charger_fault":
            self.scenarios["charger_fault"] = not self.scenarios["charger_fault"]
            self._update_charger_states(force_fault=self.scenarios["charger_fault"])
            return {
                "status": "ok",
                "scenario": "charger_fault",
                "enabled": self.scenarios["charger_fault"],
            }

        if trigger_key == "critical_low_soc":
            self.scenarios["critical_low_soc"] = not self.scenarios["critical_low_soc"]
            if self.scenarios["critical_low_soc"]:
                self.soc = 18.4
            else:
                self.soc = 54.0
            return {
                "status": "ok",
                "scenario": "critical_low_soc",
                "enabled": self.scenarios["critical_low_soc"],
            }

        if trigger_key == "apply_eco_coach":
            self.scenarios["eco_mode_active"] = True
            self.scenarios["heatwave_high_ac"] = False
            self.eco_speed_cap_kmh = eco_speed_cap or 62.0
            self.eco_ac_cap_kw = eco_ac_cap if eco_ac_cap is not None else 0.9
            self.ac_kw = self.eco_ac_cap_kw
            self.battery_temp_c = max(31.5, self.battery_temp_c - 3.2)
            return {
                "status": "ok",
                "scenario": "eco_mode_active",
                "enabled": True,
                "eco_speed_cap_kmh": self.eco_speed_cap_kmh,
                "eco_ac_cap_kw": self.eco_ac_cap_kw,
            }

        return {"status": "ignored", "trigger": trigger}

    def _update_charger_states(self, force_fault: Optional[bool] = None) -> List[Dict[str, Any]]:
        """Updates charger availability, queue telemetry, fault states, and OCPP health telemetry."""
        cur_dist = self.points[self.step_idx]["distance_km"]
        ahead_chargers = [c for c in self.chargers if c["distance_along_route_km"] >= cur_dist - 2.0]
        nearest_ahead_id = ahead_chargers[0]["charger_id"] if ahead_chargers else self.chargers[-1]["charger_id"]

        for idx, chg in enumerate(self.chargers):
            max_kw = float(chg.get("max_power_kw", 150.0))
            if self.scenarios["charger_fault"] or force_fault is True:
                # Fault out the primary nearest upcoming charger so Module 2 reroutes automatically
                if chg["charger_id"] == nearest_ahead_id or idx == len(self.chargers) - 1:
                    chg["status"] = "FAULT"
                    chg["available_stalls"] = 0
                    chg["queue_count"] = 4
                    chg["estimated_wait_min"] = 45
                    chg["fault_code"] = "ERR_DC_ISOLATION_BUS_04"
                    chg["delivered_power_kw"] = round(max_kw * random.uniform(0.12, 0.35), 1)
                    chg["power_fluctuation_kw"] = round(random.uniform(22.0, 38.0), 1)
                    chg["session_duration_min"] = round(random.uniform(3.0, 9.0), 1)
                    chg["connector_failures_24h"] = 6 + (self.step_idx % 3)
                    chg["offline_events_24h"] = 5
                    chg["uptime_pct_24h"] = round(random.uniform(62.0, 74.0), 1)
                else:
                    chg["status"] = "ONLINE"
                    chg["available_stalls"] = max(2, chg["total_stalls"] - 2)
                    chg["queue_count"] = 0
                    chg["estimated_wait_min"] = 0
                    chg["fault_code"] = None
                    chg["delivered_power_kw"] = round(max_kw * random.uniform(0.86, 0.96), 1)
                    chg["power_fluctuation_kw"] = round(random.uniform(1.2, 3.8), 1)
                    chg["session_duration_min"] = round(random.uniform(22.0, 36.0), 1)
                    chg["connector_failures_24h"] = 0
                    chg["offline_events_24h"] = 0
                    chg["uptime_pct_24h"] = round(random.uniform(98.5, 99.9), 1)
            else:
                chg["status"] = "ONLINE"
                # Subtle organic queue fluctuation
                jitter = (self.step_idx + idx) % 3
                chg["available_stalls"] = max(1, chg["total_stalls"] - jitter)
                chg["queue_count"] = 0 if chg["available_stalls"] > 1 else 1
                chg["estimated_wait_min"] = chg["queue_count"] * 5
                chg["fault_code"] = None

                # Simulate realistic mild degradation on a secondary station (idx == 2) during certain ticks
                # so Predictive Maintenance surfaces Warning-level early signals organically
                if idx == 2 and (self.step_idx % 20) >= 10:
                    chg["delivered_power_kw"] = round(max_kw * random.uniform(0.58, 0.76), 1)
                    chg["power_fluctuation_kw"] = round(random.uniform(11.5, 17.5), 1)
                    chg["session_duration_min"] = round(random.uniform(48.0, 66.0), 1)
                    chg["connector_failures_24h"] = 2
                    chg["offline_events_24h"] = 2
                    chg["uptime_pct_24h"] = round(random.uniform(86.0, 91.5), 1)
                else:
                    chg["delivered_power_kw"] = round(max_kw * random.uniform(0.88, 0.97), 1)
                    chg["power_fluctuation_kw"] = round(random.uniform(0.8, 3.5), 1)
                    chg["session_duration_min"] = round(random.uniform(20.0, 38.0), 1)
                    chg["connector_failures_24h"] = 0
                    chg["offline_events_24h"] = 0
                    chg["uptime_pct_24h"] = round(random.uniform(98.4, 99.9), 1)

            chg["timestamp"] = datetime.now(timezone.utc).isoformat()
            chg["route_id"] = self.route_id

        return self.chargers

    def step(self) -> Dict[str, Any]:
        """Advances simulation by one 1.5-second tick and returns telemetry + charger payloads."""
        prev_pt = self.points[max(0, self.step_idx - 1)]
        pt = self.points[self.step_idx]

        # Base elevation, curvature, speed from current waypoint
        elevation_m = pt["elevation_m"]
        curvature_deg = pt["curvature_deg"]
        speed_kmh = pt["base_speed_kmh"] + random.uniform(-1.8, 1.8)
        grade_pct = pt["grade_pct"]

        # Apply interactive scenario overrides
        if self.scenarios["steep_climb"]:
            elevation_m = round(elevation_m + 85.0, 1)
            curvature_deg = round(max(curvature_deg * 1.45, 48.0), 1)
            grade_pct = round(max(grade_pct, 9.8), 2)
            speed_kmh = max(36.0, speed_kmh * 0.85)

        if self.scenarios["heatwave_high_ac"]:
            self.ac_kw = round(random.uniform(5.1, 5.8), 2)
        elif self.scenarios["eco_mode_active"]:
            self.ac_kw = round(self.eco_ac_cap_kw if self.eco_ac_cap_kw is not None else 0.9, 2)
        else:
            self.ac_kw = round(1.6 + 0.25 * math.sin(self.step_idx / 5.0), 2)

        if self.scenarios["eco_mode_active"] and self.eco_speed_cap_kmh:
            speed_kmh = min(speed_kmh, self.eco_speed_cap_kmh)

        speed_kmh = round(max(22.0, speed_kmh), 1)

        # Compute instantaneous power & SoC delta for this segment
        delta_dist_km = max(0.25, pt["distance_km"] - prev_pt["distance_km"])
        raw_delta_elev_m = pt["elevation_m"] - prev_pt["elevation_m"]
        delta_elev_m = raw_delta_elev_m + (14.0 if self.scenarios["steep_climb"] else 0.0)

        # Physics energy model for tick
        # Rolling + Aero + Potential Energy (Climb/Regen) + Curvature + HVAC
        mass_kg = ROUTES[self.route_id]["vehicle_mass_kg"]
        cap_kwh = ROUTES[self.route_id]["battery_capacity_kwh"]

        aero_kw = 0.000032 * (speed_kmh ** 2.75)
        rolling_kw = 0.095 * speed_kmh
        climb_kw = (mass_kg * 9.81 * max(0.0, delta_elev_m)) / (1000.0 * 48.0) * 1.15
        regen_kw = (mass_kg * 9.81 * max(0.0, -delta_elev_m)) / (1000.0 * 48.0) * 0.68
        curve_kw = (curvature_deg / 45.0) * 4.2
        total_power_kw = max(-18.0, aero_kw + rolling_kw + climb_kw - regen_kw + curve_kw + self.ac_kw)

        # Electrical pack metrics
        self.pack_voltage_v = round(375.0 + (self.soc / 100.0) * 35.0, 1)
        self.current_draw_a = round((total_power_kw * 1000.0) / max(350.0, self.pack_voltage_v), 1)

        # SoC depletion per step (calibrated so normal drive keeps ample >45% reserve buffer)
        step_time_h = (delta_dist_km / max(35.0, speed_kmh))
        energy_step_kwh = total_power_kw * step_time_h * 0.55
        soc_delta = (energy_step_kwh / cap_kwh) * 100.0
        self.soc = round(max(4.0, min(100.0, self.soc - soc_delta)), 2)

        # Battery cell temperature dynamics (nominal 31-35C, spikes >42C only when Heatwave/Steep Climb triggered)
        target_temp = 31.0 + min(4.2, (abs(self.current_draw_a) / 160.0) * 3.8)
        if self.scenarios["steep_climb"]:
            target_temp += 4.8
        if self.scenarios["heatwave_high_ac"]:
            target_temp = 45.4
        if self.scenarios["eco_mode_active"]:
            target_temp = min(target_temp, 34.0)

        self.battery_temp_c = round(
            max(28.0, min(47.2, self.battery_temp_c + 0.32 * (target_temp - self.battery_temp_c) + random.uniform(-0.1, 0.1))),
            1,
        )

        now_iso = datetime.now(timezone.utc).isoformat()

        # Exact schema required for topic `ev-telemetry`
        telemetry_payload: Dict[str, Any] = {
            "vehicle_id": self.vehicle_id,
            "lat": pt["lat"],
            "lon": pt["lon"],
            "elevation_m": round(elevation_m, 1),
            "curvature_deg": round(curvature_deg, 1),
            "speed_kmh": speed_kmh,
            "soc": self.soc,
            "battery_temp_c": self.battery_temp_c,
            "ac_kw": self.ac_kw,
            # Extended telemetry metadata for downstream Condense enrichment
            "timestamp": now_iso,
            "route_id": self.route_id,
            "step_index": self.step_idx,
            "total_steps": len(self.points) - 1,
            "segment_name": pt["segment_name"],
            "grade_pct": grade_pct,
            "distance_traveled_km": pt["distance_km"],
            "remaining_distance_km": pt["remaining_distance_km"],
            "power_kw": round(total_power_kw, 2),
            "current_draw_a": self.current_draw_a,
            "pack_voltage_v": self.pack_voltage_v,
            "active_scenarios": copy.deepcopy(self.scenarios),
        }

        charger_events = self._update_charger_states()

        # Advance step (loop smoothly at destination)
        self.step_idx += 1
        if self.step_idx >= len(self.points):
            self.step_idx = 0
            self.soc = float(ROUTES[self.route_id]["default_start_soc"])
            if self.scenarios["critical_low_soc"]:
                self.soc = 22.0

        return {
            "telemetry": telemetry_payload,
            "chargers": charger_events,
        }

    def publish_to_kafka(self, payload: Dict[str, Any]) -> None:
        """Publishes `ev-telemetry` and `charger-status` events to Condense (Apache Kafka)."""
        if not self.producer:
            return
        telemetry = payload["telemetry"]
        chargers = payload["chargers"]

        try:
            self.producer.produce(
                topic=self.topic_telemetry,
                key=self.vehicle_id.encode("utf-8"),
                value=json.dumps(telemetry).encode("utf-8"),
                callback=self._delivery_callback,
            )
            for chg in chargers:
                self.producer.produce(
                    topic=self.topic_charger,
                    key=chg["charger_id"].encode("utf-8"),
                    value=json.dumps(chg).encode("utf-8"),
                    callback=self._delivery_callback,
                )
            self.producer.poll(0)
        except Exception as exc:
            logger.debug("Kafka produce exception: %s", exc)


def run_standalone_loop(route_id: str, interval_sec: float) -> None:
    sim = EVRouteSimulator(
        route_id=route_id,
        vehicle_id=os.getenv("VEHICLE_ID", "BOSCH-EV-2026-01"),
        interval_sec=interval_sec,
    )
    logger.info(
        "Starting EV telemetry stream every %.1fs -> topics [%s, %s]",
        interval_sec,
        sim.topic_telemetry,
        sim.topic_charger,
    )

    session = requests.Session()
    while True:
        tick_start = time.time()

        # Poll any pending interactive trigger from backend if running separately
        try:
            ctrl_resp = session.get(f"{sim.backend_url}/api/sim-pending-commands", timeout=0.4)
            if ctrl_resp.status_code == 200:
                cmds = ctrl_resp.json().get("commands", [])
                for cmd in cmds:
                    sim.apply_trigger(
                        cmd.get("trigger", ""),
                        route_id=cmd.get("route_id"),
                        eco_speed_cap=cmd.get("eco_speed_cap"),
                        eco_ac_cap=cmd.get("eco_ac_cap"),
                        custom_route_data=cmd.get("custom_route_data"),
                    )
        except Exception:
            pass

        step_data = sim.step()
        sim.publish_to_kafka(step_data)

        t = step_data["telemetry"]
        logger.info(
            "[%s] %s | Elev: %.0fm | Curv: %.1f° | Spd: %.1f km/h | SoC: %.1f%% | Temp: %.1f°C | AC: %.1f kW",
            t["route_id"],
            t["segment_name"],
            t["elevation_m"],
            t["curvature_deg"],
            t["speed_kmh"],
            t["soc"],
            t["battery_temp_c"],
            t["ac_kw"],
        )

        # Forward to backend ingestion endpoint so local dev without live Kafka broker stays 100% synced
        try:
            session.post(f"{sim.backend_url}/api/ingest", json=step_data, timeout=0.6)
        except Exception:
            pass

        elapsed = time.time() - tick_start
        time.sleep(max(0.1, interval_sec - elapsed))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Condense (Apache Kafka) EV Route Telemetry Simulator")
    parser.add_argument(
        "--route",
        choices=["nandi_hills", "mysuru"],
        default=os.getenv("DEFAULT_ROUTE", "nandi_hills"),
        help="Route to simulate (nandi_hills or mysuru)",
    )
    parser.add_argument(
        "--interval",
        type=float,
        default=float(os.getenv("STREAM_INTERVAL_SEC", "1.5")),
        help="Telemetry emission interval in seconds (default: 1.5s)",
    )
    args = parser.parse_args()
    try:
        run_standalone_loop(route_id=args.route, interval_sec=args.interval)
    except KeyboardInterrupt:
        logger.info("Simulator stopped by user.")
        sys.exit(0)
