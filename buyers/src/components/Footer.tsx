'use client';

import React from 'react';
import Link from 'next/link';

import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="bg-white dark:bg-dark-card border-t border-gray-200 dark:border-dark-border mt-auto pt-16 pb-8 transition-colors duration-300">
        <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-16">
                
                {/* Brand & Newsletter Column */}
                <div className="md:col-span-4 flex flex-col">
                    <div className="mb-6">
                        <Logo size="lg" />
                    </div>
                    <p className="text-[13px] text-ink-muted dark:text-gray-500 leading-relaxed mb-6">
                        Kenya's premier commerce platform connecting verified stores across all 47 counties with instant M-Pesa payments and fast delivery.
                    </p>

                    <div className="flex flex-col space-y-2 mt-auto">
                        <span className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-widest">Subscribe to Journal</span>
                        <div className="flex">
                            <input 
                                type="email" 
                                placeholder="Email address" 
                                className="bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-100 text-[13px] px-3 py-2 rounded-l-sm w-full focus:outline-none focus:border-brand-500 transition-colors"
                            />
                            <button className="bg-ink-dark dark:bg-brand-500 text-white px-4 py-2 rounded-r-sm text-[13px] font-medium hover:bg-ink-base dark:hover:bg-brand-600 transition-colors">
                                Join
                            </button>
                        </div>
                    </div>
                </div>

                {/* Links Columns */}
                <div className="md:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="flex flex-col space-y-3">
                        <h4 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-widest mb-2">Shop</h4>
                        <Link href="/category/electronics" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Electronics</Link>
                        <Link href="/category/home" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Home Goods</Link>
                        <Link href="/category/apparel" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Apparel</Link>
                        <Link href="/category/accessories" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Accessories</Link>
                        <Link href="/brands" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors mt-2">All Brands</Link>
                    </div>

                    <div className="flex flex-col space-y-3">
                        <h4 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-widest mb-2">Support</h4>
                        <Link href="/faq" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">FAQ</Link>
                        <Link href="/shipping" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Shipping & Tracking</Link>
                        <Link href="/contact" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Contact Us</Link>
                        <Link href="/profile" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">My Account</Link>
                    </div>

                    <div className="flex flex-col space-y-3">
                        <h4 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-widest mb-2">Company</h4>
                        <Link href="/about" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Our Story</Link>
                        <Link href="/careers" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Careers</Link>
                        <Link href="/journal" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Journal</Link>
                        <Link href="/press" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Press</Link>
                    </div>

                    <div className="flex flex-col space-y-3">
                        <h4 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-widest mb-2">Legal</h4>
                        <Link href="/legal/terms" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Terms of Service</Link>
                        <Link href="/legal/privacy" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Privacy Policy</Link>
                        <Link href="/legal/refunds" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Refund Policy</Link>
                        <Link href="/legal/cookie-policy" className="text-[13px] text-ink-muted hover:text-brand-600 dark:text-gray-500 dark:hover:text-brand-400 transition-colors">Cookie Policy</Link>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="pt-8 border-t border-gray-200 dark:border-dark-border flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center space-x-4 text-ink-muted dark:text-gray-500">
                    <a href="#" className="hover:text-brand-500 transition-colors"><i className="ph-fill ph-instagram-logo text-xl"></i></a>
                    <a href="#" className="hover:text-brand-500 transition-colors"><i className="ph-fill ph-twitter-logo text-xl"></i></a>
                    <a href="#" className="hover:text-brand-500 transition-colors"><i className="ph-fill ph-tiktok-logo text-xl"></i></a>
                </div>
                
                <p className="text-[12px] font-mono text-ink-muted dark:text-gray-500">
                    &copy; {new Date().getFullYear()} MySeller, Inc. All rights reserved.
                </p>
                
                <div className="flex items-center space-x-2 opacity-60">
                    <i className="ph-fill ph-stripe-logo text-3xl text-[#635BFF] dark:text-gray-400"></i>
                    <i className="ph-fill ph-paypal-logo text-3xl text-[#00457C] dark:text-gray-400"></i>
                </div>
            </div>
        </div>
    </footer>
  );
}
