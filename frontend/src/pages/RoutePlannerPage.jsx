import React, { useState } from 'react';
import {
  Globe,
  MapPin,
  Search,
  ArrowRight,
  Loader2,
  Mountain,
  Navigation,
  Zap,
  Info,
  MousePointerClick,
  Layers,
} from 'lucide-react';
import MonochromeMap from '../components/MonochromeMap.jsx';

export default function RoutePlannerPage({
  state,
  originInput,
  setOriginInput,
  destInput,
  setDestInput,
  routePlanning,
  routeError,
  onPlanRoute,
  pickMode,
  setPickMode,
  pickedPoints,
  onMapClick,
  onSwitchRoute,
  routes = [],
}) {
  const telemetry = state?.telemetry || {};
  const route = state?.route || {};
  const chargers = state?.chargers || [];
  const modules = state?.modules || {};
  const m1 = modules.module_1_range;
  const m2 = modules.module_2_rerouter;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            ROUTE PLANNER.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            OSRM road network routing // 90m SRTM digital elevation model // live corridor solving
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838] text-white font-bold">
            SRTM RESOLUTION: <b className="text-[#C90024]">90-METER GRID</b>
          </span>
        </div>
      </div>

      {/* Main Full-Page Route Planning Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Side Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Custom Route Planner Form */}
          <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
            <h3 className="font-display font-black italic uppercase text-sm text-white mb-1 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#C90024]" />
              <span>SIMULATE ANYWHERE ON EARTH</span>
            </h3>
            <p className="text-[11px] text-[#777777] font-mono mb-4">
              Enter any global origin and destination or click points directly on the tactical map.
            </p>

            <form onSubmit={onPlanRoute} className="space-y-3 font-mono text-xs">
              <div>
                <label className="text-[10px] text-[#AAAAAA] uppercase block mb-1 font-bold">
                  Origin (Point A)
                </label>
                <div className="flex items-center bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2">
                  <MapPin className="w-3.5 h-3.5 text-[#C90024] mr-2 shrink-0" />
                  <input
                    type="text"
                    value={originInput}
                    onChange={(e) => setOriginInput(e.target.value)}
                    placeholder="Origin City / Coordinates"
                    className="bg-transparent text-white placeholder-[#555555] focus:outline-none w-full font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[#AAAAAA] uppercase block mb-1 font-bold">
                  Destination (Point B)
                </label>
                <div className="flex items-center bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2">
                  <MapPin className="w-3.5 h-3.5 text-white mr-2 shrink-0" />
                  <input
                    type="text"
                    value={destInput}
                    onChange={(e) => setDestInput(e.target.value)}
                    placeholder="Destination City / Summit"
                    className="bg-transparent text-white placeholder-[#555555] focus:outline-none w-full font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={routePlanning}
                className="mayhem-btn-crimson w-full py-3 px-4 flex items-center justify-center gap-2 text-xs"
              >
                {routePlanning ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>FETCHING SRTM DEM...</span>
                  </>
                ) : (
                  <>
                    <Navigation className="w-3.5 h-3.5" />
                    <span>CALCULATE GLOBAL ROUTE</span>
                  </>
                )}
              </button>

              {routeError && (
                <div className="p-2.5 rounded-[2px] bg-[#181818] border border-[#C90024] text-white text-[11px]">
                  {routeError}
                </div>
              )}
            </form>

            <div className="mt-4 pt-3 border-t border-[#1C1C1C]">
              <button
                type="button"
                onClick={() => setPickMode(!pickMode)}
                className={`w-full py-2.5 px-3 rounded-[2px] border text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  pickMode
                    ? 'bg-[#C90024] text-white border-[#C90024]'
                    : 'bg-[#0A0A0A] hover:bg-[#181818] border-[#262626] text-white'
                }`}
              >
                <MousePointerClick className="w-3.5 h-3.5" />
                <span>{pickMode ? 'Click on Map (Active)' : 'Pick Points on Map'}</span>
              </button>
            </div>
          </div>

          {/* Preset Corridors List */}
          <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
            <h3 className="font-display font-black italic uppercase text-sm text-white mb-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#C90024]" />
              <span>HIGH-RES CORRIDOR PRESETS</span>
            </h3>
            <div className="space-y-1.5 font-mono text-xs">
              {routes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSwitchRoute(r.id)}
                  className={`w-full p-2.5 rounded-[2px] border text-left transition-all font-bold ${
                    route.id === r.id
                      ? 'bg-white text-black border-white'
                      : 'bg-[#0A0A0A] hover:bg-[#181818] border-[#1C1C1C] text-[#DDDDDD]'
                  }`}
                >
                  <div className="truncate">{r.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Route Terrain & Elevation Breakdown Card */}
          <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl font-mono text-xs">
            <h3 className="font-display font-black italic uppercase text-sm text-white mb-3">
              CORRIDOR TERRAIN METRICS
            </h3>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Total Distance:</span>
                <span className="text-white font-bold">{route.total_distance_km || 61.8} km</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Remaining Distance:</span>
                <span className="text-white font-bold">{telemetry.remaining_distance_km || 0} km</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Current Elevation:</span>
                <span className="text-white font-bold">{telemetry.elevation_m || 920} m</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Road Grade:</span>
                <span className="text-white font-bold">
                  {(telemetry.grade_pct || 0) >= 0 ? `+${telemetry.grade_pct?.toFixed(1)}%` : `${telemetry.grade_pct?.toFixed(1)}%`}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Elevation Gain Ahead:</span>
                <span className="text-white font-bold">+{m1?.remaining_elevation_gain_m || 0} m</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1C1C1C]">
                <span className="text-[#777777]">Descent Drop Ahead:</span>
                <span className="text-white font-bold">-{m1?.remaining_elevation_drop_m || 0} m</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#777777]">Fast-Charging Hubs:</span>
                <span className="text-white font-bold">{chargers.length} Along Route</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Area (8 cols): Large Interactive Map */}
        <div className="lg:col-span-8">
          <MonochromeMap
            route={route}
            telemetry={telemetry}
            chargers={chargers}
            module1={m1}
            module2={m2}
            pickMode={pickMode}
            setPickMode={setPickMode}
            pickedPoints={pickedPoints}
            onMapClick={onMapClick}
            heightClass="h-[560px]"
          />
        </div>
      </div>
    </div>
  );
}