import React, { useState } from 'react';

interface Transaction {
  id: string;
  orderId: string;
  date: string;
  code: string;
  amount: string;
  earned: number;
}

interface EarningsSubtabProps {
  earningsData: {
    totalEarnings: number;
    pendingBalance: number;
    transactions: Transaction[];
  };
  formatDate: (date: string) => string;
}

export default function EarningsSubtab({
  earningsData,
  formatDate,
}: EarningsSubtabProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const totalItems = earningsData.transactions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  // Guard current page range
  const activePage = Math.min(currentPage, totalPages);

  const paginatedTransactions = earningsData.transactions.slice(
    (activePage - 1) * itemsPerPage,
    activePage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      {/* Earnings stats dashboard */}
      <div className="grid grid-cols-2 gap-4">
        <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-5 rounded-sm shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Gross Earnings</span>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            Kes {earningsData.totalEarnings.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Life-to-date affiliate revenue</div>
        </div>
        <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-5 rounded-sm shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Pending Balance</span>
          <div className="text-2xl font-bold font-mono text-ink-dark dark:text-gray-100 mt-1">
            Kes {earningsData.pendingBalance.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Available for next scheduled payout</div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-ink-dark dark:text-gray-200">Transaction History</h2>
        {totalItems === 0 ? (
          <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-8 text-center rounded-sm text-ink-muted">
            <i className="ph ph-receipt text-3xl mb-2 text-ink-muted/60 block"></i>
            No historical payouts or sales recorded yet.
          </div>
        ) : (
          <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card rounded-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border text-[11px] uppercase tracking-wider text-ink-muted font-bold bg-surface-bg dark:bg-[#121413]/50">
                    <th className="px-5 py-3 text-left">Date</th>
                    <th className="px-5 py-3 text-left">Order ID</th>
                    <th className="px-5 py-3 text-center">Promo Code Used</th>
                    <th className="px-5 py-3 text-right">Sale Amount</th>
                    <th className="px-5 py-3 text-right">Commission</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-gray-100 dark:border-dark-border hover:bg-surface-bg/40 dark:hover:bg-[#121413]/30 transition-colors">
                      <td className="px-5 py-3.5 text-ink-muted dark:text-gray-400">{formatDate(tx.date)}</td>
                      <td className="px-5 py-3.5 font-mono text-ink-dark dark:text-gray-300 text-[12px]">{tx.orderId}</td>
                      <td className="px-5 py-3.5 text-center font-mono font-bold text-brand-600 dark:text-brand-400">{tx.code}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-ink-muted dark:text-gray-400">Kes {Number(tx.amount).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">Kes {tx.earned.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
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
                  <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{totalItems}</span> transactions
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
    </div>
  );
}
