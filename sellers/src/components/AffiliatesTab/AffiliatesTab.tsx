'use client';

import React, { useState, useEffect } from 'react';
import styles from './AffiliatesTab.module.css';
import { authClient } from '@/lib/auth-client';

interface Promotion {
  id: string;
  code: string;
  type: string;
  discountType: string;
  discountValue: number | string;
  payoutType: string;
  payoutValue: number | string;
  usesCount: number;
  totalRevenue: number | string;
  totalPayout: number | string;
  status: string;
  influencerId: string | null;
  influencer?: {
    id: string;
    username: string;
    bio?: string;
    user?: {
      name: string;
      image?: string;
    };
  } | null;
}

export default function AffiliatesTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id || '';

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'voided'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch API Base URL
  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };

  // Fetch promotions linked to influencers
  const fetchAffiliates = async () => {
    if (!orgId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${getApiUrl()}/marketing/promotions?orgId=${orgId}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        // Filter only promotions linked to an influencer profile
        const influencerPromos = data.filter((p: Promotion) => p.influencerId !== null);
        setPromotions(influencerPromos);
      }
    } catch (err) {
      console.error('Failed to fetch affiliates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAffiliates();
  }, [orgId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Copy Code
  const copyCode = (e: React.MouseEvent, id: string, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
    showToast(`Copied code: ${text}`);
  };

  // Void Promotion Code (Void Partnership)
  const handleVoidCode = async (promoId: string, code: string) => {
    try {
      const res = await fetch(`${getApiUrl()}/marketing/promotions/${promoId}/void`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        showToast(`Promo code ${code} voided. Partnership deactivated.`);
        fetchAffiliates();
      } else {
        showToast('Failed to void promotion code.');
      }
    } catch (err) {
      showToast('Network error voiding code.');
    }
  };

  // Calculate Metrics
  const activeAffiliates = promotions.filter(p => p.status === 'ACTIVE');
  const totalSales = promotions.reduce((sum, p) => sum + Number(p.totalRevenue || 0), 0);
  const totalEarned = promotions.reduce((sum, p) => sum + Number(p.totalPayout || 0), 0);
  const activeCreatorsCount = activeAffiliates.length;

  // Filtered List
  const filteredPromotions = promotions.filter(p => {
    // 1. Tab filter
    if (activeFilter === 'active' && p.status !== 'ACTIVE') return false;
    if (activeFilter === 'voided' && p.status === 'ACTIVE') return false;

    // 2. Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const influencerName = p.influencer?.user?.name?.toLowerCase() || '';
      const username = p.influencer?.username?.toLowerCase() || '';
      const code = p.code.toLowerCase();
      return influencerName.includes(query) || username.includes(query) || code.includes(query);
    }

    return true;
  });

  return (
    <div className={styles.container}>
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#121413] border border-[#7A8C74] text-white px-4 py-3 rounded-sm text-[12px] flex items-center gap-2 shadow-lg shadow-black/20 animate-slideIn">
          <i className="ph ph-info text-[#7A8C74]"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        {/* Metrics Grid */}
        <div className={styles.gridCards}>
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Affiliate Sales</span>
              <i className="ph ph-handshake" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-32 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>Kes {totalSales.toLocaleString('en-KE')}</span>
              )}
            </div>
            <div className={`${styles.metricSub} ${styles.metricSubBrand}`}>
              Gross checkout value driven
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Commissions Accrued</span>
              <i className="ph ph-coins" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-24 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>Kes {totalEarned.toLocaleString('en-KE')}</span>
              )}
            </div>
            <div className={styles.metricSub}>Life-to-date creator payout splits</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Active Partnerships</span>
              <i className="ph ph-users-three" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-12 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>{activeCreatorsCount}</span>
              )}
            </div>
            <div className={styles.metricSub}>Out of {promotions.length} total creators</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Est. Referral Clicks</span>
              <i className="ph ph-trend-up" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>
                  {promotions.reduce((sum, p) => sum + (p.usesCount * 8 + 3), 0)}
                </span>
              )}
            </div>
            <div className={styles.metricSub}>Estimated redirect engagement</div>
          </div>
        </div>

        {/* Table Section */}
        <div className={styles.tableSection}>
          
          <div className={styles.tableToolbar}>
            <div className={styles.tabs}>
              <button 
                onClick={() => setActiveFilter('all')} 
                className={`${styles.tabBtn} ${activeFilter === 'all' ? styles.tabActive : ''}`}
              >
                All Creators
              </button>
              <button 
                onClick={() => setActiveFilter('active')} 
                className={`${styles.tabBtn} ${activeFilter === 'active' ? styles.tabActive : ''}`}
              >
                Active
              </button>
              <button 
                onClick={() => setActiveFilter('voided')} 
                className={`${styles.tabBtn} ${activeFilter === 'voided' ? styles.tabActive : ''}`}
              >
                Voided / Expired
              </button>
            </div>

            <div className={styles.toolbarRight}>
              <div className={styles.searchWrapper}>
                <i className={`ph ph-magnifying-glass ${styles.searchIcon}`}></i>
                <input 
                  type="text" 
                  placeholder="Search creators..." 
                  className={styles.searchInput} 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className={styles.tableScroll}>
            {(!isLoading && filteredPromotions.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#8A8681]">
                <i className="ph ph-users-three text-3xl mb-2 opacity-55"></i>
                <p>No creator codes found under current selection.</p>
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}></th>
                    <th>Creator & Handle</th>
                    <th>Promo Code</th>
                    <th>Structure</th>
                    <th className={styles.textRight}>Uses</th>
                    <th className={styles.textRight}>Total Sales</th>
                    <th className={styles.textRight}>Earned Commission</th>
                    <th>Status</th>
                    <th style={{ width: '120px', textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={`skeleton-${i}`} className={styles.tableRow}>
                        <td style={{ textAlign: 'center' }}>
                          <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm mx-auto"></div>
                        </td>
                        <td>
                          <div className={styles.creatorCell}>
                            <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-800 animate-pulse mr-2.5"></div>
                            <div className={styles.creatorInfo}>
                              <div className="h-3.5 w-24 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm mb-1"></div>
                              <div className="h-3 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="h-6 w-20 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                        </td>
                        <td>
                          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                        </td>
                        <td className={styles.textRight}>
                          <div className="h-4 w-8 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                        </td>
                        <td className={styles.textRight}>
                          <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                        </td>
                        <td className={styles.textRight}>
                          <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                        </td>
                        <td>
                          <div className="h-5 w-14 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div className="h-7 w-20 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm mx-auto"></div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    filteredPromotions.map((p, idx) => {
                      const avatarFallback = `https://api.dicebear.com/7.x/adventurer/svg?seed=${p.influencer?.username || p.id}`;
                      const isMockImage = !p.influencer?.user?.image || 
                                          p.influencer.user.image.includes('images.unsplash.com') || 
                                          p.influencer.user.image.includes('pravatar.cc') || 
                                          p.influencer.user.image.includes('placeholder');
                      const avatarUrl = isMockImage ? avatarFallback : p.influencer?.user?.image;
                      const displayName = p.influencer?.user?.name || `Partner #${idx + 1}`;
                      const handleStr = `@${p.influencer?.username}`;

                      return (
                        <tr key={p.id} className={styles.tableRow}>
                          <td style={{ textAlign: 'center' }}>
                            <span className="text-[#8A8681] text-[11px] font-mono">#{idx + 1}</span>
                          </td>
                          <td>
                            <div className={styles.creatorCell}>
                              <div className={styles.avatarWrap}>
                                <img src={avatarUrl} alt={displayName} className={styles.avatarImg} />
                              </div>
                              <div className={styles.creatorInfo}>
                                <div className={styles.creatorName}>{displayName}</div>
                                <div className={styles.creatorHandle}>{handleStr}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={styles.codeBadge} onClick={(e) => copyCode(e, p.id, p.code)}>
                              {p.code}
                              <button className={`${styles.codeCopyBtn} ${copiedCodeId === p.id ? styles.copySuccess : ''}`}>
                                <i className={copiedCodeId === p.id ? "ph-fill ph-check-circle" : "ph ph-copy"} style={{ fontSize: 13 }}></i>
                              </button>
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>
                              {p.payoutType === 'PERCENTAGE' ? `${p.payoutValue}% Rev Share` : `Kes ${Number(p.payoutValue).toLocaleString('en-KE')} Flat per Sale`}
                            </span>
                          </td>
                          <td className={`${styles.mono} ${styles.textRight}`}>{p.usesCount}</td>
                          <td className={`${styles.mono} ${styles.textRight} font-medium`}>Kes {Number(p.totalRevenue || 0).toLocaleString('en-KE')}</td>
                          <td className={`${styles.mono} ${styles.textRight} font-medium`}>Kes {Number(p.totalPayout || 0).toLocaleString('en-KE')}</td>
                          <td>
                            <span className={`${styles.statusText} ${p.status === 'ACTIVE' ? styles.statusActive : styles.statusSuspended}`} style={{ fontSize: 12 }}>
                              {p.status === 'ACTIVE' ? 'Active' : 'Voided'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {p.status === 'ACTIVE' ? (
                              <button 
                                onClick={() => handleVoidCode(p.id, p.code)}
                                className="px-2.5 py-1.5 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 font-bold rounded-sm transition-colors text-[11px] cursor-pointer btn-press"
                                title="Void Code & Partnership"
                              >
                                Void Code
                              </button>
                            ) : (
                              <span className="text-[10px] uppercase font-bold text-[#8A8681] dark:text-[#626864]">Partnership Voided</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          <div className={styles.tableFooter}>
            <div className={styles.footerText}>
              <i className="ph ph-info" style={{ marginRight: 6, fontSize: 14 }}></i> Commission payouts are computed automatically and disbursed on the 1st of every month.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
