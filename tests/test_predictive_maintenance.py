import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
SIM_DIR = Path(__file__).resolve().parent.parent / "simulator"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
if str(SIM_DIR) not in sys.path:
    sys.path.insert(0, str(SIM_DIR))

from intelligence_engine import EVIntelligenceEngine  # noqa: E402
from main import CondenseStreamManager  # noqa: E402


def _base_telemetry():
    return {
        "vehicle_id": "BOSCH-EV-2026-01",
        "route_id": "nandi_hills",
        "step_index": 20,
        "distance_traveled_km": 10.0,
        "soc": 45.0,
        "speed_kmh": 65.0,
        "ac_kw": 1.6,
        "battery_temp_c": 32.0,
        "current_draw_a": 90.0,
        "power_kw": 34.0,
        "active_scenarios": {},
    }


def _sample_chargers():
    return [
        {
            "charger_id": "CHG-HEALTHY-01",
            "name": "Healthy Hub Alpha",
            "distance_along_route_km": 20.0,
            "detour_km": 0.3,
            "max_power_kw": 150.0,
            "total_stalls": 6,
            "available_stalls": 5,
            "queue_count": 0,
            "estimated_wait_min": 0,
            "status": "ONLINE",
            "delivered_power_kw": 142.0,
            "power_fluctuation_kw": 1.5,
            "session_duration_min": 28.0,
            "connector_failures_24h": 0,
            "uptime_pct_24h": 99.6,
            "offline_events_24h": 0,
        },
        {
            "charger_id": "CHG-WARNING-02",
            "name": "Warning Hub Beta",
            "distance_along_route_km": 18.0,
            "detour_km": 0.2,
            "max_power_kw": 150.0,
            "total_stalls": 6,
            "available_stalls": 5,
            "queue_count": 0,
            "estimated_wait_min": 0,
            "status": "ONLINE",
            "delivered_power_kw": 98.0,
            "power_fluctuation_kw": 14.5,
            "session_duration_min": 52.0,
            "connector_failures_24h": 2,
            "uptime_pct_24h": 88.0,
            "offline_events_24h": 2,
        },
        {
            "charger_id": "CHG-CRITICAL-03",
            "name": "Critical Hub Gamma",
            "distance_along_route_km": 16.0,
            "detour_km": 0.1,
            "max_power_kw": 240.0,
            "total_stalls": 8,
            "available_stalls": 6,
            "queue_count": 0,
            "estimated_wait_min": 0,
            "status": "ONLINE",
            "delivered_power_kw": 48.0,
            "power_fluctuation_kw": 32.0,
            "session_duration_min": 5.0,
            "connector_failures_24h": 6,
            "uptime_pct_24h": 64.0,
            "offline_events_24h": 5,
        },
    ]


def test_isolation_forest_health_classification():
    engine = EVIntelligenceEngine()
    chargers = _sample_chargers()

    m5 = engine.compute_module_5_predictive_maintenance(chargers)
    by_id = {s["charger_id"]: s for s in m5["stations"]}

    assert by_id["CHG-HEALTHY-01"]["health_status"] == "Healthy"
    assert 0.0 <= by_id["CHG-HEALTHY-01"]["health_risk_score"] < 35.0

    assert by_id["CHG-WARNING-02"]["health_status"] == "Warning"
    assert 35.0 <= by_id["CHG-WARNING-02"]["health_risk_score"] < 70.0
    assert by_id["CHG-WARNING-02"]["is_anomaly"] is True

    assert by_id["CHG-CRITICAL-03"]["health_status"] == "Critical"
    assert by_id["CHG-CRITICAL-03"]["health_risk_score"] >= 70.0
    assert by_id["CHG-CRITICAL-03"]["is_anomaly"] is True
    assert len(by_id["CHG-CRITICAL-03"]["detected_anomalies"]) > 0
    assert len(by_id["CHG-CRITICAL-03"]["recommended_actions"]) > 0

    assert m5["healthy_count"] == 1
    assert m5["warning_count"] == 1
    assert m5["critical_count"] == 1


def test_rerouter_excludes_critical_and_deprioritizes_warning():
    engine = EVIntelligenceEngine()
    telemetry = _base_telemetry()
    chargers = _sample_chargers()

    processed, alerts = engine.evaluate_all(telemetry, chargers)
    m2 = processed["modules"]["module_2_rerouter"]
    evaluated_by_id = {c["charger_id"]: c for c in m2["all_chargers"]}

    # Critical station must be excluded even though it has 240 kW and is closest
    assert evaluated_by_id["CHG-CRITICAL-03"]["excluded_high_risk"] is True
    assert evaluated_by_id["CHG-CRITICAL-03"]["suitability_score"] == -999.0

    # Warning station must be deprioritized relative to Healthy station
    assert evaluated_by_id["CHG-WARNING-02"]["deprioritized_warning"] is True
    assert (
        evaluated_by_id["CHG-HEALTHY-01"]["suitability_score"]
        > evaluated_by_id["CHG-WARNING-02"]["suitability_score"]
    )
    assert m2["recommended_charger"]["charger_id"] == "CHG-HEALTHY-01"

    # Maintenance alerts emitted in pipeline
    maint_alerts = [a for a in alerts if "PREDICTIVE MAINTENANCE" in a["module"]]
    assert len(maint_alerts) == 2


def test_backend_envelope_contains_charger_maintenance_broadcast():
    manager = CondenseStreamManager()
    telemetry = _base_telemetry()
    chargers = _sample_chargers()

    envelope = manager.process_raw_event(telemetry, chargers, source="pytest")
    cm = envelope["charger_maintenance"]

    assert "health_scores" in cm
    assert "anomaly_alerts" in cm
    assert "maintenance_recommendations" in cm
    assert cm["health_scores"]["CHG-CRITICAL-03"]["health_status"] == "Critical"
    assert len(cm["anomaly_alerts"]) >= 2
