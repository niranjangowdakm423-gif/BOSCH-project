import React from 'react';
import {
  Mountain,
  Flame,
  ZapOff,
  BatteryWarning,
  Pause,
  Play,
  RotateCcw,
  Activity,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Info,
} from 'lucide-react';

export default function SimulatorPage({ state, onTrigger, triggerBusy }) {
  const telemetry = state?.telemetry || {};
  const modules = state?.modules || {};
  const condenseMeta = state?.condense_meta || {};
  const activeScenarios = telemetry?.active_scenarios || {};

  const isPaused = condenseMeta.paused;
  const m1 = modules.module_1_range;
  const m2 = modules.module_2_rerouter;
  const m3 = modules.module_3_thermal;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            SCENARIO SIMULATOR.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            Interactive simulation triggers // stream injection // stress test verification
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838] text-white font-bold">
            STREAM CADENCE: <b className="text-[#C90024]">1.5S LOOP</b>
          </span>
        </div>
      </div>

      {/* Scenario Injection Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Scenario 1: Steep Climb */}
        <div className={`bg-[#111111] border rounded-[3px] p-6 flex flex-col justify-between shadow-2xl transition-all ${
          activeScenarios.steep_climb ? 'border-[#C90024] ring-1 ring-[#C90024]' : 'border-[#262626]'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-[2px] bg-[#181818] border border-[#262626] flex items-center justify-center text-[#C90024]">
                <Mountain className="w-6 h-6" />
              </div>
              <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-[2px] tracking-wider ${
                activeScenarios.steep_climb ? 'bg-[#C90024] text-white' : 'bg-[#181818] text-[#777777]'
              }`}>
                {activeScenarios.steep_climb ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <h3 className="font-display font-black italic text-lg text-white uppercase tracking-wider">
              STEEP MOUNTAIN CLIMB
            </h3>
            <p className="text-xs text-[#AAAAAA] font-mono mt-2 leading-relaxed">
              Forces +8.5% mountain grade incline, increasing mechanical drag and testing Module 1 range feasibility.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1C1C1C]">
            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => onTrigger('steep_climb')}
              className={`w-full py-3 px-4 rounded-[2px] font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                activeScenarios.steep_climb
                  ? 'bg-white text-black'
                  : 'mayhem-btn-crimson'
              }`}
            >
              {activeScenarios.steep_climb ? 'DISABLE CLIMB' : 'INJECT STEEP CLIMB'}
            </button>
          </div>
        </div>

        {/* Scenario 2: Heatwave / High AC */}
        <div className={`bg-[#111111] border rounded-[3px] p-6 flex flex-col justify-between shadow-2xl transition-all ${
          activeScenarios.heatwave_high_ac ? 'border-[#C90024] ring-1 ring-[#C90024]' : 'border-[#262626]'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-[2px] bg-[#181818] border border-[#262626] flex items-center justify-center text-[#C90024]">
                <Flame className="w-6 h-6" />
              </div>
              <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-[2px] tracking-wider ${
                activeScenarios.heatwave_high_ac ? 'bg-[#C90024] text-white' : 'bg-[#181818] text-[#777777]'
              }`}>
                {activeScenarios.heatwave_high_ac ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <h3 className="font-display font-black italic text-lg text-white uppercase tracking-wider">
              HEATWAVE &amp; HIGH AC
            </h3>
            <p className="text-xs text-[#AAAAAA] font-mono mt-2 leading-relaxed">
              Injects &gt;43.0°C cell thermal excursion and cabin climate draw to trigger Module 3 chiller guard rules.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1C1C1C]">
            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => onTrigger('heatwave_high_ac')}
              className={`w-full py-3 px-4 rounded-[2px] font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                activeScenarios.heatwave_high_ac
                  ? 'bg-white text-black'
                  : 'mayhem-btn-crimson'
              }`}
            >
              {activeScenarios.heatwave_high_ac ? 'DISABLE HEATWAVE' : 'INJECT HEATWAVE & AC'}
            </button>
          </div>
        </div>

        {/* Scenario 3: Charger Fault */}
        <div className={`bg-[#111111] border rounded-[3px] p-6 flex flex-col justify-between shadow-2xl transition-all ${
          activeScenarios.charger_fault ? 'border-[#C90024] ring-1 ring-[#C90024]' : 'border-[#262626]'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-[2px] bg-[#181818] border border-[#262626] flex items-center justify-center text-[#C90024]">
                <ZapOff className="w-6 h-6" />
              </div>
              <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-[2px] tracking-wider ${
                activeScenarios.charger_fault ? 'bg-[#C90024] text-white' : 'bg-[#181818] text-[#777777]'
              }`}>
                {activeScenarios.charger_fault ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <h3 className="font-display font-black italic text-lg text-white uppercase tracking-wider">
              PRIMARY CHARGER FAULT
            </h3>
            <p className="text-xs text-[#AAAAAA] font-mono mt-2 leading-relaxed">
              Simulates a hardware outage at the primary corridor charging station, testing Module 2 rerouting.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1C1C1C]">
            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => onTrigger('charger_fault')}
              className={`w-full py-3 px-4 rounded-[2px] font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                activeScenarios.charger_fault
                  ? 'bg-white text-black'
                  : 'mayhem-btn-crimson'
              }`}
            >
              {activeScenarios.charger_fault ? 'CLEAR CHARGER FAULT' : 'INJECT CHARGER FAULT'}
            </button>
          </div>
        </div>

        {/* Scenario 4: Critical Low SoC */}
        <div className={`bg-[#111111] border rounded-[3px] p-6 flex flex-col justify-between shadow-2xl transition-all ${
          activeScenarios.critical_low_soc ? 'border-[#C90024] ring-1 ring-[#C90024]' : 'border-[#262626]'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-[2px] bg-[#181818] border border-[#262626] flex items-center justify-center text-[#C90024]">
                <BatteryWarning className="w-6 h-6" />
              </div>
              <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-[2px] tracking-wider ${
                activeScenarios.critical_low_soc ? 'bg-[#C90024] text-white' : 'bg-[#181818] text-[#777777]'
              }`}>
                {activeScenarios.critical_low_soc ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <h3 className="font-display font-black italic text-lg text-white uppercase tracking-wider">
              CRITICAL LOW SOC (14%)
            </h3>
            <p className="text-xs text-[#AAAAAA] font-mono mt-2 leading-relaxed">
              Forces battery SoC below the 15% safety floor to verify low-reserve alarms and immediate charger locking.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1C1C1C]">
            <button
              type="button"
              disabled={triggerBusy}
              onClick={() => onTrigger('critical_low_soc')}
              className={`w-full py-3 px-4 rounded-[2px] font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                activeScenarios.critical_low_soc
                  ? 'bg-white text-black'
                  : 'mayhem-btn-crimson'
              }`}
            >
              {activeScenarios.critical_low_soc ? 'RESET SOC' : 'INJECT LOW SOC'}
            </button>
          </div>
        </div>
      </div>

      {/* Stream Controls & Impact Analysis */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-4 mb-5 flex-wrap gap-3">
          <div>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              LIVE STREAM REACTION MATRIX
            </h3>
            <p className="text-xs text-[#777777] font-mono mt-0.5">
              Instantaneous telemetry and module directives from injected scenario rules.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onTrigger('toggle_pause')}
              className="px-4 py-2.5 rounded-[2px] border border-[#383838] bg-[#181818] hover:bg-white hover:text-black font-mono text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 transition-all"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'RESUME STREAM' : 'PAUSE STREAM'}</span>
            </button>

            <button
              type="button"
              onClick={() => onTrigger('reset')}
              className="px-4 py-2.5 rounded-[2px] border border-[#383838] bg-[#181818] hover:bg-white hover:text-black font-mono text-xs font-bold uppercase tracking-wider text-[#DDDDDD] flex items-center gap-2 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>RESET SIMULATION</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Module 1 Range Impact</div>
            <div className="font-display font-black text-xl text-white mt-1">
              Req: {m1?.required_soc_pct?.toFixed(1)}% ({m1?.status_code})
            </div>
            <p className="text-[11px] text-[#AAAAAA] mt-1">{m1?.summary}</p>
          </div>

          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Module 2 Charger Impact</div>
            <div className="font-display font-black text-xl text-white mt-1">
              Status: {m2?.reroute_status}
            </div>
            <p className="text-[11px] text-[#AAAAAA] mt-1">{m2?.reason}</p>
          </div>

          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4">
            <div className="text-[10px] text-[#777777] uppercase font-bold">Module 3 Thermal Impact</div>
            <div className="font-display font-black text-xl text-white mt-1">
              State: {m3?.thermal_state} ({telemetry.battery_temp_c?.toFixed(1)}°C)
            </div>
            <p className="text-[11px] text-[#AAAAAA] mt-1">{m3?.recommendation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}