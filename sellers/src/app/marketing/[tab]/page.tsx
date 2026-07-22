'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import PromotionsTab from '@/components/PromotionsTab/PromotionsTab';
import AffiliatesTab from '@/components/AffiliatesTab/AffiliatesTab';
import CampaignsTab from '@/components/CampaignsTab/CampaignsTab';
import { authClient } from '@/lib/auth-client';

export default function MarketingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const activeTab = (params?.tab as 'campaigns' | 'promotions' | 'affiliates') || 'campaigns';

  const { data: activeOrg, isPending: isOrgPending } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);

  const planMeta = currentOrg?.metadata ? (() => {
    try {
      return JSON.parse(currentOrg.metadata || '{}');
    } catch {
      return {};
    }
  })() : {};
  const currentPlan = (planMeta.plan || 'starter').toLowerCase();
  const isPaid = currentPlan === 'growth' || currentPlan === 'scale';

  React.useEffect(() => {
    if (params?.tab === 'collabs') {
      router.replace('/marketing/campaigns');
    }
  }, [params?.tab, router]);

  if (isOrgPending) {
    return (
      <div className="p-8 w-full flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-2">
          <i className="ph ph-circle-notch animate-spin text-2xl text-[#7A8C74]"></i>
          <span className="text-[12px] text-[#8A8681] font-mono">Loading authorization...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 w-full text-left space-y-6 animate-scaleIn font-sans antialiased text-[13px] text-[#262422] dark:text-gray-100">
      
      {/* Header section with horizontal line switcher */}
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-[#262422] dark:text-gray-100 tracking-tight">Marketing & Special Sales</h1>
          <p className="text-[12px] text-[#524F4B] dark:text-gray-400 mt-1">
            Participate in platform-wide sales events, manage checkout promo codes, and affiliate referral splits.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-8 border-b border-[#E1E5DF] dark:border-[#282D29] w-full">
          {(['campaigns', 'promotions', 'affiliates'] as const).map(tab => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  router.push(`/marketing/${tab}`);
                }}
                className={`pb-3.5 text-[13px] font-medium transition-all duration-200 cursor-pointer relative flex items-center gap-2 group ${
                  isActive 
                    ? 'text-[#262422] dark:text-gray-100 font-semibold' 
                    : 'text-[#8A8681] dark:text-[#626864] hover:text-[#262422] dark:hover:text-gray-200'
                }`}
              >
                {tab === 'campaigns' && (
                  <>
                    <i className={`ph-bold ph-megaphone text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-[#7A8C74]' : 'text-current'}`}></i>
                    <span>Special Sales Events</span>
                  </>
                )}
                {tab === 'promotions' && (
                  <>
                    <i className={`ph-bold ph-ticket text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-[#7A8C74]' : 'text-current'}`}></i>
                    <span>Promo Codes</span>
                  </>
                )}
                {tab === 'affiliates' && (
                  <>
                    <i className={`ph-bold ph-users-three text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-[#7A8C74]' : 'text-current'}`}></i>
                    <span>Affiliates</span>
                  </>
                )}
                
                {/* Micro-animation indicator line */}
                <div 
                  className={`absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#7A8C74] rounded-full transition-all duration-300 transform origin-left ${
                    isActive 
                      ? 'scale-x-100 opacity-100' 
                      : 'scale-x-0 opacity-0 group-hover:scale-x-50 group-hover:opacity-50'
                  }`}
                ></div>
              </button>
            );
          })}
        </div>

        {/* Active subtab title */}
        <div className="pb-2 border-b border-gray-100 dark:border-[#1A1D1B]">
          <h2 className="text-[14px] font-bold text-[#262422] dark:text-gray-100">
            {activeTab === 'campaigns' && "Platform Special Sales & Seasonal Events"}
            {activeTab === 'promotions' && "Promo Codes & Direct Deductions"}
            {activeTab === 'affiliates' && "Affiliate Referral Programs"}
          </h2>
          <p className="text-[12px] text-[#8A8681] dark:text-gray-500 mt-1 max-w-4xl">
            {activeTab === 'campaigns' && "Join Black Friday, Flash Sales, Back to School, and seasonal shopping occasions. Submissions meeting minimum discount rules are auto-approved."}
            {activeTab === 'promotions' && "Configure checkout discount codes, auto-applied cart deductions, or invite creators to promote specific inventory items."}
            {activeTab === 'affiliates' && "Recruit brand advocates, configure custom reward percentages, and track referral commissions driven by partner nodes."}
          </p>
        </div>
      </div>

      {/* Render active subtab component */}
      <div className="pt-2">
        {activeTab === 'campaigns' ? (
          <CampaignsTab />
        ) : isPaid ? (
          <>
            {activeTab === 'promotions' && <PromotionsTab />}
            {activeTab === 'affiliates' && <AffiliatesTab />}
          </>
        ) : (
          <div className="bg-white dark:bg-[#121413] border border-[#E1E5DF] dark:border-[#282D29] rounded-md p-12 text-center max-w-2xl mx-auto my-12 space-y-6 shadow-sm animate-scaleIn">
            <div className="w-16 h-16 bg-[#7A8C74]/10 rounded-full flex items-center justify-center mx-auto text-[#7A8C74]">
              <i className="ph-bold ph-lock text-3xl"></i>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-[#262422] dark:text-gray-100">Upgrade for Custom Promo Codes & Affiliates</h2>
              <p className="text-[13px] text-[#8A8681] dark:text-gray-500 max-w-md mx-auto leading-relaxed">
                Custom promo codes and affiliate marketing are premium features. Special Sales events are available to all sellers, but upgrade your subscription plan to unlock custom discount codes.
              </p>
            </div>
            <div className="pt-4">
              <button
                onClick={() => router.push('/store/plans')}
                className="bg-[#7A8C74] hover:bg-[#687963] text-white font-semibold px-6 py-3 rounded-sm transition-all duration-150 inline-flex items-center gap-2 cursor-pointer shadow-sm text-[13px]"
              >
                <i className="ph-bold ph-sparkle"></i>
                <span>Upgrade Subscription Plan</span>
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
