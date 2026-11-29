import React, { useState } from 'react';
import {
  Globe,
  Play,
  Pause,
  RotateCcw,
  Search,
  ChevronDown,
  Activity,
  Radio,
  SlidersHorizontal,
} from 'lucide-react';
import { NAV_ITEMS } from './Sidebar.jsx';

export default function TopNavbar({
  activePage,
  onNavigate,
  routes = [],
  currentRouteId,
  onSwitchRoute,
  wsConnected,
  isPaused,
  onTogglePause,
  onReset,
  vehicleId,
}) {
  const [vehicleMenuOpen, setVehicleMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#262626] px-4 lg:px-7">
      <div className="max-w-[1800px] mx-auto h-20 flex items-center justify-between gap-4">
        {/* Brand Logo - Mayhem Wheels Style */}
        <div
          className="flex items-center gap-3 cursor-pointer select-none shrink-0"
          onClick={() => onNavigate('overview')}
        >
          <div className="flex flex-col">
            <div className="font-display font-black italic tracking-tighter text-2xl sm:text-3xl text-white flex items-center leading-none">
              <span>EVOVOLT</span>
              <span className="w-2 h-2 rounded-full bg-[#C90024] ml-1.5 inline-block" />
            </div>
            <span className="text-[9px] font-mono tracking-[0.25em] text-[#AAAAAA] uppercase mt-0.5 font-bold">
              INTELLIGENT ENERGY // CONFIGURE 2026
            </span>
          </div>
        </div>

        {/* Center: Framed Navigation Modules (Mayhem Wheels Boxed Link Style) */}
        <nav className="hidden xl:flex items-center gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'overview'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Overview
          </button>

          <button
            type="button"
            onClick={() => onNavigate('battery')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'battery'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Battery
          </button>

          <button
            type="button"
            onClick={() => onNavigate('charging')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'charging'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Charging
          </button>

          <button
            type="button"
            onClick={() => onNavigate('route-planner')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'route-planner'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Route Map
          </button>

          <button
            type="button"
            onClick={() => onNavigate('telemetry')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'telemetry'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Telemetry
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'analytics'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Analytics
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'simulator'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Simulator
          </button>

          <button
            type="button"
            onClick={() => onNavigate('monitoring')}
            className={`px-3 py-1.5 rounded-[2px] uppercase font-bold tracking-wider transition-all border ${
              activePage === 'monitoring'
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-[#DDDDDD] border-[#383838] hover:border-white hover:text-white'
            }`}
          >
            Monitoring
          </button>
        </nav>

        {/* Right Section: Vehicle Selector + Utility Links + Crimson Search Square */}
        <div className="flex items-center gap-3">
          {/* Select Vehicle Dropdown Box (Exact Mayhem Wheels Style) */}
          <div className="relative">
            <div className="flex items-center bg-[#111111] border border-[#383838] rounded-[2px] px-3 py-1.5 font-mono text-xs">
              <span className="text-[#AAAAAA] mr-1.5 hidden sm:inline">Vehicle:</span>
              <select
                value={vehicleId || 'BOSCH-EV-2026-01'}
                className="bg-transparent text-white font-bold focus:outline-none cursor-pointer pr-1"
                onChange={() => {}}
              >
                <option value="BOSCH-EV-2026-01" className="bg-[#111111] text-white">
                  BOSCH-EV-2026-01 (400V)
                </option>
                <option value="EVO-PROTOTYPE-02" className="bg-[#111111] text-white">
                  EVO-PROTOTYPE-02 (800V)
                </option>
              </select>
            </div>
          </div>

          {/* Quick Corridor Route Switcher */}
          <div className="hidden lg:flex items-center bg-[#111111] border border-[#383838] rounded-[2px] px-3 py-1.5 font-mono text-xs text-white">
            <Globe className="w-3.5 h-3.5 text-[#C90024] mr-1.5 shrink-0" />
            <select
              value={currentRouteId || 'nandi_hills'}
              onChange={(e) => onSwitchRoute(e.target.value)}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer max-w-[150px] truncate"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id} className="bg-[#111111] text-white">
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Utility Pipe Links (Mayhem Wheels Exact Pattern) */}
          <div className="hidden 2xl:flex items-center gap-2 text-[10px] font-mono uppercase text-[#AAAAAA]">
            <button
              type="button"
              onClick={onTogglePause}
              className="hover:text-white transition-colors"
            >
              {isPaused ? 'RESUME STREAM' : 'PAUSE'}
            </button>
            <span>|</span>
            <button
              type="button"
              onClick={onReset}
              className="hover:text-white transition-colors"
            >
              RESET
            </button>
            <span>|</span>
            <span className="text-white font-bold flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${wsConnected ? 'bg-[#C90024] animate-pulse' : 'bg-[#777777]'}`} />
              KAFKA 1.5S
            </span>
          </div>

          {/* Crimson Red Search / Action Square (Exact Mayhem Wheels Icon Box) */}
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="w-10 h-10 bg-[#C90024] hover:bg-[#A62623] text-white flex items-center justify-center rounded-[2px] transition-colors shrink-0 shadow-md"
            title="Launch Scenario Simulator"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}