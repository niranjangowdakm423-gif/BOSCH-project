import React from 'react';
import {
  LayoutDashboard,
  BatteryCharging,
  Zap,
  Navigation,
  Gauge,
  BarChart3,
  Sliders,
  Server,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
  Activity,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'battery', label: 'Battery Intelligence', icon: BatteryCharging },
  { id: 'charging', label: 'Charging Intelligence', icon: Zap },
  { id: 'route-planner', label: 'Route Planner', icon: Navigation },
  { id: 'telemetry', label: 'Live Telemetry', icon: Gauge },
  { id: 'analytics', label: 'Energy Analytics', icon: BarChart3 },
  { id: 'simulator', label: 'Scenario Simulator', icon: Sliders },
  { id: 'monitoring', label: 'System Monitoring', icon: Server },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  wsConnected,
  vehicleId,
}) {
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#0A0A0A] border-r border-[#262626] flex flex-col justify-between transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top: Brand Header */}
        <div>
          <div className="h-16 flex items-center justify-between px-4 border-b border-[#262626]">
            <div
              className="flex items-center gap-3 cursor-pointer overflow-hidden"
              onClick={() => onNavigate('overview')}
            >
              {/* Geometric EvoVolt Symbol with Crimson Accent */}
              <div className="w-9 h-9 rounded-[2px] bg-[#111111] border border-[#262626] flex items-center justify-center shrink-0 text-white relative overflow-hidden group">
                <span className="absolute top-0 left-0 w-full h-[2px] bg-[#C90024]" />
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="#C90024" stroke="#C90024" />
                </svg>
              </div>

              {!collapsed && (
                <div className="truncate">
                  <div className="font-sans font-black italic text-base tracking-tight text-white flex items-center gap-1.5 uppercase">
                    <span>EvoVolt</span>
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-[#161616] text-[#C90024] border border-[#C90024]/40 rounded-[2px] font-bold">
                      PRO
                    </span>
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-[#888888] truncate">
                    INTELLIGENT MOBILITY
                  </div>
                </div>
              )}
            </div>

            {/* Collapse Toggle for Desktop */}
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-[2px] text-[#888888] hover:text-white hover:bg-[#161616] border border-transparent hover:border-[#262626] transition-colors"
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-160px)]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-xs font-mono uppercase tracking-wider transition-all group ${
                    isActive
                      ? 'bg-[#161616] text-white font-bold border-l-2 border-[#C90024] border-r border-t border-b border-[#262626]'
                      : 'text-[#AAAAAA] hover:text-white hover:bg-[#111111] border border-transparent'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive ? 'text-[#C90024]' : 'text-[#777777] group-hover:text-white'
                    }`}
                  />
                  {!collapsed && (
                    <span className="truncate tracking-wider">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom: Connection Status & Vehicle Identity */}
        <div className="p-3 border-t border-[#262626] bg-[#0A0A0A]">
          {!collapsed ? (
            <div className="p-2.5 rounded-[2px] bg-[#111111] border border-[#262626] font-mono text-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] text-[#888888] uppercase tracking-wider">SYSTEM STATE</span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      wsConnected ? 'bg-[#C90024] animate-pulse' : 'bg-[#555555]'
                    }`}
                  />
                  <span className="text-[10px] font-bold text-white tracking-widest">
                    {wsConnected ? 'LIVE STREAM' : 'SYNCING'}
                  </span>
                </span>
              </div>
              <div className="text-[11px] text-white truncate font-bold">
                {vehicleId || 'BOSCH-EV-2026-01'}
              </div>
              <div className="text-[10px] text-[#888888] mt-0.5">
                Cadence: 1.5s // Kafka
              </div>
            </div>
          ) : (
            <div className="flex justify-center py-2" title={`Vehicle: ${vehicleId || 'EV-01'}`}>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  wsConnected ? 'bg-[#C90024]' : 'bg-[#555555]'
                }`}
              />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}