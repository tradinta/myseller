'use client';

import React, { useEffect, useRef, useState } from 'react';

interface StripePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientSecret: string;
  orderId: string;
  paymentIntentId: string;
  email: string;
  amount: number;
  stripeKey: string;
  onSuccess: (order: any) => void;
}

const loadStripeScript = (): Promise<any> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    if ((window as any).Stripe) {
      resolve((window as any).Stripe);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.onload = () => {
      resolve((window as any).Stripe);
    };
    script.onerror = () => {
      reject(new Error('Failed to load Stripe.js SDK'));
    };
    document.body.appendChild(script);
  });
};

export default function StripePaymentModal({
  isOpen,
  onClose,
  clientSecret,
  orderId,
  paymentIntentId,
  email,
  amount,
  stripeKey,
  onSuccess,
}: StripePaymentModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [showDevHelper, setShowDevHelper] = useState(false);

  const handleCopyCard = (num: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(num);
      setCopyStatus(`Copied ${label}!`);
      setTimeout(() => setCopyStatus(''), 3000);
    }
  };
  
  const stripeRef = useRef<any>(null);
  const elementsRef = useRef<any>(null);
  const cardNumberRef = useRef<any>(null);
  const cardExpiryRef = useRef<any>(null);
  const cardCvcRef = useRef<any>(null);

  const mountTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen || !clientSecret) return;

    let isMounted = true;
    setErrorMessage('');
    setIsProcessing(false);

    const initStripeElements = async () => {
      try {
        const StripeSDK = await loadStripeScript();
        if (!StripeSDK) return;

        const stripe = StripeSDK(stripeKey);
        stripeRef.current = stripe;
        
        // Determine dark mode
        const isDark = document.documentElement.classList.contains('dark');
        
        const style = {
          base: {
            color: isDark ? '#F3F4F6' : '#121413',
            fontFamily: 'JetBrains Mono, Fira Code, monospace, Courier New',
            fontSize: '13px',
            '::placeholder': {
              color: isDark ? '#4B5563' : '#9CA3AF',
            },
          },
          invalid: {
            color: '#EF4444',
            iconColor: '#EF4444',
          },
        };

        const elements = stripe.elements();
        elementsRef.current = elements;

        const cardNumber = elements.create('cardNumber', { style });
        const cardExpiry = elements.create('cardExpiry', { style });
        const cardCvc = elements.create('cardCvc', { style });

        cardNumberRef.current = cardNumber;
        cardExpiryRef.current = cardExpiry;
        cardCvcRef.current = cardCvc;

        // Add a micro-delay to ensure DOM containers are fully rendered
        mountTimeoutRef.current = setTimeout(() => {
          if (!isMounted) return;
          
          const numContainer = document.getElementById('element-card-number');
          const expContainer = document.getElementById('element-card-expiry');
          const cvcContainer = document.getElementById('element-card-cvc');

          if (numContainer && expContainer && cvcContainer) {
            cardNumber.mount('#element-card-number');
            cardExpiry.mount('#element-card-expiry');
            cardCvc.mount('#element-card-cvc');
          }
        }, 150);

      } catch (err: any) {
        console.error('Failed to load Stripe elements:', err);
        setErrorMessage('Stripe payment elements failed to load. Please try again.');
      }
    };

    initStripeElements();

    return () => {
      isMounted = false;
      if (mountTimeoutRef.current) clearTimeout(mountTimeoutRef.current);
      
      // Cleanup elements to prevent duplicate mounting errors
      try {
        if (cardNumberRef.current) cardNumberRef.current.destroy();
        if (cardExpiryRef.current) cardExpiryRef.current.destroy();
        if (cardCvcRef.current) cardCvcRef.current.destroy();
      } catch (e) {
        console.warn('Stripe elements cleanup warning:', e);
      }
      
      cardNumberRef.current = null;
      cardExpiryRef.current = null;
      cardCvcRef.current = null;
      elementsRef.current = null;
    };
  }, [isOpen, clientSecret, stripeKey]);

  if (!isOpen) return null;

  const processPayment = async (paymentMethodSource: any) => {
    setIsProcessing(true);
    setErrorMessage('');

    try {
      const stripe = stripeRef.current;
      if (!stripe) {
        throw new Error('Stripe SDK not initialized. Please refresh.');
      }

      // If it is a string ID like 'pm_card_visa', we pass it directly. Otherwise, we wrap the Element.
      const paymentMethodData = typeof paymentMethodSource === 'string'
        ? paymentMethodSource
        : { card: paymentMethodSource };

      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethodData,
      });

      if (error) {
        setErrorMessage(error.message || 'Payment authorization failed.');
        setIsProcessing(false);
        return;
      }

      if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'requires_capture')) {
        // Call backend to verify and confirm order status
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        const response = await fetch(`${API_URL}/products/checkout/confirm-intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            orderId,
          }),
        });

        if (!response.ok) {
          throw new Error('Payment succeeded, but database confirmation failed. Please contact support.');
        }

        const data = await response.json();
        if (data.success) {
          onSuccess(data.order);
        } else {
          throw new Error('Order verification failed. Please contact support.');
        }
      } else {
        throw new Error(`Unexpected payment state: ${paymentIntent?.status}`);
      }
    } catch (err: any) {
      console.error('Stripe authorization error:', err);
      setErrorMessage(err.message || 'An error occurred during card authorization.');
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing) return;
    await processPayment(cardNumberRef.current);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
        onClick={() => !isProcessing && onClose()} 
      />
      
      {/* Modal Card */}
      <div className="relative w-full max-w-[420px] bg-white dark:bg-dark-card rounded-md shadow-2xl flex flex-col overflow-hidden border border-gray-200 dark:border-dark-border animate-fade-in">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-dark-border shrink-0">
          <div className="flex items-center gap-2">
            <i className="ph-bold ph-shield-check text-brand-600 dark:text-brand-400 text-lg"></i>
            <span className="font-bold text-[13px] text-ink-dark dark:text-gray-200 uppercase tracking-wider font-mono">Secure Card Details</span>
          </div>
          {!isProcessing && (
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-dark-hover text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 transition-colors btn-press"
            >
              <i className="ph ph-x text-lg"></i>
            </button>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 flex flex-col space-y-5">
          {/* Reassuring Notice */}
          <div className="text-[12px] text-ink-base dark:text-gray-300 leading-relaxed bg-brand-50/20 dark:bg-brand-500/5 p-3.5 border border-brand-100/50 dark:border-brand-500/10 rounded-sm">
            <p>
              Your delivery details have been recorded. Enter card details below to finalize the payment of <strong className="text-ink-dark dark:text-white font-mono">Kes {amount.toLocaleString('en-KE')}</strong>. A digital receipt will be sent to <strong className="text-ink-dark dark:text-white font-mono">{email}</strong>.
            </p>
          </div>

          {/* Dev Helper Panel for Test Cards */}
          {stripeKey.startsWith('pk_test_') && (
            <div className="space-y-2">
              <button 
                type="button"
                onClick={() => setShowDevHelper(!showDevHelper)}
                className="w-full flex items-center justify-between px-3 py-2 bg-amber-50 dark:bg-amber-950/15 border border-amber-250 dark:border-amber-900/30 rounded-sm text-[11px] text-amber-800 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/25 transition-all font-mono"
              >
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <i className="ph-bold ph-wrench"></i>
                  <span>Dev Helper: Test Cards</span>
                </span>
                <i className={`ph ph-caret-${showDevHelper ? 'up' : 'down'} text-[12px]`}></i>
              </button>
              
              {showDevHelper && (
                <div className="p-3 bg-[#FAFAFA] dark:bg-[#121413] border border-gray-250 dark:border-dark-border rounded-sm space-y-2 text-[11px] animate-[fadeIn_0.2s_ease-out]">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center bg-white dark:bg-dark-card p-2 border border-gray-200 dark:border-dark-border rounded-xs">
                      <div>
                        <span className="font-semibold text-ink-dark dark:text-gray-200">Standard Card (Success)</span>
                        <span className="font-mono text-ink-muted dark:text-gray-500 block">4242 •••• •••• 4242</span>
                      </div>
                      <button 
                        type="button" 
                        disabled={isProcessing}
                        onClick={() => processPayment('pm_card_visa')}
                        className="px-2.5 py-1 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-xs font-semibold text-[10px] shrink-0"
                      >
                        ⚡ Autofill & Pay
                      </button>
                    </div>

                    <div className="flex justify-between items-center bg-white dark:bg-dark-card p-2 border border-gray-200 dark:border-dark-border rounded-xs">
                      <div>
                        <span className="font-semibold text-ink-dark dark:text-gray-200">3D Secure (Requires Auth)</span>
                        <span className="font-mono text-ink-muted dark:text-gray-500 block font-medium">4000 •••• •••• 3184</span>
                      </div>
                      <button 
                        type="button" 
                        disabled={isProcessing}
                        onClick={() => processPayment('pm_card_threeDSecureRequired')}
                        className="px-2.5 py-1 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-xs font-semibold text-[10px] shrink-0"
                      >
                        ⚡ Autofill & Pay
                      </button>
                    </div>

                    <div className="flex justify-between items-center bg-white dark:bg-dark-card p-2 border border-gray-200 dark:border-dark-border rounded-xs">
                      <div>
                        <span className="font-semibold text-ink-dark dark:text-gray-200">Declined Card (Decline Error)</span>
                        <span className="font-mono text-ink-muted dark:text-gray-550 block">4000 •••• •••• 0002</span>
                      </div>
                      <button 
                        type="button" 
                        disabled={isProcessing}
                        onClick={() => processPayment('pm_card_chargeDeclined')}
                        className="px-2.5 py-1 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-xs font-semibold text-[10px] shrink-0"
                      >
                        ⚡ Autofill & Pay
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Secure Card Inputs */}
          <div className="space-y-4">
            {/* Card Number element */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider block">
                Card Number
              </label>
              <div className="relative flex items-center bg-surface-bg dark:bg-[#121413] border border-gray-250 dark:border-dark-border rounded-sm px-3.5 py-3.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                <i className="ph ph-credit-card absolute left-3.5 text-ink-muted text-lg"></i>
                <div id="element-card-number" className="w-full pl-7" />
              </div>
            </div>

            {/* Expiry & CVC grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider block">
                  Expiration
                </label>
                <div className="bg-surface-bg dark:bg-[#121413] border border-gray-250 dark:border-dark-border rounded-sm px-3.5 py-3.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                  <div id="element-card-expiry" className="w-full" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-wider block">
                  CVC Code
                </label>
                <div className="bg-surface-bg dark:bg-[#121413] border border-gray-250 dark:border-dark-border rounded-sm px-3.5 py-3.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
                  <div id="element-card-cvc" className="w-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="bg-red-50 dark:bg-red-550/10 border border-red-200 dark:border-red-500/30 text-red-650 dark:text-red-400 p-3 rounded-sm flex items-start gap-2.5 font-medium text-[11px] animate-fade-in">
              <i className="ph ph-warning-circle text-base shrink-0 mt-0.5"></i>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button 
              type="submit" 
              disabled={isProcessing}
              className="w-full bg-brand-500 text-white font-semibold text-[13px] py-3.5 rounded-sm hover:bg-brand-600 shadow-dense dark:shadow-dense-dark transition-all btn-press flex items-center justify-center relative overflow-hidden"
            >
              {isProcessing ? (
                <div className="absolute inset-0 bg-brand-600 flex items-center justify-center">
                  <i className="ph ph-circle-notch animate-spin text-lg text-white"></i>
                </div>
              ) : (
                <span className="flex items-center">
                  <i className="ph-fill ph-lock-key mr-2"></i> Authorize & Pay Kes {amount.toLocaleString('en-KE')}
                </span>
              )}
            </button>
          </div>

          {/* Brand verification footer */}
          <div className="flex items-center justify-center space-x-2 text-[10px] text-ink-muted dark:text-gray-500 pt-1.5 border-t border-gray-100 dark:border-dark-border/45">
            <i className="ph-fill ph-shield-check text-brand-600 dark:text-brand-400 text-sm"></i>
            <span>TLS Encrypted connection. Verified via Stripe.</span>
          </div>
        </form>

      </div>
    </div>
  );
}
