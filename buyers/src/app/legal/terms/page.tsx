'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';

export default function TermsPage() {
    const [isDarkMode, setIsDarkMode] = useState(false);
    
    useEffect(() => {
        if (document.documentElement.classList.contains('dark')) {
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
                cartItemCount={3} 
                setIsCartOpen={() => {}} 
            />

            {/* Hero Section */}
            <div className="bg-white dark:bg-[#161917] border-b border-gray-200 dark:border-dark-border py-16 relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-brand-50 to-transparent dark:from-brand-900/10 opacity-50"></div>
                <div className="max-w-[1200px] mx-auto px-6 relative z-10 flex flex-col md:flex-row justify-between items-end gap-6">
                    <div className="max-w-2xl">
                        <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 px-2 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-brand-200 dark:border-brand-500/30 mb-4 inline-block shadow-sm">Legal Framework</span>
                        <h1 className="text-4xl md:text-5xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-4">Terms of Service</h1>
                        <p className="text-[15px] text-ink-muted dark:text-gray-500 leading-relaxed">The rules and guidelines for using the MySeller platform and marketplace.</p>
                    </div>
                    <div className="text-left md:text-right">
                        <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 block mb-1 uppercase tracking-widest">Effective Date</span>
                        <span className="font-semibold text-ink-dark dark:text-gray-200 text-[14px]">July 15, 2026</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-12 transition-colors duration-300">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
                    
                    {/* Navigation Sidebar */}
                    <aside className="md:col-span-3">
                        <div className="sticky top-8">
                            <h3 className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider mb-4">Legal Directory</h3>
                            <nav className="flex flex-col space-y-1">
                                <Link href="/legal/terms" className="px-3 py-2.5 rounded-sm font-medium transition-all duration-200 border text-[13px] bg-surface-card dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-100 shadow-sm translate-x-1">
                                    Terms of Service
                                </Link>
                                <Link href="/legal/privacy" className="px-3 py-2.5 rounded-sm font-medium transition-all duration-200 border text-[13px] border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-card/50 dark:hover:bg-dark-card/50">
                                    Privacy Policy
                                </Link>
                                <Link href="/legal/refunds" className="px-3 py-2.5 rounded-sm font-medium transition-all duration-200 border text-[13px] border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-card/50 dark:hover:bg-dark-card/50">
                                    Refund Policy
                                </Link>
                                <Link href="/legal/cookie-policy" className="px-3 py-2.5 rounded-sm font-medium transition-all duration-200 border text-[13px] border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-card/50 dark:hover:bg-dark-card/50">
                                    Cookie Policy
                                </Link>
                            </nav>
                            
                            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-dark-border">
                                <p className="text-[12px] text-ink-muted dark:text-gray-500 leading-relaxed mb-4">
                                    Have questions regarding our policies or data protection practices?
                                </p>
                                <button className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-4 py-2 rounded-sm text-[12px] font-medium hover:border-brand-400 dark:hover:border-brand-500 transition-colors shadow-sm w-full btn-press">
                                    Contact Legal Team
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* Content Area */}
                    <main className="md:col-span-8 md:col-start-5">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                            <h2 className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">1. Introduction</h2>
                            <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">Welcome to MySeller. By accessing or using our platform, you agree to be bound by these terms. If you do not agree, please do not use our services.</p>
                            
                            <h2 className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">2. User Accounts</h2>
                            <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">To access certain features, you must create an account. You are responsible for safeguarding your password and any activities or actions under your account.</p>
                            
                            <h2 className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">3. Intellectual Property</h2>
                            <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">All content on MySeller, including text, graphics, logos, and software, is the property of MySeller or its content suppliers and protected by international copyright laws.</p>
                            
                            <h2 className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">4. Limitation of Liability</h2>
                            <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">MySeller shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your access to or use of, or inability to access or use, the services.</p>
                            
                            <h2 className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">5. Modifications</h2>
                            <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">We reserve the right to modify these terms at any time. We will notify users of any material changes via email or an in-app notification.</p>
                        </div>
                        
                        <div className="mt-16 pt-8 border-t border-gray-200 dark:border-dark-border flex justify-between items-center">
                            <p className="text-[12px] font-mono text-ink-muted dark:text-gray-500">Document ID: POL-TER-2026</p>
                            <button className="text-[12px] font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors flex items-center btn-press">
                                <i className="ph ph-download-simple mr-1.5"></i> Download PDF
                            </button>
                        </div>
                    </main>

                </div>
            </div>

            <Footer />
        </div>
    );
}
