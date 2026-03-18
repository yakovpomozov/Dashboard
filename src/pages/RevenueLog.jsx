import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Spinner } from '../components/StatCard.jsx';

const REFRESH_INTERVAL = 5 * 60 * 1000;

function StatusBadge({ status }) {
  const map = {
    settledSuccessfully: { label: 'Settled', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    refundSettledSuccessfully: { label: 'Refunded', cls: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
    voided: { label: 'Voided', cls: 'bg-gray-500/10 text-gray-400 border-gray-500/20' },
    declined: { label: 'Declined', cls: 'bg-red-500/10 text-red-400 border-red-500/20' },
  };
  const config = map[status] || { label: status || 'Unknown', cls: 'bg-white/5 text-gray-400 border-white/10' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${config.cls}`}>
      {config.label}
    </span>
  );
}

export default function RevenueLog() {
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get('/api/authorize/transactions');
      setRevenue(data);
    } catch (err) {
      console.error('[revenue log]', err);
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenue();
    const interval = setInterval(fetchRevenue, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchRevenue]);

  const filtered = useMemo(() => {
    if (!revenue?.transactions) return [];
    const q = search.toLowerCase();
    if (!q) return revenue.transactions;
    return revenue.transactions.filter(
      (t) =>
        t.clientName?.toLowerCase().includes(q) ||
        t.status?.toLowerCase().includes(q) ||
        String(t.amount).includes(q) ||
        t.id?.toLowerCase().includes(q)
    );
  }, [revenue, search]);

  const exportCSV = () => {
    if (!filtered.length) return;
    const header = 'ID,Client Name,Date,Amount,Status\n';
    const rows = filtered
      .map((t) =>
        [
          t.id,
          `"${t.clientName}"`,
          t.date ? new Date(t.date).toLocaleDateString() : '',
          t.amount.toFixed(2),
          t.status,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmtMoney = (n) =>
    n !== null && n !== undefined
      ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '—';

  const fmtDate = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return d;
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Revenue Log</h1>
          <p className="text-sm text-gray-500 mt-0.5">Authorize.net settled transactions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchRevenue}
            className="flex items-center gap-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-gray-400 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
          <button
            onClick={exportCSV}
            disabled={!filtered.length}
            className="flex items-center gap-2 text-xs bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 rounded-lg px-3 py-2 text-emerald-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Monthly total */}
      {!loading && !error && revenue && (
        <div className="bg-[#12121a] border border-white/5 rounded-xl p-4 mb-5">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Today</p>
              <p className="text-xl font-bold text-emerald-400">{fmtMoney(revenue.revenueToday)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">This Week</p>
              <p className="text-xl font-bold text-emerald-400">{fmtMoney(revenue.revenueWeek)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">This Month</p>
              <p className="text-xl font-bold text-emerald-400">{fmtMoney(revenue.revenueMonth)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, amount, ID..."
          className="w-full bg-[#12121a] border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
            ✕
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-[#12121a] border border-white/5 rounded-xl p-8">
          <Spinner />
        </div>
      ) : error ? (
        <div className="bg-[#12121a] border border-red-500/20 rounded-xl p-6">
          <p className="text-red-400 text-sm mb-3">{error}</p>
          <button
            onClick={fetchRevenue}
            className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded px-3 py-1.5 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="bg-[#12121a] border border-white/5 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-500 text-sm">
                {search ? 'No transactions match your search.' : 'No transactions found for this period.'}
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="hidden md:grid grid-cols-5 gap-4 px-5 py-3 border-b border-white/5 text-xs font-medium text-gray-500 uppercase tracking-wider">
                <span>Client</span>
                <span>Transaction ID</span>
                <span>Date</span>
                <span className="text-right">Amount</span>
                <span>Status</span>
              </div>
              {/* Rows */}
              <div className="divide-y divide-white/5">
                {filtered.map((t) => (
                  <div key={t.id} className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-4 px-5 py-3.5 hover:bg-white/2 transition-colors">
                    <span className="text-sm text-gray-200 font-medium truncate">{t.clientName || '—'}</span>
                    <span className="text-xs text-gray-500 font-mono truncate">{t.id || '—'}</span>
                    <span className="text-sm text-gray-400">{fmtDate(t.date)}</span>
                    <span className="text-sm font-semibold text-emerald-400 text-right">{fmtMoney(t.amount)}</span>
                    <span><StatusBadge status={t.status} /></span>
                  </div>
                ))}
              </div>
              {/* Footer */}
              <div className="px-5 py-3 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-gray-600">
                  {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
                  {search ? ` matching "${search}"` : ''}
                </span>
                <span className="text-xs text-gray-500">
                  Total: <span className="text-emerald-400 font-medium">
                    {fmtMoney(filtered.reduce((s, t) => s + (t.amount || 0), 0))}
                  </span>
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
