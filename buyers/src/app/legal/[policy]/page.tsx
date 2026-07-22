'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';

import { useParams } from 'next/navigation';

const policyData = {
    'terms': {
        title: 'Terms of Service',
        date: 'July 15, 2026',
        description: 'The rules and guidelines for using the MySeller platform and marketplace.',
        content: `
## 1. Introduction
Welcome to MySeller. By accessing or using our platform, you agree to be bound by these terms. If you do not agree, please do not use our services.

## 2. User Accounts
To access certain features, you must create an account. You are responsible for safeguarding your password and any activities or actions under your account.

## 3. Intellectual Property
All content on MySeller, including text, graphics, logos, and software, is the property of MySeller or its content suppliers and protected by international copyright laws.

## 4. Limitation of Liability
MySeller shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your access to or use of, or inability to access or use, the services.

## 5. Modifications
We reserve the right to modify these terms at any time. We will notify users of any material changes via email or an in-app notification.
        `
    },
    'privacy': {
        title: 'Privacy Policy',
        date: 'July 15, 2026',
        description: 'How we collect, use, and protect your personal information.',
        content: `
## 1. Data Collection
We collect information you provide directly to us, such as when you create an account, update your profile, or communicate with us. This includes your name, email address, and payment information.

## 2. Data Usage
We use the information we collect to provide, maintain, and improve our services, as well as to personalize your experience.

## 3. Data Sharing
We do not share your personal information with third parties except as necessary to provide our services (e.g., payment processors) or when required by law.

## 4. Security
We implement robust security measures to protect your data from unauthorized access, alteration, disclosure, or destruction.

## 5. Your Rights
You have the right to access, correct, or delete your personal information. Contact our support team to exercise these rights.
        `
    },
    'refunds': {
        title: 'Refund Policy',
        date: 'July 15, 2026',
        description: 'Our policy regarding returns, refunds, and exchanges.',
        content: `
## 1. Eligibility
To be eligible for a refund, the item must be unused, in its original packaging, and returned within 30 days of the purchase date.

## 2. Process
To initiate a return, contact our support team with your order number and reason for return. We will provide instructions on how to send your item back.

## 3. Exceptions
Custom-made or personalized items, perishable goods, and digital downloads are exempt from being returned.

## 4. Processing Time
Once your return is received and inspected, we will notify you of the approval or rejection of your refund. If approved, the refund will be processed to your original method of payment within 5-7 business days.
        `
    },
    'cookie-policy': {
        title: 'Cookie Policy',
        date: 'July 15, 2026',
        description: 'Information about how we use cookies and tracking technologies.',
        content: `
## 1. What are Cookies?
Cookies are small text files stored on your device when you visit a website. They help the site remember your actions and preferences over time.

## 2. How We Use Cookies
We use cookies to ensure our platform functions properly, to analyze site traffic, and to personalize your experience.

## 3. Types of Cookies
- **Essential Cookies**: Necessary for the website to function.
- **Analytics Cookies**: Help us understand how visitors interact with our site.
- **Advertising Cookies**: Used to deliver relevant advertisements.

## 4. Managing Cookies
You can control and manage cookies through your browser settings. However, disabling certain cookies may affect your experience on our platform.
        `
    }
};

export default function LegalPage() {
    const params = useParams();
    const policyKey = (params?.policy as string) || '';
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

    const policy = policyData[policyKey as keyof typeof policyData];
    
    if (!policy) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">404</h1>
                    <p className="text-ink-muted dark:text-gray-500">Legal document not found.</p>
                </div>
            </div>
        );
    }

    // Convert markdown-style content to simple React elements
    const renderContent = (content: string) => {
        return content.split('\n\n').map((paragraph, idx) => {
            if (paragraph.trim().startsWith('##')) {
                return <h2 key={idx} className="text-[20px] font-bold text-ink-dark dark:text-gray-100 mt-10 mb-4 tracking-tight">{paragraph.replace('##', '').trim()}</h2>;
            } else if (paragraph.trim().startsWith('-')) {
                const listItems = paragraph.split('\n').filter(l => l.trim().startsWith('-'));
                return (
                    <ul key={idx} className="list-disc pl-5 space-y-2 mb-6 text-[14px] text-ink-base dark:text-gray-400 leading-relaxed">
                        {listItems.map((item, i) => (
                            <li key={i}>
                                {item.replace('-', '').trim().replace(/\*\*(.*?)\*\*/g, (_, p1) => `<strong class="font-semibold text-ink-dark dark:text-gray-200">${p1}</strong>`)}
                            </li>
                        ))}
                    </ul>
                );
            } else if (paragraph.trim() === '') {
                return null;
            }
            return <p key={idx} className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed mb-6">{paragraph.trim()}</p>;
        });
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
                        <h1 className="text-4xl md:text-5xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-4">{policy.title}</h1>
                        <p className="text-[15px] text-ink-muted dark:text-gray-500 leading-relaxed">{policy.description}</p>
                    </div>
                    <div className="text-left md:text-right">
                        <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 block mb-1 uppercase tracking-widest">Effective Date</span>
                        <span className="font-semibold text-ink-dark dark:text-gray-200 text-[14px]">{policy.date}</span>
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
                                {Object.entries(policyData).map(([key, data]) => {
                                    const isActive = policyKey === key;
                                    return (
                                        <Link 
                                            key={key} 
                                            href={`/legal/${key}`}
                                            className={`px-3 py-2.5 rounded-sm font-medium transition-all duration-200 border text-[13px] ${isActive ? 'bg-surface-card dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-100 shadow-sm translate-x-1' : 'border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-card/50 dark:hover:bg-dark-card/50'}`}
                                        >
                                            {data.title}
                                        </Link>
                                    );
                                })}
                            </nav>
                            
                            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-dark-border">
                                <p className="text-[12px] text-ink-muted dark:text-gray-500 leading-relaxed mb-4">
                                    Have questions regarding our policies or data protection practices?
                                </p>
                                <button className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-4 py-2 rounded-sm text-[12px] font-medium hover:border-brand-400 dark:hover:border-brand-500 transition-colors shadow-sm w-full btn-press">
                                    Contact Privacy Team
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* Content Area */}
                    <main className="md:col-span-8 md:col-start-5">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                            {renderContent(policy.content)}
                        </div>
                        
                        <div className="mt-16 pt-8 border-t border-gray-200 dark:border-dark-border flex justify-between items-center">
                            <p className="text-[12px] font-mono text-ink-muted dark:text-gray-500">Document ID: POL-{policyKey.substring(0,3).toUpperCase()}-2026</p>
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
