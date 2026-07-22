import React, { useState, useEffect } from 'react';

interface Campaign {
  id: string;
  organization: {
    name: string;
    logo?: string;
  };
  code: string;
  discountType: string;
  discountValue: string;
  payoutType: string;
  payoutValue: string;
  usesCount: number;
  totalRevenue: string;
  totalPayout: string;
  status: string;
}

interface CampaignsSubtabProps {
  campaigns: Campaign[];
  isLoading: boolean;
  filter: 'ACTIVE' | 'ARCHIVED';
  setFilter: (filter: 'ACTIVE' | 'ARCHIVED') => void;
  onArchive: (id: string) => void;
}

export default function CampaignsSubtab({
  campaigns,
  isLoading,
  filter,
  setFilter,
  onArchive,
}: CampaignsSubtabProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const totalItems = campaigns.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  // Guard current page range
  const activePage = Math.min(currentPage, totalPages);

  const paginatedCampaigns = campaigns.slice(
    (activePage - 1) * itemsPerPage,
    activePage * itemsPerPage
  );

  // Reset to first page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] text-ink-muted dark:text-gray-400">Filter list by:</span>
        
        {/* Campaign Filter Toggles */}
        <div className="flex bg-surface-bg dark:bg-dark-bg border border-gray-200 dark:border-dark-border rounded-sm p-0.5">
          <button
            onClick={() => setFilter('ACTIVE')}
            className={`px-3 py-1 text-[10px] uppercase font-bold tracking-wider rounded-xs cursor-pointer transition-colors ${
              filter === 'ACTIVE' ? 'bg-brand-500 text-white' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-300'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setFilter('ARCHIVED')}
            className={`px-3 py-1 text-[10px] uppercase font-bold tracking-wider rounded-xs cursor-pointer transition-colors ${
              filter === 'ARCHIVED' ? 'bg-brand-500 text-white' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-300'
            }`}
          >
            Archived
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-ink-muted dark:text-gray-500">Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-8 text-center rounded-sm text-ink-muted">
          <i className="ph ph-tag-crossover text-3xl mb-2 text-ink-muted/60 block"></i>
          No {filter.toLowerCase()} campaigns found.
        </div>
      ) : (
        <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card rounded-sm overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-200 dark:border-dark-border text-[11px] uppercase tracking-wider text-ink-muted font-bold bg-surface-bg dark:bg-[#121413]/50">
                  <th className="px-5 py-3 text-left">Brand & Code</th>
                  <th className="px-5 py-3 text-center">Reward Details</th>
                  <th className="px-5 py-3 text-right">Uses</th>
                  <th className="px-5 py-3 text-right">Revenue driven</th>
                  <th className="px-5 py-3 text-right">Your Earnings</th>
                  <th className="px-5 py-3 text-center" style={{ width: 100 }}></th>
                </tr>
              </thead>
              <tbody>
                {paginatedCampaigns.map(camp => (
                  <tr key={camp.id} className="border-b border-gray-100 dark:border-dark-border hover:bg-surface-bg/40 dark:hover:bg-[#121413]/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-surface-bg dark:bg-[#1C201D] border border-gray-200 dark:border-dark-border flex items-center justify-center overflow-hidden shrink-0">
                          {camp.organization.logo ? (
                            <img src={camp.organization.logo} alt={camp.organization.name} className="w-full h-full object-cover" />
                          ) : (
                            <i className="ph ph-storefront text-brand-500 text-xs"></i>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-brand-600 dark:text-brand-400 text-[13px]">{camp.code}</span>
                            <span className="text-[10px] bg-surface-bg dark:bg-[#1C201D] text-ink-muted dark:text-gray-400 px-1.5 py-0.25 rounded-sm">
                              {camp.discountType === 'PERCENTAGE' ? `${camp.discountValue}% Off` : `Kes ${Number(camp.discountValue).toLocaleString('en-KE')} Off`}
                            </span>
                          </div>
                          <div className="text-[11px] text-ink-muted dark:text-gray-500 mt-0.5">{camp.organization.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center font-semibold text-ink-dark dark:text-gray-300">
                      {camp.payoutType === 'PERCENTAGE' ? `${camp.payoutValue}% commission` : `Kes ${Number(camp.payoutValue).toLocaleString('en-KE')} per sale`}
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-ink-dark dark:text-gray-300">{camp.usesCount}</td>
                    <td className="px-5 py-4 text-right font-mono text-ink-muted dark:text-gray-400">Kes {Number(camp.totalRevenue).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-5 py-4 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold">Kes {Number(camp.totalPayout).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-5 py-4 text-center">
                      {camp.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => onArchive(camp.id)}
                          className="text-red-500 hover:text-red-600 transition-colors cursor-pointer text-[11px] font-medium font-sans"
                          title="Archive Campaign"
                        >
                          Archive
                        </button>
                      ) : camp.status === 'PAUSED' ? (
                        <span className="text-[10px] uppercase font-bold text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded-sm">Paused</span>
                      ) : camp.status === 'EXPIRED' ? (
                        <span className="text-[10px] uppercase font-bold text-red-500 bg-red-50 dark:bg-red-500/10 px-2 py-0.5 rounded-sm">Voided</span>
                      ) : (
                        <span className="text-[10px] uppercase font-bold text-ink-muted">Archived</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalItems > 0 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-surface-bg dark:bg-[#121413]/30 border-t border-gray-200 dark:border-dark-border select-none">
              <span className="text-[11px] text-ink-muted dark:text-gray-500 font-medium">
                Showing <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{(activePage - 1) * itemsPerPage + 1}</span> to{' '}
                <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{Math.min(activePage * itemsPerPage, totalItems)}</span> of{' '}
                <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{totalItems}</span> campaigns
              </span>
              
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={activePage === 1}
                  className="p-1.5 px-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-[#1A1D1B] disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-dark-card transition-all cursor-pointer disabled:cursor-not-allowed text-[11px] font-medium text-ink-dark dark:text-gray-300 flex items-center gap-1 active:scale-[0.98]"
                >
                  <i className="ph ph-caret-left text-[11px]"></i>
                  <span>Previous</span>
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={activePage === totalPages}
                  className="p-1.5 px-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-[#1A1D1B] disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-dark-card transition-all cursor-pointer disabled:cursor-not-allowed text-[11px] font-medium text-ink-dark dark:text-gray-300 flex items-center gap-1 active:scale-[0.98]"
                >
                  <span>Next</span>
                  <i className="ph ph-caret-right text-[11px]"></i>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
