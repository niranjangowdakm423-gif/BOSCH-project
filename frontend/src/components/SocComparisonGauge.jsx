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
  Gauge,
  Zap,
  TrendingDown,
  Info,
} from 'lucide-react';

export default function SocComparisonGauge({ module1, telemetry }) {
  if (!module1) return null;

  const currentSoc = module1.current_soc_pct ?? 50;
  const requiredSoc = module1.required_soc_pct ?? 25;
  const arrivalSoc = module1.projected_arrival_soc_pct ?? 25;
  const isImpossible = module1.impossible_single_charge;
  const breakdown = module1.breakdown || {};

  // Dual Concentric Arc SVG Geometry
  const radiusOuter = 74;
  const radiusInner = 56;
  const circumOuter = 2 * Math.PI * radiusOuter;
  const circumInner = 2 * Math.PI * radiusInner;
  const arcFraction = 0.75; // 270-degree precision cockpit dial

  const clampedCurrent = Math.max(0, Math.min(100, currentSoc));
  const clampedRequired = Math.max(0, Math.min(100, requiredSoc));

  const dashOuter = circumOuter * arcFraction;
  const offsetOuter = dashOuter * (1 - clampedCurrent / 100);

  const dashInner = circumInner * arcFraction;
  const offsetInner = dashInner * (1 - clampedRequired / 100);

  const currentArcColor =
    currentSoc < 20 ? '#EF4444' : currentSoc < 35 ? '#F59E0B' : '#0284C7';
  const requiredArcColor = isImpossible
    ? '#EF4444'
    : arrivalSoc < 15
    ? '#F59E0B'
    : '#10B981';

  return (
    <div
      className={`bg-white border rounded-2xl p-5 flex flex-col justify-between shadow-premium transition-all ${
        isImpossible
          ? 'border-rose-300 ring-2 ring-rose-500/10'
          : arrivalSoc < 15
          ? 'border-amber-300 ring-2 ring-amber-500/10'
          : 'border-slate-200/90'
      }`}
    >
      {/* Header Row */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
              MODULE 01
            </span>
            <div>
              <h2 className="font-display font-bold text-base text-platform-navy tracking-tight">
                Topography &amp; Curve Range Engine
              </h2>
            </div>
          </div>

          {/* Status Flag Pill */}
          {isImpossible ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-mono text-xs font-bold shrink-0 animate-pulse">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              <span>IMPOSSIBLE SINGLE CHARGE</span>
            </div>
          ) : arrivalSoc < 15 ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-mono text-xs font-bold shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>LOW ARRIVAL BUFFER (&lt;15%)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-bold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>SINGLE CHARGE FEASIBLE</span>
            </div>
          )}
        </div>
        <p className="text-xs text-platform-muted mb-4">
          Integrated elevation climb, downhill regen recovery, aero drag, road curvature, and HVAC energy consumption.
        </p>
      </div>

      {/* Main Gauge + Readout Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center my-1 bg-platform-bg/80 border border-slate-200/80 rounded-xl p-4">
        {/* Concentric Dual SVG Dial */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <svg width="180" height="166" viewBox="0 0 180 170" className="overflow-visible drop-shadow-sm">
            <g transform="translate(90, 92) rotate(135)">
              {/* Outer Track (Current SoC) */}
              <circle
                r={radiusOuter}
                fill="none"
                stroke="#E2E8F0"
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
                stroke="#CBD5E1"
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
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-platform-muted">
              Current SoC
            </span>
            <span className="font-mono font-bold text-3xl text-platform-navy tracking-tight">
              {currentSoc.toFixed(1)}%
            </span>
            <span
              className={`font-mono text-xs font-bold mt-0.5 px-2 py-0.5 rounded-full ${
                isImpossible
                  ? 'bg-rose-100 text-rose-700'
                  : arrivalSoc < 15
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              Req: {requiredSoc.toFixed(1)}%
            </span>
          </div>

          {/* Dial Legend */}
          <div className="flex items-center gap-4 text-[11px] font-mono text-platform-muted mt-1">
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: currentArcColor }}
              />
              Available SoC
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: requiredArcColor }}
              />
              Required SoC
            </span>
          </div>
        </div>

        {/* Comparative Telemetry Metrics & Physics Breakdown */}
        <div className="md:col-span-7 space-y-3">
          {/* 3 Primary Key Performance Numbers */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-subtle">
              <div className="text-[10px] font-mono text-platform-muted uppercase font-semibold">
                Available SoC
              </div>
              <div className="font-mono font-bold text-xl text-sky-600 mt-0.5">
                {currentSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                Range: <span className="font-semibold text-platform-navy">{module1.dynamic_topo_range_km} km</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-subtle">
              <div className="text-[10px] font-mono text-platform-muted uppercase font-semibold">
                Required SoC
              </div>
              <div
                className={`font-mono font-bold text-xl mt-0.5 ${
                  isImpossible ? 'text-rose-600' : 'text-slate-800'
                }`}
              >
                {requiredSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                Rate: <span className="font-semibold text-platform-navy">{module1.wh_per_km} Wh/km</span>
              </div>
            </div>

            <div
              className={`border rounded-xl p-3 shadow-subtle ${
                isImpossible
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : arrivalSoc < 15
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              <div className="text-[10px] font-mono uppercase font-semibold">
                Arrival Buffer
              </div>
              <div
                className={`font-mono font-bold text-xl mt-0.5 ${
                  isImpossible
                    ? 'text-rose-600'
                    : arrivalSoc < 15
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {arrivalSoc >= 0 ? `+${arrivalSoc.toFixed(1)}%` : `${arrivalSoc.toFixed(1)}%`}
              </div>
              <div className="text-[10px] font-mono opacity-80 mt-0.5">
                {isImpossible ? `Deficit: -${module1.soc_deficit_pct}%` : 'At Destination'}
              </div>
            </div>
          </div>

          {/* Required SoC Physics Decomposition Grid */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-subtle">
            <div className="text-[10px] font-mono uppercase tracking-wider text-platform-muted font-bold mb-2 flex items-center justify-between">
              <span>Dynamic Physics Energy Budget (Wh/km)</span>
              <span className="text-sky-600 font-semibold">{module1.wh_per_km} Wh/km</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className="bg-platform-bg p-2 rounded-lg border border-slate-200/60">
                <span className="text-[10px] text-platform-muted flex items-center gap-1">
                  <Mountain className="w-3 h-3 text-amber-500" />
                  Elev Gain
                </span>
                <span className="font-bold text-platform-navy block mt-0.5">
                  +{breakdown.elevation_climb_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-platform-bg p-2 rounded-lg border border-slate-200/60">
                <span className="text-[10px] text-platform-muted flex items-center gap-1">
                  <TrendingDown className="w-3 h-3 text-emerald-500" />
                  Regen (64%)
                </span>
                <span className="font-bold text-emerald-600 block mt-0.5">
                  -{breakdown.regen_recovery_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-platform-bg p-2 rounded-lg border border-slate-200/60">
                <span className="text-[10px] text-platform-muted flex items-center gap-1">
                  <Wind className="w-3 h-3 text-sky-500" />
                  Aero Drag
                </span>
                <span className="font-bold text-platform-navy block mt-0.5">
                  +{breakdown.aero_drag_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-platform-bg p-2 rounded-lg border border-slate-200/60">
                <span className="text-[10px] text-platform-muted flex items-center gap-1">
                  <CornerUpRight className="w-3 h-3 text-purple-500" />
                  Curve + HVAC
                </span>
                <span className="font-bold text-platform-navy block mt-0.5">
                  +{((breakdown.curve_penalty_wh_per_km || 0) + (breakdown.hvac_wh_per_km || 0)).toFixed(1)} Wh
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advisory Directive Footer */}
      <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs text-platform-muted">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-sky-500" />
          <span className="text-platform-text font-medium">{module1.directive || 'Real-time telemetry nominal.'}</span>
        </div>
        <span className="text-[11px] text-slate-400">
          Remaining: <b className="text-platform-navy">{module1.remaining_distance_km} km</b>
        </span>
      </div>
    </div>
  );
}
