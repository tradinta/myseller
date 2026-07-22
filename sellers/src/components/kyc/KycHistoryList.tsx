import React from 'react';

interface HistoryItem {
  id: string;
  status: 'pending' | 'verified' | 'rejected';
  entityType: 'individual' | 'company';
  submittedAt: string;
  resolvedAt?: string | null;
  rejectReason?: string | null;
  rejectNotes?: string | null;
}

interface KycHistoryListProps {
  history: HistoryItem[];
}

export default function KycHistoryList({ history }: KycHistoryListProps) {
  return (
    <div className="mt-8 border-t border-gray-200 dark:border-gray-800 pt-6 animate-[fadeIn_0.3s_ease-out]">
      <h3 className="text-xs font-bold text-ink-muted dark:text-gray-400 uppercase tracking-widest mb-4">Application History</h3>
      <div className="space-y-3">
        {history.map((item) => {
          const isPending = item.status === 'pending';
          const isVerified = item.status === 'verified';
          const isRejected = item.status === 'rejected';
          return (
            <div key={item.id} className="bg-white dark:bg-[#121513] border border-gray-200 dark:border-gray-800 p-4 rounded-sm flex items-center justify-between shadow-xs">
              <div className="flex flex-col space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 capitalize">
                    {item.entityType} Application
                  </span>
                  <span className={`px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase border ${
                    isPending
                      ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20'
                      : isVerified
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                      : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
                  }`}>
                    {item.status}
                  </span>
                </div>
                <span className="text-[10px] text-ink-muted dark:text-gray-500">
                  Submitted: {new Date(item.submittedAt).toLocaleString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
                  })}
                </span>
                {isRejected && item.rejectNotes && (
                  <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 max-w-md">
                    <strong>Reason ({item.rejectReason}):</strong> {item.rejectNotes}
                  </p>
                )}
              </div>
              {isPending && (
                <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center space-x-1">
                  <i className="ph ph-hourglass animate-spin"></i>
                  <span>Awaiting Officer Review</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
