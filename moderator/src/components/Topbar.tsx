'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [isDark, setIsDark] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDarkTheme = document.documentElement.classList.contains('dark');
      setIsDark(isDarkTheme);
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
    }
  };

  // Build breadcrumbs dynamically from pathname
  const getBreadcrumbs = () => {
    if (pathname === '/') return ['Dashboard', 'Overview'];
    if (pathname === '/users') return ['Dashboard', 'User Directory'];
    if (pathname === '/shops') return ['Dashboard', 'Merchants'];
    if (pathname === '/tickets') return ['Dashboard', 'Support Inbox'];
    if (pathname === '/reports') return ['Trust & Safety', 'Reports Queue'];
    return ['Dashboard', pathname.replace('/', '')];
  };

  const breadcrumbs = getBreadcrumbs();

  // Dynamic context action buttons
  const renderContextAction = () => {
    if (pathname === '/reports') {
      return (
        <button 
          onClick={() => window.dispatchEvent(new Event('refresh-reports'))}
          className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-3 py-1.5 rounded-sm text-[12px] flex items-center space-x-1 transition-all btn-press shadow-sm"
        >
          <i className="ph ph-arrows-clockwise text-sm"></i>
          <span>Refresh Queue</span>
        </button>
      );
    }
    if (pathname === '/tickets') {
      return (
        <button
          onClick={() => window.dispatchEvent(new Event('refresh-tickets'))}
          className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-3 py-1.5 rounded-sm text-[12px] flex items-center space-x-1 transition-all btn-press shadow-sm"
        >
          <i className="ph ph-envelope text-sm"></i>
          <span>Reload Inbox</span>
        </button>
      );
    }
    return (
      <span className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
        Active Session
      </span>
    );
  };

  return (
    <header className="h-14 bg-white dark:bg-dark-card border-b border-gray-200 dark:border-dark-border flex items-center justify-between px-6 shrink-0 transition-colors duration-300 z-30 font-sans relative">
      {/* Breadcrumbs */}
      <div className="flex items-center space-x-1.5 text-[11px] text-ink-muted dark:text-gray-500 font-medium tracking-wide">
        <span>Admin Workspace</span>
        <span className="text-brand-500/30 font-mono">//</span>
        <span>{breadcrumbs[0]}</span>
        <span className="text-brand-500/30 font-mono">//</span>
        <span className="text-brand-600 dark:text-brand-400 font-semibold">{breadcrumbs[1]}</span>
      </div>

      {/* Global Actions */}
      <div className="flex items-center space-x-4">
        {/* Auto-Mod Status indicator */}
        <div className="hidden md:flex items-center space-x-4 mr-2 border-r border-gray-200 dark:border-dark-border pr-4">
          <div className="flex items-center space-x-1.5" title="Automated filters logic active">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 uppercase tracking-widest">
              Auto-Mod <span className="text-green-600 dark:text-green-500 font-bold">ACTIVE</span>
            </span>
          </div>
        </div>

        {/* Dynamic Context Action */}
        <div className="shrink-0">{renderContextAction()}</div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-8 h-8 rounded-sm border border-gray-200 dark:border-dark-border flex items-center justify-center hover:bg-gray-50 dark:hover:bg-dark-hover text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 transition-colors btn-press cursor-pointer relative"
          >
            <i className="ph ph-bell text-base"></i>
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"></span>
          </button>

          {showNotifications && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowNotifications(false)}
              ></div>
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-xl z-50 p-4 font-sans text-[12px]">
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-150 dark:border-dark-border">
                  <span className="font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wide">System Notifications</span>
                  <span className="text-[10px] text-brand-600 font-bold">2 unread</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start space-x-2.5 p-2 bg-red-500/5 dark:bg-red-500/10 rounded-xs border border-red-200/20">
                    <i className="ph ph-shield-warning text-red-500 text-base shrink-0 mt-0.5"></i>
                    <div>
                      <p className="font-semibold text-ink-dark dark:text-gray-200">Critical IP Violation Flagged</p>
                      <p className="text-[10px] text-ink-muted dark:text-gray-400 mt-0.5">New product "AirPods Pro Max" flagged by Brand Agent.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2.5 p-2 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-xs">
                    <i className="ph ph-storefront text-blue-500 text-base shrink-0 mt-0.5"></i>
                    <div>
                      <p className="font-semibold text-ink-dark dark:text-gray-200">KYC Verification Request</p>
                      <p className="text-[10px] text-ink-muted dark:text-gray-400 mt-0.5">Sneaker Vault KE uploaded business license docs.</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-sm border border-gray-200 dark:border-dark-border flex items-center justify-center hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 btn-press cursor-pointer bg-white dark:bg-dark-card"
          title={isDark ? "Activate light mode" : "Activate dark mode"}
        >
          <i className={`ph ${isDark ? 'ph-sun-dim' : 'ph-moon'} text-base`}></i>
        </button>
      </div>
    </header>
  );
}
