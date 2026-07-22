import React, { useState } from 'react';
import PasswordOptionModal from './PasswordOptionModal';
import { authClient } from '@/lib/auth-client';

const Skeleton = ({ className }: { className?: string }) => (
  <div className={`animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-[#1F2320] dark:via-[#2F3531] dark:to-[#1F2320] rounded-xs ${className || 'h-4 w-24'}`} />
);

interface SecurityAccessTabProps {
  session: any;
  mfaEnabled: boolean;
  passkeys: Array<{ id: string; name: string; createdAt: string }>;
  sessionsList: Array<{ id: string; device: string; ipAddress: string; isCurrent: boolean; lastActive: string }>;
  showMfaSetup: boolean;
  setShowMfaSetup: (show: boolean) => void;
  totpCode: string;
  setTotpCode: (code: string) => void;
  showPasskeyRegisterForm: boolean;
  setShowPasskeyRegisterForm: (show: boolean) => void;
  newPasskeyName: string;
  setNewPasskeyName: (name: string) => void;
  handleConfigureMfa: () => Promise<void>;
  triggerEmailUpdateCheck: (newEmail: string) => void;
  triggerPasswordUpdateCheck: (currentPass: string, newPass: string) => void;
  triggerMfaSetupCheck: (code: string) => void;
  triggerMfaDisableCheck: () => void;
  triggerPasskeySetupCheck: (name: string) => void;
  triggerPasskeyDeleteCheck: (id: string) => void;
  triggerSessionRevokeCheck: (id: string) => void;
  passwordChangedAt: string | null;
  onTriggerEmailChange: () => void;
  onTriggerPasswordChange: () => void;
  onTriggerPasswordReset: () => void;
  isEmailLoading?: boolean;
  isPasswordLoading?: boolean;
  isMfaLoading?: boolean;
  isPasskeysLoading?: boolean;
  isSessionsLoading?: boolean;
}

export default function SecurityAccessTab({
  session,
  mfaEnabled,
  passkeys,
  sessionsList,
  showMfaSetup,
  setShowMfaSetup,
  totpCode,
  setTotpCode,
  showPasskeyRegisterForm,
  setShowPasskeyRegisterForm,
  newPasskeyName,
  setNewPasskeyName,
  handleConfigureMfa,
  triggerEmailUpdateCheck,
  triggerPasswordUpdateCheck,
  triggerMfaSetupCheck,
  triggerMfaDisableCheck,
  triggerPasskeySetupCheck,
  triggerPasskeyDeleteCheck,
  triggerSessionRevokeCheck,
  passwordChangedAt,
  onTriggerEmailChange,
  onTriggerPasswordChange,
  onTriggerPasswordReset,
  isEmailLoading = false,
  isPasswordLoading = false,
  isMfaLoading = false,
  isPasskeysLoading = false,
  isSessionsLoading = false
}: SecurityAccessTabProps) {
  // Loading & Local Modal States
  const [isConfiguringMfa, setIsConfiguringMfa] = useState(false);
  const [showPasswordOptionModal, setShowPasswordOptionModal] = useState(false);
  const [recoveryCodesAlert, setRecoveryCodesAlert] = useState(false);

  // Local Session Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState('All');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const handleMfaInit = async () => {
    setIsConfiguringMfa(true);
    try {
      await handleConfigureMfa();
    } finally {
      setIsConfiguringMfa(false);
    }
  };

  const handleSignOutUser = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Sign Out Account',
      message: 'Are you sure you want to sign out of your account? You will need to log back in to access your dashboard, orders, and inbox.',
      onConfirm: async () => {
        try {
          await authClient.signOut();
          window.location.href = '/login';
        } catch (err) {
          console.error('Failed to sign out:', err);
        }
        setConfirmModal(null);
      }
    });
  };

  const handleSignOutAllOthers = async () => {
    const others = sessionsList.filter(s => !s.isCurrent);
    if (others.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: 'Sign Out Other Devices',
      message: `Are you sure you want to sign out of the other ${others.length} device(s)? This will terminate their active sessions immediately.`,
      onConfirm: async () => {
        for (const s of others) {
          await triggerSessionRevokeCheck(s.id);
        }
        setConfirmModal(null);
      }
    });
  };

  const handleSignOutSingle = (sessionId: string, deviceName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Sign Out Device',
      message: `Are you sure you want to sign out of "${deviceName}"? This active session will be terminated immediately.`,
      onConfirm: async () => {
        await triggerSessionRevokeCheck(sessionId);
        setConfirmModal(null);
      }
    });
  };

  // Helper to parse device info for modern icons & operating systems
  const getDeviceDetails = (deviceStr: any) => {
    const lower = (typeof deviceStr === 'string' ? deviceStr : String(deviceStr || '')).toLowerCase();
    
    // Browser Details
    let browserIcon = 'ph ph-browser';
    let browserName = 'Web Client';
    
    if (lower.includes('chrome')) {
      browserIcon = 'ph ph-chrome-logo';
      browserName = 'Chrome Browser';
    } else if (lower.includes('safari')) {
      browserIcon = 'ph ph-safari-logo';
      browserName = 'Safari Browser';
    } else if (lower.includes('firefox')) {
      browserIcon = 'ph ph-firefox-logo';
      browserName = 'Firefox Browser';
    } else if (lower.includes('edge')) {
      browserIcon = 'ph ph-microsoft-edge-logo';
      browserName = 'Edge Browser';
    } else if (lower.includes('lumina')) {
      browserIcon = 'ph ph-desktop';
      browserName = 'Lumina Client';
    }

    // OS Details
    let osIcon = 'ph ph-desktop';
    let osName = 'System OS';
    
    if (lower.includes('windows')) {
      osIcon = 'ph-fill ph-windows-logo';
      osName = 'Windows OS';
    } else if (lower.includes('mac') || lower.includes('ios') || lower.includes('iphone') || lower.includes('ipad')) {
      osIcon = 'ph-fill ph-apple-logo';
      osName = lower.includes('mac') ? 'macOS' : 'iOS';
    } else if (lower.includes('android')) {
      osIcon = 'ph-fill ph-android-logo';
      osName = 'Android';
    }

    return { browserIcon, browserName, osIcon, osName };
  };

  // Dynamic list of available devices based on browser parsed OS
  const availableDevices = Array.from(new Set(sessionsList.map(s => {
    const { osName } = getDeviceDetails(s.device);
    return osName;
  })));

  const filteredSessions = sessionsList.filter(s => {
    if (selectedDeviceFilter === 'All') return true;
    const { osName } = getDeviceDetails(s.device);
    return osName === selectedDeviceFilter;
  });

  const itemsPerPage = 5;
  const totalPages = Math.ceil(filteredSessions.length / itemsPerPage);
  const paginatedSessions = filteredSessions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-8 animate-fadeIn text-[13px]">
      
      {/* Section: Core Credentials */}
      <section className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B]/50 flex items-center justify-between">
          <h2 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
            <i className="ph ph-identification-card mr-2 text-ink-muted text-base"></i> Core Credentials
          </h2>
          <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">ID: {session?.user?.id?.substring(0, 10) || 'USR-CORE'}</span>
        </div>
        
        <div className="divide-y divide-gray-100 dark:divide-dark-border/40">
          
          {/* Email Row */}
          <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-gray-50/30 dark:hover:bg-[#151716]/30">
            <div className="flex items-start space-x-4">
              <div className="w-8 h-8 rounded-xs bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                <i className="ph ph-envelope-simple text-ink-muted dark:text-gray-400 text-lg"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono mb-1">Primary Email</span>
                <div className="flex items-center space-x-2">
                  {isEmailLoading ? (
                    <Skeleton className="h-5 w-44 mt-0.5" />
                  ) : (
                    <>
                      <span className="text-[14px] font-medium text-ink-dark dark:text-gray-200">{session?.user?.email || 'No email set'}</span>
                      <i className="ph-fill ph-check-circle text-brand-500 text-sm" title="Verified"></i>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button 
              onClick={onTriggerEmailChange}
              className="w-fit bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-3.5 py-1.5 rounded-sm text-[12px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-xs flex items-center cursor-pointer"
            >
              <i className="ph ph-arrows-left-right mr-1.5 text-ink-muted"></i> Change
            </button>
          </div>

          {/* Password Row */}
          <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-gray-50/30 dark:hover:bg-[#151716]/30">
            <div className="flex items-start space-x-4">
              <div className="w-8 h-8 rounded-xs bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                <i className="ph ph-password text-ink-muted dark:text-gray-400 text-lg"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono mb-1">Master Password</span>
                <span className="text-[16px] tracking-[0.2em] font-bold text-ink-dark dark:text-gray-200 mt-1 leading-none">••••••••••••</span>
                <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-2 flex items-center">
                  <i className="ph ph-clock mr-1"></i> Last Modified: {isPasswordLoading ? (
                    <Skeleton className="h-3 w-24 inline-block ml-1.5" />
                  ) : (
                    passwordChangedAt ? new Date(passwordChangedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Never'
                  )}
                </span>
              </div>
            </div>
            <button 
              onClick={() => setShowPasswordOptionModal(true)}
              className="w-fit bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-3.5 py-1.5 rounded-sm text-[12px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-xs flex items-center cursor-pointer"
            >
              <i className="ph ph-key mr-1.5 text-ink-muted"></i> Update Password
            </button>
          </div>
        </div>
      </section>

      {/* Section: Advanced Protection */}
      <section className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B]/50 flex items-center justify-between">
          <h2 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
            <i className="ph ph-shield-check mr-2 text-ink-muted text-base"></i> Advanced Protection
          </h2>
          <span className="text-[10px] text-ink-muted dark:text-gray-500 hidden sm:block">Hardware and biometric authentication layers.</span>
        </div>
        
        <div className="divide-y divide-gray-100 dark:divide-dark-border/40">
          
          {/* Two-Factor Authentication (MFA) Row */}
          <div className={`p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 transition-colors hover:bg-gray-50/30 dark:hover:bg-[#151716]/30 ${mfaEnabled && !isMfaLoading ? 'border-l-2 border-brand-500' : ''}`}>
            <div className="flex items-start space-x-4 flex-1">
              <div className={`w-8 h-8 rounded-xs flex items-center justify-center shrink-0 border shadow-xs ${isMfaLoading ? 'bg-surface-bg dark:bg-[#121413] border-gray-200 dark:border-dark-border text-ink-muted' : mfaEnabled ? 'bg-green-500/10 border-green-500/20 text-brand-600 dark:text-brand-400' : 'bg-surface-bg dark:bg-[#121413] border-gray-200 dark:border-dark-border text-ink-muted'}`}>
                <i className={`${isMfaLoading ? 'ph ph-shield-checkered' : mfaEnabled ? 'ph-fill ph-shield-check' : 'ph ph-shield-checkered'} text-lg`}></i>
              </div>
              <div className="flex flex-col pr-4 flex-1">
                <div className="flex items-center space-x-2.5 mb-1.5">
                  <span className="text-[14px] font-semibold text-ink-dark dark:text-gray-200">Two-Factor Authentication (MFA)</span>
                  {isMfaLoading ? (
                    <Skeleton className="h-4.5 w-14" />
                  ) : mfaEnabled ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[9px] font-bold bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30 uppercase tracking-wider shadow-xs">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-500 dark:bg-brand-400 mr-1.5 animate-pulse"></div> Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[9px] font-bold bg-gray-100 dark:bg-[#282D29] text-ink-muted dark:text-gray-400 border border-gray-200 dark:border-dark-border uppercase tracking-wider">
                      Disabled
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed mb-3">
                  Authenticator verification code required at each login attempt from an unrecognized device.
                </p>
                {isMfaLoading ? (
                  <Skeleton className="h-5 w-36" />
                ) : mfaEnabled ? (
                  <div className="flex items-center space-x-2 text-[11px] font-mono text-brand-700 dark:text-brand-400 bg-brand-50/50 dark:bg-brand-500/5 w-fit px-2.5 py-1 rounded-xs border border-brand-200/50 dark:border-brand-500/10">
                    <i className="ph ph-qr-code"></i>
                    <span>TOTP Protocol Linked</span>
                  </div>
                ) : null}
              </div>
            </div>
            {isMfaLoading ? (
              <Skeleton className="h-8 w-24 shrink-0" />
            ) : mfaEnabled ? (
              <button 
                onClick={triggerMfaDisableCheck}
                className="w-fit bg-white dark:bg-[#1A1D1B] border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 px-3.5 py-1.5 rounded-sm text-[12px] font-medium hover:bg-red-50 dark:hover:bg-red-950/10 transition-colors btn-press shadow-xs shrink-0 flex items-center cursor-pointer"
              >
                <i className="ph ph-power mr-1.5"></i> Deactivate
              </button>
            ) : (
              <button 
                onClick={handleMfaInit}
                disabled={isConfiguringMfa}
                className="w-fit bg-brand-500 text-white px-3.5 py-1.5 rounded-sm text-[12px] font-medium hover:bg-brand-600 transition-colors btn-press shadow-xs shrink-0 flex items-center cursor-pointer"
              >
                <i className="ph ph-shield-plus mr-1.5"></i> Configure MFA
              </button>
            )}
          </div>

          {/* Recovery Codes Row */}
          <div className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 transition-colors hover:bg-gray-50/30 dark:hover:bg-[#151716]/30">
            <div className="flex items-start space-x-4 flex-1">
              <div className="w-8 h-8 rounded-xs bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                <i className="ph ph-file-dashed text-ink-muted dark:text-gray-400 text-lg"></i>
              </div>
              <div className="flex flex-col pr-4">
                <div className="flex items-center space-x-2 mb-1.5">
                  <span className="text-[14px] font-medium text-ink-dark dark:text-gray-200">Backup Recovery Codes</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[9px] font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 uppercase tracking-wider">
                    8 Codes Available
                  </span>
                </div>
                <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed">
                  Emergency bypass codes used to access your workspace if your primary 2FA device is lost or compromised. Keep these offline.
                </p>
              </div>
            </div>
            <button 
              onClick={() => setRecoveryCodesAlert(true)}
              className="w-fit bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-3.5 py-1.5 rounded-sm text-[12px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-xs shrink-0 flex items-center cursor-pointer"
            >
              <i className="ph ph-eye mr-1.5 text-ink-muted"></i> View Codes
            </button>
          </div>

          {/* Passkeys Row */}
          <div className="p-5 flex flex-col md:flex-row justify-between gap-6 transition-colors hover:bg-gray-50/30 dark:hover:bg-[#151716]/30">
            <div className="flex items-start space-x-4 flex-1">
              <div className="w-8 h-8 rounded-xs bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                <i className="ph ph-fingerprint text-ink-muted dark:text-gray-400 text-lg"></i>
              </div>
              <div className="flex flex-col flex-1 pr-4">
                <span className="text-[14px] font-medium text-ink-dark dark:text-gray-200 mb-1.5">Hardware Passkeys & Biometrics</span>
                <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed mb-4">
                  Authenticate via Face ID, Touch ID, Windows Hello, or FIDO2 hardware keys. Bypasses standard password entry.
                </p>
                
                {/* Registered Passkeys List */}
                {isPasskeysLoading ? (
                  <div className="flex flex-col space-y-2 max-w-xl">
                    {[1, 2].map((n) => (
                      <div key={n} className="flex items-center justify-between p-2.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs">
                        <div className="flex items-center space-x-3 w-full">
                          <div className="w-7 h-7 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs flex items-center justify-center shrink-0">
                            <Skeleton className="w-4.5 h-4.5" />
                          </div>
                          <div className="flex flex-col space-y-1.5 w-2/3">
                            <Skeleton className="h-3 w-32" />
                            <Skeleton className="h-2.5 w-44" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : passkeys.length > 0 ? (
                  <div className="flex flex-col space-y-2 max-w-xl">
                    {passkeys.map((pk) => {
                      const pkNameLower = (pk.name || '').toLowerCase();
                      const isApple = pkNameLower.includes('apple') || pkNameLower.includes('mac') || pkNameLower.includes('phone');
                      return (
                        <div key={pk.id} className="flex items-center justify-between p-2.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs group transition-colors">
                          <div className="flex items-center space-x-3">
                            <div className="w-7 h-7 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs flex items-center justify-center text-ink-dark dark:text-gray-300 shadow-sm shrink-0">
                              <i className={isApple ? 'ph ph-apple-logo text-sm' : 'ph ph-usb text-sm text-brand-600 dark:text-brand-400'}></i>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200 leading-tight mb-0.5">{pk.name}</span>
                              <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">Added: {pk.createdAt} • Biometric Verified</span>
                            </div>
                          </div>
                          <button 
                            onClick={() => triggerPasskeyDeleteCheck(pk.id)}
                            className="text-ink-muted hover:text-red-500 transition-colors p-1.5 cursor-pointer rounded-sm hover:bg-gray-200/50 dark:hover:bg-[#1E211F]" 
                            title="Revoke Passkey"
                          >
                            <i className="ph ph-trash text-sm"></i>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-ink-muted dark:text-gray-500 italic">No passkeys registered yet.</p>
                )}

              </div>
            </div>
            <div className="flex flex-col items-start md:items-end shrink-0 pt-1">
              <button 
                onClick={() => triggerPasskeySetupCheck('')}
                className="w-fit bg-brand-500 text-white px-4 py-1.5 rounded-sm text-[12px] font-medium hover:bg-brand-600 transition-colors btn-press shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <i className="ph ph-plus"></i>
                <span>Register Passkey</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Authorized Device Sessions */}
      <section className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm shadow-sm overflow-hidden mb-12">
        <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B]/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col">
            <h2 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center mb-1">
              <i className="ph ph-devices mr-2 text-brand-500 text-base"></i> Active Device Sessions
            </h2>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Review and manage devices currently logged into your account.</p>
          </div>
          <div className="flex items-center space-x-2">
            {/* Filter Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className={`flex items-center space-x-1.5 text-[11px] font-medium text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] px-2.5 py-1.5 rounded-xs shadow-xs hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors cursor-pointer ${selectedDeviceFilter !== 'All' ? 'border-brand-500 text-brand-700 dark:text-brand-400 font-semibold' : ''}`}
              >
                <i className="ph ph-faders"></i> 
                <span>Filter{selectedDeviceFilter !== 'All' ? `: ${selectedDeviceFilter}` : ''}</span>
              </button>

              {showFilterDropdown && (
                <div className="absolute right-0 mt-1.5 w-40 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm shadow-lg z-[100] animate-fadeIn">
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setSelectedDeviceFilter('All');
                        setCurrentPage(1);
                        setShowFilterDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-[11px] hover:bg-gray-50 dark:hover:bg-[#1E211F] ${selectedDeviceFilter === 'All' ? 'font-bold text-brand-500' : 'text-ink-dark dark:text-gray-200'}`}
                    >
                      All Devices
                    </button>
                    {availableDevices.map(deviceType => (
                      <button
                        key={deviceType}
                        onClick={() => {
                          setSelectedDeviceFilter(deviceType);
                          setCurrentPage(1);
                          setShowFilterDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-[11px] hover:bg-gray-50 dark:hover:bg-[#1E211F] ${selectedDeviceFilter === deviceType ? 'font-bold text-brand-500' : 'text-ink-dark dark:text-gray-200'}`}
                      >
                        {deviceType}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={handleSignOutAllOthers}
              className="w-fit text-[11px] font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 px-2.5 py-1.5 rounded-xs shadow-xs hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors btn-press cursor-pointer"
            >
              Sign Out All Other Devices
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead className="bg-surface-bg dark:bg-[#121413] border-b border-gray-200 dark:border-dark-border">
              <tr>
                <th className="py-2.5 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-medium">Client / OS</th>
                <th className="py-2.5 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-medium">Location (IP)</th>
                <th className="py-2.5 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-medium">Status</th>
                <th className="py-2.5 px-4 font-mono text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-[12px]">
              
              {isSessionsLoading ? (
                [1, 2, 3].map((n) => (
                  <tr key={n}>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-xs bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                          <Skeleton className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col space-y-1.5">
                          <Skeleton className="h-3.5 w-28" />
                          <Skeleton className="h-2.5 w-16" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col space-y-1.5">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-2.5 w-16" />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Skeleton className="h-5 w-24" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Skeleton className="h-7 w-16 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : paginatedSessions.length > 0 ? paginatedSessions.map((s) => {
                const { browserIcon, browserName, osIcon, osName } = getDeviceDetails(s.device);
                return (
                  <tr key={s.id} className={s.isCurrent ? "bg-brand-50/20 dark:bg-brand-500/5 hover:bg-brand-50/40 dark:hover:bg-brand-500/10 transition-colors" : "hover:bg-[#FDFCFB]/50 dark:hover:bg-[#1D211E]/50 transition-colors"}>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-xs bg-white dark:bg-dark-card border flex items-center justify-center shadow-xs shrink-0 ${s.isCurrent ? 'border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400' : 'border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'}`}>
                          <i className={`${browserIcon} text-lg`}></i>
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-ink-dark dark:text-gray-200">{browserName}</span>
                          <div className="flex items-center text-[10px] text-ink-muted dark:text-gray-500 mt-0.5 space-x-1">
                            <i className={osIcon}></i> <span>{osName}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <div className="flex items-center space-x-1.5 font-mono text-ink-dark dark:text-gray-300">
                          {/* Standard Flag image from FlagCDN - defaults to Kenya since myseller domain is .co.ke */}
                          <img src="https://flagcdn.com/w20/ke.png" alt="KE" className="w-3.5 h-auto rounded-sm opacity-80 border border-gray-200 dark:border-dark-border shrink-0" />
                          <span>{s.ipAddress}</span>
                        </div>
                        <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">Nairobi, KE</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {s.isCurrent ? (
                        <div className="flex items-center text-brand-600 dark:text-brand-400 font-medium space-x-1.5 bg-brand-50 dark:bg-brand-500/10 w-fit px-2 py-0.5 rounded-xs border border-brand-200 dark:border-brand-500/20">
                          <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></div>
                          <span className="text-[11px]">Current Session</span>
                        </div>
                      ) : (
                        <div className="flex flex-col text-[11px]">
                          <span className="text-ink-dark dark:text-gray-300 font-medium">Active Session</span>
                          <span className="text-ink-muted dark:text-gray-500 font-mono">Last: {s.lastActive}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {s.isCurrent ? (
                        <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">Active</span>
                      ) : (
                        <button 
                          onClick={() => handleSignOutSingle(s.id, s.device)}
                          className="text-[11px] font-medium text-ink-muted dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:border-red-200 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10 px-2 py-1 rounded-xs transition-colors shadow-xs cursor-pointer"
                        >
                          Sign Out
                        </button>
                      )}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-ink-muted dark:text-gray-500 italic">
                    No active sessions found matching filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B] flex items-center justify-between">
            <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
              Showing <span className="font-medium text-ink-dark dark:text-gray-200">{(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredSessions.length)}</span> of <span className="font-medium text-ink-dark dark:text-gray-200">{filteredSessions.length}</span> Devices
            </p>
            <div className="flex items-center space-x-1">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-xs disabled:opacity-50 transition-colors shadow-xs bg-white dark:bg-dark-card cursor-pointer"
              >
                <i className="ph ph-caret-left text-xs"></i>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 flex items-center justify-center border font-mono text-[11px] font-medium rounded-xs shadow-xs cursor-pointer ${currentPage === pageNum ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 font-bold' : 'border-transparent hover:border-gray-200 dark:hover:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200'}`}
                >
                  {pageNum}
                </button>
              ))}
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-xs transition-colors shadow-xs bg-white dark:bg-dark-card cursor-pointer"
              >
                <i className="ph ph-caret-right text-xs"></i>
              </button>
            </div>
          </div>
        )}
        {totalPages <= 1 && (
          <div className="px-4 py-3 border-t border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B] flex items-center justify-between">
            <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
              Showing <span className="font-medium text-ink-dark dark:text-gray-200">1-{filteredSessions.length}</span> of <span className="font-medium text-ink-dark dark:text-gray-200">{filteredSessions.length}</span> Devices
            </p>
          </div>
        )}
      </section>

      {/* Section: Account Sign Out */}
      <section className="bg-white dark:bg-[#1A1D1B] border border-red-200/50 dark:border-red-900/30 rounded-sm shadow-sm overflow-hidden mb-12">
        <div className="p-4 border-b border-red-200/50 dark:border-red-900/30 bg-red-500/[0.02] dark:bg-red-500/[0.01] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col">
            <h2 className="text-[12px] font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center mb-1">
              <i className="ph ph-sign-out mr-2 text-base"></i> Session Management
            </h2>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Log out of your current session on this device.</p>
          </div>
          <div>
            <button 
              onClick={handleSignOutUser}
              className="w-fit text-[11px] font-medium text-white bg-red-500 hover:bg-red-600 px-4 py-2 rounded-xs shadow-xs transition-colors btn-press cursor-pointer"
            >
              Sign Out of Account
            </button>
          </div>
        </div>
      </section>

      {/* Backup Recovery Codes Dialog */}
      {recoveryCodesAlert && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-[9999] p-4 animate-fadeIn">
          <div className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border p-6 rounded-md shadow-2xl max-w-sm w-full space-y-4 animate-scaleIn text-left">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100 dark:border-dark-border/40">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <i className="ph ph-warning-octagon text-xl"></i>
              </div>
              <div>
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Backup Recovery Codes</h3>
                <p className="text-[11px] text-ink-muted dark:text-gray-500">Emergency bypass settings</p>
              </div>
            </div>
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Backup recovery codes are generated automatically upon configuring two-factor authentication. Please make sure you have recorded them securely in your offline vault.
            </p>
            <button 
              onClick={() => setRecoveryCodesAlert(false)}
              className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-sm transition-colors cursor-pointer"
            >
              Understand & Close
            </button>
          </div>
        </div>
      )}

      {/* Password Options Multi-Step Modal */}
      <PasswordOptionModal 
        isOpen={showPasswordOptionModal}
        onClose={() => setShowPasswordOptionModal(false)}
        onChangeSelected={onTriggerPasswordChange}
        onResetSelected={onTriggerPasswordReset}
      />

      {/* Custom Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-[9999] p-4 animate-fadeIn">
          <div className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border p-6 rounded-md shadow-2xl max-w-sm w-full space-y-4 animate-scaleIn text-left">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100 dark:border-dark-border/40">
              <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                <i className="ph ph-warning-octagon text-xl"></i>
              </div>
              <div>
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">{confirmModal.title}</h3>
                <p className="text-[11px] text-ink-muted dark:text-gray-500">Security Action Required</p>
              </div>
            </div>
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              {confirmModal.message}
            </p>
            <div className="flex space-x-2 pt-2">
              <button 
                onClick={() => setConfirmModal(null)}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-100 dark:hover:bg-[#1A1D1B] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={confirmModal.onConfirm}
                className="w-1/2 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold text-[11px] rounded-sm transition-colors cursor-pointer shadow-sm btn-press"
              >
                Yes, Confirm
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
