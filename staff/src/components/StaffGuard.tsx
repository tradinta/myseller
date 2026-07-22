'use client';

import React, { useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

interface StaffGuardProps {
  children: React.ReactNode;
}

export default function StaffGuard({ children }: StaffGuardProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession();

  useEffect(() => {
    if (!session && !isSessionPending) {
      const autoLogin = async () => {
        try {
          const { error } = await authClient.signIn.email({
            email: 'staff@myseller.com',
            password: 'Password123'
          });
          if (error) {
            // Register first
            await authClient.signUp.email({
              email: 'staff@myseller.com',
              password: 'Password123',
              name: 'MySeller Staff'
            });
            // Sign in
            await authClient.signIn.email({
              email: 'staff@myseller.com',
              password: 'Password123'
            });
          }
          window.location.reload();
        } catch (err) {
          console.error("Auto login failed:", err);
        }
      };
      autoLogin();
    }
  }, [session, isSessionPending]);

  if (isSessionPending || !session) {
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
          <span className="text-[12px] text-ink-muted dark:text-gray-400 font-medium tracking-wide">Autologging in to staff workspace...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
