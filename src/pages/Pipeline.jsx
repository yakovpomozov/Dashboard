import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Spinner } from '../components/StatCard.jsx';

const REFRESH_INTERVAL = 5 * 60 * 1000;

function FunnelStage({ stage, index, max, total }) {
  const pct = max > 0 ? (stage.count / max) * 100 : 0;
  const dropoff = index > 0 && total > 0 ? ((1 - stage.count / (total || 1)) * 100).toFixed(0) : null;
  const colors = [
    'bg-indigo-500', 'bg-purple-500', 'bg-blue-500',
    'bg-cyan-500', 'bg-teal-500', 'bg-emerald-500',
    'bg-yellow-500', 'bg-orange-500', 'bg-red-500',
  ];
  const color = colors[index % colors.length];

  return (
    <div className="relative">
      <div className="flex items-center gap-4 py-2">
        {/* Stage label */}
        <div className="w-36 text-right shrink-0">
          <p className="text-sm font-medium text-gray-300 truncate">{stage.name}</p>
        </div>
        {/* Bar */}
        <div className="flex-1 relative h-9 bg-white/5 rounded-lg overflow-hidden">
          <div
            className={`h-full ${color} opacity-80 rounded-lg transition-all duration-700`}
            style={{ width: `${Math.max(pct, 2)}%` }}
          />
          <span className="absolute inset-0 flex items-center px-3 text-sm font-semibold text-white">
            {stage.count.toLocaleString()}
          </span>
        </div>
        {/* Dropoff */}
        <div className="w-16 shrink-0">
          {dropoff !== null && (
            <span className="text-xs text-gray-500">-{dropoff}%</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Pipeline() {
  const [pipelines, setPipelines] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(0);

  const fetchPipeline = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get('/api/ghl/pipeline');
      setPipelines(data.pipelines || []);
    } catch (err) {
      console.error('[pipeline]', err);
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPipeline();
    const interval = setInterval(fetchPipeline, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchPipeline]);

  const currentPipeline = pipelines?.[selected];
  const stages = currentPipeline?.stages || [];

  // Build stage rows with contact counts (use opportunityCount if available)
  const stageRows = stages.map((s) => ({
    id: s.id,
    name: s.name,
    count: s.opportunityCount ?? s.contactCount ?? 0,
  }));

  const maxCount = Math.max(...stageRows.map(s => s.count), 1);
  const firstCount = stageRows[0]?.count || 0;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Pipeline</h1>
          <p className="text-sm text-gray-500 mt-0.5">Visual funnel with dropoff between stages</p>
        </div>
        <button
          onClick={fetchPipeline}
          className="flex items-center gap-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-gray-400 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="bg-[#12121a] border border-white/5 rounded-xl p-8">
          <Spinner />
        </div>
      ) : error ? (
        <div className="bg-[#12121a] border border-red-500/20 rounded-xl p-6">
          <p className="text-red-400 text-sm mb-3">{error}</p>
          <button
            onClick={fetchPipeline}
            className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded px-3 py-1.5 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : !pipelines?.length ? (
        <div className="bg-[#12121a] border border-white/5 rounded-xl p-8 text-center">
          <p className="text-gray-500 text-sm">No pipelines found for this location.</p>
        </div>
      ) : (
        <>
          {/* Pipeline selector */}
          {pipelines.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-5">
              {pipelines.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setSelected(i)}
                  className={`text-sm px-3 py-1.5 rounded-lg border transition-all ${
                    i === selected
                      ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
                      : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          {/* Funnel */}
          <div className="bg-[#12121a] border border-white/5 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">{currentPipeline?.name}</h2>
              <span className="text-xs text-gray-500">
                {stageRows.length} stages · {stageRows.reduce((s, r) => s + r.count, 0).toLocaleString()} total
              </span>
            </div>

            {stageRows.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">No stages configured in this pipeline.</p>
            ) : (
              <div className="flex flex-col gap-0.5">
                {stageRows.map((stage, i) => (
                  <FunnelStage
                    key={stage.id}
                    stage={stage}
                    index={i}
                    max={maxCount}
                    total={firstCount}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Summary stats */}
          {stageRows.length > 1 && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-[#12121a] border border-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Top of Funnel</p>
                <p className="text-xl font-bold text-indigo-400">{stageRows[0]?.count.toLocaleString()}</p>
                <p className="text-xs text-gray-600 mt-0.5">{stageRows[0]?.name}</p>
              </div>
              <div className="bg-[#12121a] border border-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Bottom of Funnel</p>
                <p className="text-xl font-bold text-emerald-400">{stageRows[stageRows.length - 1]?.count.toLocaleString()}</p>
                <p className="text-xs text-gray-600 mt-0.5">{stageRows[stageRows.length - 1]?.name}</p>
              </div>
              <div className="bg-[#12121a] border border-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Overall Dropoff</p>
                <p className="text-xl font-bold text-yellow-400">
                  {firstCount > 0
                    ? `${(((firstCount - stageRows[stageRows.length - 1]?.count) / firstCount) * 100).toFixed(1)}%`
                    : '—'}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">Top → Bottom</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
