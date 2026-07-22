import React, { useState, useEffect } from 'react';
import styles from '@/app/register/page.module.css';
import { API_URL } from '@/lib/auth-client';

interface MfaSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onActivated: () => void;
  addActivity: (title: string) => Promise<void>;
}

type ModalStep = 'info' | 'verify' | 'secured';

export default function MfaSetupModal({
  isOpen,
  onClose,
  userEmail,
  onActivated,
  addActivity
}: MfaSetupModalProps) {
  const [step, setStep] = useState<ModalStep>('info');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [hasSentCode, setHasSentCode] = useState(false);

  // Reset modal state when opened/closed
  useEffect(() => {
    if (!isOpen) {
      setStep('info');
      setCode('');
      setError(null);
      setHasSentCode(false);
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

  const handleSendCode = async () => {
    setError(null);
    setIsSending(true);
    try {
      const res = await fetch(`${API_URL}/mfa/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail })
      });
      if (!res.ok) {
        throw new Error('Failed to generate verification code.');
      }
      setHasSentCode(true);
    } catch (err: any) {
      setError(err.message || 'Error sending code.');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsVerifying(true);
    try {
      const res = await fetch(`${API_URL}/mfa/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, code })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Invalid or expired verification code.');
      }
      
      // Activated! Log activity and update state
      await addActivity('Activated Two-Factor Authentication');
      onActivated();
      setStep('secured');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className={styles.modalBackdrop}>
      <div className={`${styles.modalContainer} overflow-hidden rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] p-6 shadow-2xl animate-scaleIn w-full max-w-md`}>
        
        {/* Step 1: Info Screen */}
        {step === 'info' && (
          <div className="space-y-5 text-left">
            <div className="flex items-center space-x-3 pb-4 border-b border-gray-100 dark:border-dark-border/50">
              <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
                <i className="ph-fill ph-shield-plus text-xl"></i>
              </div>
              <div>
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Setup Two-Factor Authentication</h3>
                <p className="text-[11px] text-ink-muted dark:text-gray-500">Protect your account from unauthorized access</p>
              </div>
            </div>

            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Two-Factor Authentication adds an extra layer of protection by requiring a temporary verification code in addition to your password.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start space-x-3">
                <div className="w-5 h-5 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center text-[10px] font-bold mt-0.5">1</div>
                <div className="flex-1">
                  <h4 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">Trigger Verification Code</h4>
                  <p className="text-[11px] text-ink-muted dark:text-gray-500">We will send a unique 6-digit confirmation code to your email address.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-5 h-5 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center text-[10px] font-bold mt-0.5">2</div>
                <div className="flex-1">
                  <h4 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">Confirm Identity</h4>
                  <p className="text-[11px] text-ink-muted dark:text-gray-500">Enter the verification code to activate two-factor authentication.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-5 h-5 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center text-[10px] font-bold mt-0.5">3</div>
                <div className="flex-1">
                  <h4 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">Secure Sign-In</h4>
                  <p className="text-[11px] text-ink-muted dark:text-gray-500">Every time you sign in subsequently, a new code will be required.</p>
                </div>
              </div>
            </div>

            <div className="flex space-x-2.5 pt-3">
              <button 
                type="button" 
                onClick={onClose}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={() => setStep('verify')}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Verify Screen */}
        {step === 'verify' && (
          <div className="space-y-5 text-left">
            <div className="flex items-center space-x-3 pb-4 border-b border-gray-100 dark:border-dark-border/50">
              <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
                <i className="ph-fill ph-envelope-simple text-xl"></i>
              </div>
              <div>
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Confirm Your Email</h3>
                <p className="text-[11px] text-ink-muted dark:text-gray-500">Step 2 of 3: Verify email access</p>
              </div>
            </div>

            {!hasSentCode ? (
              <div className="space-y-4">
                <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
                  We will send a 6-digit confirmation code to your email address: <strong>{maskEmail(userEmail)}</strong>
                </p>
                
                {error && (
                  <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
                    <i className="ph ph-warning"></i>
                    <span>{error}</span>
                  </p>
                )}

                <div className="flex space-x-2.5">
                  <button 
                    type="button" 
                    onClick={() => setStep('info')}
                    className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
                  >
                    Back
                  </button>
                  <button 
                    type="button" 
                    onClick={handleSendCode}
                    disabled={isSending}
                    className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2"
                  >
                    {isSending ? 'Sending...' : 'Send Verification Code'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
                  Code sent to <strong>{maskEmail(userEmail)}</strong>. Please check your backend terminal server log console to retrieve the code.
                </p>

                <div className="space-y-2">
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
                    onClick={() => setHasSentCode(false)}
                    disabled={isVerifying}
                    className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
                  >
                    Resend Code
                  </button>
                  <button 
                    type="submit" 
                    disabled={isVerifying}
                    className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2"
                  >
                    {isVerifying ? 'Verifying...' : 'Verify & Confirm'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Step 3: Secured Confirmation */}
        {step === 'secured' && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto animate-bounce">
              <i className="ph-fill ph-shield-check text-4xl"></i>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100">Account Secured</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Two-Factor Authentication has been successfully enabled on your account.
              </p>
            </div>

            <p className="text-[11px] text-green-600 dark:text-green-400 font-semibold bg-green-500/5 py-2 px-3 rounded-sm border border-green-500/10">
              Future sign-ins will require a temporary verification code.
            </p>

            <button 
              type="button" 
              onClick={onClose}
              className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-sm transition-colors btn-press shadow-sm"
            >
              Done
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
