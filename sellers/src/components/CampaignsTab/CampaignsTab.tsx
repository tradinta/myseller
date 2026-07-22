'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

interface GlobalCampaignItem {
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
  recruitType: string;
  enrollmentCurrent: number;
  enrollmentMax?: number;
  status: string;
  isEnrolled: boolean;
  enrolledProducts?: any[];
}

export default function CampaignsTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id;

  const [campaigns, setCampaigns] = useState<GlobalCampaignItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Opt-in Modal States
  const [selectedCampaign, setSelectedCampaign] = useState<GlobalCampaignItem | null>(null);
  const [isOptInOpen, setIsOptInOpen] = useState(false);
  const [sellerProducts, setSellerProducts] = useState<any[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState(false);

  // Product submission selections: { [productId]: { campaignPrice: string, selected: boolean } }
  const [productInputs, setProductInputs] = useState<Record<string, { campaignPrice: string; selected: boolean }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCampaigns = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const url = orgId ? `${cleanUrl}/marketing/global-campaigns?orgId=${orgId}` : `${cleanUrl}/marketing/global-campaigns`;
      
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to retrieve active global campaigns.');
      const data = await res.json();
      setCampaigns(data);
    } catch (err: any) {
      setError(err.message || 'Error connecting to campaigns API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [orgId]);

  const openOptInModal = async (campaign: GlobalCampaignItem) => {
    setSelectedCampaign(campaign);
    setIsOptInOpen(true);
    if (!orgId) return;

    setIsProductsLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const res = await fetch(`${cleanUrl}/products?orgId=${orgId}`);
      if (res.ok) {
        const data = await res.json();
        setSellerProducts(data);

        // Pre-fill inputs with default calculated campaign discount
        const inputs: Record<string, { campaignPrice: string; selected: boolean }> = {};
        data.forEach((p: any) => {
          const origPrice = Number(p.price) || 0;
          const minDisc = campaign.reqMerchantDiscount || 15;
          const recPrice = (origPrice * (1 - minDisc / 100)).toFixed(2);

          // Check if already submitted
          const existing = campaign.enrolledProducts?.find((ep: any) => ep.productId === p.id);
          inputs[p.id] = {
            campaignPrice: existing ? String(existing.campaignPrice) : recPrice,
            selected: Boolean(existing),
          };
        });
        setProductInputs(inputs);
      }
    } catch (err) {
      console.error('Failed to load seller products:', err);
    } finally {
      setIsProductsLoading(false);
    }
  };

  const handleToggleProduct = (productId: string) => {
    setProductInputs((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        selected: !prev[productId]?.selected,
      },
    }));
  };

  const handlePriceChange = (productId: string, price: string) => {
    setProductInputs((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        campaignPrice: price,
        selected: true,
      },
    }));
  };

  const handleSubmitOptIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign || !orgId) return;

    const selectedItems = Object.entries(productInputs)
      .filter(([_, val]) => val.selected && Number(val.campaignPrice) > 0)
      .map(([productId, val]) => ({
        productId,
        campaignPrice: Number(val.campaignPrice),
      }));

    if (selectedItems.length === 0) {
      alert('Please select at least one product and enter a campaign sale price.');
      return;
    }

    setIsSubmitting(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

      const res = await fetch(`${cleanUrl}/marketing/global-campaigns/${selectedCampaign.id}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          items: selectedItems,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to submit campaign enrollment.');
      }

      alert(`Successfully submitted ${selectedItems.length} products to ${selectedCampaign.name}! Items are auto-approved.`);
      setIsOptInOpen(false);
      fetchCampaigns();
    } catch (err: any) {
      alert(err.message || 'An error occurred during submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-scaleIn font-sans antialiased text-[13px] text-[#262422] dark:text-gray-100">
      
      {/* Intro Banner */}
      <div className="bg-[#7A8C74]/10 border border-[#7A8C74]/20 rounded-md p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#262422] dark:text-gray-100 flex items-center gap-2">
            <i className="ph-bold ph-megaphone text-[#7A8C74] text-lg"></i>
            <span>Platform-Wide Special Sales & Occasion Events</span>
          </h3>
          <p className="text-[12px] text-[#524F4B] dark:text-gray-400 max-w-2xl">
            Join high-traffic platform shopping events (Black Friday, Flash Sales, Back to School). Submit your products with discount prices to gain homepage banner visibility and sales lift.
          </p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <span className="px-3 py-1 bg-[#7A8C74] text-white text-[11px] font-bold rounded-xs uppercase tracking-wider">
            All Sellers Eligible
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Campaigns Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-[#8A8681] dark:text-gray-500 font-mono">
          Loading platform sales events...
        </div>
      ) : campaigns.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#121413] border border-[#E1E5DF] dark:border-[#282D29] rounded-md">
          <p className="text-[#8A8681]">No active global campaigns at this time.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((c) => {
            const isLive = c.status === 'live';
            const isRecruiting = c.status === 'recruiting';

            return (
              <div 
                key={c.id} 
                className="bg-white dark:bg-[#121413] border border-[#E1E5DF] dark:border-[#282D29] rounded-md p-6 flex flex-col justify-between shadow-sm hover:border-[#7A8C74] transition-all relative overflow-hidden group"
              >
                <div className="space-y-4">
                  {/* Status & Recruit Badge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {isLive ? (
                        <span className="px-2.5 py-0.5 rounded-xs text-[10px] font-bold bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/20 uppercase tracking-wider flex items-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 animate-pulse"></div> Live Event
                        </span>
                      ) : isRecruiting ? (
                        <span className="px-2.5 py-0.5 rounded-xs text-[10px] font-bold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20 uppercase tracking-wider">
                          Open For Sellers
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-xs text-[10px] font-bold bg-gray-500/10 text-gray-500 border border-gray-500/20 uppercase tracking-wider">
                          Event Ended
                        </span>
                      )}

                      {c.isEnrolled && (
                        <span className="px-2 py-0.5 rounded-xs text-[10px] font-bold bg-[#7A8C74] text-white flex items-center gap-1">
                          <i className="ph-bold ph-check"></i> Enrolled
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] font-mono text-[#8A8681]">{c.startDate} - {c.endDate}</span>
                  </div>

                  {/* Campaign Title & Description */}
                  <div>
                    <h3 className="text-base font-bold text-[#262422] dark:text-gray-100 group-hover:text-[#7A8C74] transition-colors">{c.name}</h3>
                    {c.description && (
                      <p className="text-[12px] text-[#524F4B] dark:text-gray-400 mt-1 leading-relaxed line-clamp-2">
                        {c.description}
                      </p>
                    )}
                  </div>

                  {/* Conditions Card */}
                  <div className="bg-[#FAF9F6] dark:bg-[#1A1D1B] border border-[#E1E5DF] dark:border-[#282D29] p-3 rounded-xs space-y-2">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-[#8A8681]">Required Min Discount:</span>
                      <span className="font-bold text-[#262422] dark:text-gray-100 font-mono">{c.reqCondition}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-[#8A8681]">Approval Policy:</span>
                      <span className="font-semibold text-green-600 dark:text-green-400">Instant Auto-Approval</span>
                    </div>
                  </div>
                </div>

                {/* Footer / Opt-in Action */}
                <div className="pt-6 border-t border-[#E1E5DF] dark:border-[#282D29] mt-6 flex items-center justify-between">
                  <div className="text-[11px] font-mono text-[#8A8681]">
                    <span>{c.enrollmentCurrent} Merchants Joined</span>
                  </div>

                  <button
                    onClick={() => openOptInModal(c)}
                    disabled={!isRecruiting && !isLive}
                    className={`px-4 py-2 text-[12px] font-bold rounded-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                      c.isEnrolled
                        ? 'bg-gray-100 dark:bg-[#1A1D1B] text-[#262422] dark:text-gray-200 hover:bg-gray-200'
                        : 'bg-[#7A8C74] hover:bg-[#687963] text-white shadow-sm'
                    }`}
                  >
                    <span>{c.isEnrolled ? 'Manage Submissions' : 'Join Special Sale'}</span>
                    <i className="ph-bold ph-arrow-right"></i>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Opt-In Modal Drawer */}
      {isOptInOpen && selectedCampaign && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-[700px] bg-white dark:bg-[#121413] border border-[#E1E5DF] dark:border-[#282D29] rounded-md shadow-2xl p-6 space-y-6 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-[#E1E5DF] dark:border-[#282D29] shrink-0">
              <div>
                <span className="text-[10px] font-bold text-[#7A8C74] uppercase tracking-wider font-mono">Special Sale Enrollment</span>
                <h3 className="text-lg font-bold text-[#262422] dark:text-gray-100">{selectedCampaign.name}</h3>
                <p className="text-[12px] text-[#8A8681] mt-0.5">
                  Select inventory items and set sale prices (Min required discount: <span className="font-bold text-[#262422] dark:text-gray-200 font-mono">{selectedCampaign.reqMerchantDiscount}%</span>). Submissions auto-approve.
                </p>
              </div>
              <button onClick={() => setIsOptInOpen(false)} className="text-[#8A8681] hover:text-[#262422] text-xl">
                <i className="ph ph-x"></i>
              </button>
            </div>

            {/* Product Picker List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {isProductsLoading ? (
                <div className="p-8 text-center text-[#8A8681] font-mono">Loading inventory catalog...</div>
              ) : sellerProducts.length === 0 ? (
                <div className="p-8 text-center text-[#8A8681]">No inventory items found. Add products to your shop catalog first.</div>
              ) : (
                sellerProducts.map((p) => {
                  const inputState = productInputs[p.id] || { campaignPrice: '', selected: false };
                  const origPrice = Number(p.price) || 0;
                  const enteredPrice = Number(inputState.campaignPrice) || 0;
                  const discountPct = origPrice > 0 ? ((origPrice - enteredPrice) / origPrice) * 100 : 0;
                  const isValidDisc = discountPct >= (selectedCampaign.reqMerchantDiscount - 0.01);

                  return (
                    <div 
                      key={p.id}
                      className={`p-4 border rounded-sm transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                        inputState.selected
                          ? 'border-[#7A8C74] bg-[#7A8C74]/5 dark:bg-[#7A8C74]/10'
                          : 'border-[#E1E5DF] dark:border-[#282D29] bg-white dark:bg-[#161917]'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <input 
                          type="checkbox"
                          checked={inputState.selected}
                          onChange={() => handleToggleProduct(p.id)}
                          className="w-4 h-4 rounded-xs border-gray-300 text-[#7A8C74] focus:ring-[#7A8C74] cursor-pointer"
                        />
                        <div className="w-10 h-10 rounded-xs bg-gray-100 dark:bg-black/20 overflow-hidden shrink-0">
                          {p.media && p.media.length > 0 ? (
                            <img src={p.media[0]} alt={p.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#8A8681]">No Img</div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-[13px] text-[#262422] dark:text-gray-100 truncate">{p.title}</h4>
                          <span className="text-[11px] font-mono text-[#8A8681]">Original: KES {origPrice.toFixed(2)} | Stock: {p.quantity}</span>
                        </div>
                      </div>

                      {/* Sale Price Input */}
                      <div className="flex items-center space-x-3 shrink-0 w-full sm:w-auto">
                        <div className="flex flex-col">
                          <label className="text-[9px] font-mono uppercase text-[#8A8681]">Campaign Sale Price (KES)</label>
                          <input 
                            type="number"
                            placeholder="Sale price"
                            value={inputState.campaignPrice}
                            onChange={(e) => handlePriceChange(p.id, e.target.value)}
                            className="w-32 px-2.5 py-1 bg-white dark:bg-[#0B0F19] border border-gray-300 dark:border-dark-border rounded-xs font-mono text-[12px] text-[#262422] dark:text-gray-100 focus:outline-none focus:border-[#7A8C74]"
                          />
                        </div>

                        <div className="flex flex-col items-end min-w-[70px]">
                          <span className="text-[9px] font-mono uppercase text-[#8A8681]">Discount</span>
                          <span className={`font-mono text-[12px] font-bold ${isValidDisc ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                            {discountPct > 0 ? `-${discountPct.toFixed(0)}%` : '0%'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Submit Footer */}
            <div className="pt-4 border-t border-[#E1E5DF] dark:border-[#282D29] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#8A8681] font-mono">
                {Object.values(productInputs).filter(v => v.selected).length} Products Selected
              </span>

              <div className="flex space-x-3">
                <button 
                  type="button" 
                  onClick={() => setIsOptInOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-dark-border rounded-xs text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSubmitOptIn}
                  disabled={isSubmitting}
                  className="bg-[#7A8C74] hover:bg-[#687963] text-white px-6 py-2 rounded-xs text-[12px] font-bold shadow-sm"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit & Auto-Approve'}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
