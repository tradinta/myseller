import React, { useState, useEffect } from 'react';
import styles from '@/app/register/page.module.css';
import { authClient, API_URL } from '@/lib/auth-client';

interface PasswordChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onPasswordChanged: () => void;
  addActivity: (title: string) => Promise<void>;
}

type ModalStep = 'info' | 'verify' | 'success';

export default function PasswordChangeModal({
  isOpen,
  onClose,
  userEmail,
  onPasswordChanged,
  addActivity
}: PasswordChangeModalProps) {
  const [step, setStep] = useState<ModalStep>('info');
  const [code, setCode] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('info');
      setCode('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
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
      const res = await fetch(`${API_URL}/mfa/security-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, action: 'change-password' })
      });
      if (!res.ok) {
        throw new Error('Failed to send verification code.');
      }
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
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsVerifying(true);
    try {
      // 1. Verify the security code
      const verifyRes = await fetch(`${API_URL}/mfa/verify-security-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, action: 'change-password', code })
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.message || 'Invalid or expired verification code.');
      }

      // 2. Perform password update via Better Auth client
      const res = await authClient.changePassword({
        newPassword,
        currentPassword,
        revokeOtherSessions: true
      });
      if (res.error) {
        throw new Error(res.error.message || 'Failed to change password. Please verify current password.');
      }

      await addActivity('Changed password and revoked other sessions');
      onPasswordChanged();
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Password update failed. Please try again.');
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
            <i className="ph-fill ph-lock text-xl"></i>
          </div>
          <div className="text-left">
            <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Change Password</h3>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Update account password credentials</p>
          </div>
        </div>

        {step === 'info' && (
          <div className="space-y-6 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              To update your account password, we will first send a verification code to your email: <strong>{maskEmail(userEmail)}</strong>.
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
            <p className="text-[11px] text-ink-muted dark:text-gray-500">
              Please enter the 6-digit code from the terminal and fill in the password fields.
            </p>

            <div className="space-y-3">
              <div className="flex flex-col space-y-1">
                <label htmlFor="pCode" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Verification Code</label>
                <input 
                  type="text" 
                  id="pCode"
                  placeholder="000000" 
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[14px] text-center font-mono text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="currPass" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Current Password</label>
                <input 
                  type="password" 
                  id="currPass"
                  placeholder="Enter current password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="newP" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">New Password</label>
                <input 
                  type="password" 
                  id="newP"
                  placeholder="Minimum 8 characters" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="confP" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Confirm New Password</label>
                <input 
                  type="password" 
                  id="confP"
                  placeholder="Re-enter new password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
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
                {isVerifying ? 'Updating...' : 'Update Password'}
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
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100">Password Changed</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Your password has been changed successfully. All other active sessions have been signed out.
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
