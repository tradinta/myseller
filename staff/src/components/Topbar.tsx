'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

export default function Topbar() {
  const { data: session } = authClient.useSession();
  const [isDark, setIsDark] = useState(false);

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

  return (
    <header className="h-[60px] bg-white dark:bg-[#161917] border-b border-gray-200 dark:border-dark-border px-6 flex items-center justify-between shrink-0 font-sans">
      {/* Page Context */}
      <div className="flex items-center space-x-2">
        <span className="text-[12px] font-mono text-brand-600 dark:text-brand-400 font-bold uppercase tracking-wider bg-brand-50 dark:bg-brand-500/10 px-2 py-0.5 rounded-xs border border-brand-100 dark:border-brand-500/20">
          Staff Console
        </span>
        <span className="text-gray-300 dark:text-[#2F3631]">/</span>
        <span className="text-[12px] text-ink-muted dark:text-gray-400 font-medium">Internal Administration</span>
      </div>

      {/* Global Actions */}
      <div className="flex items-center space-x-4">
        {/* Theme Switcher */}
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-sm border border-gray-200 dark:border-dark-border flex items-center justify-center hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 btn-press cursor-pointer"
          title={isDark ? "Activate light mode" : "Activate dark mode"}
        >
          <i className={`ph ${isDark ? 'ph-sun-dim' : 'ph-moon'} text-base`}></i>
        </button>

        {/* System Status */}
        <div className="flex items-center space-x-2 border-l border-gray-200 dark:border-dark-border pl-4">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[11px] font-mono font-medium text-ink-muted dark:text-gray-400 uppercase tracking-wide">
            HQ Live
          </span>
        </div>
      </div>
    </header>
  );
}
