'use client';

import React from 'react';

interface MpesaModalProps {
  showMpesaModal: boolean;
  setShowMpesaModal: (val: boolean) => void;
  checkoutStep: 'idle' | 'sending' | 'prompt' | 'success';
  setCheckoutStep: (val: 'idle' | 'sending' | 'prompt' | 'success') => void;
  mpesaPhone: string;
  setMpesaPhone: (val: string) => void;
  cartTotal: number;
  handleMpesaSubmit: (e: React.FormEvent) => void;
  handleSimulatePin: () => void;
}

export default function MpesaModal({
  showMpesaModal, setShowMpesaModal, checkoutStep, setCheckoutStep, mpesaPhone, setMpesaPhone, cartTotal, handleMpesaSubmit, handleSimulatePin
}: MpesaModalProps) {
  if (!showMpesaModal) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-dark/60 backdrop-blur-sm" onClick={() => checkoutStep === 'idle' && setShowMpesaModal(false)} />
      
      <div className="relative w-full max-w-[380px] bg-white dark:bg-dark-bg rounded-xl shadow-2xl p-6 overflow-hidden border border-gray-200 dark:border-dark-border animate-pop-in">
        
        {checkoutStep === 'idle' && (
          <div className="animate-fade-in">
            <button 
              onClick={() => setShowMpesaModal(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors"
            >
              <i className="ph-bold ph-x text-sm"></i>
            </button>

            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-500 mb-5 mx-auto">
              <i className="ph-fill ph-device-mobile text-2xl"></i>
            </div>
            
            <div className="text-center mb-6">
              <h2 className="text-[18px] font-bold text-ink-dark dark:text-gray-100 mb-1">Pay with M-Pesa</h2>
              <p className="text-ink-muted text-[12px]">Enter your Safaricom number to receive an STK Push on your phone.</p>
            </div>

            <form onSubmit={handleMpesaSubmit} className="space-y-5">
              <div>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 font-bold font-mono text-ink-muted text-[13px]">+254</div>
                  <input 
                    type="tel"
                    required
                    pattern="[0-9]{9}"
                    value={mpesaPhone}
                    onChange={(e) => setMpesaPhone(e.target.value)}
                    placeholder="712345678"
                    className="w-full h-11 bg-surface-bg dark:bg-dark-hover border border-gray-200 dark:border-dark-border rounded-lg pl-14 pr-3.5 font-mono font-bold text-[14px] text-ink-dark dark:text-gray-100 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition-all outline-none placeholder:font-sans placeholder:font-normal placeholder:text-ink-muted"
                  />
                </div>
              </div>
              
              <div className="bg-surface-bg dark:bg-dark-hover p-3.5 rounded-lg border border-gray-200 dark:border-dark-border flex justify-between items-center font-bold">
                <span className="text-ink-muted text-[12px]">Amount due</span>
                <span className="text-[15px] font-mono text-brand-600 dark:text-brand-400">KSh {cartTotal.toLocaleString()}</span>
              </div>

              <button 
                type="submit"
                className="w-full h-11 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[13px] transition-all shadow-sm btn-press flex items-center justify-center gap-2"
              >
                Send Prompt <i className="ph-bold ph-paper-plane-right"></i>
              </button>
            </form>
          </div>
        )}

        {checkoutStep === 'sending' && (
          <div className="py-10 flex flex-col items-center justify-center text-center animate-fade-in">
            <i className="ph-bold ph-spinner-gap animate-spin text-4xl text-brand-500 mb-4"></i>
            <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-1">Connecting to Safaricom...</h2>
            <p className="text-ink-muted text-[12px]">Initiating secure STK Push request for +254 {mpesaPhone}</p>
          </div>
        )}

        {checkoutStep === 'prompt' && (
          <div className="animate-fade-in">
            <div className="text-center mb-6">
              <h2 className="text-[18px] font-bold text-ink-dark dark:text-gray-100 mb-1">Check Your Phone</h2>
              <p className="text-ink-muted text-[12px]">We've sent a prompt to +254 {mpesaPhone}. Enter your M-Pesa PIN to complete the payment.</p>
            </div>

            <div className="bg-[#1A1F1B] rounded-2xl p-5 text-gray-200 mb-4 relative overflow-hidden shadow-lg mx-auto w-full border border-[#282D29]">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-4 bg-black rounded-b-lg"></div>
              <div className="text-[10px] font-medium text-gray-500 mb-5 text-center pt-1 tracking-widest">M-PESA</div>
              <div className="font-bold text-[14px] mb-2 leading-snug text-white">Do you want to pay KSh {cartTotal.toLocaleString()} to MySeller Marketplace?</div>
              <div className="text-[11px] text-gray-400 mb-3">Enter M-PESA PIN</div>
              <div className="w-full h-10 bg-black/50 rounded-lg border border-white/10 flex items-center justify-center mb-5">
                <span className="text-xl tracking-[0.5em] text-white">****</span>
              </div>
              <div className="flex gap-2 text-[12px] font-bold">
                <button onClick={() => setCheckoutStep('idle')} className="flex-1 py-2 text-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors">Cancel</button>
                <button onClick={handleSimulatePin} className="flex-1 py-2 text-center rounded-lg bg-brand-500 hover:bg-brand-600 text-white transition-colors">OK</button>
              </div>
            </div>
          </div>
        )}

        {checkoutStep === 'success' && (
          <div className="py-8 flex flex-col items-center justify-center text-center animate-pop-in">
            <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 rounded-full flex items-center justify-center text-brand-600 dark:text-brand-400 mb-5 shadow-sm">
              <i className="ph-fill ph-check-circle text-3xl"></i>
            </div>
            <h2 className="text-[18px] font-bold text-ink-dark dark:text-gray-100 mb-1.5">Payment Successful!</h2>
            <p className="text-ink-muted text-[12px] mb-5 px-4">Your order has been confirmed and is being processed by the merchant.</p>
            <div className="px-4 py-2 bg-surface-bg dark:bg-dark-hover border border-gray-200 dark:border-dark-border rounded-lg font-mono text-[11px] font-bold text-brand-600 dark:text-brand-400 tracking-wider">
              RECEIPT: MPESA-{Math.floor(Math.random() * 900000) + 100000}
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
}
