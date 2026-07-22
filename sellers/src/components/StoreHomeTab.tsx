'use client';

import React, { useState } from 'react';

interface StoreHomeTabProps {
  details: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
}

export default function StoreHomeTab({ details }: StoreHomeTabProps) {
  // Onboarding progress checklist state
  const [checklist, setChecklist] = useState([
    { id: '1', text: 'Create organization storefront', completed: true },
    { id: '2', text: 'Configure public contact details', completed: true },
    { id: '3', text: 'Upload brand logo asset', completed: details.logo ? true : false },
    { id: '4', text: 'Enforce team two-factor authentication', completed: true },
    { id: '5', text: 'Link payout method and bank credentials', completed: false },
  ]);

  const toggleChecklistItem = (id: string) => {
    setChecklist(prev => prev.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  };

  const completedCount = checklist.filter(item => item.completed).length;
  const progressPercent = Math.round((completedCount / checklist.length) * 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Dashboard Stats Panel */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Store Statistics Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="glass-card rounded-sm p-4.5 text-left relative overflow-hidden group hover:border-gray-700 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Monthly Volume</span>
              <i className="ph ph-currency-dollar text-gray-600 text-lg group-hover:text-[#7A8C74] transition-colors"></i>
            </div>
            <div className="text-lg font-bold text-gray-100">$12,480.00</div>
            <div className="text-[10px] font-mono text-emerald-500 mt-2 flex items-center">
              <i className="ph ph-trend-up mr-0.5"></i> +14.2% vs last month
            </div>
          </div>

          <div className="glass-card rounded-sm p-4.5 text-left relative overflow-hidden group hover:border-gray-700 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Catalogs / items</span>
              <i className="ph ph-tag text-gray-600 text-lg group-hover:text-[#7A8C74] transition-colors"></i>
            </div>
            <div className="text-lg font-bold text-gray-100">38 listings</div>
            <div className="text-[10px] font-mono text-[#7A8C74] mt-2 flex items-center">
              <i className="ph ph-check mr-0.5"></i> All synced in database
            </div>
          </div>

          <div className="glass-card rounded-sm p-4.5 text-left relative overflow-hidden group hover:border-gray-700 transition-colors col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Assigned Seats</span>
              <i className="ph ph-users-three text-gray-600 text-lg group-hover:text-[#7A8C74] transition-colors"></i>
            </div>
            <div className="text-lg font-bold text-gray-100">6 members</div>
            <div className="text-[10px] font-mono text-gray-500 mt-2">
              4 custom roles configured
            </div>
          </div>
        </div>

        {/* Performance Indicators grid */}
        <div className="glass-card rounded-sm p-6 space-y-4">
          <h2 className="text-[13px] font-bold text-gray-200 uppercase tracking-wider border-b border-[#282D29] pb-3">
            Storefront Health & Specifications
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 pt-2">
            <div className="flex justify-between items-center py-1.5 border-b border-[#1A1D1B]">
              <span className="text-gray-400 flex items-center"><i className="ph ph-hard-drive mr-2 text-gray-500"></i> R2 Storage Used</span>
              <span className="font-mono font-medium text-gray-200">42.5 MB / 5.0 GB</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#1A1D1B]">
              <span className="text-gray-400 flex items-center"><i className="ph ph-activity mr-2 text-gray-500"></i> API Request Health</span>
              <span className="text-emerald-500 font-semibold flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span> 99.98%
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#1A1D1B]">
              <span className="text-gray-400 flex items-center"><i className="ph ph-globe mr-2 text-gray-500"></i> Public CDN Latency</span>
              <span className="font-mono text-gray-200">14 ms (Cloudflare)</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#1A1D1B]">
              <span className="text-gray-400 flex items-center"><i className="ph ph-lock mr-2 text-gray-500"></i> 2FA Matrix Enforcement</span>
              <span className="text-[#7A8C74] font-semibold">Active</span>
            </div>
          </div>
        </div>

        {/* Helpful Notice box */}
        <div className="bg-[#1A1D1B] border border-[#282D29] rounded-sm p-4 flex items-start space-x-3">
          <i className="ph ph-lightbulb text-[#7A8C74] text-lg shrink-0 mt-0.5"></i>
          <div className="space-y-1">
            <h3 className="text-[12px] font-semibold text-gray-300">Tip: Connect a Custom Domain</h3>
            <p className="text-[11.5px] text-gray-500 leading-relaxed">
              Avoid using raw `@slug` web links. Go to billing to upgrade to Scale Plan, which allows mapping custom domains (like `store.kyotoceramics.com`) directly to your MySeller storefront pages.
            </p>
          </div>
        </div>
      </div>

      {/* Right sidebar: Setup Guidance Checklist */}
      <div className="space-y-6">
        <div className="glass-card rounded-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-bold text-gray-200 uppercase tracking-wider">
              Setup Checklist
            </h2>
            <span className="bg-[#7A8C74]/10 text-[#7A8C74] font-bold text-[10px] px-2 py-0.5 rounded-sm">
              {progressPercent}% Done
            </span>
          </div>
          <p className="text-[11.5px] text-gray-500 leading-relaxed">
            Follow these simple setup steps to launch your shop and start accepting orders:
          </p>

          {/* Progress Slider */}
          <div className="w-full bg-[#1A1D1B] h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-[#7A8C74] h-full rounded-full transition-all duration-500 progress-bar-glow"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>

          {/* Checklist list */}
          <div className="space-y-3.5 pt-2">
            {checklist.map(item => (
              <div 
                key={item.id} 
                onClick={() => toggleChecklistItem(item.id)}
                className="flex items-start space-x-3 cursor-pointer group select-none"
              >
                <div className="mt-0.5 shrink-0">
                  {item.completed ? (
                    <div className="w-4 h-4 rounded-xs bg-[#7A8C74] text-white flex items-center justify-center">
                      <i className="ph ph-check text-[10px] font-bold"></i>
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-xs border border-gray-600 group-hover:border-gray-400 transition-colors bg-[#121413]"></div>
                  )}
                </div>
                <span className={`text-[12px] transition-all leading-snug ${
                  item.completed ? 'text-gray-500 line-through' : 'text-gray-300 group-hover:text-gray-100'
                }`}>
                  {item.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
