import React, { useState } from 'react';
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  Radio,
  Database,
} from 'lucide-react';

export default function LiveAlertFeed({ alerts, condenseMeta }) {
  const [activeTab, setActiveTab] = useState('alerts');
  const [selectedTopic, setSelectedTopic] = useState('ev-telemetry');

  const topicCounts = condenseMeta?.topic_counts || {};
  const lastPayloads = condenseMeta?.last_payloads || {};
  const topics = ['ev-telemetry', 'charger-status', 'ev-processed', 'ev-alerts'];

  return (
    <div className="bg-[#0B101B] border border-slate-800/90 rounded-xl overflow-hidden flex flex-col shadow-2xl h-full">
      {/* Header with Alerts / Condense Stream Inspector Toggle */}
      <div className="px-4 py-2.5 bg-[#0E1525] border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
          <span className="font-display font-bold text-xs uppercase tracking-wider text-slate-200">
            CONDENSE LIVE STREAM &amp; ALERT FEED
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300">
            {(alerts || []).length} events
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#070B12] p-0.5 rounded-lg border border-slate-800 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              activeTab === 'alerts'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ev-alerts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kafka')}
            className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 ${
              activeTab === 'kafka'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3 h-3" />
            Kafka Inspector
          </button>
        </div>
      </div>

      {/* Condense Topic Counters Bar */}
      <div className="px-3 py-1.5 bg-[#070B12] border-b border-slate-800/80 grid grid-cols-4 gap-1.5 font-mono text-[10px]">
        {topics.map((tName) => (
          <div
            key={tName}
            className="bg-[#0C1220] border border-slate-800/80 rounded px-2 py-1 flex items-center justify-between"
          >
            <span className="text-slate-400 truncate">{tName}</span>
            <span className="text-cyan-300 font-bold ml-1">
              {topicCounts[tName] ?? 0}
            </span>
          </div>
        ))}
      </div>

      {/* Body Area */}
      {activeTab === 'alerts' ? (
        <div className="p-3 space-y-2 overflow-y-auto max-h-[340px] flex-1">
          {!alerts || alerts.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center font-mono text-xs text-slate-500">
              <CheckCircle2 className="w-7 h-7 text-emerald-500/60 mb-2" />
              <div>No critical anomalies on topic `ev-alerts`.</div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                Trigger Steep Climb, Heatwave, or Charger Fault above to test live stream rules.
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
                  className={`rounded-lg p-2.5 border font-mono text-xs transition-all ${
                    isCrit
                      ? 'bg-rose-950/35 border-rose-500/60 text-rose-100'
                      : isWarn
                      ? 'bg-amber-950/30 border-amber-500/50 text-amber-100'
                      : 'bg-[#080D18] border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      {isCrit ? (
                        <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                          isCrit
                            ? 'bg-rose-900/90 text-rose-200'
                            : 'bg-amber-900/80 text-amber-200'
                        }`}
                      >
                        {alt.code}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {alt.module}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {timeStr}
                    </span>
                  </div>

                  <div className="font-sans font-semibold text-xs text-white">
                    {alt.title}
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    {alt.message}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="p-3 flex flex-col flex-1 max-h-[340px]">
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`px-2 py-1 rounded font-mono text-[11px] border ${
                  selectedTopic === topic
                    ? 'bg-cyan-950 border-cyan-400 text-cyan-200 font-bold'
                    : 'bg-[#070B12] border-slate-800 text-slate-400'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>

          <div className="bg-[#05080E] border border-slate-800 rounded-lg p-2.5 font-mono text-[11px] text-cyan-300 overflow-auto flex-1">
            <div className="text-[10px] text-slate-500 mb-1">
              // Latest Condense Kafka Message on topic `{selectedTopic}` (SASL_SSL · 1.5s cadence)
            </div>
            <pre className="whitespace-pre-wrap break-all text-[11px] leading-snug">
              {JSON.stringify(
                lastPayloads[selectedTopic] || { status: 'awaiting_event' },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
