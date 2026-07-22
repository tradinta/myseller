'use client';

import React, { useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { useParams, useRouter } from 'next/navigation';
import StoreProfileTab from '@/components/StoreProfileTab/StoreProfileTab';
import StoreBillingTab from '@/components/StoreBillingTab';
import StoreSettingsTab from '@/components/StoreSettingsTab';
import StoreVerificationTab from '@/components/StoreVerificationTab';
import StoreMessagesTab from '@/components/StoreMessagesTab';
import styles from './StoreDetails.module.css';

interface OrgDetails {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: string;
  metadata?: string | null;
  owner: {
    name: string;
    email: string;
  } | null;
  rejectReason?: string | null;
  rejectNotes?: string | null;
}

export default function StoreDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const activeTab = (params?.tab as 'profile' | 'plans' | 'settings' | 'verification') || 'profile';

  const { data: activeOrg, isPending: isActiveOrgPending } = authClient.useActiveOrganization();
  const { data: userOrgs, isPending: isListPending } = authClient.useListOrganizations();
  const [details, setDetails] = useState<OrgDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);

  // Onboarding progress checklist state (needed for logo check update)
  const [checklist, setChecklist] = useState([
    { id: '1', text: 'Create organization storefront', completed: true },
    { id: '2', text: 'Configure public contact details', completed: false },
    { id: '3', text: 'Upload brand logo asset', completed: false },
    { id: '4', text: 'Enforce team two-factor authentication', completed: true },
    { id: '5', text: 'Link payout method and bank credentials', completed: false },
  ]);

  // Interactive state for Verification
  const [verificationState, setVerificationState] = useState<'unverified' | 'wizard' | 'pending' | 'verified' | 'rejected'>('unverified');

  // Fetch store details
  useEffect(() => {
    if (isActiveOrgPending || isListPending) return;

    if (!currentOrg) {
      setLoading(false);
      return;
    }

    const fetchDetails = async () => {
      try {
        setLoading(true);
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${API_URL}/organizations/details/${currentOrg.id}`);
        if (!res.ok) {
          throw new Error('Failed to load store details.');
        }
        const data = await res.json();
        setDetails(data);
        if (data.verificationState) {
          setVerificationState(data.verificationState);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Could not fetch storefront specifications.');
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [currentOrg, isActiveOrgPending, isListPending]);

  // Fetch authoritative KYC status from history endpoint on every page load
  // This mirrors what the verification tab does internally, ensuring the badge
  // is always correct regardless of which tab is active.
  useEffect(() => {
    if (!currentOrg?.id) return;

    const fetchKycStatus = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${API_URL}/organizations/details/${currentOrg.id}/kyc/history`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.length > 0) {
          const latestStatus = data[0].status;
          if (latestStatus === 'pending') setVerificationState('pending');
          else if (latestStatus === 'verified') setVerificationState('verified');
          else if (latestStatus === 'rejected') setVerificationState('rejected');
        }
      } catch (err) {
        console.error('KYC status check failed:', err);
      }
    };

    fetchKycStatus();
  }, [currentOrg?.id]);

  // Handle redirect of invalid tabs
  useEffect(() => {
    if (!params?.tab) return;
    const validTabs = ['profile', 'plans', 'settings', 'verification'];
    if (!validTabs.includes(params.tab as string)) {
      router.replace('/store/profile');
    }
  }, [params?.tab, router]);

  const isInitialLoading = (isActiveOrgPending || isListPending || loading) && !details;

  const ProfileTabSkeleton = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left animate-pulse">
      {/* Left Column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Brand Card Skeleton */}
        <div className={`p-6 ${styles.glassCard} space-y-6`}>
          <div className="flex items-center justify-between border-b border-gray-800 pb-4">
            <div className={`h-5 w-32 ${styles.pulseBlock}`}></div>
            <div className={`h-8 w-20 ${styles.pulseBlock}`}></div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-6">
              <div className={`w-20 h-20 rounded-sm ${styles.pulseBlock}`}></div>
              <div className="space-y-2">
                <div className={`h-3 w-16 ${styles.pulseBlock}`}></div>
                <div className={`h-8 w-32 ${styles.pulseBlock}`}></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`h-3 w-20 ${styles.pulseBlock}`}></div>
              <div className={`h-10 w-full ${styles.pulseBlock}`}></div>
            </div>
            <div className="space-y-2">
              <div className={`h-3 w-20 ${styles.pulseBlock}`}></div>
              <div className={`h-20 w-full ${styles.pulseBlock}`}></div>
            </div>
          </div>
        </div>

        {/* Contact Card Skeleton */}
        <div className={`p-6 ${styles.glassCard} space-y-6`}>
          <div className="flex items-center justify-between border-b border-gray-800 pb-4">
            <div className={`h-5 w-40 ${styles.pulseBlock}`}></div>
            <div className={`h-8 w-20 ${styles.pulseBlock}`}></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className={`h-3 w-24 ${styles.pulseBlock}`}></div>
              <div className={`h-10 w-full ${styles.pulseBlock}`}></div>
            </div>
            <div className="space-y-2">
              <div className={`h-3 w-24 ${styles.pulseBlock}`}></div>
              <div className={`h-10 w-full ${styles.pulseBlock}`}></div>
            </div>
          </div>
        </div>

        {/* Policies Card Skeleton */}
        <div className={`p-6 ${styles.glassCard} space-y-6`}>
          <div className="flex items-center justify-between border-b border-gray-800 pb-4">
            <div className={`h-5 w-40 ${styles.pulseBlock}`}></div>
            <div className={`h-8 w-20 ${styles.pulseBlock}`}></div>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className={`h-3 w-28 ${styles.pulseBlock}`}></div>
              <div className={`h-16 w-full ${styles.pulseBlock}`}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="space-y-6">
        {/* Live Preview Card Skeleton */}
        <div className={`p-6 ${styles.glassCard} space-y-4`}>
          <div className={`h-5 w-48 ${styles.pulseBlock}`}></div>
          <div className={`h-64 w-full ${styles.pulseBlock}`}></div>
        </div>

        {/* Progress Checklist Skeleton */}
        <div className={`p-6 ${styles.glassCard} space-y-4`}>
          <div className={`h-5 w-44 ${styles.pulseBlock}`}></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className={`w-5 h-5 rounded-full ${styles.pulseBlock}`}></div>
                <div className={`h-3 w-5/6 ${styles.pulseBlock}`}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const MessagesTabSkeleton = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left animate-pulse">
      {/* Left Column: Chat thread list */}
      <div className={`lg:col-span-1 p-4 ${styles.glassCard} space-y-4`}>
        <div className={`h-9 w-full ${styles.pulseBlock}`}></div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center space-x-3 border-b border-gray-800/30 pb-3 last:border-0 last:pb-0">
              <div className={`w-10 h-10 rounded-full ${styles.pulseBlock}`}></div>
              <div className="flex-1 space-y-2">
                <div className="flex justify-between">
                  <div className={`h-3.5 w-24 ${styles.pulseBlock}`}></div>
                  <div className={`h-2.5 w-10 ${styles.pulseBlock}`}></div>
                </div>
                <div className={`h-3 w-36 ${styles.pulseBlock}`}></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: Chat thread viewer */}
      <div className={`lg:col-span-2 p-6 ${styles.glassCard} flex flex-col justify-between space-y-6`} style={{ minHeight: '450px' }}>
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-full ${styles.pulseBlock}`}></div>
            <div className="space-y-1">
              <div className={`h-4 w-28 ${styles.pulseBlock}`}></div>
              <div className={`h-3 w-16 ${styles.pulseBlock}`}></div>
            </div>
          </div>
          <div className={`h-8 w-24 ${styles.pulseBlock}`}></div>
        </div>
        
        {/* Message Bubbles */}
        <div className="flex-1 space-y-4 overflow-y-auto">
          <div className="flex justify-start">
            <div className="space-y-1 max-w-[70%]">
              <div className={`h-12 w-48 rounded-sm ${styles.pulseBlock}`}></div>
              <div className={`h-2.5 w-12 ${styles.pulseBlock}`}></div>
            </div>
          </div>
          <div className="flex justify-end">
            <div className="space-y-1 max-w-[70%] flex flex-col items-end">
              <div className={`h-10 w-56 rounded-sm ${styles.pulseBlock}`} style={{ backgroundColor: 'var(--brand-500)', opacity: 0.3 }}></div>
              <div className={`h-2.5 w-12 ${styles.pulseBlock}`}></div>
            </div>
          </div>
          <div className="flex justify-start">
            <div className="space-y-1 max-w-[70%]">
              <div className={`h-14 w-64 rounded-sm ${styles.pulseBlock}`}></div>
              <div className={`h-2.5 w-12 ${styles.pulseBlock}`}></div>
            </div>
          </div>
        </div>

        {/* Message Input skeleton */}
        <div className="flex items-center space-x-3 border-t border-gray-800 pt-4">
          <div className={`h-10 flex-1 ${styles.pulseBlock}`}></div>
          <div className={`w-10 h-10 rounded-sm ${styles.pulseBlock}`}></div>
        </div>
      </div>
    </div>
  );

  const PlansTabSkeleton = () => (
    <div className="space-y-6 text-left animate-pulse">
      {/* Plan telemetry card skeleton */}
      <div className={`p-6 ${styles.glassCard} grid grid-cols-1 lg:grid-cols-3 gap-6`}>
        <div className="lg:col-span-2 space-y-4">
          <div className="space-y-2">
            <div className={`h-5 w-56 ${styles.pulseBlock}`}></div>
            <div className={`h-3 w-36 ${styles.pulseBlock}`}></div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <div className={`h-3.5 w-28 ${styles.pulseBlock}`}></div>
              <div className={`h-3.5 w-24 ${styles.pulseBlock}`}></div>
            </div>
            <div className={`h-4 w-full rounded-sm ${styles.pulseBlock}`}></div>
          </div>
        </div>
        <div className="lg:col-span-1 flex flex-col justify-center items-start lg:items-end space-y-3">
          <div className={`h-8 w-24 ${styles.pulseBlock}`}></div>
          <div className={`h-10 w-full lg:w-48 ${styles.pulseBlock}`}></div>
        </div>
      </div>

      {/* Pricing cards skeleton grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`p-6 ${styles.glassCard} space-y-6 flex flex-col justify-between`} style={{ minHeight: '350px' }}>
            <div className="space-y-4">
              <div className={`h-5 w-20 ${styles.pulseBlock}`}></div>
              <div className="space-y-2">
                <div className={`h-8 w-24 ${styles.pulseBlock}`}></div>
                <div className={`h-3.5 w-36 ${styles.pulseBlock}`}></div>
              </div>
              <div className="border-t border-gray-800 pt-4 space-y-3">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="flex items-center space-x-2">
                    <div className={`w-4 h-4 rounded-full ${styles.pulseBlock}`}></div>
                    <div className={`h-3 w-5/6 ${styles.pulseBlock}`}></div>
                  </div>
                ))}
              </div>
            </div>
            <div className={`h-10 w-full ${styles.pulseBlock}`}></div>
          </div>
        ))}
      </div>
    </div>
  );

  const SettingsTabSkeleton = () => (
    <div className="space-y-6 text-left animate-pulse">
      {/* Section 1: Privacy Card */}
      <div className={`p-6 ${styles.glassCard} space-y-6`}>
        <div className={`h-6 w-56 border-b border-gray-800 pb-2 ${styles.pulseBlock}`}></div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start justify-between py-2 border-b border-gray-800/30 last:border-0">
              <div className="space-y-1.5 flex-1 max-w-[80%]">
                <div className={`h-4 w-40 ${styles.pulseBlock}`}></div>
                <div className={`h-3 w-full ${styles.pulseBlock}`}></div>
              </div>
              <div className={`w-10 h-6 rounded-full ${styles.pulseBlock}`}></div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Trophy Case */}
      <div className={`p-6 ${styles.glassCard} space-y-6`}>
        <div className="flex justify-between items-center border-b border-gray-800 pb-2">
          <div className={`h-6 w-44 ${styles.pulseBlock}`}></div>
          <div className={`h-4 w-24 ${styles.pulseBlock}`}></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`p-4 rounded-sm border border-gray-800 flex items-center justify-between`}>
              <div className="flex items-center space-x-3">
                <div className={`w-12 h-12 rounded-sm ${styles.pulseBlock}`}></div>
                <div className="space-y-2">
                  <div className={`h-3.5 w-28 ${styles.pulseBlock}`}></div>
                  <div className={`h-2.5 w-40 ${styles.pulseBlock}`}></div>
                </div>
              </div>
              <div className={`w-8 h-5 rounded-full ${styles.pulseBlock}`}></div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Danger Zone */}
      <div className={`p-6 border border-red-900/30 bg-red-950/5 rounded-sm space-y-6`}>
        <div className={`h-6 w-36 ${styles.pulseBlock}`} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}></div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-red-950/20 last:border-0">
              <div className="space-y-1.5 flex-1">
                <div className={`h-4 w-48 ${styles.pulseBlock}`} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}></div>
                <div className={`h-3 w-5/6 ${styles.pulseBlock}`} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}></div>
              </div>
              <div className={`h-10 w-32 ${styles.pulseBlock}`} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const VerificationTabSkeleton = () => (
    <div className="space-y-6 text-left animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className={`h-6 w-48 ${styles.pulseBlock}`}></div>
        <div className={`h-3.5 w-96 ${styles.pulseBlock}`}></div>
      </div>

      {/* Split grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column illustration skeleton */}
        <div className={`md:col-span-1 p-6 ${styles.glassCard} flex flex-col items-center justify-center space-y-6`} style={{ minHeight: '350px' }}>
          <div className={`w-48 h-48 rounded-sm ${styles.pulseBlock}`}></div>
          <div className="space-y-2 w-full text-center">
            <div className={`h-4 w-2/3 mx-auto ${styles.pulseBlock}`}></div>
            <div className={`h-3 w-5/6 mx-auto ${styles.pulseBlock}`}></div>
          </div>
        </div>

        {/* Right Column content skeleton */}
        <div className="md:col-span-2 space-y-6">
          {/* Banner */}
          <div className={`p-5 ${styles.glassCard} border-l-4 border-amber-500/50 flex flex-col sm:flex-row items-center justify-between gap-4`}>
            <div className="flex items-start space-x-3 flex-1">
              <div className={`w-5 h-5 rounded-full ${styles.pulseBlock}`}></div>
              <div className="space-y-2 flex-1">
                <div className={`h-4 w-48 ${styles.pulseBlock}`}></div>
                <div className={`h-3 w-5/6 ${styles.pulseBlock}`}></div>
              </div>
            </div>
            <div className={`h-10 w-32 ${styles.pulseBlock}`}></div>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`p-4 ${styles.glassCard} space-y-3`}>
                <div className={`w-8 h-8 rounded-full ${styles.pulseBlock}`}></div>
                <div className={`h-3.5 w-24 ${styles.pulseBlock}`}></div>
                <div className={`h-2.5 w-full ${styles.pulseBlock}`}></div>
                <div className={`h-2.5 w-5/6 ${styles.pulseBlock}`}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderTabSkeleton = (tab: 'profile' | 'plans' | 'settings' | 'verification' | 'messages') => {
    switch (tab) {
      case 'profile':
        return <ProfileTabSkeleton />;
      case 'messages':
        return <MessagesTabSkeleton />;
      case 'plans':
        return <PlansTabSkeleton />;
      case 'settings':
        return <SettingsTabSkeleton />;
      case 'verification':
        return <VerificationTabSkeleton />;
      default:
        return <ProfileTabSkeleton />;
    }
  };

  if (error) {
    return (
      <div className={styles.loadingContainer}>
        <div className="bg-red-950/20 border border-red-900/50 text-red-400 rounded-sm p-4 flex items-center space-x-2">
          <i className="ph ph-warning-circle text-lg"></i>
          <span className="text-[13px] font-medium">{error}</span>
        </div>
      </div>
    );
  }

  if (!isInitialLoading && (!currentOrg || !details)) {
    return (
      <div className={styles.loadingContainer}>
        <div className={`${styles.glassCard} p-8 text-center space-y-3`}>
          <div className="w-12 h-12 rounded-full bg-[#282D29] flex items-center justify-center mx-auto text-gray-500">
            <i className="ph ph-storefront text-xl"></i>
          </div>
          <h2 className="font-semibold text-[14px]">No active storefront</h2>
          <p className="text-[12px] text-gray-500 max-w-xs mx-auto">
            You must create or join an organization to view storefront details.
          </p>
        </div>
      </div>
    );
  }

  const formattedDate = details ? new Date(details.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }) : '';

  return (
    <div className={styles.scrollContainer}>
      <div className={styles.pageContainer}>
        
        {/* Store Context Header matching user design */}
        <div className={styles.contextHeader}>
          <div className={styles.storeMetaBlock}>
            <div className={styles.logoOuter}>
              {isInitialLoading ? (
                <div className={`${styles.logoInner} ${styles.pulseBlock}`} style={{ backgroundColor: 'var(--hover-bg)' }} />
              ) : details?.logo ? (
                <img 
                  src={details.logo} 
                  className={styles.logoImg}
                  alt={details.name}
                />
              ) : (
                <div className={styles.logoInner}>
                  {details?.name?.substring(0, 2) || 'RS'}
                </div>
              )}
            </div>
            <div className={styles.storeInfoText}>
              <div className={styles.storeTitleRow}>
                {isInitialLoading ? (
                  <div className={`${styles.pulseBlock} h-6 w-48 rounded-sm`} />
                ) : (
                  <h1 className={styles.storeTitle}>{details?.name}</h1>
                )}
                
                {!isInitialLoading && (
                  <>
                    {(verificationState === 'unverified' || verificationState === 'wizard') && (
                      <span className={styles.badgeUnverified}>Unverified</span>
                    )}
                    {verificationState === 'pending' && (
                      <span className={styles.badgePending}>Review Pending</span>
                    )}
                    {verificationState === 'verified' && (
                      <span className={styles.badgeVerified}>Active (Tier 1)</span>
                    )}
                    {verificationState === 'rejected' && (
                      <span className={styles.badgeUnverified} style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}>Rejected</span>
                    )}
                  </>
                )}
                {isInitialLoading && (
                  <div className={`${styles.pulseBlock} h-5 w-20 rounded-sm`} />
                )}
              </div>
              <div className={styles.storeLinksRow}>
                {isInitialLoading ? (
                  <div className={`${styles.pulseBlock} h-3.5 w-64 rounded-sm`} />
                ) : (
                  <>
                    <span>myseller.com/{details?.slug}</span>
                    <span>•</span>
                    <span>Created {formattedDate}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation matching switcher design */}
        <div className={styles.tabNavWrapper}>
          <div className={styles.tabNavInner}>
            {(['profile', 'plans', 'settings', 'verification'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => {
                  router.push(`/store/${tab}`);
                }}
                className={`${styles.tabNavItem} ${activeTab === tab ? styles.tabNavItemActive : ''}`}
              >
                {tab === 'profile' && 'Public Profile'}
                {tab === 'plans' && 'Billing & Plans'}
                {tab === 'settings' && 'Store Settings'}
                {tab === 'verification' && (
                  <>
                    Verification 
                    {!isInitialLoading && (verificationState === 'unverified' || verificationState === 'wizard') && (
                      <span className={styles.pulseDot}></span>
                    )}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Subtab Content Area */}
        <div className={styles.subtabContentArea}>
          <div className={styles.subtabContentInner}>
            {isInitialLoading ? (
              renderTabSkeleton(activeTab)
            ) : (
              <>
                {activeTab === 'profile' && details && currentOrg && (
                  <StoreProfileTab 
                    currentOrg={{
                      id: currentOrg.id,
                      name: currentOrg.name,
                      slug: currentOrg.slug,
                      logo: currentOrg.logo || null
                    }} 
                    details={details} 
                    setDetails={setDetails} 
                    checklist={checklist}
                    setChecklist={setChecklist} 
                  />
                )}
                {activeTab === 'plans' && <StoreBillingTab />}
                {activeTab === 'settings' && currentOrg && details && (
                  <StoreSettingsTab currentOrg={currentOrg} details={details} />
                )}
                {activeTab === 'verification' && currentOrg && (
                  <StoreVerificationTab 
                    state={verificationState} 
                    setState={setVerificationState} 
                    rejectReason={details?.rejectReason}
                    rejectNotes={details?.rejectNotes}
                    orgId={currentOrg.id}
                    details={details}
                  />
                )}
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
