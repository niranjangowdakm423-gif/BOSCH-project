import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  TrendingUp,
  Wrench,
  Zap,
} from 'lucide-react';

function RiskSparkline({ trend = [], healthStatus = 'Healthy' }) {
  if (!trend || trend.length < 2) {
    return (
      <div className="h-9 flex items-center text-[10px] font-mono text-[#555555]">
        COLLECTING TREND...
      </div>
    );
  }

  const width = 140;
  const height = 34;
  const pad = 3;
  const points = trend.map((pt, idx) => {
    const x = pad + (idx / Math.max(1, trend.length - 1)) * (width - pad * 2);
    const val = Math.max(0, Math.min(100, Number(pt.risk_score ?? 0)));
    const y = height - pad - (val / 100) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const strokeColor =
    healthStatus === 'Critical'
      ? '#C90024'
      : healthStatus === 'Warning'
      ? '#F59E0B'
      : '#10B981';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-9 overflow-visible"
      aria-label="Charger Risk Trend"
    >
      <line
        x1={pad}
        y1={height - pad - 0.7 * (height - pad * 2)}
        x2={width - pad}
        y2={height - pad - 0.7 * (height - pad * 2)}
        stroke="#262626"
        strokeDasharray="3 3"
        strokeWidth="1"
      />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
    </svg>
  );
}

function getStatusStyles(healthStatus) {
  if (healthStatus === 'Critical') {
    return {
      badge: 'bg-[#C90024] text-white border-[#C90024]',
      bar: 'bg-[#C90024]',
      border: 'border-[#C90024]/70',
      text: 'text-[#C90024]',
    };
  }
  if (healthStatus === 'Warning') {
    return {
      badge: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
      bar: 'bg-amber-400',
      border: 'border-amber-500/40',
      text: 'text-amber-400',
    };
  }
  return {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    bar: 'bg-emerald-400',
    border: 'border-[#262626]',
    text: 'text-emerald-400',
  };
}

export default function ChargerPredictiveMaintenancePanel({ maintenance, chargers = [] }) {
  const stations = maintenance?.stations || [];
  const alerts = maintenance?.maintenance_alerts || [];
  const fleetStatus = maintenance?.fleet_status || 'CORRIDOR_HEALTHY';
  const avgRisk = maintenance?.avg_risk_score ?? 0;
  const healthyCount = maintenance?.healthy_count ?? 0;
  const warningCount = maintenance?.warning_count ?? 0;
  const criticalCount = maintenance?.critical_count ?? 0;
  const anomalyCount = maintenance?.anomaly_count ?? 0;

  const rerouterMap = {};
  for (const chg of chargers) {
    rerouterMap[chg.charger_id] = chg;
  }

  return (
    <div className="bg-[#111111] border border-[#262626] rounded-[3px] p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#262626] pb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-[2px] bg-[#1C1C1C] text-white border border-[#383838]">
              MODULE 05
            </span>
            <h3 className="font-display font-black italic text-lg uppercase tracking-wider text-white">
              CHARGER PREDICTIVE MAINTENANCE
            </h3>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-[2px] bg-[#181818] border border-[#262626] text-[#AAAAAA] flex items-center gap-1">
              <Cpu className="w-3 h-3 text-[#C90024]" />
              ISOLATION FOREST ML
            </span>
          </div>
          <p className="text-xs text-[#777777] font-mono mt-1">
            Real-time Kafka/Condense charger telemetry analysis // power stability, session duration, connector faults &amp; uptime risk scoring.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          <span
            className={`px-3 py-1 rounded-[2px] font-bold border ${
              criticalCount > 0
                ? 'bg-[#C90024] text-white border-[#C90024] animate-pulse'
                : warningCount > 0
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
            }`}
          >
            {fleetStatus}
          </span>
        </div>
      </div>

      {/* Fleet KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono">
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-3.5">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Avg Risk Score</div>
          <div className="font-display font-black italic text-2xl text-white mt-1">
            {avgRisk}
            <span className="text-xs font-mono text-[#777777] not-italic"> / 100</span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-3.5">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Healthy</div>
          <div className="font-display font-black italic text-2xl text-emerald-400 mt-1">
            {healthyCount}
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-3.5">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Warning</div>
          <div className="font-display font-black italic text-2xl text-amber-400 mt-1">
            {warningCount}
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-3.5">
          <div className="text-[10px] text-[#777777] uppercase font-bold">Critical</div>
          <div className="font-display font-black italic text-2xl text-[#C90024] mt-1">
            {criticalCount}
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#1C1C1C] rounded-[2px] p-3.5 col-span-2 sm:col-span-1">
          <div className="text-[10px] text-[#777777] uppercase font-bold">ML Anomalies</div>
          <div className="font-display font-black italic text-2xl text-white mt-1 flex items-center gap-2">
            <span>{anomalyCount}</span>
            <Activity className="w-4 h-4 text-[#C90024]" />
          </div>
        </div>
      </div>

      {/* Station Health & Risk Trend Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {stations.map((st) => {
          const styles = getStatusStyles(st.health_status);
          const m = st.telemetry_metrics || {};
          const rerouteInfo = rerouterMap[st.charger_id] || {};

          return (
            <div
              key={st.charger_id}
              className={`bg-[#0A0A0A] border ${styles.border} rounded-[2px] p-4 space-y-3.5 transition-all`}
            >
              {/* Station Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-black italic text-base text-white">
                      {st.name}
                    </span>
                    {st.is_anomaly && (
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-[2px] bg-[#C90024]/20 text-[#C90024] border border-[#C90024]/40">
                        ML ANOMALY
                      </span>
                    )}
                    {rerouteInfo.excluded_high_risk && (
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-[2px] bg-[#C90024] text-white">
                        EXCLUDED BY REROUTER
                      </span>
                    )}
                    {rerouteInfo.deprioritized_warning && (
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        DEPRIORITIZED
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-[#777777] mt-0.5">
                    ID: {st.charger_id} · IF SCORE: {st.isolation_forest_score}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-block text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-[2px] border ${styles.badge}`}
                  >
                    {st.health_status}
                  </span>
                  <div className={`font-display font-black italic text-xl mt-1 ${styles.text}`}>
                    {st.health_risk_score}
                    <span className="text-[10px] font-mono text-[#777777] not-italic"> / 100</span>
                  </div>
                </div>
              </div>

              {/* Risk Progress Bar */}
              <div className="w-full h-1.5 bg-[#181818] rounded-full overflow-hidden">
                <div
                  className={`h-full ${styles.bar} transition-all duration-500`}
                  style={{ width: `${Math.min(100, Math.max(2, st.health_risk_score))}%` }}
                />
              </div>

              {/* Telemetry Metrics + Risk Trend Sparkline */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-1">
                <div className="sm:col-span-8 grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="bg-[#111111] border border-[#1C1C1C] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#777777] uppercase">Power Fluct</div>
                    <div className="text-white font-bold mt-0.5">
                      ±{m.power_fluctuation_kw ?? 0} kW
                    </div>
                  </div>
                  <div className="bg-[#111111] border border-[#1C1C1C] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#777777] uppercase">Conn Faults</div>
                    <div className="text-white font-bold mt-0.5">
                      {m.connector_failures_24h ?? 0} / 24h
                    </div>
                  </div>
                  <div className="bg-[#111111] border border-[#1C1C1C] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#777777] uppercase">Uptime / Sess</div>
                    <div className="text-white font-bold mt-0.5">
                      {m.uptime_pct_24h ?? 99}% · {m.session_duration_min ?? 25}m
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-4 bg-[#111111] border border-[#1C1C1C] p-2 rounded-[2px]">
                  <div className="text-[9px] font-mono text-[#777777] uppercase flex items-center gap-1 mb-0.5">
                    <TrendingUp className="w-3 h-3 text-[#C90024]" />
                    Risk Trend
                  </div>
                  <RiskSparkline trend={st.risk_trend} healthStatus={st.health_status} />
                </div>
              </div>

              {/* Detected Anomalies & Recommended Maintenance Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#1C1C1C] font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                    Detected Anomalies
                  </div>
                  {st.detected_anomalies && st.detected_anomalies.length > 0 ? (
                    <ul className="space-y-1 text-[#DDDDDD]">
                      {st.detected_anomalies.map((anom, i) => (
                        <li key={i} className="leading-snug">
                          • {anom}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Nominal OCPP telemetry</span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[10px] text-[#777777] uppercase font-bold mb-1 flex items-center gap-1">
                    <Wrench className="w-3 h-3 text-[#C90024]" />
                    Recommended Actions
                  </div>
                  <ul className="space-y-1 text-[#AAAAAA]">
                    {(st.recommended_actions || []).map((act, i) => (
                      <li key={i} className="leading-snug">
                        → {act}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Maintenance Alerts Banner */}
      {alerts.length > 0 && (
        <div className="bg-[#0A0A0A] border border-[#C90024]/40 rounded-[2px] p-4 space-y-2">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#C90024]" />
            <span>ACTIVE PREDICTIVE MAINTENANCE ALERTS ({alerts.length})</span>
          </div>
          <div className="divide-y divide-[#1C1C1C]">
            {alerts.map((al, idx) => (
              <div
                key={`${al.charger_id}-${idx}`}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs"
              >
                <div>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-[2px] mr-2 ${
                      al.severity === 'CRITICAL'
                        ? 'bg-[#C90024] text-white'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    }`}
                  >
                    {al.health_status.toUpperCase()} ({al.health_risk_score}/100)
                  </span>
                  <span className="text-white font-bold">{al.station_name}</span>
                </div>
                <div className="text-[#AAAAAA] text-[11px]">
                  Action: <span className="text-white">{al.recommended_action}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
