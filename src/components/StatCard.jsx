import React from 'react';

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-6">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function StatCard({ title, value, subtitle, loading, error, onRetry, accent = 'indigo', icon }) {
  const accentMap = {
    indigo: 'text-indigo-400',
    green: 'text-emerald-400',
    red: 'text-red-400',
    yellow: 'text-yellow-400',
    blue: 'text-blue-400',
    purple: 'text-purple-400',
  };

  return (
    <div className="bg-[#12121a] border border-white/5 rounded-xl p-4 flex flex-col gap-2 min-h-[110px]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{title}</p>
        {icon && <span className="text-gray-600 text-lg">{icon}</span>}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-red-400 break-words">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="self-start text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded px-2 py-1 transition-colors"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <p className={`text-2xl font-bold ${accentMap[accent] || accentMap.indigo}`}>{value ?? '—'}</p>
          {subtitle && <p className="text-xs text-gray-600">{subtitle}</p>}
        </>
      )}
    </div>
  );
}
