'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient, API_URL } from '@/lib/auth-client';
import styles from './page.module.css';
import NeedHelpModal from '@/components/login/NeedHelpModal';

export default function LoginPage() {
    const router = useRouter();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [shakeForgot, setShakeForgot] = useState(false);
    const [showNeedHelpModal, setShowNeedHelpModal] = useState(false);

    useEffect(() => {
        if (shakeForgot) {
            const timer = setTimeout(() => setShakeForgot(false), 600);
            return () => clearTimeout(timer);
        }
    }, [shakeForgot]);

    const [isMfaRequired, setIsMfaRequired] = useState(false);
    const [mfaCode, setMfaCode] = useState('');

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        
        try {
            const baseAuthUrl = API_URL.replace('/api', '');
            const res = await fetch(`${baseAuthUrl}/api/auth/sign-in/email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
                credentials: "include"
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.message || "Invalid email or password");
                setIsLoading(false);
                setShakeForgot(true);
                return;
            }

            if (data.twoFactorRequired) {
                setIsMfaRequired(true);
                setIsLoading(false);
                return;
            }

            // Successfully logged in
            router.push("/");
        } catch (err: any) {
            setError(err.message || "An error occurred during sign in");
            setIsLoading(false);
            setShakeForgot(true);
        }
    };

    const handleVerifyMfa = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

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
                setError(data.message || "Invalid verification code");
                setIsLoading(false);
                return;
            }

            // Successfully verified and logged in
            router.push("/");
        } catch (err: any) {
            setError(err.message || "An error occurred during verification");
            setIsLoading(false);
        }
    };

    const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);

    const handlePasskeySignIn = async () => {
        setIsPasskeyLoading(true);
        setError(null);
        try {
            const res = await authClient.signIn.passkey();
            if (res?.error) {
                setError(res.error.message || "Failed to sign in with passkey");
                setIsPasskeyLoading(false);
                return;
            }
            // Successfully logged in
            router.push("/");
        } catch (err: any) {
            setError(err.message || "An error occurred during passkey sign in");
            setIsPasskeyLoading(false);
        }
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const isDark = localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
            setIsDarkMode(isDark);
            if (isDark) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }

            // Check for magic link or authentication redirect errors
            const urlParams = new URLSearchParams(window.location.search);
            const errParam = urlParams.get('error');
            if (errParam) {
                setError(decodeURIComponent(errParam));
                // Clear parameter from address bar
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = !isDarkMode;
        setIsDarkMode(newTheme);
        if (newTheme) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('color-theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('color-theme', 'light');
        }
    };

    return (
        <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex transition-colors duration-300">
            
            
            {/* Left: Illustration / Brand Panel (Hidden on mobile) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-[#E8E6E1] dark:bg-[#121413] overflow-hidden flex-col justify-end transition-colors duration-300">
                {/* Main Image */}
                <img src="/myseller_login_poster.png" alt="Studio Archive" className="absolute inset-0 w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal opacity-90 transition-opacity duration-300" />
                
                {/* Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-surface-bg/95 dark:from-dark-bg/95 via-transparent to-surface-bg/20 dark:to-dark-bg/40 transition-colors duration-300"></div>
                <div className={`absolute inset-0 pointer-events-none opacity-50 ${styles.scanline}`}></div>

                {/* Telemetry Badge (Top Right) */}
                <div className="absolute top-8 right-8 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md px-2.5 py-1.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm flex items-center space-x-3 pointer-events-none z-10">
                    <div className="flex items-center">
                        <i className="ph-fill ph-lock-key text-[10px] mr-1.5 text-brand-500"></i>
                        <span className="font-mono text-[9px] text-ink-dark dark:text-gray-300 uppercase tracking-widest">Secure Connection</span>
                    </div>
                    <div className="h-3 w-px bg-gray-300 dark:bg-dark-border"></div>
                    <div className="flex items-center space-x-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="font-mono text-[9px] text-ink-muted dark:text-gray-500">All systems operational</span>
                    </div>
                </div>

                {/* Content Overlay (Bottom Left) */}
                <div className="relative z-10 p-12 max-w-lg mb-8">
                    <Link href="/" className="flex items-center space-x-2 mb-8 group inline-flex">
                        <div className="w-8 h-8 bg-ink-dark dark:bg-brand-500 rounded-sm flex items-center justify-center shadow-sm transition-colors">
                            <i className="ph ph-hexagon text-white text-lg"></i>
                        </div>
                        <span className="font-bold text-lg tracking-tight text-ink-dark dark:text-white">MySeller</span>
                    </Link>
                    
                    <h2 className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-tight mb-4">
                        Welcome back.
                    </h2>
                    <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed font-medium">
                        Sign in to access your saved objects, active orders, and personalized dashboard.
                    </p>
                </div>
            </div>

            {/* Right: Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 relative bg-surface-bg dark:bg-dark-bg transition-colors duration-300">
                
                {/* Theme Toggle (Top Right) */}
                <button onClick={toggleTheme} className="absolute top-8 right-8 w-8 h-8 flex items-center justify-center border border-gray-200 dark:border-dark-border rounded-sm hover:bg-surface-card dark:hover:bg-dark-hover text-ink-base dark:text-gray-400 btn-press overflow-hidden shadow-sm bg-white dark:bg-dark-card z-50" aria-label="Toggle Dark Mode">
                    <div className="relative w-full h-full flex items-center justify-center">
                        <i className={`ph-fill ph-sun text-[16px] text-amber-500 absolute transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isDarkMode ? 'scale-0 rotate-90' : 'scale-100 rotate-0'}`}></i>
                        <i className={`ph-fill ph-moon text-[16px] text-brand-100 absolute transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${isDarkMode ? 'scale-100 rotate-0' : 'scale-0 -rotate-90'}`}></i>
                    </div>
                </button>

                {/* Mobile Logo (Shows only when left panel is hidden) */}
                <Link href="/" className="absolute top-8 left-8 flex items-center space-x-2 lg:hidden group">
                    <div className="w-7 h-7 bg-brand-500 rounded-sm flex items-center justify-center shadow-sm">
                        <i className="ph ph-hexagon text-white text-base"></i>
                    </div>
                    <span className="font-bold text-[15px] tracking-tight">MySeller</span>
                </Link>

                <div className="w-full max-w-sm flex flex-col pt-12 lg:pt-0">
                    
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Welcome Back</h1>
                        <p className="text-[13px] text-ink-muted dark:text-gray-500 font-mono">Sign in to your account.</p>
                    </div>

                    {/* Social Auth Options */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <button className="flex items-center justify-center space-x-2 w-full py-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press">
                            <i className="ph-fill ph-google-logo text-lg text-ink-dark dark:text-gray-200"></i>
                            <span className="font-medium text-ink-dark dark:text-gray-200">Google</span>
                        </button>
                        <button className="flex items-center justify-center space-x-2 w-full py-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press">
                            <i className="ph-fill ph-apple-logo text-lg text-ink-dark dark:text-gray-200"></i>
                            <span className="font-medium text-ink-dark dark:text-gray-200">Apple</span>
                        </button>
                    </div>

                    {/* Passkey Sign In Option */}
                    <div className="mb-6">
                        <button 
                            type="button"
                            onClick={handlePasskeySignIn}
                            disabled={isLoading || isPasskeyLoading}
                            className="flex items-center justify-center space-x-2 w-full py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-all shadow-sm btn-press"
                        >
                            {isPasskeyLoading ? (
                                <svg className="animate-spin h-4 w-4 text-brand-500" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <i className="ph ph-fingerprint text-lg text-brand-500"></i>
                            )}
                            <span className="font-bold text-ink-dark dark:text-gray-200">Sign in with Passkey</span>
                        </button>
                    </div>

                    {/* Divider */}
                    <div className="flex items-center mb-6">
                        <div className="flex-1 h-px bg-gray-200 dark:bg-dark-border"></div>
                        <span className="px-3 text-[10px] font-mono uppercase tracking-widest text-ink-muted dark:text-gray-500">Or sign in with email</span>
                        <div className="flex-1 h-px bg-gray-200 dark:bg-dark-border"></div>
                    </div>

                    {/* Login Form */}
                    {/* Forms */}
                    {isMfaRequired ? (
                        <form onSubmit={handleVerifyMfa} className="flex flex-col space-y-4">
                            {error && (
                                <div className={`bg-red-500/10 border border-red-500/20 rounded-sm p-3 flex items-start space-x-2.5 text-red-500 dark:text-red-400 ${styles.inlineError}`}>
                                    <i className="ph-fill ph-warning-octagon text-lg shrink-0 mt-0.5"></i>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-[12px] leading-tight">Verification Failed</p>
                                        <p className="text-[11px] opacity-95 mt-1 leading-normal">{error}</p>
                                    </div>
                                    <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors shrink-0">
                                        <i className="ph ph-x text-sm"></i>
                                    </button>
                                </div>
                            )}

                            <div className="bg-brand-500/10 border border-brand-500/20 rounded-sm p-3 flex items-start space-x-2.5 text-brand-600 dark:text-brand-400">
                                <i className="ph-fill ph-shield-checkered text-lg shrink-0 mt-0.5"></i>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-[12px] leading-tight">Two-Factor Code Required</p>
                                    <p className="text-[11px] opacity-95 mt-1 leading-normal">
                                        A verification code has been sent to your email. Please enter it below to complete sign in.
                                    </p>
                                </div>
                            </div>

                            {/* MFA Code Input */}
                            <div className="flex flex-col space-y-1.5 relative group">
                                <label htmlFor="mfaCode" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                                    Verification Code
                                </label>
                                <div className="relative">
                                    <i className="ph ph-shield-checkered absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                    <input 
                                        type="text" 
                                        id="mfaCode" 
                                        required 
                                        placeholder="Enter 6-digit code"
                                        maxLength={6}
                                        value={mfaCode}
                                        onChange={(e) => setMfaCode(e.target.value)}
                                        className="w-full pl-10 pr-3 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm font-mono tracking-widest text-center text-lg" 
                                    />
                                </div>
                            </div>

                            {/* Submit and Cancel Buttons */}
                            <div className="pt-2 flex flex-col space-y-2">
                                <button disabled={isLoading} type="submit" className="w-full bg-brand-500 text-white font-medium text-[13px] py-2.5 rounded-sm hover:bg-brand-600 shadow-dense dark:shadow-dense-dark transition-all btn-press flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed">
                                    <span>{isLoading ? 'Verifying...' : 'Verify & Sign In'}</span>
                                    {!isLoading && <i className="ph ph-shield-checkered"></i>}
                                </button>
                                <button type="button" onClick={() => { setIsMfaRequired(false); setError(null); }} className="w-full text-center text-[12px] text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 py-1 transition-colors">
                                    Back to sign in
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleSignIn} className="flex flex-col space-y-4">
                            {error && (
                                <div className={`bg-red-500/10 border border-red-500/20 rounded-sm p-3 flex items-start space-x-2.5 text-red-500 dark:text-red-400 ${styles.inlineError}`}>
                                    <i className="ph-fill ph-warning-octagon text-lg shrink-0 mt-0.5"></i>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-[12px] leading-tight">Authentication Failed</p>
                                        <p className="text-[11px] opacity-95 mt-1 leading-normal">{error}</p>
                                    </div>
                                    <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors shrink-0">
                                        <i className="ph ph-x text-sm"></i>
                                    </button>
                                </div>
                            )}
                            
                            {/* Email Address */}
                            <div className="flex flex-col space-y-1.5 relative group">
                                <label htmlFor="email" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <i className="ph ph-envelope-simple absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                    <input type="email" id="email" required placeholder="name@example.com" 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-3 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm" />
                                </div>
                            </div>
     
                            {/* Password */}
                            <div className="flex flex-col space-y-1.5 relative group">
                                <label htmlFor="password" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                                    Password
                                </label>
                                <div className="relative">
                                    <i className="ph ph-lock-key absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        id="password" 
                                        required 
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full pl-10 pr-10 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm font-sans" 
                                    />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 transition-colors focus:outline-none">
                                        <i className={`ph ${showPassword ? 'ph-eye-closed' : 'ph-eye'} text-lg`}></i>
                                    </button>
                                </div>
                            </div>
     
                            {/* Remember Me & Forgot Password */}
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center space-x-2.5 group cursor-pointer">
                                    <input type="checkbox" id="remember" className={styles.checkbox} />
                                    <span className="text-[12px] text-ink-base dark:text-gray-400 group-hover:text-ink-dark dark:group-hover:text-gray-200 transition-colors select-none">
                                        Keep me signed in
                                    </span>
                                </label>
                                <button 
                                    type="button"
                                    onClick={() => setShowNeedHelpModal(true)}
                                    className={`text-[12px] text-ink-muted dark:text-gray-500 hover:text-brand-500 dark:hover:text-brand-400 underline underline-offset-2 transition-colors focus:outline-none ${shakeForgot ? styles.shakeForgotAnim : ''}`}
                                >
                                    Need help?
                                </button>
                            </div>
     
                            {/* Submit Button */}
                            <div className="pt-4">
                                <button disabled={isLoading} type="submit" className="w-full bg-brand-500 text-white font-medium text-[13px] py-2.5 rounded-sm hover:bg-brand-600 shadow-dense dark:shadow-dense-dark transition-all btn-press flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed">
                                    <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
                                    {!isLoading && <i className="ph ph-arrow-right"></i>}
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="mt-8 text-center border-t border-gray-200 dark:border-dark-border pt-6">
                        <p className="text-[12px] text-ink-base dark:text-gray-400">
                            Don't have an account? 
                            <Link href="/register" className="font-semibold text-ink-dark dark:text-gray-100 hover:text-brand-500 dark:hover:text-brand-400 transition-colors ml-1">Sign up here.</Link>
                        </p>
                    </div>
                    
                </div>
            </div>

            <NeedHelpModal isOpen={showNeedHelpModal} onClose={() => setShowNeedHelpModal(false)} />
        </div>
    );
}
