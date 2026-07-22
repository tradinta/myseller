'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './shops.module.css';

interface MerchantItem {
  id: string;
  name: string;
  status: 'Active' | 'Offline' | 'Suspended';
  kycVerified: boolean;
  gmv: string;
  productsCount: number;
  rating: number;
  joined: string;
  ownerName: string;
  ownerInitials: string;
}

export default function ShopsPage() {
  const router = useRouter();
  const [merchants, setMerchants] = useState<MerchantItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('All Statuses');
  const [verificationFilter, setVerificationFilter] = useState<string>('Verification: Any');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchMerchants = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/merchants');
      if (!res.ok) {
        throw new Error('Failed to fetch merchant records.');
      }
      const data = await res.json();
      setMerchants(data);
    } catch (err: any) {
      setError(err.message || 'Error loading merchants.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMerchants();
  }, []);

  const handleRowClick = (id: string) => {
    router.push(`/shops/${id}`);
  };

  // Filter application
  const filteredMerchants = merchants.filter((item) => {
    // Status Filter
    if (statusFilter !== 'All Statuses' && item.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }

    // Verification Filter
    if (verificationFilter === 'Verified' && !item.kycVerified) return false;
    if (verificationFilter === 'Unverified' && item.kycVerified) return false;

    // Search Query
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(searchLower) ||
      item.id.toLowerCase().includes(searchLower) ||
      item.ownerName.toLowerCase().includes(searchLower);

    return matchesSearch;
  });

  // KPI Calculations
  const totalShops = merchants.length;
  const activeShops = merchants.filter((m) => m.status === 'Active').length;
  const pendingVerification = merchants.filter((m) => !m.kycVerified).length;
  const suspendedShops = merchants.filter((m) => m.status === 'Suspended').length;

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Merchant Directory</h1>
            <p className="text-[13px] text-ink-base dark:text-gray-400">Manage all registered shops, view their health metrics, and execute administrative actions.</p>
          </div>
          <button className={`bg-brand-600 text-white px-4 py-2 rounded-sm text-[12px] font-medium shadow-sm hover:bg-brand-700 transition-colors ${styles.btnPress} flex items-center shrink-0 cursor-pointer`}>
            <i className="ph ph-export mr-1.5"></i> Export CSV
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {/* KPI 1 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Total Shops</span>
              <i className="ph-fill ph-storefront text-brand-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : totalShops}
              </span>
              <span className="text-[11px] text-green-600 dark:text-green-500 font-medium mt-1">+12 this month</span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Active Shops</span>
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : activeShops}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Currently online & selling</span>
            </div>
          </div>

          {/* KPI 3 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Pending Verification</span>
              <i className="ph-fill ph-identification-card text-amber-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : pendingVerification}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Awaiting KYC review</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest text-red-600 dark:text-red-400">Suspended</span>
              <i className="ph-fill ph-warning-circle text-red-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : suspendedShops}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Accounts locked</span>
            </div>
          </div>
        </div>

        {/* Table Registry */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense flex flex-col mt-8">
          
          {/* Controls Bar */}
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className={`flex items-center space-x-3 w-full md:w-auto overflow-x-auto ${styles.hideScrollbar}`}>
              
              {/* Status Segmented Control */}
              <div className="flex p-0.5 bg-gray-150 dark:bg-[#0B0F19] rounded-sm border border-gray-200 dark:border-dark-border gap-0.5 shrink-0 shadow-inner">
                {([
                  { key: 'All Statuses', label: 'All Shops', count: totalShops, activeColor: 'text-brand-600 dark:text-brand-400', badgeColor: 'bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-400' },
                  { key: 'Active', label: 'Active', count: activeShops, activeColor: 'text-emerald-600 dark:text-emerald-400', badgeColor: 'bg-emerald-100 text-emerald-808 dark:bg-emerald-500/10 dark:text-emerald-400' },
                  { key: 'Offline', label: 'Offline', count: merchants.filter((m) => m.status === 'Offline').length, activeColor: 'text-amber-600 dark:text-amber-400', badgeColor: 'bg-amber-100 text-amber-808 dark:bg-amber-500/10 dark:text-amber-400' },
                  { key: 'Suspended', label: 'Suspended', count: suspendedShops, activeColor: 'text-rose-600 dark:text-rose-400', badgeColor: 'bg-rose-100 text-rose-808 dark:bg-rose-500/10 dark:text-rose-400' }
                ] as const).map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`flex items-center space-x-1.5 px-3 py-1 text-[11px] font-bold rounded-xs transition-all duration-200 cursor-pointer ${
                        isActive
                          ? `bg-white dark:bg-[#1E293B] ${tab.activeColor} shadow-md`
                          : 'text-ink-muted dark:text-gray-450 hover:text-ink-dark dark:hover:text-gray-100 hover:bg-white/50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {!isLoading && (
                        <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-full font-semibold ${tab.badgeColor}`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Verification Selector */}
              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                className="px-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 cursor-pointer shadow-sm shrink-0"
              >
                <option value="Verification: Any">Verification: Any</option>
                <option value="Verified">Verified</option>
                <option value="Unverified">Unverified</option>
              </select>

            </div>
            
            <div className="flex items-center w-full md:w-auto shrink-0">
              <div className="relative w-full md:w-64">
                <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
                <input
                  type="text"
                  placeholder="Search by name, ID, or owner..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all placeholder:text-ink-muted shadow-sm"
                />
              </div>
            </div>
          </div>
          
          {/* Ledger Table */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="border-b border-gray-200 dark:border-dark-border bg-white dark:bg-[#131C2A]">
                <tr>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">Store Identity</th>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">Status</th>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">GMV (30d)</th>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">Products</th>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">Rating</th>
                  <th className="py-3 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold">Joined</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1C2738]">
                {isLoading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xs bg-gray-200 dark:bg-dark-border"></div>
                          <div>
                            <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-32 mb-1"></div>
                            <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-20"></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-16"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-20"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-10"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-12"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-24"></div></td>
                      <td className="py-4 px-4"></td>
                    </tr>
                  ))
                ) : filteredMerchants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-muted dark:text-gray-500">
                      No merchant stores found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredMerchants.map((item) => {
                    const isActive = item.status === 'Active';
                    const isSuspended = item.status === 'Suspended';

                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleRowClick(item.id)}
                        className={`${styles.rowHover} cursor-pointer transition-colors group`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-3">
                            <div className={`w-8 h-8 rounded-xs flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSuspended
                                ? 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400'
                                : 'bg-[#1A1D1B] text-white'
                            }`}>
                              {item.ownerInitials}
                            </div>
                            <div className="flex flex-col">
                              <div className="flex items-center space-x-1.5">
                                <span className={`font-bold text-[13px] ${isSuspended ? 'text-red-700 dark:text-red-400' : 'text-ink-dark dark:text-gray-100'}`}>
                                  {item.name}
                                </span>
                                {item.kycVerified && (
                                  <i className="ph-fill ph-seal-check text-brand-500 text-[11px]" title="Verified KYC"></i>
                                )}
                              </div>
                              <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">
                                ID: {item.id}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-widest border ${
                            isActive
                              ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20'
                              : isSuspended
                              ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
                              : 'bg-gray-100 dark:bg-gray-800 text-ink-muted dark:text-gray-400 border-gray-250 dark:border-gray-700'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] font-medium text-ink-dark dark:text-gray-200">
                          {item.gmv}
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-ink-dark dark:text-gray-300">
                          {item.productsCount}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center text-[12px] font-medium text-ink-dark dark:text-gray-200">
                            {item.rating > 0 ? (
                              <>
                                {item.rating} <i className="ph-fill ph-star text-amber-500 ml-1 text-[10px]"></i>
                              </>
                            ) : (
                              <span className="text-[11px] text-ink-muted">N/A</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[11px] text-ink-muted dark:text-gray-500">
                          {item.joined}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <i className="ph ph-caret-right text-ink-muted group-hover:translate-x-0.5 transition-transform"></i>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
