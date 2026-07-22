'use client';

import React from 'react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: React.ReactNode;
  icon?: string;
  iconColorClass?: string;
}

export default function InfoModal({
  isOpen,
  onClose,
  title,
  description,
  icon = 'ph-bold ph-info',
  iconColorClass = 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-200 dark:border-brand-500/20'
}: InfoModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-ink-dark/60 backdrop-blur-sm transition-opacity duration-300" 
        onClick={onClose} 
      />
      
      {/* Modal Box */}
      <div className="relative w-full max-w-[420px] bg-white dark:bg-dark-bg rounded-xl shadow-2xl p-6 overflow-hidden border border-gray-200 dark:border-dark-border animate-pop-in">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors"
        >
          <i className="ph-bold ph-x text-sm"></i>
        </button>

        <div className={`w-12 h-12 border rounded-xl flex items-center justify-center mb-5 ${iconColorClass}`}>
          <i className={`text-2xl ${icon}`}></i>
        </div>
        
        <div className="mb-6">
          <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-2">{title}</h2>
          <div className="text-ink-base dark:text-gray-400 text-[12px] leading-relaxed space-y-3">
            {description}
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
