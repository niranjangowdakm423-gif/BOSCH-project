import React from 'react';
import {
  Zap,
  Thermometer,
  Gauge,
  ShieldAlert,
  Navigation,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Wind,
  Activity,
} from 'lucide-react';

export default function IntelligenceModulesGrid({
  module2,
  module3,
  module4,
  onTrigger,
}) {
  const recCharger = module2?.recommended_charger;
  const allChargers = module2?.all_chargers || [];

  const tempC = module3?.battery_temp_c ?? 32;
  const tempSpike = module3?.temp_spike_detected;
  const highCurrent = module3?.high_current_detected;
  const tempPct = Math.max(5, Math.min(100, ((tempC - 20) / 32) * 100));
  const threshold42Pct = ((42 - 20) / 32) * 100; // 68.75% mark on thermometer

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* =====================================================================
          MODULE 2: SMART CHARGER REROUTER
      ===================================================================== */}
      <div
        className={`bg-[#0B101B] border rounded-xl p-4 flex flex-col justify-between shadow-xl transition-colors ${
          module2?.reroute_active
            ? 'border-sky-500/70 shadow-sky-950/25'
            : 'border-slate-800/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-sky-950/80 text-sky-300 border border-sky-500/30">
                MODULE 2
              </span>
              <h3 className="font-display font-bold text-sm uppercase tracking-wide text-slate-100">
                Smart Charger Rerouter
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                module2?.reroute_active
                  ? 'bg-sky-950 text-sky-300 border-sky-400/60 animate-pulse'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              {module2?.reroute_status || 'STANDBY'}
            </span>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Auto-recommends optimal healthy charger before SoC drops below 15% floor
          </p>

          {/* Highlighted Recommended Optimal Charger Box */}
          {recCharger ? (
            <div
              className={`rounded-lg p-3 border mb-3 ${
                module2?.reroute_active
                  ? 'bg-sky-950/35 border-sky-500/50'
                  : 'bg-[#070B12] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-bold flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  {module2?.reroute_active
                    ? 'ACTIVE REROUTE TARGET'
                    : 'OPTIMAL STANDBY HUB'}
                </span>
                <span className="font-mono text-xs font-bold text-emerald-400">
                  {recCharger.max_power_kw} kW DC
                </span>
              </div>

              <div className="font-display font-bold text-sm text-white mt-1">
                {recCharger.name}
              </div>

              <div className="grid grid-cols-4 gap-1.5 mt-2 pt-2 border-t border-slate-800/80 font-mono text-[11px]">
                <div>
                  <div className="text-[9px] text-slate-400">Dist</div>
                  <div className="font-bold text-slate-200">
                    {recCharger.distance_to_charger_km}km
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">Arr SoC</div>
                  <div
                    className={`font-bold ${
                      recCharger.projected_arrival_soc_pct >= 15
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {recCharger.projected_arrival_soc_pct}%
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">Stalls</div>
                  <div className="font-bold text-cyan-300">
                    {recCharger.available_stalls}/{recCharger.total_stalls}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">To 80%</div>
                  <div className="font-bold text-slate-200">
                    {recCharger.charge_time_to_80_min}m
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg p-3 border border-rose-500/40 bg-rose-950/30 text-xs font-mono text-rose-200 mb-3">
              No reachable charger at current draw. Engage Eco-Coach immediately.
            </div>
          )}

          {/* Live Corridor Chargers Matrix */}
          <div className="space-y-1.5 max-h-[148px] overflow-y-auto pr-1">
            {allChargers.map((chg) => {
              const isFault = chg.status === 'FAULT';
              const isRec =
                recCharger && recCharger.charger_id === chg.charger_id;
              return (
                <div
                  key={chg.charger_id}
                  className={`px-2.5 py-1.5 rounded border text-xs font-mono flex items-center justify-between ${
                    isFault
                      ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                      : isRec
                      ? 'bg-sky-950/30 border-sky-500/40 text-sky-100'
                      : 'bg-[#070B12] border-slate-800/80 text-slate-300'
                  }`}
                >
                  <div className="truncate pr-2">
                    <div className="font-semibold text-[11px] flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isFault ? 'bg-rose-500' : 'bg-emerald-400'
                        }`}
                      />
                      <span className="truncate">{chg.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {chg.distance_to_charger_km}km · {chg.max_power_kw}kW · Wait{' '}
                      {chg.estimated_wait_min}m
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isFault
                          ? 'bg-rose-900/80 text-rose-200'
                          : 'bg-emerald-950 text-emerald-300'
                      }`}
                    >
                      {isFault ? 'FAULT' : `Arr ${chg.projected_arrival_soc_pct}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-300">
          {module2?.reason}
        </div>
      </div>

      {/* =====================================================================
          MODULE 3: THERMAL STRESS & SoH GUARD
      ===================================================================== */}
      <div
        className={`bg-[#0B101B] border rounded-xl p-4 flex flex-col justify-between shadow-xl transition-colors ${
          tempSpike
            ? 'border-rose-500/80 shadow-rose-950/30'
            : highCurrent
            ? 'border-amber-500/60'
            : 'border-slate-800/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-500/30">
                MODULE 3
              </span>
              <h3 className="font-display font-bold text-sm uppercase tracking-wide text-slate-100">
                Thermal Stress & SoH Guard
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                tempSpike
                  ? 'bg-rose-950 text-rose-200 border-rose-500 animate-pulse'
                  : highCurrent
                  ? 'bg-amber-950 text-amber-200 border-amber-500/50'
                  : 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {tempSpike ? 'SPIKE > 42°C' : module3?.thermal_state || 'NOMINAL'}
            </span>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Cell thermal excursion (&gt;42.0°C) &amp; C-rate discharge stress monitor
          </p>

          {/* Cell Temperature Bar with 42°C Threshold Line */}
          <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3 mb-3">
            <div className="flex items-baseline justify-between font-mono mb-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                PACK CELL TEMPERATURE
              </span>
              <div>
                <span
                  className={`text-xl font-bold ${
                    tempSpike
                      ? 'text-rose-400'
                      : tempC >= 38
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {tempC.toFixed(1)}°C
                </span>
                <span className="text-[11px] text-slate-500 ml-1.5">
                  / 42.0°C Limit
                </span>
              </div>
            </div>

            {/* Thermometer Gauge Bar */}
            <div className="relative h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  tempSpike
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : tempC >= 38
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                    : 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                }`}
                style={{ width: `${tempPct}%` }}
              />
              {/* 42°C Critical Marker Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-400 z-10"
                style={{ left: `${threshold42Pct}%` }}
                title="42.0°C Critical Thermal Guard Threshold"
              />
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
              <span>20°C</span>
              <span>
                Thermal Margin:{' '}
                <b
                  className={
                    (module3?.thermal_margin_c ?? 5) < 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }
                >
                  {(module3?.thermal_margin_c ?? 0) >= 0 ? '+' : ''}
                  {module3?.thermal_margin_c}°C
                </b>
              </span>
              <span className="text-rose-400 font-semibold">42°C Guard</span>
            </div>
          </div>

          {/* 4-Metric Electrical & SoH Telemetry Grid */}
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">PACK CURRENT / C-RATE</div>
              <div
                className={`font-bold text-sm mt-0.5 ${
                  highCurrent ? 'text-amber-300' : 'text-slate-100'
                }`}
              >
                {module3?.current_draw_a} A{' '}
                <span className="text-xs text-slate-400">({module3?.c_rate}C)</span>
              </div>
            </div>

            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">STATE OF HEALTH (SoH)</div>
              <div className="font-bold text-sm text-emerald-400 mt-0.5">
                {module3?.soh_pct}%{' '}
                <span className="text-[10px] text-slate-400">
                  (Δ {module3?.cell_voltage_delta_mv}mV)
                </span>
              </div>
            </div>

            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">COOLING LOOP MODE</div>
              <div className="font-bold text-[11px] text-cyan-300 mt-0.5 truncate">
                {module3?.chiller_mode}
              </div>
            </div>

            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">INVERTER POWER CAP</div>
              <div className="font-bold text-sm text-slate-100 mt-0.5">
                {module3?.derated_power_limit_kw} kW
              </div>
            </div>
          </div>
        </div>

        <div
          className={`mt-3 pt-2 border-t text-[11px] font-mono ${
            tempSpike
              ? 'border-rose-500/40 text-rose-200'
              : 'border-slate-800/80 text-slate-300'
          }`}
        >
          {module3?.recommendation}
        </div>
      </div>

      {/* =====================================================================
          MODULE 4: DYNAMIC ECO-COACH
      ===================================================================== */}
      <div
        className={`bg-[#0B101B] border rounded-xl p-4 flex flex-col justify-between shadow-xl transition-colors ${
          module4?.eco_mode_engaged
            ? 'border-emerald-500/70 shadow-emerald-950/20'
            : module4?.intervention_required
            ? 'border-amber-500/70'
            : 'border-slate-800/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                MODULE 4
              </span>
              <h3 className="font-display font-bold text-sm uppercase tracking-wide text-slate-100">
                Dynamic Eco-Coach
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                module4?.eco_mode_engaged
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-400'
                  : module4?.intervention_required
                  ? 'bg-amber-950 text-amber-200 border-amber-400 animate-pulse'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              {module4?.eco_mode_engaged
                ? 'ECO LOCKED'
                : module4?.intervention_required
                ? 'ACTION ADVISED'
                : 'OPTIMAL'}
            </span>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Exact max speed cap &amp; HVAC reduction solver to guarantee safe arrival
          </p>

          {/* Dual Prescription Cards: Max Speed Cap & AC Reduction */}
          <div className="grid grid-cols-2 gap-2.5 mb-3">
            <div className="bg-[#070B12] border border-cyan-500/30 rounded-lg p-3">
              <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                MAX SPEED CAP
              </div>
              <div className="font-mono font-bold text-2xl text-cyan-300 mt-1">
                {module4?.recommended_max_speed_kmh}{' '}
                <span className="text-xs font-normal text-slate-400">km/h</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                Current: {module4?.current_speed_kmh} km/h
              </div>
            </div>

            <div className="bg-[#070B12] border border-emerald-500/30 rounded-lg p-3">
              <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-emerald-400" />
                HVAC / AC TRIM
              </div>
              <div className="font-mono font-bold text-2xl text-emerald-400 mt-1">
                -{module4?.ac_reduction_pct}%{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({module4?.recommended_ac_kw}kW)
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                Current: {module4?.current_ac_kw} kW
              </div>
            </div>
          </div>

          {/* Recovered Range & SoC Savings Banner */}
          <div className="bg-[#070B12] border border-slate-800 rounded-lg p-2.5 mb-3 font-mono text-xs flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">
                ECO RECOVERY GAIN
              </div>
              <div className="text-emerald-400 font-bold text-sm">
                +{module4?.soc_saved_pct}% SoC · +{module4?.range_gained_km} km
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase">
                NEW ARRIVAL SoC
              </div>
              <div
                className={`font-bold text-sm ${
                  (module4?.projected_arrival_soc_with_eco_pct ?? 0) >= 8
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}
              >
                {module4?.projected_arrival_soc_with_eco_pct}%
              </div>
            </div>
          </div>

          {/* Interactive One-Click Apply Eco-Coach Prescription Button */}
          <button
            type="button"
            onClick={() =>
              onTrigger('apply_eco_coach', {
                eco_speed_cap: module4?.recommended_max_speed_kmh,
                eco_ac_cap: module4?.recommended_ac_kw,
              })
            }
            className={`w-full py-2 px-3 rounded-lg font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all border ${
              module4?.eco_mode_engaged
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 border-cyan-400/50 text-white shadow-lg shadow-cyan-950/50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {module4?.eco_mode_engaged
              ? `ECO-COACH ACTIVE (${module4?.recommended_max_speed_kmh} KM/H · ${module4?.recommended_ac_kw} KW)`
              : `APPLY ECO-COACH CAP (${module4?.recommended_max_speed_kmh} KM/H & -${module4?.ac_reduction_pct}% AC)`}
          </button>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-300">
          {module4?.directive}
        </div>
      </div>
    </div>
  );
}
