'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import OnboardingFlow from './influencer/OnboardingFlow';
import InvitesSubtab from './influencer/InvitesSubtab';
import CampaignsSubtab from './influencer/CampaignsSubtab';
import EarningsSubtab from './influencer/EarningsSubtab';

interface Invite {
  id: string;
  organization: {
    name: string;
    logo?: string;
  };
  codeName: string;
  discountType: string;
  discountValue: string;
  payoutType: string;
  payoutValue: string;
  scope: string;
  createdAt: string;
}

interface Campaign {
  id: string;
  organization: {
    name: string;
    logo?: string;
  };
  code: string;
  discountType: string;
  discountValue: string;
  payoutType: string;
  payoutValue: string;
  usesCount: number;
  totalRevenue: string;
  totalPayout: string;
  status: string;
}

interface Transaction {
  id: string;
  orderId: string;
  date: string;
  code: string;
  amount: string;
  earned: number;
}

export default function InfluencerTab() {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  
  // Influencer Profile state
  const [profile, setProfile] = useState<any>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  // Onboarding form state
  const [usernameInput, setUsernameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [isOnboardingSubmit, setIsOnboardingSubmit] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'invites' | 'campaigns' | 'earnings'>('campaigns');
  const [invites, setInvites] = useState<Invite[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [earningsData, setEarningsData] = useState<{
    totalEarnings: number;
    pendingBalance: number;
    transactions: Transaction[];
  }>({ totalEarnings: 0, pendingBalance: 0, transactions: [] });

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [campaignFilter, setCampaignFilter] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch API base URL dynamically
  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };

  // Fetch influencer profile
  const fetchProfile = async () => {
    setIsProfileLoading(true);
    try {
      const res = await fetch(`${getApiUrl()}/influencers/profile`, {
        credentials: 'include',
      });
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProfileLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchProfile();
    }
  }, [session]);

  // Load dashboard data once profile exists
  useEffect(() => {
    if (profile) {
      loadDashboardData();
    }
  }, [profile, campaignFilter]);

  const loadDashboardData = async () => {
    setIsLoadingData(true);
    const API_URL = getApiUrl();
    try {
      // 1. Invites
      const invitesRes = await fetch(`${API_URL}/influencers/invites`, {
        credentials: 'include',
      });
      const invitesData = await invitesRes.json();
      setInvites(Array.isArray(invitesData) ? invitesData : []);

      // 2. Campaigns
      const campaignsRes = await fetch(`${API_URL}/influencers/campaigns?status=${campaignFilter}`, {
        credentials: 'include',
      });
      const campaignsData = await campaignsRes.json();
      setCampaigns(Array.isArray(campaignsData) ? campaignsData : []);

      // 3. Earnings
      const earningsRes = await fetch(`${API_URL}/influencers/earnings`, {
        credentials: 'include',
      });
      const earningsJson = await earningsRes.json();
      setEarningsData(earningsJson);
    } catch (err) {
      console.error('Failed to load influencer metrics:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  // Toast trigger
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Check username availability
  useEffect(() => {
    if (usernameInput.trim().length < 3) {
      setUsernameAvailable(null);
      return;
    }

    const checkTimer = setTimeout(async () => {
      setIsCheckingUsername(true);
      try {
        const res = await fetch(`${getApiUrl()}/influencers/username-available?username=${encodeURIComponent(usernameInput)}`);
        const data = await res.json();
        setUsernameAvailable(data.available);
      } catch (err) {
        setUsernameAvailable(null);
      } finally {
        setIsCheckingUsername(false);
      }
    }, 400);

    return () => clearTimeout(checkTimer);
  }, [usernameInput]);

  // Submit onboarding
  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameAvailable) return;
    setIsOnboardingSubmit(true);
    setOnboardError(null);

    try {
      const res = await fetch(`${getApiUrl()}/influencers/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, bio: bioInput }),
        credentials: 'include',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Onboarding failed.');
      }

      setProfile(data.profile);
      triggerToast('Influencer profile activated successfully!');
    } catch (err: any) {
      setOnboardError(err.message);
    } finally {
      setIsOnboardingSubmit(false);
    }
  };

  // Accept Invite
  const handleAcceptInvite = async (inviteId: string, codeName: string) => {
    try {
      const res = await fetch(`${getApiUrl()}/influencers/invites/${inviteId}/accept`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        triggerToast(`Accepted invite! Code ${codeName} is now live.`);
        loadDashboardData();
      } else {
        triggerToast('Failed to accept invitation.');
      }
    } catch (err) {
      triggerToast('Network error while accepting invite.');
    }
  };

  // Decline Invite
  const handleDeclineInvite = async (inviteId: string) => {
    try {
      const res = await fetch(`${getApiUrl()}/influencers/invites/${inviteId}/decline`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        triggerToast('Declined campaign invitation.');
        loadDashboardData();
      }
    } catch (err) {
      triggerToast('Network error.');
    }
  };

  // Archive Campaign
  const handleArchiveCampaign = async (campaignId: string) => {
    try {
      const res = await fetch(`${getApiUrl()}/influencers/campaigns/${campaignId}/archive`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        triggerToast('Campaign archived successfully.');
        loadDashboardData();
      }
    } catch (err) {
      triggerToast('Network error archiving campaign.');
    }
  };

  // Format Date
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (isSessionPending || (isProfileLoading && session)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] text-ink-muted dark:text-gray-500 font-sans">
        <i className="ph ph-spinner-gap animate-spin text-2xl mb-2 text-brand-500"></i>
        <p className="text-[12px]">Retrieving influencer credentials...</p>
      </div>
    );
  }

  // --- RENDER ONBOARDING FLOW ---
  if (!profile) {
    return (
      <OnboardingFlow
        usernameInput={usernameInput}
        setUsernameInput={setUsernameInput}
        bioInput={bioInput}
        setBioInput={setBioInput}
        usernameAvailable={usernameAvailable}
        isCheckingUsername={isCheckingUsername}
        onboardError={onboardError}
        isOnboardingSubmit={isOnboardingSubmit}
        onSubmit={handleOnboardSubmit}
      />
    );
  }

  // --- RENDER INFLUENCER HUB DASHBOARD ---
  return (
    <div className="w-full text-left space-y-6 animate-scaleIn font-sans antialiased text-[13px] text-ink-dark dark:text-gray-100">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#121413] border border-brand-500 text-white px-4 py-3 rounded-sm text-[12px] flex items-center gap-2 shadow-lg shadow-black/20 animate-slideIn">
          <i className="ph ph-info text-brand-500"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header section with horizontal switcher */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight">Creator Dashboard</h2>
              <span className="text-[11px] bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/10 text-brand-900 dark:text-brand-400 px-2 py-0.5 rounded-xs font-mono font-semibold">
                @{profile.username}
              </span>
            </div>
            <p className="text-[12px] text-ink-muted dark:text-gray-400 mt-1">
              Claim campaign invites, manage custom checkout coupon codes, and monitor your referral metrics.
            </p>
          </div>
        </div>

        {/* Tab switcher: premium minimal horizontal line tabs */}
        <div className="flex gap-8 border-b border-gray-200 dark:border-dark-border w-full">
          {(['invites', 'campaigns', 'earnings'] as const).map(tab => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3.5 text-[13px] font-medium transition-all duration-200 cursor-pointer relative flex items-center gap-2 group ${
                  isActive 
                    ? 'text-ink-dark dark:text-gray-100 font-semibold' 
                    : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
                }`}
              >
                {tab === 'invites' && (
                  <>
                    <i className={`ph-bold ph-envelope text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-brand-500' : 'text-current'}`}></i>
                    <span>Invites</span>
                    {invites.length > 0 && (
                      <span className="ml-1.5 bg-red-500 text-white text-[9px] px-1.5 py-0.25 rounded-full font-mono font-bold">
                        {invites.length}
                      </span>
                    )}
                  </>
                )}
                {tab === 'campaigns' && (
                  <>
                    <i className={`ph-bold ph-tag text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-brand-500' : 'text-current'}`}></i>
                    <span>Campaigns</span>
                  </>
                )}
                {tab === 'earnings' && (
                  <>
                    <i className={`ph-bold ph-currency-dollar text-[15px] transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-brand-500' : 'text-current'}`}></i>
                    <span>Earnings</span>
                  </>
                )}
                
                {/* Micro-animation indicator line */}
                <div 
                  className={`absolute bottom-0 left-0 right-0 h-[2.5px] bg-brand-500 rounded-full transition-all duration-300 transform origin-left ${
                    isActive 
                      ? 'scale-x-100 opacity-100' 
                      : 'scale-x-0 opacity-0 group-hover:scale-x-50 group-hover:opacity-50'
                  }`}
                ></div>
              </button>
            );
          })}
        </div>

        {/* Active subtab title and description block */}
        <div className="pb-2 border-b border-gray-100 dark:border-dark-border/40">
          <h3 className="text-[13px] font-bold text-ink-dark dark:text-gray-100">
            {activeTab === 'invites' && "Pending Shop Offers"}
            {activeTab === 'campaigns' && "Active Creator Campaigns"}
            {activeTab === 'earnings' && "Accrued Commissions Ledger"}
          </h3>
          <p className="text-[12px] text-ink-muted dark:text-gray-500 mt-1 max-w-4xl">
            {activeTab === 'invites' && "Review shop campaign invitations, discount rates, and payouts. Accept invites to generate active promotion codes."}
            {activeTab === 'campaigns' && "Track active creator codes, cart conversions, and lifetime sales generated by your handles."}
            {activeTab === 'earnings' && "Monitor lifetime commission payouts, pending payment balances, and individual discount order logs."}
          </p>
        </div>
      </div>

      {/* Render active subtab */}
      <div className="pt-2">
        {activeTab === 'invites' && (
          <InvitesSubtab
            invites={invites}
            isLoading={isLoadingData}
            onAccept={handleAcceptInvite}
            onDecline={handleDeclineInvite}
            formatDate={formatDate}
          />
        )}

        {activeTab === 'campaigns' && (
          <CampaignsSubtab
            campaigns={campaigns}
            isLoading={isLoadingData}
            filter={campaignFilter}
            setFilter={setCampaignFilter}
            onArchive={handleArchiveCampaign}
          />
        )}

        {activeTab === 'earnings' && (
          <EarningsSubtab
            earningsData={earningsData}
            formatDate={formatDate}
          />
        )}
      </div>
    </div>
  );
}
