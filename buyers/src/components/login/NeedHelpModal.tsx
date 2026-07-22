import React, { useState, useEffect } from 'react';
import styles from '@/app/register/page.module.css';
import { API_URL } from '@/lib/auth-client';

interface NeedHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Step = 
  | 'options' 
  | 'forgot-email' 
  | 'forgot-password-email' 
  | 'forgot-password-method' 
  | 'magic-link-sent' 
  | 'reset-password-verify' 
  | 'reset-password-confirm'
  | 'reset-password-success';

export default function NeedHelpModal({ isOpen, onClose }: NeedHelpModalProps) {
  const [step, setStep] = useState<Step>('options');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // States to toggle visibility of passwords
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('options');
      setEmail('');
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
      setIsLoading(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleForgotPasswordEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }
    setError(null);
    setStep('forgot-password-method');
  };

  const handleSendMagicLink = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/magic-link/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send magic link');
      }
      setStep('magic-link-sent');
    } catch (err: any) {
      setError(err.message || 'Failed to send magic link');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendCode = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/reset-password/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send verification code');
      }
      setStep('reset-password-verify');
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreSubmitVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!code || code.length < 6) {
      setError('Verification code must be exactly 6 digits.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Advance to confirmation screen
    setStep('reset-password-confirm');
  };

  const handleResetPasswordVerifySubmit = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/reset-password/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Password reset failed');
      }
      setStep('reset-password-success');
    } catch (err: any) {
      setError(err.message || 'Password reset failed. Please try again.');
      // If error occurs, let them go back to the edit step
      setStep('reset-password-verify');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.modalBackdrop}>
      <div className={`${styles.modalContainer} overflow-hidden rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] p-6 shadow-2xl animate-scaleIn w-full max-w-md`}>
        
        {/* Header Indicator */}
        <div className="flex items-center space-x-3 mb-5 pb-4 border-b border-gray-100 dark:border-dark-border/50">
          <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
            <i className="ph-fill ph-question text-xl"></i>
          </div>
          <div className="text-left">
            <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Account Recovery Assistance</h3>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Need help signing in to your account?</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-500 text-[11px] p-2.5 rounded-sm flex items-center space-x-2 font-semibold">
            <i className="ph ph-warning animate-bounce shrink-0"></i>
            <span>{error}</span>
          </div>
        )}

        {/* Step: Options */}
        {step === 'options' && (
          <div className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Please choose which option best describes the issue you are experiencing:
            </p>

            <div className="space-y-2">
              <button 
                type="button" 
                onClick={() => setStep('forgot-password-email')}
                className="w-full text-left p-3.5 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 rounded-sm bg-gray-50/50 dark:bg-dark-card hover:bg-white dark:hover:bg-[#1C201E] transition-all flex items-center justify-between group"
              >
                <div className="flex items-start space-x-3">
                  <i className="ph ph-lock text-brand-500 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-bold text-[12px] text-ink-dark dark:text-gray-200">I forgot my password</p>
                    <p className="text-[10px] text-ink-muted dark:text-gray-500 mt-0.5">Reset your password or sign in with a magic link</p>
                  </div>
                </div>
                <i className="ph ph-caret-right text-ink-muted group-hover:text-brand-500 transition-colors"></i>
              </button>

              <button 
                type="button" 
                onClick={() => setStep('forgot-email')}
                className="w-full text-left p-3.5 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 rounded-sm bg-gray-50/50 dark:bg-dark-card hover:bg-white dark:hover:bg-[#1C201E] transition-all flex items-center justify-between group"
              >
                <div className="flex items-start space-x-3">
                  <i className="ph ph-envelope-simple text-brand-500 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-bold text-[12px] text-ink-dark dark:text-gray-200">I forgot my registered email</p>
                    <p className="text-[10px] text-ink-muted dark:text-gray-500 mt-0.5">Get support to recover your account credentials</p>
                  </div>
                </div>
                <i className="ph ph-caret-right text-ink-muted group-hover:text-brand-500 transition-colors"></i>
              </button>
            </div>

            <button 
              type="button" 
              onClick={onClose}
              className="w-full py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Step: Forgot Email */}
        {step === 'forgot-email' && (
          <div className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              For security reasons, email recovery is handled by our dedicated security team.
            </p>
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed font-semibold">
              Please email us at:
            </p>
            <div className="p-3.5 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm flex flex-col space-y-1 text-center font-mono">
              <span className="text-[13px] font-bold text-brand-500 select-all">recovery@myseller.co.ke</span>
            </div>
            <p className="text-[10.5px] text-ink-muted dark:text-gray-500 leading-relaxed">
              Include your full name, store/buyer nickname, any recent order numbers, and a copy of your identification in the email description. We will get back to you within 24 hours.
            </p>

            <div className="flex space-x-2.5 pt-2">
              <button 
                type="button" 
                onClick={() => setStep('options')}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Back
              </button>
              <button 
                type="button" 
                onClick={onClose}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Step: Forgot Password Email Entry */}
        {step === 'forgot-password-email' && (
          <form onSubmit={handleForgotPasswordEmailSubmit} className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Enter the email address registered with your profile account to verify and request recovery.
            </p>

            <div className="flex flex-col space-y-1">
              <label htmlFor="recoveryEmail" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Email Address</label>
              <input 
                type="email" 
                id="recoveryEmail"
                placeholder="name@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                required
              />
            </div>

            <div className="flex space-x-2.5 pt-2">
              <button 
                type="button" 
                onClick={() => setStep('options')}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Back
              </button>
              <button 
                type="submit" 
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors"
              >
                Continue
              </button>
            </div>
          </form>
        )}

        {/* Step: Forgot Password Method Choice */}
        {step === 'forgot-password-method' && (
          <div className="space-y-4 text-left">
            <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed">
              Choose your preferred method to restore access to account **{email}**:
            </p>

            <div className="space-y-2">
              <button 
                type="button" 
                onClick={handleSendMagicLink}
                disabled={isLoading}
                className="w-full text-left p-3.5 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 rounded-sm bg-gray-50/50 dark:bg-dark-card hover:bg-white dark:hover:bg-[#1C201E] transition-all flex items-center justify-between group"
              >
                <div className="flex items-start space-x-3">
                  <i className="ph ph-link text-brand-500 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-bold text-[12px] text-ink-dark dark:text-gray-200">Send Magic Sign-In Link</p>
                    <p className="text-[10px] text-ink-muted dark:text-gray-500 mt-0.5">Log in instantly without entering a password</p>
                  </div>
                </div>
                {isLoading ? (
                  <svg className="animate-spin h-4 w-4 text-brand-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <i className="ph ph-caret-right text-ink-muted group-hover:text-brand-500 transition-colors"></i>
                )}
              </button>

              <button 
                type="button" 
                onClick={handleSendCode}
                disabled={isLoading}
                className="w-full text-left p-3.5 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 rounded-sm bg-gray-50/50 dark:bg-dark-card hover:bg-white dark:hover:bg-[#1C201E] transition-all flex items-center justify-between group"
              >
                <div className="flex items-start space-x-3">
                  <i className="ph ph-key text-brand-500 text-lg mt-0.5"></i>
                  <div>
                    <p className="font-bold text-[12px] text-ink-dark dark:text-gray-200">Send Verification Code</p>
                    <p className="text-[10px] text-ink-muted dark:text-gray-500 mt-0.5">Reset your password using a 6-digit confirmation code</p>
                  </div>
                </div>
                {isLoading ? (
                  <svg className="animate-spin h-4 w-4 text-brand-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <i className="ph ph-caret-right text-ink-muted group-hover:text-brand-500 transition-colors"></i>
                )}
              </button>
            </div>

            <button 
              type="button" 
              onClick={() => setStep('forgot-password-email')}
              disabled={isLoading}
              className="w-full py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
            >
              Back
            </button>
          </div>
        )}

        {/* Step: Magic Link Sent */}
        {step === 'magic-link-sent' && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto">
              <i className="ph-fill ph-check-circle text-4xl"></i>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100">Magic Link Dispatched</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Please check your server command terminal console to retrieve the magic sign-in link and complete access.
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

        {/* Step: Reset Password Verification Form */}
        {step === 'reset-password-verify' && (
          <form onSubmit={handlePreSubmitVerify} className="space-y-4 text-left">
            <p className="text-[11px] text-ink-muted dark:text-gray-500 leading-relaxed">
              Please check your server command terminal console to retrieve the 6-digit confirmation code.
            </p>

            <div className="space-y-3">
              <div className="flex flex-col space-y-1">
                <label htmlFor="recoveryCode" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Reset Code</label>
                <input 
                  type="text" 
                  id="recoveryCode"
                  placeholder="000000" 
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[14px] text-center font-mono text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                  required
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="newRecPass" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">New Password</label>
                <div className="relative">
                  <input 
                    type={showNewPassword ? 'text' : 'password'} 
                    id="newRecPass"
                    placeholder="Minimum 8 characters" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm focus:outline-none"
                  >
                    <i className={`ph ${showNewPassword ? 'ph-eye-closed' : 'ph-eye'} text-base`}></i>
                  </button>
                </div>
              </div>

              <div className="flex flex-col space-y-1">
                <label htmlFor="confirmRecPass" className="text-[10px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Confirm New Password</label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? 'text' : 'password'} 
                    id="confirmRecPass"
                    placeholder="Re-enter new password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-1.5 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500" 
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm focus:outline-none"
                  >
                    <i className={`ph ${showConfirmPassword ? 'ph-eye-closed' : 'ph-eye'} text-base`}></i>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex space-x-2.5 pt-2">
              <button 
                type="button" 
                onClick={() => setStep('forgot-password-method')}
                disabled={isLoading}
                className="w-1/2 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Back
              </button>
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-1/2 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2"
              >
                Continue
              </button>
            </div>
          </form>
        )}

        {/* Step: Confirm Password Plain-text Preview Screen */}
        {step === 'reset-password-confirm' && (
          <div className="space-y-4 text-left">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-sm flex items-start space-x-2">
              <i className="ph-fill ph-shield-warning text-lg shrink-0 mt-0.5"></i>
              <p className="text-[11px] leading-relaxed">
                Take a moment to write down or memorize your new password before we commit it.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[12px] text-ink-base dark:text-gray-300 leading-normal">
                We will update your account password to:
              </p>
              
              <div className="p-3 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-center font-mono select-all select-text cursor-text">
                <span className="text-[14px] font-bold text-brand-500">{newPassword}</span>
              </div>
              
              <p className="text-[10px] text-ink-muted dark:text-gray-500 leading-relaxed">
                Make sure you have saved or written it down somewhere safe so you don't lose access again.
              </p>
            </div>

            <div className="flex space-x-2.5 pt-2 border-t border-gray-100 dark:border-dark-border/40">
              <button 
                type="button" 
                onClick={() => setStep('reset-password-verify')}
                disabled={isLoading}
                className="w-1/3 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors"
              >
                Edit
              </button>
              <button 
                type="button" 
                onClick={handleResetPasswordVerifySubmit}
                disabled={isLoading}
                className="w-2/3 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-1.5"
              >
                {isLoading ? (
                  <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <i className="ph ph-check text-base"></i>
                )}
                <span>Confirm & Update</span>
              </button>
            </div>
          </div>
        )}

        {/* Step: Reset Password Success */}
        {step === 'reset-password-success' && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto">
              <i className="ph-fill ph-check-circle text-4xl"></i>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-bold text-[16px] text-ink-dark dark:text-gray-100">Password Updated</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                Your password has been successfully reset. You may now sign in using your new credentials.
              </p>
            </div>

            <button 
              type="button" 
              onClick={onClose}
              className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-sm transition-colors"
            >
              Sign In
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
