import React from 'react';

interface OnboardingFlowProps {
  usernameInput: string;
  setUsernameInput: (val: string) => void;
  bioInput: string;
  setBioInput: (val: string) => void;
  usernameAvailable: boolean | null;
  isCheckingUsername: boolean;
  onboardError: string | null;
  isOnboardingSubmit: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function OnboardingFlow({
  usernameInput,
  setUsernameInput,
  bioInput,
  setBioInput,
  usernameAvailable,
  isCheckingUsername,
  onboardError,
  isOnboardingSubmit,
  onSubmit,
}: OnboardingFlowProps) {
  return (
    <div className="max-w-lg mx-auto p-6 md:p-8 border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card rounded-sm font-sans antialiased text-[13px] text-ink-dark dark:text-gray-100 text-left shadow-sm">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/10 flex items-center justify-center mx-auto mb-3">
          <i className="ph ph-sparkle text-xl text-brand-500"></i>
        </div>
        <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight">Become a Brand Partner</h2>
        <p className="text-[12px] text-ink-muted dark:text-gray-400 mt-1">
          Choose a unique creator username to unlock partner codes, access brand invitations, and monitor your referral commissions.
        </p>
      </div>

      {onboardError && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xs text-red-600 dark:text-red-400 text-[12px]">
          {onboardError}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted dark:text-gray-400 mb-1.5">
            Creator Username
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-ink-muted font-medium">@</span>
            <input
              type="text"
              placeholder="username"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              className="w-full bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm pl-8 pr-10 py-2.5 text-[12px] text-ink-dark dark:text-white focus:outline-none focus:border-brand-500 transition-colors"
              required
            />
            <div className="absolute right-3.5 flex items-center">
              {isCheckingUsername && (
                <i className="ph ph-spinner-gap animate-spin text-ink-muted"></i>
              )}
              {!isCheckingUsername && usernameAvailable === true && (
                <i className="ph-fill ph-check-circle text-emerald-500"></i>
              )}
              {!isCheckingUsername && usernameAvailable === false && (
                <i className="ph-fill ph-x-circle text-red-500"></i>
              )}
            </div>
          </div>
          {usernameAvailable === false && (
            <p className="text-red-500 text-[11px] mt-1">This creator username is already claimed.</p>
          )}
          {usernameAvailable === true && (
            <p className="text-emerald-500 text-[11px] mt-1 font-semibold">Handle is available!</p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted dark:text-gray-400 mb-1.5">
            Creator Bio
          </label>
          <textarea
            placeholder="Tell brands about your target audience and content platforms..."
            value={bioInput}
            onChange={(e) => setBioInput(e.target.value)}
            className="w-full h-20 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm px-3.5 py-2.5 text-[12px] text-ink-dark dark:text-white focus:outline-none focus:border-brand-500 transition-colors resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={!usernameAvailable || isOnboardingSubmit}
          className="w-full py-2.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:hover:bg-brand-500 text-white text-[12px] font-bold rounded-sm transition-all uppercase tracking-wider cursor-pointer btn-press"
        >
          {isOnboardingSubmit ? 'Setting up Profile...' : 'Activate Creator Profile'}
        </button>
      </form>
    </div>
  );
}
