'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  // Submenu toggle states
  const [isModOpen, setIsModOpen] = useState(true);
  const [isFinanceOpen, setIsFinanceOpen] = useState(false);
  const [isMarketingOpen, setIsMarketingOpen] = useState(false);

  // Live reports and KYC counts
  const [pendingReportsCount, setPendingReportsCount] = useState<number>(3);
  const [pendingKycCount, setPendingKycCount] = useState<number>(2);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const resRep = await fetch('http://localhost:3001/api/moderator/reports');
        if (resRep.ok) {
          const data = await resRep.json();
          const pending = data.filter((r: any) => r.status === 'pending').length;
          setPendingReportsCount(pending);
        }
      } catch (err) {
        console.error('Failed to load reports count in sidebar:', err);
      }

      try {
        const resKyc = await fetch('http://localhost:3001/api/moderator/kyc');
        if (resKyc.ok) {
          const data = await resKyc.json();
          const pending = data.filter((k: any) => k.status === 'pending').length;
          setPendingKycCount(pending);
        }
      } catch (err) {
        console.error('Failed to load KYC count in sidebar:', err);
      }
    };

    fetchCounts();

    // Register event listeners to trigger count updates from actions on page
    window.addEventListener('refresh-reports-count', fetchCounts);
    return () => {
      window.removeEventListener('refresh-reports-count', fetchCounts);
    };
  }, [pathname]);

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.reload();
  };

  return (
    <aside className="w-56 bg-white dark:bg-dark-card border-r border-gray-200 dark:border-dark-border flex flex-col shrink-0 transition-colors duration-300 z-20 overflow-y-auto h-screen justify-between font-sans text-[13px]">
      <div>
        {/* Logo */}
        <div className="h-14 flex items-center px-4 shrink-0 transition-colors duration-300 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
          <div className="flex items-center space-x-2 font-bold text-[15px] tracking-tight">
            <div className="w-6 h-6 bg-brand-900 dark:bg-gray-100 rounded-sm flex items-center justify-center text-white dark:text-brand-900 shadow-sm">
              <i className="ph-bold ph-shield-check text-sm"></i>
            </div>
            <span className="text-ink-dark dark:text-gray-100 font-mono tracking-tighter">OPS // myseller</span>
          </div>
        </div>

        <div className="flex-1 py-4 px-2 space-y-4">
          {/* Main Console section */}
          <div>
            <div className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mb-1.5">Console</div>
            <Link
              href="/"
              className={`flex items-center px-2 py-1.5 rounded-sm transition-colors group ${
                pathname === '/'
                  ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold'
                  : 'text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover dark:hover:text-gray-200'
              }`}
            >
              <i className="ph ph-activity text-lg mr-2 text-ink-muted dark:text-gray-500"></i> Overview
            </Link>
            <Link
              href="/shops"
              className={`flex items-center px-2 py-1.5 rounded-sm transition-colors group ${
                pathname === '/shops'
                  ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold'
                  : 'text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover dark:hover:text-gray-200'
              }`}
            >
              <i className="ph ph-storefront text-lg mr-2 text-ink-muted dark:text-gray-500"></i> Merchants
            </Link>
            <Link
              href="/users"
              className={`flex items-center px-2 py-1.5 rounded-sm transition-colors group ${
                pathname === '/users'
                  ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold'
                  : 'text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover dark:hover:text-gray-200'
              }`}
            >
              <i className="ph ph-users-three text-lg mr-2 text-ink-muted dark:text-gray-500"></i> User Directory
            </Link>
            <Link
              href="/tickets"
              className={`flex items-center px-2 py-1.5 rounded-sm transition-colors group ${
                pathname === '/tickets'
                  ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold'
                  : 'text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover dark:hover:text-gray-200'
              }`}
            >
              <i className="ph ph-ticket text-lg mr-2 text-ink-muted dark:text-gray-500"></i> Support Inbox
            </Link>
          </div>

          {/* Moderation Section */}
          <div>
            <div className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mb-1.5">Moderation</div>
            <button
              onClick={() => setIsModOpen(!isModOpen)}
              className="w-full flex items-center justify-between px-2 py-1.5 text-ink-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors group font-medium cursor-pointer"
            >
              <div className="flex items-center">
                <i className="ph-fill ph-shield-warning text-lg mr-2 text-brand-600 dark:text-brand-400"></i> Trust & Safety
              </div>
              <i className={`ph ph-caret-down text-xs text-ink-muted transition-transform duration-200 ${isModOpen ? 'rotate-180' : ''}`}></i>
            </button>
            
            {isModOpen && (
              <div className="pl-6 flex flex-col space-y-0.5 mt-1 border-l border-gray-200 dark:border-dark-border ml-4">
                <Link
                  href="/reports"
                  className={`px-2 py-1.5 rounded-sm transition-colors flex items-center font-medium ${
                    pathname === '/reports'
                      ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold border-l-2 border-brand-500'
                      : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200'
                  }`}
                >
                  Reports Queue
                  {pendingReportsCount > 0 && (
                    <span className="ml-auto bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 text-[9px] px-1.5 py-0.5 rounded-xs font-mono font-bold">
                      {pendingReportsCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/kyc"
                  className={`px-2 py-1.5 rounded-sm transition-colors flex items-center font-medium ${
                    pathname === '/kyc'
                      ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-semibold border-l-2 border-brand-500'
                      : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200'
                  }`}
                >
                  KYC Verification
                  {pendingKycCount > 0 && (
                    <span className="ml-auto bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-[9px] px-1.5 py-0.5 rounded-xs font-mono font-bold">
                      {pendingKycCount}
                    </span>
                  )}
                </Link>
                <div className="px-2 py-1.5 text-ink-muted/50 dark:text-gray-600 cursor-not-allowed select-none text-[11px]">
                  Dispute Mediation
                </div>
              </div>
            )}
          </div>

          {/* Treasury & Finance Section */}
          <div>
            <div className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mb-1.5">Treasury Operations</div>
            <button
              onClick={() => setIsFinanceOpen(!isFinanceOpen)}
              className="w-full flex items-center justify-between px-2 py-1.5 text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors group cursor-pointer"
            >
              <div className="flex items-center">
                <i className="ph ph-bank text-lg mr-2 text-ink-muted dark:text-gray-500"></i> Finance
              </div>
              <i className={`ph ph-caret-down text-xs text-ink-muted transition-transform duration-200 ${isFinanceOpen ? 'rotate-180' : ''}`}></i>
            </button>
            {isFinanceOpen && (
              <div className="pl-6 flex flex-col space-y-0.5 mt-1 border-l border-gray-200 dark:border-dark-border ml-4">
                <a
                  href="http://localhost:3003/finance"
                  className="px-2 py-1.5 text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 rounded-sm transition-colors flex items-center justify-between"
                >
                  <span>Platform Liquidity</span>
                  <i className="ph ph-arrow-square-out text-[10px] text-ink-muted"></i>
                </a>
                <a
                  href="http://localhost:3003/finance"
                  className="px-2 py-1.5 text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 rounded-sm transition-colors flex items-center justify-between"
                >
                  <span>Payout Approvals</span>
                  <i className="ph ph-arrow-square-out text-[10px] text-ink-muted"></i>
                </a>
              </div>
            )}
          </div>

          {/* Marketing & Growth Section */}
          <div>
            <div className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mb-1.5">Growth & Marketing</div>
            <button
              onClick={() => setIsMarketingOpen(!isMarketingOpen)}
              className="w-full flex items-center justify-between px-2 py-1.5 text-ink-base dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors group cursor-pointer"
            >
              <div className="flex items-center">
                <i className="ph ph-megaphone text-lg mr-2 text-ink-muted dark:text-gray-500"></i> Marketing
              </div>
              <i className={`ph ph-caret-down text-xs text-ink-muted transition-transform duration-200 ${isMarketingOpen ? 'rotate-180' : ''}`}></i>
            </button>
            {isMarketingOpen && (
              <div className="pl-6 flex flex-col space-y-0.5 mt-1 border-l border-gray-200 dark:border-dark-border ml-4">
                <a
                  href="http://localhost:3003/campaigns"
                  className="px-2 py-1.5 text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 rounded-sm transition-colors flex items-center justify-between"
                >
                  <span>Global Campaigns</span>
                  <i className="ph ph-arrow-square-out text-[10px] text-ink-muted"></i>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Admin Profile */}
      <div className="border-t border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10 shrink-0">
        {session ? (
          <div className="p-4 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-700 dark:text-brand-300 font-bold text-[11px] shrink-0 border border-brand-200 dark:border-brand-600">
              {session.user.name?.charAt(0) || 'M'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 truncate leading-none mb-1">
                {session.user.name}
              </span>
              <span className="text-[9px] font-mono font-semibold text-brand-600 dark:text-brand-400 truncate uppercase tracking-widest">
                T&S Moderator
              </span>
            </div>
          </div>
        ) : (
          <div className="p-4 text-center text-ink-muted">Guest Mode</div>
        )}
        <div className="p-2 border-t border-gray-150 dark:border-dark-border/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-1.5 py-1.5 border border-gray-300 dark:border-[#2F3631] hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-500 text-ink-base dark:text-gray-400 text-[11px] font-semibold rounded-xs transition-all cursor-pointer"
          >
            <i className="ph ph-sign-out"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
