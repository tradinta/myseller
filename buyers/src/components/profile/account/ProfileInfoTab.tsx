import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

interface ProfileInfoTabProps {
  session: any;
  setStatusMsg: (msg: { text: string; type: 'success' | 'error' } | null) => void;
  addActivity: (title: string) => void;
}

export default function ProfileInfoTab({ session, setStatusMsg, addActivity }: ProfileInfoTabProps) {
  const [name, setName] = useState(session?.user?.name || '');
  const [email, setEmail] = useState(session?.user?.email || '');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name);
      setEmail(session.user.email);
    }
  }, [session]);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setIsUpdating(true);

    try {
      const { error } = await authClient.updateUser({ name });
      if (error) {
        setStatusMsg({ text: error.message || 'Failed to update account information', type: 'error' });
      } else {
        setStatusMsg({ text: 'Account information updated successfully!', type: 'success' });
        addActivity('Updated account profile name');
      }
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'An error occurred', type: 'error' });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <form onSubmit={handleUpdateInfo} className="bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-md p-6 max-w-xl space-y-6 shadow-sm animate-fadeIn">
      <div className="flex items-center space-x-4 pb-5 border-b border-gray-100 dark:border-dark-border/50">
        <div className="w-14 h-14 bg-gradient-to-tr from-brand-600 to-brand-400 text-white rounded-full flex items-center justify-center text-xl font-bold font-sans shadow-md">
          {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : '?'}
        </div>
        <div>
          <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Profile Image</h3>
          <p className="text-[11px] text-ink-muted dark:text-gray-500">Initials avatar generated from your account name.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5">
        <div className="flex flex-col space-y-1.5">
          <label htmlFor="name" className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Full Name</label>
          <input 
            type="text" 
            id="name" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            disabled={isUpdating}
            className="px-3 py-2 bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/50 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all disabled:opacity-70" 
            required
          />
        </div>

        <div className="flex flex-col space-y-1.5">
          <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Email Address</label>
          <input 
            type="email" 
            value={email} 
            disabled
            className="px-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-muted dark:text-gray-500 cursor-not-allowed select-none" 
          />
          <span className="text-[10px] text-ink-muted dark:text-gray-600 italic">Email modifications can be requested in the Security tab.</span>
        </div>
      </div>

      <div className="pt-4 flex justify-end">
        <button 
          type="submit" 
          disabled={isUpdating}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-[12px] rounded-sm transition-all shadow-sm btn-press flex items-center space-x-1.5 disabled:opacity-75"
        >
          {isUpdating ? (
            <>
              <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Updating...</span>
            </>
          ) : (
            <span>Save Profile Info</span>
          )}
        </button>
      </div>
    </form>
  );
}
