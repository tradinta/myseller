'use client';

import React from 'react';

export default function CollabsPage() {
  const brandIntegrations = [
    { influencer: 'Njugush', brand: 'Fashion Outlet', reach: '2.4M', engagement: '6.4%', conversion: '2.1%', matches: '94%', category: 'Lifestyle' },
    { influencer: 'Crazy Kennar', brand: 'Tech Store', reach: '3.1M', engagement: '9.2%', conversion: '4.8%', matches: '98%', category: 'Comedy/Tech' },
    { influencer: 'Azziad N.', brand: 'Beauty Brand', reach: '4.5M', engagement: '7.8%', conversion: '3.2%', matches: '87%', category: 'Fashion/Beauty' },
    { influencer: 'Amina Abdi', brand: 'Scent Gallery', reach: '950K', engagement: '5.1%', conversion: '1.9%', matches: '91%', category: 'Lifestyle' }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-tight text-ink-dark dark:text-white">Influencer Brand Collabs</h1>
        <p className="text-ink-muted dark:text-gray-400 mt-1">Audit and match influencer profiles with storefront brands based on conversion rate projections.</p>
      </div>

      {/* Grid overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark">
          <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 uppercase tracking-wider block">Total Active Partners</span>
          <span className="text-2xl font-bold font-mono tracking-tight block mt-1">112 Creators</span>
          <span className="text-[10px] text-emerald-500 mt-1 block">8 new joined this week</span>
        </div>
        <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark">
          <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 uppercase tracking-wider block">Avg Match Conversion</span>
          <span className="text-2xl font-bold font-mono tracking-tight block mt-1">3.45%</span>
          <span className="text-[10px] text-brand-600 dark:text-brand-400 mt-1 block">Platform index above target</span>
        </div>
        <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark">
          <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 uppercase tracking-wider block">Collab GMV Generated</span>
          <span className="text-2xl font-bold font-mono tracking-tight block mt-1">KES 3,845,900.00</span>
          <span className="text-[10px] text-emerald-500 mt-1 block">30-day attribution ledger</span>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark">
        <div className="p-5 border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
          <h3 className="text-[12px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Creator Integrations Registry</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/20 dark:bg-black/5 text-ink-muted uppercase tracking-wider font-mono text-[10px]">
                <th className="py-3 px-5 font-semibold">Influencer</th>
                <th className="py-3 px-5 font-semibold">Matched Brand</th>
                <th className="py-3 px-5 font-semibold">Vertical Category</th>
                <th className="py-3 px-5 font-semibold text-center">Follower Reach</th>
                <th className="py-3 px-5 font-semibold text-center">Engagement</th>
                <th className="py-3 px-5 font-semibold text-center">Avg Conversion</th>
                <th className="py-3 px-5 font-semibold text-right">Attribution Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-dark-border text-ink-base dark:text-gray-300">
              {brandIntegrations.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50/30 dark:hover:bg-dark-hover transition-colors">
                  <td className="py-3.5 px-5 font-bold text-ink-dark dark:text-gray-200">{item.influencer}</td>
                  <td className="py-3.5 px-5 font-medium">{item.brand}</td>
                  <td className="py-3.5 px-5 text-brand-600 dark:text-brand-400 font-semibold">{item.category}</td>
                  <td className="py-3.5 px-5 text-center font-mono">{item.reach}</td>
                  <td className="py-3.5 px-5 text-center font-mono">{item.engagement}</td>
                  <td className="py-3.5 px-5 text-center font-mono font-medium text-emerald-500">{item.conversion}</td>
                  <td className="py-3.5 px-5 text-right font-mono font-bold text-ink-dark dark:text-gray-100">{item.matches}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
