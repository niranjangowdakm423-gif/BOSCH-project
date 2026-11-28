import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Activity,
  Flame,
  Mountain,
  ZapOff,
  BatteryWarning,
  RotateCcw,
  Pause,
  Play,
  Cpu,
  Globe,
  Search,
  MapPin,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import RouteElevationMap from './components/RouteElevationMap.jsx';
import SocComparisonGauge from './components/SocComparisonGauge.jsx';
import IntelligenceModulesGrid from './components/IntelligenceModulesGrid.jsx';
import LiveAlertFeed from './components/LiveAlertFeed.jsx';

const API_BASE = import.meta.env.VITE_API_BASE || '';

const GLOBAL_PRESET_ROUTES = [
  { id: 'nandi_hills', label: '🇮🇳 Bengaluru → Nandi Hills (1,478m)' },
  { id: 'mysuru', label: '🇮🇳 Bengaluru → Mysuru (NH-275)' },
  { id: 'mumbai_lonavala', label: '🇮🇳 Mumbai → Lonavala Ghat' },
  { id: 'stuttgart_innsbruck', label: '🇪🇺 Stuttgart (Bosch HQ) → Innsbruck Alps' },
  { id: 'sf_tahoe', label: '🇺🇸 San Francisco → Lake Tahoe (2,250m)' },
  { id: 'tokyo_fuji', label: '🇯🇵 Tokyo → Mt. Fuji 5th Station (2,305m)' },
];

export default function App() {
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
      // Fallback handled by WebSocket loop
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
        throw new Error(body.detail || 'Could not build route');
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
      setRouteError(err.message || 'Global routing request failed');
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
        throw new Error(body.detail || 'Map click routing failed');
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
      setRouteError(err.message || 'Map click routing failed');
    } finally {
      setRoutePlanning(false);
      setPickedPoints({ origin: null, destination: null });
    }
  };

  const telemetry = state?.telemetry || {};
  const route = state?.route || {};
  const chargers = state?.chargers || [];
  const modules = state?.modules || {};
  const alerts = state?.alerts || [];
  const condenseMeta = state?.condense_meta || {};
  const activeScenarios = telemetry?.active_scenarios || {};

  const m1 = modules.module_1_range;
  const m2 = modules.module_2_rerouter;
  const m3 = modules.module_3_thermal;
  const m4 = modules.module_4_eco_coach;

  const allAvailableRoutes = [...customRoutes, ...GLOBAL_PRESET_ROUTES];

  return (
    <div className="min-h-screen bg-[#06090F] telemetry-grid-bg text-slate-100 flex flex-col">
      {/* =====================================================================
          TOP TELEMETRY COMMAND HEADER
      ===================================================================== */}
      <header className="sticky top-0 z-50 bg-[#080C15]/95 backdrop-blur-md border-b border-slate-800/90 px-4 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand Title & Hackathon Identifier */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-950/60 border border-cyan-300/40">
              <Cpu className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-base tracking-tight text-white">
                  BOSCH × CONDENSE
                </h1>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                  CONFIGURE 2026 · GLOBAL EDITION
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Worldwide EV Battery &amp; Charging Intelligence · OSRM + 90m SRTM Elevation + Kafka
              </p>
            </div>
          </div>

          {/* Live Telemetry Quick Strip */}
          <div className="hidden xl:flex items-center gap-4 bg-[#0B101B] border border-slate-800/90 rounded-lg px-3.5 py-1.5 font-mono text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block">VEHICLE ID</span>
              <span className="font-bold text-cyan-300">
                {telemetry.vehicle_id || 'BOSCH-EV-2026-01'}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block">SPEED</span>
              <span className="font-bold text-white">
                {telemetry.speed_kmh?.toFixed(1) || '0.0'} km/h
              </span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block">ELEVATION</span>
              <span className="font-bold text-amber-300">
                {telemetry.elevation_m?.toFixed(0) || '918'} m
              </span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block">PACK DRAW</span>
              <span className="font-bold text-slate-200">
                {telemetry.power_kw?.toFixed(1) || '24.0'} kW (
                {telemetry.pack_voltage_v || '390'}V)
              </span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block">CELL TEMP</span>
              <span
                className={`font-bold ${
                  (telemetry.battery_temp_c || 32) > 42
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                {telemetry.battery_temp_c?.toFixed(1) || '32.0'}°C
              </span>
            </div>
          </div>

          {/* Global Corridor Selector & WebSocket Status */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-[#0B101B] px-2.5 py-1.5 rounded-lg border border-slate-800 font-mono text-xs">
              <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select
                value={route.id || 'nandi_hills'}
                onChange={(e) =>
                  sendTrigger('switch_route', { route_id: e.target.value })
                }
                className="bg-transparent text-cyan-200 font-semibold focus:outline-none cursor-pointer"
              >
                {allAvailableRoutes.map((r) => (
                  <option
                    key={r.id}
                    value={r.id}
                    className="bg-[#0B101B] text-slate-100"
                  >
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-xs ${
                wsConnected
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
                }`}
              />
              <span>{wsConnected ? 'WS /ws LIVE · 1.5s' : 'SYNCING...'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================================
          WORLDWIDE ORIGIN -> DESTINATION ROUTE PLANNER BAR
      ===================================================================== */}
      <section className="bg-[#0A101E] border-b border-slate-800/80 px-4 py-2">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <form
            onSubmit={handlePlanWorldRoute}
            className="flex flex-wrap items-center gap-2 flex-1"
          >
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5 mr-1">
              <Globe className="w-3.5 h-3.5" />
              WORLDWIDE ROUTE PLANNER:
            </span>

            <div className="flex items-center bg-[#06090F] border border-slate-700/90 rounded-lg px-2.5 py-1 font-mono text-xs min-w-[200px] flex-1 max-w-[265px]">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 mr-1.5 shrink-0" />
              <input
                type="text"
                value={originInput}
                onChange={(e) => setOriginInput(e.target.value)}
                placeholder="Any Origin City / Address / Coords"
                className="bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none w-full"
              />
            </div>

            <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />

            <div className="flex items-center bg-[#06090F] border border-slate-700/90 rounded-lg px-2.5 py-1 font-mono text-xs min-w-[200px] flex-1 max-w-[265px]">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 mr-1.5 shrink-0" />
              <input
                type="text"
                value={destInput}
                onChange={(e) => setDestInput(e.target.value)}
                placeholder="Any Destination City / Mountain / Coords"
                className="bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none w-full"
              />
            </div>

            <button
              type="submit"
              disabled={routePlanning}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 border border-cyan-400/40 shadow-md"
            >
              {routePlanning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching SRTM DEM...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Simulate Anywhere on Earth</span>
                </>
              )}
            </button>

            {routeError && (
              <span className="text-xs font-mono text-rose-400 ml-2">
                {routeError}
              </span>
            )}
          </form>

          {/* Quick Global Continental Presets */}
          <div className="hidden 2xl:flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-slate-500">Quick Global:</span>
            {GLOBAL_PRESET_ROUTES.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => sendTrigger('switch_route', { route_id: p.id })}
                className={`px-2 py-0.5 rounded border transition-colors ${
                  route.id === p.id
                    ? 'bg-cyan-950 border-cyan-400 text-cyan-200 font-bold'
                    : 'bg-[#070B12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label.split(' (')[0]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          INTERACTIVE SIMULATION CONTROLS & SCENARIO INJECTION BAR
      ===================================================================== */}
      <section className="bg-[#090E1A] border-b border-slate-800/80 px-4 py-2">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              INTERACTIVE SCENARIO TRIGGERS (CONDENSE STREAM INJECTION):
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => sendTrigger('steep_climb')}
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                activeScenarios.steep_climb
                  ? 'bg-amber-950 border-amber-400 text-amber-200 shadow-lg shadow-amber-950/50'
                  : 'bg-[#0E1526] hover:bg-slate-800/80 border-slate-700/80 text-slate-200'
              }`}
            >
              <Mountain className="w-3.5 h-3.5 text-amber-400" />
              <span>Steep Climb</span>
              {activeScenarios.steep_climb && (
                <span className="text-[10px] bg-amber-500/30 px-1.5 rounded text-amber-200">
                  ON
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => sendTrigger('heatwave_high_ac')}
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                activeScenarios.heatwave_high_ac
                  ? 'bg-rose-950 border-rose-400 text-rose-200 shadow-lg shadow-rose-950/50'
                  : 'bg-[#0E1526] hover:bg-slate-800/80 border-slate-700/80 text-slate-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>Heatwave / High AC</span>
              {activeScenarios.heatwave_high_ac && (
                <span className="text-[10px] bg-rose-500/30 px-1.5 rounded text-rose-200">
                  &gt;43°C
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => sendTrigger('charger_fault')}
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                activeScenarios.charger_fault
                  ? 'bg-purple-950 border-purple-400 text-purple-200 shadow-lg shadow-purple-950/50'
                  : 'bg-[#0E1526] hover:bg-slate-800/80 border-slate-700/80 text-slate-200'
              }`}
            >
              <ZapOff className="w-3.5 h-3.5 text-purple-400" />
              <span>Charger Fault</span>
              {activeScenarios.charger_fault && (
                <span className="text-[10px] bg-purple-500/30 px-1.5 rounded text-purple-200">
                  FAULT
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => sendTrigger('critical_low_soc')}
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                activeScenarios.critical_low_soc
                  ? 'bg-rose-950 border-rose-500 text-rose-200'
                  : 'bg-[#0E1526] hover:bg-slate-800/80 border-slate-700/80 text-slate-200'
              }`}
            >
              <BatteryWarning className="w-3.5 h-3.5 text-rose-400" />
              <span>Critical Low SoC</span>
            </button>

            <div className="h-5 w-px bg-slate-800 mx-1" />

            <button
              type="button"
              onClick={() => sendTrigger('toggle_pause')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#0E1526] hover:bg-slate-800 text-slate-300 flex items-center gap-1"
              title="Pause or Resume 1.5s Telemetry Stream"
            >
              {condenseMeta.paused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pause</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => sendTrigger('reset')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#0E1526] hover:bg-slate-800 text-slate-300 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MAIN TELEMETRY COCKPIT WORKSPACE
      ===================================================================== */}
      <main className="max-w-[1600px] w-full mx-auto px-4 py-4 space-y-4 flex-1">
        {/* TOP ROW: Live Elevation-Gradient Leaflet Map (7 cols) + Module 1 SoC vs Required-SoC Gauge (5 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          <div className="xl:col-span-7">
            <RouteElevationMap
              route={route}
              telemetry={telemetry}
              chargers={chargers}
              module1={m1}
              module2={m2}
              pickMode={pickMode}
              setPickMode={setPickMode}
              pickedPoints={pickedPoints}
              onMapClick={handleMapClickPoint}
            />
          </div>

          <div className="xl:col-span-5 flex flex-col">
            <SocComparisonGauge module1={m1} telemetry={telemetry} />
          </div>
        </div>

        {/* MIDDLE ROW: Modules 2, 3, and 4 Intelligence Cards */}
        <IntelligenceModulesGrid
          module2={m2}
          module3={m3}
          module4={m4}
          onTrigger={sendTrigger}
        />

        {/* BOTTOM ROW: Live Alert Feed (`ev-alerts`) & Condense Kafka Stream Diagnostics */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-8">
            <LiveAlertFeed alerts={alerts} condenseMeta={condenseMeta} />
          </div>

          {/* Condense (Apache Kafka) Architecture & Telemetry Pipeline Card */}
          <div className="xl:col-span-4 bg-[#0B101B] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between shadow-2xl font-mono text-xs">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-slate-200">
                  CONDENSE (APACHE KAFKA) STREAM PIPELINE
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                  {condenseMeta.security_protocol || 'SASL_SSL'}
                </span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Bootstrap Servers:</span>
                  <span className="text-slate-200 font-semibold">
                    {condenseMeta.bootstrap_servers || 'localhost:9092'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Consumer Group:</span>
                  <span className="text-cyan-300">
                    {condenseMeta.consumer_group ||
                      'bosch-ev-intelligence-group-2026'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Active Stream Source:</span>
                  <span className="text-emerald-400">
                    {condenseMeta.stream_source || 'condense-producer'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Telemetry Cadence:</span>
                  <span className="text-slate-200">1.5s JSON Stream</span>
                </div>
              </div>

              {/* Raw Live Vehicle Telemetry JSON Snapshot */}
              <div className="mt-3 bg-[#06090F] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-400 mb-1 flex justify-between">
                  <span>LIVE `ev-telemetry` FRAME</span>
                  <span className="text-cyan-400">
                    Step {telemetry.step_index ?? 0}/
                    {telemetry.total_steps ?? 120}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-300">
                  <div>
                    lat: <b className="text-cyan-300">{telemetry.lat}</b>
                  </div>
                  <div>
                    lon: <b className="text-cyan-300">{telemetry.lon}</b>
                  </div>
                  <div>
                    elev:{' '}
                    <b className="text-amber-300">{telemetry.elevation_m}m</b>
                  </div>
                  <div>
                    curv:{' '}
                    <b className="text-purple-300">
                      {telemetry.curvature_deg}°
                    </b>
                  </div>
                  <div>
                    speed:{' '}
                    <b className="text-white">{telemetry.speed_kmh} km/h</b>
                  </div>
                  <div>
                    soc: <b className="text-emerald-300">{telemetry.soc}%</b>
                  </div>
                  <div>
                    temp:{' '}
                    <b className="text-rose-300">{telemetry.battery_temp_c}°C</b>
                  </div>
                  <div>
                    ac_kw: <b className="text-sky-300">{telemetry.ac_kw} kW</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
              <span>
                Topics: ev-telemetry · charger-status · ev-processed · ev-alerts
              </span>
              <span className="text-cyan-400 font-bold">v2026.2 Global</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
