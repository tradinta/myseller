'use client';

import React, { useEffect, useState } from 'react';

interface ModeratorStats {
  openTickets: number;
  pendingShopAudits: number;
  activeMerchants: number;
  suspendedAccounts: number;
}

export default function ModeratorOverview() {
  const [stats, setStats] = useState<ModeratorStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/stats');
      if (!res.ok) {
        throw new Error('Failed to retrieve moderation statistics.');
      }
      const data: ModeratorStats = await res.json();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Error connecting to API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    { title: 'Open Tickets', value: stats ? `${stats.openTickets} Tickets` : '—', icon: 'ph-ticket', color: 'text-amber-500 bg-amber-500/10' },
    { title: 'Pending Shop Audits', value: stats ? `${stats.pendingShopAudits} Storefronts` : '—', icon: 'ph-storefront', color: 'text-blue-500 bg-blue-500/10' },
    { title: 'Active Merchants', value: stats ? `${stats.activeMerchants} Shops` : '—', icon: 'ph-users-three', color: 'text-emerald-500 bg-emerald-500/10' },
    { title: 'Suspended Accounts', value: stats ? `${stats.suspendedAccounts} Users` : '—', icon: 'ph-prohibit', color: 'text-rose-500 bg-rose-500/10' }
  ];

  const recentActions = [
    { target: 'M-Pesa Gateway', type: 'System Audit', desc: 'Auto-verification of disbursement ledger completed.', date: 'Just now', status: 'Success' },
    { target: 'Vogue Boutique', type: 'Merchant Audit', desc: 'Shop verification approved by moderator.', date: '10 mins ago', status: 'Approved' },
    { target: 'user_9210', type: 'User Moderation', desc: 'Account flagged for high checkout failure rate.', date: '45 mins ago', status: 'Flagged' }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      
      {/* Welcome Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-dark dark:text-white">Moderator Command</h1>
          <p className="text-ink-muted dark:text-gray-400 mt-1">Audit merchant registrations, handle user grievances, and manage platform safety settings.</p>
        </div>
        <button 
          onClick={fetchStats}
          className="flex items-center justify-center w-9 h-9 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors cursor-pointer shrink-0"
          title="Refresh Statistics"
        >
          <i className="ph ph-arrows-clockwise text-lg"></i>
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400 flex items-start space-x-3">
          <i className="ph-bold ph-warning text-lg shrink-0 mt-0.5"></i>
          <div>
            <h4 className="font-bold">Moderator API Offline</h4>
            <p className="text-[12px] mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {isLoading ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm animate-pulse"></div>
          ))
        ) : (
          statCards.map((stat, idx) => (
            <div key={idx} className="bg-white dark:bg-dark-card p-5 rounded-sm shadow-dense dark:shadow-dense-dark border border-gray-200 dark:border-dark-border hover:border-brand-500/30 dark:hover:border-brand-500/25 transition-all">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[12px] font-medium text-ink-muted dark:text-gray-400">{stat.title}</span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stat.color}`}>
                  <i className={`ph ${stat.icon} text-base`}></i>
                </div>
              </div>
              <div className="text-xl font-bold tracking-tight text-ink-dark dark:text-gray-100 font-mono">
                {stat.value}
              </div>
              <div className="text-[10px] text-ink-muted mt-1 font-mono">
                Live metrics from platform DB
              </div>
            </div>
          ))
        )}
      </div>

      {/* Main split section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Moderator Logs */}
        <div className="lg:col-span-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark p-5">
          <h3 className="text-sm font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center mb-4">
            <i className="ph ph-activity mr-2 text-brand-500"></i> Audit Activity Logs
          </h3>
          <div className="space-y-4">
            {recentActions.map((act, idx) => (
              <div key={idx} className="flex items-center justify-between p-3.5 rounded-sm bg-gray-50 dark:bg-[#121413] border border-gray-150 dark:border-dark-border">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="ph ph-shield-checkered text-base"></i>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-ink-dark dark:text-gray-200">{act.target}</span>
                      <span className="text-[10px] uppercase font-mono text-ink-muted bg-gray-200 dark:bg-gray-800 px-1 rounded-xs">{act.type}</span>
                    </div>
                    <p className="text-[12px] text-ink-base dark:text-gray-400 mt-0.5 leading-normal">{act.desc}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className={`inline-flex px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider ${
                    act.status === 'Success' || act.status === 'Approved'
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : 'bg-amber-500/10 text-amber-600'
                  }`}>
                    {act.status}
                  </span>
                  <span className="block text-[9px] text-ink-muted dark:text-gray-500 mt-1 font-mono">{act.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Security Checklist */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center mb-4">
              <i className="ph ph-shield-check mr-2 text-brand-500"></i> Platform Health
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 border-b border-gray-100 dark:border-dark-border">
                <span className="font-semibold text-ink-base dark:text-gray-300">Better Auth sessions</span>
                <span className="font-mono text-emerald-500 font-bold">Secure (SSL)</span>
              </div>
              <div className="flex items-center justify-between p-2 border-b border-gray-100 dark:border-dark-border">
                <span className="font-semibold text-ink-base dark:text-gray-300">Stripe API Status</span>
                <span className="font-mono text-emerald-500 font-bold">Operational</span>
              </div>
              <div className="flex items-center justify-between p-2 border-b border-gray-100 dark:border-dark-border">
                <span className="font-semibold text-ink-base dark:text-gray-300">Cloudflare R2 Sync</span>
                <span className="font-mono text-emerald-500 font-bold">Active</span>
              </div>
              <div className="flex items-center justify-between p-2">
                <span className="font-semibold text-ink-base dark:text-gray-300">M-Pesa Webhook</span>
                <span className="font-mono text-emerald-500 font-bold">Listening</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-gray-100 dark:border-dark-border text-center text-[11px] text-ink-muted">
            Internal Moderator audit board.
          </div>
        </div>

      </div>
    </div>
  );
}
