"""
Configure 2026 Hackathon - Real-Time EV Battery & Charging Intelligence Engine
Implements the 5 Core Intelligence Modules:
- Module 1: Topography & Curve Range Engine
- Module 2: Smart Charger Rerouter
- Module 3: Thermal Stress & SoH Guard
- Module 4: Dynamic Eco-Coach
- Module 5: Predictive Charger Maintenance (Isolation Forest)
"""

import collections
import math
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional, Tuple

import numpy as np
from sklearn.ensemble import IsolationForest

# Ensure simulator/routes_data.py is importable
SIM_DIR = Path(__file__).resolve().parent.parent / "simulator"
if str(SIM_DIR) not in sys.path:
    sys.path.insert(0, str(SIM_DIR))

from routes_data import ROUTES, interpolate_route_points  # noqa: E402


class EVIntelligenceEngine:
    """
    Computes the 4 real-time EV Battery & Charging Intelligence modules
    on incoming telemetry and charger stream events.
    """

    def __init__(self) -> None:
        self.dense_routes: Dict[str, List[Dict[str, Any]]] = {
            route_id: interpolate_route_points(route_id, num_steps=120)
            for route_id in ROUTES
        }
        self.soh_pct: float = 98.64
        self.alert_seq: int = 1000
        self.charger_telemetry_history: Dict[str, Deque[Dict[str, Any]]] = {}
        self.charger_risk_trends: Dict[str, Deque[Dict[str, Any]]] = {}
        self.charger_anomaly_model: IsolationForest = self._train_charger_isolation_forest()

    def _train_charger_isolation_forest(self) -> IsolationForest:
        """
        Trains an Isolation Forest anomaly detector on nominal DC fast-charger
        telemetry baselines:
        [power_fluctuation_kw, power_delivery_ratio, session_duration_min,
         connector_failures_24h, uptime_pct_24h, offline_events_24h]
        """
        rng = np.random.default_rng(42)
        n_samples = 400
        power_fluct = rng.uniform(0.4, 4.2, size=n_samples)
        delivery_ratio = rng.uniform(0.84, 1.0, size=n_samples)
        session_dur = rng.normal(28.0, 5.5, size=n_samples).clip(15.0, 45.0)
        conn_failures = rng.choice([0, 0, 0, 0, 1], size=n_samples)
        uptime_pct = rng.uniform(97.5, 100.0, size=n_samples)
        offline_events = rng.choice([0, 0, 0, 1], size=n_samples)

        baseline_x = np.column_stack([
            power_fluct,
            delivery_ratio,
            session_dur,
            conn_failures,
            uptime_pct,
            offline_events,
        ])
        model = IsolationForest(
            n_estimators=100,
            contamination=0.06,
            random_state=42,
        )
        model.fit(baseline_x)
        return model

    def get_dense_route(self, route_id: str) -> List[Dict[str, Any]]:
        if route_id not in self.dense_routes:
            self.dense_routes[route_id] = interpolate_route_points(route_id, num_steps=120)
        return self.dense_routes[route_id]

    def _compute_segment_energy_soc(
        self,
        route_id: str,
        start_step: int,
        end_step: int,
        speed_kmh: float,
        ac_kw: float,
        steep_climb_override: bool = False,
    ) -> Dict[str, float]:
        """
        Integrates elevation gain, downhill regen recovery, road curvature,
        aerodynamic/rolling drag, and AC load from start_step to end_step.
        Returns exact required SoC % breakdown.
        """
        route_meta = ROUTES.get(route_id, ROUTES["nandi_hills"])
        points = self.get_dense_route(route_id)
        cap_kwh = route_meta["battery_capacity_kwh"]
        mass_kg = route_meta["vehicle_mass_kg"]

        start_idx = max(0, min(start_step, len(points) - 1))
        end_idx = max(start_idx, min(end_step, len(points) - 1))

        if end_idx <= start_idx:
            return {
                "distance_km": 0.1,
                "elevation_gain_m": 0.0,
                "elevation_drop_m": 0.0,
                "avg_curvature_deg": 0.0,
                "max_curvature_deg": 0.0,
                "base_drive_soc_pct": 0.2,
                "elevation_penalty_soc_pct": 0.0,
                "regen_recovery_soc_pct": 0.0,
                "curvature_penalty_soc_pct": 0.0,
                "ac_load_soc_pct": 0.1,
                "required_soc_pct": 0.3,
                "required_energy_kwh": 0.22,
                "travel_time_min": 0.5,
            }

        rem_dist_km = max(0.2, points[end_idx]["distance_km"] - points[start_idx]["distance_km"])
        elev_gain_m = 0.0
        elev_drop_m = 0.0
        curv_sum = 0.0
        max_curv = 0.0
        count = 0

        for idx in range(start_idx, end_idx):
            p0 = points[idx]
            p1 = points[idx + 1]
            dh = p1["elevation_m"] - p0["elevation_m"]
            if steep_climb_override:
                dh = max(dh * 1.65, 11.0)
            if dh > 0:
                elev_gain_m += dh
            else:
                elev_drop_m += abs(dh)

            c_deg = p1["curvature_deg"] * (1.45 if steep_climb_override else 1.0)
            curv_sum += c_deg
            max_curv = max(max_curv, c_deg)
            count += 1

        avg_curv = curv_sum / max(1, count)
        eff_speed = max(25.0, speed_kmh)
        travel_time_h = rem_dist_km / eff_speed

        # 1. Base Rolling + Aerodynamic drag (kWh/km scales quadratically above 65 km/h)
        rolling_kwh_per_km = 0.128
        aero_kwh_per_km = 0.048 * ((eff_speed / 70.0) ** 2.15)
        base_energy_kwh = rem_dist_km * (rolling_kwh_per_km + aero_kwh_per_km)

        # 2. Potential Energy for Remaining Elevation Gain (m * g * dh / 3.6e6 / drivetrain_eff)
        drivetrain_eff = 0.84
        climb_energy_kwh = (mass_kg * 9.81 * elev_gain_m) / (3_600_000.0 * drivetrain_eff)
        # Apply steep-grade thermal/torque overhead factor
        avg_up_grade = (elev_gain_m / (rem_dist_km * 1000.0)) * 100.0
        if avg_up_grade > 3.5 or steep_climb_override:
            climb_energy_kwh *= 1.38

        # 3. Downhill Regenerative Braking Recovery (64% regen capture efficiency)
        regen_eff = 0.64
        regen_energy_kwh = (mass_kg * 9.81 * elev_drop_m * regen_eff) / 3_600_000.0

        # 4. Road Curvature Energy Penalty (deceleration/re-acceleration & lateral tire scrub in hairpins)
        curve_factor_kwh_per_km = 0.036 * (avg_curv / 18.0) * ((eff_speed / 55.0) ** 1.2)
        curvature_energy_kwh = rem_dist_km * curve_factor_kwh_per_km

        # 5. Auxiliary HVAC / AC Compressors & Avionics Load
        ac_energy_kwh = max(0.25, ac_kw) * travel_time_h

        total_energy_kwh = max(
            0.25,
            base_energy_kwh + climb_energy_kwh - regen_energy_kwh + curvature_energy_kwh + ac_energy_kwh,
        )

        to_soc = lambda kwh: round((kwh / cap_kwh) * 100.0, 2)
        to_wh_km = lambda kwh: round((kwh * 1000.0) / max(0.25, rem_dist_km), 1)
        aero_only_kwh = rem_dist_km * aero_kwh_per_km

        return {
            "distance_km": round(rem_dist_km, 2),
            "elevation_gain_m": round(elev_gain_m, 1),
            "elevation_drop_m": round(elev_drop_m, 1),
            "avg_curvature_deg": round(avg_curv, 1),
            "max_curvature_deg": round(max_curv, 1),
            "base_drive_soc_pct": to_soc(base_energy_kwh),
            "elevation_penalty_soc_pct": to_soc(climb_energy_kwh),
            "regen_recovery_soc_pct": to_soc(regen_energy_kwh),
            "curvature_penalty_soc_pct": to_soc(curvature_energy_kwh),
            "ac_load_soc_pct": to_soc(ac_energy_kwh),
            "elevation_climb_wh_per_km": to_wh_km(climb_energy_kwh),
            "regen_recovery_wh_per_km": to_wh_km(regen_energy_kwh),
            "aero_drag_wh_per_km": to_wh_km(aero_only_kwh),
            "curve_penalty_wh_per_km": to_wh_km(curvature_energy_kwh),
            "hvac_wh_per_km": to_wh_km(ac_energy_kwh),
            "required_soc_pct": to_soc(total_energy_kwh),
            "required_energy_kwh": round(total_energy_kwh, 2),
            "travel_time_min": round(travel_time_h * 60.0, 1),
        }

    # -------------------------------------------------------------------------
    # MODULE 1: Topography & Curve Range Engine
    # -------------------------------------------------------------------------
    def compute_module_1_range_engine(
        self,
        telemetry: Dict[str, Any],
    ) -> Dict[str, Any]:
        route_id = telemetry.get("route_id", "nandi_hills")
        step_idx = int(telemetry.get("step_index", 0))
        points = self.get_dense_route(route_id)
        end_idx = len(points) - 1

        current_soc = float(telemetry.get("soc", 50.0))
        speed_kmh = float(telemetry.get("speed_kmh", 60.0))
        ac_kw = float(telemetry.get("ac_kw", 1.8))
        scenarios = telemetry.get("active_scenarios", {})
        steep_override = bool(scenarios.get("steep_climb", False))

        energy = self._compute_segment_energy_soc(
            route_id=route_id,
            start_step=step_idx,
            end_step=end_idx,
            speed_kmh=speed_kmh,
            ac_kw=ac_kw,
            steep_climb_override=steep_override,
        )

        required_soc = energy["required_soc_pct"]
        projected_arrival_soc = round(current_soc - required_soc, 1)
        soc_deficit = round(max(0.0, required_soc - current_soc), 1)

        # Flag IMPOSSIBLE_SINGLE_CHARGE if required SoC exceeds 100% or current SoC
        impossible_single_charge = (required_soc > 100.0) or (required_soc > current_soc)

        if impossible_single_charge:
            status_code = "IMPOSSIBLE_SINGLE_CHARGE"
            severity = "CRITICAL"
            summary = (
                f"IMPOSSIBLE_SINGLE_CHARGE: Destination requires {required_soc:.1f}% SoC "
                f"(+{energy['elevation_gain_m']:.0f}m climb, {energy['avg_curvature_deg']:.1f}° avg curve), "
                f"exceeding available {current_soc:.1f}% SoC by {soc_deficit:.1f}%."
            )
        elif projected_arrival_soc < 15.0:
            status_code = "LOW_ARRIVAL_BUFFER"
            severity = "WARNING"
            summary = (
                f"Tight Arrival Margin: Projected arrival SoC is {projected_arrival_soc:.1f}% "
                f"(below 15% safety threshold). Consider Eco-Coach or intermediate top-up."
            )
        else:
            status_code = "SINGLE_CHARGE_FEASIBLE"
            severity = "NOMINAL"
            summary = (
                f"Route Feasible on Single Charge: Requires {required_soc:.1f}% SoC "
                f"(includes {energy['regen_recovery_soc_pct']:.1f}% downhill regen credit). "
                f"Projected arrival SoC: {projected_arrival_soc:.1f}%."
            )

        # Effective dynamic range based on current topography consumption rate
        wh_per_km = round((energy["required_energy_kwh"] * 1000.0) / max(0.5, energy["distance_km"]), 1)
        cap_kwh = ROUTES.get(route_id, ROUTES["nandi_hills"])["battery_capacity_kwh"]
        available_kwh = (current_soc / 100.0) * cap_kwh
        dynamic_range_km = round(available_kwh / max(0.11, wh_per_km / 1000.0), 1)
        flat_epa_range_km = round((current_soc / 100.0) * 425.0, 1)

        return {
            "module_id": "M1_TOPOGRAPHY_RANGE",
            "title": "Topography & Curve Range Engine",
            "status_code": status_code,
            "severity": severity,
            "impossible_single_charge": impossible_single_charge,
            "current_soc_pct": round(current_soc, 1),
            "required_soc_pct": round(required_soc, 1),
            "projected_arrival_soc_pct": projected_arrival_soc,
            "soc_deficit_pct": soc_deficit,
            "remaining_distance_km": energy["distance_km"],
            "remaining_elevation_gain_m": energy["elevation_gain_m"],
            "remaining_elevation_drop_m": energy["elevation_drop_m"],
            "avg_remaining_curvature_deg": energy["avg_curvature_deg"],
            "max_remaining_curvature_deg": energy["max_curvature_deg"],
            "wh_per_km": wh_per_km,
            "dynamic_topo_range_km": dynamic_range_km,
            "flat_nominal_range_km": flat_epa_range_km,
            "range_delta_km": round(dynamic_range_km - flat_epa_range_km, 1),
            "eta_minutes": energy["travel_time_min"],
            "breakdown": {
                "base_drive_soc_pct": energy.get("base_drive_soc_pct", 0.2),
                "elevation_penalty_soc_pct": energy.get("elevation_penalty_soc_pct", 0.0),
                "regen_recovery_soc_pct": energy.get("regen_recovery_soc_pct", 0.0),
                "curvature_penalty_soc_pct": energy.get("curvature_penalty_soc_pct", 0.0),
                "ac_load_soc_pct": energy.get("ac_load_soc_pct", 0.1),
                "elevation_climb_wh_per_km": energy.get("elevation_climb_wh_per_km", 0.0),
                "regen_recovery_wh_per_km": energy.get("regen_recovery_wh_per_km", 0.0),
                "aero_drag_wh_per_km": energy.get("aero_drag_wh_per_km", 48.0),
                "curve_penalty_wh_per_km": energy.get("curve_penalty_wh_per_km", 0.0),
                "hvac_wh_per_km": energy.get("hvac_wh_per_km", 15.0),
            },
            "summary": summary,
            "directive": summary,
        }

    # -------------------------------------------------------------------------
    # MODULE 2: Smart Charger Rerouter
    # -------------------------------------------------------------------------
    def compute_module_2_charger_rerouter(
        self,
        telemetry: Dict[str, Any],
        chargers: List[Dict[str, Any]],
        module_1: Dict[str, Any],
        module_5: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        route_id = telemetry.get("route_id", "nandi_hills")
        points = self.get_dense_route(route_id)
        step_idx = int(telemetry.get("step_index", 0))
        cur_dist_km = float(telemetry.get("distance_traveled_km", 0.0))
        current_soc = float(telemetry.get("soc", 50.0))
        speed_kmh = float(telemetry.get("speed_kmh", 60.0))
        ac_kw = float(telemetry.get("ac_kw", 1.8))
        scenarios = telemetry.get("active_scenarios", {})
        steep_override = bool(scenarios.get("steep_climb", False))
        cap_kwh = ROUTES.get(route_id, ROUTES["nandi_hills"])["battery_capacity_kwh"]

        # Map predictive maintenance assessments by charger_id
        health_by_id: Dict[str, Dict[str, Any]] = {}
        if module_5 and isinstance(module_5.get("stations"), list):
            for st in module_5["stations"]:
                health_by_id[st["charger_id"]] = st

        evaluated_chargers: List[Dict[str, Any]] = []
        faulted_chargers: List[str] = []
        high_risk_excluded: List[str] = []

        for chg in chargers:
            chg_dist = float(chg.get("distance_along_route_km", 0.0))
            dist_to_chg = round(abs(chg_dist - cur_dist_km) + float(chg.get("detour_km", 0.3)), 2)
            is_ahead = chg_dist >= cur_dist_km - 3.0

            # Find waypoint step closest to charger
            chg_step = min(
                range(len(points)),
                key=lambda idx: abs(points[idx]["distance_km"] - chg_dist),
            )

            if chg_step >= step_idx:
                seg_energy = self._compute_segment_energy_soc(
                    route_id=route_id,
                    start_step=step_idx,
                    end_step=chg_step,
                    speed_kmh=speed_kmh,
                    ac_kw=ac_kw,
                    steep_climb_override=steep_override,
                )
                soc_to_chg = seg_energy["required_soc_pct"]
                eta_min = seg_energy["travel_time_min"]
            else:
                # Charger is behind vehicle (backtrack option if ahead charger is faulted)
                soc_to_chg = round((dist_to_chg * 0.165 / cap_kwh) * 100.0, 2)
                eta_min = round((dist_to_chg / max(40.0, speed_kmh)) * 60.0, 1)

            arrival_soc = round(current_soc - soc_to_chg, 1)
            status = chg.get("status", "ONLINE")
            if status in ("FAULT", "OFFLINE"):
                faulted_chargers.append(chg["name"])

            reachable = arrival_soc >= 3.0
            safe_15_buffer = arrival_soc >= 15.0

            # Charge duration to replenish to 80% SoC
            target_soc = 80.0
            kwh_to_add = max(10.0, ((target_soc - max(5.0, arrival_soc)) / 100.0) * cap_kwh)
            avg_charge_power = float(chg.get("max_power_kw", 150.0)) * 0.78
            charge_time_min = round((kwh_to_add / max(30.0, avg_charge_power)) * 60.0, 1)
            total_stop_min = round(charge_time_min + float(chg.get("estimated_wait_min", 0)), 1)

            # Predictive Maintenance Health integration
            cid = chg.get("charger_id", "")
            health_info = health_by_id.get(cid, {})
            health_risk_score = float(health_info.get("health_risk_score", 0.0))
            health_status = health_info.get("health_status", "Healthy")
            is_high_risk_excluded = (health_status == "Critical") or (health_risk_score >= 70.0)
            is_risk_deprioritized = (health_status == "Warning") and not is_high_risk_excluded

            if is_high_risk_excluded and chg["name"] not in faulted_chargers:
                high_risk_excluded.append(chg["name"])

            # Scoring function for optimal working charger recommendation
            if status != "ONLINE" or not reachable or is_high_risk_excluded:
                score = -999.0
            else:
                score = 100.0
                if is_ahead:
                    score += 25.0
                else:
                    score -= dist_to_chg * 1.4
                if safe_15_buffer:
                    score += 30.0
                elif arrival_soc >= 8.0:
                    score += 10.0
                score += (float(chg.get("max_power_kw", 150.0)) / 10.0)
                score -= float(chg.get("estimated_wait_min", 0)) * 2.2
                score -= dist_to_chg * 0.65
                # Deprioritize Warning-tier or elevated-risk stations
                if is_risk_deprioritized:
                    score -= health_risk_score * 0.85

            enriched = dict(chg)
            enriched.update({
                "distance_to_charger_km": dist_to_chg,
                "is_ahead": is_ahead,
                "soc_required_to_reach_pct": round(soc_to_chg, 1),
                "projected_arrival_soc_pct": arrival_soc,
                "eta_minutes": eta_min,
                "charge_time_to_80_min": charge_time_min,
                "total_stop_time_min": total_stop_min,
                "reachable": reachable,
                "meets_15pct_threshold": safe_15_buffer,
                "health_risk_score": round(health_risk_score, 1),
                "health_status": health_status,
                "excluded_high_risk": is_high_risk_excluded,
                "deprioritized_warning": is_risk_deprioritized,
                "suitability_score": round(score, 1),
            })
            evaluated_chargers.append(enriched)

        # Rank working reachable chargers (excluding Critical high-risk stations)
        working_candidates = [
            c for c in evaluated_chargers
            if c["status"] == "ONLINE" and c["reachable"] and not c["excluded_high_risk"]
        ]
        working_candidates.sort(key=lambda c: c["suitability_score"], reverse=True)
        recommended = working_candidates[0] if working_candidates else None

        # Determine whether rerouting is required (<15% arrival SoC, IMPOSSIBLE_SINGLE_CHARGE, Charger Fault, or High Risk Exclusion)
        needs_charge_stop = (
            module_1["impossible_single_charge"]
            or module_1["projected_arrival_soc_pct"] < 15.0
            or current_soc < 22.0
            or len(faulted_chargers) > 0
            or len(high_risk_excluded) > 0
        )

        if recommended and needs_charge_stop:
            if len(faulted_chargers) > 0 or len(high_risk_excluded) > 0:
                bypassed_name = faulted_chargers[0] if faulted_chargers else high_risk_excluded[0]
                reroute_status = "FAULT_FAILOVER_REROUTE" if faulted_chargers else "HIGH_RISK_BYPASS_REROUTE"
                severity = "CRITICAL" if module_1["impossible_single_charge"] else "WARNING"
                reason = (
                    f"{'Charger Fault' if faulted_chargers else 'High Predictive Failure Risk'} detected at {bypassed_name}. "
                    f"Auto-rerouting to {recommended['name']} ({recommended['max_power_kw']:.0f} kW, "
                    f"Health: {recommended['health_status']}, {recommended['available_stalls']}/{recommended['total_stalls']} stalls free) — "
                    f"arrive at {recommended['projected_arrival_soc_pct']:.1f}% SoC in {recommended['eta_minutes']:.0f} min."
                )
            elif module_1["impossible_single_charge"] or current_soc < 20.0:
                reroute_status = "CRITICAL_DIVERT_BEFORE_15PCT"
                severity = "CRITICAL"
                reason = (
                    f"SoC projected to drop below 15% safety floor before summit. "
                    f"Diverting now to {recommended['name']} ({recommended['distance_to_charger_km']:.1f} km) "
                    f"with {recommended['projected_arrival_soc_pct']:.1f}% arrival SoC."
                )
            else:
                reroute_status = "PREEMPTIVE_TOPUP_RECOMMENDED"
                severity = "WARNING"
                reason = (
                    f"Preemptive stop advised at {recommended['name']} ({recommended['max_power_kw']:.0f} kW) "
                    f"to maintain >15% reserve buffer."
                )
        elif not recommended and needs_charge_stop:
            reroute_status = "NO_REACHABLE_CHARGER_ECO_REQUIRED"
            severity = "CRITICAL"
            reason = "All nearby chargers unreachable at current speed/AC load. Engage Dynamic Eco-Coach immediately."
        else:
            reroute_status = "STANDBY_CORRIDOR_HEALTHY"
            severity = "NOMINAL"
            reason = (
                f"All {len(evaluated_chargers)} corridor hubs online. Standby backup: "
                f"{recommended['name'] if recommended else 'N/A'}."
            )

        return {
            "module_id": "M2_SMART_REROUTER",
            "title": "Smart Charger Rerouter",
            "reroute_status": reroute_status,
            "severity": severity,
            "reroute_active": needs_charge_stop and (recommended is not None),
            "faulted_chargers": faulted_chargers,
            "high_risk_excluded_chargers": high_risk_excluded,
            "recommended_charger": recommended,
            "all_chargers": evaluated_chargers,
            "reason": reason,
        }

    # -------------------------------------------------------------------------
    # MODULE 3: Thermal Stress & SoH Guard
    # -------------------------------------------------------------------------
    def compute_module_3_thermal_soh_guard(
        self,
        telemetry: Dict[str, Any],
    ) -> Dict[str, Any]:
        route_id = telemetry.get("route_id", "nandi_hills")
        cap_kwh = ROUTES.get(route_id, ROUTES["nandi_hills"])["battery_capacity_kwh"]

        temp_c = float(telemetry.get("battery_temp_c", 32.0))
        current_a = float(telemetry.get("current_draw_a", 90.0))
        power_kw = float(telemetry.get("power_kw", 35.0))
        ac_kw = float(telemetry.get("ac_kw", 1.8))
        c_rate = round(abs(power_kw) / cap_kwh, 2)

        temp_spike = temp_c > 42.0
        high_current = abs(current_a) > 165.0 or c_rate > 1.05
        thermal_margin_c = round(42.0 - temp_c, 1)

        # Micro-degradation adjustment when operating above 42°C
        if temp_spike:
            self.soh_pct = max(96.10, round(self.soh_pct - 0.003, 3))

        if temp_spike and high_current:
            thermal_state = "CRITICAL_THERMAL_AND_CURRENT_SPIKE"
            severity = "CRITICAL"
            chiller_mode = "MAX_CHILLER_BOOST_100PCT"
            power_limit_kw = 75.0
            recommendation = (
                f"CELL TEMP SPIKE ({temp_c:.1f}°C > 42.0°C limit) + High Current ({current_a:.0f}A). "
                "Diverting refrigerant loop to battery cold-plate, capping inverter draw to 75 kW, and reducing cabin AC."
            )
        elif temp_spike:
            thermal_state = "THERMAL_SPIKE_ALERT"
            severity = "CRITICAL"
            chiller_mode = "ACTIVE_LIQUID_COOLING_90PCT"
            power_limit_kw = 85.0
            recommendation = (
                f"Battery temperature at {temp_c:.1f}°C (+{abs(thermal_margin_c):.1f}°C over 42°C guard threshold). "
                "Engage Eco-Cooling loop and reduce cabin HVAC load by 45% to prevent SEI layer degradation."
            )
        elif high_current or temp_c >= 38.0:
            thermal_state = "ELEVATED_LOAD_STRESS"
            severity = "WARNING"
            chiller_mode = "PROACTIVE_CHILLER_65PCT"
            power_limit_kw = 115.0
            recommendation = (
                f"High thermal/current load ({temp_c:.1f}°C, {current_a:.0f}A / {c_rate:.2f}C). "
                "Pre-cooling battery manifold to prevent >42°C thermal excursion on steep grade."
            )
        else:
            thermal_state = "OPTIMAL_THERMAL_WINDOW"
            severity = "NOMINAL"
            chiller_mode = "BALANCED_LOOP_25PCT"
            power_limit_kw = 160.0
            recommendation = (
                f"Pack cells within optimal 25°C–38°C window ({temp_c:.1f}°C, margin +{thermal_margin_c:.1f}°C). "
                "Zero accelerated SoH lithium plating risk."
            )

        # Estimate internal resistance & cell delta
        cell_delta_mv = round(12.0 + max(0.0, temp_c - 30.0) * 1.8 + (abs(current_a) / 25.0), 1)
        stress_index = min(100, int(max(8, ((temp_c - 25.0) / 22.0) * 65 + (c_rate / 1.5) * 35)))

        return {
            "module_id": "M3_THERMAL_SOH_GUARD",
            "title": "Thermal Stress & SoH Guard",
            "thermal_state": thermal_state,
            "severity": severity,
            "temp_spike_detected": temp_spike,
            "high_current_detected": high_current,
            "battery_temp_c": round(temp_c, 1),
            "threshold_temp_c": 42.0,
            "thermal_margin_c": thermal_margin_c,
            "current_draw_a": round(current_a, 1),
            "c_rate": c_rate,
            "soh_pct": round(self.soh_pct, 2),
            "cell_voltage_delta_mv": cell_delta_mv,
            "stress_index_0_100": stress_index,
            "chiller_mode": chiller_mode,
            "derated_power_limit_kw": power_limit_kw,
            "ac_load_kw": round(ac_kw, 2),
            "recommendation": recommendation,
        }

    # -------------------------------------------------------------------------
    # MODULE 4: Dynamic Eco-Coach
    # -------------------------------------------------------------------------
    def compute_module_4_dynamic_eco_coach(
        self,
        telemetry: Dict[str, Any],
        module_1: Dict[str, Any],
        module_2: Dict[str, Any],
        module_3: Dict[str, Any],
    ) -> Dict[str, Any]:
        route_id = telemetry.get("route_id", "nandi_hills")
        step_idx = int(telemetry.get("step_index", 0))
        points = self.get_dense_route(route_id)
        end_idx = len(points) - 1

        current_soc = float(telemetry.get("soc", 50.0))
        current_speed = float(telemetry.get("speed_kmh", 65.0))
        current_ac_kw = float(telemetry.get("ac_kw", 1.8))
        scenarios = telemetry.get("active_scenarios", {})
        steep_override = bool(scenarios.get("steep_climb", False))
        eco_active = bool(scenarios.get("eco_mode_active", False))

        baseline_req_soc = module_1["required_soc_pct"]
        projected_arrival_soc = module_1["projected_arrival_soc_pct"]

        # Search for optimal (speed_cap_kmh, ac_cap_kw) that maximizes arrival SoC buffer
        candidate_speeds = [80.0, 72.0, 65.0, 58.0, 52.0, 45.0]
        candidate_acs = [1.4, 1.0, 0.7, 0.4]

        best_speed = min(current_speed, 65.0)
        best_ac = min(current_ac_kw, 1.0)
        best_req_soc = baseline_req_soc

        target_safety_buffer_soc = 10.0
        found_feasible_to_dest = False

        for spd in candidate_speeds:
            for ac_val in candidate_acs:
                sim_res = self._compute_segment_energy_soc(
                    route_id=route_id,
                    start_step=step_idx,
                    end_step=end_idx,
                    speed_kmh=spd,
                    ac_kw=ac_val,
                    steep_climb_override=steep_override,
                )
                req = sim_res["required_soc_pct"]
                if req < best_req_soc:
                    best_req_soc = req
                    best_speed = spd
                    best_ac = ac_val
                if current_soc - req >= target_safety_buffer_soc:
                    best_speed = spd
                    best_ac = ac_val
                    best_req_soc = req
                    found_feasible_to_dest = True
                    break
            if found_feasible_to_dest:
                break

        soc_saved_pct = round(max(0.4, baseline_req_soc - best_req_soc), 1)
        cap_kwh = ROUTES.get(route_id, ROUTES["nandi_hills"])["battery_capacity_kwh"]
        energy_saved_kwh = round((soc_saved_pct / 100.0) * cap_kwh, 2)
        range_gained_km = round(energy_saved_kwh / 0.145, 1)
        ac_reduction_pct = round(
            max(0.0, ((current_ac_kw - best_ac) / max(0.5, current_ac_kw)) * 100.0), 0
        )
        new_projected_arrival_soc = round(current_soc - best_req_soc, 1)

        needs_intervention = (
            module_1["impossible_single_charge"]
            or projected_arrival_soc < 15.0
            or module_3["temp_spike_detected"]
        )

        if eco_active:
            coach_status = "ECO_PRESCRIPTION_ENGAGED"
            severity = "NOMINAL"
            target_label = "Destination Summit" if new_projected_arrival_soc >= 5.0 else "Nearest Working Charger"
            directive = (
                f"Eco-Coach Active: Speed capped at {best_speed:.0f} km/h & AC trimmed to {best_ac:.1f} kW. "
                f"Recovering +{soc_saved_pct:.1f}% SoC (+{range_gained_km:.1f} km) toward {target_label}."
            )
        elif needs_intervention:
            if new_projected_arrival_soc >= 4.0:
                coach_status = "PRESCRIPTION_UNLOCKS_DESTINATION"
                severity = "WARNING"
                target_label = "Final Destination (Single Charge)"
                directive = (
                    f"Cap speed to {best_speed:.0f} km/h and reduce AC by {ac_reduction_pct:.0f}% "
                    f"(to {best_ac:.1f} kW) to save {soc_saved_pct:.1f}% SoC (+{range_gained_km:.1f} km) "
                    f"and reach destination with {new_projected_arrival_soc:.1f}% SoC."
                )
            else:
                rec_chg = module_2.get("recommended_charger")
                chg_name = rec_chg["name"] if rec_chg else "Nearest Fast Charger"
                coach_status = "CRITICAL_DIVERT_PRESCRIPTION"
                severity = "CRITICAL"
                target_label = chg_name
                directive = (
                    f"Battery critical for direct summit climb. Cap speed to {best_speed:.0f} km/h and cut AC by "
                    f"{ac_reduction_pct:.0f}% ({best_ac:.1f} kW) to safely reach {chg_name} with +{soc_saved_pct:.1f}% extra buffer."
                )
        else:
            coach_status = "CRUISE_EFFICIENCY_OPTIMAL"
            severity = "NOMINAL"
            target_label = "Final Destination"
            directive = (
                f"Cruising within efficient envelope. Optional Eco trim ({best_speed:.0f} km/h, "
                f"{best_ac:.1f} kW AC) would save +{soc_saved_pct:.1f}% SoC (+{range_gained_km:.1f} km)."
            )

        return {
            "module_id": "M4_DYNAMIC_ECO_COACH",
            "title": "Dynamic Eco-Coach",
            "coach_status": coach_status,
            "severity": severity,
            "intervention_required": needs_intervention,
            "eco_mode_engaged": eco_active,
            "current_speed_kmh": round(current_speed, 1),
            "recommended_max_speed_kmh": round(best_speed, 0),
            "speed_reduction_kmh": round(max(0.0, current_speed - best_speed), 1),
            "current_ac_kw": round(current_ac_kw, 2),
            "recommended_ac_kw": round(best_ac, 2),
            "ac_reduction_pct": int(ac_reduction_pct),
            "soc_saved_pct": soc_saved_pct,
            "energy_saved_kwh": energy_saved_kwh,
            "range_gained_km": range_gained_km,
            "projected_arrival_soc_with_eco_pct": new_projected_arrival_soc,
            "target_destination_label": target_label,
            "directive": directive,
        }

    # -------------------------------------------------------------------------
    # MODULE 5: Predictive Charger Maintenance (Isolation Forest)
    # -------------------------------------------------------------------------
    def compute_module_5_predictive_maintenance(
        self,
        chargers: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        now_iso = datetime.now(timezone.utc).isoformat()
        station_assessments: List[Dict[str, Any]] = []
        maintenance_alerts: List[Dict[str, Any]] = []

        healthy_count = 0
        warning_count = 0
        critical_count = 0
        anomaly_count = 0
        risk_scores: List[float] = []

        for chg in chargers:
            cid = chg.get("charger_id", "UNKNOWN")
            name = chg.get("name", cid)
            max_kw = max(50.0, float(chg.get("max_power_kw", 150.0)))
            status = str(chg.get("status", "ONLINE")).upper()

            delivered_kw = float(chg.get("delivered_power_kw", max_kw * 0.92))
            reported_fluct_kw = float(chg.get("power_fluctuation_kw", 1.8))
            session_dur_min = float(chg.get("session_duration_min", 28.0))
            conn_failures = int(chg.get("connector_failures_24h", 0))
            uptime_pct = float(chg.get("uptime_pct_24h", 99.2))
            offline_events = int(chg.get("offline_events_24h", 0))

            if status in ("FAULT", "OFFLINE"):
                uptime_pct = min(uptime_pct, 72.0)
                offline_events = max(offline_events, 4)
                conn_failures = max(conn_failures, 3)

            hist = self.charger_telemetry_history.setdefault(
                cid, collections.deque(maxlen=30)
            )
            hist.append({
                "timestamp": now_iso,
                "delivered_power_kw": delivered_kw,
                "power_fluctuation_kw": reported_fluct_kw,
                "session_duration_min": session_dur_min,
                "connector_failures_24h": conn_failures,
                "uptime_pct_24h": uptime_pct,
                "offline_events_24h": offline_events,
            })

            # Combine reported fluctuation with rolling observed power std
            if len(hist) >= 3:
                recent_powers = [h["delivered_power_kw"] for h in hist]
                rolling_std_kw = float(np.std(recent_powers))
            else:
                rolling_std_kw = 0.0
            effective_fluct_kw = round(max(reported_fluct_kw, rolling_std_kw), 2)
            delivery_ratio = round(max(0.0, min(1.05, delivered_kw / max_kw)), 3)

            feature_vec = np.array([[
                effective_fluct_kw,
                delivery_ratio,
                session_dur_min,
                float(conn_failures),
                uptime_pct,
                float(offline_events),
            ]], dtype=float)

            iso_pred = int(self.charger_anomaly_model.predict(feature_vec)[0])
            iso_decision = float(self.charger_anomaly_model.decision_function(feature_vec)[0])
            # Convert decision_function (typical range ~[-0.28, +0.22]) into 0..100 anomaly intensity
            iso_anomaly_intensity = max(0.0, min(100.0, (0.16 - iso_decision) / 0.42 * 100.0))

            # Domain-weighted risk factors (0..100)
            fluct_risk = min(30.0, (effective_fluct_kw / 25.0) * 30.0)
            delivery_deficit_risk = min(20.0, max(0.0, (0.85 - delivery_ratio) / 0.55) * 20.0)
            session_dev = (
                max(0.0, 12.0 - session_dur_min) * 1.4
                if session_dur_min < 12.0
                else max(0.0, session_dur_min - 45.0) * 0.7
            )
            session_risk = min(15.0, session_dev)
            connector_risk = min(25.0, conn_failures * 6.5)
            uptime_risk = min(25.0, max(0.0, 98.0 - uptime_pct) * 1.1 + offline_events * 3.0)
            status_penalty = 25.0 if status in ("FAULT", "OFFLINE") else 0.0

            domain_risk = (
                fluct_risk
                + delivery_deficit_risk
                + session_risk
                + connector_risk
                + uptime_risk
                + status_penalty
            )
            health_risk_score = round(
                max(0.0, min(100.0, 0.35 * iso_anomaly_intensity + 0.65 * domain_risk)),
                1,
            )

            if health_risk_score >= 70.0 or status in ("FAULT", "OFFLINE"):
                health_status = "Critical"
                critical_count += 1
            elif health_risk_score >= 35.0:
                health_status = "Warning"
                warning_count += 1
            else:
                health_status = "Healthy"
                healthy_count += 1

            is_anomaly = (iso_pred == -1) or (health_risk_score >= 35.0)
            if is_anomaly:
                anomaly_count += 1

            detected_anomalies: List[str] = []
            recommended_actions: List[str] = []

            if effective_fluct_kw >= 8.0:
                detected_anomalies.append(
                    f"Charging power instability (±{effective_fluct_kw:.1f} kW fluctuation)"
                )
                recommended_actions.append(
                    "Inspect DC power module & liquid-cooled cable for thermal derating"
                )
            if delivery_ratio < 0.75:
                detected_anomalies.append(
                    f"Power output derating ({delivered_kw:.0f}/{max_kw:.0f} kW)"
                )
                recommended_actions.append(
                    "Verify rectifier bank load-sharing & grid phase balance"
                )
            if conn_failures >= 1:
                detected_anomalies.append(
                    f"Connector lock/handshake failures ({conn_failures} in 24h)"
                )
                recommended_actions.append(
                    "Run OCPP 2.0.1 CCS2 actuator & isolation bus diagnostics"
                )
            if uptime_pct < 95.0 or offline_events >= 2:
                detected_anomalies.append(
                    f"Intermittent connectivity ({uptime_pct:.1f}% uptime, {offline_events} drops)"
                )
                recommended_actions.append(
                    "Schedule remote OCPP modem reset & inspect site UPS backup"
                )
            if session_dur_min < 12.0:
                detected_anomalies.append(
                    f"Premature session termination ({session_dur_min:.1f} min avg)"
                )
                recommended_actions.append(
                    "Audit pilot-signal CP/PP handshake logs for premature aborts"
                )
            elif session_dur_min > 48.0:
                detected_anomalies.append(
                    f"Prolonged/stalled session duration ({session_dur_min:.1f} min)"
                )
                recommended_actions.append(
                    "Check thermal throttling curve & idle-fee metering relay"
                )
            if status in ("FAULT", "OFFLINE") and not detected_anomalies:
                detected_anomalies.append(f"Station reporting {status} state")
                recommended_actions.append(
                    "Dispatch field technician for immediate hardware triage"
                )

            if not recommended_actions:
                recommended_actions.append("Continue nominal 1.5s telemetry monitoring")

            trend_buf = self.charger_risk_trends.setdefault(
                cid, collections.deque(maxlen=16)
            )
            trend_buf.append({
                "timestamp": now_iso,
                "risk_score": health_risk_score,
                "health_status": health_status,
            })

            risk_scores.append(health_risk_score)
            station_record = {
                "charger_id": cid,
                "name": name,
                "status": status,
                "health_risk_score": health_risk_score,
                "health_status": health_status,
                "is_anomaly": is_anomaly,
                "isolation_forest_score": round(iso_decision, 4),
                "telemetry_metrics": {
                    "delivered_power_kw": round(delivered_kw, 1),
                    "max_power_kw": round(max_kw, 1),
                    "power_fluctuation_kw": effective_fluct_kw,
                    "session_duration_min": round(session_dur_min, 1),
                    "connector_failures_24h": conn_failures,
                    "uptime_pct_24h": round(uptime_pct, 1),
                    "offline_events_24h": offline_events,
                },
                "detected_anomalies": detected_anomalies,
                "recommended_actions": recommended_actions,
                "risk_trend": list(trend_buf),
            }
            station_assessments.append(station_record)

            if health_status in ("Warning", "Critical"):
                maintenance_alerts.append({
                    "charger_id": cid,
                    "station_name": name,
                    "severity": "CRITICAL" if health_status == "Critical" else "WARNING",
                    "health_risk_score": health_risk_score,
                    "health_status": health_status,
                    "anomalies": detected_anomalies,
                    "recommended_action": recommended_actions[0],
                    "timestamp": now_iso,
                })

        avg_risk = round(sum(risk_scores) / max(1, len(risk_scores)), 1)
        if critical_count > 0:
            overall_severity = "CRITICAL"
            fleet_status = "CRITICAL_MAINTENANCE_REQUIRED"
        elif warning_count > 0:
            overall_severity = "WARNING"
            fleet_status = "DEGRADED_CHARGER_WATCH"
        else:
            overall_severity = "NOMINAL"
            fleet_status = "CORRIDOR_HEALTHY"

        return {
            "module_id": "M5_PREDICTIVE_MAINTENANCE",
            "title": "Predictive Charger Maintenance",
            "model": "IsolationForest (scikit-learn)",
            "fleet_status": fleet_status,
            "severity": overall_severity,
            "total_stations": len(station_assessments),
            "healthy_count": healthy_count,
            "warning_count": warning_count,
            "critical_count": critical_count,
            "anomaly_count": anomaly_count,
            "avg_risk_score": avg_risk,
            "stations": station_assessments,
            "maintenance_alerts": maintenance_alerts,
        }

    # -------------------------------------------------------------------------
    # Pipeline Orchestrator -> Produces `ev-processed` & `ev-alerts`
    # -------------------------------------------------------------------------
    def evaluate_all(
        self,
        telemetry: Dict[str, Any],
        chargers: List[Dict[str, Any]],
    ) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
        m1 = self.compute_module_1_range_engine(telemetry)
        m5 = self.compute_module_5_predictive_maintenance(chargers)
        m2 = self.compute_module_2_charger_rerouter(telemetry, chargers, m1, module_5=m5)
        m3 = self.compute_module_3_thermal_soh_guard(telemetry)
        m4 = self.compute_module_4_dynamic_eco_coach(telemetry, m1, m2, m3)

        now_iso = datetime.now(timezone.utc).isoformat()
        alerts: List[Dict[str, Any]] = []

        def add_alert(module_tag: str, code: str, severity: str, title: str, message: str, directive: str = "") -> None:
            self.alert_seq += 1
            alerts.append({
                "alert_id": f"ALT-{self.alert_seq}",
                "timestamp": now_iso,
                "vehicle_id": telemetry.get("vehicle_id", "BOSCH-EV-2026-01"),
                "route_id": telemetry.get("route_id", "nandi_hills"),
                "module": module_tag,
                "code": code,
                "severity": severity,
                "title": title,
                "message": message,
                "directive": directive or m4.get("directive", "Engage Eco-Coach / Smart Rerouter"),
            })

        if m1["impossible_single_charge"]:
            add_alert(
                "MODULE 1 · RANGE ENGINE",
                "IMPOSSIBLE_SINGLE_CHARGE",
                "CRITICAL",
                "Impossible Single Charge Detected",
                m1["summary"],
            )
        elif m1["severity"] == "WARNING":
            add_alert(
                "MODULE 1 · RANGE ENGINE",
                "LOW_ARRIVAL_BUFFER",
                "WARNING",
                "Arrival SoC Below 15% Buffer",
                m1["summary"],
            )

        if m2["reroute_active"]:
            add_alert(
                "MODULE 2 · CHARGER REROUTER",
                m2["reroute_status"],
                m2["severity"],
                f"Auto-Reroute: {m2['recommended_charger']['name']}",
                m2["reason"],
            )

        if m3["temp_spike_detected"] or m3["high_current_detected"]:
            add_alert(
                "MODULE 3 · THERMAL & SoH GUARD",
                m3["thermal_state"],
                m3["severity"],
                f"Pack Thermal Guard ({m3['battery_temp_c']}°C)",
                m3["recommendation"],
            )

        if m4["intervention_required"] and not m4["eco_mode_engaged"]:
            add_alert(
                "MODULE 4 · DYNAMIC ECO-COACH",
                m4["coach_status"],
                m4["severity"],
                f"Eco Cap Advised: {m4['recommended_max_speed_kmh']:.0f} km/h · AC -{m4['ac_reduction_pct']}%",
                m4["directive"],
            )

        for maint_alert in m5.get("maintenance_alerts", []):
            if maint_alert.get("health_status") == "Critical":
                add_alert(
                    "MODULE 5 · PREDICTIVE MAINTENANCE",
                    f"CHARGER_{maint_alert['health_status'].upper()}_{maint_alert['charger_id']}",
                    maint_alert["severity"],
                    f"{maint_alert['health_status']} Charger Risk ({maint_alert['health_risk_score']:.0f}/100): {maint_alert['station_name']}",
                    f"{'; '.join(maint_alert['anomalies']) or 'Anomaly detected'}. Action: {maint_alert['recommended_action']}",
                    directive=maint_alert["recommended_action"],
                )

        route_id = telemetry.get("route_id", "nandi_hills")
        route_meta = ROUTES.get(route_id, ROUTES["nandi_hills"])

        processed_frame: Dict[str, Any] = {
            "timestamp": now_iso,
            "vehicle_id": telemetry.get("vehicle_id", "BOSCH-EV-2026-01"),
            "route": {
                "id": route_id,
                "name": route_meta["name"],
                "country": route_meta.get("country", "Global"),
                "region": route_meta["region"],
                "total_distance_km": route_meta["total_distance_km"],
                "battery_capacity_kwh": route_meta["battery_capacity_kwh"],
                "waypoints": self.get_dense_route(route_id),
            },
            "telemetry": telemetry,
            "chargers": m2["all_chargers"],
            "modules": {
                "module_1_range": m1,
                "module_2_rerouter": m2,
                "module_3_thermal": m3,
                "module_4_eco_coach": m4,
                "module_5_predictive_maintenance": m5,
            },
            "emitted_alerts": alerts,
        }

        return processed_frame, alerts
