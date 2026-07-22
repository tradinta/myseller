import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { authClient, API_URL } from '@/lib/auth-client';
import ProfileInfoTab from './account/ProfileInfoTab';
import SecurityAccessTab from './account/SecurityAccessTab';
import ActivityLogTab, { ActivityItem } from './account/ActivityLogTab';
import SecurityVerificationModal from './account/SecurityVerificationModal';
import MfaSetupModal from './account/MfaSetupModal';
import EmailChangeModal from './account/EmailChangeModal';
import PasswordChangeModal from './account/PasswordChangeModal';
import PasswordResetModal from './account/PasswordResetModal';

interface AccountTabProps {
  subtab?: string;
}

export default function AccountTab({ subtab }: AccountTabProps) {
  const { data: session } = authClient.useSession();
  
  // Resolve activeSubTab directly from the prop (controlled by URL router)
  const activeSubTab = (subtab === 'security' || subtab === 'activity' || subtab === 'info') ? subtab : 'info';

  // Loading States for Skeletons
  const [isEmailLoading, setIsEmailLoading] = useState(true);
  const [isPasswordLoading, setIsPasswordLoading] = useState(true);
  const [isMfaLoading, setIsMfaLoading] = useState(true);
  const [isPasskeysLoading, setIsPasskeysLoading] = useState(true);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [isActivitiesLoading, setIsActivitiesLoading] = useState(true);

  // MFA States
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [showMfaSetupModal, setShowMfaSetupModal] = useState(false);

  // New Modals and Password States
  const [passwordChangedAt, setPasswordChangedAt] = useState<string | null>(null);
  const [showEmailChangeModal, setShowEmailChangeModal] = useState(false);
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);

  // Passkeys States
  const [passkeys, setPasskeys] = useState<Array<{ id: string; name: string; createdAt: string }>>([]);
  const [showPasskeyRegisterForm, setShowPasskeyRegisterForm] = useState(false);
  const [newPasskeyName, setNewPasskeyName] = useState('');

  // Active Sessions States
  const [sessionsList, setSessionsList] = useState<Array<{ id: string; device: string; ipAddress: string; isCurrent: boolean; lastActive: string }>>([]);

  // Activity Log States
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  // Unified Verification Modal States
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationAction, setVerificationAction] = useState<'change-email' | 'change-password' | 'mfa-setup' | 'mfa-disable' | 'passkey-setup' | 'passkey-delete' | 'revoke-session' | null>(null);
  const [pendingActionPayload, setPendingActionPayload] = useState<any>(null);

  // Status Notification Banner
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Fetch activities from API
  const fetchActivities = async () => {
    if (!session?.user?.email) return;
    setIsActivitiesLoading(true);
    try {
      const res = await fetch(`${API_URL}/security/activity-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: session.user.email })
      });
      if (res.ok) {
        const data = await res.json();
        const formatted = data.map((log: any) => ({
          id: log.id,
          title: log.title,
          timestamp: log.createdAt,
          device: log.device,
          ipAddress: log.ipAddress,
          icon: log.icon,
          type: log.type
        }));
        setActivities(formatted);
      }
    } catch (err) {
      console.error('Failed to fetch activities', err);
    } finally {
      setIsActivitiesLoading(false);
    }
  };

  // Helper to log activities persistently
  const addActivity = async (title: string) => {
    if (!session?.user?.email) return;
    try {
      const type = title.toLowerCase().includes('deactivate') || title.toLowerCase().includes('delete') || title.toLowerCase().includes('remove') ? 'warning' : 'success';
      const icon = title.toLowerCase().includes('factor') ? 'ph-shield-checkered' :
                   title.toLowerCase().includes('passkey') ? 'ph-fingerprint' :
                   title.toLowerCase().includes('password') ? 'ph-lock' :
                   title.toLowerCase().includes('email') ? 'ph-envelope' : 
                   title.toLowerCase().includes('session') ? 'ph-desktop' : 'ph-gear';

      const res = await fetch(`${API_URL}/security/log-activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: session.user.email,
          title,
          type,
          icon
        })
      });
      if (res.ok) {
        fetchActivities();
      }
    } catch (err) {
      console.error('Failed to log activity', err);
    }
  };

  const fetchPasskeys = async () => {
    if (!session?.user?.email) return;
    setIsPasskeysLoading(true);
    try {
      const { data, error } = await authClient.passkey.listUserPasskeys();
      if (data && !error) {
        setPasskeys(data.map((pk: any) => ({
          id: pk.id,
          name: pk.name || 'Unnamed Passkey',
          createdAt: new Date(pk.createdAt || Date.now()).toLocaleDateString()
        })));
      }
    } catch (err) {
      console.error('Failed to fetch passkeys', err);
    } finally {
      setIsPasskeysLoading(false);
    }
  };

  const fetchSessions = async () => {
    if (!session?.user?.email) return;
    setIsSessionsLoading(true);
    try {
      const res = await fetch(`${API_URL}/security/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: session.user.email })
      });
      if (res.ok) {
        const data = await res.json();
        setSessionsList(data);
      }
    } catch (err) {
      console.error('Failed to fetch sessions', err);
    } finally {
      setIsSessionsLoading(false);
    }
  };

  const fetchProfileDetails = async () => {
    if (!session?.user?.email) return;
    setIsPasswordLoading(true);
    try {
      const res = await fetch(`${API_URL}/security/profile-details`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: session.user.email })
      });
      if (res.ok) {
        const data = await res.json();
        setPasswordChangedAt(data.passwordChangedAt);
      }
    } catch (err) {
      console.error('Failed to fetch profile details', err);
    } finally {
      setIsPasswordLoading(false);
    }
  };

  // Fetch security settings on mount
  useEffect(() => {
    if (session?.user?.email) {
      setIsEmailLoading(false);
      fetchPasskeys();
      fetchSessions();
      fetchActivities();
      fetchProfileDetails();
      setIsMfaLoading(true);
      fetch(`${API_URL}/mfa/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: session.user.email })
      })
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.enabled === 'boolean') {
          setMfaEnabled(data.enabled);
        }
      })
      .catch(err => console.error('MFA status fetch failed', err))
      .finally(() => setIsMfaLoading(false));
    }
  }, [session]);

  // Clear status notifications when subtab changes
  useEffect(() => {
    setStatusMsg(null);
  }, [activeSubTab]);

  // Centralized actions requiring security code verification
  const initiateSecurityVerification = (action: typeof verificationAction, payload: any) => {
    setStatusMsg(null);
    setVerificationAction(action);
    setPendingActionPayload(payload);
    setShowVerificationModal(true);
  };

  const handleSendSecurityCode = async (action: string) => {
    if (!action) {
      throw new Error('No security action specified.');
    }
    if (!session?.user?.email) {
      throw new Error('No active user session email found.');
    }
    const res = await fetch(`${API_URL}/mfa/security-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: session.user.email, action })
    });
    if (!res.ok) {
      throw new Error('Failed to generate security verification code on the server.');
    }
  };

  const handleVerifySecurityCode = async (code: string, action: string) => {
    if (!action) {
      throw new Error('No security action specified.');
    }
    if (!session?.user?.email) {
      throw new Error('No active user session email found.');
    }
    const res = await fetch(`${API_URL}/mfa/verify-security-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: session.user.email, action, code })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      try {
        await executeVerifiedAction(action);
        setShowVerificationModal(false);
      } catch (err: any) {
        throw new Error(err.message || 'Action failed.');
      }
    } else {
      throw new Error(data.message || 'Invalid or expired verification code.');
    }
  };

  // Perform the actual action after verification passes
  const executeVerifiedAction = async (action: string) => {
    if (!action) return;

    try {
      if (action === 'change-email') {
        const { error } = await authClient.changeEmail({
          newEmail: pendingActionPayload.newEmail
        });
        if (error) {
          throw new Error(error.message || 'Failed to update email address');
        } else {
          setStatusMsg({ text: 'Email updated successfully!', type: 'success' });
          addActivity(`Changed primary email to ${pendingActionPayload.newEmail}`);
        }
      } else if (action === 'change-password') {
        const { error } = await authClient.changePassword({
          currentPassword: pendingActionPayload.currentPassword,
          newPassword: pendingActionPayload.newPassword,
          revokeOtherSessions: true
        });
        if (error) {
          throw new Error(error.message || 'Failed to change password');
        } else {
          setStatusMsg({ text: 'Password updated successfully!', type: 'success' });
          addActivity('Updated account password');
        }
      } else if (action === 'mfa-setup') {
        const res = await fetch(`${API_URL}/mfa/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: session?.user?.email, code: pendingActionPayload.code })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setMfaEnabled(true);
          setShowMfaSetup(false);
          setTotpCode('');
          setStatusMsg({ text: 'Two-factor authentication (MFA) enabled successfully!', type: 'success' });
          addActivity('Enabled Two-Factor Authentication');
        } else {
          throw new Error(data.message || 'Invalid setup verification code.');
        }
      } else if (action === 'mfa-disable') {
        const res = await fetch(`${API_URL}/mfa/disable`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: session?.user?.email })
        });
        if (res.ok) {
          setMfaEnabled(false);
          setStatusMsg({ text: 'Two-factor authentication disabled successfully.', type: 'success' });
          addActivity('Deactivated Two-Factor Authentication');
        }
      } else if (action === 'passkey-setup') {
        const { error } = await authClient.passkey.addPasskey({
          name: pendingActionPayload.name
        });
        if (!error) {
          setShowPasskeyRegisterForm(false);
          setNewPasskeyName('');
          setStatusMsg({ text: `Passkey "${pendingActionPayload.name}" registered successfully!`, type: 'success' });
          addActivity(`Registered passkey biometric: "${pendingActionPayload.name}"`);
          fetchPasskeys();
        } else {
          setStatusMsg({ text: error.message || 'Failed to register passkey with browser biometric prompt.', type: 'error' });
        }
      } else if (action === 'passkey-delete') {
        const target = passkeys.find(pk => pk.id === pendingActionPayload.id);
        const { error } = await authClient.passkey.deletePasskey({
          id: pendingActionPayload.id
        });
        if (!error) {
          setStatusMsg({ text: 'Passkey deleted successfully.', type: 'success' });
          if (target) {
            addActivity(`Removed passkey biometric: "${target.name}"`);
          }
          fetchPasskeys();
        } else {
          throw new Error(error.message || 'Failed to delete passkey.');
        }
      } else if (action === 'revoke-session') {
        const target = sessionsList.find(s => s.id === pendingActionPayload.id);
        const res = await fetch(`${API_URL}/security/terminate-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ sessionId: pendingActionPayload.id })
        });
        if (res.ok) {
          setStatusMsg({ text: 'Device session logged out successfully.', type: 'success' });
          if (target) {
            addActivity(`Logged out device session: "${target.device}" (${target.ipAddress})`);
          }
          fetchSessions();
        } else {
          throw new Error('Failed to revoke session on server.');
        }
      }
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'An error occurred while executing security action.', type: 'error' });
      throw err;
    }

    // Clean up
    setVerificationAction(null);
    setPendingActionPayload(null);
  };

  // Open the multistep MFA setup modal
  const handleConfigureMfa = async () => {
    setShowMfaSetupModal(true);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Sub tabs navigation */}
      <div className="inline-flex bg-gray-100/80 dark:bg-[#121413] p-1 rounded-sm border border-gray-200/80 dark:border-dark-border/85 shadow-inner w-fit">
        <Link 
          href="/profile/account/info"
          className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-xs text-[12px] font-semibold transition-all duration-200 ${
            activeSubTab === 'info' 
              ? 'bg-white dark:bg-[#1A1D1B] text-brand-900 dark:text-brand-400 shadow-xs border border-gray-200/50 dark:border-dark-border/50' 
              : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 border border-transparent'
          }`}
        >
          <i className="ph ph-user"></i>
          <span>My Account Info</span>
        </Link>
        <Link 
          href="/profile/account/security"
          className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-xs text-[12px] font-semibold transition-all duration-200 ${
            activeSubTab === 'security' 
              ? 'bg-white dark:bg-[#1A1D1B] text-brand-900 dark:text-brand-400 shadow-xs border border-gray-200/50 dark:border-dark-border/50' 
              : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 border border-transparent'
          }`}
        >
          <i className="ph ph-shield-check"></i>
          <span>Security & Access</span>
        </Link>
        <Link 
          href="/profile/account/activity"
          className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-xs text-[12px] font-semibold transition-all duration-200 ${
            activeSubTab === 'activity' 
              ? 'bg-white dark:bg-[#1A1D1B] text-brand-900 dark:text-brand-400 shadow-xs border border-gray-200/50 dark:border-dark-border/50' 
              : 'text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 border border-transparent'
          }`}
        >
          <i className="ph ph-receipt"></i>
          <span>Activity Log</span>
        </Link>
      </div>

      {/* Status banner */}
      {statusMsg && (
        <div className={`p-3.5 rounded-sm flex items-start space-x-2.5 text-[12px] border ${statusMsg.type === 'success' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'} animate-fadeIn`}>
          <i className={`ph-fill ${statusMsg.type === 'success' ? 'ph-check-circle' : 'ph-warning-octagon'} text-base shrink-0 mt-0.5`}></i>
          <p className="flex-1 leading-normal font-medium">{statusMsg.text}</p>
          <button onClick={() => setStatusMsg(null)} className="opacity-70 hover:opacity-100 transition-opacity">
            <i className="ph ph-x text-sm"></i>
          </button>
        </div>
      )}

      {/* Tab Contents */}
      {activeSubTab === 'info' && (
        <ProfileInfoTab 
          session={session} 
          setStatusMsg={setStatusMsg} 
          addActivity={addActivity} 
        />
      )}

      {activeSubTab === 'security' && (
        <SecurityAccessTab 
          session={session}
          mfaEnabled={mfaEnabled}
          passkeys={passkeys}
          sessionsList={sessionsList}
          showMfaSetup={showMfaSetup}
          setShowMfaSetup={setShowMfaSetup}
          totpCode={totpCode}
          setTotpCode={setTotpCode}
          showPasskeyRegisterForm={showPasskeyRegisterForm}
          setShowPasskeyRegisterForm={setShowPasskeyRegisterForm}
          newPasskeyName={newPasskeyName}
          setNewPasskeyName={setNewPasskeyName}
          handleConfigureMfa={handleConfigureMfa}
          triggerEmailUpdateCheck={(newEmail) => initiateSecurityVerification('change-email', { newEmail })}
          triggerPasswordUpdateCheck={(currentPassword, newPassword) => initiateSecurityVerification('change-password', { currentPassword, newPassword })}
          triggerMfaSetupCheck={(code) => initiateSecurityVerification('mfa-setup', { code })}
          triggerMfaDisableCheck={() => initiateSecurityVerification('mfa-disable', null)}
          triggerPasskeySetupCheck={(name) => initiateSecurityVerification('passkey-setup', { name })}
          triggerPasskeyDeleteCheck={(id) => initiateSecurityVerification('passkey-delete', { id })}
          triggerSessionRevokeCheck={(id) => initiateSecurityVerification('revoke-session', { id })}
          passwordChangedAt={passwordChangedAt}
          onTriggerEmailChange={() => setShowEmailChangeModal(true)}
          onTriggerPasswordChange={() => setShowPasswordChangeModal(true)}
          onTriggerPasswordReset={() => setShowPasswordResetModal(true)}
          isEmailLoading={isEmailLoading}
          isPasswordLoading={isPasswordLoading}
          isMfaLoading={isMfaLoading}
          isPasskeysLoading={isPasskeysLoading}
          isSessionsLoading={isSessionsLoading}
        />
      )}

      {activeSubTab === 'activity' && (
        <ActivityLogTab 
          activities={activities} 
          mfaEnabled={mfaEnabled}
          passkeysCount={passkeys.length}
          isLoading={isActivitiesLoading}
          isMfaLoading={isMfaLoading}
          isPasskeysLoading={isPasskeysLoading}
        />
      )}

      {/* Security Action Verification Modal */}
      <SecurityVerificationModal 
        isOpen={showVerificationModal}
        onClose={() => { setShowVerificationModal(false); }}
        actionName={verificationAction || ''}
        userEmail={session?.user?.email || ''}
        onSendCode={handleSendSecurityCode}
        onVerify={handleVerifySecurityCode}
        payload={pendingActionPayload}
        onSuccess={async (label) => {
          if (verificationAction === 'passkey-setup') {
            setShowPasskeyRegisterForm(false);
            setNewPasskeyName('');
            setStatusMsg({ text: `Passkey "${label || 'Biometric'}" registered successfully!`, type: 'success' });
            addActivity(`Registered passkey biometric: "${label || 'Biometric'}"`);
            fetchPasskeys();
          }
          setShowVerificationModal(false);
        }}
      />

      <MfaSetupModal 
        isOpen={showMfaSetupModal}
        onClose={() => { setShowMfaSetupModal(false); }}
        userEmail={session?.user?.email || ''}
        onActivated={() => { setMfaEnabled(true); }}
        addActivity={addActivity}
      />

      <EmailChangeModal 
        isOpen={showEmailChangeModal}
        onClose={() => setShowEmailChangeModal(false)}
        userEmail={session?.user?.email || ''}
        onEmailChanged={() => { window.location.reload(); }}
        addActivity={addActivity}
      />

      <PasswordChangeModal 
        isOpen={showPasswordChangeModal}
        onClose={() => setShowPasswordChangeModal(false)}
        userEmail={session?.user?.email || ''}
        onPasswordChanged={() => { fetchProfileDetails(); }}
        addActivity={addActivity}
      />

      <PasswordResetModal 
        isOpen={showPasswordResetModal}
        onClose={() => setShowPasswordResetModal(false)}
        userEmail={session?.user?.email || ''}
        onPasswordReset={() => { fetchProfileDetails(); }}
        addActivity={addActivity}
      />

    </div>
  );
}
