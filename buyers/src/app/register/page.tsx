'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import styles from './page.module.css';

export default function RegisterPage() {
    const router = useRouter();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showModal, setShowModal] = useState(false);
    const [generatedPass, setGeneratedPass] = useState('');
    const [copied, setCopied] = useState(false);

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        setIsLoading(true);
        setError(null);
        const { data, error } = await authClient.signUp.email({
            name,
            email,
            password
        }, {
            onSuccess: () => {
                router.push("/");
            },
            onError: (ctx) => {
                setError(ctx.error.message);
                setIsLoading(false);
            }
        });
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

    const generateStrongPassword = () => {
        const length = 16;
        const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
        let generated = "";
        for (let i = 0, n = charset.length; i < length; ++i) {
            generated += charset.charAt(Math.floor(Math.random() * n));
        }
        setPassword(generated);
        setConfirmPassword(generated);
        setGeneratedPass(generated);
        setShowModal(true);
    };

    const handleCopyPassword = () => {
        navigator.clipboard.writeText(generatedPass);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex transition-colors duration-300">
            
            {/* Left: Illustration / Brand Panel (Hidden on mobile) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-[#E8E6E1] dark:bg-[#121413] overflow-hidden flex-col justify-end transition-colors duration-300">
                {/* Main Image */}
                <img src="/myseller_signup_poster.png" alt="Studio" className="absolute inset-0 w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal opacity-90 transition-opacity duration-300" />
                
                {/* Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-surface-bg/90 dark:from-dark-bg/95 via-transparent to-surface-bg/20 dark:to-dark-bg/40 transition-colors duration-300"></div>
                <div className={`absolute inset-0 pointer-events-none opacity-50 ${styles.scanline}`}></div>

                {/* Network Badge (Top Right) */}
                <div className="absolute top-8 right-8 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md px-2.5 py-1.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm flex items-center space-x-3 pointer-events-none z-10">
                    <div className="flex items-center">
                        <i className="ph-fill ph-circle text-[6px] mr-1.5 text-brand-500 animate-pulse"></i>
                        <span className="font-mono text-[9px] text-ink-dark dark:text-gray-300 uppercase tracking-widest">Global Community</span>
                    </div>
                    <div className="h-3 w-px bg-gray-300 dark:bg-dark-border"></div>
                    <span className="font-mono text-[9px] text-ink-muted dark:text-gray-500">12,402 Active Buyers</span>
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
                        Curated objects for everyday living.
                    </h2>
                    <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed font-medium">
                        Join a curated marketplace of independent artisans. Gain access to verified materials, exclusive products, and exceptional quality.
                    </p>
                    
                    {/* Mini Review Data */}
                    <div className="mt-8 flex items-center space-x-4 border-t border-gray-300/50 dark:border-dark-border pt-6">
                        <div className="flex -space-x-2">
                            <img className="w-8 h-8 rounded-full border-2 border-[#E8E6E1] dark:border-[#121413]" src="https://placehold.co/100x100/94A38F/FFFFFF?text=A" alt="User A" />
                            <img className="w-8 h-8 rounded-full border-2 border-[#E8E6E1] dark:border-[#121413]" src="https://placehold.co/100x100/7A8C74/FFFFFF?text=B" alt="User B" />
                            <img className="w-8 h-8 rounded-full border-2 border-[#E8E6E1] dark:border-[#121413]" src="https://placehold.co/100x100/62735C/FFFFFF?text=C" alt="User C" />
                        </div>
                        <div className="flex flex-col">
                            <div className="flex text-brand-600 dark:text-brand-400 text-[10px]">
                                <i className="ph-fill ph-star"></i><i className="ph-fill ph-star"></i><i className="ph-fill ph-star"></i><i className="ph-fill ph-star"></i><i className="ph-fill ph-star"></i>
                            </div>
                            <span className="text-[11px] font-mono text-ink-dark dark:text-gray-300 mt-0.5">Average buyer rating across 50k+ transactions.</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right: Registration Form */}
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
                        <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Create Account</h1>
                        <p className="text-[13px] text-ink-muted dark:text-gray-500 font-mono">Sign up for a buyer account.</p>
                    </div>

                    {/* Social Auth Options */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <button className="flex items-center justify-center space-x-2 w-full py-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press">
                            <i className="ph-fill ph-google-logo text-lg text-ink-dark dark:text-gray-200"></i>
                            <span className="font-medium text-ink-dark dark:text-gray-200">Google</span>
                        </button>
                        <button className="flex items-center justify-center space-x-2 w-full py-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press">
                            <i className="ph-fill ph-apple-logo text-lg text-ink-dark dark:text-gray-200"></i>
                            <span className="font-medium text-ink-dark dark:text-gray-200">Apple</span>
                        </button>
                    </div>

                    {/* Divider */}
                    <div className="flex items-center mb-6">
                        <div className="flex-1 h-px bg-gray-200 dark:bg-dark-border"></div>
                        <span className="px-3 text-[10px] font-mono uppercase tracking-widest text-ink-muted dark:text-gray-500">Or register via email</span>
                        <div className="flex-1 h-px bg-gray-200 dark:bg-dark-border"></div>
                    </div>

                    {/* Registration Form */}
                    <form onSubmit={handleSignUp} className="flex flex-col space-y-4">
                        {error && (
                            <div className={`bg-red-500/10 border border-red-500/20 rounded-sm p-3 flex items-start space-x-2.5 text-red-500 dark:text-red-400 ${styles.inlineError}`}>
                                <i className="ph-fill ph-warning-octagon text-lg shrink-0 mt-0.5"></i>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-[12px] leading-tight">Registration Failed</p>
                                    <p className="text-[11px] opacity-95 mt-1 leading-normal">{error}</p>
                                </div>
                                <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors shrink-0">
                                    <i className="ph ph-x text-sm"></i>
                                </button>
                            </div>
                        )}
                        
                        {/* Full Name */}
                        <div className="flex flex-col space-y-1.5 relative group">
                            <label htmlFor="name" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center justify-between">
                                Full Name
                            </label>
                            <div className="relative">
                                <i className="ph ph-user absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                <input type="text" id="name" required placeholder="e.g. Jane Doe" 
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full pl-10 pr-3 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm" />
                            </div>
                        </div>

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
                            <div className="flex items-center justify-between">
                                <label htmlFor="password" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                                    Password
                                </label>
                                <button type="button" onClick={generateStrongPassword} className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors uppercase tracking-wider focus:outline-none">
                                    Suggest Password
                                </button>
                            </div>
                            <div className="relative">
                                <i className="ph ph-lock-key absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                <input 
                                    type={showPassword ? "text" : "password"} 
                                    id="password" 
                                    required 
                                    placeholder="Minimum 8 characters" 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-10 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm font-sans" 
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 transition-colors focus:outline-none">
                                    <i className={`ph ${showPassword ? 'ph-eye-closed' : 'ph-eye'} text-lg`}></i>
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div className="flex flex-col space-y-1.5 relative group">
                            <label htmlFor="confirmPassword" className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                                Confirm Password
                            </label>
                            <div className="relative">
                                <i className="ph ph-lock-key absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                                <input 
                                    type={showConfirmPassword ? "text" : "password"} 
                                    id="confirmPassword" 
                                    required 
                                    placeholder="Re-enter your password" 
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full pl-10 pr-10 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 dark:placeholder:text-gray-600 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm font-sans" 
                                />
                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} tabIndex={-1} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 transition-colors focus:outline-none">
                                    <i className={`ph ${showConfirmPassword ? 'ph-eye-closed' : 'ph-eye'} text-lg`}></i>
                                </button>
                            </div>
                        </div>

                        {/* Terms Checkbox */}
                        <div className="pt-2">
                            <label className="flex items-start space-x-2.5 group cursor-pointer">
                                <div className="pt-0.5">
                                    <input type="checkbox" required className={styles.checkbox} />
                                </div>
                                <span className="text-[12px] text-ink-base dark:text-gray-400 group-hover:text-ink-dark dark:group-hover:text-gray-200 transition-colors leading-relaxed">
                                    I accept the <Link href="/" className="text-brand-600 dark:text-brand-400 underline underline-offset-2 hover:text-brand-700 dark:hover:text-brand-300">Terms of Service</Link> and acknowledge the <Link href="/" className="text-brand-600 dark:text-brand-400 underline underline-offset-2 hover:text-brand-700 dark:hover:text-brand-300">Privacy Policy</Link>.
                                </span>
                            </label>
                        </div>

                        {/* Submit Button */}
                        <div className="pt-4">
                            <button disabled={isLoading} type="submit" className="w-full bg-brand-500 text-white font-medium text-[13px] py-2.5 rounded-sm hover:bg-brand-600 shadow-dense dark:shadow-dense-dark transition-all btn-press flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed">
                                <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
                                {!isLoading && <i className="ph ph-arrow-right"></i>}
                            </button>
                        </div>
                    </form>

                    <div className="mt-8 text-center border-t border-gray-200 dark:border-dark-border pt-6">
                        <p className="text-[12px] text-ink-base dark:text-gray-400">
                            Already have an account? 
                            <Link href="/login" className="font-semibold text-ink-dark dark:text-gray-100 hover:text-brand-500 dark:hover:text-brand-400 transition-colors ml-1">Sign in here.</Link>
                        </p>
                    </div>
                    
                </div>
            </div>

            {showModal && (
                <div className={styles.modalBackdrop}>
                    <div className={styles.modalContainer}>
                        <div className="flex items-center space-x-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
                                <i className="ph-fill ph-key text-xl"></i>
                            </div>
                            <div className="text-left">
                                <h3 className="font-semibold text-[14px] text-ink-dark dark:text-gray-100">Strong Password Suggested</h3>
                                <p className="text-[11px] text-ink-muted dark:text-gray-500">We generated a secure password for you.</p>
                            </div>
                        </div>

                        {/* Password display block */}
                        <div className="flex items-center justify-between bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border p-3 rounded-xs mb-4">
                            <code className="font-mono text-[13px] tracking-wide text-brand-600 dark:text-brand-400 select-all break-all pr-2 text-left">
                                {generatedPass}
                            </code>
                            <button type="button" onClick={handleCopyPassword} className="text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 transition-colors shrink-0 btn-press" title="Copy Password">
                                <i className={`ph-fill ${copied ? 'ph-check-circle text-green-500' : 'ph-copy'} text-lg`}></i>
                            </button>
                        </div>

                        {/* Information box */}
                        <div className="bg-brand-500/5 border border-brand-500/10 rounded-xs p-3 mb-6 flex items-start space-x-2 text-ink-base dark:text-gray-400 text-left">
                            <i className="ph-fill ph-info text-sm mt-0.5 text-brand-500 shrink-0"></i>
                            <div className="text-[11px] leading-relaxed">
                                <p className="font-semibold text-ink-dark dark:text-gray-200">Keep it safe</p>
                                <p className="mt-0.5">Please copy this password and save it somewhere secure, or store it in your password manager. We've automatically filled out the password fields for you.</p>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex justify-end">
                            <button type="button" onClick={() => { setShowModal(false); setCopied(false); }} className="px-4 py-2 bg-brand-500 text-white rounded-sm text-[12px] font-medium hover:bg-brand-600 transition-colors btn-press">
                                Got it, thanks
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
