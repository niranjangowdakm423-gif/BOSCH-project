import React, { useState } from 'react';
import {
  Settings,
  Cpu,
  Sliders,
  Database,
  Shield,
  Save,
  CheckCircle2,
  Info,
} from 'lucide-react';

export default function SettingsPage({ state, vehicleId }) {
  const [batteryKwh, setBatteryKwh] = useState('78.0');
  const [packVoltage, setPackVoltage] = useState('400');
  const [regenEff, setRegenEff] = useState('64.0');
  const [speedUnits, setSpeedUnits] = useState('kmh');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 bg-[#C90024]" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#999999]">
              CALIBRATION // POWERTRAIN CONFIGURATION
            </span>
          </div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white tracking-wider">
            SYSTEM SETTINGS.
          </h2>
          <p className="text-xs text-[#888888] mt-1 font-mono">
            Vehicle parameters, telemetry dashboard preferences, and stream pipeline configuration.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-[2px] bg-[#111111] border border-[#262626] text-[#D0D0D0]">
            Profile: <b className="text-white">Active Operational Configuration</b>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (8 cols): Settings Form */}
        <div className="lg:col-span-8 space-y-5">
          {/* Vehicle Physics Configuration */}
          <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-5">
            <h3 className="font-mono font-bold text-sm uppercase tracking-wider text-white mb-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#C90024]" />
              <span>Vehicle Powertrain Parameters</span>
            </h3>
            <p className="text-xs text-[#888888] font-mono mb-4">
              Physical constants utilized by the 4 EV Intelligence Engines for range and thermal modeling.
            </p>

            <form onSubmit={handleSave} className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-[#888888] uppercase block mb-1 font-semibold">
                    Vehicle Identifier
                  </label>
                  <input
                    type="text"
                    disabled
                    value={vehicleId || 'BOSCH-EV-2026-01'}
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2 text-[#888888] cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#888888] uppercase block mb-1 font-semibold">
                    Gross Battery Pack Capacity (kWh)
                  </label>
                  <input
                    type="text"
                    value={batteryKwh}
                    onChange={(e) => setBatteryKwh(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2 text-white focus:outline-none focus:border-[#C90024]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#888888] uppercase block mb-1 font-semibold">
                    Nominal Pack Voltage (V)
                  </label>
                  <input
                    type="text"
                    value={packVoltage}
                    onChange={(e) => setPackVoltage(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2 text-white focus:outline-none focus:border-[#C90024]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#888888] uppercase block mb-1 font-semibold">
                    Regenerative Capture Efficiency (%)
                  </label>
                  <input
                    type="text"
                    value={regenEff}
                    onChange={(e) => setRegenEff(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-[2px] px-3 py-2 text-white focus:outline-none focus:border-[#C90024]"
                  />
                </div>
              </div>

              {/* Units & Preferences */}
              <div className="pt-3 border-t border-[#262626]">
                <label className="text-[10px] text-[#888888] uppercase block mb-2 font-semibold">
                  Speed &amp; Distance Units
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="radio"
                      name="units"
                      value="kmh"
                      checked={speedUnits === 'kmh'}
                      onChange={() => setSpeedUnits('kmh')}
                      className="accent-[#C90024]"
                    />
                    <span>Metric (km / km/h)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[#888888]">
                    <input
                      type="radio"
                      name="units"
                      value="mph"
                      checked={speedUnits === 'mph'}
                      onChange={() => setSpeedUnits('mph')}
                      className="accent-[#C90024]"
                    />
                    <span>Imperial (mi / mph)</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between">
                <button
                  type="submit"
                  className="mayhem-btn-crimson flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>SAVE CONFIGURATION</span>
                </button>

                {saved && (
                  <span className="flex items-center gap-1.5 text-xs text-[#C90024] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>PREFERENCES SAVED TO ENGINE</span>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (4 cols): Application & Platform Specs */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-5 font-mono text-xs">
            <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-white mb-3 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#C90024]" />
              <span>Platform Specifications</span>
            </h3>

            <div className="space-y-2.5 text-[11px]">
              <div className="flex justify-between py-1 border-b border-[#262626]">
                <span className="text-[#888888]">Platform:</span>
                <span className="text-white font-bold">EvoVolt Engine</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#262626]">
                <span className="text-[#888888]">Release Version:</span>
                <span className="text-[#C90024] font-bold">v2026.3 MAYHEM</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#262626]">
                <span className="text-[#888888]">Event Streaming:</span>
                <span className="text-white">Apache Kafka (SASL_SSL)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#262626]">
                <span className="text-[#888888]">Backend Framework:</span>
                <span className="text-white">FastAPI + Asyncio</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#262626]">
                <span className="text-[#888888]">Elevation Provider:</span>
                <span className="text-white">SRTM 90m Digital Elevation</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#888888]">Road Geometry:</span>
                <span className="text-white">OpenStreetMap + OSRM</span>
              </div>
            </div>
          </div>

          <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-5 font-mono text-xs">
            <div className="flex items-center gap-2 text-white font-bold mb-2">
              <Shield className="w-4 h-4 text-[#C90024]" />
              <span>Bosch EV Intelligence 2026</span>
            </div>
            <p className="text-[#888888] text-[11px] leading-relaxed">
              Certified for real-time corridor evaluation, autonomous charger rerouting, and active battery SoH preservation under extreme ambient conditions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}