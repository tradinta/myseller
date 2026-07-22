'use client';

import React, { useEffect, useState } from 'react';

interface CarouselSlide {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  btnText: string;
  imageUrl: string;
  bannerType: 'CAMPAIGN' | 'SHOPS_COLLAB' | 'CATEGORY';
  campaignId?: string;
  shopIds: string[];
  categorySlug?: string;
  displayOrder: number;
  isActive: boolean;
  impressions: number;
  clicks: number;
  totalSales: string;
}

export default function StaffCarouselPage() {
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [activeCount, setActiveCount] = useState<number>(0);
  const [maxActiveLimit, setMaxActiveLimit] = useState<number>(5);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);

  // Step 1: Type Selection ('CAMPAIGN' | 'SHOPS_COLLAB' | 'CATEGORY')
  const [selectedBannerType, setSelectedBannerType] = useState<'CAMPAIGN' | 'SHOPS_COLLAB' | 'CATEGORY'>('CAMPAIGN');
  const [formStep, setFormStep] = useState<1 | 2>(1);

  // Form Inputs
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [btnText, setBtnText] = useState('Explore Deals');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [campaignId, setCampaignId] = useState('');
  const [categorySlug, setCategorySlug] = useState('laptops');
  const [shopIdsInput, setShopIdsInput] = useState('');
  const [isActiveInput, setIsActiveInput] = useState(true);

  // Confirmation Modal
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

  const fetchSlides = async () => {
    setIsLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const res = await fetch(`${cleanUrl}/marketing/carousel`);
      if (res.ok) {
        const data = await res.json();
        setSlides(data.slides || []);
        setActiveCount(data.activeCount || 0);
        setMaxActiveLimit(data.maxActiveLimit || 5);
      }
    } catch (e) {
      console.error('Failed to fetch carousel slides:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSlides();
  }, []);

  const logStaffAction = async (titleStr: string, type: 'info' | 'warning' | 'critical' = 'info') => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      await fetch(`${cleanUrl}/marketing/audit-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'staff-admin-01',
          title: titleStr,
          device: 'Staff Dashboard Chrome (Windows)',
          type,
          icon: 'ph-slideshow',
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

      const res = await fetch(`${cleanUrl}/upload?folder=banners`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Cloudflare storage banner upload failed.');
      const data = await res.json();
      if (data.url) {
        setImageUrl(data.url);
      }
    } catch (err: any) {
      setConfirmModal({
        isOpen: true,
        title: 'Banner Upload Error',
        message: err.message || 'Image upload failed.',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const openCreateModal = () => {
    setEditingSlideId(null);
    setFormStep(1);
    setSelectedBannerType('CAMPAIGN');
    setTitle('');
    setSubtitle('');
    setBadgeText('');
    setBtnText('Explore Deals');
    setImageUrl('');
    setCampaignId('');
    setCategorySlug('laptops');
    setShopIdsInput('');
    setIsActiveInput(true);
    setIsModalOpen(true);
  };

  const handleSaveSlide = async () => {
    if (!title || !imageUrl) {
      setConfirmModal({
        isOpen: true,
        title: 'Missing Required Fields',
        message: 'Please enter a title and upload a banner image.',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
      });
      return;
    }

    setIsProcessing(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

      const shopsArray = shopIdsInput.split(',').map(s => s.trim()).filter(Boolean).slice(0, 5);

      const payload = {
        id: editingSlideId,
        title,
        subtitle,
        badgeText,
        btnText,
        imageUrl,
        bannerType: selectedBannerType,
        campaignId: selectedBannerType === 'CAMPAIGN' ? campaignId : null,
        shopIds: selectedBannerType === 'SHOPS_COLLAB' ? shopsArray : [],
        categorySlug: selectedBannerType === 'CATEGORY' ? categorySlug : null,
        isActive: isActiveInput,
      };

      const res = await fetch(`${cleanUrl}/marketing/carousel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to save slide.');
      }

      await logStaffAction(`Saved carousel banner slide "${title}"`, 'info');
      await fetchSlides();
      setIsModalOpen(false);
    } catch (err: any) {
      setConfirmModal({
        isOpen: true,
        title: 'Banner Quota / Save Error',
        message: err.message || 'Could not save banner.',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetireSlide = (slide: CarouselSlide) => {
    setConfirmModal({
      isOpen: true,
      title: 'Retire Banner Slide',
      message: `Are you sure you want to retire (deactivate) the banner slide "${slide.title.replace('<br/>', ' ')}"? It will free up an active slot.`,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
          const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
          const res = await fetch(`${cleanUrl}/marketing/carousel/${slide.id}/retire`, {
            method: 'POST',
          });
          if (!res.ok) throw new Error('Failed to retire slide.');
          await logStaffAction(`Retired banner slide "${slide.title.replace('<br/>', ' ')}"`, 'warning');
          await fetchSlides();
        } catch (err: any) {
          setConfirmModal({
            isOpen: true,
            title: 'Retire Failed',
            message: err.message || 'Error deactivating slide.',
            onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
          });
        }
      }
    });
  };

  const handleDeleteSlide = (slide: CarouselSlide) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Banner Permanently',
      message: `Are you sure you want to delete "${slide.title.replace('<br/>', ' ')}"? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
          const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
          const res = await fetch(`${cleanUrl}/marketing/carousel/${slide.id}`, {
            method: 'DELETE',
          });
          if (!res.ok) throw new Error('Failed to delete slide.');
          await logStaffAction(`Deleted banner slide "${slide.title.replace('<br/>', ' ')}"`, 'critical');
          await fetchSlides();
        } catch (err: any) {
          setConfirmModal({
            isOpen: true,
            title: 'Delete Failed',
            message: err.message || 'Error deleting slide.',
            onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
          });
        }
      }
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full font-sans">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-gray-200 dark:border-dark-border gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <i className="ph ph-slideshow text-brand-500 text-lg"></i>
            <span className="text-[11px] font-mono uppercase tracking-widest text-brand-500 font-bold">Homepage Banners</span>
          </div>
          <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Carousel Banners & Telemetry</h1>
          <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">
            Manage live buyer homepage banners. Maximum of 5 active slides permitted simultaneously.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Quota Indicator */}
          <div className="px-3 py-1.5 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-dark-border rounded-xs font-mono text-xs text-ink-dark dark:text-gray-200 flex items-center space-x-2">
            <span>Active Quota:</span>
            <span className={`font-bold ${activeCount >= 5 ? 'text-red-500' : 'text-brand-500'}`}>
              {activeCount} / {maxActiveLimit}
            </span>
          </div>

          <button
            onClick={openCreateModal}
            className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-xs text-xs font-bold shadow-sm transition-colors flex items-center cursor-pointer"
          >
            <i className="ph ph-plus mr-1.5 text-base"></i> Add Carousel Banner
          </button>
        </div>
      </div>

      {/* Slide Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 p-12 text-center text-ink-muted font-mono text-xs">Loading carousel banners...</div>
        ) : slides.length === 0 ? (
          <div className="col-span-2 p-12 text-center text-ink-muted bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs">
            <i className="ph ph-slideshow text-3xl mb-2"></i>
            <p className="text-sm font-medium">No carousel banners active.</p>
          </div>
        ) : (
          slides.map((slide) => {
            const ctr = slide.impressions > 0 ? ((slide.clicks / slide.impressions) * 100).toFixed(1) : '0.0';

            return (
              <div key={slide.id} className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs overflow-hidden shadow-sm flex flex-col">
                <div className="relative h-44 bg-gray-100 dark:bg-black/40 overflow-hidden">
                  <img src={slide.imageUrl} alt={slide.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                  
                  <div className="absolute top-3 left-3 flex items-center space-x-2">
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-xs font-mono border ${
                      slide.isActive
                        ? 'bg-green-500 text-white border-green-600'
                        : 'bg-gray-800 text-gray-400 border-gray-700'
                    }`}>
                      {slide.isActive ? 'Active' : 'Retired'}
                    </span>
                    <span className="px-2 py-0.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-mono rounded-xs border border-white/20">
                      {slide.bannerType}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="font-bold text-base leading-tight" dangerouslySetInnerHTML={{ __html: slide.title }}></h3>
                    {slide.subtitle && <p className="text-xs text-gray-300 line-clamp-1 mt-0.5">{slide.subtitle}</p>}
                  </div>
                </div>

                {/* Telemetry Footer */}
                <div className="p-4 bg-gray-50/50 dark:bg-black/10 border-t border-gray-200 dark:border-dark-border flex-1 flex flex-col justify-between">
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="p-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs">
                      <span className="text-[9px] font-mono text-ink-muted uppercase block">Views</span>
                      <span className="text-sm font-bold font-mono text-ink-dark dark:text-gray-100">{slide.impressions}</span>
                    </div>
                    <div className="p-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs">
                      <span className="text-[9px] font-mono text-ink-muted uppercase block">Clicks</span>
                      <span className="text-sm font-bold font-mono text-brand-500">{slide.clicks}</span>
                    </div>
                    <div className="p-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs">
                      <span className="text-[9px] font-mono text-ink-muted uppercase block">CTR %</span>
                      <span className="text-sm font-bold font-mono text-purple-500">{ctr}%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-dark-border/50">
                    <span className="text-xs font-mono text-ink-muted">Sales: KES {slide.totalSales}</span>

                    <div className="flex items-center space-x-2">
                      {slide.isActive && (
                        <button
                          onClick={() => handleRetireSlide(slide)}
                          className="px-2.5 py-1 text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500 hover:text-white border border-amber-500/20 rounded-xs transition-colors cursor-pointer"
                        >
                          Retire Banner
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteSlide(slide)}
                        className="px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-500/10 rounded-xs transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Creation Wizard Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs w-full max-w-lg p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-dark-border">
              <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100">
                {formStep === 1 ? 'Step 1: Choose Banner Target Type' : 'Step 2: Banner Details & Cloudflare Upload'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-200 p-1"><i className="ph ph-x"></i></button>
            </div>

            {/* Step 1: Banner Type Picker */}
            {formStep === 1 ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-muted">First, select what type of destination this banner will promote:</p>

                <div 
                  onClick={() => setSelectedBannerType('CAMPAIGN')}
                  className={`p-4 border rounded-xs cursor-pointer transition-all ${
                    selectedBannerType === 'CAMPAIGN'
                      ? 'border-brand-500 bg-brand-500/5 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-dark-border hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2 font-bold text-xs text-ink-dark dark:text-gray-100">
                    <i className="ph ph-megaphone text-brand-500 text-base"></i>
                    <span>Special Sales Event</span>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">Promotes Black Friday, Flash Sales, or Back to School events.</p>
                </div>

                <div 
                  onClick={() => setSelectedBannerType('SHOPS_COLLAB')}
                  className={`p-4 border rounded-xs cursor-pointer transition-all ${
                    selectedBannerType === 'SHOPS_COLLAB'
                      ? 'border-brand-500 bg-brand-500/5 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-dark-border hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2 font-bold text-xs text-ink-dark dark:text-gray-100">
                    <i className="ph ph-handshake text-brand-500 text-base"></i>
                    <span>Shops Collaboration (Max 5 Shops)</span>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">Features up to 5 participating seller shops in a curated showcase.</p>
                </div>

                <div 
                  onClick={() => setSelectedBannerType('CATEGORY')}
                  className={`p-4 border rounded-xs cursor-pointer transition-all ${
                    selectedBannerType === 'CATEGORY'
                      ? 'border-brand-500 bg-brand-500/5 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-dark-border hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2 font-bold text-xs text-ink-dark dark:text-gray-100">
                    <i className="ph ph-squares-four text-brand-500 text-base"></i>
                    <span>Category Spotlight</span>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">Links directly to a specific product category (e.g. Laptops, Audio).</p>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setFormStep(2)}
                    className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xs cursor-pointer"
                  >
                    Continue to Banner Asset & Details
                  </button>
                </div>
              </div>
            ) : (
              /* Step 2: Banner Details & Cloudflare Upload */
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Banner Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Black Friday Mega Sale '26"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Subtitle / Tagline</label>
                  <input
                    type="text"
                    placeholder="e.g. Up to 30% merchant discounts applied at checkout."
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                  />
                </div>

                {/* Cloudflare File Upload */}
                <div>
                  <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Banner Graphic Image (Cloudflare Storage Upload)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-xs file:border-0 file:text-xs file:font-semibold file:bg-brand-500 file:text-white hover:file:bg-brand-600 cursor-pointer"
                  />
                  {uploadingImage && <p className="text-[11px] text-brand-500 mt-1 font-mono">Uploading banner graphic to Cloudflare R2...</p>}
                  {imageUrl && (
                    <div className="mt-2 flex items-center space-x-2">
                      <img src={imageUrl} alt="Uploaded Banner" className="w-20 h-10 object-cover rounded-xs border border-gray-200" />
                      <span className="text-[10px] text-green-500 font-mono truncate">{imageUrl}</span>
                    </div>
                  )}
                </div>

                {selectedBannerType === 'SHOPS_COLLAB' && (
                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Shop IDs (Comma Separated, Max 5 Shops)</label>
                    <input
                      type="text"
                      placeholder="shop1, shop2, shop3"
                      value={shopIdsInput}
                      onChange={(e) => setShopIdsInput(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                    />
                  </div>
                )}

                {selectedBannerType === 'CATEGORY' && (
                  <div>
                    <label className="block text-xs font-bold text-ink-dark dark:text-gray-200 mb-1">Category Slug</label>
                    <input
                      type="text"
                      placeholder="e.g. laptops"
                      value={categorySlug}
                      onChange={(e) => setCategorySlug(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                    />
                  </div>
                )}

                <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-dark-border">
                  <button
                    onClick={() => setFormStep(1)}
                    className="px-4 py-2 border border-gray-200 dark:border-dark-border text-xs font-semibold rounded-xs text-ink-dark dark:text-gray-300"
                  >
                    Back to Type Selection
                  </button>

                  <button
                    onClick={handleSaveSlide}
                    disabled={isProcessing || uploadingImage}
                    className="px-6 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xs cursor-pointer"
                  >
                    {isProcessing ? 'Saving...' : 'Save & Publish Banner'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Styled Confirmation Modal */}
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
