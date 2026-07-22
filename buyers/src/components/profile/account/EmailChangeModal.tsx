import React, { useState, useEffect } from 'react';
import styles from '@/app/register/page.module.css';
import { API_URL } from '@/lib/auth-client';

interface EmailChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onEmailChanged: (newEmail: string) => void;
  addActivity: (title: string) => Promise<void>;
}

type ModalStep = 'info' | 'verify' | 'success';

export default function EmailChangeModal({
  isOpen,
  onClose,
  userEmail,
  onEmailChanged,
  addActivity
}: EmailChangeModalProps) {
  const [step, setStep] = useState<ModalStep>('info');
  const [code, setCode] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [hasSentCode, setHasSentCode] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('info');
      setCode('');
      setNewEmail('');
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
      const res = await fetch(`${API_URL}/change-email/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail })
      });
      if (!res.ok) {
        throw new Error('Failed to send verification code.');
      }
      setHasSentCode(true);
      setStep('verify');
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
      const res = await fetch(`${API_URL}/change-email/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, code, newEmail })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to verify email change.');
      }
      
      await addActivity(`Updated account email to: ${newEmail}`);
      onEmailChanged(newEmail);
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className={styles.modalBackdrop}>
      <div className={`${styles.modalContainer} overflow-hidden rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] p-6 shadow-2xl animate-scaleIn w-full max-w-md`}>
        
        {/* Header Indicator */}
        <div className="flex items-center space-x-3 mb-5 pb-4 border-b border-gray-100 dark:border-dark-border/50">
          <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
            <i className="ph-fill ph-envelope-simple text-xl"></i>
          </div>
          <div className="text-left">
            <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Change Email Address</h3>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Update account email credentials</p>
          </div>
        </div>

        {step === 'info' && (
          <div className="space-y-6 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              To update your email address, we must first verify your access to your current account. A 6-digit code will be sent to your email.
            </p>
            <div className="p-3 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-400">
              <i className="ph ph-info text-base text-brand-500 shrink-0"></i>
              <span>Verification email: <strong>{maskEmail(userEmail)}</strong></span>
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
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleSendCode}
                disabled={isSending}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2"
              >
                {isSending ? 'Sending...' : 'Send Code'}
              </button>
            </div>
          </div>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifySubmit} className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Please check your server command terminal console to retrieve the 6-digit confirmation code.
            </p>

            <div className="space-y-3">
              <div className="flex flex-col space-y-1">
                <label htmlFor="verifyCode" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Verification Code</label>
                <input 
                  type="text" 
                  id="verifyCode"
                  placeholder="000000" 
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[15px] text-center font-mono placeholder:text-ink-muted/30 text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="newEmailAddress" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">New Email Address</label>
                <input 
                  type="email" 
                  id="newEmailAddress"
                  placeholder="Enter new email address" 
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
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
                onClick={() => setStep('info')}
                disabled={isVerifying}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Back
              </button>
              <button 
                type="submit" 
                disabled={isVerifying}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2"
              >
                {isVerifying ? 'Updating...' : 'Verify & Update'}
              </button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto">
              <i className="ph-fill ph-check-circle text-4xl"></i>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100">Email Address Updated</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Your profile email address has been successfully changed.
              </p>
            </div>

            <button 
              type="button" 
              onClick={onClose}
              className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-sm transition-colors"
            >
              Done
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
