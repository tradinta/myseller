'use client';

import React, { useState } from 'react';
import { authClient } from '@/lib/auth-client';

interface ModeratorGuardProps {
  children: React.ReactNode;
}

export default function ModeratorGuard({ children }: ModeratorGuardProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleModeratorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const { error } = await authClient.signIn.email({
        email,
        password
      });
      if (error) {
        throw new Error(error.message || 'Invalid moderator email or password.');
      }
      window.location.reload();
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  // 1. Loading State
  if (isSessionPending) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0F1110]">
        <style dangerouslySetInnerHTML={{__html: `
          .spinner-logo {
            border: 2.5px solid rgba(122, 140, 116, 0.15);
            border-left-color: #7A8C74;
            border-radius: 50%;
            width: 56px;
            height: 56px;
            animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        `}} />
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="spinner-logo absolute"></div>
            <i className="ph ph-shield-checkered text-2xl text-brand-500 animate-pulse"></i>
          </div>
          <span className="text-[12px] text-gray-400 font-medium tracking-wide">Checking moderator session...</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Moderator State -> Explicit Login Form (No Auto Login)
  if (!session) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0F1110] px-4 font-sans antialiased text-[13px]">
        <div className="w-full max-w-[400px] rounded-lg border border-[#282D29] bg-[#161917] p-8 text-center shadow-2xl animate-scaleIn">
          <div className="w-14 h-14 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-4 border border-brand-500/30">
            <i className="ph-fill ph-shield-checkered text-2xl"></i>
          </div>
          
          <h2 className="text-[17px] font-bold text-gray-100 tracking-tight mb-1">
            Platform Moderator Login
          </h2>
          <p className="text-[12px] text-gray-400 leading-relaxed mb-6">
            Sign in with your admin moderator credentials to access user directory, tickets, and platform safety controls.
          </p>

          <form onSubmit={handleModeratorLogin} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Moderator Email</label>
              <input 
                type="email" 
                placeholder="mod@myseller.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-[#0F1110] border border-[#282D29] rounded-md text-[12px] text-gray-100 focus:outline-none focus:border-brand-500" 
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Password</label>
              <input 
                type="password" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[#0F1110] border border-[#282D29] rounded-md text-[12px] text-gray-100 focus:outline-none focus:border-brand-500" 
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
              className="w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-md transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md active:scale-95"
            >
              {authLoading ? (
                <span>Authenticating...</span>
              ) : (
                <span>Sign In to Moderator Console</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. Authenticated Moderator Session
  return <>{children}</>;
}
