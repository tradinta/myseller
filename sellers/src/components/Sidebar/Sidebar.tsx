'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';
import { authClient } from '@/lib/auth-client';

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const { data: activeOrg, isPending: isOrgPending } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);

  const isOrdersActive = pathname.startsWith('/orders');
  const isShipmentsActive = pathname.startsWith('/shipments');
  const isFinanceActive = pathname.startsWith('/wallet') || pathname.startsWith('/transactions') || pathname.startsWith('/statements') || pathname.startsWith('/refunds');
  const isStoreActive = pathname.startsWith('/store');

  // Sidebar collapsible state management
  const [sidebarState, setSidebarState] = useState<'expanded' | 'icons' | 'collapsed'>('expanded');
  const [isMobile, setIsMobile] = useState(false);

  // Dynamic counts state
  const [ordersCount, setOrdersCount] = useState<number | null>(null);
  const [reviewsCount, setReviewsCount] = useState<number | null>(null);
  const [messagesCount, setMessagesCount] = useState<number | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  const formatBadge = (num: number): string | number => {
    if (num > 999) return '999+';
    return num;
  };

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarState('collapsed');
      } else {
        const saved = localStorage.getItem('sidebar-state') as 'expanded' | 'icons' | 'collapsed';
        if (saved && saved !== 'collapsed') {
          setSidebarState(saved);
        } else {
          setSidebarState('expanded');
        }
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleToggleState = (newState: 'expanded' | 'icons' | 'collapsed') => {
    setSidebarState(newState);
    if (window.innerWidth >= 768) {
      localStorage.setItem('sidebar-state', newState);
    }
  };

  useEffect(() => {
    if (!currentOrg?.id) return;

    const fetchCounts = async () => {
      try {
        // Orders Count
        const ordersRes = await fetch(`${API_URL}/orders/seller-orders?orgId=${currentOrg.id}`);
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          if (Array.isArray(ordersData)) {
            setOrdersCount(ordersData.length);
          }
        }

        // Reviews Count
        const reviewsRes = await fetch(`${API_URL}/organizations/details/${currentOrg.id}/reviews`);
        if (reviewsRes.ok) {
          const reviewsData = await reviewsRes.json();
          if (Array.isArray(reviewsData)) {
            setReviewsCount(reviewsData.length);
          }
        }

        // Messages/Conversations Count
        const messagesRes = await fetch(`${API_URL}/chat/conversations?orgId=${currentOrg.id}`);
        if (messagesRes.ok) {
          const messagesData = await messagesRes.json();
          if (Array.isArray(messagesData)) {
            setMessagesCount(messagesData.length);
          }
        }
      } catch (err) {
        // Handle temporary connection errors silently while API is restarting
      }
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 15000);
    return () => clearInterval(interval);
  }, [currentOrg?.id, API_URL]);

  // Profile Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'security'>('details');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('Sarah Miller');
  const [email, setEmail] = useState('sarah.m@myseller.co');
  const [bio, setBio] = useState('Store owner and product curator. Managing core collections and platform events.');

  // Sync with real session details
  useEffect(() => {
    if (session?.user) {
      if (session.user.name) setName(session.user.name);
      if (session.user.email) setEmail(session.user.email);
    }
  }, [session]);
  const [is2FAEnabled, setIs2FAEnabled] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    setToastMessage('Account details updated successfully.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleUpdate2FA = (checked: boolean) => {
    setIs2FAEnabled(checked);
    setToastMessage(checked ? 'Two-factor authentication enabled.' : 'Two-factor authentication disabled.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword !== confirmPassword) {
      alert('Passwords do not match or are empty.');
      return;
    }
    setToastMessage('Password updated successfully.');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <>
      {isMobile && sidebarState === 'expanded' && (
        <div 
          className={styles.sidebarOverlay} 
          onClick={() => handleToggleState('collapsed')}
        />
      )}

      {sidebarState === 'collapsed' && (
        <button
          type="button"
          onClick={() => handleToggleState('expanded')}
          className={styles.floatingExpandBtn}
          title="Expand Sidebar"
        >
          <i className="ph ph-caret-double-right"></i>
        </button>
      )}

      <aside className={`${styles.sidebar} ${sidebarState === 'icons' ? styles.sidebarIcons : sidebarState === 'collapsed' ? styles.sidebarCollapsed : ''}`}>
        <div className={styles.header}>
          <div className={styles.logoIcon}>
            <i className="ph ph-hexagon"></i>
          </div>
          <span className={styles.logoText}>MySeller</span>
        </div>

        <div className={styles.navContainer}>
          <div>
            <div className={styles.navSectionTitle}>
              {sidebarState === 'icons' ? 'O' : 'Operations'}
            </div>
            <Link href="/sophia" className={`${styles.navItem} ${pathname.startsWith('/sophia') ? styles.navItemActive : ''}`}>
              <i className={`ph-fill ph-sparkle text-purple-500 animate-pulse-glow ${styles.navIcon}`}></i>
              <span>Sophia AI</span>
            </Link>
            <Link href="/orders" className={`${styles.navItem} ${isOrdersActive ? styles.navItemActive : ''}`}>
              <i className={`ph ph-shopping-cart ${styles.navIcon}`}></i>
              <span>Orders</span>
              {ordersCount !== null && (
                <span className={`${sidebarState === 'icons' ? styles.badgeFloating : styles.badge} ${isOrdersActive ? styles.badgeActive : ''}`}>
                  {formatBadge(ordersCount)}
                </span>
              )}
            </Link>
            <Link href="/shipments" className={`${styles.navItem} ${isShipmentsActive ? styles.navItemActive : ''}`}>
              <i className={`ph ph-package ${styles.navIcon}`}></i>
              <span>Shipments</span>
            </Link>
            <Link href="/inventory" className={`${styles.navItem} ${pathname.startsWith('/inventory') ? styles.navItemActive : ''}`}>
              <i className={`ph ph-clipboard-text ${styles.navIcon}`}></i>
              <span>Inventory</span>
            </Link>
          </div>

          <div className={styles.navGroup}>
            <div className={styles.navSectionTitle}>
              {sidebarState === 'icons' ? 'F' : 'Finance'}
            </div>
            <div>
              <button className={`${styles.navItem} pointer-events-none ${isFinanceActive ? styles.navItemActive : ''}`} style={{ width: '100%', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-primary)' }}>
                  <i className={`ph-fill ph-wallet ${styles.navIcon}`} style={{ color: 'var(--brand-500)' }}></i>
                  <span>Finance</span>
                </div>
                <i className="ph ph-caret-down" style={{ fontSize: 10, transform: 'rotate(180deg)' }}></i>
              </button>
              <div className={styles.subItemsList}>
                <div style={{ position: 'absolute', left: '1rem', top: '0.375rem', bottom: '0.375rem', width: '1px', backgroundColor: 'var(--border-color)' }}></div>
                
                <div style={{ 
                  position: 'absolute', left: '15px', width: '3px', height: '12px', backgroundColor: 'var(--brand-500)', 
                  borderTopRightRadius: '2px', borderBottomRightRadius: '2px', zIndex: 10,
                  top: pathname.startsWith('/wallet') ? '14px' : pathname.startsWith('/transactions') ? '42px' : pathname.startsWith('/statements') ? '70px' : pathname.startsWith('/refunds') ? '98px' : '-20px',
                  transition: 'top 0.2s ease-in-out'
                }}></div>

                <Link href="/wallet" className={`${styles.navSubItem} ${pathname.startsWith('/wallet') ? styles.navSubItemActive : ''}`}>
                  <i className={`ph ph-cardholder ${styles.navSubIcon}`}></i>
                  <span>Wallet & Payouts</span>
                  <span style={{ marginLeft: '0.5rem', backgroundColor: pathname.startsWith('/wallet') ? 'var(--brand-100)' : 'var(--card-bg)', color: pathname.startsWith('/wallet') ? 'var(--brand-700)' : 'var(--text-muted)', fontSize: '9px', padding: '0.125rem 0.25rem', borderRadius: '2px', border: `1px solid ${pathname.startsWith('/wallet') ? 'transparent' : 'var(--border-color)'}` }}>1</span>
                </Link>
                <Link href="/transactions" className={`${styles.navSubItem} ${pathname.startsWith('/transactions') ? styles.navSubItemActive : ''}`}>
                  <i className={`ph ph-receipt ${styles.navSubIcon}`}></i>
                  <span>Transactions</span>
                </Link>
                <Link href="/statements" className={`${styles.navSubItem} ${pathname.startsWith('/statements') ? styles.navSubItemActive : ''}`}>
                  <i className={`ph ph-file-text ${styles.navSubIcon}`}></i>
                  <span>Statements</span>
                </Link>
                <Link href="/refunds" className={`${styles.navSubItem} ${pathname.startsWith('/refunds') ? styles.navSubItemActive : ''}`}>
                  <i className={`ph ph-arrow-counter-clockwise ${styles.navSubIcon}`}></i>
                  <span>Refunds</span>
                </Link>
              </div>
            </div>
          </div>

          <div className={styles.navGroup}>
            <div className={styles.navSectionTitle}>
              {sidebarState === 'icons' ? 'C' : 'Configuration'}
            </div>
            <Link href="/marketing" className={`${styles.navItem} ${pathname.startsWith('/marketing') ? styles.navItemActive : ''}`}>
              <i className={`ph ph-megaphone ${styles.navIcon}`}></i>
              <span>Marketing</span>
            </Link>

            <div style={{ marginTop: '0.25rem' }}>
              {isOrgPending ? (
                <div className={`${styles.navItem} pointer-events-none`}>
                  <div className="w-4 h-4 bg-gray-800 animate-pulse rounded-xs mr-2 shrink-0"></div>
                  <div className="h-3 w-16 bg-gray-800 animate-pulse rounded-sm"></div>
                </div>
              ) : (
                <>
                  <button className={`${styles.navItem} pointer-events-none ${isStoreActive ? styles.navItemActive : ''}`} style={{ width: '100%', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-primary)' }}>
                      {currentOrg?.logo ? (
                        <img 
                          src={currentOrg.logo} 
                          className="w-4.5 h-4.5 rounded-xs object-cover mr-2 shrink-0 border border-[#282D29]" 
                          alt={currentOrg.name} 
                        />
                      ) : (
                        <i className={`ph-fill ph-storefront ${styles.navIcon}`} style={{ color: 'var(--brand-500)' }}></i>
                      )}
                      <span className="truncate max-w-[130px] font-semibold" style={{ marginLeft: currentOrg?.logo ? '0' : '0.25rem' }}>{currentOrg?.name || 'Storefront'}</span>
                    </div>
                    <i className="ph ph-caret-down" style={{ fontSize: 10, transform: 'rotate(180deg)' }}></i>
                  </button>

                  <div className={styles.subItemsList}>
                    <div style={{ position: 'absolute', left: '1rem', top: '0.375rem', bottom: '0.375rem', width: '1px', backgroundColor: 'var(--border-color)' }}></div>
                    
                    <div style={{ 
                      position: 'absolute', left: '15px', width: '3px', height: '12px', backgroundColor: 'var(--brand-500)', 
                      borderTopRightRadius: '2px', borderBottomRightRadius: '2px', zIndex: 10,
                      top: (pathname.startsWith('/store') && !pathname.startsWith('/store/members') && !pathname.startsWith('/store/reviews') && !pathname.startsWith('/store/messages')) ? '14px' : 
                           pathname.startsWith('/store/members') ? '38px' : 
                           pathname.startsWith('/store/reviews') ? '62px' : 
                           pathname.startsWith('/store/messages') ? '86px' : '-20px',
                      transition: 'top 0.2s ease-in-out'
                    }}></div>

                    <Link href="/store" className={`${styles.navSubItem} ${(pathname === '/store' || (pathname.startsWith('/store') && !pathname.startsWith('/store/members') && !pathname.startsWith('/store/reviews') && !pathname.startsWith('/store/messages'))) ? styles.navSubItemActive : ''}`}>
                      <i className={`ph ph-house-line ${styles.navSubIcon}`}></i>
                      <span>Home</span>
                    </Link>
                    <Link href="/store/members" className={`${styles.navSubItem} ${pathname.startsWith('/store/members') ? styles.navSubItemActive : ''}`}>
                      <i className={`ph ph-users ${styles.navSubIcon}`}></i>
                      <span>Members</span>
                    </Link>
                    <Link href="/store/reviews" className={`${styles.navSubItem} ${pathname.startsWith('/store/reviews') ? styles.navSubItemActive : ''}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <i className={`ph ph-star ${styles.navSubIcon}`} style={{ marginRight: '0.5rem' }}></i>
                        <span>Reviews</span>
                      </div>
                      {reviewsCount !== null && (
                        <span className={sidebarState === 'icons' ? styles.badgeFloating : ''} style={{ marginRight: sidebarState === 'icons' ? '0' : '0.25rem', backgroundColor: pathname.startsWith('/store/reviews') ? 'var(--brand-100)' : 'var(--card-bg)', color: pathname.startsWith('/store/reviews') ? 'var(--brand-700)' : 'var(--text-muted)', fontSize: '9px', padding: '0.125rem 0.25rem', borderRadius: '2px', border: `1px solid ${pathname.startsWith('/store/reviews') ? 'transparent' : 'var(--border-color)'}`, fontFamily: 'JetBrains Mono, monospace' }}>
                          {formatBadge(reviewsCount)}
                        </span>
                      )}
                    </Link>
                    <Link href="/store/messages" className={`${styles.navSubItem} ${pathname.startsWith('/store/messages') ? styles.navSubItemActive : ''}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <i className={`ph ph-chat-circle-text ${styles.navSubIcon}`} style={{ marginRight: '0.5rem' }}></i>
                        <span>Messages</span>
                      </div>
                      {messagesCount !== null && (
                        <span className={sidebarState === 'icons' ? styles.badgeFloating : ''} style={{ marginRight: sidebarState === 'icons' ? '0' : '0.25rem', backgroundColor: pathname.startsWith('/store/messages') ? 'var(--brand-100)' : 'var(--card-bg)', color: pathname.startsWith('/store/messages') ? 'var(--brand-700)' : 'var(--text-muted)', fontSize: '9px', padding: '0.125rem 0.25rem', borderRadius: '2px', border: `1px solid ${pathname.startsWith('/store/messages') ? 'transparent' : 'var(--border-color)'}`, fontFamily: 'JetBrains Mono, monospace' }}>
                          {formatBadge(messagesCount)}
                        </span>
                      )}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>

          <div style={{ marginTop: '0.75rem' }}>
            <div className={styles.navSectionTitle}>
              {sidebarState === 'icons' ? 'I' : 'Intelligence'}
            </div>
            <Link href="/analytics" className={`${styles.navItem} ${pathname.startsWith('/analytics') ? styles.navItemActive : ''}`}>
              <i className={`ph ph-chart-bar ${styles.navIcon}`}></i>
              <span>Analytics</span>
            </Link>
            <Link href="/support" className={`${styles.navItem} ${pathname.startsWith('/support') ? styles.navItemActive : ''}`}>
              <i className={`ph ph-chats-teardrop ${styles.navIcon}`}></i>
              <span>Support</span>
            </Link>
          </div>
        </div>

        {/* Collapse Toggle Buttons at the bottom */}
        <div className={styles.collapseContainer}>
          {sidebarState === 'expanded' ? (
            <div className={styles.collapseActions}>
              <button 
                type="button" 
                onClick={() => handleToggleState('icons')} 
                className={styles.collapseBtn}
                title="Collapse to icons"
              >
                <i className="ph ph-caret-double-left"></i>
                <span>Collapse Sidebar</span>
              </button>
              <button 
                type="button" 
                onClick={() => handleToggleState('collapsed')} 
                className={styles.hideBtn}
                title="Hide completely"
              >
                <i className="ph ph-eye-slash"></i>
              </button>
            </div>
          ) : sidebarState === 'icons' ? (
            <div className={styles.collapseActionsIcons}>
              <button 
                type="button" 
                onClick={() => handleToggleState('expanded')} 
                className={styles.collapseBtnIcon}
                title="Expand sidebar"
              >
                <i className="ph ph-caret-double-right"></i>
              </button>
              <button 
                type="button" 
                onClick={() => handleToggleState('collapsed')} 
                className={styles.hideBtnIcon}
                title="Hide completely"
              >
                <i className="ph ph-eye-slash"></i>
              </button>
            </div>
          ) : null}
        </div>

        {/* Profile Bottom Section */}
        <div className={styles.profileSection} onClick={() => setIsModalOpen(true)}>
          <div className={styles.profileAvatar}>
            <img src={`https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`} alt={name} />
            <div className={styles.profileStatus}></div>
          </div>
          <div className={styles.profileInfo}>
            <div className={styles.profileName}>{name}</div>
            <div className={styles.profileRole}>Owner</div>
          </div>
          <div className={styles.profileClickIndicator} title="View Account Details">
            <i className="ph ph-caret-right" style={{ fontSize: 11 }}></i>
          </div>
        </div>
      </aside>

      {/* Profile Details & Security Modal */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>User Account Profile</h2>
              <button className={styles.closeButton} onClick={() => setIsModalOpen(false)}>
                <i className="ph ph-x" style={{ fontSize: 16 }}></i>
              </button>
            </div>

            <div className={styles.modalTabs}>
              <button 
                className={`${styles.modalTabButton} ${activeTab === 'details' ? styles.modalTabActive : ''}`}
                onClick={() => setActiveTab('details')}
              >
                Account Details
              </button>
              <button 
                className={`${styles.modalTabButton} ${activeTab === 'security' ? styles.modalTabActive : ''}`}
                onClick={() => setActiveTab('security')}
              >
                Security Settings
              </button>
            </div>

            <div className={styles.modalBody}>
              {toastMessage && (
                <div className={styles.toastSuccess}>
                  <i className="ph-fill ph-check-circle" style={{ fontSize: 16 }}></i>
                  <span>{toastMessage}</span>
                </div>
              )}

              {activeTab === 'details' ? (
                <form onSubmit={handleSaveDetails}>
                  <div className={styles.formGroup} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div className={styles.profileAvatar} style={{ width: '4rem', height: '4rem' }}>
                      <img src={`https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`} alt={name} style={{ border: '2px solid var(--brand-500)' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '0.125rem' }}>Account Owner &bull; Joined Oct 2024</div>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Display Name</label>
                      <input 
                        type="text" 
                        value={name} 
                        onChange={(e) => setName(e.target.value)} 
                        className={styles.formInput} 
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Email Address</label>
                      <input 
                        type="email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        className={styles.formInput} 
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Bio & Description</label>
                    <textarea 
                      value={bio} 
                      onChange={(e) => setBio(e.target.value)} 
                      className={styles.formTextarea}
                    />
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>System Role</label>
                      <input 
                        type="text" 
                        value="Owner" 
                        className={styles.formInput} 
                        disabled 
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Status</label>
                      <input 
                        type="text" 
                        value="Active" 
                        className={styles.formInput} 
                        disabled 
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                    <button type="submit" className={styles.modalBtnPrimary}>
                      Save Account Details
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  {/* 2FA Toggle */}
                  <div className={styles.securitySettingItem}>
                    <div className={styles.securitySettingInfo}>
                      <span className={styles.securitySettingTitle}>Two-Factor Authentication (2FA)</span>
                      <span className={styles.securitySettingDesc}>Add an extra layer of security to your seller account.</span>
                    </div>
                    <label className={styles.switchToggle}>
                      <input 
                        type="checkbox" 
                        checked={is2FAEnabled} 
                        onChange={(e) => handleUpdate2FA(e.target.checked)} 
                      />
                      <span className={styles.switchSlider}></span>
                    </label>
                  </div>

                  {/* Active Sessions */}
                  <div className={styles.securitySettingItem} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div className={styles.securitySettingInfo}>
                      <span className={styles.securitySettingTitle}>Current Active Session</span>
                      <span className={styles.securitySettingDesc}>The device you are currently using to access the seller dashboard.</span>
                    </div>
                    <div className={styles.sessionItem}>
                      <div className={styles.sessionDetails}>
                        <span className={styles.sessionTitle}>Chrome on Windows 11 (PC)</span>
                        <span className={styles.sessionMeta}>IP Address: 198.51.100.42 &bull; Portland, OR</span>
                      </div>
                      <span className={styles.sessionBadge}>Current</span>
                    </div>
                  </div>

                  {/* Change Password Form */}
                  <form onSubmit={handleChangePassword} style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem', marginTop: 0 }}>Update Password</h3>
                    
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Current Password</label>
                      <input 
                        type="password" 
                        value={currentPassword} 
                        onChange={(e) => setCurrentPassword(e.target.value)} 
                        className={styles.formInput} 
                        required
                        placeholder="••••••••"
                      />
                    </div>

                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>New Password</label>
                        <input 
                          type="password" 
                          value={newPassword} 
                          onChange={(e) => setNewPassword(e.target.value)} 
                          className={styles.formInput} 
                          required
                          placeholder="••••••••"
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Confirm New Password</label>
                        <input 
                          type="password" 
                          value={confirmPassword} 
                          onChange={(e) => setConfirmPassword(e.target.value)} 
                          className={styles.formInput} 
                          required
                          placeholder="••••••••"
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                      <button type="submit" className={styles.modalBtnPrimary}>
                        Change Password
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            <div className={styles.modalFooter} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <button 
                type="button"
                className="bg-transparent border border-red-950/40 text-red-400/90 hover:bg-red-950/20 hover:border-red-900/50 hover:text-red-400 px-4 py-2 rounded-xs text-[12px] font-medium transition-colors cursor-pointer btn-press"
                onClick={async () => {
                  await authClient.signOut();
                  window.location.reload();
                }}
              >
                Sign Out
              </button>
              <button className={styles.modalBtnSecondary} onClick={() => setIsModalOpen(false)}>
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
