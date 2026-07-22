import React from 'react';
import styles from '@/app/register/page.module.css';

interface PasswordOptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChangeSelected: () => void;
  onResetSelected: () => void;
}

export default function PasswordOptionModal({
  isOpen,
  onClose,
  onChangeSelected,
  onResetSelected
}: PasswordOptionModalProps) {
  if (!isOpen) return null;

  return (
    <div className={styles.modalBackdrop}>
      <div className={`${styles.modalContainer} overflow-hidden rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] p-6 shadow-2xl animate-scaleIn w-full max-w-md`}>
        
        {/* Header Indicator */}
        <div className="flex items-center space-x-3 mb-5 pb-4 border-b border-gray-100 dark:border-dark-border/50">
          <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
            <i className="ph-fill ph-lock text-xl"></i>
          </div>
          <div className="text-left">
            <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100">Update Password Options</h3>
            <p className="text-[11px] text-ink-muted dark:text-gray-500">Choose your preferred method</p>
          </div>
        </div>

        <div className="space-y-4 text-left">
          <p className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed mb-4">
            How would you like to update your master password?
          </p>

          <button 
            type="button"
            onClick={() => {
              onChangeSelected();
              onClose();
            }}
            className="w-full p-4 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 dark:hover:border-brand-500/50 hover:bg-brand-50/10 dark:hover:bg-brand-500/5 rounded-md flex items-start space-x-3.5 transition-all text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-md bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <i className="ph ph-shield-check text-lg"></i>
            </div>
            <div>
              <p className="font-semibold text-[13px] text-ink-dark dark:text-gray-200">Change Password</p>
              <p className="text-[11px] text-ink-muted dark:text-gray-500 mt-0.5">Use your current password to set a new password.</p>
            </div>
          </button>

          <button 
            type="button"
            onClick={() => {
              onResetSelected();
              onClose();
            }}
            className="w-full p-4 border border-gray-200 dark:border-dark-border hover:border-brand-500/50 dark:hover:border-brand-500/50 hover:bg-brand-50/10 dark:hover:bg-brand-500/5 rounded-md flex items-start space-x-3.5 transition-all text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-md bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <i className="ph ph-arrow-counter-clockwise text-lg"></i>
            </div>
            <div>
              <p className="font-semibold text-[13px] text-ink-dark dark:text-gray-200">Forgot / Reset Password</p>
              <p className="text-[11px] text-ink-muted dark:text-gray-500 mt-0.5">Send a verification code to your email to reset the password.</p>
            </div>
          </button>

          <button 
            type="button" 
            onClick={onClose}
            className="w-full py-2.5 mt-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 font-semibold text-[11px] rounded-sm hover:bg-gray-50 dark:hover:bg-[#121413] transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
}
