import { useState, useEffect } from 'react';

const STATUS_COLORS = {
  connected: 'bg-green-500/20 text-green-300 border-green-500/40',
  ensured: 'bg-green-500/20 text-green-300 border-green-500/40',
  running: 'bg-green-500/20 text-green-300 border-green-500/40',
  connecting: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  disconnected: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  missing: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  error: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  degraded: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export default function BackendStatus({ status, loading, onRefresh }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(() => Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const lastChecked = status?.checkedAt ? new Date(status.checkedAt) : null;

  const getTimeAgo = (date) => {
    if (!date) return 'never';
    const seconds = Math.floor((now - date.getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const statusItems = [
    { key: 'mongodb', label: 'MongoDB Connection' },
    { key: 'analyticsIndexes', label: 'Analytics Indexes' },
    { key: 'api', label: 'CIIT Campus Tour API' },
  ];

  if (loading && !status) {
    return (
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
        <h3 className="text-lg font-semibold text-white">Backend Status</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {statusItems.map(({ key, label }) => (
            <div key={key} className="rounded-lg border border-slate-700 bg-slate-950 p-4 animate-pulse">
              <p className="text-sm font-medium text-slate-300">{label}</p>
              <div className="mt-2 h-4 bg-slate-800 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Backend Status</h3>
        <div className="flex items-center gap-3">
          {lastChecked && (
            <span className="text-xs text-slate-400">Last checked: {getTimeAgo(lastChecked)}</span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {statusItems.map(({ key, label }) => {
          const value = status?.[key] || 'unknown';
          const colorClass = STATUS_COLORS[value] || 'bg-slate-500/20 text-slate-300 border-slate-500/40';
          const displayValue = value.charAt(0).toUpperCase() + value.slice(1).replace(/([A-Z])/g, ' $1');

          return (
            <div key={key} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
              <p className="text-sm font-medium text-slate-300">{label}</p>
              <div className="mt-2">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClass}`}>
                  {displayValue}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}