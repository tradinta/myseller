'use client';

import React, { useEffect, useState } from 'react';

interface CampaignItem {
  id: string;
  slug: string;
  name: string;
  description?: string;
  bannerUrl?: string;
  startDate: string;
  endDate: string;
  reqCondition: string;
  subCondition: string;
  reqMerchantDiscount: number;
  recruitType: 'open' | 'invite';
  enrollmentCurrent: number;
  enrollmentMax?: number;
  status: 'live' | 'recruiting' | 'ended' | 'cancelled';
}

interface CampaignAnalytics {
  campaign: {
    id: string;
    name: string;
    slug: string;
    status: string;
    reqMerchantDiscount: number;
    startDate: string;
    endDate: string;
  };
  participatingSellersCount: number;
  participatingSellers: { id: string; name: string; logo?: string; slug?: string }[];
  submittedItemsCount: number;
  submittedProducts: {
    id: string;
    productId: string;
    title: string;
    sellerName: string;
    originalPrice: number;
    campaignPrice: number;
    discountPercent: number;
    soldCount: number;
    image?: string;
    viewsCount: number;
  }[];
  totalUnitsSold: number;
  totalRevenue: string;
  totalDiscountsGiven: string;
  totalItemViews: number;
  attributionBreakdown: { source: string; ordersCount: number; totalRevenue: string }[];
}

export default function StaffCampaignsPage() {
  const [events, setEvents] = useState<CampaignItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Tab filter: 'active' (LIVE / RECRUITING) vs 'archived' (ENDED / CANCELLED)
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  // Analytics Modal
  const [analyticsModalId, setAnalyticsModalId] = useState<string | null>(null);
  const [analyticsData, setAnalyticsData] = useState<CampaignAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);

  // Custom Confirmation Modal (No window alert/prompt)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Wizard Modal State
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);

  // Wizard Form state
  const [campaignName, setCampaignName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [minDiscountValue, setMinDiscountValue] = useState('15');
  const [recruitType, setRecruitType] = useState<'open' | 'invite'>('open');

  const fetchCampaigns = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const res = await fetch(`${cleanUrl}/marketing/global-campaigns`);
      if (!res.ok) throw new Error('Failed to retrieve active global campaigns.');
      const data = await res.json();
      setEvents(data);
    } catch (err: any) {
      setError(err.message || 'Error connecting to marketing API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const openAnalytics = async (id: string) => {
    setAnalyticsModalId(id);
    setLoadingAnalytics(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const res = await fetch(`${cleanUrl}/marketing/global-campaigns/${id}/analytics`);
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch (err) {
      console.error('Failed to load campaign analytics:', err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const logStaffAction = async (title: string, type: 'info' | 'warning' | 'critical' = 'info') => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      await fetch(`${cleanUrl}/marketing/audit-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'staff-admin-01',
          title,
          device: 'Staff Dashboard Chrome (Windows)',
          type,
          icon: type === 'critical' ? 'ph-shield-warning' : 'ph-megaphone',
        }),
      });
    } catch (e) {}
  };

  // Cloudflare File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${cleanUrl}/upload?folder=campaigns`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Cloudflare storage upload failed.');
      const data = await res.json();
      if (data.url) {
        setBannerUrl(data.url);
      }
    } catch (err: any) {
      setConfirmModal({
        isOpen: true,
        title: 'Upload Failed',
        message: err.message || 'Image upload failed. Please try again.',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const openWizard = () => {
    setCurrentStep(1);
    setIsWizardOpen(true);
  };

  const closeWizard = () => {
    setIsWizardOpen(false);
    setIsProcessing(false);
  };

  const handleNext = async () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsProcessing(true);
      try {
        const formattedStart = startDate 
          ? new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) 
          : 'TBD';
        const formattedEnd = endDate 
          ? new Date(endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) 
          : 'TBD';

        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

        const payload = {
          name: campaignName || 'Unnamed Special Sale',
          description,
          bannerUrl,
          startDate: formattedStart,
          endDate: formattedEnd,
          reqCondition: `${minDiscountValue}% Merchant Disc.`,
          subCondition: 'Merchant Funded',
          reqMerchantDiscount: Number(minDiscountValue || 15),
          recruitType: recruitType,
        };

        const res = await fetch(`${cleanUrl}/marketing/global-campaigns`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error('Failed to persist new campaign.');
        const result = await res.json();
        
        await logStaffAction(`Created new Special Sale Campaign: "${payload.name}"`, 'info');
        setEvents((prev) => [result.campaign, ...prev]);
        closeWizard();

        // Reset
        setCampaignName('');
        setDescription('');
        setStartDate('');
        setEndDate('');
        setBannerUrl('');
        setMinDiscountValue('15');
      } catch (err: any) {
        setConfirmModal({
          isOpen: true,
          title: 'Error Creating Campaign',
          message: err.message || 'Could not save campaign.',
          onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleToggleStatus = (evt: CampaignItem) => {
    setConfirmModal({
      isOpen: true,
      title: 'Cycle Campaign Lifecycle',
      message: `Are you sure you want to cycle the status for "${evt.name}"? Current status: ${evt.status.toUpperCase()}`,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
          const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
          const res = await fetch(`${cleanUrl}/marketing/global-campaigns/${evt.id}/toggle-status`, {
            method: 'POST',
          });
          if (!res.ok) throw new Error('Failed to update status.');
          const result = await res.json();

          await logStaffAction(`Updated Campaign lifecycle status for "${evt.name}" to ${result.status}`, 'info');

          setEvents((prev) =>
            prev.map((c) => (c.id === evt.id ? { ...c, status: result.status } : c))
          );
        } catch (err: any) {
          setConfirmModal({
            isOpen: true,
            title: 'Status Update Failed',
            message: err.message || 'Error updating status.',
            onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
          });
        }
      }
    });
  };

  // Filter logic
  const filteredEvents = events.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase());
    const isActiveStatus = e.status === 'live' || e.status === 'recruiting';
    const matchesTab = activeTab === 'active' ? isActiveStatus : !isActiveStatus;
    return matchesSearch && matchesTab;
  });

  const activeCount = events.filter(e => e.status === 'live' || e.status === 'recruiting').length;
  const archivedCount = events.filter(e => e.status === 'ended' || e.status === 'cancelled').length;
  const totalEnrollments = events.reduce((sum, e) => sum + (e.enrollmentCurrent || 0), 0);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full font-sans">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-gray-200 dark:border-dark-border gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <i className="ph ph-megaphone text-brand-500 text-lg"></i>
            <span className="text-[11px] font-mono uppercase tracking-widest text-brand-500 font-bold">Special Occasion Sales</span>
          </div>
          <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Special Sales Engine</h1>
          <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">
            Platform-wide occasions (Black Friday, Flash Sales, Back to School). Sellers opt in with merchant-funded discounts.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button 
            onClick={fetchCampaigns}
            className="flex items-center justify-center w-9 h-9 border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-xs transition-colors shadow-sm"
            title="Refresh Registry"
          >
            <i className="ph ph-arrows-clockwise text-base"></i>
          </button>
          <button 
            onClick={openWizard}
            className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-xs text-xs font-bold shadow-sm transition-colors flex items-center cursor-pointer"
          >
            <i className="ph ph-plus mr-1.5 text-base"></i> Create Special Sale
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border p-5 rounded-xs shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-muted dark:text-gray-400">Active Occasions</span>
            <i className="ph ph-broadcast text-brand-500 text-lg"></i>
          </div>
          <div className="text-3xl font-bold text-ink-dark dark:text-gray-100 font-mono">{activeCount}</div>
          <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 block">Live & Recruiting events</span>
        </div>

        <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border p-5 rounded-xs shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-muted dark:text-gray-400">Merchant Enrollments</span>
            <i className="ph ph-storefront text-blue-500 text-lg"></i>
          </div>
          <div className="text-3xl font-bold text-ink-dark dark:text-gray-100 font-mono">{totalEnrollments}</div>
          <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 block">Cross-campaign merchant submissions</span>
        </div>

        <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border p-5 rounded-xs shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink-muted dark:text-gray-400">Archived Events</span>
            <i className="ph ph-archive text-purple-500 text-lg"></i>
          </div>
          <div className="text-3xl font-bold text-ink-dark dark:text-gray-100 font-mono">{archivedCount}</div>
          <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 block">Past & concluded occasions</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        {/* Tabs */}
        <div className="flex items-center space-x-1 border-b border-gray-200 dark:border-dark-border w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('active')}
            className={`py-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'active'
                ? 'border-brand-500 text-brand-500'
                : 'border-transparent text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200'
            }`}
          >
            Active & Recruiting ({activeCount})
          </button>
          <button
            onClick={() => setActiveTab('archived')}
            className={`py-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'archived'
                ? 'border-brand-500 text-brand-500'
                : 'border-transparent text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200'
            }`}
          >
            Archived Events ({archivedCount})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <i className="ph ph-magnifying-glass absolute left-3 top-2.5 text-ink-muted text-sm"></i>
          <input
            type="text"
            placeholder="Search campaigns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Campaign List Table */}
      <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-12 text-center text-ink-muted font-mono text-xs">Loading campaigns database...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-12 text-center text-ink-muted">
            <i className="ph ph-megaphone-simple text-3xl mb-2"></i>
            <p className="text-sm font-medium text-ink-dark dark:text-gray-300">No campaigns found in this tab.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-black/20 border-b border-gray-200 dark:border-dark-border text-[10px] uppercase font-mono tracking-wider text-ink-muted dark:text-gray-400">
                <th className="py-3 px-4">Event Name & Timeline</th>
                <th className="py-3 px-4">Required Discount</th>
                <th className="py-3 px-4">Merchants Enrolled</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-dark-border/50 text-xs">
              {filteredEvents.map(evt => (
                <tr key={evt.id} className="hover:bg-gray-50/50 dark:hover:bg-black/10 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center space-x-3">
                      {evt.bannerUrl ? (
                        <img src={evt.bannerUrl} alt={evt.name} className="w-10 h-10 object-cover rounded-xs border border-gray-200 dark:border-dark-border" />
                      ) : (
                        <div className="w-10 h-10 bg-brand-500/10 text-brand-500 rounded-xs flex items-center justify-center font-bold text-sm">
                          {evt.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <span 
                          onClick={() => openAnalytics(evt.id)}
                          className="font-bold text-ink-dark dark:text-gray-100 hover:text-brand-500 cursor-pointer block text-[13px]"
                        >
                          {evt.name}
                        </span>
                        <span className="text-[11px] text-ink-muted dark:text-gray-400 font-mono">
                          {evt.startDate} — {evt.endDate}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-medium text-ink-dark dark:text-gray-200">
                    {evt.reqCondition}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-ink-dark dark:text-gray-200">
                    <div className="flex items-center space-x-1.5">
                      <i className="ph ph-storefront text-brand-500"></i>
                      <span>{evt.enrollmentCurrent || 0} Sellers</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-xs border font-mono ${
                      evt.status === 'live'
                        ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-900/30'
                        : evt.status === 'recruiting'
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-900/30'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700'
                    }`}>
                      {evt.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      onClick={() => openAnalytics(evt.id)}
                      className="px-2.5 py-1 text-xs font-semibold bg-gray-100 dark:bg-dark-card hover:bg-gray-200 dark:hover:bg-dark-hover border border-gray-200 dark:border-dark-border rounded-xs transition-colors cursor-pointer"
                    >
                      <i className="ph ph-chart-line mr-1"></i> Analytics
                    </button>
                    <button
                      onClick={() => handleToggleStatus(evt)}
                      className="px-2.5 py-1 text-xs font-semibold bg-brand-500/10 text-brand-500 hover:bg-brand-500 hover:text-white border border-brand-500/20 rounded-xs transition-colors cursor-pointer"
                    >
                      Cycle Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Analytics Modal (Detailed Telemetry & Origin Attribution) */}
      {analyticsModalId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-dark-border mb-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-500 font-bold">Campaign Telemetry & Sales Attribution</span>
                <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100">{analyticsData?.campaign.name || 'Campaign Analytics'}</h2>
              </div>
              <button 
                onClick={() => setAnalyticsModalId(null)}
                className="text-gray-400 hover:text-gray-200 p-1"
              >
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            {loadingAnalytics ? (
              <div className="p-12 text-center text-ink-muted font-mono text-xs">Loading campaign analytics from PostgreSQL...</div>
            ) : analyticsData ? (
              <div className="space-y-6">
                {/* Top Metrics Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-dark-border rounded-xs">
                    <span className="text-[10px] font-mono text-ink-muted uppercase">Participating Sellers</span>
                    <div className="text-2xl font-bold text-ink-dark dark:text-gray-100 font-mono mt-1">{analyticsData.participatingSellersCount}</div>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-dark-border rounded-xs">
                    <span className="text-[10px] font-mono text-ink-muted uppercase">Total Items Submitted</span>
                    <div className="text-2xl font-bold text-ink-dark dark:text-gray-100 font-mono mt-1">{analyticsData.submittedItemsCount}</div>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-dark-border rounded-xs">
                    <span className="text-[10px] font-mono text-ink-muted uppercase">Total Units Sold</span>
                    <div className="text-2xl font-bold font-mono text-green-600 dark:text-green-400 mt-1">{analyticsData.totalUnitsSold}</div>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-dark-border rounded-xs">
                    <span className="text-[10px] font-mono text-ink-muted uppercase">Attributed Sales (KES)</span>
                    <div className="text-2xl font-bold font-mono text-brand-500 mt-1">KES {analyticsData.totalRevenue}</div>
                  </div>
                </div>

                {/* Secondary Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border border-gray-200 dark:border-dark-border rounded-xs bg-white dark:bg-dark-card">
                    <span className="text-xs font-bold text-ink-dark dark:text-gray-200 block mb-1">Total Item Views Across Campaign</span>
                    <span className="text-xl font-bold font-mono text-ink-dark dark:text-gray-100">{analyticsData.totalItemViews} Views</span>
                  </div>
                  <div className="p-4 border border-gray-200 dark:border-dark-border rounded-xs bg-white dark:bg-dark-card">
                    <span className="text-xs font-bold text-ink-dark dark:text-gray-200 block mb-1">Merchant Discounts Value Given</span>
                    <span className="text-xl font-bold font-mono text-red-500">KES {analyticsData.totalDiscountsGiven}</span>
                  </div>
                </div>

                {/* Sales Origin Attribution Breakdown */}
                <div className="border border-gray-200 dark:border-dark-border rounded-xs p-4 bg-white dark:bg-dark-card">
                  <h3 className="text-xs font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3 font-mono">
                    Sales Origin Attribution Breakdown
                  </h3>
                  {analyticsData.attributionBreakdown.length === 0 ? (
                    <div className="text-xs text-ink-muted font-mono">No order attribution data recorded yet.</div>
                  ) : (
                    <div className="space-y-2">
                      {analyticsData.attributionBreakdown.map((ab, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-dark-border/40">
                          <span className="font-mono text-ink-dark dark:text-gray-300 capitalize">{ab.source.replace('_', ' ')}</span>
                          <div className="space-x-3 font-mono">
                            <span className="text-ink-muted">{ab.ordersCount} Orders</span>
                            <span className="font-bold text-brand-500">KES {ab.totalRevenue}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Participating Merchant List */}
                <div className="border border-gray-200 dark:border-dark-border rounded-xs p-4 bg-white dark:bg-dark-card">
                  <h3 className="text-xs font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3 font-mono">
                    Enrolled Verified Merchants ({analyticsData.participatingSellers.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analyticsData.participatingSellers.map(s => (
                      <span key={s.id} className="px-2.5 py-1 bg-gray-100 dark:bg-[#1C201D] text-xs font-medium text-ink-dark dark:text-gray-200 rounded-xs border border-gray-200 dark:border-dark-border">
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Multi-Step Wizard Modal with Cloudflare R2 Upload */}
      {isWizardOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs w-full max-w-xl overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-dark-border flex items-center justify-between bg-gray-50/50 dark:bg-black/20">
              <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100">Create Special Sale (Step {currentStep} of 3)</h3>
              <button onClick={closeWizard} className="text-gray-400 hover:text-gray-200 p-1"><i className="ph ph-x"></i></button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Campaign Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Christmas Bonanza '26"
                      value={campaignName}
                      onChange={(e) => setCampaignName(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Description</label>
                    <textarea
                      placeholder="Brief description of event for sellers..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500 h-20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>

                  {/* Cloudflare Direct File Upload */}
                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Campaign Banner Image (Cloudflare Storage Upload)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="w-full text-xs text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-xs file:border-0 file:text-xs file:font-semibold file:bg-brand-500 file:text-white hover:file:bg-brand-600 cursor-pointer"
                    />
                    {uploadingImage && <p className="text-[11px] text-brand-500 mt-1 font-mono">Uploading to Cloudflare R2...</p>}
                    {bannerUrl && (
                      <div className="mt-2 flex items-center space-x-2">
                        <img src={bannerUrl} alt="Uploaded Banner" className="w-16 h-10 object-cover rounded-xs border border-gray-200" />
                        <span className="text-[10px] text-green-500 font-mono truncate">{bannerUrl}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider font-mono">Merchant Entry Rules (100% Merchant Funded)</h4>
                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Required Minimum Merchant Discount (%)</label>
                    <input
                      type="number"
                      placeholder="e.g. 15"
                      value={minDiscountValue}
                      onChange={(e) => setMinDiscountValue(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                    />
                    <p className="text-[11px] text-ink-muted mt-1">Sellers submitting products with a discount greater than or equal to this percentage will be automatically approved.</p>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider font-mono">Recruitment Strategy</h4>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="recruit"
                        checked={recruitType === 'open'}
                        onChange={() => setRecruitType('open')}
                      />
                      <span className="text-xs font-semibold text-ink-dark dark:text-gray-200">Open Enrollment (All verified sellers can join)</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="recruit"
                        checked={recruitType === 'invite'}
                        onChange={() => setRecruitType('invite')}
                      />
                      <span className="text-xs font-semibold text-ink-dark dark:text-gray-200">Targeted Invite Only</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between bg-gray-50/50 dark:bg-black/20">
              <button
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                disabled={currentStep === 1}
                className="px-4 py-2 text-xs font-semibold text-ink-muted hover:text-ink-dark disabled:opacity-50"
              >
                Back
              </button>

              <button
                onClick={handleNext}
                disabled={isProcessing || uploadingImage}
                className="px-6 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xs text-xs font-bold cursor-pointer"
              >
                {isProcessing ? 'Saving...' : currentStep === 3 ? 'Publish Special Sale' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Styled Confirmation Modal (No window prompt or alerts) */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100">{confirmModal.title}</h3>
            <p className="text-xs text-ink-muted dark:text-gray-300 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 border border-gray-200 dark:border-dark-border text-xs font-semibold rounded-xs text-ink-dark dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xs cursor-pointer"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
