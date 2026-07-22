'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

import SellerItemsTab from '@/components/SellerItemsTab';
import SellerAboutTab from '@/components/SellerAboutTab';
import SellerPoliciesTab from '@/components/SellerPoliciesTab';
import SellerReviewsTab from '@/components/SellerReviewsTab';
import InfoModal from '@/components/InfoModal';

export default function SellerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const sellerId = params.sellerId as string;
  const routeTab = params.tab as string;
  const activeTab = routeTab || 'items';

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [orgData, setOrgData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleTabChange = (tab: string) => {
    if (tab === 'items') {
      router.push(`/seller/${sellerId}`);
    } else {
      router.push(`/seller/${sellerId}/${tab}`);
    }
  };

  // Reusable InfoModal state
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [infoModalConfig, setInfoModalConfig] = useState<{
    title: string;
    description: React.ReactNode;
    icon?: string;
    iconColorClass?: string;
  }>({
    title: '',
    description: null,
    icon: '',
    iconColorClass: ''
  });

  const openInfoModal = (type: 'verified' | 'direct' | 'unverified-shop') => {
    if (type === 'direct') {
      setInfoModalConfig({
        title: 'Direct Deal Purchases',
        icon: 'ph-bold ph-handshake',
        iconColorClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
        description: (
          <div className="space-y-3">
            <p>This review is marked as a <strong>Direct Deal</strong> because the buyer completed their purchase directly with the seller (e.g. via WhatsApp, phone call, or in-person) rather than through MySeller checkout.</p>
            <p>We allow any local customer to leave feedback to build community trust, but MySeller cannot confirm order payment receipt or item dispatch for outside deals. Please trade safely!</p>
          </div>
        )
      });
    } else if (type === 'verified') {
      setInfoModalConfig({
        title: 'Verified Purchase',
        icon: 'ph-bold ph-seal-check',
        iconColorClass: 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-200 dark:border-brand-500/20',
        description: (
          <div className="space-y-3">
            <p>This review is marked as a <strong>Verified Purchase</strong> because the transaction was completed securely via MySeller checkouts (e.g. automated M-Pesa pay).</p>
            <p>MySeller confirms that this customer purchased this specific listing from the seller, paid the list price, and the order transaction was processed successfully.</p>
          </div>
        )
      });
    } else if (type === 'unverified-shop') {
      setInfoModalConfig({
        title: 'Shop Verification Policy',
        icon: 'ph-bold ph-warning',
        iconColorClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
        description: (
          <div className="space-y-3">
            <p>This shop is currently <strong>Unverified</strong> on MySeller.</p>
            <p>To establish a secure trading environment, verified shops complete verification of their business registration, inventory stock, and identity.</p>
            <p>For unverified shops, we strongly advise using MySeller\'s built-in escrow checkout system (like automated M-Pesa pay) which protects your payment until you verify delivery.</p>
          </div>
        )
      });
    }
    setIsInfoModalOpen(true);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDark = localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
      setIsDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  useEffect(() => {
    const fetchOrg = async () => {
      try {
        setLoading(true);
        const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
        const res = await fetch(`${API_URL}/organizations/details/${sellerId}`);
        const data = await res.json();
        setOrgData(data);


        // Set dynamic SEO Title (with // separator), store logo favicon, & OpenGraph meta tags
        document.title = `${data.name} // Verified Storefront // MySeller`;

        const storeLogo = data.logo || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&q=80';
        let favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
        if (!favicon) {
          favicon = document.createElement('link');
          favicon.rel = 'shortcut icon';
          document.getElementsByTagName('head')[0].appendChild(favicon);
        }
        favicon.href = storeLogo;

        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.setAttribute('name', 'description');
          document.getElementsByTagName('head')[0].appendChild(metaDesc);
        }
        metaDesc.setAttribute('content', `Shop directly from ${data.name}. ${data.description ? data.description.slice(0, 140) : 'Browse verified store items, ratings, and instant M-Pesa order options.'}`);

        let ogImg = document.querySelector('meta[property="og:image"]');
        if (!ogImg) {
          ogImg = document.createElement('meta');
          ogImg.setAttribute('property', 'og:image');
          document.getElementsByTagName('head')[0].appendChild(ogImg);
        }
        ogImg.setAttribute('content', storeLogo);


        // Record shop view

        fetch(`${API_URL}/organizations/details/${sellerId}/view`, { method: 'POST' }).catch(() => {});
      } catch (err: any) {
        console.error('Failed to load seller page details:', err);
        setError(err.message || 'Storefront details error');
      } finally {
        setLoading(false);
      }
    };
    if (sellerId) {
      fetchOrg();
    }
  }, [sellerId]);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
        <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} cartItemCount={3} setIsCartOpen={() => {}} />
        <main className="flex-1 w-full flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div>
          <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono tracking-widest uppercase animate-pulse">Loading Storefront Details...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !orgData) {
    return (
      <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
        <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} cartItemCount={3} setIsCartOpen={() => {}} />
        <main className="flex-1 w-full flex flex-col items-center justify-center py-20 space-y-3">
          <i className="ph ph-warning-circle text-4xl text-amber-500"></i>
          <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100">Storefront Not Found</h2>
          <p className="text-[13px] text-ink-muted dark:text-gray-450 max-w-xs text-center">
            The storefront link you requested does not exist or may have been deactivated.
          </p>
          <Link href="/" className="mt-4 px-4 py-2 bg-brand-500 text-white rounded-sm font-medium hover:bg-brand-600 transition-all">
            Return Home
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Parse Metadata attributes
  let metadata: any = {};
  try {
    if (typeof orgData.metadata === 'string') {
      metadata = JSON.parse(orgData.metadata);
    } else if (orgData.metadata) {
      metadata = orgData.metadata;
    }
  } catch (e) {
    console.error('Failed to parse metadata payload:', e);
  }

  const name = orgData.name || 'Store';
  const logo = orgData.logo;
  const banner = metadata.bannerUrl || 'https://placehold.co/1600x400/D5D3CC/524F4B?text=Store+Banner';
  const bio = metadata.bio || 'Handcrafted authentic items curated with care.';
  const website = metadata.websiteUrl || '';
  const instagram = metadata.instagramHandle || '';
  const county = metadata.county || 'Nairobi';
  const shipping = metadata.shippingPolicy || '';
  const returns = metadata.returnPolicy || '';
  const verified = metadata.verified === true || metadata.verified === 'true';
  const initial = name.substring(0, 2).toUpperCase();

  const status = metadata.status || 'active'; // active, suspended, offline
  const isSuspendedOrOffline = status === 'suspended' || status === 'offline';

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <style dangerouslySetInnerHTML={{ __html: `
        .scanline {
            background: linear-gradient(to bottom, rgba(255,255,255,0), rgba(255,255,255,0) 50%, rgba(0,0,0,0.05) 50%, rgba(0,0,0,0.05));
            background-size: 100% 4px;
        }
        .dark .scanline {
            background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0) 50%, rgba(255,255,255,0.02) 50%, rgba(255,255,255,0.02));
            background-size: 100% 4px;
        }
        .btn-press { transition: transform 0.05s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
        .btn-press:active { transform: scale(0.97); }
      ` }} />
      
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} cartItemCount={3} setIsCartOpen={() => {}} />

      <main className="flex-1 w-full flex flex-col">
          {/* Seller Cover & Identity */}
          <section className="w-full relative border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card transition-colors duration-300">
              {/* Cover Image */}
              <div className="w-full h-[180px] md:h-[240px] relative overflow-hidden bg-[#E8E6E1] dark:bg-[#121413]">
                  <img src={banner} alt={`${name} Cover`} className={`w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal ${isSuspendedOrOffline ? 'opacity-40 grayscale' : 'opacity-80'}`} />
                  {isSuspendedOrOffline && <div className="absolute inset-0 scanline pointer-events-none"></div>}
                  
                  {isSuspendedOrOffline ? (
                    <div className="absolute top-4 right-4 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md px-2 py-1 rounded-xs border border-gray-200 dark:border-dark-border shadow-sm flex items-center space-x-3 pointer-events-none opacity-60">
                        <div className="flex items-center">
                            {status === 'suspended' ? (
                              <>
                                <i className="ph-fill ph-circle text-[6px] mr-1.5 text-red-500"></i>
                                <span className="font-mono text-[9px] text-red-600 dark:text-red-400 uppercase tracking-widest">Status: Suspended</span>
                              </>
                            ) : (
                              <>
                                <i className="ph-fill ph-circle text-[6px] mr-1.5 text-ink-muted"></i>
                                <span className="font-mono text-[9px] text-ink-muted uppercase tracking-widest">Status: Offline</span>
                              </>
                            )}
                        </div>
                        <div className="h-3 w-px bg-gray-300 dark:bg-dark-border"></div>
                        <span className="font-mono text-[9px] text-ink-muted dark:text-gray-500">35.0116° N, 135.7681° E</span>
                    </div>
                  ) : (
                    <div className="absolute top-4 right-4 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md px-2.5 py-1 rounded-xs border border-gray-200 dark:border-dark-border shadow-sm flex items-center space-x-3 pointer-events-none">
                        <div className="flex items-center">
                            <i className="ph-fill ph-circle text-[6px] mr-1.5 text-brand-500 animate-pulse"></i>
                            <span className="font-mono text-[9px] text-ink-dark dark:text-gray-300 uppercase tracking-widest">Active Store</span>
                        </div>
                        <div className="h-3 w-px bg-gray-200 dark:bg-dark-border"></div>
                        <div className="flex items-center text-ink-muted dark:text-gray-450 font-mono text-[9px]">
                            <i className="ph ph-eye mr-1 text-[11px]"></i>
                            <span>{(orgData.viewsCount ?? metadata.viewsCount ?? 1).toLocaleString('en-KE')} views</span>
                        </div>
                    </div>
                  )}
              </div>

              {/* Profile Info Overlay */}
              <div className="max-w-[1600px] mx-auto px-6 relative">
                  <div className="flex flex-col md:flex-row md:items-end gap-6 -mt-12 md:-mt-16 pb-6 relative z-10">
                      
                      {/* Avatar/Logo */}
                      <div className={`w-24 h-24 md:w-32 md:h-32 bg-white dark:bg-dark-card p-1.5 rounded-sm shadow-sm border border-gray-200 dark:border-dark-border shrink-0 ${isSuspendedOrOffline ? 'grayscale opacity-80' : ''}`}>
                          <div className="w-full h-full bg-[#F3F2EE] dark:bg-[#121413] rounded-xs flex items-center justify-center border border-gray-100 dark:border-[#1F2320] overflow-hidden">
                              {logo ? (
                                  <img src={logo} alt={name} className="w-full h-full object-cover" />
                              ) : (
                                  <span className="font-mono text-2xl font-semibold text-ink-dark dark:text-gray-200 tracking-tighter">{initial}</span>
                              )}
                          </div>
                      </div>

                      {/* Core Info */}
                      <div className="flex-1 flex flex-col justify-end pt-2">
                          <div className="flex items-center space-x-2 mb-1.5">
                              {isSuspendedOrOffline ? (
                                status === 'suspended' ? (
                                  <span className="bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-red-200 dark:border-red-900/30 flex items-center">
                                      <i className="ph-fill ph-warning-octagon mr-1 text-xs"></i> Account Suspended
                                  </span>
                                ) : (
                                  <span className="bg-gray-100 text-ink-muted dark:bg-[#1C2738] dark:text-gray-400 px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-gray-200 dark:border-dark-border flex items-center">
                                      <i className="ph-fill ph-moon mr-1 text-xs"></i> Currently Offline
                                  </span>
                                )
                              ) : verified ? (
                                <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-brand-200 dark:border-brand-500/30 flex items-center">
                                    <i className="ph-fill ph-seal-check mr-1 text-xs"></i> Verified Seller
                                </span>
                              ) : (
                                <div className="flex items-center space-x-1.5">
                                  <span className="bg-amber-55 text-amber-750 dark:bg-amber-500/20 dark:text-amber-300 px-1.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-amber-200 dark:border-amber-500/30 flex items-center">
                                      <i className="ph-fill ph-warning mr-1 text-xs"></i> Unverified Seller
                                  </span>
                                  <button 
                                    onClick={() => openInfoModal('unverified-shop')}
                                    className="text-[10px] text-brand-600 dark:text-brand-400 hover:text-brand-700 underline font-medium cursor-pointer"
                                  >
                                    Learn More
                                  </button>
                                </div>
                              )}
                              <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500 border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs bg-surface-bg dark:bg-[#121413]">
                                  ID: MKR-{orgData.id.substring(0, 5).toUpperCase()}
                              </span>
                          </div>
                          <h1 className="text-2xl md:text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">{name}</h1>
                          <p className="text-[13px] text-ink-base dark:text-gray-400 max-w-2xl leading-relaxed">
                              {bio}
                          </p>
                      </div>

                      {/* Store Stats Grid */}
                      <div className={`grid grid-cols-2 gap-2 bg-surface-bg dark:bg-[#121413] p-3 border border-gray-200 dark:border-dark-border rounded-sm shrink-0 md:w-72 mt-4 md:mt-0 ${isSuspendedOrOffline ? 'opacity-60' : ''}`}>
                          <div className="flex flex-col p-1.5">
                              <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Seller Rating</span>
                              <div className="flex items-center font-mono">
                                  <span className="text-sm font-semibold text-ink-dark dark:text-gray-200 mr-1.5">
                                    {orgData.avgRating ? orgData.avgRating.toFixed(2) : '5.00'}
                                  </span>
                                  <i className="ph-fill ph-star text-[10px] text-brand-500"></i>
                              </div>
                          </div>
                          <div className="flex flex-col p-1.5 border-l border-gray-200 dark:border-dark-border pl-3">
                              <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Total Orders</span>
                              <span className="font-mono text-sm font-semibold text-ink-dark dark:text-gray-200">
                                {orgData.itemsSold !== undefined ? orgData.itemsSold : 0}
                              </span>
                          </div>
                          <div className="flex flex-col p-1.5 border-t border-gray-200 dark:border-dark-border pt-2">
                              <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Avg. Dispatch</span>
                              <span className="font-mono text-sm font-semibold text-ink-dark dark:text-gray-200">N/A</span>
                          </div>
                          <div className="flex flex-col p-1.5 border-t border-l border-gray-200 dark:border-dark-border pl-3 pt-2">
                              <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Location</span>
                              <span className="font-mono text-sm font-semibold text-ink-dark dark:text-gray-200">{county}, KE</span>
                          </div>
                      </div>

                  </div>
              </div>

              {/* Simple Tabs */}
              {isSuspendedOrOffline ? (
                <div className="max-w-[1600px] mx-auto px-6 flex items-center justify-between border-t border-gray-100 dark:border-[#1F2320] py-3">
                    <div className="flex space-x-6 opacity-50 pointer-events-none">
                        <span className="text-[12px] font-medium text-ink-muted dark:text-gray-500 flex items-center">
                            Products <span className="ml-1.5 text-[10px] font-mono bg-gray-100 dark:bg-dark-border text-ink-muted px-1 py-0.5 rounded-xs">--</span>
                        </span>
                        <span className="text-[12px] font-medium text-ink-muted dark:text-gray-500 flex items-center">
                            Customer Reviews <span className="ml-1.5 text-[10px] font-mono bg-gray-100 dark:bg-dark-border text-ink-muted px-1 py-0.5 rounded-xs">--</span>
                        </span>
                    </div>
                </div>
              ) : (
                <div className="max-w-[1600px] mx-auto px-6 flex items-center justify-between border-t border-gray-100 dark:border-[#1F2320]">
                    <div className="flex space-x-8">
                        <button onClick={() => handleTabChange('items')} className={`py-4 text-[13px] font-medium relative transition-colors ${activeTab === 'items' ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200'}`}>
                            Store Items <span className="ml-1.5 text-[10px] font-mono bg-surface-bg dark:bg-dark-card border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs">{orgData.productCount || 0}</span>
                            {activeTab === 'items' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-brand-500 rounded-t-sm" />}
                        </button>
                        <button onClick={() => handleTabChange('about')} className={`py-4 text-[13px] font-medium relative transition-colors ${activeTab === 'about' ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200'}`}>
                            About Us
                            {activeTab === 'about' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-brand-500 rounded-t-sm" />}
                        </button>
                        <button onClick={() => handleTabChange('policies')} className={`py-4 text-[13px] font-medium relative transition-colors ${activeTab === 'policies' ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200'}`}>
                            Store Policies
                            {activeTab === 'policies' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-brand-500 rounded-t-sm" />}
                        </button>
                        <button onClick={() => handleTabChange('ratings')} className={`py-4 text-[13px] font-medium relative transition-colors ${activeTab === 'ratings' ? 'text-brand-600 dark:text-brand-400' : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200'}`}>
                            Ratings <span className="ml-1.5 text-[10px] font-mono bg-surface-bg dark:bg-dark-card border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs">{orgData.reviewCount || 0}</span>
                            {activeTab === 'ratings' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-brand-500 rounded-t-sm" />}
                        </button>
                    </div>
                    <div className="flex items-center space-x-2 pb-1">
                        <button className="bg-brand-500 text-white px-4 py-1.5 rounded-sm text-[11px] font-medium hover:bg-brand-600 transition-transform active:scale-95 flex items-center shadow-dense dark:shadow-dense-dark">
                            <i className="ph ph-plus mr-1.5 text-xs"></i> Follow Store
                        </button>
                        <button className="w-8 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border rounded-sm hover:bg-surface-bg dark:hover:bg-dark-hover text-ink-base dark:text-gray-400 transition-transform active:scale-95">
                            <i className="ph ph-share-network"></i>
                        </button>
                    </div>
                </div>
              )}
          </section>

          {/* Main Content Area */}
          {isSuspendedOrOffline ? (
            status === 'suspended' ? (
              <div className="flex-1 max-w-[800px] w-full mx-auto px-6 py-16 md:py-24 flex flex-col items-center text-center">
                  <div className="w-16 h-16 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-full flex items-center justify-center mb-6 shadow-sm">
                      <i className="ph ph-shield-warning text-2xl text-red-600 dark:text-red-400"></i>
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-3">Storefront Suspended.</h2>
                  <div className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed max-w-lg mb-8 space-y-4">
                      <p>
                          This storefront has been suspended due to a violation of our marketplace policies. For the safety and security of our community, this seller is no longer active.
                      </p>
                      <div className="bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm text-left shadow-sm">
                          <p className="text-[12px] text-ink-dark dark:text-gray-300 font-medium mb-1">Have an unfulfilled order?</p>
                          <p className="text-[11px] text-ink-muted dark:text-gray-500">Your funds are secure. Please contact our support team with your Order ID to initiate an immediate refund under our Buyer Protection protocol.</p>
                      </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                      <button className="w-full sm:w-auto bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-6 py-2.5 rounded-sm text-[13px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-sm flex items-center justify-center">
                          <i className="ph ph-headset mr-2"></i> Contact Support
                      </button>
                      <Link href="/" className="w-full sm:w-auto bg-brand-500 text-white px-6 py-2.5 rounded-sm text-[13px] font-medium hover:bg-brand-600 transition-colors btn-press shadow-sm text-center">
                          Return to Directory
                      </Link>
                  </div>
              </div>
            ) : (
              <div className="flex-1 max-w-[800px] w-full mx-auto px-6 py-16 md:py-24 flex flex-col items-center text-center">
                  <div className="w-16 h-16 bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-full flex items-center justify-center mb-6 shadow-sm">
                      <i className="ph ph-coffee text-2xl text-ink-muted dark:text-gray-500"></i>
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-3">Taking a short break.</h2>
                  <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed max-w-lg mb-8">
                      {name} is currently updating their workspace and is not accepting new orders at this moment. We apologize for any inconvenience.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                      <Link href="/" className="w-full sm:w-auto bg-brand-500 text-white px-6 py-2.5 rounded-sm text-[13px] font-medium hover:bg-brand-600 transition-colors btn-press shadow-sm text-center">
                          Explore Other Artisans
                      </Link>
                      <button className="w-full sm:w-auto bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-6 py-2.5 rounded-sm text-[13px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-sm flex items-center justify-center">
                          <i className="ph ph-bell-ringing mr-2"></i> Notify Me When Back
                      </button>
                  </div>
              </div>
            )
          ) : (
            <div className="flex-1 max-w-[1600px] w-full mx-auto px-6 py-8 flex flex-col lg:flex-row gap-8">
                
                {/* Left Sidebar (Store info & Badges) */}
                <aside className="w-full lg:w-64 shrink-0 flex flex-col space-y-6">
                    
                    {/* Verified Badges */}
                    <div>
                        <h3 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Store Badges</h3>
                        <div className="flex flex-col space-y-2">
                            <div className="flex items-center p-2 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm">
                                <i className="ph-fill ph-leaf text-brand-500 mr-2 text-lg"></i>
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200">Eco-Friendly Shipping</span>
                                    <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">Verified by MySeller</span>
                                </div>
                            </div>
                            <div className="flex items-center p-2 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm">
                                <i className="ph-fill ph-recycle text-brand-500 mr-2 text-lg"></i>
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200">Sustainable Materials</span>
                                    <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">Top Rated</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Contact / Web */}
                    {(website || instagram || (metadata.socialLinks && Array.isArray(metadata.socialLinks) && metadata.socialLinks.length > 0)) && (
                        <div className="border-t border-gray-200 dark:border-dark-border pt-4">
                             <div className="flex flex-col space-y-2 text-[12px]">
                                {website && (
                                    <a href={website.startsWith('http') ? website : `https://${website}`} target="_blank" rel="noopener noreferrer" className="flex items-center text-ink-base dark:text-gray-405 hover:text-ink-dark dark:hover:text-gray-200 transition-colors group">
                                        <i className="ph ph-globe mr-2 text-ink-muted group-hover:text-brand-500 transition-colors"></i>
                                        <span className="font-mono truncate">{website.replace(/^https?:\/\//i, '')}</span>
                                    </a>
                                )}
                                {metadata.socialLinks && Array.isArray(metadata.socialLinks) && metadata.socialLinks.length > 0 ? (
                                    metadata.socialLinks.filter((s: any) => s.username).map((s: any, idx: number) => {
                                        const platform = s.platform.toLowerCase();
                                        let iconClass = "ph-fill ph-instagram-logo text-pink-500";
                                        let url = `https://instagram.com/${s.username}`;
                                        if (platform === 'tiktok') {
                                            iconClass = "ph-fill ph-tiktok-logo text-gray-800 dark:text-gray-200";
                                            url = `https://tiktok.com/@${s.username}`;
                                        } else if (platform === 'x') {
                                            iconClass = "ph ph-twitter-logo text-blue-400";
                                            url = `https://x.com/${s.username}`;
                                        } else if (platform === 'youtube') {
                                            iconClass = "ph-fill ph-youtube-logo text-red-500";
                                            url = `https://youtube.com/@${s.username}`;
                                        }
                                        return (
                                            <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center text-ink-base dark:text-gray-405 hover:text-ink-dark dark:hover:text-gray-200 transition-colors group">
                                                <i className={`${iconClass} mr-2 text-ink-muted group-hover:text-brand-500 transition-colors`}></i>
                                                <span className="font-mono">@{s.username}</span>
                                            </a>
                                        );
                                    })
                                ) : (
                                    instagram && (
                                        <a href={`https://instagram.com/${instagram.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center text-ink-base dark:text-gray-405 hover:text-ink-dark dark:hover:text-gray-200 transition-colors group">
                                            <i className="ph ph-instagram-logo mr-2 text-ink-muted group-hover:text-brand-500 transition-colors"></i>
                                            <span className="font-mono">@{instagram.replace(/^@/, '')}</span>
                                        </a>
                                    )
                                )}
                             </div>
                        </div>
                    )}
                 </aside>

                {/* Main Content conditionally rendered */}
                <div className="flex-1 flex flex-col min-w-0 relative">
                    
                    {activeTab === 'items' && <SellerItemsTab sellerId={sellerId} />}
                    {activeTab === 'about' && <SellerAboutTab bio={bio} name={name} />}
                    {activeTab === 'policies' && <SellerPoliciesTab shipping={shipping} returns={returns} />}
                    {activeTab === 'ratings' && <SellerReviewsTab sellerId={sellerId} openInfoModal={openInfoModal} isStoreVerified={verified} />}

                </div>
            </div>
          )}
      </main>

      <InfoModal 
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
        title={infoModalConfig.title}
        description={infoModalConfig.description}
        icon={infoModalConfig.icon}
        iconColorClass={infoModalConfig.iconColorClass}
      />

      <Footer />
    </div>
  );
}
