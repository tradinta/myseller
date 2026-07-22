'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import OrdersTab from '@/components/profile/OrdersTab';
import InboxTab from '@/components/profile/InboxTab';
import WishlistTab from '@/components/profile/WishlistTab';
import AddressesTab from '@/components/profile/AddressesTab';
import InfluencerTab from '@/components/profile/InfluencerTab';
import WalletTab from '@/components/profile/WalletTab';
import AccountTab from '@/components/profile/AccountTab';
import { authClient } from '@/lib/auth-client';
import QuickAuthModal from '@/components/profile/QuickAuthModal';

interface ProfilePageProps {
  params: Promise<{ slug?: string[] }>;
}

export default function ProfilePage({ params }: ProfilePageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const slug = resolvedParams.slug || [];
  
  const activeTab = slug[0] || 'orders';
  const activeSubtab = slug[1];

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { data: session, isPending } = authClient.useSession();

  // Auto-collapse mobile menu on tab change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [activeTab]);

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDarkMode(true);
    }
  }, []);

  // Redirect /profile to /profile/orders
  useEffect(() => {
    if (slug.length === 0) {
      router.replace('/profile/orders');
    }
  }, [slug, router]);

  // Dynamic Page Title & Meta Robots configuration for SEO & Bot protection
  useEffect(() => {
    let pageTitle = 'MySeller Workspace';
    switch (activeTab) {
      case 'orders':
        pageTitle = 'Order History | MySeller Workspace';
        break;
      case 'inbox':
        pageTitle = 'Inbox & Activity | MySeller Workspace';
        break;
      case 'wishlist':
        pageTitle = 'Saved Objects | MySeller Workspace';
        break;
      case 'influencer':
        pageTitle = 'Influencer Hub | MySeller Workspace';
        break;
      case 'addresses':
        pageTitle = 'Addresses & Billing | MySeller Workspace';
        break;
      case 'account':
        if (activeSubtab === 'security') {
          pageTitle = 'Security & Access Control | MySeller Workspace';
        } else if (activeSubtab === 'activity') {
          pageTitle = 'Security Ledger | MySeller Workspace';
        } else {
          pageTitle = 'Account Information | MySeller Workspace';
        }
        break;
      default:
        pageTitle = 'MySeller Workspace';
    }
    document.title = pageTitle;

    // Prevent search engines & scraping bots from indexing private user settings
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.setAttribute('name', 'robots');
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute('content', 'noindex, nofollow, noarchive');
  }, [activeTab, activeSubtab]);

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

  const getLinkClass = (tabName: string) => {
    const isActive = activeTab === tabName;
    return `flex items-center justify-between px-2 py-2 rounded-sm font-medium transition-colors group border ${
      isActive 
        ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-900 dark:text-brand-400 border-transparent dark:border-brand-500/10' 
        : 'text-ink-base dark:text-gray-400 hover:bg-surface-card dark:hover:bg-dark-card hover:shadow-sm dark:hover:text-gray-200 border-transparent'
    }`;
  };

  const getIconClass = (tabName: string) => {
    const isActive = activeTab === tabName;
    return `text-lg mr-2.5 ${isActive ? 'text-brand-500 dark:text-brand-400' : 'text-ink-muted dark:text-gray-500 group-hover:text-brand-500 transition-colors'}`;
  };

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme} 
        cartItemCount={3} 
        setIsCartOpen={() => {}} 
      />

      <div className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-10 transition-colors duration-300">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            
            {/* Client Sidebar */}
            <aside className="md:col-span-3 flex flex-col space-y-6 md:space-y-8">
                
                {/* Profile Block */}
                <div className="flex items-center space-x-3 pb-6 border-b border-gray-200 dark:border-dark-border">
                    {session ? (
                        <div className="w-12 h-12 rounded-sm bg-brand-500 text-white flex items-center justify-center border border-brand-600 font-bold text-lg shadow-sm shrink-0 uppercase">
                            {session.user.name ? session.user.name.charAt(0) : '?'}
                        </div>
                    ) : (
                        <div className="w-12 h-12 rounded-sm bg-gray-200 dark:bg-[#1A1D1B] overflow-hidden border border-gray-300 dark:border-dark-border shrink-0 flex items-center justify-center text-ink-muted">
                            <i className="ph ph-user text-xl"></i>
                        </div>
                    )}
                    <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-ink-dark dark:text-gray-100 text-[14px] tracking-tight truncate">
                            {session ? session.user.name : 'Guest User'}
                        </span>
                        <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 truncate">
                            {session ? `Client ID: #${session.user.id.substring(0, 6).toUpperCase()}` : 'Workspace Locked'}
                        </span>
                    </div>
                </div>

                {/* Mobile Navigation Trigger */}
                <div className="md:hidden">
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="w-full flex items-center justify-between px-3 py-2.5 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm font-semibold text-[13px] shadow-sm text-ink-dark dark:text-gray-100 cursor-pointer"
                    >
                        <div className="flex items-center">
                            {activeTab === 'orders' && <><i className="ph ph-package text-brand-500 mr-2 text-base"></i>Orders</>}
                            {activeTab === 'inbox' && <><i className="ph ph-tray text-brand-500 mr-2 text-base"></i>Inbox</>}
                            {activeTab === 'wishlist' && <><i className="ph ph-bookmark-simple text-brand-500 mr-2 text-base"></i>Wishlist</>}
                            {activeTab === 'wallet' && <><i className="ph ph-wallet text-brand-500 mr-2 text-base"></i>My Wallet</>}
                            {activeTab === 'influencer' && <><i className="ph ph-megaphone text-brand-500 mr-2 text-base"></i>Influencer Hub</>}
                            {activeTab === 'account' && <><i className="ph ph-user-gear text-brand-500 mr-2 text-base"></i>Account Settings</>}
                            {activeTab === 'addresses' && <><i className="ph ph-map-pin text-brand-500 mr-2 text-base"></i>Addresses & Billing</>}
                            {activeTab === 'preferences' && <><i className="ph ph-sliders-horizontal text-brand-500 mr-2 text-base"></i>Preferences</>}
                        </div>
                        <i className={`ph ph-caret-down text-ink-muted transition-transform duration-200 ${isMobileMenuOpen ? 'rotate-180' : ''}`}></i>
                    </button>
                </div>

                {/* Collapsible Sidebar Wrapper */}
                <div className={`${isMobileMenuOpen ? 'flex flex-col space-y-6 animate-fadeIn' : 'hidden'} md:flex md:flex-col md:space-y-8`}>
                    {/* Navigation */}
                    <nav className="flex flex-col space-y-1">
                        <h3 className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mb-2">My Account</h3>
                        
                        <Link href="/profile/orders" className={getLinkClass('orders')}>
                            <div className="flex items-center">
                                <i className={`ph ph-package ${getIconClass('orders')}`}></i>
                                Orders
                            </div>
                            <span className="bg-brand-500 text-white text-[10px] px-1.5 py-0.5 rounded-sm font-mono shadow-sm">2 Active</span>
                        </Link>
                        
                        <Link href="/profile/inbox" className={getLinkClass('inbox')}>
                            <div className="flex items-center">
                                <i className={`ph ph-tray ${getIconClass('inbox')}`}></i>
                                Inbox
                            </div>
                            <span className="bg-brand-500 text-white text-[10px] px-1.5 py-0.5 rounded-sm font-mono shadow-sm">3 New</span>
                        </Link>
                        
                        <Link href="/profile/wishlist" className={`${getLinkClass('wishlist')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-bookmark-simple ${getIconClass('wishlist')}`}></i>
                                Wishlist
                            </div>
                        </Link>

                        <Link href="/profile/wallet" className={`${getLinkClass('wallet')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-wallet ${getIconClass('wallet')}`}></i>
                                My Wallet
                            </div>
                        </Link>

                        <Link href="/profile/influencer" className={`${getLinkClass('influencer')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-megaphone ${getIconClass('influencer')}`}></i>
                                Influencer Hub
                            </div>
                        </Link>
                        
                        <h3 className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider px-2 mt-6 mb-2">Settings</h3>

                        <Link href="/profile/account" className={`${getLinkClass('account')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-user-gear ${getIconClass('account')}`}></i>
                                Account Settings
                            </div>
                        </Link>
                        
                        <Link href="/profile/addresses" className={`${getLinkClass('addresses')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-map-pin ${getIconClass('addresses')}`}></i>
                                Addresses & Billing
                            </div>
                        </Link>
     
                        <Link href="/profile/preferences" className={`${getLinkClass('preferences')} w-full`}>
                            <div className="flex items-center">
                                <i className={`ph ph-sliders-horizontal ${getIconClass('preferences')}`}></i>
                                Preferences
                            </div>
                        </Link>
                    </nav>
                    
                    {/* Support Banner */}
                    <div className="mt-auto pt-8">
                        <div className="bg-[#F3F2EE] dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm p-4 text-center group cursor-pointer hover:border-brand-400 dark:hover:border-brand-500 transition-colors">
                            <div className="w-8 h-8 rounded-full bg-white dark:bg-dark-card shadow-sm border border-gray-200 dark:border-dark-border flex items-center justify-center mx-auto mb-2 text-brand-500 group-hover:scale-110 transition-transform">
                                <i className="ph-fill ph-headset text-sm"></i>
                            </div>
                            <h4 className="text-[12px] font-semibold text-ink-dark dark:text-gray-100 mb-1">Customer Support</h4>
                            <p className="text-[11px] text-ink-muted dark:text-gray-500 leading-tight">Connect with a specialist regarding an active order.</p>
                        </div>
                    </div>
                </div>
            </aside>
 
            {/* Main Content Area */}
            <div className="md:col-span-9 flex flex-col min-w-0">
                {/* Breadcrumbs */}
                {(() => {
                  const tabLabels: Record<string, string> = {
                    orders: 'Orders',
                    inbox: 'Inbox',
                    wishlist: 'Wishlist',
                    influencer: 'Influencer Hub',
                    wallet: 'My Wallet',
                    account: 'Account Settings',
                    addresses: 'Addresses & Billing',
                    preferences: 'Preferences'
                  };
                  const subtabLabels: Record<string, string> = {
                    info: 'My Account Info',
                    security: 'Security & Access',
                    activity: 'Activity Log'
                  };
                  const crumbs = [
                    { label: 'Workspace', href: '/' },
                    { label: 'Profile', href: '/profile/orders' }
                  ];
                  if (activeTab && tabLabels[activeTab]) {
                    crumbs.push({ label: tabLabels[activeTab], href: `/profile/${activeTab}` });
                  }
                  if (activeTab === 'account' && activeSubtab && subtabLabels[activeSubtab]) {
                    crumbs.push({ label: subtabLabels[activeSubtab], href: `/profile/account/${activeSubtab}` });
                  }

                  return (
                    <div className="flex items-center space-x-1.5 text-[11px] text-ink-muted dark:text-gray-500 font-medium tracking-wide mb-6">
                      {crumbs.map((crumb, idx) => (
                        <React.Fragment key={crumb.label}>
                          {idx > 0 && <span className="text-brand-500/50 font-mono">//</span>}
                          {idx === crumbs.length - 1 ? (
                            <span className="text-brand-600 dark:text-brand-400 font-semibold">{crumb.label}</span>
                          ) : (
                            <Link href={crumb.href} className="hover:text-ink-dark dark:hover:text-gray-300 transition-colors">
                              {crumb.label}
                            </Link>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  );
                })()}

                {/* Dynamic Page Header */}
                {session && (() => {
                  const getTabHeader = () => {
                    switch (activeTab) {
                      case 'orders':
                        return {
                          title: 'Order History',
                          description: 'Track active shipments, manage returns, and review your purchase history.',
                          icon: <i className="ph ph-package text-brand-500 text-xl mr-2"></i>
                        };
                      case 'inbox':
                        return {
                          title: 'Inbox & Activity',
                          description: 'Manage your communications, reviews, and updates.',
                          icon: <i className="ph ph-tray text-brand-500 text-xl mr-2"></i>
                        };
                      case 'wishlist':
                        return {
                          title: 'Saved Objects',
                          description: "Items you've curated for future consideration.",
                          icon: <i className="ph ph-bookmark-simple text-brand-500 text-xl mr-2"></i>
                        };
                      case 'influencer':
                        return {
                          title: 'Influencer Hub',
                          description: 'Track your community reach and manage your earnings.',
                          icon: <i className="ph ph-megaphone text-brand-500 text-xl mr-2"></i>
                        };
                      case 'wallet':
                        return {
                          title: 'My Wallet',
                          description: 'Manage your centralized balance, deposit simulated test funds, and view ledger logs.',
                          icon: <i className="ph ph-wallet text-brand-500 text-xl mr-2"></i>
                        };
                      case 'addresses':
                        return {
                          title: 'Addresses & Billing',
                          description: 'Manage where your objects are shipped and how you pay.',
                          icon: <i className="ph ph-map-pin text-brand-500 text-xl mr-2"></i>
                        };
                      case 'account':
                        if (activeSubtab === 'security') {
                          return {
                            title: 'Security & Access Control',
                            description: 'Manage master passwords, two-factor verification methods, and hardware keys.',
                            icon: <i className="ph ph-shield-check text-brand-500 text-xl mr-2"></i>
                          };
                        } else if (activeSubtab === 'activity') {
                          return {
                            title: 'Security Ledger',
                            description: 'Audit log of login requests, device changes, and security challenges.',
                            icon: <i className="ph ph-receipt text-brand-500 text-xl mr-2"></i>
                          };
                        } else {
                          return {
                            title: 'Account Information',
                            description: 'Update your personal credentials, contact email, and workspace profile.',
                            icon: <i className="ph ph-user text-brand-500 text-xl mr-2"></i>
                          };
                        }
                      default:
                        return {
                          title: 'Profile Settings',
                          description: 'Manage your buyer profile settings.',
                          icon: <i className="ph ph-user-gear text-brand-500 text-xl mr-2"></i>
                        };
                    }
                  };
                  const { title, description, icon } = getTabHeader();
                  return (
                    <div className="mb-8 pb-5 border-b border-gray-200 dark:border-dark-border/40">
                      <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2 flex items-center">
                        {icon}
                        <span>{title}</span>
                      </h1>
                      <p className="text-[13px] text-ink-muted dark:text-gray-500">{description}</p>
                    </div>
                  );
                })()}

                {isPending ? (
                  <div className="space-y-6 animate-pulse">
                    <div className="h-6 bg-gray-200 dark:bg-dark-border rounded-sm w-1/4"></div>
                    <div className="h-4 bg-gray-200 dark:bg-dark-border rounded-sm w-2/5"></div>
                    <div className="h-48 bg-gray-100 dark:bg-dark-card rounded-sm border border-gray-200 dark:border-dark-border"></div>
                  </div>
                ) : !session ? (
                  <div className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border p-8 rounded-sm text-center flex flex-col items-center justify-center space-y-5 shadow-dense dark:shadow-dense-dark max-w-xl mx-auto my-12 animate-fadeIn w-full">
                    <div className="w-14 h-14 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shadow-inner">
                      <i className="ph-fill ph-lock-key text-2xl animate-pulse"></i>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Account Required</h2>
                      <p className="text-[13px] text-ink-muted dark:text-gray-500 max-w-sm leading-relaxed">
                        You need a MySeller buyer account to access this area. Managing your orders, inbox, and settings is easy.
                      </p>
                    </div>
                    <button 
                      onClick={() => setIsAuthModalOpen(true)}
                      className="px-6 py-2.5 bg-brand-500 text-white rounded-sm text-[12px] font-semibold hover:bg-brand-600 transition-colors shadow-dense dark:shadow-dense-dark btn-press cursor-pointer"
                    >
                      Unlock with Quick Access
                    </button>
                  </div>
                ) : (
                  <>
                    {activeTab === 'orders' && <OrdersTab />}
                    {activeTab === 'inbox' && <InboxTab activeConversationId={activeSubtab} />}
                    {activeTab === 'wishlist' && <WishlistTab />}
                    {activeTab === 'addresses' && <AddressesTab />}
                    {activeTab === 'influencer' && <InfluencerTab />}
                    {activeTab === 'wallet' && <WalletTab />}
                    {activeTab === 'account' && <AccountTab subtab={activeSubtab} />}
                  </>
                )}
            </div>
        </div>
      </div>

      <Footer />

      <QuickAuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          window.location.reload();
        }}
      />
    </div>
  );
}
