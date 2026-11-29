import React from 'react';
import {
  BatteryCharging,
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  Mountain,
  CornerUpRight,
  Wind,
  TrendingDown,
  Info,
} from 'lucide-react';

export default function MonochromeGauge({ module1, telemetry }) {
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
  const arcFraction = 0.75; // 270-degree cockpit dial

  const clampedCurrent = Math.max(0, Math.min(100, currentSoc));
  const clampedRequired = Math.max(0, Math.min(100, requiredSoc));

  const dashOuter = circumOuter * arcFraction;
  const offsetOuter = dashOuter * (1 - clampedCurrent / 100);

  const dashInner = circumInner * arcFraction;
  const offsetInner = dashInner * (1 - clampedRequired / 100);

  // Mayhem Wheels Tactical Palette
  const currentArcColor = '#FFFFFF';
  const requiredArcColor = isImpossible ? '#C90024' : arrivalSoc < 15 ? '#C94B47' : '#DDDDDD';

  return (
    <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 flex flex-col justify-between shadow-2xl">
      {/* Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-[2px] bg-[#1C1C1C] text-white border border-[#383838]">
              MODULE 01
            </span>
            <h2 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              TOPOGRAPHY &amp; CURVE RANGE ENGINE
            </h2>
          </div>

          {/* Tactical Status Flag */}
          {isImpossible ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-[2px] bg-[#C90024] text-white font-mono text-xs font-black shrink-0 animate-pulse tracking-wider">
              <AlertOctagon className="w-4 h-4 text-white" />
              <span>IMPOSSIBLE SINGLE CHARGE</span>
            </div>
          ) : arrivalSoc < 15 ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-[2px] bg-[#1C1C1C] border border-[#C90024] text-[#C90024] font-mono text-xs font-bold shrink-0 tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>LOW ARRIVAL BUFFER (&lt;15%)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-[2px] bg-[#1C1C1C] border border-[#383838] text-white font-mono text-xs font-bold shrink-0 tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              <span>SINGLE CHARGE FEASIBLE</span>
            </div>
          )}
        </div>
        <p className="text-xs text-[#777777] font-mono mb-4">
          Integrated elevation climb, downhill regen recovery, aero drag, road curvature, and HVAC energy consumption.
        </p>
      </div>

      {/* Main Gauge + Readout Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center my-1 bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-5">
        {/* Concentric Dual SVG Dial */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <svg width="180" height="166" viewBox="0 0 180 170" className="overflow-visible">
            <g transform="translate(90, 92) rotate(135)">
              {/* Outer Track (Current SoC) */}
              <circle
                r={radiusOuter}
                fill="none"
                stroke="#1C1C1C"
                strokeWidth="10"
                strokeDasharray={`${dashOuter} ${circumOuter}`}
                strokeLinecap="round"
              />
              <circle
                r={radiusOuter}
                fill="none"
                stroke={currentArcColor}
                strokeWidth="10"
                strokeDasharray={`${dashOuter} ${circumOuter}`}
                strokeDashoffset={offsetOuter}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />

              {/* Inner Track (Required SoC) */}
              <circle
                r={radiusInner}
                fill="none"
                stroke="#141414"
                strokeWidth="8"
                strokeDasharray={`${dashInner} ${circumInner}`}
                strokeLinecap="round"
              />
              <circle
                r={radiusInner}
                fill="none"
                stroke={requiredArcColor}
                strokeWidth="8"
                strokeDasharray={`${dashInner} ${circumInner}`}
                strokeDashoffset={offsetInner}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </g>
          </svg>

          {/* Center Numeric Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-1 pointer-events-none">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#777777]">
              Current SoC
            </span>
            <span className="font-display font-black italic text-4xl text-white tracking-tight">
              {currentSoc.toFixed(1)}%
            </span>
            <span
              className={`font-mono text-xs font-bold mt-1 px-2 py-0.5 rounded-[2px] ${
                isImpossible
                  ? 'bg-[#C90024] text-white'
                  : 'bg-[#1C1C1C] text-[#DDDDDD] border border-[#262626]'
              }`}
            >
              Req: {requiredSoc.toFixed(1)}%
            </span>
          </div>

          {/* Dial Legend */}
          <div className="flex items-center gap-4 text-[11px] font-mono text-[#AAAAAA] mt-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" />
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

        {/* Metrics Column */}
        <div className="md:col-span-7 space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-3 font-mono">
              <div className="text-[10px] text-[#777777] uppercase font-bold">Available</div>
              <div className="font-display font-black text-xl text-white mt-0.5">
                {currentSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] text-[#AAAAAA] mt-0.5">
                Range: {module1.dynamic_topo_range_km} km
              </div>
            </div>

            <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-3 font-mono">
              <div className="text-[10px] text-[#777777] uppercase font-bold">Required</div>
              <div className={`font-display font-black text-xl mt-0.5 ${isImpossible ? 'text-[#C90024]' : 'text-white'}`}>
                {requiredSoc.toFixed(1)}%
              </div>
              <div className="text-[10px] text-[#AAAAAA] mt-0.5">
                Rate: {module1.wh_per_km} Wh/km
              </div>
            </div>

            <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-3 font-mono">
              <div className="text-[10px] text-[#777777] uppercase font-bold">Buffer</div>
              <div className={`font-display font-black text-xl mt-0.5 ${isImpossible ? 'text-[#C90024]' : 'text-white'}`}>
                {arrivalSoc >= 0 ? `+${arrivalSoc.toFixed(1)}%` : `${arrivalSoc.toFixed(1)}%`}
              </div>
              <div className="text-[10px] text-[#AAAAAA] mt-0.5">
                {isImpossible ? `Deficit -${module1.soc_deficit_pct}%` : 'At Destination'}
              </div>
            </div>
          </div>

          {/* Required SoC Physics Decomposition Grid */}
          <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-3.5">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#777777] font-bold mb-2 flex items-center justify-between">
              <span>Dynamic Energy Rate Decomposition</span>
              <span className="text-white font-mono font-bold">{module1.wh_per_km} Wh/km</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className="bg-[#181818] p-2 rounded-[2px] border border-[#262626]">
                <span className="text-[10px] text-[#AAAAAA] flex items-center gap-1 font-semibold">
                  <Mountain className="w-3 h-3 text-[#C90024]" />
                  Elev Gain
                </span>
                <span className="font-bold text-white block mt-0.5">
                  +{breakdown.elevation_climb_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-[#181818] p-2 rounded-[2px] border border-[#262626]">
                <span className="text-[10px] text-[#AAAAAA] flex items-center gap-1 font-semibold">
                  <TrendingDown className="w-3 h-3 text-white" />
                  Regen (64%)
                </span>
                <span className="font-bold text-white block mt-0.5">
                  -{breakdown.regen_recovery_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-[#181818] p-2 rounded-[2px] border border-[#262626]">
                <span className="text-[10px] text-[#AAAAAA] flex items-center gap-1 font-semibold">
                  <Wind className="w-3 h-3 text-white" />
                  Aero Drag
                </span>
                <span className="font-bold text-white block mt-0.5">
                  +{breakdown.aero_drag_wh_per_km || 0} Wh
                </span>
              </div>

              <div className="bg-[#181818] p-2 rounded-[2px] border border-[#262626]">
                <span className="text-[10px] text-[#AAAAAA] flex items-center gap-1 font-semibold">
                  <CornerUpRight className="w-3 h-3 text-[#C90024]" />
                  Curves + AC
                </span>
                <span className="font-bold text-white block mt-0.5">
                  +{((breakdown.curve_penalty_wh_per_km || 0) + (breakdown.hvac_wh_per_km || 0)).toFixed(1)} Wh
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advisory Directive Footer */}
      <div className="mt-3 pt-3 border-t border-[#262626] flex items-center justify-between font-mono text-xs text-[#AAAAAA]">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#C90024]" />
          <span className="text-white font-medium">{module1.directive || 'Real-time telemetry nominal.'}</span>
        </div>
        <span className="text-[11px] text-[#777777]">
          Remaining: <b className="text-white">{module1.remaining_distance_km} km</b>
        </span>
      </div>
    </div>
  );
}