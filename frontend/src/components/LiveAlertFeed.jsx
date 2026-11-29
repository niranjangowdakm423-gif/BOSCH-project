import React, { useState } from 'react';
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  Radio,
  Database,
  Info,
  Clock,
  Layers,
} from 'lucide-react';

export default function LiveAlertFeed({ alerts, condenseMeta }) {
  const [activeTab, setActiveTab] = useState('alerts');
  const [selectedTopic, setSelectedTopic] = useState('ev-telemetry');

  const topicCounts = condenseMeta?.topic_counts || {};
  const lastPayloads = condenseMeta?.last_payloads || {};
  const topics = ['ev-telemetry', 'charger-status', 'ev-processed', 'ev-alerts'];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col shadow-premium h-full">
      {/* Header with Alerts / Condense Stream Inspector Toggle */}
      <div className="px-5 py-3.5 bg-platform-bg border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <span className="font-display font-bold text-xs uppercase tracking-wider text-platform-navy">
            Condense Stream &amp; Alert Feed
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-rose-100 border border-rose-200 text-rose-700 font-bold">
            {(alerts || []).length} events
          </span>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 font-mono text-xs shadow-subtle">
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`px-3 py-1 rounded-lg transition-all font-semibold ${
              activeTab === 'alerts'
                ? 'bg-sky-50 text-sky-700 border border-sky-200 shadow-sm'
                : 'text-platform-muted hover:text-platform-navy'
            }`}
          >
            Live Alerts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kafka')}
            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 font-semibold ${
              activeTab === 'kafka'
                ? 'bg-sky-50 text-sky-700 border border-sky-200 shadow-sm'
                : 'text-platform-muted hover:text-platform-navy'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Kafka Inspector
          </button>
        </div>
      </div>

      {/* Condense Topic Counters Bar */}
      <div className="px-4 py-2 bg-white border-b border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
        {topics.map((tName) => (
          <div
            key={tName}
            className="bg-platform-bg border border-slate-200/80 rounded-xl px-3 py-1.5 flex items-center justify-between"
          >
            <span className="text-platform-muted text-[11px] truncate">{tName}</span>
            <span className="text-sky-700 font-bold ml-1">
              {topicCounts[tName] ?? 0}
            </span>
          </div>
        ))}
      </div>

      {/* Body Area */}
      {activeTab === 'alerts' ? (
        <div className="p-4 space-y-2.5 overflow-y-auto max-h-[340px] flex-1">
          {!alerts || alerts.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center font-mono text-xs text-platform-muted">
              <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="font-semibold text-platform-navy text-sm">All Telemetry Ingestion Streams Nominal</div>
              <div className="text-xs text-platform-muted mt-1 max-w-sm">
                No active anomalies on topic <code className="text-sky-700 font-bold">ev-alerts</code>. Trigger Steep Climb, Heatwave, or Charger Fault to simulate real-time engine rules.
              </div>
            </div>
          ) : (
            alerts.map((alt) => {
              const isCrit = alt.severity === 'CRITICAL';
              const isWarn = alt.severity === 'WARNING';
              const timeStr = alt.timestamp
                ? new Date(alt.timestamp).toLocaleTimeString([], {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : '';

              return (
                <div
                  key={alt.alert_id}
                  className={`rounded-xl p-3 border font-mono text-xs transition-all ${
                    isCrit
                      ? 'bg-rose-50/70 border-rose-200 text-rose-900 shadow-subtle'
                      : isWarn
                      ? 'bg-amber-50/70 border-amber-200 text-amber-900 shadow-subtle'
                      : 'bg-platform-bg border-slate-200 text-platform-navy shadow-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      {isCrit ? (
                        <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isCrit
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : isWarn
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : 'bg-sky-100 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {alt.severity || 'ALERT'}
                      </span>
                      <span className="font-bold text-xs text-platform-navy">
                        {alt.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-platform-muted">
                      <Clock className="w-3 h-3" />
                      <span>{timeStr}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-platform-text mb-2 pl-6">
                    {alt.message}
                  </p>

                  <div className="pl-6 flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-200/60 text-platform-muted">
                    <span className="truncate">
                      Code: <b className="text-platform-navy">{alt.code}</b>
                    </span>
                    <span className="text-sky-700 font-semibold truncate ml-2">
                      {alt.action || alt.directive}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Kafka Stream Inspector Tab */
        <div className="p-4 flex flex-col flex-1 max-h-[340px]">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-mono text-platform-muted font-semibold">Select Topic:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTopic(t)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-xs font-semibold transition-all ${
                    selectedTopic === t
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-platform-bg border border-slate-200 text-platform-muted hover:text-platform-navy'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-platform-navy rounded-xl p-3 border border-slate-800 flex-1 overflow-auto font-mono text-xs dark-scrollbar shadow-inner">
            <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1.5 mb-2">
              <span className="text-sky-400 font-bold">Topic: {selectedTopic}</span>
              <span>Updated: {new Date().toLocaleTimeString()}</span>
            </div>
            <pre className="text-slate-200 text-[11px] leading-relaxed">
              {JSON.stringify(lastPayloads[selectedTopic] || { message: 'Waiting for topic frame...' }, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}