'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

interface InviteAcceptanceCardProps {
  inviteId: string;
  session: any;
  onSuccess: (orgId: string) => void;
  onDismiss: () => void;
}

const ROLE_CAPABILITIES: Record<string, { label: string; bullets: string[] }> = {
  owner: {
    label: 'Owner',
    bullets: [
      'Full storefront control and domain configuration',
      'Manage team members, roles, and ownership transfers',
      'Access billing, financial telemetry, and payout withdrawals',
      'Manage catalog items, orders, and customer support'
    ]
  },
  admin: {
    label: 'Administrator',
    bullets: [
      'Manage storefront catalog items and categories',
      'Create and manage promo codes and influencer campaigns',
      'Process customer orders, fulfillment, and refunds',
      'Invite team members and manage store communications'
    ]
  },
  operations: {
    label: 'Operations Specialist',
    bullets: [
      'View and update storefront catalog items',
      'Process incoming customer orders and shipments',
      'Update tracking numbers and fulfillment status',
      'View store analytics and inventory counts'
    ]
  },
  support: {
    label: 'Support Representative',
    bullets: [
      'View customer orders and order status history',
      'Reply to customer inquiries and support messages',
      'Manage and reply to customer product reviews',
      'View basic product information'
    ]
  },
  analyst: {
    label: 'Store Analyst',
    bullets: [
      'View revenue reports, sales telemetry, and analytics',
      'Monitor inventory performance and catalog stats',
      'View active promo codes and campaign metrics'
    ]
  }
};

export default function InviteAcceptanceCard({
  inviteId,
  session,
  onSuccess,
  onDismiss
}: InviteAcceptanceCardProps) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  const [isLoading, setIsLoading] = useState(true);
  const [details, setDetails] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isAccepting, setIsAccepting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Load invitation & organization details from API
  useEffect(() => {
    let isMounted = true;
    const fetchDetails = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`${API_URL}/organizations/invitations/details/${inviteId}`);
        if (!res.ok) {
          throw new Error('Invitation not found or no longer active.');
        }
        const data = await res.json();
        if (isMounted) {
          if (!data.valid) {
            setErrorMsg(data.error || 'This invitation has expired or is invalid.');
          } else {
            setDetails(data);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Failed to load invitation details:", err);
          setErrorMsg(err.message || 'Could not load invitation details.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchDetails();
    return () => { isMounted = false; };
  }, [inviteId, API_URL]);

  // Handle Accept Invitation action
  const handleAccept = async () => {
    if (isAccepting) return;
    setIsAccepting(true);
    try {
      const { data, error } = await authClient.organization.acceptInvitation({
        invitationId: inviteId
      });

      if (error) {
        throw new Error(error.message || 'Failed to accept invitation.');
      }

      setIsSuccess(true);
      const targetOrgId = data?.invitation?.organizationId || details?.organization?.id;

      if (targetOrgId) {
        try {
          await authClient.organization.setActive({
            organizationId: targetOrgId
          });
        } catch { /* ignore */ }
      }

      setTimeout(() => {
        if (targetOrgId) {
          onSuccess(targetOrgId);
        } else {
          onDismiss();
        }
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error accepting invitation.');
    } finally {
      setIsAccepting(false);
    }
  };

  // Handle Sign Out to switch account
  const handleSwitchAccount = async () => {
    try {
      await authClient.signOut();
      window.location.reload();
    } catch (err) {
      console.error("Sign out error:", err);
    }
  };

  // ─── 1. Loading State ───
  if (isLoading) {
    return (
      <div className="min-h-screen w-screen flex items-center justify-center bg-surface-bg dark:bg-[#0F1110] p-4">
        <div className="bg-white dark:bg-dark-card border border-gray-100 dark:border-dark-border rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 text-brand-500">
            <i className="ph ph-spinner animate-spin text-2xl" />
          </div>
          <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100">Verifying Workspace Invitation</h3>
          <p className="text-[12px] text-ink-muted dark:text-gray-400 font-mono">Retrieving organization details and role permissions...</p>
        </div>
      </div>
    );
  }

  // ─── 2. Invalid / Expired State ───
  if (errorMsg || !details?.valid) {
    return (
      <div className="min-h-screen w-screen flex items-center justify-center bg-surface-bg dark:bg-[#0F1110] p-4">
        <div className="bg-white dark:bg-dark-card border border-red-100 dark:border-red-900/30 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-900/20 text-red-500 border border-red-100 dark:border-red-800/30 mx-auto">
            <i className="ph-fill ph-warning-circle text-3xl" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-ink-dark dark:text-gray-100">Invitation Invalid or Expired</h2>
            <p className="text-[12px] text-ink-muted dark:text-gray-400">
              {errorMsg || 'This invitation link is no longer active, has expired, or was already revoked by the storefront administrator.'}
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={onDismiss}
              className="w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.98] text-white text-[12px] font-bold py-2.5 px-4 rounded-xl transition-all shadow-sm"
            >
              Continue to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { invitation, organization } = details;
  const roleKey = (invitation.role || 'analyst').toLowerCase();
  const roleInfo = ROLE_CAPABILITIES[roleKey] || ROLE_CAPABILITIES['analyst'];

  // Check email mismatch
  const activeEmail = session?.user?.email;
  const isEmailMismatch = activeEmail && invitation.email && activeEmail.toLowerCase() !== invitation.email.toLowerCase();

  // ─── 3. Success State ───
  if (isSuccess) {
    return (
      <div className="min-h-screen w-screen flex items-center justify-center bg-surface-bg dark:bg-[#0F1110] p-4">
        <div className="bg-white dark:bg-dark-card border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-5">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 border border-emerald-100 dark:border-emerald-800/30 mx-auto animate-bounce">
            <i className="ph-fill ph-check-circle text-4xl" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink-dark dark:text-gray-100">Welcome to {organization.name}!</h2>
            <p className="text-[12px] text-ink-muted dark:text-gray-400">
              You are now a registered <strong className="text-ink-dark dark:text-gray-200">{roleInfo.label}</strong> in this storefront. Redirecting to your workspace...
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">
            <i className="ph ph-spinner animate-spin text-sm" />
            <span>Loading workspace dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  // ─── 4. Email Mismatch Warning State ───
  if (isEmailMismatch) {
    return (
      <div className="min-h-screen w-screen flex items-center justify-center bg-surface-bg dark:bg-[#0F1110] p-4">
        <div className="bg-white dark:bg-dark-card border border-amber-200 dark:border-amber-900/40 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-500 border border-amber-200 dark:border-amber-800/30 mx-auto">
            <i className="ph-fill ph-user-switch text-3xl" />
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-bold text-ink-dark dark:text-gray-100">Invitation Intended for Another Account</h2>
            <p className="text-[12px] text-ink-muted dark:text-gray-400 leading-relaxed">
              This invitation to join <strong className="text-ink-dark dark:text-gray-200">{organization.name}</strong> was sent to{' '}
              <span className="font-mono text-brand-600 dark:text-brand-400 font-bold">{invitation.redactedEmail}</span>.
              <br />
              You are currently logged in as <span className="font-mono font-medium text-ink-dark dark:text-gray-200">{activeEmail}</span>.
            </p>
          </div>

          <div className="bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 rounded-xl p-3 text-left space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-bold text-amber-700 dark:text-amber-400">
              <i className="ph ph-info text-sm" />
              <span>What should you do?</span>
            </div>
            <p className="text-[10px] text-amber-700/80 dark:text-amber-400/80">
              Please sign out and log in with <strong className="font-mono">{invitation.redactedEmail}</strong> to accept this invitation.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={handleSwitchAccount}
              className="w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.98] text-white text-[12px] font-bold py-2.5 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <i className="ph ph-sign-out text-sm" />
              <span>Sign Out & Switch Account</span>
            </button>
            <button
              onClick={onDismiss}
              className="w-full bg-gray-50 dark:bg-dark-hover hover:bg-gray-100 dark:hover:bg-gray-800 text-ink-muted dark:text-gray-400 text-[12px] font-medium py-2.5 px-4 rounded-xl transition-all"
            >
              Ignore & Continue as {activeEmail}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── 5. Valid Invitation Card (Ready to Accept) ───
  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-surface-bg dark:bg-[#0F1110] p-4">
      <div className="bg-white dark:bg-dark-card border border-gray-100 dark:border-dark-border rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden transition-all">
        {/* Banner / Header */}
        <div className="bg-gradient-to-r from-brand-500/10 via-brand-500/5 to-transparent dark:from-brand-950/40 p-6 border-b border-gray-100 dark:border-dark-border">
          <div className="flex items-center gap-4">
            {organization.logo ? (
              <img
                src={organization.logo}
                alt={organization.name}
                className="w-14 h-14 rounded-2xl object-cover border border-gray-200 dark:border-dark-border shadow-sm flex-shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-brand-500 text-white font-bold text-xl flex items-center justify-center shadow-md flex-shrink-0">
                {organization.name.substring(0, 2).toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-mono font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest">
                Storefront Invitation
              </span>
              <h1 className="text-lg font-bold text-ink-dark dark:text-gray-100 truncate">
                {organization.name}
              </h1>
              <div className="flex items-center gap-3 mt-1 text-[11px] text-ink-muted dark:text-gray-400 font-mono">
                <span className="flex items-center gap-1">
                  <i className="ph ph-users text-sm text-brand-500" />
                  {organization.memberCount} {organization.memberCount === 1 ? 'member' : 'members'}
                </span>
                <span>•</span>
                <span className="truncate">By {invitation.inviterName}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-5">
          {/* Invited Role Info */}
          <div className="bg-surface-bg dark:bg-[#151817] border border-gray-100 dark:border-dark-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-ink-muted dark:text-gray-400 uppercase tracking-wider">
                Invited Role
              </span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800/40">
                {roleInfo.label}
              </span>
            </div>

            <p className="text-[11px] text-ink-muted dark:text-gray-400 font-medium">
              What you will be able to do in this workspace:
            </p>

            <ul className="space-y-2">
              {roleInfo.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2 text-[11px] text-ink-dark dark:text-gray-300">
                  <i className="ph-fill ph-check-circle text-brand-500 text-sm mt-0.5 flex-shrink-0" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Target Email Banner */}
          <div className="flex items-center justify-between text-[11px] text-ink-muted dark:text-gray-400 bg-gray-50 dark:bg-dark-hover p-3 rounded-xl border border-gray-100 dark:border-dark-border font-mono">
            <span>Invitation sent to:</span>
            <span className="font-bold text-ink-dark dark:text-gray-200">{invitation.redactedEmail}</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={onDismiss}
              className="flex-1 bg-gray-100 dark:bg-dark-hover hover:bg-gray-200 dark:hover:bg-gray-800 text-ink-dark dark:text-gray-300 font-medium text-[12px] py-2.5 px-4 rounded-xl transition-all"
            >
              Decline
            </button>
            <button
              onClick={handleAccept}
              disabled={isAccepting}
              className="flex-2 w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.98] disabled:opacity-50 text-white font-bold text-[12px] py-2.5 px-4 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              {isAccepting ? (
                <>
                  <i className="ph ph-spinner animate-spin text-sm" />
                  <span>Accepting Invitation...</span>
                </>
              ) : (
                <>
                  <i className="ph-fill ph-check text-sm" />
                  <span>Accept Invitation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
