import React from 'react';
import {
  BatteryCharging,
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  Mountain,
  CornerUpRight,
  Wind,
  ArrowDownRight,
} from 'lucide-react';

export default function SocComparisonGauge({ module1, telemetry }) {
  if (!module1) return null;

  const currentSoc = module1.current_soc_pct ?? 50;
  const requiredSoc = module1.required_soc_pct ?? 25;
  const arrivalSoc = module1.projected_arrival_soc_pct ?? 25;
  const isImpossible = module1.impossible_single_charge;
  const breakdown = module1.breakdown || {};

  // Dual Concentric Arc SVG Geometry
  const radiusOuter = 72;
  const radiusInner = 54;
  const circumOuter = 2 * Math.PI * radiusOuter;
  const circumInner = 2 * Math.PI * radiusInner;
  const arcFraction = 0.75; // 270-degree cockpit dial

  const clampedCurrent = Math.max(0, Math.min(100, currentSoc));
  const clampedRequired = Math.max(0, Math.min(100, requiredSoc));

  const dashOuter = circumOuter * arcFraction;
  const offsetOuter = dashOuter * (1 - clampedCurrent / 100);

  const dashInner = circumInner * arcFraction;
  const offsetInner = dashInner * (1 - clampedRequired / 100);

  const currentArcColor =
    currentSoc < 20 ? '#F43F5E' : currentSoc < 35 ? '#F59E0B' : '#06B6D4';
  const requiredArcColor = isImpossible
    ? '#F43F5E'
    : arrivalSoc < 15
    ? '#F59E0B'
    : '#10B981';

  return (
    <div
      className={`bg-[#0B101B] border rounded-xl p-4 flex flex-col justify-between shadow-2xl transition-colors ${
        isImpossible
          ? 'border-rose-500/70 shadow-rose-950/30'
          : arrivalSoc < 15
          ? 'border-amber-500/50'
          : 'border-slate-800/90'
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-500/30">
              MODULE 1
            </span>
            <h2 className="font-display font-bold text-sm uppercase tracking-wide text-slate-100">
              Topography & Curve Range Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time SoC vs. Route Required-SoC (Elevation + Regen + Curvature + Aero + HVAC)
          </p>
        </div>

        {/* Status Flag Pill */}
        {isImpossible ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-950/90 border border-rose-500 text-rose-200 font-mono text-xs font-bold animate-pulse shrink-0">
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            IMPOSSIBLE_SINGLE_CHARGE
          </div>
        ) : arrivalSoc < 15 ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-950/80 border border-amber-500/60 text-amber-200 font-mono text-xs font-bold shrink-0">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            LOW_ARRIVAL_BUFFER (&lt;15%)
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            SINGLE_CHARGE_FEASIBLE
          </div>
        )}
      </div>

      {/* Main Gauge + Readout Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center my-1">
        {/* Concentric Dual SVG Dial */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <svg width="176" height="162" viewBox="0 0 180 170" className="overflow-visible">
            <g transform="translate(90, 92) rotate(135)">
              {/* Outer Track (Current SoC) */}
              <circle
                r={radiusOuter}
                fill="none"
                stroke="#1E293B"
                strokeWidth="11"
                strokeDasharray={`${dashOuter} ${circumOuter}`}
                strokeLinecap="round"
              />
              <circle
                r={radiusOuter}
                fill="none"
                stroke={currentArcColor}
                strokeWidth="11"
                strokeDasharray={`${dashOuter} ${circumOuter}`}
                strokeDashoffset={offsetOuter}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
              />

              {/* Inner Track (Required SoC) */}
              <circle
                r={radiusInner}
                fill="none"
                stroke="#0F172A"
                strokeWidth="9"
                strokeDasharray={`${dashInner} ${circumInner}`}
                strokeLinecap="round"
              />
              <circle
                r={radiusInner}
                fill="none"
                stroke={requiredArcColor}
                strokeWidth="9"
                strokeDasharray={`${dashInner} ${circumInner}`}
                strokeDashoffset={offsetInner}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
              />
            </g>
          </svg>

          {/* Center Numeric Readout inside Dial */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-1 pointer-events-none">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Current SoC
            </span>
            <span className="font-mono font-bold text-2xl text-white tracking-tight">
              {currentSoc.toFixed(1)}%
            </span>
            <span
              className={`font-mono text-xs font-semibold mt-0.5 ${
                isImpossible
                  ? 'text-rose-400'
                  : arrivalSoc < 15
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              Req: {requiredSoc.toFixed(1)}%
            </span>
          </div>

          {/* Dial Legend */}
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 -mt-1">
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: currentArcColor }}
              />
              Outer: Available SoC
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: requiredArcColor }}
              />
              Inner: Required SoC
            </span>
          </div>
        </div>

        {/* Comparative Telemetry Metrics & Physics Breakdown */}
        <div className="md:col-span-7 space-y-3">
          {/* 3 Primary Key Performance Numbers */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Available SoC
              </div>
              <div className="font-mono font-bold text-lg text-cyan-300 mt-0.5">
                {currentSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                Topo Range: {module1.dynamic_topo_range_km} km
              </div>
            </div>

            <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Required SoC
              </div>
              <div
                className={`font-mono font-bold text-lg mt-0.5 ${
                  isImpossible ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                {requiredSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {module1.wh_per_km} Wh/km rate
              </div>
            </div>

            <div
              className={`border rounded-lg p-2.5 ${
                isImpossible
                  ? 'bg-rose-950/30 border-rose-500/60'
                  : arrivalSoc < 15
                  ? 'bg-amber-950/25 border-amber-500/50'
                  : 'bg-emerald-950/20 border-emerald-500/30'
              }`}
            >
              <div className="text-[10px] font-mono text-slate-300 uppercase">
                Arrival Buffer
              </div>
              <div
                className={`font-mono font-bold text-lg mt-0.5 ${
                  isImpossible
                    ? 'text-rose-400'
                    : arrivalSoc < 15
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {arrivalSoc >= 0 ? `+${arrivalSoc.toFixed(1)}%` : `${arrivalSoc.toFixed(1)}%`}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                {isImpossible ? `Deficit -${module1.soc_deficit_pct}%` : 'At Summit/Dest'}
              </div>
            </div>
          </div>

          {/* Required SoC Physics Decomposition Grid */}
          <div className="bg-[#070B12] border border-slate-800/80 rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400 uppercase">
                Physics Energy Budget Breakdown
              </span>
              <span className="text-slate-300">
                Rem: <b>{module1.remaining_distance_km} km</b> · ETA <b>{module1.eta_minutes}m</b>
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 text-center font-mono">
              <div className="bg-[#0D1322] border border-slate-800 rounded p-1.5">
                <div className="text-[9px] text-slate-400">Base Aero</div>
                <div className="text-xs font-bold text-slate-200">
                  +{breakdown.base_drive_soc_pct?.toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#0D1322] border border-amber-500/30 rounded p-1.5">
                <div className="text-[9px] text-amber-300">
                  +{module1.remaining_elevation_gain_m?.toFixed(0)}m Climb
                </div>
                <div className="text-xs font-bold text-amber-400">
                  +{breakdown.elevation_penalty_soc_pct?.toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#0D1322] border border-purple-500/30 rounded p-1.5">
                <div className="text-[9px] text-purple-300">
                  {module1.avg_remaining_curvature_deg?.toFixed(0)}° Curves
                </div>
                <div className="text-xs font-bold text-purple-400">
                  +{breakdown.curvature_penalty_soc_pct?.toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#0D1322] border border-sky-500/30 rounded p-1.5">
                <div className="text-[9px] text-sky-300">
                  AC ({telemetry?.ac_kw}kW)
                </div>
                <div className="text-xs font-bold text-sky-400">
                  +{breakdown.ac_load_soc_pct?.toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#0D1322] border border-emerald-500/30 rounded p-1.5">
                <div className="text-[9px] text-emerald-300">Regen Recov</div>
                <div className="text-xs font-bold text-emerald-400">
                  -{breakdown.regen_recovery_soc_pct?.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Engine Diagnostic Summary */}
      <div
        className={`mt-2 px-3 py-2 rounded-lg font-mono text-xs border flex items-center justify-between gap-2 ${
          isImpossible
            ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
            : arrivalSoc < 15
            ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
            : 'bg-[#070B12] border-slate-800 text-slate-300'
        }`}
      >
        <span className="truncate">{module1.summary}</span>
        <span className="text-[11px] text-slate-400 shrink-0">
          Topo Δ vs EPA Flat:{' '}
          <b className={module1.range_delta_km < 0 ? 'text-amber-400' : 'text-emerald-400'}>
            {module1.range_delta_km >= 0 ? '+' : ''}
            {module1.range_delta_km} km
          </b>
        </span>
      </div>
    </div>
  );
}
