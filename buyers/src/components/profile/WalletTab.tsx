'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

interface Transaction {
  id: string;
  walletId: string;
  type: string; // DEPOSIT, WITHDRAWAL, REFUND, PURCHASE, COMMISSION, CLAWBACK
  amount: string;
  referenceId: string | null;
  description: string;
  status: string; // PENDING, COMPLETED, FAILED
  createdAt: string;
}

interface WalletData {
  id: string;
  userId: string;
  balance: string;
  currency: string;
  transactions: Transaction[];
}

export default function WalletTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch API Base URL
  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };

  const fetchWallet = async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const res = await fetch(`${getApiUrl()}/wallet?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setWallet(data);
      } else {
        throw new Error('Failed to retrieve wallet account data.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'An error occurred loading your wallet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, [userId]);



  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
        <i className="ph ph-lock text-4xl text-ink-muted"></i>
        <h3 className="text-[15px] font-bold text-ink-dark dark:text-gray-200">Log in to view wallet</h3>
        <p className="text-[12px] text-ink-muted max-w-xs leading-relaxed">
          Please log in to your account to check your available balances and manage transaction ledger details.
        </p>
      </div>
    );
  }

  if (loading && !wallet) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Banner Skeleton */}
        <div className="h-16 bg-gray-200 dark:bg-[#1C201E] rounded-sm w-full"></div>

        {/* Top Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Wallet Balance Card Skeleton */}
          <div className="md:col-span-5 h-[180px] bg-gray-200 dark:bg-[#1C201E] rounded-sm flex flex-col justify-between p-6">
            <div className="space-y-2">
              <div className="h-3 bg-gray-300 dark:bg-[#2A2E2C] rounded w-24"></div>
              <div className="h-8 bg-gray-300 dark:bg-[#2A2E2C] rounded w-48"></div>
            </div>
            <div className="h-3 bg-gray-300 dark:bg-[#2A2E2C] rounded w-32"></div>
          </div>

          {/* Sandbox Controls Skeleton */}
          <div className="md:col-span-7 h-[180px] bg-gray-200 dark:bg-[#1C201E] rounded-sm p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-4 bg-gray-300 dark:bg-[#2A2E2C] rounded w-40"></div>
              <div className="flex gap-2">
                <div className="h-9 bg-gray-300 dark:bg-[#2A2E2C] rounded flex-1"></div>
                <div className="h-9 bg-gray-300 dark:bg-[#2A2E2C] rounded w-36"></div>
              </div>
            </div>
            <div className="flex justify-between items-center pt-2">
              <div className="h-3 bg-gray-300 dark:bg-[#2A2E2C] rounded w-2/3"></div>
              <div className="h-8 bg-gray-300 dark:bg-[#2A2E2C] rounded w-28"></div>
            </div>
          </div>
        </div>

        {/* Transaction History Ledger Skeleton */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden shadow-dense dark:shadow-dense-dark">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between">
            <div className="h-4 bg-gray-200 dark:bg-[#1C201E] rounded w-48"></div>
            <div className="h-3 bg-gray-200 dark:bg-[#1C201E] rounded w-16"></div>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-5 gap-4 border-b border-gray-100 dark:border-dark-border/40 pb-3">
              <div className="h-3 bg-gray-200 dark:bg-[#1C201E] rounded"></div>
              <div className="h-3 bg-gray-200 dark:bg-[#1C201E] rounded"></div>
              <div className="h-3 bg-gray-200 dark:bg-[#1C201E] rounded col-span-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-[#1C201E] rounded"></div>
            </div>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="grid grid-cols-5 gap-4 py-1">
                <div className="h-3 bg-gray-100 dark:bg-[#151716] rounded w-20"></div>
                <div className="h-3 bg-gray-100 dark:bg-[#151716] rounded w-16"></div>
                <div className="h-3 bg-gray-100 dark:bg-[#151716] rounded col-span-2"></div>
                <div className="h-3 bg-gray-100 dark:bg-[#151716] rounded w-12 justify-self-end"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const balance = Number(wallet?.balance || 0);
  const transactions = wallet?.transactions || [];

  // Pagination calculations
  const itemsPerPage = 5;
  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, transactions.length);
  const paginatedTransactions = transactions.slice(startIndex, endIndex);

  return (
    <div className="space-y-8">
      {/* Notifications */}
      {errorMsg && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400 p-4 rounded-sm text-[12px] flex items-start space-x-2">
          <i className="ph-fill ph-warning-circle text-lg shrink-0 mt-0.5"></i>
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 text-green-700 dark:text-green-400 p-4 rounded-sm text-[12px] flex items-start space-x-2">
          <i className="ph-fill ph-check-circle text-lg shrink-0 mt-0.5"></i>
          <span>{successMsg}</span>
        </div>
      )}

      {/* Info Limit Banner */}
      <div className="bg-brand-50/30 dark:bg-brand-950/10 border border-brand-200/50 dark:border-brand-900/20 p-4 rounded-sm text-[12px] text-brand-900 dark:text-brand-400 leading-relaxed flex items-start space-x-3">
        <i className="ph-bold ph-info text-lg shrink-0 mt-0.5"></i>
        <div>
          <span className="font-semibold block mb-0.5">Temporary Transaction Limits Active</span>
          Wallet purchases are temporarily capped at a maximum of **Kes 750.00** per purchase during this rollout phase. This limit is temporary and will be adjusted shortly to allow unrestricted balance spending.
        </div>
      </div>

      {/* Main Balance Card & Simulated Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Wallet Balance Card */}
        <div className="md:col-span-5 bg-gradient-to-br from-brand-600 to-brand-800 text-white p-6 rounded-sm shadow-dense flex flex-col justify-between relative overflow-hidden h-[180px]">
          {/* Decorative SVG shapes */}
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-6 translate-x-6">
            <i className="ph ph-wallet text-[140px]"></i>
          </div>
          
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider font-semibold opacity-80">Centralized Balance</span>
              <span className="text-3xl font-bold tracking-tight mt-1 font-mono">
                Kes {balance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[9px] bg-white/20 px-2 py-0.5 rounded-sm font-mono tracking-widest uppercase">MySeller Wallet</span>
          </div>

          <div className="text-[11px] opacity-75 flex justify-between font-mono mt-auto">
            <span>Verified Account Holder</span>
            <span>KES // KSH</span>
          </div>
        </div>

        {/* Account Status & Security Card */}
        <div className="md:col-span-7 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm p-5 shadow-dense dark:shadow-dense-dark flex flex-col justify-between h-[180px]">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-[12px] font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wider">Account Security</h4>
              <span className="flex items-center text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-sm border border-emerald-100 dark:border-emerald-900/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                Ledger Audited
              </span>
            </div>
            <p className="text-[11px] text-ink-muted dark:text-gray-400 leading-relaxed">
              Every deposit, merchant sale, and creator commission is monitored and secured under cryptographic ledgers. Anti-fraud thresholds are continuously updated to secure your wallet balance.
            </p>
          </div>
          <div className="pt-2 border-t border-gray-100 dark:border-dark-border/40 flex items-center justify-between text-[11px]">
            <span className="text-ink-muted dark:text-gray-500 font-medium">Automatic Settlement:</span>
            <span className="font-mono text-ink-dark dark:text-gray-300 font-semibold bg-gray-50 dark:bg-[#131514] px-2 py-1 border border-gray-100 dark:border-dark-border rounded-sm">
              Mondays at 08:00 EAT
            </span>
          </div>
        </div>
      </div>

      {/* Transaction History Ledger */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between">
          <h3 className="text-[13px] font-bold text-ink-dark dark:text-gray-100 flex items-center">
            <i className="ph ph-receipt text-brand-500 text-lg mr-2"></i>
            Transaction Ledger History
          </h3>
          <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">{transactions.length} entries</span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-12 text-center text-ink-muted dark:text-gray-500">
            <i className="ph ph-scroll text-3xl mb-2 opacity-50 block"></i>
            <span className="text-[12px]">No transactions recorded yet in this wallet ledger.</span>
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-[#1A1D1B] text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-wider font-mono border-b border-gray-100 dark:border-dark-border">
                    <th className="py-3 px-5 font-semibold">Date</th>
                    <th className="py-3 px-5 font-semibold">Type</th>
                    <th className="py-3 px-5 font-semibold">Description</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-dark-border/40 text-[12px] text-ink-dark dark:text-gray-300">
                  {paginatedTransactions.map((tx) => {
                    const amt = Number(tx.amount);
                    const isPositive = amt > 0;
                    
                    // Status Styles
                    let statusBadge = '';
                    if (tx.status === 'PENDING') {
                      statusBadge = 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30';
                    } else if (tx.status === 'COMPLETED') {
                      statusBadge = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border border-green-200 dark:border-green-900/30';
                    } else {
                      statusBadge = 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border border-rose-200 dark:border-rose-900/30';
                    }

                    // Type Display Labels
                    const typeLabels: Record<string, string> = {
                      DEPOSIT: 'Deposit',
                      WITHDRAWAL: 'Withdrawal',
                      REFUND: 'Refund Credit',
                      PURCHASE: 'Store Purchase',
                      COMMISSION: 'Creator Commission',
                      CLAWBACK: 'Sales Clawback',
                      MERCHANT_SALE: 'Merchant Sale'
                    };

                    return (
                      <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-[#151716] transition-colors">
                        <td className="py-3.5 px-5 font-mono text-[11px] whitespace-nowrap text-ink-muted dark:text-gray-500">
                          {new Date(tx.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="py-3.5 px-5 font-semibold">
                          <span className="inline-block px-1.5 py-0.5 bg-gray-100 dark:bg-[#1D201E] text-ink-dark dark:text-gray-200 rounded-sm text-[10px] tracking-wide uppercase">
                            {typeLabels[tx.type] || tx.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-medium leading-normal max-w-xs truncate" title={tx.description}>
                          {tx.description}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span className={`inline-block px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider ${statusBadge}`}>
                            {tx.status}
                          </span>
                        </td>
                        <td className={`py-3.5 px-5 text-right font-bold font-mono whitespace-nowrap ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {isPositive ? '+' : ''}Kes {amt.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-5 py-3.5 bg-gray-50 dark:bg-[#1A1D1B] border-t border-gray-100 dark:border-dark-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-ink-muted dark:text-gray-400">
                <span className="font-mono">
                  Showing {startIndex + 1} to {endIndex} of {transactions.length} entries
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1 px-2 border border-gray-200 dark:border-dark-border rounded-sm hover:bg-white dark:hover:bg-[#151716] disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer font-medium transition-colors"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    const isActive = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-6 h-6 flex items-center justify-center border rounded-sm font-mono transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-brand-500 border-brand-500 text-white font-bold'
                            : 'border-gray-200 dark:border-dark-border hover:bg-white dark:hover:bg-[#151716] dark:text-gray-200'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1 px-2 border border-gray-200 dark:border-dark-border rounded-sm hover:bg-white dark:hover:bg-[#151716] disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer font-medium transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
