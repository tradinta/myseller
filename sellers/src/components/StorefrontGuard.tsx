'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import AuthScreen from './AuthScreen';
import OnboardingWizard from './OnboardingWizard';
import InviteAcceptanceCard from './InviteAcceptanceCard';

interface StorefrontGuardProps {
  children: React.ReactNode;
}

export default function StorefrontGuard({ children }: StorefrontGuardProps) {
  const pathname = usePathname();

  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const { data: activeOrg, isPending: isActiveOrgPending } = authClient.useActiveOrganization();
  const { data: userOrgs, isPending: isOrgsListPending } = authClient.useListOrganizations();

  // Local state to track if onboarding just completed successfully
  const [createdOrgId, setCreatedOrgId] = useState<string | null>(null);
  const [pendingInviteId, setPendingInviteId] = useState<string | null>(null);

  // 1. Detect query parameters for pending invitations
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const inviteId = urlParams.get('accept-invite') || urlParams.get('inviteId') || urlParams.get('token');
    
    if (inviteId) {
      localStorage.setItem('pending_invite_id', inviteId);
      setPendingInviteId(inviteId);
      // Clean URL param without page reload
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    } else {
      const stored = localStorage.getItem('pending_invite_id');
      if (stored) {
        setPendingInviteId(stored);
      }
    }
  }, []);

  const handleInviteDismiss = () => {
    localStorage.removeItem('pending_invite_id');
    setPendingInviteId(null);
  };

  const handleInviteSuccess = async (orgId: string) => {
    localStorage.removeItem('pending_invite_id');
    setPendingInviteId(null);
    setCreatedOrgId(orgId);
    try {
      await authClient.organization.setActive({
        organizationId: orgId
      });
    } catch { /* ignore */ }
  };

  // Auto-activate first organization if none is active and we are NOT in the wizard success screen
  useEffect(() => {
    if (session && userOrgs && userOrgs.length > 0 && !activeOrg && !isActiveOrgPending && !isOrgsListPending && !createdOrgId && !pendingInviteId) {
      const selectFirstOrg = async () => {
        try {
          await authClient.organization.setActive({
            organizationId: userOrgs[0].id
          });
        } catch (err) {
          console.error("Failed to set active organization", err);
        }
      };
      selectFirstOrg();
    }
  }, [session, userOrgs, activeOrg, isActiveOrgPending, isOrgsListPending, createdOrgId, pendingInviteId]);

  const handleOnboardingSuccess = async (orgId: string) => {
    setCreatedOrgId(orgId);
    try {
      await authClient.organization.setActive({
        organizationId: orgId
      });
    } catch (err) {
      console.error("Error setting active organization", err);
    }
  };

  // Dedicated Login Route (`/login`) Handling
  if (pathname === '/login') {
    if (isSessionPending) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#0F1110]">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-8 h-8 border-2 border-[#7A8C74]/30 border-t-[#7A8C74] rounded-full animate-spin"></div>
            <span className="text-[12px] text-gray-400 font-medium">Checking session...</span>
          </div>
        </div>
      );
    }
    if (session) {
      if (typeof window !== 'undefined') {
        window.location.href = '/sophia';
      }
      return null;
    }
    return <AuthScreen />;
  }

  // Determine global pending initialization
  const isGlobalPending = isSessionPending || (session && (isActiveOrgPending || isOrgsListPending) && !activeOrg && !createdOrgId && !pendingInviteId);

  // 1. Loading State (Confirming Session)
  if (isGlobalPending) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-surface-bg dark:bg-[#0F1110]">
        <style dangerouslySetInnerHTML={{__html: `
          .spinner-logo {
            border: 2.5px solid rgba(122, 140, 116, 0.15);
            border-left-color: #7A8C74;
            border-radius: 50%;
            width: 56px;
            height: 56px;
            animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        `}} />
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="spinner-logo absolute"></div>
            <i className="ph ph-storefront text-2xl text-brand-500 animate-pulse"></i>
          </div>
          <span className="text-[12px] text-ink-muted dark:text-gray-400 font-medium tracking-wide">Confirming authentication...</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated User State (No embedded login UI, no auto redirect, click button to go to login page)
  if (!session) {
    const handleGoToLogin = () => {
      if (typeof window !== 'undefined') {
        const targetLoginUrl = `${window.location.origin}/login`;
        window.location.href = targetLoginUrl;
      }
    };

    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0F1110] px-4 font-sans antialiased text-[13px]">
        <div className="w-full max-w-[400px] rounded-lg border border-[#282D29] bg-[#161917] p-8 text-center shadow-2xl animate-scaleIn">
          <div className="w-14 h-14 rounded-full bg-[#7A8C74]/15 text-[#7A8C74] flex items-center justify-center mx-auto mb-4">
            <i className="ph-fill ph-lock-key text-2xl"></i>
          </div>
          <h2 className="text-[17px] font-bold text-gray-100 tracking-tight mb-2">
            You Are Not Logged In
          </h2>
          <p className="text-[12px] text-gray-400 leading-relaxed mb-6">
            You are currently not signed in. Log in to access your storefront dashboard, inventory, orders, and settings.
          </p>
          <button
            onClick={handleGoToLogin}
            className="w-full py-2.5 bg-[#7A8C74] hover:bg-[#62735C] text-white font-semibold text-[12px] rounded-md transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md active:scale-95"
          >
            <i className="ph-bold ph-sign-in text-sm"></i>
            <span>Log In to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  // 3. Pending Workspace Invitation Card
  if (pendingInviteId) {
    return (
      <InviteAcceptanceCard
        inviteId={pendingInviteId}
        session={session}
        onSuccess={handleInviteSuccess}
        onDismiss={handleInviteDismiss}
      />
    );
  }

  // 4. Authenticated but has NO Storefront (organization) -> Multi-step Wizard
  if (!activeOrg && (!userOrgs || userOrgs.length === 0 || createdOrgId)) {
    return (
      <OnboardingWizard 
        session={session} 
        onSuccess={handleOnboardingSuccess} 
      />
    );
  }

  // 5. Authenticated & Active storefront -> Render dashboard app
  return <>{children}</>;
}
