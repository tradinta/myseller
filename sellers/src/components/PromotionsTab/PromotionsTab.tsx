'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './PromotionsTab.module.css';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';
import PromoWizard from './PromoWizard';

interface Promotion {
  id: string;
  type: 'Code' | 'Auto' | 'BOGO' | 'Platform';
  title: string;
  subtitle: string;
  badge: string;
  status: 'Active' | 'Scheduled' | 'Paused' | 'Expired';
  uses: number;
  revenue: number;
  discountGiven: number;
  convLift: number;
  duration: string;
  startDate: string;
  endDate: string;
  iconClass: string;
  phIcon: string;
  copyText?: string;
}




export default function PromotionsTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id || '';

  const [promos, setPromos] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Catalog products for selection
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);

  // Navigation & Filter tabs
  const [activeTab, setActiveTab] = useState<'active' | 'scheduled' | 'expired'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [isTypePopoverOpen, setIsTypePopoverOpen] = useState(false);

  // Overlay modal states
  const [createModalType, setCreateModalType] = useState<'Code' | 'Auto' | 'BOGO' | null>(null);
  const [selectedPerformanceDoc, setSelectedPerformanceDoc] = useState<Promotion | null>(null);
  const [isOptinModalOpen, setIsOptinModalOpen] = useState(false);
  const [collabOptedIn, setCollabOptedIn] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'loading' } | null>(null);
  const [confirmActionPromo, setConfirmActionPromo] = useState<Promotion | null>(null);
  const [confirmActionType, setConfirmActionType] = useState<'pause' | 'resume' | 'void' | null>(null);
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);

  // Form states for new promotions
  const [formTitle, setFormTitle] = useState('');
  const [formBadge, setFormBadge] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('Applies storewide');
  const [formVal, setFormVal] = useState('15');
  const [formAppliesTo, setFormAppliesTo] = useState('all');
  const [formStart, setFormStart] = useState('2026-07-16');
  const [formEnd, setFormEnd] = useState('');

  // Additional Form States
  const [audienceType, setAudienceType] = useState<'general' | 'influencer'>('general');
  const [influencerUsername, setInfluencerUsername] = useState('');
  const [payoutType, setPayoutType] = useState<'FLAT' | 'PERCENTAGE'>('FLAT');
  const [payoutValue, setPayoutValue] = useState('2.50');
  const [scopeType, setScopeType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FLAT'>('PERCENTAGE');

  // Row dropdown
  const [rowMenuOpenId, setRowMenuOpenId] = useState<string | null>(null);

  const typeFilterRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const fetchBackendPromotions = async () => {
    if (!orgId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/api/marketing/promotions?orgId=${orgId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        const mapped = data.map((p: any) => ({
          id: p.id,
          type: (p.type === 'CODE' ? 'Code' : p.type === 'AUTO' ? 'Auto' : 'BOGO') as 'Code' | 'Auto' | 'BOGO' | 'Platform',
          title: p.code,
          subtitle: p.influencer 
            ? `Affiliated with @${p.influencer.username}` 
            : p.scope === 'SPECIFIC' 
              ? `Applies to specific products` 
              : `Applies storewide`,
          badge: p.discountType === 'PERCENTAGE' ? `${p.discountValue}% Off` : `Kes ${p.discountValue} Off`,
          status: (p.status === 'ACTIVE' ? 'Active' : p.status === 'PAUSED' ? 'Paused' : 'Expired') as 'Active' | 'Scheduled' | 'Paused' | 'Expired',
          uses: p.usesCount,
          revenue: Number(p.totalRevenue),
          discountGiven: Number(p.totalPayout),
          convLift: 1.8,
          duration: p.endDate ? `${new Date(p.startDate).toLocaleDateString()} - ${new Date(p.endDate).toLocaleDateString()}` : 'Ongoing',
          startDate: p.startDate,
          endDate: p.endDate || '',
          iconClass: p.type === 'CODE' ? styles.iconCode : p.type === 'AUTO' ? styles.iconAuto : styles.iconBogo,
          phIcon: p.type === 'CODE' ? 'ph-fill ph-tag' : p.type === 'AUTO' ? 'ph-fill ph-lightning' : 'ph-fill ph-shopping-bag',
          copyText: p.type === 'CODE' ? p.code : undefined
        }));
        setPromos(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch promotions from backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      fetchBackendPromotions();
      // Fetch products to discount
      fetch(`http://localhost:3001/api/products`)
        .then(res => res.json())
        .then(data => {
          const orgProducts = Array.isArray(data) ? data.filter((p: any) => p.organizationId === orgId) : [];
          setCatalogProducts(orgProducts);
        })
        .catch(err => console.error(err));
    }
  }, [orgId]);

  useEffect(() => {
    const storedCollab = localStorage.getItem('myseller_collab_optedin');
    if (storedCollab) {
      setCollabOptedIn(JSON.parse(storedCollab));
    }
  }, []);

  // Listen to Topbar actions
  useEffect(() => {
    const handleOpenModal = (e: Event) => {
      const customEvent = e as CustomEvent;
      const type = customEvent.detail as 'Code' | 'Auto' | 'BOGO';
      setCreateModalType(type);
      
      // Seed default titles depending on types
      if (type === 'Code') {
        setFormTitle('SUMMER15');
        setFormBadge('15% Off Storewide');
        setFormSubtitle('Applies to all products');
      } else if (type === 'Auto') {
        setFormTitle('Automatic Free Shipping');
        setFormBadge('Free Shipping > $50');
        setFormSubtitle('Applies automatically in cart');
      } else if (type === 'BOGO') {
        setFormTitle('Buy 1 Get 1 Shirts');
        setFormBadge('Buy 1 Get 1 50% Off');
        setFormSubtitle('Applies to category: Clothing');
      }
    };
    window.addEventListener('open-create-promo-modal', handleOpenModal);
    return () => window.removeEventListener('open-create-promo-modal', handleOpenModal);
  }, []);

  // Outside click listener for popovers
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isTypePopoverOpen && typeFilterRef.current && !typeFilterRef.current.contains(target)) {
        setIsTypePopoverOpen(false);
      }
      if (rowMenuOpenId && rowRefs.current[rowMenuOpenId] && !rowRefs.current[rowMenuOpenId]?.contains(target)) {
        setRowMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isTypePopoverOpen, rowMenuOpenId]);

  const savePromos = (updated: Promotion[]) => {
    setPromos(updated);
    localStorage.setItem('myseller_promotions', JSON.stringify(updated));
  };

  const triggerToast = (message: string, type: 'success' | 'loading' = 'success', duration = 3000) => {
    setToast({ message, type });
    if (type === 'success') {
      setTimeout(() => setToast(null), duration);
    }
  };

  const copyCode = (e: React.MouseEvent, id: string, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    triggerToast(`Copied discount code ${text}`, 'success');
  };

  const getElapsedTimeLabel = (startDateStr: string) => {
    if (!startDateStr) return '0 mins';
    const start = new Date(startDateStr);
    const now = new Date();
    const diffMs = now.getTime() - start.getTime();
    if (diffMs < 0) return 'Not started yet';
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 60) return `${diffMins} min${diffMins !== 1 ? 's' : ''}`;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
  };

  const handleStatusToggle = (promoId: string, currentStatus: string) => {
    const promo = promos.find(p => p.id === promoId);
    if (!promo) return;
    setRowMenuOpenId(null);
    if (currentStatus === 'Active') {
      setConfirmActionPromo(promo);
      setConfirmActionType('pause');
    } else {
      executeStatusToggle(promoId, 'Active');
    }
  };

  const executeStatusToggle = async (promoId: string, nextStatus: 'Active' | 'Paused') => {
    triggerToast(nextStatus === 'Paused' ? 'Pausing campaign...' : 'Resuming campaign...', 'loading');
    try {
      const res = await fetch(`http://localhost:3001/api/marketing/promotions/${promoId}/toggle-status`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!res.ok) {
        throw new Error('Failed to update campaign status');
      }
      const promo = promos.find(p => p.id === promoId);
      triggerToast(`Campaign is now ${nextStatus === 'Paused' ? 'Paused' : 'Active'}`, 'success');
      await logActivity(`${nextStatus === 'Paused' ? 'Paused' : 'Resumed'} promotion campaign: ${promo?.title || promoId}`, 'warning', nextStatus === 'Paused' ? 'ph-pause' : 'ph-play');
      fetchBackendPromotions();
    } catch (err: any) {
      setToast(null);
      alert(err.message || 'Error occurred updating campaign');
    }
  };

  const handleDeletePromotion = (promoId: string) => {
    const promo = promos.find(p => p.id === promoId);
    if (!promo) return;
    setRowMenuOpenId(null);
    setConfirmActionPromo(promo);
    setConfirmActionType('void');
  };

  const executeVoid = async (promoId: string) => {
    triggerToast('Voiding campaign...', 'loading');
    try {
      const res = await fetch(`http://localhost:3001/api/marketing/promotions/${promoId}/void`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!res.ok) {
        throw new Error('Failed to void campaign');
      }
      const promo = promos.find(p => p.id === promoId);
      triggerToast('Campaign voided successfully', 'success');
      await logActivity(`Voided promotion campaign: ${promo?.title || promoId}`, 'danger', 'ph-x-circle');
      const nextSelected = new Set(selectedIds);
      nextSelected.delete(promoId);
      setSelectedIds(nextSelected);
      fetchBackendPromotions();
    } catch (err: any) {
      setToast(null);
      alert(err.message || 'Error occurred voiding campaign');
    }
  };

  const handleOptInCollab = () => {
    triggerToast('Submitting platform opt-in request...', 'loading');
    setTimeout(() => {
      const newCollab: Promotion = {
        id: `p_collab_${Math.random().toString(36).substring(2, 6)}`,
        type: 'Platform',
        title: 'Cyber Week 2026 Participation',
        subtitle: 'Storewide platform collaborator discount',
        badge: '15% Off Storewide',
        status: 'Active',
        uses: 0,
        revenue: 0,
        discountGiven: 0,
        convLift: 0,
        duration: 'Nov 24 - Nov 30',
        startDate: '2026-11-24',
        endDate: '2026-11-30',
        iconClass: styles.iconPlatform,
        phIcon: 'ph-fill ph-ticket'
      };

      const updated = [newCollab, ...promos];
      savePromos(updated);
      setCollabOptedIn(true);
      localStorage.setItem('myseller_collab_optedin', 'true');
      setIsOptinModalOpen(false);
      setToast(null);
      triggerToast('Joined Cyber Week 2026 Collaboration!', 'success');
      logActivity(`Opted in to Cyber Week 2026 Collaboration`, 'success', 'ph-ticket');
    }, 1500);
  };

  const handleCreatePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle) return;

    if (!orgId) {
      triggerToast('No active organization found.', 'success');
      return;
    }

    triggerToast('Publishing campaign...', 'loading');

    try {
      const isInfluencerCode = createModalType === 'Code' && audienceType === 'influencer';
      const url = isInfluencerCode 
        ? 'http://localhost:3001/api/marketing/invites' 
        : 'http://localhost:3001/api/marketing/promotions';

      const body: any = isInfluencerCode ? {
        organizationId: orgId,
        influencerUsername,
        codeName: formTitle,
        discountType,
        discountValue: parseFloat(formVal),
        payoutType,
        payoutValue: parseFloat(payoutValue),
        scope: scopeType,
        scopeProductIds: selectedProductIds,
      } : {
        organizationId: orgId,
        code: formTitle,
        type: createModalType === 'Code' ? 'CODE' : createModalType === 'Auto' ? 'AUTO' : 'BOGO',
        discountType,
        discountValue: parseFloat(formVal),
        scope: scopeType,
        scopeProductIds: selectedProductIds,
        maxUses: 0,
        startDate: formStart,
        endDate: formEnd || null,
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'include',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Action failed.');
      }

      setCreateModalType(null);
      setToast(null);
      triggerToast(
        isInfluencerCode 
          ? `Campaign invite sent to @${influencerUsername}!` 
          : `Promotion "${formTitle}" published successfully!`, 
        'success'
      );
      await logActivity(
        isInfluencerCode 
          ? `Sent campaign invite to partner @${influencerUsername} (Code: ${formTitle})`
          : `Published promotion campaign code: ${formTitle}`, 
        'success', 
        'ph-megaphone'
      );
      
      // Refresh list
      fetchBackendPromotions();

      // Clear forms
      setFormTitle('');
      setFormBadge('');
      setFormSubtitle('Applies storewide');
      setInfluencerUsername('');
      setSelectedProductIds([]);
    } catch (err: any) {
      setToast(null);
      alert(err.message || 'Error occurred during creation.');
    }
  };

  // Bulk actions
  const handleBulkVoid = async () => {
    if (confirm(`Are you sure you want to void all ${selectedIds.size} selected campaigns?`)) {
      triggerToast(`Voiding ${selectedIds.size} campaigns...`, 'loading');
      try {
        await Promise.all(
          Array.from(selectedIds).map(id =>
            fetch(`http://localhost:3001/api/marketing/promotions/${id}/void`, {
              method: 'POST',
              credentials: 'include'
            })
          )
        );
        const count = selectedIds.size;
        setSelectedIds(new Set());
        triggerToast(`Voided ${count} promotions`, 'success');
        await logActivity(`Bulk voided ${count} promotions`, 'danger', 'ph-trash');
        fetchBackendPromotions();
      } catch (err: any) {
        setToast(null);
        alert('Failed to void some campaigns');
      }
    }
  };

  const handleBulkStatusChange = async (nextStatus: 'Active' | 'Paused') => {
    triggerToast(nextStatus === 'Paused' ? 'Pausing selected...' : 'Resuming selected...', 'loading');
    try {
      await Promise.all(
        Array.from(selectedIds).map(async id => {
          const promo = promos.find(p => p.id === id);
          if (promo) {
            const currentStatus = promo.status;
            // Only toggle if status changes
            if ((nextStatus === 'Active' && currentStatus !== 'Active') || (nextStatus === 'Paused' && currentStatus === 'Active')) {
              await fetch(`http://localhost:3001/api/marketing/promotions/${id}/toggle-status`, {
                method: 'POST',
                credentials: 'include'
              });
            }
          }
        })
      );
      const count = selectedIds.size;
      setSelectedIds(new Set());
      triggerToast(`Updated selected promotions status to ${nextStatus}`, 'success');
      await logActivity(`Bulk updated status of ${count} promotions to ${nextStatus}`, 'success', 'ph-toggle-left');
      fetchBackendPromotions();
    } catch (err: any) {
      setToast(null);
      alert('Failed to update some campaigns');
    }
  };

  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredPromos.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleSelectRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  // Filter Pipeline
  const filteredPromos = promos.filter(p => {
    // 1. Tab check
    if (activeTab === 'active' && p.status !== 'Active') return false;
    if (activeTab === 'scheduled' && p.status !== 'Scheduled') return false;
    if (activeTab === 'expired' && p.status !== 'Paused' && p.status !== 'Expired') return false;

    // 2. Type Filter
    if (selectedTypeFilter !== 'all') {
      if (selectedTypeFilter === 'Code' && p.type !== 'Code') return false;
      if (selectedTypeFilter === 'Auto' && p.type !== 'Auto') return false;
      if (selectedTypeFilter === 'BOGO' && p.type !== 'BOGO') return false;
      if (selectedTypeFilter === 'Platform' && p.type !== 'Platform') return false;
    }

    // 3. Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.badge.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const activeCount = promos.filter(p => p.status === 'Active').length;
  const totalUses = promos.reduce((sum, p) => sum + p.uses, 0);
  const totalRevenue = promos.reduce((sum, p) => sum + p.revenue, 0);
  const totalDiscounts = promos.reduce((sum, p) => sum + p.discountGiven, 0);

  return (
    <div className={styles.container}>
      {toast && (
        <div className={`${styles.toastNotify} ${toast.type === 'loading' ? styles.toastLoading : styles.toastSuccess}`}>
          {toast.type === 'loading' ? (
            <i className="ph ph-spinner-gap animate-spin"></i>
          ) : (
            <i className="ph ph-check-circle"></i>
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        {/* Opt-In Banner */}
        <div className={styles.collabBanner} style={{ opacity: collabOptedIn ? 0.85 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}>
              <i className="ph-fill ph-ticket" style={{ color: 'white', fontSize: '1.25rem' }}></i>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <h2 style={{ fontSize: 15, fontWeight: 600, color: 'white', margin: 0, letterSpacing: '-0.025em' }}>MySeller Cyber Week 2026</h2>
                <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', fontSize: 9, fontWeight: 700, padding: '0.125rem 0.375rem', borderRadius: 2, letterSpacing: '0.05em', textTransform: 'uppercase', border: '1px solid rgba(255,255,255,0.1)' }}>Collab</span>
              </div>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', maxWidth: '36rem', lineHeight: 1.5, margin: 0 }}>
                {collabOptedIn 
                  ? "You are participating in Cyber Week 2026! Your 15% discount has been queued to display in the main marketplace collections."
                  : "Boost your product visibility by up to 40% during our biggest shopping event of the year. Opt-in with a minimum 15% discount to participate."
                }
              </p>
              <div style={{ display: 'flex', alignItems: 'center', marginTop: '0.75rem', fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.6)' }}>
                <i className="ph ph-clock" style={{ marginRight: 6 }}></i> Opt-in deadline: October 15, 2026
              </div>
            </div>
          </div>
          <div style={{ flexShrink: 0, marginLeft: '1rem' }}>
            {collabOptedIn ? (
              <span style={{ color: '#86efac', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                <i className="ph-fill ph-check-circle" style={{ fontSize: 18 }}></i> Opted In
              </span>
            ) : (
              <button 
                onClick={() => setIsOptinModalOpen(true)}
                style={{ backgroundColor: 'white', color: 'var(--brand-900)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', fontWeight: 600, fontSize: 12, border: 'none', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', transition: 'transform 0.05s' }}
              >
                Review & Opt-in
              </button>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className={styles.gridCards}>
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Active Promos</span>
              <i className="ph ph-tag" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>{activeCount}</span>
              )}
            </div>
            <div className={styles.metricSub}>Across code, auto, and collab</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Total Code Uses</span>
              <i className="ph ph-hand-tap" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>{totalUses}</span>
              )}
            </div>
            <div className={`${styles.metricSub} ${styles.metricSubBrand}`}>
              Orders completed using promo
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Revenue Generated</span>
              <i className="ph ph-currency-dollar" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-32 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>Kes {totalRevenue.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</span>
              )}
            </div>
            <div className={styles.metricSub}>
              Gross value from discounted carts
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Discounts Given</span>
              <i className="ph ph-hand-coins" style={{ color: '#ef4444', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              {isLoading ? (
                <div className="h-8 w-32 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm my-1"></div>
              ) : (
                <span className={styles.metricValue}>-Kes {totalDiscounts.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</span>
              )}
            </div>
            <div className={styles.metricSub}>
              Average rate: {(totalRevenue > 0 ? (totalDiscounts / totalRevenue * 100).toFixed(1) : 0)}% of revenue
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className={styles.tableSection}>
          
          <div className={styles.tableToolbar}>
            <div className={styles.tabs}>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'active' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('active')}
              >
                Active
              </button>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'scheduled' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('scheduled')}
              >
                Scheduled
              </button>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'expired' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('expired')}
              >
                Paused & Expired
              </button>
            </div>

            <div className={styles.toolbarRight}>
              <div className={styles.searchWrapper}>
                <i className={`ph ph-magnifying-glass ${styles.searchIcon}`}></i>
                <input 
                  type="text" 
                  placeholder="Search promotions..." 
                  className={styles.searchInput} 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Type Filter Dropdown */}
              <div className={styles.dropdownBtnWrapper} ref={typeFilterRef}>
                <button className={styles.filterBtnSolid} onClick={() => setIsTypePopoverOpen(!isTypePopoverOpen)}>
                  <i className="ph ph-funnel" style={{ color: 'var(--text-muted)' }}></i> 
                  Type: {selectedTypeFilter === 'all' ? 'All' : selectedTypeFilter}
                  <i className="ph ph-caret-down" style={{ fontSize: 10 }}></i>
                </button>

                {isTypePopoverOpen && (
                  <div className={styles.filterPopover}>
                    <button className={styles.popoverItem} onClick={() => { setSelectedTypeFilter('all'); setIsTypePopoverOpen(false); }}>All Types</button>
                    <button className={styles.popoverItem} onClick={() => { setSelectedTypeFilter('Code'); setIsTypePopoverOpen(false); }}>Discount Code</button>
                    <button className={styles.popoverItem} onClick={() => { setSelectedTypeFilter('Auto'); setIsTypePopoverOpen(false); }}>Automatic</button>
                    <button className={styles.popoverItem} onClick={() => { setSelectedTypeFilter('BOGO'); setIsTypePopoverOpen(false); }}>Buy X Get Y</button>
                    <button className={styles.popoverItem} onClick={() => { setSelectedTypeFilter('Platform'); setIsTypePopoverOpen(false); }}>Platform Collabs</button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>
                    <input 
                      type="checkbox" 
                      className={styles.checkbox} 
                      onChange={toggleSelectAll}
                      checked={filteredPromos.length > 0 && selectedIds.size === filteredPromos.length} 
                    />
                  </th>
                  <th>Promotion Details</th>
                  <th>Status</th>
                  <th className={styles.textRight}>Uses</th>
                  <th className={styles.textRight}>Revenue</th>
                  <th className={styles.textRight}>Duration</th>
                  <th style={{ width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={`skeleton-${i}`} className={styles.tableRow}>
                      <td>
                        <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <div className="h-9 w-9 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm mr-3"></div>
                          <div>
                            <div className="h-4 w-28 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm mb-1.5"></div>
                            <div className="h-3 w-40 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="h-5 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm"></div>
                      </td>
                      <td className={styles.textRight}>
                        <div className="h-4 w-8 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                      </td>
                      <td className={styles.textRight}>
                        <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                      </td>
                      <td className={styles.textRight}>
                        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-sm ml-auto"></div>
                      </td>
                      <td>
                        <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-full mx-auto"></div>
                      </td>
                    </tr>
                  ))
                ) : filteredPromos.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      <i className="ph ph-folder-open" style={{ fontSize: 32, marginBottom: '0.5rem', display: 'block' }}></i>
                      No promotions found in this view.
                    </td>
                  </tr>
                ) : (
                  filteredPromos.map(p => {
                    const isSelected = selectedIds.has(p.id);
                    let rowClass = `${styles.tableRow} ${isSelected ? styles.rowChecked : ''}`;

                    return (
                      <tr key={p.id} className={rowClass}>
                        <td>
                          <input 
                            type="checkbox" 
                            className={styles.checkbox} 
                            checked={isSelected}
                            onChange={() => toggleSelectRow(p.id)} 
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div className={`${styles.iconPromoBox} ${p.iconClass}`}>
                              <i className={p.phIcon} style={{ fontSize: 18 }}></i>
                            </div>
                            <div>
                              <div className={styles.promoNameWrapper} onClick={p.copyText ? (e) => copyCode(e, p.id, p.copyText!) : undefined}>
                                {p.title}
                                <span className={styles.promoBadge}>{p.badge}</span>
                                {p.copyText && (
                                  <button className={`${styles.copyBtn} ${copiedId === p.id ? styles.copySuccess : ''}`} aria-label="Copy Code">
                                    <i className={copiedId === p.id ? "ph-fill ph-check-circle" : "ph ph-copy"} style={{ fontSize: 14 }}></i>
                                  </button>
                                )}
                              </div>
                              <div className={styles.promoSub}>{p.subtitle}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                              <input 
                                type="checkbox" 
                                className={`sr-only ${styles.toggleInput}`} 
                                checked={p.status === 'Active' || p.status === 'Scheduled'} 
                                onChange={() => handleStatusToggle(p.id, p.status)}
                              />
                              <div className={styles.toggleLabel}></div>
                            </label>
                            <span className={`${styles.statusText} ${p.status === 'Active' ? styles.statusActive : p.status === 'Scheduled' ? styles.statusSched : styles.statusPaused}`}>
                              {p.status}
                            </span>
                          </div>
                        </td>
                        <td className={`${styles.mono} ${styles.textRight}`} style={{ color: p.uses === 0 ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                          {p.uses}
                        </td>
                        <td className={`${styles.mono} ${styles.textRight}`} style={{ color: p.revenue === 0 ? 'var(--text-muted)' : 'var(--text-primary)', fontWeight: 500 }}>
                          {p.revenue === 0 ? '-' : `Kes ${p.revenue.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`}
                        </td>
                        <td className={`${styles.textRight}`} style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                          {p.duration}
                        </td>
                        <td>
                          <div 
                            className={styles.rowMenuWrapper}
                            ref={el => { rowRefs.current[p.id] = el; }}
                          >
                            <button 
                              className={styles.actionBtn}
                              onClick={() => setRowMenuOpenId(rowMenuOpenId === p.id ? null : p.id)}
                            >
                              <i className="ph ph-dots-three-vertical"></i>
                            </button>

                            {rowMenuOpenId === p.id && (
                              <div className={styles.rowContextMenu}>
                                <div className={styles.contextHeader}>Actions &bull; {p.id}</div>
                                <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); setSelectedPerformanceDoc(p); }}>
                                  <i className="ph ph-chart-bar"></i> Performance Report
                                </button>
                                {p.copyText && (
                                  <button className={styles.contextItem} onClick={(e) => { setRowMenuOpenId(null); copyCode(e, p.id, p.copyText!); }}>
                                    <i className="ph ph-copy"></i> Copy Code
                                  </button>
                                )}
                                <button className={styles.contextItem} onClick={() => handleStatusToggle(p.id, p.status)}>
                                  <i className="ph ph-toggle-left"></i> {p.status === 'Active' ? 'Pause Campaign' : 'Resume Campaign'}
                                </button>
                                <button className={`${styles.contextItem} ${styles.itemDanger}`} onClick={() => handleDeletePromotion(p.id)}>
                                  <i className="ph ph-x-circle"></i> Void Campaign
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.tableFooter}>
            <div className={styles.footerText}>
              <i className="ph ph-info" style={{ marginRight: 6, fontSize: 14 }}></i> Platform collabs are automatically managed during event windows.
            </div>
          </div>
        </div>

      </div>

      {/* Sticky Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className={styles.bulkActionBar}>
          <div className={styles.bulkInfo}>
            <i className="ph ph-check-square"></i>
            <span><strong>{selectedIds.size}</strong> promo items selected</span>
          </div>
          <div className={styles.bulkButtons}>
            <button className={styles.bulkSecBtn} onClick={() => handleBulkStatusChange('Active')}>
              <i className="ph ph-play"></i> Resume Selected
            </button>
            <button className={styles.bulkSecBtn} onClick={() => handleBulkStatusChange('Paused')}>
              <i className="ph ph-pause"></i> Pause Selected
            </button>
            <button className={styles.bulkPriBtn} onClick={handleBulkVoid}>
              <i className="ph ph-x-circle"></i> Void Selected
            </button>
            <div className={styles.bulkDivider}></div>
            <button className={styles.bulkCloseBtn} onClick={() => setSelectedIds(new Set())}>
              <i className="ph ph-x"></i>
            </button>
          </div>
        </div>
      )}

      {/* 1. Create Promotion Wizard Overlay */}
      {createModalType && activeOrg && (
        <PromoWizard
          type={createModalType}
          orgId={activeOrg.id}
          catalogProducts={catalogProducts}
          onClose={() => setCreateModalType(null)}
          onSuccess={() => {
            setCreateModalType(null);
            fetchBackendPromotions();
          }}
        />
      )}

      {/* 2. Collab Review & Opt-in Modal */}
      {isOptinModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsOptinModalOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Review Invitation: Cyber Week Collab</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsOptinModalOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div className={styles.collabBody}>
              <div className={styles.collabDetailsHeader}>
                <div className={styles.collabDetailsLogo}>
                  <i className="ph-fill ph-ticket"></i>
                </div>
                <div>
                  <h4>Cyber Week 2026 Shopping Fest</h4>
                  <p>Sponsored by MySeller Platform Global Partners</p>
                </div>
              </div>

              <p className={styles.collabDesc}>
                By opting in, your store products will be placed in the Cyber Week Shopping Hub collection, gaining massive exposure on client portals. In exchange, you commit to applying a storewide discount for the duration of the event (November 24 to November 30).
              </p>

              <div className={styles.collabStatsBox}>
                <div className={styles.collabStatItem}>
                  <span>Audience Reach</span>
                  <strong>2.5M Users</strong>
                </div>
                <div className={styles.collabStatItem}>
                  <span>Expected sales lift</span>
                  <strong>+32% avg</strong>
                </div>
                <div className={styles.collabStatItem}>
                  <span>Platform Fee discount</span>
                  <strong>-1.5% off processing</strong>
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginTop: '1rem' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Select Participating Discount Code Rate</label>
                <select style={{ width: '100%', padding: '0.625rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--card-bg)', color: 'var(--text-primary)', marginTop: '0.375rem', outline: 'none' }}>
                  <option>15% Off Storewide (Recommended)</option>
                  <option>20% Off Storewide</option>
                  <option>25% Off Storewide (Premium placement badge)</option>
                </select>
              </div>
            </div>

            <div className={styles.modalFooter} style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <button className={styles.modalCancelBtn} onClick={() => setIsOptinModalOpen(false)}>Decline invitation</button>
              <button className={styles.modalSubmitBtn} onClick={handleOptInCollab}>Accept & Opt-in</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. View Performance report Modal */}
      {selectedPerformanceDoc && (
        <div className={styles.modalOverlay} onClick={() => setSelectedPerformanceDoc(null)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Campaign Report: {selectedPerformanceDoc.title}</h3>
              <button className={styles.modalCloseBtn} onClick={() => setSelectedPerformanceDoc(null)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div className={styles.reportOverlayBody}>
              <div className={styles.reportBanner}>
                <span className={styles.reportBadge}>{selectedPerformanceDoc.badge}</span>
                <h4>Conversion Lift: +{selectedPerformanceDoc.convLift}%</h4>
              </div>

              <div className={styles.reportInfoList}>
                <div className={styles.reportRow}>
                  <span>Status</span>
                  <span className={`${styles.statusText} ${selectedPerformanceDoc.status === 'Active' ? styles.statusActive : styles.statusPaused}`}>{selectedPerformanceDoc.status}</span>
                </div>
                <div className={styles.reportRow}>
                  <span>Total Uses</span>
                  <strong>{selectedPerformanceDoc.uses}</strong>
                </div>
                <div className={styles.reportRow}>
                  <span>Sales Generated</span>
                  <strong>${selectedPerformanceDoc.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                </div>
                <div className={styles.reportRow}>
                  <span>Cost of Discounts Given</span>
                  <strong className={styles.valNegative}>-${selectedPerformanceDoc.discountGiven.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                </div>
                <div className={styles.reportRow}>
                  <span>Net Campaign Revenue</span>
                  <strong style={{ color: 'var(--brand-600)' }}>${(selectedPerformanceDoc.revenue - selectedPerformanceDoc.discountGiven).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                </div>
              </div>

              <div className={styles.reportChartMock}>
                <div className={styles.chartHeader}>
                  <span>Daily Uses Chart</span>
                  <span className={styles.mono}>Last 14 Days</span>
                </div>
                <div className={styles.chartBars}>
                  {Array.from({ length: 14 }).map((_, i) => {
                    const heightVal = Math.floor(Math.sin((i + 1) / 2) * 20 + 35);
                    return (
                      <div key={i} className={styles.chartBarCol}>
                        <div className={styles.chartBarValue} style={{ height: `${heightVal}%` }}></div>
                        <span className={styles.chartBarLabel}>D{i + 1}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className={styles.modalFooter} style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <button className={styles.modalCancelBtn} onClick={() => setSelectedPerformanceDoc(null)}>Close Report</button>
              <button 
                className={styles.modalSubmitBtn} 
                onClick={() => {
                  setSelectedPerformanceDoc(null);
                  triggerToast('CSV report export compiled!', 'success');
                }}
              >
                Export CSV Ledger
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmActionPromo && confirmActionType && (
        <div className={styles.modalOverlay} onClick={() => { setConfirmActionPromo(null); setConfirmActionType(null); }}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>
                {confirmActionType === 'void' ? 'Void Campaign' : 'Pause Campaign'}
              </h3>
              <button className={styles.modalCloseBtn} onClick={() => { setConfirmActionPromo(null); setConfirmActionType(null); }}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div className={styles.collabBody} style={{ gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <div className={`${styles.iconPromoBox} ${confirmActionPromo.iconClass}`}>
                  <i className={confirmActionPromo.phIcon} style={{ fontSize: 18 }}></i>
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{confirmActionPromo.title}</h4>
                  <span className={styles.promoBadge} style={{ marginLeft: 0, marginTop: '2px', display: 'inline-block' }}>{confirmActionPromo.badge}</span>
                </div>
              </div>

              <div className={styles.collabStatsBox}>
                <div className={styles.collabStatItem}>
                  <span>Total Uses</span>
                  <strong>{confirmActionPromo.uses}</strong>
                </div>
                <div className={styles.collabStatItem}>
                  <span>Revenue</span>
                  <strong>Kes {confirmActionPromo.revenue.toLocaleString('en-KE')}</strong>
                </div>
                <div className={styles.collabStatItem}>
                  <span>Elapsed Time</span>
                  <strong>{getElapsedTimeLabel(confirmActionPromo.startDate)}</strong>
                </div>
              </div>

              <p className={styles.collabDesc} style={{ marginTop: '0.5rem' }}>
                {confirmActionType === 'void' 
                  ? 'Voiding this campaign is permanent. The promotion code will be deactivated immediately, and no future influencer payouts will be registered for it.'
                  : 'Pausing this campaign will temporarily deactivate the code. Influencers affiliated with this code will not earn commissions while it is paused. You can resume this campaign at any time.'}
              </p>

              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                Are you sure you want to proceed?
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button className={styles.modalCancelBtn} onClick={() => { setConfirmActionPromo(null); setConfirmActionType(null); }}>
                Cancel
              </button>
              <button 
                className={styles.modalSubmitBtn}
                style={{ backgroundColor: confirmActionType === 'void' ? '#ef4444' : 'var(--brand-500)' }}
                disabled={isActionSubmitting}
                onClick={async () => {
                  setIsActionSubmitting(true);
                  if (confirmActionType === 'void') {
                    await executeVoid(confirmActionPromo.id);
                  } else {
                    await executeStatusToggle(confirmActionPromo.id, 'Paused');
                  }
                  setIsActionSubmitting(false);
                  setConfirmActionPromo(null);
                  setConfirmActionType(null);
                }}
              >
                {isActionSubmitting ? (
                  'Confirming...'
                ) : confirmActionType === 'void' ? (
                  'Confirm Void'
                ) : (
                  'Confirm Pause'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
