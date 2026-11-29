import React, { useState } from 'react';
import {
  Server,
  Activity,
  Radio,
  Cpu,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Terminal,
  Database,
  Layers,
} from 'lucide-react';

export default function MonitoringPage({ state, wsConnected }) {
  const condenseMeta = state?.condense_meta || {};
  const alerts = state?.alerts || [];
  const modules = state?.modules || {};
  const topicCounts = condenseMeta?.topic_counts || {};
  const lastPayloads = condenseMeta?.last_payloads || {};

  const [activeTab, setActiveTab] = useState('alerts');
  const topicKeys = Object.keys(topicCounts);
  const topics =
    topicKeys.length > 0
      ? topicKeys
      : [
          'ev-telemetry',
          'charger-status',
          'ev-processed',
          'ev-alerts',
          'vikings_charger-maintenance',
        ];
  const [selectedTopic, setSelectedTopic] = useState('vikings_ev-telemetry');
  const activeTopic = topics.includes(selectedTopic) ? selectedTopic : topics[0];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 bg-[#C90024]" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#999999]">
              INFRASTRUCTURE // DIAGNOSTICS &amp; TOPIC STREAMS
            </span>
          </div>
          <h2 className="mayhem-headline text-3xl sm:text-4xl text-white tracking-wider">
            SYSTEM MONITORING.
          </h2>
          <p className="text-xs text-[#888888] mt-1 font-mono">
            FastAPI backend health, WebSocket broadcast latency, and Condense (Apache Kafka) pipeline diagnostics.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-[2px] bg-[#111111] border border-[#262626]">
            <span className={`w-2 h-2 ${wsConnected ? 'bg-[#C90024] animate-pulse' : 'bg-[#555555]'}`} />
            <span className="text-white font-bold">{wsConnected ? 'BROKER ONLINE' : 'DISCONNECTED'}</span>
          </span>
        </div>
      </div>

      {/* Infrastructure Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Backend API */}
        <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-4 font-mono text-xs">
          <div className="flex items-center justify-between text-[#888888] mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">FastAPI Backend</span>
            <Server className="w-4 h-4 text-[#C90024]" />
          </div>
          <div className="text-lg font-bold text-white tracking-wide">HEALTHY · 200 OK</div>
          <div className="text-[11px] text-[#888888] mt-1">Port 8000 · Uvicorn ASGI</div>
        </div>

        {/* WebSocket */}
        <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-4 font-mono text-xs">
          <div className="flex items-center justify-between text-[#888888] mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">WebSocket `/ws`</span>
            <Radio className="w-4 h-4 text-white" />
          </div>
          <div className="text-lg font-bold text-white tracking-wide">
            {wsConnected ? 'ACTIVE · 1.5s TICKS' : 'CONNECTING...'}
          </div>
          <div className="text-[11px] text-[#888888] mt-1">JSON Telemetry Broadcast</div>
        </div>

        {/* Kafka Broker */}
        <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-4 font-mono text-xs">
          <div className="flex items-center justify-between text-[#888888] mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Kafka Pipeline</span>
            <Database className="w-4 h-4 text-[#C90024]" />
          </div>
          <div className="text-lg font-bold text-white tracking-wide">
            {condenseMeta.security_protocol || 'SASL_SSL'}
          </div>
          <div className="text-[11px] text-[#888888] mt-1 truncate">
            {condenseMeta.bootstrap_servers || 'localhost:9092'}
          </div>
        </div>

        {/* Consumer Group */}
        <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-4 font-mono text-xs">
          <div className="flex items-center justify-between text-[#888888] mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Consumer Group</span>
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="text-sm font-bold text-white truncate">
            {condenseMeta.consumer_group || 'bosch-ev-group-2026'}
          </div>
          <div className="text-[11px] text-[#888888] mt-1">Source: {condenseMeta.stream_source || 'condense-producer'}</div>
        </div>
      </div>

      {/* Condense Kafka Topic Counters Strip */}
      <div className="bg-[#111111] border border-[#262626] rounded-[2px] p-4">
        <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-[#888888] mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-[#C90024]" />
          <span>Apache Kafka Topic Ingestion Counters</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          {topics.map((tName) => (
            <div key={tName} className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-3 flex items-center justify-between">
              <span className="text-[#888888] truncate">{tName}</span>
              <span className="text-white font-bold text-base ml-2">{topicCounts[tName] ?? 0}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Real-time Alerts & Kafka JSON Payload Inspector Split */}
      <div className="bg-[#111111] border border-[#262626] rounded-[2px] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0A0A0A] border-b border-[#262626] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C90024]" />
            <span className="font-mono font-bold text-xs uppercase tracking-wider text-white">
              Topic Stream &amp; Alert Feed
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-[2px] bg-[#161616] text-[#C90024] border border-[#262626] font-bold">
              {alerts.length} Events
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#111111] p-1 rounded-[2px] border border-[#262626] font-mono text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`px-3 py-1 rounded-[2px] transition-colors ${
                activeTab === 'alerts'
                  ? 'bg-[#C90024] text-white font-bold'
                  : 'text-[#888888] hover:text-white'
              }`}
            >
              ev-alerts Feed
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kafka')}
              className={`px-3 py-1 rounded-[2px] transition-colors flex items-center gap-1.5 ${
                activeTab === 'kafka'
                  ? 'bg-[#C90024] text-white font-bold'
                  : 'text-[#888888] hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Payload Inspector
            </button>
          </div>
        </div>

        {activeTab === 'alerts' ? (
          <div className="p-4 space-y-2.5 max-h-[380px] overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="py-12 text-center text-xs font-mono text-[#888888]">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-white" />
                <div>Zero critical alerts on topic `ev-alerts`.</div>
                <div className="text-[11px] text-[#666666] mt-1">All telemetry systems operating within nominal thresholds.</div>
              </div>
            ) : (
              alerts.map((alt) => (
                <div
                  key={alt.alert_id}
                  className="p-3.5 rounded-[2px] bg-[#0A0A0A] border border-[#262626] font-mono text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-[#888888] mb-1">
                    <span className="font-bold text-[#C90024] px-2 py-0.5 rounded-[2px] bg-[#161616] border border-[#C90024]/40">
                      {alt.severity || 'ALERT'}
                    </span>
                    <span>{alt.timestamp ? new Date(alt.timestamp).toLocaleTimeString() : ''}</span>
                  </div>
                  <div className="font-bold text-white text-sm mt-1">{alt.title}</div>
                  <p className="text-xs text-[#D0D0D0] mt-1">{alt.message}</p>
                  <div className="mt-2 pt-2 border-t border-[#262626] text-[11px] text-[#888888] flex justify-between">
                    <span>Code: <b className="text-white">{alt.code}</b></span>
                    <span>Directive: <b className="text-[#C90024]">{alt.directive || alt.action}</b></span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3 font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[#888888] font-semibold">Select Topic:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {topics.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTopic(t)}
                    className={`px-3 py-1 rounded-[2px] text-xs font-bold transition-all ${
                      activeTopic === t
                        ? 'bg-[#C90024] text-white'
                        : 'bg-[#0A0A0A] border border-[#262626] text-[#888888] hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#050505] rounded-[2px] p-4 border border-[#262626]">
              {lastPayloads[activeTopic] ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {Object.entries(lastPayloads[activeTopic])
                    .filter(([, v]) => typeof v !== 'object' || v === null)
                    .map(([k, v]) => (
                      <div
                        key={k}
                        className="bg-[#111111] border border-[#262626] rounded-[2px] p-2.5"
                      >
                        <div className="text-[10px] text-[#888888] uppercase truncate">
                          {k.replace(/_/g, ' ')}
                        </div>
                        <div className="text-white font-bold text-xs mt-1 truncate">
                          {String(v)}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="py-8 text-center text-[#888888]">
                  Awaiting live Kafka frame on `{activeTopic}`...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}