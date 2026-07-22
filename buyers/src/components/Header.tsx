'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import NotificationCenter from './NotificationCenter';

import Logo from './Logo';

interface HeaderProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
  cartItemCount: number;
  setIsCartOpen: (val: boolean) => void;
}

export default function Header({
  isDarkMode, toggleTheme, cartItemCount, setIsCartOpen
}: HeaderProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const handleAuthClick = () => {
    if (!session) {
      router.push('/login');
    } else {
      router.push('/profile');
    }
  };

  const userInitial = session?.user?.name ? session.user.name.charAt(0).toUpperCase() : '';

  return (
    <header className="h-16 bg-surface-card/90 dark:bg-dark-bg/90 backdrop-blur-md border-b border-gray-200 dark:border-dark-border sticky top-0 z-40 transition-colors duration-300">
      <div className="max-w-[1600px] mx-auto h-full px-6 flex items-center justify-between">
        
        {/* Left: Logo */}
        <div className="flex items-center space-x-8">
          <Logo size="md" />
        </div>


        {/* Right: Search, Theme, Actions */}
        <div className="flex items-center space-x-4">
            {/* Dense Search */}
            <div className="relative hidden lg:block">
                <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-sm"></i>
                <input type="text" placeholder="Search objects..." className="w-56 pl-8 pr-8 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-400 dark:focus:border-brand-500 transition-all placeholder:text-ink-muted dark:placeholder:text-gray-600" />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                     <span className="text-[9px] text-ink-muted dark:text-gray-600 font-mono bg-gray-200 dark:bg-[#282D29] px-1 rounded-xs border border-gray-300 dark:border-transparent cursor-pointer">⌘K</span>
                </div>
            </div>

            {/* Theme Toggle */}
            <button onClick={toggleTheme} className="w-8 h-8 relative flex items-center justify-center border border-gray-200 dark:border-dark-border rounded-sm hover:bg-surface-bg dark:hover:bg-dark-hover text-ink-base dark:text-gray-400 btn-press overflow-hidden shadow-sm bg-white dark:bg-dark-bg" aria-label="Toggle Dark Mode">
                <div className="relative w-full h-full flex items-center justify-center">
                    <i className={`ph-fill ph-sun text-[16px] text-amber-500 absolute transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isDarkMode ? 'scale-0 rotate-90' : 'scale-100 rotate-0'}`}></i>
                    <i className={`ph-fill ph-moon text-[16px] text-brand-100 absolute transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isDarkMode ? 'scale-100 rotate-0' : 'scale-0 -rotate-90'}`}></i>
                    <div className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${isDarkMode ? 'opacity-100' : 'opacity-0'}`}>
                        <svg className="absolute top-1.5 left-1.5 w-1.5 h-1.5 text-yellow-100 animate-twinkle" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
                        <svg className="absolute top-4 right-1 w-1 h-1 text-white animate-twinkle-slow" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
                        <svg className="absolute bottom-1.5 left-3 w-1 h-1 text-brand-100 animate-twinkle-fast" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
                    </div>
                </div>
            </button>

            {/* Notification Bell */}
            <NotificationCenter />

            <div className="h-4 w-px bg-gray-300 dark:bg-dark-border"></div>

            {/* Account / Sign In */}
            <button onClick={handleAuthClick} className="text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-100 transition-colors flex items-center space-x-1.5 btn-press">
                {session ? (
                    <div className="w-7 h-7 rounded-sm bg-brand-500 text-white flex items-center justify-center text-[11px] font-semibold font-sans shadow-sm hover:bg-brand-600 transition-colors">
                        {userInitial}
                    </div>
                ) : (
                    <>
                        <i className="ph ph-user text-lg"></i>
                        <span className="text-[12px] font-medium hidden sm:block">Sign In</span>
                    </>
                )}
            </button>

            <div className="h-4 w-px bg-gray-300 dark:bg-dark-border"></div>

            {/* Cart */}
            <button onClick={() => setIsCartOpen(true)} className="relative text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-100 transition-colors flex items-center btn-press">
                <i className="ph ph-shopping-bag text-lg"></i>
                {cartItemCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 text-white text-[9px] font-bold flex items-center justify-center rounded-sm border border-white dark:border-dark-bg shadow-sm">{cartItemCount}</span>
                )}
            </button>
        </div>
      </div>
    </header>
  );
}
