'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';

export default function NotFound() {
    const [isDarkMode, setIsDarkMode] = useState(false);
    
    useEffect(() => {
        if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
            setIsDarkMode(true);
        }
    }, []);

    const toggleTheme = () => {
        setIsDarkMode(!isDarkMode);
        if (!isDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('color-theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('color-theme', 'light');
        }
    };

    return (
        <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
            <Header 
                isDarkMode={isDarkMode} 
                toggleTheme={toggleTheme} 
                cartItemCount={0} 
                setIsCartOpen={() => {}} 
            />

            <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/10 text-brand-500 dark:text-brand-400 rounded-sm flex items-center justify-center mb-6 shadow-sm">
                    <i className="ph ph-compass text-3xl"></i>
                </div>
                <h1 className="text-6xl md:text-8xl font-bold font-mono tracking-tighter text-ink-dark dark:text-gray-100 mb-4 opacity-20">
                    404
                </h1>
                <h2 className="text-2xl font-bold tracking-tight mb-3">Object Not Found</h2>
                <p className="text-[14px] text-ink-muted dark:text-gray-500 max-w-md mx-auto mb-8 leading-relaxed">
                    The item or page you are looking for has been relocated, discontinued, or never existed in our catalog.
                </p>
                <div className="flex items-center justify-center space-x-4">
                    <button onClick={() => window.history.back()} className="px-6 py-2.5 rounded-sm text-[13px] font-medium border border-gray-200 dark:border-dark-border hover:bg-surface-card dark:hover:bg-dark-card transition-colors btn-press">
                        Go Back
                    </button>
                    <Link href="/" className="bg-ink-dark dark:bg-brand-500 text-white px-6 py-2.5 rounded-sm text-[13px] font-medium hover:bg-ink-base dark:hover:bg-brand-600 transition-colors shadow-sm btn-press">
                        Return to Hub
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
