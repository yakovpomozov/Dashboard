import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import StatCard from '../components/StatCard.jsx';

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

function SectionHeader({ title, badge }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">{title}</h2>
      {badge && (
        <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-gray-500">{badge}</span>
      )}
      <div className="flex-1 h-px bg-white/5" />
    </div>
  );
}

function HealthBadge({ label, ok }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border ${ok ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
      <span className={`w-2 h-2 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-400'} animate-pulse`} />
      {label}
    </div>
  );
}

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [contacts, setContacts] = useState(null);
  const [calls, setCalls] = useState(null);
  const [appointments, setAppointments] = useState(null);
  const [opportunities, setOpportunities] = useState(null);
  const [revenue, setRevenue] = useState(null);

  const [loadingHealth, setLoadingHealth] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingCalls, setLoadingCalls] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [loadingOpportunities, setLoadingOpportunities] = useState(true);
  const [loadingRevenue, setLoadingRevenue] = useState(true);

  const [errorContacts, setErrorContacts] = useState(null);
  const [errorCalls, setErrorCalls] = useState(null);
  const [errorAppointments, setErrorAppointments] = useState(null);
  const [errorOpportunities, setErrorOpportunities] = useState(null);
  const [errorRevenue, setErrorRevenue] = useState(null);

  const fetchHealth = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const { data } = await axios.get('/api/health');
      setHealth(data);
    } catch (err) {
      console.error('[health]', err);
      setHealth(null);
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  const fetchContacts = useCallback(async () => {
    setLoadingContacts(true);
    setErrorContacts(null);
    try {
      const { data } = await axios.get('/api/ghl/contacts');
      setContacts(data);
    } catch (err) {
      console.error('[contacts]', err);
      setErrorContacts(err.response?.data?.error || err.message);
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  const fetchCalls = useCallback(async () => {
    setLoadingCalls(true);
    setErrorCalls(null);
    try {
      const { data } = await axios.get('/api/ghl/calls');
      setCalls(data);
    } catch (err) {
      console.error('[calls]', err);
      setErrorCalls(err.response?.data?.error || err.message);
    } finally {
      setLoadingCalls(false);
    }
  }, []);

  const fetchAppointments = useCallback(async () => {
    setLoadingAppointments(true);
    setErrorAppointments(null);
    try {
      const { data } = await axios.get('/api/ghl/appointments');
      setAppointments(data);
    } catch (err) {
      console.error('[appointments]', err);
      setErrorAppointments(err.response?.data?.error || err.message);
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  const fetchOpportunities = useCallback(async () => {
    setLoadingOpportunities(true);
    setErrorOpportunities(null);
    try {
      const { data } = await axios.get('/api/ghl/opportunities');
      setOpportunities(data);
    } catch (err) {
      console.error('[opportunities]', err);
      setErrorOpportunities(err.response?.data?.error || err.message);
    } finally {
      setLoadingOpportunities(false);
    }
  }, []);

  const fetchRevenue = useCallback(async () => {
    setLoadingRevenue(true);
    setErrorRevenue(null);
    try {
      const { data } = await axios.get('/api/authorize/transactions');
      setRevenue(data);
    } catch (err) {
      console.error('[revenue]', err);
      setErrorRevenue(err.response?.data?.error || err.message);
    } finally {
      setLoadingRevenue(false);
    }
  }, []);

  const fetchAll = useCallback(() => {
    fetchHealth();
    fetchContacts();
    fetchCalls();
    fetchAppointments();
    fetchOpportunities();
    fetchRevenue();
  }, [fetchHealth, fetchContacts, fetchCalls, fetchAppointments, fetchOpportunities, fetchRevenue]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const fmt = (n) => n !== null && n !== undefined ? n.toLocaleString() : '—';
  const fmtMoney = (n) => n !== null && n !== undefined ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';

  const monthGoal = revenue?.monthGoal || 100000;
  const monthProgress = revenue ? Math.min((revenue.revenueMonth / monthGoal) * 100, 100) : 0;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Auto-refreshes every 5 minutes</p>
        </div>
        <button
          onClick={fetchAll}
          className="flex items-center gap-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-gray-400 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* API Health */}
      <div className="bg-[#12121a] border border-white/5 rounded-xl p-4 mb-6">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">API Status</p>
        {loadingHealth ? (
          <div className="flex gap-2">
            {['GHL API', 'GHL Location', 'Auth.net Login', 'Auth.net Key', 'Auth.net Env'].map(k => (
              <div key={k} className="h-7 w-24 bg-white/5 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {health?.keys ? Object.entries(health.keys).map(([key, ok]) => (
              <HealthBadge key={key} label={key.replace(/_/g, ' ')} ok={ok} />
            )) : (
              <span className="text-xs text-red-400">Could not reach server</span>
            )}
          </div>
        )}
      </div>

      {/* GHL Section */}
      <SectionHeader title="GoHighLevel" badge="GHL" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
        <StatCard
          title="New Leads Today"
          value={fmt(contacts?.leadsToday)}
          icon="👤"
          loading={loadingContacts}
          error={errorContacts}
          onRetry={fetchContacts}
          accent="indigo"
        />
        <StatCard
          title="New Leads This Week"
          value={fmt(contacts?.leadsWeek)}
          icon="📅"
          loading={loadingContacts}
          error={errorContacts}
          onRetry={fetchContacts}
          accent="indigo"
        />
        <StatCard
          title="New Leads This Month"
          value={fmt(contacts?.leadsMonth)}
          icon="📆"
          loading={loadingContacts}
          error={errorContacts}
          onRetry={fetchContacts}
          accent="indigo"
        />
        <StatCard
          title="Total Contacts"
          value={fmt(contacts?.total)}
          icon="👥"
          loading={loadingContacts}
          error={errorContacts}
          onRetry={fetchContacts}
          accent="blue"
        />
        <StatCard
          title="Total Calls Made"
          value={fmt(calls?.total)}
          subtitle={`Today: ${calls?.callsToday ?? '—'} · Week: ${calls?.callsWeek ?? '—'}`}
          icon="📞"
          loading={loadingCalls}
          error={errorCalls}
          onRetry={fetchCalls}
          accent="purple"
        />
        <StatCard
          title="Total Texts Sent"
          value={fmt(calls?.textsSent)}
          icon="💬"
          loading={loadingCalls}
          error={errorCalls}
          onRetry={fetchCalls}
          accent="purple"
        />
        <StatCard
          title="Appts Booked This Week"
          value={fmt(appointments?.booked)}
          icon="📋"
          loading={loadingAppointments}
          error={errorAppointments}
          onRetry={fetchAppointments}
          accent="yellow"
        />
        <StatCard
          title="Show Rate"
          value={appointments ? `${appointments.showRate}%` : '—'}
          subtitle={`Showed: ${appointments?.showed ?? '—'}`}
          icon="✅"
          loading={loadingAppointments}
          error={errorAppointments}
          onRetry={fetchAppointments}
          accent="green"
        />
        <StatCard
          title="No Shows"
          value={fmt(appointments?.noShowed)}
          icon="❌"
          loading={loadingAppointments}
          error={errorAppointments}
          onRetry={fetchAppointments}
          accent="red"
        />
        <StatCard
          title="Pipeline Conversion"
          value={opportunities ? `${opportunities.conversionRate}%` : '—'}
          subtitle={`Won: ${opportunities?.won ?? '—'} · Lost: ${opportunities?.lost ?? '—'}`}
          icon="🎯"
          loading={loadingOpportunities}
          error={errorOpportunities}
          onRetry={fetchOpportunities}
          accent="green"
        />
      </div>

      {/* Authorize.net Section */}
      <SectionHeader title="Authorize.net" badge="Revenue" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <StatCard
          title="Revenue Today"
          value={fmtMoney(revenue?.revenueToday)}
          icon="💵"
          loading={loadingRevenue}
          error={errorRevenue}
          onRetry={fetchRevenue}
          accent="green"
        />
        <StatCard
          title="Revenue This Week"
          value={fmtMoney(revenue?.revenueWeek)}
          icon="📈"
          loading={loadingRevenue}
          error={errorRevenue}
          onRetry={fetchRevenue}
          accent="green"
        />
        <StatCard
          title="Revenue This Month"
          value={fmtMoney(revenue?.revenueMonth)}
          icon="🏆"
          loading={loadingRevenue}
          error={errorRevenue}
          onRetry={fetchRevenue}
          accent="green"
        />
      </div>

      {/* Monthly Goal Progress */}
      {!loadingRevenue && !errorRevenue && (
        <div className="bg-[#12121a] border border-white/5 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Goal Progress</p>
            <p className="text-xs text-gray-400">
              {fmtMoney(revenue?.revenueMonth)} / {fmtMoney(monthGoal)}
            </p>
          </div>
          <div className="h-3 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-700"
              style={{ width: `${monthProgress}%` }}
            />
          </div>
          <p className="text-xs text-gray-600 mt-1.5">{monthProgress.toFixed(1)}% of $100,000 goal</p>
        </div>
      )}
    </div>
  );
}
