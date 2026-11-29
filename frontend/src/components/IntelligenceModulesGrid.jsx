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
  ArrowRight,
  ShieldCheck,
  Cpu,
  Info,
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* =====================================================================
          MODULE 2: SMART CHARGER REROUTER
      ===================================================================== */}
      <div
        className={`bg-white border rounded-2xl p-5 flex flex-col justify-between shadow-premium transition-all ${
          module2?.reroute_active
            ? 'border-sky-300 ring-2 ring-sky-500/10'
            : 'border-slate-200/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                MODULE 02
              </span>
              <h3 className="font-display font-bold text-base text-platform-navy tracking-tight">
                Smart Charger Rerouter
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                module2?.reroute_active
                  ? 'bg-sky-50 text-sky-700 border-sky-300 animate-pulse'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {module2?.reroute_status || 'STANDBY'}
            </span>
          </div>

          <p className="text-xs text-platform-muted mb-4">
            Autonomous corridor charger recommendations before SoC drops below 15% floor.
          </p>

          {/* Highlighted Recommended Optimal Charger Box */}
          {recCharger ? (
            <div
              className={`rounded-xl p-3.5 border mb-3.5 transition-all ${
                module2?.reroute_active
                  ? 'bg-sky-50/70 border-sky-300 ring-1 ring-sky-400/20'
                  : 'bg-platform-bg border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-700 font-bold flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-sky-600" />
                  {module2?.reroute_active
                    ? 'ACTIVE REROUTE TARGET'
                    : 'OPTIMAL STANDBY HUB'}
                </span>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {recCharger.max_power_kw} kW DC
                </span>
              </div>

              <div className="font-display font-bold text-base text-platform-navy mt-1.5">
                {recCharger.name}
              </div>

              <div className="grid grid-cols-4 gap-2 mt-2.5 pt-2.5 border-t border-slate-200/80 font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-platform-muted font-semibold">Dist</div>
                  <div className="font-bold text-platform-navy">
                    {recCharger.distance_to_charger_km}km
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-platform-muted font-semibold">Arr SoC</div>
                  <div
                    className={`font-bold ${
                      recCharger.projected_arrival_soc_pct >= 15
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {recCharger.projected_arrival_soc_pct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-platform-muted font-semibold">Stalls</div>
                  <div className="font-bold text-sky-600">
                    {recCharger.available_stalls}/{recCharger.total_stalls}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-platform-muted font-semibold">To 80%</div>
                  <div className="font-bold text-platform-navy">
                    {recCharger.charge_time_to_80_min}m
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl p-3.5 border border-rose-200 bg-rose-50 text-xs font-mono text-rose-700 mb-3.5">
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
                  className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center justify-between transition-all ${
                    isFault
                      ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                      : isRec
                      ? 'bg-sky-50/60 border-sky-200 text-sky-900'
                      : 'bg-platform-bg border-slate-200/80 text-platform-text'
                  }`}
                >
                  <div className="truncate pr-2">
                    <div className="font-semibold text-xs flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isFault ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                      />
                      <span className="truncate">{chg.name}</span>
                    </div>
                    <div className="text-[10px] text-platform-muted mt-0.5">
                      {chg.distance_to_charger_km}km · {chg.max_power_kw}kW · Wait {chg.estimated_wait_min}m
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isFault
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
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

        <div className="mt-3 pt-3 border-t border-slate-200 text-xs font-mono text-platform-muted flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
          <span>{module2?.reason || 'Monitoring corridor charging infrastructure.'}</span>
        </div>
      </div>

      {/* =====================================================================
          MODULE 3: THERMAL STRESS & SoH GUARD
      ===================================================================== */}
      <div
        className={`bg-white border rounded-2xl p-5 flex flex-col justify-between shadow-premium transition-all ${
          tempSpike
            ? 'border-rose-300 ring-2 ring-rose-500/10'
            : highCurrent
            ? 'border-amber-300 ring-2 ring-amber-500/10'
            : 'border-slate-200/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                MODULE 03
              </span>
              <h3 className="font-display font-bold text-base text-platform-navy tracking-tight">
                Thermal Stress &amp; SoH Guard
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                tempSpike
                  ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse'
                  : highCurrent
                  ? 'bg-amber-50 text-amber-700 border-amber-300'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {tempSpike ? 'SPIKE > 42°C' : module3?.thermal_state || 'NOMINAL'}
            </span>
          </div>

          <p className="text-xs text-platform-muted mb-4">
            Cell thermal excursion (&gt;42.0°C) &amp; C-rate discharge stress monitor.
          </p>

          {/* Cell Temperature Bar with 42°C Threshold Line */}
          <div className="bg-platform-bg border border-slate-200 rounded-xl p-3.5 mb-3.5">
            <div className="flex items-baseline justify-between font-mono mb-2">
              <span className="text-xs text-platform-muted font-semibold flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                PACK CELL TEMPERATURE
              </span>
              <div>
                <span
                  className={`text-2xl font-bold ${
                    tempSpike
                      ? 'text-rose-600'
                      : tempC >= 38
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {tempC.toFixed(1)}°C
                </span>
                <span className="text-xs text-slate-500 ml-1.5">
                  / 42.0°C Limit
                </span>
              </div>
            </div>

            {/* Thermometer Gauge Bar */}
            <div className="relative h-3.5 w-full bg-slate-200/80 rounded-full overflow-hidden border border-slate-300/60">
              <div
                className={`h-full transition-all duration-300 ${
                  tempSpike
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : tempC >= 38
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                    : 'bg-gradient-to-r from-sky-400 to-emerald-500'
                }`}
                style={{ width: `${tempPct}%` }}
              />
              {/* 42°C Critical Marker Line */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-rose-600 z-10"
                style={{ left: `${threshold42Pct}%` }}
                title="42.0°C Critical Thermal Guard Threshold"
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono text-platform-muted mt-1.5">
              <span>20°C Nominal</span>
              <span>
                Margin:{' '}
                <b
                  className={
                    (module3?.thermal_margin_c ?? 5) < 0
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }
                >
                  {(module3?.thermal_margin_c ?? 0) >= 0 ? '+' : ''}
                  {module3?.thermal_margin_c}°C
                </b>
              </span>
              <span className="text-rose-600 font-bold">42°C Guard</span>
            </div>
          </div>

          {/* 4-Metric Electrical & SoH Telemetry Grid */}
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="bg-platform-bg border border-slate-200/80 rounded-xl p-2.5 shadow-subtle">
              <div className="text-[10px] text-platform-muted uppercase font-semibold">Current / C-Rate</div>
              <div
                className={`font-bold text-sm mt-0.5 ${
                  highCurrent ? 'text-amber-600' : 'text-platform-navy'
                }`}
              >
                {module3?.current_draw_a} A{' '}
                <span className="text-xs text-platform-muted font-normal">({module3?.c_rate}C)</span>
              </div>
            </div>

            <div className="bg-platform-bg border border-slate-200/80 rounded-xl p-2.5 shadow-subtle">
              <div className="text-[10px] text-platform-muted uppercase font-semibold">State of Health (SoH)</div>
              <div className="font-bold text-sm text-emerald-600 mt-0.5">
                {module3?.soh_pct}%{' '}
                <span className="text-[10px] text-platform-muted font-normal">
                  (Δ {module3?.cell_voltage_delta_mv}mV)
                </span>
              </div>
            </div>

            <div className="bg-platform-bg border border-slate-200/80 rounded-xl p-2.5 shadow-subtle">
              <div className="text-[10px] text-platform-muted uppercase font-semibold">Cooling Mode</div>
              <div className="font-bold text-xs text-sky-700 mt-0.5 truncate">
                {module3?.chiller_mode}
              </div>
            </div>

            <div className="bg-platform-bg border border-slate-200/80 rounded-xl p-2.5 shadow-subtle">
              <div className="text-[10px] text-platform-muted uppercase font-semibold">Power Cap</div>
              <div className="font-bold text-sm text-platform-navy mt-0.5">
                {module3?.derated_power_limit_kw} kW
              </div>
            </div>
          </div>
        </div>

        <div
          className={`mt-3 pt-3 border-t text-xs font-mono flex items-start gap-1.5 ${
            tempSpike
              ? 'border-rose-200 text-rose-700'
              : 'border-slate-200 text-platform-muted'
          }`}
        >
          <Info className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
          <span>{module3?.recommendation || 'Cell degradation within standard boundaries.'}</span>
        </div>
      </div>

      {/* =====================================================================
          MODULE 4: DYNAMIC ECO-COACH
      ===================================================================== */}
      <div
        className={`bg-white border rounded-2xl p-5 flex flex-col justify-between shadow-premium transition-all ${
          module4?.eco_mode_engaged
            ? 'border-emerald-300 ring-2 ring-emerald-500/10'
            : module4?.intervention_required
            ? 'border-amber-300 ring-2 ring-amber-500/10'
            : 'border-slate-200/90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                MODULE 04
              </span>
              <h3 className="font-display font-bold text-base text-platform-navy tracking-tight">
                Dynamic Eco-Coach
              </h3>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                module4?.eco_mode_engaged
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : module4?.intervention_required
                  ? 'bg-amber-50 text-amber-700 border-amber-300 animate-pulse'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {module4?.eco_mode_engaged
                ? 'ECO LOCKED'
                : module4?.intervention_required
                ? 'ACTION ADVISED'
                : 'OPTIMAL'}
            </span>
          </div>

          <p className="text-xs text-platform-muted mb-4">
            Exact max speed cap &amp; HVAC reduction solver to guarantee safe arrival.
          </p>

          {/* Dual Prescription Cards: Max Speed Cap & AC Reduction */}
          <div className="grid grid-cols-2 gap-2.5 mb-3.5">
            <div className="bg-platform-bg border border-sky-200 rounded-xl p-3 shadow-subtle">
              <div className="text-[10px] font-mono text-platform-muted uppercase font-semibold flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-sky-600" />
                MAX SPEED CAP
              </div>
              <div className="font-mono font-bold text-2xl text-sky-600 mt-1">
                {module4?.recommended_max_speed_kmh}{' '}
                <span className="text-xs font-normal text-slate-500">km/h</span>
              </div>
              <div className="text-[10px] font-mono text-platform-muted mt-0.5">
                Current: <b className="text-platform-navy">{module4?.current_speed_kmh} km/h</b>
              </div>
            </div>

            <div className="bg-platform-bg border border-emerald-200 rounded-xl p-3 shadow-subtle">
              <div className="text-[10px] font-mono text-platform-muted uppercase font-semibold flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-emerald-600" />
                HVAC TRIM
              </div>
              <div className="font-mono font-bold text-2xl text-emerald-600 mt-1">
                -{module4?.ac_reduction_pct}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({module4?.recommended_ac_kw}kW)
                </span>
              </div>
              <div className="text-[10px] font-mono text-platform-muted mt-0.5">
                Current: <b className="text-platform-navy">{module4?.current_ac_kw} kW</b>
              </div>
            </div>
          </div>

          {/* Recovered Range & SoC Savings Banner */}
          <div className="bg-platform-bg border border-slate-200 rounded-xl p-3 mb-3.5 font-mono text-xs flex items-center justify-between shadow-subtle">
            <div>
              <div className="text-[10px] text-platform-muted uppercase font-semibold">
                ECO RECOVERY GAIN
              </div>
              <div className="text-emerald-700 font-bold text-sm mt-0.5">
                +{module4?.soc_saved_pct}% SoC · +{module4?.range_gained_km} km
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-platform-muted uppercase font-semibold">
                NEW ARRIVAL SoC
              </div>
              <div
                className={`font-bold text-sm mt-0.5 ${
                  (module4?.projected_arrival_soc_with_eco_pct ?? 0) >= 8
                    ? 'text-emerald-600'
                    : 'text-amber-600'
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
            className={`w-full py-2.5 px-4 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all border shadow-sm ${
              module4?.eco_mode_engaged
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-sky-600 hover:bg-sky-500 border-sky-500 text-white shadow-glow-sky'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {module4?.eco_mode_engaged
              ? `ECO-COACH ACTIVE (${module4?.recommended_max_speed_kmh} KM/H · ${module4?.recommended_ac_kw} KW)`
              : `APPLY ECO-COACH CAP (${module4?.recommended_max_speed_kmh} KM/H & -${module4?.ac_reduction_pct}% AC)`}
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-200 text-xs font-mono text-platform-muted flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
          <span>{module4?.directive || 'Cruising within energy-efficient envelope.'}</span>
        </div>
      </div>
    </div>
  );
}