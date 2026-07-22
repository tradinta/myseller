'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-dark-card border border-red-200 dark:border-red-900/30 rounded-sm shadow-dense max-w-md w-full text-center">
          <div className="w-12 h-12 bg-red-50 dark:bg-red-500/10 rounded-full flex items-center justify-center mb-4 border border-red-100 dark:border-red-500/20">
            <i className="ph ph-warning-circle text-red-500 text-2xl"></i>
          </div>
          <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Fatal System Error</h2>
          <p className="text-[13px] text-ink-muted dark:text-gray-400 mb-6 leading-relaxed">
            A critical error occurred at the layout level that our standard boundary could not catch.
            {error.message ? <span className="block mt-2 font-mono text-[11px] text-red-500 bg-red-50 dark:bg-red-900/20 p-2 rounded-xs">Error: {error.message}</span> : null}
          </p>
          <button
            onClick={() => reset()}
            className="w-full bg-ink-dark dark:bg-gray-100 text-white dark:text-ink-dark px-4 py-2.5 rounded-sm text-[12px] font-medium hover:bg-brand-500 dark:hover:bg-brand-400 transition-colors shadow-sm flex items-center justify-center"
          >
            <i className="ph ph-arrow-clockwise mr-2"></i> Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
