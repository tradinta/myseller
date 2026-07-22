import React, { useState } from 'react';

interface Invite {
  id: string;
  organization: {
    name: string;
    logo?: string;
  };
  codeName: string;
  discountType: string;
  discountValue: string;
  payoutType: string;
  payoutValue: string;
  scope: string;
  createdAt: string;
}

interface InvitesSubtabProps {
  invites: Invite[];
  isLoading: boolean;
  onAccept: (id: string, codeName: string) => void;
  onDecline: (id: string) => void;
  formatDate: (date: string) => string;
}

export default function InvitesSubtab({
  invites,
  isLoading,
  onAccept,
  onDecline,
  formatDate,
}: InvitesSubtabProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  if (isLoading) {
    return <div className="text-center py-10 text-ink-muted dark:text-gray-500">Loading invites...</div>;
  }

  if (invites.length === 0) {
    return (
      <div className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-8 text-center rounded-sm text-ink-muted">
        <i className="ph ph-tray text-3xl mb-2 text-ink-muted/60 block"></i>
        No active brand invites at the moment.
      </div>
    );
  }

  const totalItems = invites.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  // Guard current page range
  const activePage = Math.min(currentPage, totalPages);

  const paginatedInvites = invites.slice(
    (activePage - 1) * itemsPerPage,
    activePage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {paginatedInvites.map(invite => (
          <div 
            key={invite.id}
            className="border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card p-5 rounded-sm flex flex-col justify-between hover:border-brand-300 dark:hover:border-brand-500/30 transition-colors shadow-sm"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-surface-bg dark:bg-dark-bg border border-gray-200 dark:border-dark-border flex items-center justify-center overflow-hidden shrink-0">
                  {invite.organization.logo ? (
                    <img src={invite.organization.logo} alt={invite.organization.name} className="w-full h-full object-cover" />
                  ) : (
                    <i className="ph ph-storefront text-brand-500"></i>
                  )}
                </div>
                <div>
                  <div className="font-semibold text-ink-dark dark:text-gray-200">{invite.organization.name}</div>
                  <div className="text-[10px] text-ink-muted dark:text-gray-500">{formatDate(invite.createdAt)}</div>
                </div>
              </div>

              <div className="space-y-2 border-t border-b border-gray-100 dark:border-dark-border/50 py-3 my-3">
                <div className="flex justify-between">
                  <span className="text-ink-muted dark:text-gray-400 text-[12px]">Promo Code:</span>
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">{invite.codeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted dark:text-gray-400 text-[12px]">Customer Discount:</span>
                  <span className="font-semibold text-ink-dark dark:text-gray-200">
                    {invite.discountType === 'PERCENTAGE' ? `${invite.discountValue}% Off` : `Kes ${Number(invite.discountValue).toLocaleString('en-KE')} Off`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted dark:text-gray-400 text-[12px]">Your Reward:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {invite.payoutType === 'PERCENTAGE' ? `${invite.payoutValue}% commission` : `Kes ${Number(invite.payoutValue).toLocaleString('en-KE')} flat per sale`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-2">
              <button
                onClick={() => onAccept(invite.id, invite.codeName)}
                className="flex-1 py-1.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-sm transition-colors cursor-pointer text-center text-[11px] btn-press"
              >
                Accept Offer
              </button>
              <button
                onClick={() => onDecline(invite.id)}
                className="px-3 py-1.5 border border-gray-200 dark:border-dark-border hover:bg-surface-bg dark:hover:bg-dark-hover text-ink-muted dark:text-gray-400 font-bold rounded-sm transition-colors cursor-pointer text-[11px] btn-press"
              >
                Decline
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      {totalItems > 0 && (
        <div className="flex items-center justify-between px-5 py-3.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm select-none shadow-sm">
          <span className="text-[11px] text-ink-muted dark:text-gray-500 font-medium">
            Showing <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{(activePage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{Math.min(activePage * itemsPerPage, totalItems)}</span> of{' '}
            <span className="font-mono font-bold text-ink-dark dark:text-gray-300">{totalItems}</span> invites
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
  );
}
