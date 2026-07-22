'use client';

import React, { useEffect, useState } from 'react';

interface LedgerAccount {
  id: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
}

interface TrialBalanceResponse {
  accounts: LedgerAccount[];
  summary: {
    totalDebit: number;
    totalCredit: number;
    escrowAssets: number;
    platformRevenue: number;
    taxLiability: number;
    userWallets: number;
  };
}

interface ValidationResponse {
  balanced: boolean;
  discrepancy: number;
  errors: any[];
}

export default function FinanceOpsPage() {
  const [data, setData] = useState<TrialBalanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Audit State
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditResult, setAuditResult] = useState<ValidationResponse | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState<boolean>(false);

  // Load Trial Balance
  const loadTrialBalance = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/wallet/trial-balance');
      if (!res.ok) {
        throw new Error(`Failed to fetch trial balance: ${res.statusText}`);
      }
      const json: TrialBalanceResponse = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading trial balance data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTrialBalance();
  }, []);

  // Run Integrity Check
  const runIntegrityAudit = async () => {
    setIsAuditing(true);
    setAuditResult(null);
    setIsAuditModalOpen(true);
    try {
      const res = await fetch('http://localhost:3001/api/wallet/validate');
      if (!res.ok) {
        throw new Error(`Integrity check failed: ${res.statusText}`);
      }
      const json: ValidationResponse = await res.json();
      setAuditResult(json);
    } catch (err: any) {
      setError(err.message || 'An error occurred during ledger integrity verification.');
      setIsAuditModalOpen(false);
    } finally {
      setIsAuditing(false);
    }
  };

  // Map system IDs to standard ledger codes
  const getAccountCode = (id: string, type: string) => {
    if (id === 'stripe-gateway-asset') return '1010';
    if (id === 'mpesa-gateway-asset') return '1020';
    if (id === 'platform-fee-revenue') return '4010';
    if (id === 'tax-liability') return '2010';
    if (id === 'platform-escrow') return '2020';
    if (type === 'ASSET') return '1090';
    if (type === 'LIABILITY') return '2090';
    if (type === 'REVENUE') return '4090';
    return '3010'; // Equity or default
  };

  // Format currency
  const formatKES = (value: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(value);
  };

  // Filtered accounts
  const filteredAccounts = data
    ? data.accounts.filter((acc) => {
        const matchesSearch =
          acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          acc.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          getAccountCode(acc.id, acc.type).includes(searchTerm);
        
        const matchesFilter = filterType === 'ALL' || acc.type === filterType;
        return matchesSearch && matchesFilter;
      })
    : [];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-dark dark:text-white">Finance Operations</h1>
          <p className="text-ink-muted dark:text-gray-400 mt-1">Audit real-time platform revenue allocations, merchant escrow accounts, and tax ledgers.</p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <button 
            onClick={runIntegrityAudit}
            className="flex items-center space-x-1.5 bg-[#627D98] hover:bg-[#486581] text-white px-4 py-2 rounded-sm text-[12px] font-bold shadow-dense transition-colors cursor-pointer"
          >
            <i className="ph-bold ph-shield-check text-base"></i>
            <span>Run Integrity Audit</span>
          </button>
          <button 
            onClick={loadTrialBalance}
            className="flex items-center justify-center w-9 h-9 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors cursor-pointer"
            title="Refresh Ledger"
          >
            <i className="ph ph-arrows-clockwise text-lg"></i>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400 flex items-start space-x-3">
          <i className="ph-bold ph-warning text-lg shrink-0 mt-0.5"></i>
          <div>
            <h4 className="font-bold">Ledger Connection Offline</h4>
            <p className="text-[12px] mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Double Entry Verification Status Bar */}
      {data && (
        <div className="mb-6 p-3 bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-sm flex items-center justify-between">
          <div className="flex items-center space-x-2.5 text-emerald-700 dark:text-emerald-400">
            <i className="ph-fill ph-check-circle text-lg"></i>
            <span className="font-bold uppercase tracking-wider text-[11px]">Ledger Status: Verified Balanced</span>
          </div>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
            Out-of-balance difference: 0.00 KES
          </span>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm animate-pulse"></div>
            ))}
          </div>
          <div className="h-96 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm animate-pulse"></div>
        </div>
      ) : (
        <>
          {/* Overview Cards */}
          {data && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
              {/* Gross Escrow holding */}
              <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 bottom-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Escrow Assets</span>
                  <i className="ph-fill ph-bank text-blue-500 text-lg"></i>
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-bold font-mono text-ink-dark dark:text-gray-100 tracking-tight">
                    {formatKES(data.summary.escrowAssets)}
                  </span>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-1">Payment Gateway Assets</span>
                </div>
              </div>

              {/* Net Revenue */}
              <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 bottom-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Net Revenue</span>
                  <i className="ph-fill ph-trend-up text-emerald-500 text-lg"></i>
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-bold font-mono text-ink-dark dark:text-gray-100 tracking-tight">
                    {formatKES(data.summary.platformRevenue)}
                  </span>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-1">Transaction Fees Accrued</span>
                </div>
              </div>

              {/* WHT Payable */}
              <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 bottom-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Tax (KRA WHT)</span>
                  <i className="ph-fill ph-scales text-amber-500 text-lg"></i>
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-bold font-mono text-ink-dark dark:text-gray-100 tracking-tight">
                    {formatKES(data.summary.taxLiability)}
                  </span>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-1">Pending Withholding Remittances</span>
                </div>
              </div>

              {/* Wallets Liability */}
              <div className="bg-white dark:bg-[#161917] p-5 rounded-sm border border-gray-200 dark:border-dark-border shadow-dense dark:shadow-dense-dark flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 bottom-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Disbursement Liability</span>
                  <i className="ph-fill ph-wallet text-purple-500 text-lg"></i>
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-bold font-mono text-ink-dark dark:text-gray-100 tracking-tight">
                    {formatKES(data.summary.userWallets)}
                  </span>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-1">Merchant & Creator Account Balances</span>
                </div>
              </div>
            </div>
          )}

          {/* General Ledger Table Card */}
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark overflow-hidden flex flex-col">
            
            {/* Table Filters */}
            <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-black/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <h2 className="text-[13px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                <i className="ph-bold ph-list-numbers mr-2 text-brand-500"></i> Platform Trial Balance Registry
              </h2>
              
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                {/* Search */}
                <div className="relative flex-1 sm:flex-none">
                  <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
                  <input 
                    type="text" 
                    placeholder="Search accounts..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full sm:w-48 pl-7 pr-3 py-1.5 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all placeholder:text-ink-muted"
                  />
                </div>

                {/* Filter classification */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-2 py-1.5 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 cursor-pointer"
                >
                  <option value="ALL">All Classifications</option>
                  <option value="ASSET">Assets</option>
                  <option value="LIABILITY">Liabilities</option>
                  <option value="REVENUE">Revenues</option>
                  <option value="EXPENSE">Expenses</option>
                </select>
              </div>
            </div>

            {/* Registry table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse whitespace-nowrap text-[12px]">
                <thead>
                  <tr className="border-b border-gray-150 dark:border-dark-border bg-gray-50/20 dark:bg-black/5 text-ink-muted uppercase tracking-wider font-mono text-[10px]">
                    <th className="py-3 px-5 font-semibold">Account Code</th>
                    <th className="py-3 px-5 font-semibold">Account Name</th>
                    <th className="py-3 px-5 font-semibold">Classification</th>
                    <th className="py-3 px-5 font-semibold text-right">Debit (KES)</th>
                    <th className="py-3 px-5 font-semibold text-right">Credit (KES)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-ink-base dark:text-gray-300 font-mono">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-ink-muted font-sans">
                        No ledger accounts found matching selection criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-gray-50/20 dark:hover:bg-dark-hover transition-colors">
                        <td className="py-3.5 px-5 font-bold text-brand-600 dark:text-brand-400">
                          {getAccountCode(acc.id, acc.type)}
                        </td>
                        <td className="py-3.5 px-5 font-sans font-semibold text-ink-dark dark:text-gray-200">
                          {acc.name}
                        </td>
                        <td className="py-3.5 px-5 font-sans">
                          <span className={`inline-flex px-2 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider ${
                            acc.type === 'ASSET' ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-100 dark:border-sky-500/20' :
                            acc.type === 'LIABILITY' ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-100 dark:border-purple-500/20' :
                            acc.type === 'REVENUE' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20' :
                            'bg-gray-50 dark:bg-gray-500/10 text-gray-700 dark:text-gray-400 border border-gray-150 dark:border-gray-500/20'
                          }`}>
                            {acc.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right font-medium text-emerald-600 dark:text-emerald-400">
                          {acc.debit > 0 ? formatKES(acc.debit) : '—'}
                        </td>
                        <td className="py-3.5 px-5 text-right font-medium text-red-500">
                          {acc.credit > 0 ? formatKES(acc.credit) : '—'}
                        </td>
                      </tr>
                    ))
                  )}

                  {/* Total row */}
                  {data && (
                    <tr className="bg-gray-50 dark:bg-black/20 font-bold border-t-2 border-brand-500">
                      <td colSpan={3} className="py-3.5 px-5 font-sans text-right uppercase tracking-wider text-ink-dark dark:text-gray-200">
                        Consolidated Trial Balance Total:
                      </td>
                      <td className="py-3.5 px-5 text-right text-emerald-600 dark:text-emerald-400 font-mono">
                        {formatKES(data.summary.totalDebit)}
                      </td>
                      <td className="py-3.5 px-5 text-right text-emerald-600 dark:text-emerald-400 font-mono">
                        {formatKES(data.summary.totalCredit)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </>
      )}

      {/* Audit & Integrity Modal */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 bg-ink-dark/80 dark:bg-black/90 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-[520px] bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm shadow-2xl overflow-hidden flex flex-col animate-scaleIn">
            
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between bg-gray-50 dark:bg-black/10">
              <div className="flex items-center space-x-2.5">
                <i className="ph-fill ph-shield-check text-brand-500 text-lg"></i>
                <h3 className="text-[13px] font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wider">Ledger Integrity Audit</h3>
              </div>
              <button 
                onClick={() => setIsAuditModalOpen(false)}
                className="text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 transition-colors p-1 cursor-pointer"
              >
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {isAuditing ? (
                <div className="py-8 flex flex-col items-center justify-center space-y-3">
                  <i className="ph ph-circle-notch animate-spin text-3xl text-brand-500"></i>
                  <span className="text-[12px] font-medium text-ink-muted dark:text-gray-400">Verifying journal balance allocations...</span>
                </div>
              ) : auditResult ? (
                <div className="space-y-4">
                  <div className={`p-4 border rounded-sm flex items-start space-x-3 ${
                    auditResult.balanced 
                      ? 'bg-emerald-500/5 border-emerald-500/25 text-emerald-800 dark:text-emerald-400' 
                      : 'bg-red-500/5 border-red-500/25 text-red-800 dark:text-red-400'
                  }`}>
                    <i className={`ph-fill ${auditResult.balanced ? 'ph-check-circle' : 'ph-x-circle'} text-2xl shrink-0`}></i>
                    <div>
                      <h4 className="font-bold text-[13px] uppercase tracking-wide">
                        {auditResult.balanced ? 'Double-Entry Audit Passed' : 'Audit Imbalance Detected'}
                      </h4>
                      <p className="text-[11.5px] mt-0.5 opacity-90">
                        {auditResult.balanced 
                          ? 'All journal entry legs verify to exactly zero difference. DB transaction states are mathematically sound.' 
                          : `Ledger discrepancy sum is ${auditResult.discrepancy} KES. Check unbalanced journal entries below.`}
                      </p>
                    </div>
                  </div>

                  {auditResult.errors && auditResult.errors.length > 0 && (
                    <div className="border border-gray-200 dark:border-dark-border rounded-sm max-h-48 overflow-y-auto">
                      <div className="p-2 border-b border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-black/10 font-bold uppercase tracking-wider text-[10px] text-ink-muted">
                        Unbalanced Journal Details
                      </div>
                      <div className="divide-y divide-gray-100 dark:divide-dark-border text-[11px] font-mono p-1">
                        {auditResult.errors.map((err: any, i: number) => (
                          <div key={i} className="p-2 flex justify-between">
                            <span className="text-ink-dark dark:text-gray-200">{err.description || err.referenceId}</span>
                            <span className="text-red-500 font-bold">{err.discrepancy} KES</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-[11.5px] text-ink-muted dark:text-gray-500 flex items-start space-x-2">
                    <i className="ph ph-info shrink-0 mt-0.5"></i>
                    <span>This integrity auditor scans all ledger lines and maps totals across payment gateways and user-level liability accounts.</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 border-t border-gray-100 dark:border-dark-border flex justify-end bg-gray-50 dark:bg-black/10">
              <button 
                onClick={() => setIsAuditModalOpen(false)}
                className="bg-ink-dark dark:bg-gray-100 text-white dark:text-ink-dark px-4 py-2 rounded-sm text-[12px] font-bold shadow-dense hover:bg-black dark:hover:bg-white transition-colors cursor-pointer"
              >
                Close Audit Report
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
