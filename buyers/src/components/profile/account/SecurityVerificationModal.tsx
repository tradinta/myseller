import React, { useState, useEffect } from 'react';
import styles from '@/app/register/page.module.css';
import { authClient } from '@/lib/auth-client';

interface SecurityVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionName: string;
  userEmail: string;
  onSendCode: (action: string) => Promise<void>;
  onVerify: (code: string, action: string) => Promise<void>;
  payload?: any;
  onSuccess?: (registeredLabel?: string) => void;
}

export default function SecurityVerificationModal({
  isOpen,
  onClose,
  actionName,
  userEmail,
  onSendCode,
  onVerify,
  payload,
  onSuccess
}: SecurityVerificationModalProps) {
  const [step, setStep] = useState<'send' | 'verify' | 'awaiting-biometric' | 'success'>('send');
  const [code, setCode] = useState('');
  const [passkeyLabel, setPasskeyLabel] = useState('My Passkey');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // Reset steps and state on modal state change
  useEffect(() => {
    if (!isOpen) {
      setStep('send');
      setCode('');
      setError(null);
      setPasskeyLabel('My Passkey');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const maskEmail = (email: string) => {
    if (!email) return '';
    const [name, domain] = email.split('@');
    if (!domain) return email;
    if (name.length <= 2) return `${name}***@${domain}`;
    return `${name.substring(0, 2)}***${name.substring(name.length - 1)}@${domain}`;
  };

  const handleSendTrigger = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (actionName === 'passkey-setup' && !passkeyLabel.trim()) {
      setError('Please provide a name/label for your passkey.');
      return;
    }

    setError(null);
    setIsSending(true);
    try {
      await onSendCode(actionName);
      setStep('verify');
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsVerifying(true);
    try {
      if (actionName === 'passkey-setup') {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${API_URL}/mfa/verify-security-code`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: userEmail, action: actionName, code })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Invalid or expired verification code.');
        }

        // Code verified, transition to awaiting biometrics
        setStep('awaiting-biometric');
        setIsVerifying(false);

        const { error: addPasskeyError } = await authClient.passkey.addPasskey({
          name: passkeyLabel || 'My Passkey'
        });

        if (addPasskeyError) {
          throw new Error(addPasskeyError.message || 'Biometric authentication was cancelled or failed.');
        }

        // Successfully registered
        setStep('success');
        setCode('');

        setTimeout(() => {
          if (onSuccess) {
            onSuccess(passkeyLabel);
          }
        }, 2200);
      } else {
        await onVerify(code, actionName);
        setCode('');
      }
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
      setStep('verify');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancelBiometrics = () => {
    setStep('verify');
    setError('Passkey registration cancelled by user.');
  };

  const getActionDetails = () => {
    switch (actionName) {
      case 'change-email':
        return {
          title: 'Email Address Modification',
          desc: 'update the primary email address associated with your profile'
        };
      case 'change-password':
        return {
          title: 'Password Update Request',
          desc: 'change your account password and revoke other active sessions'
        };
      case 'mfa-setup':
        return {
          title: 'Two-Factor Authentication Setup',
          desc: 'enable standard TOTP multi-factor protection'
        };
      case 'mfa-disable':
        return {
          title: 'Two-Factor Authentication Deactivation',
          desc: 'disable multi-factor protection on your profile'
        };
      case 'passkey-setup':
        return {
          title: 'Passkey Registration',
          desc: 'register a new passkey or biometric credential for sign-in'
        };
      case 'passkey-delete':
        return {
          title: 'Passkey Removal',
          desc: 'delete a registered passkey credential from your profile'
        };
      case 'revoke-session':
        return {
          title: 'Session Revocation',
          desc: 'revoke and sign out this active device session'
        };
      default:
        return {
          title: 'Sensitive Security Operation',
          desc: 'perform a protected profile configuration change'
        };
    }
  };

  const details = getActionDetails();

  return (
    <div className={styles.modalBackdrop}>
      <div className={`${styles.modalContainer} overflow-hidden rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] p-6 shadow-2xl animate-scaleIn`}>
        
        {/* Header Indicator */}
        {step !== 'awaiting-biometric' && step !== 'success' && (
          <div className="flex items-center space-x-3 mb-5 pb-4 border-b border-gray-100 dark:border-dark-border/50">
            <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
              <i className="ph-fill ph-shield-check text-xl"></i>
            </div>
            <div className="text-left">
              <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Security Verification</h3>
              <p className="text-[11px] text-ink-muted dark:text-gray-500">{details.title}</p>
            </div>
          </div>
        )}

        {step === 'send' && (
          <form onSubmit={handleSendTrigger} className="space-y-6 text-left">
            {actionName === 'passkey-setup' ? (
              <div className="space-y-4">
                <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
                  Register a secure passkey biometric (Touch ID, Face ID, or hardware key) to sign in without typing your password. Give it a descriptive name to remember where it resides.
                </p>
                <div className="flex flex-col space-y-1.5">
                  <label htmlFor="modalPkName" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Passkey Label</label>
                  <input 
                    type="text" 
                    id="modalPkName" 
                    placeholder="e.g. Work MacBook, Personal iPhone" 
                    value={passkeyLabel} 
                    onChange={(e) => setPasskeyLabel(e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500 w-full shadow-inner"
                    required
                    autoFocus
                  />
                </div>
              </div>
            ) : (
              <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
                To complete the request to <strong>{details.desc}</strong>, you must verify your identity first.
              </p>
            )}

            <div className="p-3 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-400">
              <i className="ph ph-envelope-simple text-base text-brand-500 shrink-0"></i>
              <span>Verification code will be sent to: <strong>{maskEmail(userEmail)}</strong></span>
            </div>

            {error && (
              <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
                <i className="ph ph-warning"></i>
                <span>{error}</span>
              </p>
            )}

            <div className="flex space-x-2.5">
              <button 
                type="button" 
                onClick={onClose}
                disabled={isSending}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSending}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isSending ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Sending Code...</span>
                  </>
                ) : (
                  <span>Send Code</span>
                )}
              </button>
            </div>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifySubmit} className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              We've printed a 6-digit confirmation code to the server's command terminal console. Please copy and enter it below.
            </p>

            <div className="space-y-2.5">
              <input 
                type="text" 
                placeholder="000000" 
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-3 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[18px] text-center font-mono placeholder:text-ink-muted/30 text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 tracking-[0.2em] font-bold" 
                required
                disabled={isVerifying}
                autoFocus
              />
              
              <div className="flex justify-between items-center text-[11px] px-1">
                <span className="text-ink-muted dark:text-gray-500">Didn't receive the code?</span>
                <button
                  type="button"
                  onClick={handleSendTrigger}
                  disabled={isSending || isVerifying}
                  className="text-brand-500 hover:text-brand-600 font-semibold transition-colors disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer bg-transparent border-0 p-0"
                >
                  {isSending ? (
                    <>
                      <svg className="animate-spin h-3 w-3 text-brand-500" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Resending...</span>
                    </>
                  ) : (
                    <span>Resend Code</span>
                  )}
                </button>
              </div>
              
              {error && (
                <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
                  <i className="ph ph-warning"></i>
                  <span>{error}</span>
                </p>
              )}
            </div>

            <div className="flex space-x-2.5 pt-2">
              <button 
                type="button" 
                onClick={onClose}
                disabled={isVerifying}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isVerifying}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Verifying...</span>
                  </>
                ) : (
                  <span>Verify & Confirm</span>
                )}
              </button>
            </div>
          </form>
        )}

        {step === 'awaiting-biometric' && (
          <div className="space-y-6 text-center py-4 animate-fadeIn">
            <div className="relative w-24 h-24 flex items-center justify-center mx-auto mb-6">
              {/* Spinning Ring */}
              <div className="absolute inset-0 rounded-full border-[3.5px] border-emerald-500/10 border-t-emerald-600 animate-spin"></div>
              {/* Central Fingerprint Icon */}
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
                <i className="ph ph-fingerprint text-3xl"></i>
              </div>
            </div>
            
            <div>
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100 tracking-tight mb-2">Awaiting Authentication</h3>
              <p className="text-[12.5px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Please follow the instructions provided by your browser or operating system.
              </p>
            </div>

            <div className="pt-2">
              <button 
                type="button" 
                onClick={handleCancelBiometrics}
                className="px-6 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors shadow-sm cursor-pointer"
              >
                Cancel Operation
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="space-y-6 text-center py-4 animate-scaleUp">
            <div className="relative w-24 h-24 flex items-center justify-center mx-auto mb-6">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center shadow-inner">
                <i className="ph ph-check text-3xl font-bold"></i>
              </div>
            </div>
            
            <div>
              <h3 className="font-bold text-[16px] text-emerald-600 dark:text-emerald-400 tracking-tight mb-2">Registration Successful</h3>
              <p className="text-[12.5px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Your passkey biometric is registered successfully and ready to use.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
