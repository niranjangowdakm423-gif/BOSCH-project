import React from 'react';
import {
  Gauge,
  Activity,
  Zap,
  Thermometer,
  BatteryCharging,
  Compass,
  Mountain,
  Server,
  Radio,
  Clock,
  Layers,
} from 'lucide-react';

export default function TelemetryPage({ state, wsConnected }) {
  const telemetry = state?.telemetry || {};
  const modules = state?.modules || {};
  const history = state?.history || [];
  const m1 = modules.module_1_range;
  const m3 = modules.module_3_thermal;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            LIVE VEHICLE TELEMETRY.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            High-frequency 1.5s sensor ingestion // inverter power dynamics // thermal telemetry
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="flex items-center gap-2 px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838]">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-[#C90024] animate-pulse' : 'bg-[#777777]'}`} />
            <span className="text-white font-bold">{wsConnected ? 'KAFKA 1.5s STREAM ACTIVE' : 'OFFLINE'}</span>
          </span>
        </div>
      </div>

      {/* Primary Telemetry Instrument Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Speed */}
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
          <div className="flex items-center justify-between text-[#777777]">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Speedometer</span>
            <Gauge className="w-4 h-4 text-[#C90024]" />
          </div>
          <div className="mt-4">
            <span className="font-display font-black italic text-5xl text-white">
              {telemetry.speed_kmh?.toFixed(0) || '0'}
            </span>
            <span className="text-xs font-mono text-[#777777] ml-2 font-bold">KM/H</span>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1C1C1C] text-[11px] font-mono text-[#AAAAAA]">
            Segment: <b className="text-white">{telemetry.segment_name || 'Active Road'}</b>
          </div>
        </div>

        {/* Power */}
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
          <div className="flex items-center justify-between text-[#777777]">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Inverter Output</span>
            <Zap className="w-4 h-4 text-[#C90024]" />
          </div>
          <div className="mt-4">
            <span className="font-display font-black italic text-5xl text-white">
              {telemetry.power_kw?.toFixed(1) || '0.0'}
            </span>
            <span className="text-xs font-mono text-[#777777] ml-2 font-bold">KW</span>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1C1C1C] text-[11px] font-mono text-[#AAAAAA]">
            Pack Voltage: <b className="text-white">{telemetry.pack_voltage_v || '390'} V</b>
          </div>
        </div>

        {/* Current */}
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
          <div className="flex items-center justify-between text-[#777777]">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Discharge Draw</span>
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div className="mt-4">
            <span className="font-display font-black italic text-5xl text-white">
              {m3?.current_draw_a?.toFixed(0) || '0'}
            </span>
            <span className="text-xs font-mono text-[#777777] ml-2 font-bold">A</span>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1C1C1C] text-[11px] font-mono text-[#AAAAAA]">
            C-Rate: <b className="text-white">{m3?.c_rate || '0.50'}C</b>
          </div>
        </div>

        {/* Temp */}
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-5 shadow-2xl">
          <div className="flex items-center justify-between text-[#777777]">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Pack Temperature</span>
            <Thermometer className="w-4 h-4 text-[#C90024]" />
          </div>
          <div className="mt-4">
            <span className="font-display font-black italic text-5xl text-white">
              {telemetry.battery_temp_c?.toFixed(1) || '0.0'}
            </span>
            <span className="text-xs font-mono text-[#777777] ml-2 font-bold">°C</span>
          </div>
          <div className="mt-4 pt-3 border-t border-[#1C1C1C] text-[11px] font-mono text-[#AAAAAA]">
            Thermal State: <b className="text-white">{m3?.thermal_state || 'NOMINAL'}</b>
          </div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-4 font-mono text-xs shadow-md">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Altitude &amp; Grade</div>
          <div className="font-display font-black text-2xl text-white mt-1">
            {telemetry.elevation_m?.toFixed(0) || 0} m
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            Grade: <b className="text-white">{telemetry.grade_pct >= 0 ? `+${telemetry.grade_pct?.toFixed(1)}%` : `${telemetry.grade_pct?.toFixed(1)}%`}</b>
          </div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-4 font-mono text-xs shadow-md">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Road Curvature</div>
          <div className="font-display font-black text-2xl text-white mt-1">
            {telemetry.curvature_deg?.toFixed(1) || '0.0'}°
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            Steering Scrub: <b className="text-white">Active</b>
          </div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-4 font-mono text-xs shadow-md">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Cabin Climate Draw</div>
          <div className="font-display font-black text-2xl text-white mt-1">
            {telemetry.ac_kw?.toFixed(1) || '1.8'} kW
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            Chiller Mode: <b className="text-white">{m3?.chiller_mode || 'PASSIVE'}</b>
          </div>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-4 font-mono text-xs shadow-md">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Cadence Index</div>
          <div className="font-display font-black text-2xl text-white mt-1">
            {telemetry.step_index || 0} <span className="text-sm font-normal text-[#777777]">/ {telemetry.total_steps || 120}</span>
          </div>
          <div className="text-[11px] text-[#AAAAAA] mt-1">
            Loop: <b className="text-white">1.5s Stream</b>
          </div>
        </div>
      </div>

      {/* History Buffer Table */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-4">
          <div>
            <h3 className="font-display font-black italic uppercase text-base text-white tracking-wider">
              TELEMETRY INGESTION BUFFER HISTORY ({history.length} FRAMES)
            </h3>
            <p className="text-xs text-[#777777] font-mono mt-0.5">
              Live streaming records from the Condense Apache Kafka buffer.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[360px]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="sticky top-0 bg-[#0A0A0A] border-b border-[#262626] text-[10px] text-[#777777] uppercase">
              <tr>
                <th className="py-2.5 px-3">Step</th>
                <th className="py-2.5 px-3">Distance</th>
                <th className="py-2.5 px-3">Speed</th>
                <th className="py-2.5 px-3">SoC</th>
                <th className="py-2.5 px-3">Elevation</th>
                <th className="py-2.5 px-3">Pack Draw</th>
                <th className="py-2.5 px-3">Cell Temp</th>
                <th className="py-2.5 px-3 text-right">AC Draw</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#777777]">
                    Buffering real-time frames from `/ws`...
                  </td>
                </tr>
              ) : (
                history.slice(-15).reverse().map((h, i) => (
                  <tr key={i} className="hover:bg-[#161616] transition-colors">
                    <td className="py-2.5 px-3 text-white font-bold">#{h.step_index}</td>
                    <td className="py-2.5 px-3 text-[#DDDDDD]">{h.distance_km?.toFixed(1)} km</td>
                    <td className="py-2.5 px-3 text-white">{h.speed_kmh?.toFixed(0)} km/h</td>
                    <td className="py-2.5 px-3 text-white font-black">{h.soc?.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-[#DDDDDD]">{h.elevation_m?.toFixed(0)} m</td>
                    <td className="py-2.5 px-3 text-white">{h.power_kw?.toFixed(1)} kW</td>
                    <td className="py-2.5 px-3 text-[#DDDDDD]">{h.battery_temp_c?.toFixed(1)}°C</td>
                    <td className="py-2.5 px-3 text-right text-white font-semibold">{h.ac_kw?.toFixed(1)} kW</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}