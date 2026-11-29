import React, { useEffect, useRef, useState, useCallback } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopNavbar from './components/TopNavbar.jsx';

// 9 Dedicated Individual Pages
import OverviewPage from './pages/OverviewPage.jsx';
import BatteryPage from './pages/BatteryPage.jsx';
import ChargingPage from './pages/ChargingPage.jsx';
import RoutePlannerPage from './pages/RoutePlannerPage.jsx';
import TelemetryPage from './pages/TelemetryPage.jsx';
import EnergyAnalyticsPage from './pages/EnergyAnalyticsPage.jsx';
import SimulatorPage from './pages/SimulatorPage.jsx';
import MonitoringPage from './pages/MonitoringPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

const API_BASE = import.meta.env.VITE_API_BASE || '';

const GLOBAL_PRESET_ROUTES = [
  { id: 'nandi_hills', label: '🇮🇳 Bengaluru → Nandi Hills (1,478m)' },
  { id: 'mysuru', label: '🇮🇳 Bengaluru → Mysuru (NH-275)' },
  { id: 'mumbai_lonavala', label: '🇮🇳 Mumbai → Lonavala Ghat' },
  { id: 'stuttgart_innsbruck', label: '🇪🇺 Stuttgart (Bosch HQ) → Innsbruck Alps' },
  { id: 'sf_tahoe', label: '🇺🇸 San Francisco → Lake Tahoe (2,250m)' },
  { id: 'tokyo_fuji', label: '🇯🇵 Tokyo → Mt. Fuji 5th Station (2,305m)' },
];

function getInitialPage() {
  const hash = window.location.hash.replace('#/', '').replace('#', '').trim();
  const valid = [
    'overview',
    'battery',
    'charging',
    'route-planner',
    'telemetry',
    'analytics',
    'simulator',
    'monitoring',
    'settings',
  ];
  return valid.includes(hash) ? hash : 'overview';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [state, setState] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [triggerBusy, setTriggerBusy] = useState(false);

  // Worldwide Custom Route Planner State
  const [originInput, setOriginInput] = useState('Zurich, Switzerland');
  const [destInput, setDestInput] = useState('St. Moritz, Switzerland');
  const [routePlanning, setRoutePlanning] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [customRoutes, setCustomRoutes] = useState([]);

  // Map-Click Origin/Destination Picker State
  const [pickMode, setPickMode] = useState(false);
  const [pickedPoints, setPickedPoints] = useState({
    origin: null,
    destination: null,
  });

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);

  // Listen to browser hash changes (back/forward navigation)
  useEffect(() => {
    const handleHashChange = () => {
      setActivePage(getInitialPage());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (pageId) => {
    setActivePage(pageId);
    window.location.hash = `#/${pageId}`;
  };

  const fetchInitialState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/state`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.telemetry) {
          setState(data);
        }
      }
    } catch (err) {
      // Handled by WebSocket fallback
    }
  }, []);

  const connectWebSocket = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl =
      import.meta.env.VITE_WS_URL || `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed && parsed.telemetry) {
            setState(parsed);
          }
        } catch (e) {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        reconnectTimerRef.current = setTimeout(connectWebSocket, 1500);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (err) {
      reconnectTimerRef.current = setTimeout(connectWebSocket, 2000);
    }
  }, []);

  useEffect(() => {
    fetchInitialState();
    connectWebSocket();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [fetchInitialState, connectWebSocket]);

  const sendTrigger = async (triggerName, extra = {}) => {
    setTriggerBusy(true);
    try {
      const payload = { trigger: triggerName, ...extra };
      const res = await fetch(`${API_BASE}/api/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const body = await res.json();
        if (body.state && body.state.telemetry) {
          setState(body.state);
        }
      }
    } catch (err) {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ trigger: triggerName, ...extra }));
      }
    } finally {
      setTriggerBusy(false);
    }
  };

  const handlePlanWorldRoute = async (e) => {
    if (e) e.preventDefault();
    if (!originInput.trim() || !destInput.trim()) return;
    setRoutePlanning(true);
    setRouteError('');
    try {
      const res = await fetch(`${API_BASE}/api/world-route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin_query: originInput.trim(),
          destination_query: destInput.trim(),
          start_soc: 65.0,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.detail || 'Could not calculate route');
      }
      if (body.route) {
        setCustomRoutes((prev) => {
          const filtered = prev.filter((r) => r.id !== body.route.id);
          return [
            { id: body.route.id, label: `🌍 ${body.route.name}` },
            ...filtered,
          ];
        });
      }
      if (body.state && body.state.telemetry) {
        setState(body.state);
      }
    } catch (err) {
      setRouteError(err.message || 'Global routing calculation failed');
    } finally {
      setRoutePlanning(false);
    }
  };

  const handleMapClickPoint = async (lat, lon) => {
    if (!pickedPoints.origin) {
      setPickedPoints({ origin: { lat, lon }, destination: null });
      setOriginInput(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      return;
    }

    const originPt = pickedPoints.origin;
    const destPt = { lat, lon };
    setPickedPoints({ origin: originPt, destination: destPt });
    setDestInput(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
    setPickMode(false);
    setRoutePlanning(true);
    setRouteError('');

    try {
      const res = await fetch(`${API_BASE}/api/world-route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin_lat: originPt.lat,
          origin_lon: originPt.lon,
          dest_lat: destPt.lat,
          dest_lon: destPt.lon,
          start_soc: 65.0,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.detail || 'Map routing failed');
      }
      if (body.route) {
        setOriginInput(body.route.name.split('→')[0]?.trim() || originInput);
        setDestInput(body.route.name.split('→')[1]?.trim() || destInput);
        setCustomRoutes((prev) => {
          const filtered = prev.filter((r) => r.id !== body.route.id);
          return [
            { id: body.route.id, label: `🌍 ${body.route.name}` },
            ...filtered,
          ];
        });
      }
      if (body.state && body.state.telemetry) {
        setState(body.state);
      }
    } catch (err) {
      setRouteError(err.message || 'Map routing failed');
    } finally {
      setRoutePlanning(false);
      setPickedPoints({ origin: null, destination: null });
    }
  };

  const allAvailableRoutes = [...customRoutes, ...GLOBAL_PRESET_ROUTES];
  const vehicleId = state?.telemetry?.vehicle_id || 'BOSCH-EV-2026-01';
  const isPaused = state?.condense_meta?.paused || false;

  return (
    <div className="min-h-screen bg-[#000000] evovolt-grid-bg text-white flex antialiased">
      {/* 1. Left Fixed Sidebar */}
      <Sidebar
        activePage={activePage}
        onNavigate={navigateTo}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
        wsConnected={wsConnected}
        vehicleId={vehicleId}
      />

      {/* 2. Main Layout Area with Dynamic Margin for Sidebar */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        }`}
      >
        {/* Top Navigation Bar */}
        <TopNavbar
          activePage={activePage}
          onNavigate={navigateTo}
          onOpenMobile={() => setMobileMenuOpen(true)}
          routes={allAvailableRoutes}
          currentRouteId={state?.route?.id}
          onSwitchRoute={(rId) => sendTrigger('switch_route', { route_id: rId })}
          wsConnected={wsConnected}
          isPaused={isPaused}
          onTogglePause={() => sendTrigger('toggle_pause')}
          onReset={() => sendTrigger('reset')}
          vehicleId={vehicleId}
        />

        {/* Dedicated Page Viewport */}
        <main className="flex-1 p-4 lg:p-7 max-w-[1720px] w-full mx-auto">
          {activePage === 'overview' && (
            <OverviewPage state={state} onNavigate={navigateTo} />
          )}

          {activePage === 'battery' && (
            <BatteryPage state={state} />
          )}

          {activePage === 'charging' && (
            <ChargingPage state={state} onTrigger={sendTrigger} />
          )}

          {activePage === 'route-planner' && (
            <RoutePlannerPage
              state={state}
              originInput={originInput}
              setOriginInput={setOriginInput}
              destInput={destInput}
              setDestInput={setDestInput}
              routePlanning={routePlanning}
              routeError={routeError}
              onPlanRoute={handlePlanWorldRoute}
              pickMode={pickMode}
              setPickMode={setPickMode}
              pickedPoints={pickedPoints}
              onMapClick={handleMapClickPoint}
              onSwitchRoute={(rId) => sendTrigger('switch_route', { route_id: rId })}
              routes={allAvailableRoutes}
            />
          )}

          {activePage === 'telemetry' && (
            <TelemetryPage state={state} wsConnected={wsConnected} />
          )}

          {activePage === 'analytics' && (
            <EnergyAnalyticsPage state={state} onTrigger={sendTrigger} />
          )}

          {activePage === 'simulator' && (
            <SimulatorPage
              state={state}
              onTrigger={sendTrigger}
              triggerBusy={triggerBusy}
            />
          )}

          {activePage === 'monitoring' && (
            <MonitoringPage state={state} wsConnected={wsConnected} />
          )}

          {activePage === 'settings' && (
            <SettingsPage state={state} vehicleId={vehicleId} />
          )}
        </main>

        {/* Global Platform Footer */}
        <footer className="h-14 border-t border-[#262626] bg-[#0A0A0A] px-6 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-[#888888] gap-2">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-[#C90024]" />
            <span className="font-bold text-white tracking-widest uppercase">EVOVOLT</span>
            <span className="text-[#666666]">·</span>
            <span>INTELLIGENT ENERGY. SMARTER MOBILITY.</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#666666]">POWERED BY</span>
            <span className="text-white font-bold">BOSCH EV INTELLIGENCE</span>
            <span className="px-2 py-0.5 rounded-[2px] bg-[#161616] text-[#C90024] border border-[#262626] font-bold text-[10px]">
              2026.3
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}