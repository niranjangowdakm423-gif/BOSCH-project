import React, { useState } from 'react';
import {
  BatteryCharging,
  Gauge,
  Thermometer,
  Zap,
  Navigation,
  ArrowRight,
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Activity,
  Layers,
  ShieldCheck,
  Search,
  ExternalLink,
  Flame,
  Mountain,
} from 'lucide-react';

export default function OverviewPage({ state, onNavigate }) {
  const [activePanel, setActivePanel] = useState('02'); // '01' | '02' | '03' | '04'

  const telemetry = state?.telemetry || {};
  const route = state?.route || {};
  const modules = state?.modules || {};
  const alerts = state?.alerts || [];

  const m1 = modules.module_1_range;
  const m2 = modules.module_2_rerouter;
  const m3 = modules.module_3_thermal;
  const m4 = modules.module_4_eco_coach;

  const currentSoc = telemetry.soc ?? 50;
  const requiredSoc = m1?.required_soc_pct ?? 25;
  const topoRange = m1?.dynamic_topo_range_km ?? 220;
  const speed = telemetry.speed_kmh ?? 60;
  const temp = telemetry.battery_temp_c ?? 32;
  const soh = m3?.soh_pct ?? 98.5;

  return (
    <div className="space-y-10">
      {/* =====================================================================
          1. HERO BANNER — (MATCHES REFERENCE IMAGE 1)
      ===================================================================== */}
      <div className="relative min-h-[500px] lg:min-h-[540px] rounded-[3px] overflow-hidden border border-[#262626] bg-[#0A0A0A] flex flex-col justify-between p-6 sm:p-12 shadow-2xl">
        {/* Subtle Dark Automotive Backdrop Graphic */}
        <div className="absolute inset-0 z-0 bg-[#0A0A0A] mayhem-hero-vignette opacity-95">
          {/* Subtle Cyber Grid Lines */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#161616_1px,transparent_1px),linear-gradient(to_bottom,#161616_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40" />

          {/* High-Contrast Technical Graphic Silhouettes */}
          <div className="absolute right-0 top-0 bottom-0 w-full lg:w-2/3 opacity-20 pointer-events-none flex items-center justify-end pr-8">
            <svg viewBox="0 0 800 500" className="w-full h-full object-contain">
              <path
                d="M50 350 L200 340 L350 240 L500 240 L650 310 L750 330"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                fill="none"
                strokeDasharray="8 6"
              />
              <circle cx="200" cy="340" r="6" fill="#C90024" />
              <circle cx="350" cy="240" r="6" fill="#FFFFFF" />
              <circle cx="650" cy="310" r="6" fill="#C90024" />
            </svg>
          </div>
        </div>

        {/* Top Tagline */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#161616] border border-[#383838] rounded-[2px] font-mono text-[11px] uppercase tracking-widest text-[#DDDDDD] font-bold">
            <span className="w-2 h-2 rounded-full bg-[#C90024] animate-pulse" />
            <span>EVOVOLT // STREAMING TELEMETRY ENGINE</span>
          </div>
        </div>

        {/* Center Main Headline (Matches Image 1 Exact Typography Style) */}
        <div className="relative z-10 max-w-3xl my-6">
          <h2 className="font-display font-black uppercase tracking-wider text-white text-3xl sm:text-5xl lg:text-6xl leading-[1.05]">
            INTELLIGENT ENERGY // SMARTER MOBILITY.
          </h2>

          <div className="mt-4 flex items-baseline gap-4 flex-wrap">
            <span className="font-display font-black italic text-5xl sm:text-7xl lg:text-8xl text-white tracking-tighter">
              {currentSoc.toFixed(0)}% SOC
            </span>
            <span className="font-mono text-xl sm:text-2xl text-[#AAAAAA] font-bold">
              / {topoRange} KM RANGE
            </span>
          </div>

          <div className="mt-3 font-mono text-xs sm:text-sm text-[#777777] uppercase tracking-widest font-semibold">
            {route.name || 'BENGALURU → NANDI HILLS'} · CONFIGURE 2026 HACKATHON
          </div>

          {/* Crimson Action Button (Exact Mayhem Wheels Style) */}
          <div className="mt-8 flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate('route-planner')}
              className="mayhem-btn-crimson px-7 py-3.5 text-xs font-black tracking-widest flex items-center gap-2"
            >
              <span>INITIATE ROUTE SIMULATION</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('battery')}
              className="px-6 py-3.5 rounded-[2px] border border-white/40 bg-[#111111]/80 hover:bg-white hover:text-black font-mono text-xs uppercase font-bold tracking-widest text-white transition-all"
            >
              BATTERY INTELLIGENCE
            </button>
          </div>
        </div>

        {/* Bottom Status Ribbons (Matches Image 1 Floating Elements) */}
        <div className="relative z-10 pt-6 border-t border-[#262626]/80 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#AAAAAA]">
          <div className="flex items-center gap-4">
            <span className="w-7 h-7 rounded-full border border-[#383838] flex items-center justify-center text-white text-xs font-bold bg-[#111111]">
              ⚡
            </span>
            <span>CELL THERMAL GUARD: <b className="text-white">42.0°C LIMIT</b></span>
            <span className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">REGEN CAPTURE: <b className="text-white">64.0% EFF</b></span>
          </div>

          <div className="px-3.5 py-1.5 rounded-[3px] bg-[#111111] border border-[#383838] text-white font-mono text-[11px] font-bold flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#C90024] animate-ping" />
            <span>EVOVOLT // Live Stream</span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. "CHOOSE YOUR DIRECTION" — (MATCHES REFERENCE IMAGE 2)
      ===================================================================== */}
      <div className="space-y-4">
        {/* Massive Slanted Title */}
        <h2 className="mayhem-headline text-3xl sm:text-5xl lg:text-6xl text-white tracking-wide">
          CHOOSE YOUR DIRECTION.
        </h2>

        {/* 4 Interactive Accordion Showcase Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
          {/* Panel 01: STREET (BATTERY) */}
          <div
            onClick={() => setActivePanel('01')}
            className={`cursor-pointer rounded-[3px] border transition-all duration-300 relative overflow-hidden flex flex-col justify-between p-6 ${
              activePanel === '01'
                ? 'lg:col-span-6 bg-[#141414] border-white shadow-2xl'
                : 'lg:col-span-2 bg-[#0E0E0E] hover:bg-[#121212] border-[#262626]'
            }`}
          >
            {/* Top Index */}
            <div className="flex items-center justify-between text-xs font-mono text-[#777777]">
              <span className="font-bold">01</span>
              {activePanel === '01' && (
                <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-[2px] bg-[#C90024]">
                  ACTIVE MODULE
                </span>
              )}
            </div>

            {/* Collapsed State: Sideways Vertical Text */}
            {activePanel !== '01' ? (
              <div className="my-auto py-12 flex items-center justify-center">
                <span className="font-display font-black text-2xl sm:text-3xl tracking-widest text-[#DDDDDD] -rotate-90 whitespace-nowrap uppercase">
                  BATTERY +
                </span>
              </div>
            ) : (
              /* Expanded State (Matches Image 2 Center Panel) */
              <div className="my-auto space-y-4">
                <h3 className="mayhem-headline text-3xl sm:text-4xl text-white">
                  BATTERY INTELLIGENCE
                </h3>
                <p className="text-xs sm:text-sm text-[#AAAAAA] font-mono leading-relaxed max-w-md">
                  Deep electrochemical pack monitoring, 42.0°C thermal runaway protection, and elevation-aware State of Health (SoH) diagnostics.
                </p>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs pt-2">
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Current SoC</span>
                    <span className="text-xl font-bold text-white mt-1 block">{currentSoc.toFixed(1)}%</span>
                  </div>
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Pack Temp</span>
                    <span className="text-xl font-bold text-white mt-1 block">{temp.toFixed(1)}°C</span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('battery');
                    }}
                    className="font-mono text-xs font-black uppercase text-white hover:text-[#C90024] flex items-center gap-1.5 transition-colors tracking-widest"
                  >
                    <span>EXPLORE BATTERY</span>
                    <span>↗</span>
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono text-[#777777] uppercase">
              {activePanel === '01' ? 'Electrochemical Core' : '01'}
            </div>
          </div>

          {/* Panel 02: TRAIL (CHARGING RADAR) */}
          <div
            onClick={() => setActivePanel('02')}
            className={`cursor-pointer rounded-[3px] border transition-all duration-300 relative overflow-hidden flex flex-col justify-between p-6 ${
              activePanel === '02'
                ? 'lg:col-span-6 bg-[#141414] border-white shadow-2xl'
                : 'lg:col-span-2 bg-[#0E0E0E] hover:bg-[#121212] border-[#262626]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#777777]">
              <span className="font-bold">02</span>
              {activePanel === '02' && (
                <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-[2px] bg-[#C90024]">
                  ACTIVE MODULE
                </span>
              )}
            </div>

            {activePanel !== '02' ? (
              <div className="my-auto py-12 flex items-center justify-center">
                <span className="font-display font-black text-2xl sm:text-3xl tracking-widest text-[#DDDDDD] -rotate-90 whitespace-nowrap uppercase">
                  CHARGING +
                </span>
              </div>
            ) : (
              <div className="my-auto space-y-4">
                <h3 className="mayhem-headline text-3xl sm:text-4xl text-white">
                  CHARGING RADAR
                </h3>
                <p className="text-xs sm:text-sm text-[#AAAAAA] font-mono leading-relaxed max-w-md">
                  Autonomous fast-charging station rerouting before battery charge drops below 15%, with live queue tracking and fault detection.
                </p>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs pt-2">
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Recommended Hub</span>
                    <span className="text-sm font-bold text-white mt-1 block truncate">
                      {m2?.recommended_charger?.name || 'Corridor DC Fast'}
                    </span>
                  </div>
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Reroute State</span>
                    <span className="text-sm font-bold text-white mt-1 block">
                      {m2?.reroute_status || 'STANDBY'}
                    </span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('charging');
                    }}
                    className="font-mono text-xs font-black uppercase text-white hover:text-[#C90024] flex items-center gap-1.5 transition-colors tracking-widest"
                  >
                    <span>EXPLORE CHARGING</span>
                    <span>↗</span>
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono text-[#777777] uppercase">
              {activePanel === '02' ? 'Corridor Network' : '02'}
            </div>
          </div>

          {/* Panel 03: DUALLY (ROUTE & DEM) */}
          <div
            onClick={() => setActivePanel('03')}
            className={`cursor-pointer rounded-[3px] border transition-all duration-300 relative overflow-hidden flex flex-col justify-between p-6 ${
              activePanel === '03'
                ? 'lg:col-span-6 bg-[#141414] border-white shadow-2xl'
                : 'lg:col-span-2 bg-[#0E0E0E] hover:bg-[#121212] border-[#262626]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#777777]">
              <span className="font-bold">03</span>
              {activePanel === '03' && (
                <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-[2px] bg-[#C90024]">
                  ACTIVE MODULE
                </span>
              )}
            </div>

            {activePanel !== '03' ? (
              <div className="my-auto py-12 flex items-center justify-center">
                <span className="font-display font-black text-2xl sm:text-3xl tracking-widest text-[#DDDDDD] -rotate-90 whitespace-nowrap uppercase">
                  ROUTE MAP +
                </span>
              </div>
            ) : (
              <div className="my-auto space-y-4">
                <h3 className="mayhem-headline text-3xl sm:text-4xl text-white">
                  ROUTE PLANNER &amp; DEM
                </h3>
                <p className="text-xs sm:text-sm text-[#AAAAAA] font-mono leading-relaxed max-w-md">
                  Global road routing with 90m SRTM Digital Elevation terrain cross-sections and real-time waypoint gradient coloring.
                </p>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs pt-2">
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Corridor Length</span>
                    <span className="text-xl font-bold text-white mt-1 block">{route.total_distance_km || 61.8} km</span>
                  </div>
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Elevation Range</span>
                    <span className="text-xl font-bold text-white mt-1 block">920m → 1,478m</span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('route-planner');
                    }}
                    className="font-mono text-xs font-black uppercase text-white hover:text-[#C90024] flex items-center gap-1.5 transition-colors tracking-widest"
                  >
                    <span>EXPLORE ROUTE MAP</span>
                    <span>↗</span>
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono text-[#777777] uppercase">
              {activePanel === '03' ? 'Topography Core' : '03'}
            </div>
          </div>

          {/* Panel 04: TELEMETRY */}
          <div
            onClick={() => setActivePanel('04')}
            className={`cursor-pointer rounded-[3px] border transition-all duration-300 relative overflow-hidden flex flex-col justify-between p-6 ${
              activePanel === '04'
                ? 'lg:col-span-6 bg-[#141414] border-white shadow-2xl'
                : 'lg:col-span-2 bg-[#0E0E0E] hover:bg-[#121212] border-[#262626]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#777777]">
              <span className="font-bold">04</span>
              {activePanel === '04' && (
                <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-[2px] bg-[#C90024]">
                  ACTIVE MODULE
                </span>
              )}
            </div>

            {activePanel !== '04' ? (
              <div className="my-auto py-12 flex items-center justify-center">
                <span className="font-display font-black text-2xl sm:text-3xl tracking-widest text-[#DDDDDD] -rotate-90 whitespace-nowrap uppercase">
                  TELEMETRY +
                </span>
              </div>
            ) : (
              <div className="my-auto space-y-4">
                <h3 className="mayhem-headline text-3xl sm:text-4xl text-white">
                  LIVE TELEMETRY
                </h3>
                <p className="text-xs sm:text-sm text-[#AAAAAA] font-mono leading-relaxed max-w-md">
                  Inverter power draw, road curvature scrub drag, instantaneous speed, and 1.5s Apache Kafka ingestion.
                </p>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs pt-2">
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Inverter Output</span>
                    <span className="text-xl font-bold text-white mt-1 block">{telemetry.power_kw?.toFixed(1) || 24} kW</span>
                  </div>
                  <div className="bg-[#0A0A0A] border border-[#262626] p-3 rounded-[2px]">
                    <span className="text-[10px] text-[#777777] uppercase block">Speed</span>
                    <span className="text-xl font-bold text-white mt-1 block">{speed.toFixed(0)} km/h</span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('telemetry');
                    }}
                    className="font-mono text-xs font-black uppercase text-white hover:text-[#C90024] flex items-center gap-1.5 transition-colors tracking-widest"
                  >
                    <span>EXPLORE TELEMETRY</span>
                    <span>↗</span>
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono text-[#777777] uppercase">
              {activePanel === '04' ? 'Vehicle Instrumentation' : '04'}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. KEY TELEMETRY PERFORMANCE RIBBON (SHARP MAYHEM TILES)
      ===================================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">Current SoC</span>
          <div className="font-display font-black text-2xl text-white mt-1">{currentSoc.toFixed(1)}%</div>
          <span className="text-[10px] text-[#AAAAAA] mt-1 block">Topo Range: {topoRange} km</span>
        </div>

        <div className="bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">Required SoC</span>
          <div className="font-display font-black text-2xl text-white mt-1">{requiredSoc.toFixed(1)}%</div>
          <span className="text-[10px] text-[#AAAAAA] mt-1 block">Net Rate: {m1?.wh_per_km || 185} Wh/km</span>
        </div>

        <div className="bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">Vehicle Speed</span>
          <div className="font-display font-black text-2xl text-white mt-1">{speed.toFixed(0)} <span className="text-xs font-normal text-[#777777]">km/h</span></div>
          <span className="text-[10px] text-[#AAAAAA] mt-1 block">Power: {telemetry.power_kw?.toFixed(1) || 24} kW</span>
        </div>

        <div className="bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">Cell Temperature</span>
          <div className="font-display font-black text-2xl text-white mt-1">{temp.toFixed(1)}°C</div>
          <span className="text-[10px] text-[#C90024] font-bold mt-1 block">Guard: 42.0°C Max</span>
        </div>

        <div className="bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">Corridor Incline</span>
          <div className="font-display font-black text-2xl text-white mt-1">{telemetry.elevation_m || 920}m</div>
          <span className="text-[10px] text-[#AAAAAA] mt-1 block">Grade: {telemetry.grade_pct >= 0 ? `+${telemetry.grade_pct?.toFixed(1)}%` : `${telemetry.grade_pct?.toFixed(1)}%`}</span>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-[#111111] border border-[#262626] p-4 rounded-[2px] font-mono shadow-md">
          <span className="text-[10px] text-[#777777] uppercase font-bold block">State of Health</span>
          <div className="font-display font-black text-2xl text-white mt-1">{soh}%</div>
          <span className="text-[10px] text-[#AAAAAA] mt-1 block">Δ {m3?.cell_voltage_delta_mv || 12}mV</span>
        </div>
      </div>
    </div>
  );
}