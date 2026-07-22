'use client';

import React from 'react';

export default function StaffDashboard() {
  const stats = [
    { title: 'Platform GMV', value: 'KES 14,839,200.00', icon: 'ph-trend-up', color: 'text-emerald-500 bg-emerald-500/10' },
    { title: 'Active Campaigns', value: '18 Campaigns', icon: 'ph-megaphone', color: 'text-blue-500 bg-blue-500/10' },
    { title: 'Influencer Collabs', value: '84 Partnerships', icon: 'ph-handshake', color: 'text-purple-500 bg-purple-500/10' },
    { title: 'Accrued Platform Fees', value: 'KES 741,960.00', icon: 'ph-bank', color: 'text-amber-500 bg-amber-500/10' }
  ];

  const criticalAlerts = [
    { title: 'Budget Cap Warning', desc: 'July Influencer payouts approaching KES 500,000 threshold.', type: 'warning' },
    { title: 'WHT Remittance Pending', desc: 'Standard 3% KRA Withholding Tax due on August 20th.', type: 'info' }
  ];

  const recentcollabs = [
    { influencer: 'Njugush', brand: 'Fashion Outlet', budget: 'KES 120,000.00', status: 'Active', matchRate: '94%' },
    { influencer: 'Crazy Kennar', brand: 'Tech Store', budget: 'KES 250,000.00', status: 'Completed', matchRate: '98%' },
    { influencer: 'Azziad N.', brand: 'Beauty Brand', budget: 'KES 80,000.00', status: 'Pending Review', matchRate: '87%' }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      
      {/* Welcome Banner */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-dark dark:text-white">Staff Command Center</h1>
          <p className="text-ink-muted dark:text-gray-400 mt-1">Real-time overview of campaign budgets, platform fees, and brand integrations.</p>
        </div>
        <div className="flex items-center space-x-2">
          <button className="flex items-center space-x-2 px-3 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 font-semibold rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm">
            <i className="ph ph-calendar"></i>
            <span>Fiscal Year 2026</span>
          </button>
        </div>
      </div>

      {/* Critical Alerts */}
      <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
        {criticalAlerts.map((alert, idx) => (
          <div key={idx} className={`p-4 border rounded-sm flex items-start space-x-3 ${
            alert.type === 'warning'
              ? 'bg-amber-500/5 border-amber-500/20 text-amber-900 dark:text-amber-300'
              : 'bg-blue-500/5 border-blue-500/20 text-blue-900 dark:text-blue-300'
          }`}>
            <i className={`ph ${alert.type === 'warning' ? 'ph-warning' : 'ph-info'} text-lg shrink-0 mt-0.5`}></i>
            <div>
              <h4 className="font-bold text-[12.5px] uppercase tracking-wide">{alert.title}</h4>
              <p className="text-ink-base dark:text-gray-400 mt-0.5 text-[12px]">{alert.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Core Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white dark:bg-[#161917] p-5 rounded-sm shadow-dense dark:shadow-dense-dark border border-gray-200 dark:border-dark-border hover:border-brand-500/30 dark:hover:border-brand-500/25 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-ink-muted dark:text-gray-400">{stat.title}</span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stat.color}`}>
                <i className={`ph ${stat.icon} text-base`}></i>
              </div>
            </div>
            <div className="text-xl font-bold tracking-tight text-ink-dark dark:text-gray-100 font-mono">
              {stat.value}
            </div>
            <div className="text-[10px] text-emerald-500 mt-1 flex items-center">
              <i className="ph ph-trend-up mr-1 text-[11px]"></i> +14.2% from last month
            </div>
          </div>
        ))}
      </div>

      {/* Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Collabs Table */}
        <div className="lg:col-span-2 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
              <i className="ph ph-handshake mr-2 text-brand-500"></i> Spotlight Collaborations
            </h3>
            <a href="/collabs" className="text-brand-500 hover:underline font-semibold text-[12px]">View all</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-dark-border text-ink-muted uppercase tracking-wider font-mono">
                  <th className="py-2.5 font-semibold">Influencer</th>
                  <th className="py-2.5 font-semibold">Brand Partner</th>
                  <th className="py-2.5 font-semibold">Budget</th>
                  <th className="py-2.5 font-semibold text-center">Score</th>
                  <th className="py-2.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-dark-border text-ink-base dark:text-gray-300">
                {recentcollabs.map((collab, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-dark-hover transition-colors">
                    <td className="py-3 font-semibold text-ink-dark dark:text-gray-200">{collab.influencer}</td>
                    <td className="py-3">{collab.brand}</td>
                    <td className="py-3 font-mono">{collab.budget}</td>
                    <td className="py-3 text-center font-bold text-brand-600 dark:text-brand-400">{collab.matchRate}</td>
                    <td className="py-3 text-right">
                      <span className={`inline-flex px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wide ${
                        collab.status === 'Active'
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : collab.status === 'Completed'
                          ? 'bg-blue-500/10 text-blue-600'
                          : 'bg-amber-500/10 text-amber-600'
                      }`}>
                        {collab.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Campaign Metrics Radial Mock */}
        <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center mb-4">
              <i className="ph ph-chart-pie mr-2 text-brand-500"></i> Channel Allocation
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="font-semibold">Instagram Reels</span>
                  <span className="font-mono text-ink-muted">KES 1,200,000.00 (45%)</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-[#202421] rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500" style={{ width: '45%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="font-semibold">TikTok Collabs</span>
                  <span className="font-mono text-ink-muted">KES 933,330.00 (35%)</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-[#202421] rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: '35%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="font-semibold">YouTube Integrations</span>
                  <span className="font-mono text-ink-muted">KES 533,330.00 (20%)</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-[#202421] rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500" style={{ width: '20%' }}></div>
                </div>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-gray-100 dark:border-dark-border text-center text-[11px] text-ink-muted">
            Audited general marketing budget allocations.
          </div>
        </div>

      </div>
    </div>
  );
}
