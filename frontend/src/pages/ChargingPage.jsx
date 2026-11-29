import React from 'react';
import {
  Zap,
  Navigation,
  Clock,
  CheckCircle2,
  AlertOctagon,
  ShieldAlert,
  Server,
  Info,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import ChargerPredictiveMaintenancePanel from '../components/ChargerPredictiveMaintenancePanel.jsx';

export default function ChargingPage({ state, onTrigger }) {
  const telemetry = state?.telemetry || {};
  const modules = state?.modules || {};
  const m2 = modules.module_2_rerouter;
  const m5 = modules.module_5_predictive_maintenance;
  const recCharger = m2?.recommended_charger;
  const allChargers = m2?.all_chargers || [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white">
            CHARGING RADAR.
          </h2>
          <p className="text-xs text-[#AAAAAA] mt-1 font-mono uppercase tracking-widest font-semibold">
            Autonomous corridor fast-charger tracking // queue-time analytics // emergency fault rerouting
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-[2px] bg-[#111111] border border-[#383838] text-white font-bold">
            PROTOCOL: <b className="text-[#C90024]">OCPP 2.0.1 / ISO 15118</b>
          </span>
        </div>
      </div>

      {/* Recommended Hub Hero Card */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-[2px] bg-[#1C1C1C] text-white border border-[#383838]">
              MODULE 02
            </span>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              {m2?.reroute_active ? 'ACTIVE REROUTE TARGET' : 'OPTIMAL STANDBY CHARGER HUB'}
            </h3>
          </div>
          <span
            className={`text-xs font-mono font-bold px-3 py-1 rounded-[2px] ${
              m2?.reroute_active
                ? 'bg-[#C90024] text-white animate-pulse'
                : 'bg-[#1C1C1C] border border-[#383838] text-[#DDDDDD]'
            }`}
          >
            {m2?.reroute_status || 'STANDBY'}
          </span>
        </div>

        {recCharger ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-5">
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-[#777777] uppercase font-bold">Recommended Station</span>
                <span className="font-bold text-white px-2.5 py-0.5 bg-[#C90024] rounded-[2px]">
                  {recCharger.max_power_kw} kW DC FAST
                </span>
              </div>
              <div className="font-display font-black italic text-2xl text-white">
                {recCharger.name}
              </div>
              <p className="text-xs text-[#777777] font-mono mt-1">
                Located {recCharger.distance_along_route_km} km along corridor. Multi-stall station with live telemetry.
              </p>

              <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-[#1C1C1C] font-mono text-xs">
                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold">Distance</div>
                  <div className="font-display font-black text-base text-white mt-0.5">{recCharger.distance_to_charger_km} km</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold">Arrival SoC</div>
                  <div className="font-display font-black text-base text-white mt-0.5">{recCharger.projected_arrival_soc_pct}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold">Stalls</div>
                  <div className="font-display font-black text-base text-white mt-0.5">
                    {recCharger.available_stalls}/{recCharger.total_stalls}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold">To 80% Time</div>
                  <div className="font-display font-black text-base text-white mt-0.5">{recCharger.charge_time_to_80_min}m</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 font-mono text-xs">
              <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-4">
                <div className="text-[10px] text-[#777777] uppercase font-bold">Reroute Automation Logic</div>
                <p className="text-[#DDDDDD] mt-1 text-[11px] leading-relaxed">
                  {m2?.reason || 'Monitoring corridor charging infrastructure for fault triggers or critical buffer drops below 15% floor.'}
                </p>
              </div>

              <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#777777] uppercase block font-bold">Station Status</span>
                  <span className="text-white font-bold">{recCharger.status} · ONLINE</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#777777] uppercase block font-bold">Queue Delay</span>
                  <span className="text-white font-bold">{recCharger.estimated_wait_min} min</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs font-mono text-[#777777]">
            <AlertOctagon className="w-8 h-8 mx-auto mb-2 text-[#C90024]" />
            <div>No reachable charging stations at current consumption rate.</div>
            <div className="text-[#555555] mt-1">Engage Eco-Coach cap to extend range buffer.</div>
          </div>
        )}
      </div>

      {/* Corridor Charging Network Table */}
      <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-4">
          <div>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              CORRIDOR CHARGING NETWORK MATRIX
            </h3>
            <p className="text-xs text-[#777777] font-mono mt-0.5">
              Live status, queue delays, and arrival forecasts across all stations on the active route.
            </p>
          </div>
          <span className="text-xs font-mono text-[#AAAAAA] font-bold">
            {allChargers.length} STATIONS ONLINE
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#262626] text-[10px] text-[#777777] uppercase">
                <th className="py-2.5 px-3">Station Name</th>
                <th className="py-2.5 px-3">Distance</th>
                <th className="py-2.5 px-3">Power Rating</th>
                <th className="py-2.5 px-3">Stalls</th>
                <th className="py-2.5 px-3">Queue Wait</th>
                <th className="py-2.5 px-3">Arrival SoC</th>
                <th className="py-2.5 px-3">Health Risk</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]">
              {allChargers.map((chg) => {
                const isFault = chg.status === 'FAULT' || chg.status === 'OFFLINE';
                const isRec = recCharger && recCharger.charger_id === chg.charger_id;
                const hStatus = chg.health_status || 'Healthy';
                const hScore = chg.health_risk_score ?? 0;
                return (
                  <tr
                    key={chg.charger_id}
                    className={`transition-colors ${isRec ? 'bg-[#181818]' : 'hover:bg-[#0A0A0A]'}`}
                  >
                    <td className="py-3 px-3">
                      <div className="font-bold text-white flex items-center gap-2">
                        {isRec && <span className="text-xs text-[#C90024]">★</span>}
                        <span>{chg.name}</span>
                      </div>
                      <div className="text-[10px] text-[#777777]">ID: {chg.charger_id}</div>
                    </td>
                    <td className="py-3 px-3 text-[#DDDDDD]">{chg.distance_to_charger_km} km</td>
                    <td className="py-3 px-3 text-white font-semibold">{chg.max_power_kw} kW DC</td>
                    <td className="py-3 px-3 text-[#DDDDDD]">
                      {chg.available_stalls}/{chg.total_stalls}
                    </td>
                    <td className="py-3 px-3 text-[#DDDDDD]">{chg.estimated_wait_min} min</td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-white">{chg.projected_arrival_soc_pct}%</span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold border ${
                          hStatus === 'Critical'
                            ? 'bg-[#C90024]/20 text-[#C90024] border-[#C90024]/50'
                            : hStatus === 'Warning'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                            : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                        }`}
                      >
                        {hStatus.toUpperCase()} ({hScore})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold ${
                          isFault
                            ? 'bg-[#C90024] text-white'
                            : 'bg-[#1C1C1C] border border-[#383838] text-white'
                        }`}
                      >
                        {chg.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charger Predictive Maintenance Panel (Module 05 - Isolation Forest) */}
      <ChargerPredictiveMaintenancePanel maintenance={m5} chargers={allChargers} />
    </div>
  );
}