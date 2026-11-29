import React from 'react';
import {
  BatteryCharging,
  Thermometer,
  ShieldCheck,
  Zap,
  Gauge,
  Activity,
  AlertTriangle,
  Info,
  Layers,
  ArrowRight,
  TrendingDown,
} from 'lucide-react';
import MonochromeGauge from '../components/MonochromeGauge.jsx';

export default function BatteryPage({ state }) {
  const telemetry = state?.telemetry || {};
  const modules = state?.modules || {};

  const m1 = modules.module_1_range;
  const m3 = modules.module_3_thermal;

  const currentSoc = telemetry.soc ?? 50;
  const tempC = telemetry.battery_temp_c ?? 32;
  const tempSpike = m3?.temp_spike_detected;
  const highCurrent = m3?.high_current_detected;
  const soh = m3?.soh_pct ?? 98.5;

  const tempPct = Math.max(5, Math.min(100, ((tempC - 20) / 32) * 100));
  const threshold42Pct = ((42 - 20) / 32) * 100; // 68.75% mark

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            BATTERY INTELLIGENCE.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            Electrochemical pack monitoring // 42.0°C thermal guard // topography range engine
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838] text-white font-bold">
            PACK: <b className="text-[#C90024]">400V LITHIUM-ION</b>
          </span>
        </div>
      </div>

      {/* Main Section 1: Dual-Concentric Gauge */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display font-black italic uppercase text-base text-white tracking-wider">
            01 // STATE OF CHARGE &amp; CORRIDOR ENERGY DEMAND
          </h3>
          <span className="text-xs font-mono text-[#AAAAAA]">Module 01 Physics Solver</span>
        </div>
        <MonochromeGauge module1={m1} telemetry={telemetry} />
      </div>

      {/* Main Section 2: Thermal Stress & 42°C Guard Line */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-[2px] bg-[#1C1C1C] text-white border border-[#383838]">
                MODULE 03
              </span>
              <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
                THERMAL STRESS &amp; SOH GUARD
              </h3>
            </div>
            <p className="text-xs text-[#777777] font-mono mt-1">
              Cell temperature monitoring with active 42.0°C thermal guard boundary.
            </p>
          </div>
          <span className={`text-xs font-mono font-bold px-3 py-1 rounded-[2px] border ${
            tempSpike ? 'bg-[#C90024] text-white border-[#C90024]' : 'bg-[#1C1C1C] border-[#383838] text-white'
          }`}>
            {tempSpike ? 'SPIKE > 42°C' : m3?.thermal_state || 'NOMINAL'}
          </span>
        </div>

        {/* Thermometer Gauge */}
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-5 mb-5">
          <div className="flex items-baseline justify-between font-mono mb-2">
            <span className="text-xs text-[#AAAAAA] font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-[#C90024]" />
              PACK CELL TEMPERATURE
            </span>
            <div>
              <span className={`font-display font-black text-3xl ${tempSpike ? 'text-[#C90024]' : 'text-white'}`}>
                {tempC.toFixed(1)}°C
              </span>
              <span className="text-xs text-[#777777] ml-2">/ 42.0°C Limit</span>
            </div>
          </div>

          {/* Bar with 42C Marker */}
          <div className="relative h-4 w-full bg-[#181818] rounded-[2px] overflow-hidden border border-[#262626]">
            <div
              className={`h-full transition-all duration-300 ${
                tempSpike ? 'bg-[#C90024]' : 'bg-white'
              }`}
              style={{ width: `${tempPct}%` }}
            />
            {/* 42C Threshold Marker */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-[#C90024] z-10"
              style={{ left: `${threshold42Pct}%` }}
              title="42.0°C Guard Threshold"
            />
          </div>

          <div className="flex justify-between text-[11px] font-mono text-[#AAAAAA] mt-2">
            <span>20.0°C Ambient</span>
            <span>
              Thermal Margin: <b className="text-white">{(m3?.thermal_margin_c ?? 0) >= 0 ? `+${m3?.thermal_margin_c}°C` : `${m3?.thermal_margin_c}°C`}</b>
            </span>
            <span className="text-[#C90024] font-black">42.0°C GUARD</span>
          </div>
        </div>

        {/* 4 Metrics Electrical Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-3.5">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Current Draw / C-Rate</div>
            <div className="font-display font-black text-xl text-white mt-1">
              {m3?.current_draw_a} A <span className="text-xs font-normal text-[#777777]">({m3?.c_rate}C)</span>
            </div>
          </div>

          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-3.5">
            <div className="text-[10px] text-[#777777] uppercase font-bold">State of Health (SoH)</div>
            <div className="font-display font-black text-xl text-white mt-1">
              {soh}% <span className="text-[10px] font-normal text-[#777777]">(Δ {m3?.cell_voltage_delta_mv}mV)</span>
            </div>
          </div>

          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-3.5">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Cooling Loop Mode</div>
            <div className="font-display font-black text-sm text-white mt-1 truncate">
              {m3?.chiller_mode}
            </div>
          </div>

          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-3.5">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Inverter Power Limit</div>
            <div className="font-display font-black text-xl text-white mt-1">
              {m3?.derated_power_limit_kw} kW
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-[#262626] text-xs font-mono text-[#DDDDDD] flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#C90024] shrink-0" />
          <span>{m3?.recommendation || 'Cell degradation within standard boundaries.'}</span>
        </div>
      </div>
    </div>
  );
}