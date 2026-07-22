'use client';

import React, { useState } from 'react';
import { authClient } from '@/lib/auth-client';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      if (isLogin) {
        const { error } = await authClient.signIn.email({
          email,
          password
        });
        if (error) throw new Error(error.message || 'Invalid email or password.');
      } else {
        if (!name.trim()) throw new Error('Please enter your full name.');
        const { error } = await authClient.signUp.email({
          email,
          password,
          name
        });
        if (error) throw new Error(error.message || 'Registration failed.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'An error occurred during authentication.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-[#0F1110] px-4 font-sans antialiased text-[13px] relative overflow-hidden bg-grid-pattern">
      <style dangerouslySetInnerHTML={{__html: `
        .bg-grid-pattern {
          background-image: 
            linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px);
          background-size: 24px 24px;
        }
        .btn-press { transition: transform 0.05s ease, background-color 0.15s ease; }
        .btn-press:active { transform: scale(0.97); }
      `}} />
      
      {/* Top Left Brand */}
      <div className="absolute top-6 left-6 flex items-center space-x-2">
        <div className="w-6 h-6 bg-[#7A8C74] rounded-sm flex items-center justify-center shadow-sm">
          <i className="ph ph-hexagon text-white text-sm"></i>
        </div>
        <span className="font-semibold text-[14px] tracking-tight text-white">myseller</span>
      </div>

      <div className="w-full max-w-[420px] rounded-sm border border-[#282D29] bg-[#161917] p-8 shadow-2xl animate-scaleIn">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-brand-500/10 text-[#7A8C74] flex items-center justify-center mx-auto mb-3">
            <i className="ph-fill ph-storefront text-2xl"></i>
          </div>
          <h2 className="text-[16px] font-bold text-gray-100 tracking-tight">
            {isLogin ? 'Sign In to Storefront' : 'Create Seller Account'}
          </h2>
          <p className="text-[11px] text-gray-400 mt-1 max-w-[260px] mx-auto leading-relaxed">
            Log in to manage orders, product listings, shipping operations, and analytics.
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4 text-left">
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">Full Name</label>
              <input 
                type="text" 
                placeholder="e.g. Sarah Jenkins" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0F1110] border border-[#282D29] rounded-sm text-[12px] text-gray-100 focus:outline-none focus:border-[#7A8C74]" 
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">Email Address</label>
            <input 
              type="email" 
              placeholder="you@example.com" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-[#0F1110] border border-[#282D29] rounded-sm text-[12px] text-gray-100 focus:outline-none focus:border-[#7A8C74]" 
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">Password</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-[#0F1110] border border-[#282D29] rounded-sm text-[12px] text-gray-100 focus:outline-none focus:border-[#7A8C74]" 
              required
            />
          </div>

          {authError && (
            <p className="text-[11px] text-red-500 font-semibold flex items-center space-x-1">
              <i className="ph ph-warning"></i>
              <span>{authError}</span>
            </p>
          )}

          <button 
            type="submit" 
            disabled={authLoading}
            className="w-full py-2.5 bg-[#7A8C74] hover:bg-[#62735C] text-white font-semibold text-[11px] rounded-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer mt-2 btn-press"
          >
            {authLoading ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Authenticating...</span>
              </>
            ) : (
              <span>{isLogin ? 'Sign In to Dashboard' : 'Create Seller Account'}</span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#282D29]/50 text-center">
          <button 
            onClick={() => { setIsLogin(!isLogin); setAuthError(null); }}
            className="text-[11px] text-[#7A8C74] hover:underline font-semibold"
          >
            {isLogin ? "Need a seller account? Create one" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
