import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Mountain,
  Wind,
  CornerUpRight,
  Sparkles,
  Gauge,
  Sliders,
  Info,
  Zap,
} from 'lucide-react';

export default function EnergyAnalyticsPage({ state, onTrigger }) {
  const telemetry = state?.telemetry || {};
  const modules = state?.modules || {};
  const m1 = modules.module_1_range;
  const m4 = modules.module_4_eco_coach;
  const breakdown = m1?.breakdown || {};

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            ENERGY ANALYTICS.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            Physical energy budget decomposition // dynamic eco-coach closed-loop solver
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838] text-white font-bold">
            DYNAMIC RATE: <b className="text-[#C90024]">{m1?.wh_per_km || 185} WH/KM</b>
          </span>
        </div>
      </div>

      {/* Primary KPI Ribbon */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl font-mono">
          <span className="text-[10px] text-[#777777] uppercase font-bold">Net Consumption</span>
          <div className="font-display font-black italic text-3xl text-white mt-1">
            {m1?.wh_per_km || 185} <span className="text-xs font-normal text-[#777777]">Wh/km</span>
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">EPA Flat: 160 Wh/km</div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl font-mono">
          <span className="text-[10px] text-[#777777] uppercase font-bold">Regen Capture Efficiency</span>
          <div className="font-display font-black italic text-3xl text-white mt-1">
            64.0%
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            Recov: -{breakdown.regen_recovery_wh_per_km || 0} Wh/km
          </div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl font-mono">
          <span className="text-[10px] text-[#777777] uppercase font-bold">Eco Range Recovery</span>
          <div className="font-display font-black italic text-3xl text-white mt-1">
            +{m4?.range_gained_km || 0} <span className="text-xs font-normal text-[#777777]">km</span>
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">+{m4?.soc_saved_pct || 0}% SoC Preserved</div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl font-mono">
          <span className="text-[10px] text-[#777777] uppercase font-bold">Eco-Coach State</span>
          <div className="font-display font-black italic text-3xl text-white mt-1">
            {m4?.eco_mode_engaged ? 'LOCKED' : m4?.intervention_required ? 'REQUIRED' : 'OPTIMAL'}
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            {m4?.eco_mode_engaged ? 'Speed & AC capped' : 'Standard Cruise'}
          </div>
        </div>
      </div>

      {/* Physics Energy Decomposition Breakdown */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-5">
          <div>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              PHYSICAL ENERGY BUDGET DECOMPOSITION
            </h3>
            <p className="text-xs text-[#777777] font-mono mt-0.5">
              Specific mechanical and environmental factors contributing to real-time battery drain.
            </p>
          </div>
          <span className="text-xs font-mono text-white font-bold px-3 py-1 rounded-[2px] bg-[#C90024]">
            NET {m1?.wh_per_km} WH/KM
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 font-mono text-xs">
          {/* Base Rolling */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#777777] uppercase font-bold">Base Rolling</span>
              <div className="font-display font-black text-xl text-white mt-1">
                +110.0 <span className="text-xs font-normal text-[#777777]">Wh/km</span>
              </div>
            </div>
            <p className="text-[10px] text-[#777777] mt-3">Flat pavement tire friction &amp; drivetrain losses.</p>
          </div>

          {/* Elevation */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#AAAAAA] uppercase font-bold flex items-center gap-1">
                <Mountain className="w-3.5 h-3.5 text-[#C90024]" />
                Elevation Climb
              </span>
              <div className="font-display font-black text-xl text-white mt-1">
                +{breakdown.elevation_climb_wh_per_km || 0} <span className="text-xs font-normal text-[#777777]">Wh/km</span>
              </div>
            </div>
            <p className="text-[10px] text-[#777777] mt-3">Gravitational potential energy for mountain ascent.</p>
          </div>

          {/* Regen */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#AAAAAA] uppercase font-bold flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-white" />
                Downhill Regen
              </span>
              <div className="font-display font-black text-xl text-white mt-1">
                -{breakdown.regen_recovery_wh_per_km || 0} <span className="text-xs font-normal text-[#777777]">Wh/km</span>
              </div>
            </div>
            <p className="text-[10px] text-[#777777] mt-3">Kinetic &amp; gravitational energy captured at 64% efficiency.</p>
          </div>

          {/* Aero Drag */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#AAAAAA] uppercase font-bold flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-white" />
                Aerodynamic Drag
              </span>
              <div className="font-display font-black text-xl text-white mt-1">
                +{breakdown.aero_drag_wh_per_km || 0} <span className="text-xs font-normal text-[#777777]">Wh/km</span>
              </div>
            </div>
            <p className="text-[10px] text-[#777777] mt-3">Velocity squared (v²) aerodynamic air resistance.</p>
          </div>

          {/* HVAC & Road Curves */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#AAAAAA] uppercase font-bold flex items-center gap-1">
                <CornerUpRight className="w-3.5 h-3.5 text-[#C90024]" />
                HVAC + Curvature
              </span>
              <div className="font-display font-black text-xl text-white mt-1">
                +{((breakdown.curve_penalty_wh_per_km || 0) + (breakdown.hvac_wh_per_km || 0)).toFixed(1)} <span className="text-xs font-normal text-[#777777]">Wh/km</span>
              </div>
            </div>
            <p className="text-[10px] text-[#777777] mt-3">Cabin climate load and steering angle scrub resistance.</p>
          </div>
        </div>
      </div>

      {/* Module 4: Dynamic Eco-Coach Optimizer */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-[2px] bg-[#1C1C1C] text-white border border-[#383838]">
              MODULE 04
            </span>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              DYNAMIC ECO-COACH SOLVER
            </h3>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-[2px] bg-[#1C1C1C] border border-[#383838] text-white">
            {m4?.eco_mode_engaged ? 'ECO LOCKED' : m4?.intervention_required ? 'ACTION ADVISED' : 'OPTIMAL'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-5 font-mono">
              <div className="text-[10px] text-[#777777] uppercase font-bold flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-[#C90024]" />
                Recommended Max Speed Cap
              </div>
              <div className="font-display font-black italic text-4xl text-white mt-2">
                {m4?.recommended_max_speed_kmh} <span className="text-xs font-normal text-[#777777]">KM/H</span>
              </div>
              <div className="text-xs text-[#AAAAAA] mt-1">Current Speed: {m4?.current_speed_kmh} km/h</div>
            </div>

            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-5 font-mono">
              <div className="text-[10px] text-[#777777] uppercase font-bold flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-white" />
                Recommended HVAC Trim
              </div>
              <div className="font-display font-black italic text-4xl text-white mt-2">
                -{m4?.ac_reduction_pct}% <span className="text-xs font-normal text-[#777777]">({m4?.recommended_ac_kw} kW)</span>
              </div>
              <div className="text-xs text-[#AAAAAA] mt-1">Current Draw: {m4?.current_ac_kw} kW</div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 font-mono text-xs">
              <div className="text-[10px] text-[#777777] uppercase font-bold">New Arrival SoC Forecast</div>
              <div className="font-display font-black text-2xl text-white mt-1">
                {m4?.projected_arrival_soc_with_eco_pct}%
              </div>
              <div className="text-[11px] text-[#AAAAAA] mt-1">Safe destination reserve buffer guaranteed.</div>
            </div>

            <button
              type="button"
              onClick={() =>
                onTrigger('apply_eco_coach', {
                  eco_speed_cap: m4?.recommended_max_speed_kmh,
                  eco_ac_cap: m4?.recommended_ac_kw,
                })
              }
              className={`w-full py-3.5 px-4 rounded-[2px] font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                m4?.eco_mode_engaged
                  ? 'bg-white text-black'
                  : 'mayhem-btn-crimson'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {m4?.eco_mode_engaged
                  ? `ECO-COACH LOCKED (${m4?.recommended_max_speed_kmh} KM/H · ${m4?.recommended_ac_kw} KW)`
                  : `APPLY ECO-COACH CAP (${m4?.recommended_max_speed_kmh} KM/H & -${m4?.ac_reduction_pct}% AC)`}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-[#262626] text-xs font-mono text-[#DDDDDD] flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#C90024] shrink-0" />
          <span>{m4?.directive || 'Cruising within energy-efficient envelope.'}</span>
        </div>
      </div>
    </div>
  );
}