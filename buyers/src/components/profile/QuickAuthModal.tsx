'use client';

import React, { useState } from 'react';
import { authClient, API_URL } from '@/lib/auth-client';

interface QuickAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function QuickAuthModal({ isOpen, onClose, onSuccess }: QuickAuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<1 | 2 | 'mfa' | 'welcome'>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNextOrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && step === 1) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 'mfa') {
      setIsLoading(true);
      try {
        const baseAuthUrl = API_URL.replace('/api', '');
        const res = await fetch(`${baseAuthUrl}/api/auth/mfa/verify-login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, code: mfaCode }),
          credentials: "include"
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || 'Invalid verification code.');
          setIsLoading(false);
          return;
        }

        // Success
        setStep('welcome');
        setTimeout(() => {
          onSuccess();
        }, 2200);
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred during verification.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      if (mode === 'signin') {
        const { data, error: signInError } = await authClient.signIn.email({
          email,
          password
        }) as any;
        
        if (signInError) {
          setError(signInError.message || 'Failed to sign in. Please verify your credentials.');
          setIsLoading(false);
          return;
        }

        if (data?.twoFactorRequired) {
          setStep('mfa');
          setIsLoading(false);
          return;
        }

        // Success
        setStep('welcome');
        setTimeout(() => {
          onSuccess();
        }, 2200);
      } else {
        // Complete Signup
        const { data, error: signUpError } = await authClient.signUp.email({
          email,
          password,
          name
        });

        if (signUpError) {
          setError(signUpError.message || 'Failed to create account.');
          setIsLoading(false);
          return;
        }

        // Success
        setStep('welcome');
        setTimeout(() => {
          onSuccess();
        }, 2200);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border w-full max-w-md rounded-sm shadow-xl overflow-hidden relative transition-all duration-300">
        
        {/* Close Button (Hide in welcome step) */}
        {step !== 'welcome' && (
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 p-1 rounded-sm hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors cursor-pointer"
          >
            <i className="ph ph-x text-lg"></i>
          </button>
        )}

        {step === 'welcome' ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-4 animate-scaleUp">
            <div className="w-16 h-16 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shadow-inner">
              <i className="ph-fill ph-sparkle text-3xl animate-pulse"></i>
            </div>
            <h3 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">
              Welcome back, {name || email.split('@')[0]}!
            </h3>
            <p className="text-[13px] text-brand-600 dark:text-brand-400 font-medium">
              "See, that was easy, now you can use this area."
            </p>
            <div className="pt-2 flex items-center justify-center space-x-1">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleNextOrSubmit} className="p-6 sm:p-8 space-y-6">
            
            {/* Header / Mode Switcher */}
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-6 h-6 bg-brand-500 rounded-sm flex items-center justify-center shrink-0 shadow-sm">
                  <i className="ph ph-lock-key text-white text-xs"></i>
                </div>
                <span className="text-[10px] font-mono text-brand-600 dark:text-brand-400 uppercase tracking-widest font-bold">Secure Access</span>
              </div>
              <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">
                {mode === 'signin' ? 'Sign In to MySeller' : 'Create a Buyer Account'}
              </h2>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 mt-1">
                {mode === 'signin' 
                  ? 'Access your saved orders, messages, and profile logs.' 
                  : 'Get started in under 30 seconds. No card required.'}
              </p>
            </div>

             {/* Step Indicators */}
            {mode === 'signup' && (
              <div className="flex items-center space-x-2">
                <div className={`h-1 flex-1 rounded-full transition-colors ${typeof step === 'number' && step >= 1 ? 'bg-brand-500' : 'bg-gray-100 dark:bg-dark-border'}`}></div>
                <div className={`h-1 flex-1 rounded-full transition-colors ${typeof step === 'number' && step >= 2 ? 'bg-brand-500' : 'bg-gray-100 dark:bg-dark-border'}`}></div>
              </div>
            )}

            {/* Errors */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 p-3.5 rounded-sm text-[12px] font-medium flex items-start space-x-2 animate-shake">
                <i className="ph ph-warning-circle text-base shrink-0 mt-0.5"></i>
                <span className="flex-1 leading-normal">{error}</span>
              </div>
            )}

            {/* Step 1 Fields */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <i className="ph ph-envelope-simple absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-base"></i>
                    <input 
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <i className="ph ph-lock-key absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-base"></i>
                    <input 
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2 Fields */}
            {step === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Your Full Name</label>
                  <div className="relative">
                    <i className="ph ph-user absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-base"></i>
                    <input 
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* MFA Verification Fields */}
            {step === 'mfa' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-brand-500/10 border border-brand-500/20 text-brand-700 dark:text-brand-300 p-3.5 rounded-sm text-[12px] font-medium flex items-start space-x-2">
                  <i className="ph ph-shield-checkered text-lg shrink-0 mt-0.5 animate-pulse"></i>
                  <span className="flex-1 leading-normal">
                    Two-Factor Authentication is enabled for your account. Please enter the verification code from your authenticator app below to proceed.
                  </span>
                </div>

                <div className="flex flex-col space-y-1.5">
                  <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Verification Code</label>
                  <div className="relative">
                    <i className="ph ph-key absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-base"></i>
                    <input 
                      type="text"
                      required
                      placeholder="123456"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors tracking-[0.2em] font-bold text-center"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Bar */}
            <div className="space-y-4 pt-2">
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-brand-500 text-white rounded-sm text-[12px] font-semibold hover:bg-brand-600 transition-colors shadow-dense dark:shadow-dense-dark disabled:opacity-75 flex items-center justify-center space-x-1.5 cursor-pointer btn-press"
              >
                {isLoading ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-base"></i>
                    <span>Please wait...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signup' && step === 1 ? 'Continue' : mode === 'signup' ? 'Complete Sign Up' : step === 'mfa' ? 'Verify Code' : 'Sign In'}</span>
                    <i className="ph ph-arrow-right text-xs"></i>
                  </>
                )}
              </button>

              {/* Mode Toggle Link */}
              {step === 1 ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                    className="text-[11px] text-ink-muted dark:text-gray-400 hover:text-brand-500 dark:hover:text-brand-400 transition-colors cursor-pointer"
                  >
                    {mode === 'signin' 
                      ? "Don't have an account? Create one" 
                      : 'Already have an account? Sign in'}
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setMfaCode('');
                      setError(null);
                    }}
                    className="text-[11px] text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 transition-colors cursor-pointer"
                  >
                    Go Back to Step 1
                  </button>
                </div>
              )}
            </div>

          </form>
        )}
      </div>
    </div>
  );
}
