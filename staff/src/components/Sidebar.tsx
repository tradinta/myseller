'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: 'ph-squares-four' },
    { name: 'Special Sales', path: '/campaigns', icon: 'ph-megaphone' },
    { name: 'Carousel Banners', path: '/carousel', icon: 'ph-slideshow' },
    { name: 'Platform Collabs', path: '/collabs', icon: 'ph-handshake' },
    { name: 'Finance Ops', path: '/finance', icon: 'ph-wallet' }
  ];


  const handleLogout = async () => {
    await authClient.signOut();
    window.location.reload();
  };

  return (
    <aside className="w-[240px] bg-white dark:bg-[#161917] border-r border-gray-200 dark:border-dark-border h-screen flex flex-col justify-between shrink-0 font-sans">
      <div>
        {/* Brand Header */}
        <div className="h-[60px] flex items-center px-6 border-b border-gray-200 dark:border-dark-border space-x-3 bg-gray-50/50 dark:bg-black/10">
          <div className="w-7 h-7 bg-brand-500 rounded-sm flex items-center justify-center shadow-sm">
            <i className="ph ph-shield-checkered text-white text-base"></i>
          </div>
          <div>
            <span className="font-bold text-[14px] text-ink-dark dark:text-gray-100 tracking-tight block">myseller staff</span>
            <span className="text-[10px] text-ink-muted dark:text-gray-500 font-mono -mt-1 block">Staff Hub</span>
          </div>
        </div>

        {/* User Badge */}
        {session && (
          <div className="p-4 mx-3 mt-4 rounded-sm bg-brand-50/50 dark:bg-[#1C1F1D] border border-brand-100/30 dark:border-dark-border flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center font-bold">
              {session.user.name?.charAt(0) || 'S'}
            </div>
            <div className="min-w-0">
              <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 truncate block">
                {session.user.name || 'Staff Member'}
              </span>
              <span className="text-[10px] text-brand-600 dark:text-brand-400 font-medium block">
                Internal Ops
              </span>
            </div>
          </div>
        )}

        {/* Navigation Menu */}
        <nav className="p-3 space-y-1">
          {menuItems.map(item => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-sm transition-all text-[13px] font-medium group ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-ink-base dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-hover'
                }`}
              >
                <i className={`ph ${item.icon} text-lg ${isActive ? 'text-white' : 'text-brand-500 group-hover:scale-105 transition-transform'}`}></i>
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Logout footer */}
      <div className="p-4 border-t border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 py-2 px-3 border border-gray-300 dark:border-[#2F3631] hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-500 text-ink-base dark:text-gray-400 text-[12px] font-semibold rounded-sm transition-all duration-200 cursor-pointer"
        >
          <i className="ph ph-sign-out text-base"></i>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
