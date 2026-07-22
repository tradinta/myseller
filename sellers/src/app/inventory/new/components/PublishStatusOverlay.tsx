'use client';

import React from 'react';

interface PublishStatusOverlayProps {
  show: boolean;
  status: {
    step: 'validating' | 'media' | 'database' | 'success' | 'error';
    message: string;
  };
  generatedUPC: string;
  barcode: string;
  onClose: () => void;
  onReturnToCatalog: () => void;
}

export default function PublishStatusOverlay({
  show,
  status,
  generatedUPC,
  barcode,
  onClose,
  onReturnToCatalog
}: PublishStatusOverlayProps) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-white/70 dark:bg-[#0B0D0C]/75 z-50 flex items-center justify-center flex-col backdrop-blur-md transition-all">
      <div className="bg-white dark:bg-[#161917] p-8 rounded-lg border border-gray-250 dark:border-dark-border flex flex-col items-center max-w-sm w-full mx-4 shadow-xl text-center">
        
        {/* Status Icon Indicator */}
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-5">
          {status.step === 'error' ? (
            <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center border border-red-200 dark:border-red-900/50">
              <i className="ph ph-warning-circle text-red-500 text-3xl font-bold"></i>
            </div>
          ) : status.step === 'success' ? (
            <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-950/30 flex items-center justify-center border border-green-200 dark:border-green-900/50 animate-pop-in animate-bounce">
              <i className="ph ph-check-circle text-green-500 text-4.5xl font-bold"></i>
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center border border-brand-200 dark:border-brand-900/50">
              <i className="ph ph-spinner-gap animate-spin text-brand-500 text-3xl"></i>
            </div>
          )}
        </div>

        {/* Title / Message */}
        <h3 className="text-[14.5px] font-bold text-ink-dark dark:text-gray-150 mb-1.5">
          {status.step === 'error' ? 'Publishing Failed' :
           status.step === 'success' ? 'Product Uploaded!' :
           'Publishing Product'}
        </h3>
        <p className="text-[12px] text-ink-muted dark:text-gray-400 mb-5 px-1 leading-relaxed">
          {status.message}
        </p>

        {/* Checklists for visualization */}
        {status.step !== 'success' && status.step !== 'error' && (
          <div className="w-full flex flex-col gap-3.5 mb-5 text-left border-t border-gray-100 dark:border-dark-border pt-4">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className={`flex items-center gap-2 ${status.step !== 'validating' ? 'text-brand-600 dark:text-brand-400 font-semibold' : 'text-ink-base dark:text-gray-300 font-semibold'}`}>
                <i className={`ph-fill ${status.step !== 'validating' ? 'ph-check-circle text-brand-500' : 'ph-circle text-brand-500 animate-pulse'}`}></i> 
                Validating metadata
              </span>
            </div>

            <div className="flex items-center justify-between text-[11.5px]">
              <span className={`flex items-center gap-2 ${status.step === 'database' ? 'text-brand-600 dark:text-brand-400 font-semibold' : status.step === 'media' ? 'text-brand-500 font-semibold' : 'text-ink-muted dark:text-gray-500'}`}>
                <i className={`ph-fill ${status.step === 'database' ? 'ph-check-circle text-brand-500' : status.step === 'media' ? 'ph-circle text-brand-500 animate-pulse' : 'ph-circle text-gray-300'}`}></i> 
                Uploading assets to Cloudflare R2
              </span>
            </div>

            <div className="flex items-center justify-between text-[11.5px]">
              <span className={`flex items-center gap-2 ${status.step === 'database' ? 'text-brand-500 font-semibold' : 'text-ink-muted dark:text-gray-500'}`}>
                <i className={`ph-fill ${status.step === 'database' ? 'ph-circle text-brand-500 animate-pulse' : 'ph-circle text-gray-300'}`}></i> 
                Saving product to PostgreSQL
              </span>
            </div>
          </div>
        )}

        {/* barcode visual preview on success */}
        {status.step === 'success' && (
          <div className="flex flex-col items-center bg-[#FAFAFA] dark:bg-[#161917] p-4 border border-gray-200 dark:border-dark-border rounded w-full mb-5 text-center animate-pop-in">
            <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-bold mb-2">Registered Barcode (UPC)</span>
            <svg className="h-12 w-full text-black dark:text-white" fill="currentColor" viewBox="0 0 100 30">
              <rect x="5" y="2" width="2" height="26" />
              <rect x="9" y="2" width="1" height="26" />
              <rect x="12" y="2" width="3" height="26" />
              <rect x="17" y="2" width="1" height="26" />
              <rect x="20" y="2" width="2" height="26" />
              <rect x="24" y="2" width="4" height="26" />
              <rect x="30" y="2" width="1" height="26" />
              <rect x="33" y="2" width="2" height="26" />
              <rect x="37" y="2" width="3" height="26" />
              <rect x="42" y="2" width="1" height="26" />
              <rect x="45" y="2" width="4" height="26" />
              <rect x="51" y="2" width="2" height="26" />
              <rect x="55" y="2" width="1" height="26" />
              <rect x="58" y="2" width="3" height="26" />
              <rect x="63" y="2" width="1" height="26" />
              <rect x="66" y="2" width="2" height="26" />
              <rect x="70" y="2" width="4" height="26" />
              <rect x="76" y="2" width="1" height="26" />
              <rect x="79" y="2" width="2" height="26" />
              <rect x="83" y="2" width="3" height="26" />
              <rect x="88" y="2" width="1" height="26" />
              <rect x="91" y="2" width="4" height="26" />
            </svg>
            <span className="text-[11px] font-mono tracking-[0.2em] text-ink-dark dark:text-gray-300 mt-2 font-medium">{generatedUPC || barcode}</span>
          </div>
        )}

        {/* button controls */}
        {status.step === 'success' && (
          <div className="w-full flex flex-col gap-2 animate-pop-in">
            <button 
              type="button" 
              onClick={onReturnToCatalog} 
              className="w-full py-2.5 bg-brand-500 text-white rounded text-[12px] font-bold hover:bg-brand-600 transition-all btn-press shadow-xs"
            >
              Return to Catalog
            </button>
          </div>
        )}

        {status.step === 'error' && (
          <div className="w-full flex flex-col gap-2 animate-pop-in">
            <button 
              type="button" 
              onClick={onClose} 
              className="w-full py-2.5 bg-red-500 hover:bg-red-600 text-white rounded text-[12px] font-bold transition-all btn-press shadow-xs"
            >
              Close and Edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
