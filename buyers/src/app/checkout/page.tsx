'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import QuickAuthModal from '@/components/profile/QuickAuthModal';
import countiesData from '@/lib/counties.json';
import OrderSummary from '@/components/checkout/OrderSummary';
import StripePaymentModal from '@/components/checkout/StripePaymentModal';

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const { cart, loading: isCartLoading, cartTotal, cartCount, clearCart, syncItem, removeItem } = useCart(userId);

  // Form fields
  const [customerName, setCustomerName] = useState(session?.user?.name || '');
  const [email, setEmail] = useState(session?.user?.email || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [selectedTown, setSelectedTown] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [mpesaNumber, setMpesaNumber] = useState('');
  
  // Checkout experience states
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountFlat, setDiscountFlat] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');
  const [checkoutStartTime] = useState(Date.now());
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'idle' | 'sending' | 'success'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Security checks loader states
  const [isCheckingSecurity, setIsCheckingSecurity] = useState(true);
  const [securityErrors, setSecurityErrors] = useState<string[]>([]);
  const [triggerValidationCount, setTriggerValidationCount] = useState(0);

  // Support modal states
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportModalErrors, setSupportModalErrors] = useState<string[]>([]);

  // Stripe Element state
  const [stripeKey, setStripeKey] = useState('');
  const [stripeClientSecret, setStripeClientSecret] = useState('');
  const [stripeOrderId, setStripeOrderId] = useState('');
  const [stripePaymentIntentId, setStripePaymentIntentId] = useState('');
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);

  // Auth gate state
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Cart item delete confirmation modal states
  const [showRemoveConfirmModal, setShowRemoveConfirmModal] = useState(false);
  const [pendingRemoveProductId, setPendingRemoveProductId] = useState<string | null>(null);

  // Run security checks when cart items or quantities change
  useEffect(() => {
    if (cart.length === 0) {
      setIsCheckingSecurity(false);
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      const performSecurityChecks = async () => {
        try {
          let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
          if (baseUrl.endsWith('/')) {
            baseUrl = baseUrl.slice(0, -1);
          }
          const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

          const res = await fetch(`${API_URL}/products/checkout/validate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: cart.map(item => ({
                productId: item.product.id,
                quantity: item.quantity
              }))
            })
          });

          if (res.ok) {
            const data = await res.json();
            if (!data.valid) {
              setSecurityErrors(data.errors || ['Some items are no longer available.']);
            } else {
              setSecurityErrors([]);
            }
          } else {
            console.warn('Security validation endpoint failed');
          }
        } catch (err) {
          console.error('Failed to run security checks:', err);
        } finally {
          setIsCheckingSecurity(false);
        }
      };

      performSecurityChecks();
    }, triggerValidationCount === 0 ? 0 : 2500);

    return () => clearTimeout(delayDebounceFn);
  }, [cart, triggerValidationCount]);

  // Load publishable key on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || localStorage.getItem('myseller_stripe_pub_key') || '';
      setStripeKey(storedKey);
    }
  }, []);

  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  // Fetch wallet balance when userId is loaded
  useEffect(() => {
    if (!userId) return;
    const fetchWalletBalance = async () => {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        const res = await fetch(`${API_URL}/wallet?userId=${userId}`);
        if (res.ok) {
          const data = await res.json();
          setWalletBalance(Number(data.balance));
        }
      } catch (err) {
        console.error('Failed to load wallet balance:', err);
      }
    };
    fetchWalletBalance();
  }, [userId]);

  // Load saved addresses and mpesa number on mount if logged in
  useEffect(() => {
    if (!userId) return;
    const fetchAddressesAndMpesa = async () => {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        // Fetch addresses
        const addrRes = await fetch(`${API_URL}/products/addresses?userId=${userId}&t=${Date.now()}`, { cache: 'no-store' });
        if (addrRes.ok) {
          const text = await addrRes.text();
          if (text.trim()) {
            const data = JSON.parse(text);
            setSavedAddresses(data);
            if (data.length > 0) {
              const defAddr = data.find((a: any) => a.isDefault) || data[0];
              setSelectedAddressId(defAddr.id);
              setSelectedCounty(defAddr.county);
              setSelectedTown(defAddr.town);
              setAddress(defAddr.address);
            }
          }
        }

        // Fetch mpesa
        const mpesaRes = await fetch(`${API_URL}/products/user/mpesa?userId=${userId}&t=${Date.now()}`, { cache: 'no-store' });
        if (mpesaRes.ok) {
          const mpesaText = await mpesaRes.text();
          if (mpesaText.trim()) {
            const mpesaData = JSON.parse(mpesaText);
            setMpesaNumber(mpesaData.mpesaNumber || '');
          }
        }
      } catch (err) {
        console.error('Failed to load profile data during checkout:', err);
      }
    };
    fetchAddressesAndMpesa();
  }, [userId]);

  // Sync form fields when session becomes available
  useEffect(() => {
    if (session?.user) {
      if (!customerName && session.user.name) setCustomerName(session.user.name);
      if (!email && session.user.email) setEmail(session.user.email);
    }
  }, [session?.user]);

  // Set default theme
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDark = document.documentElement.classList.contains('dark');
      setIsDarkMode(isDark);
    }
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;

    setIsValidatingPromo(true);
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
    const orgId = cart.length > 0 ? (cart[0].product.sellerId || (cart[0].product as any).organization?.id || '') : '';

    try {
      const res = await fetch(`${API_URL}/products/promo-code/validate?code=${encodeURIComponent(promoCode)}&orgId=${orgId}&userId=${userId || ''}`, {
        credentials: 'include'
      });
      const data = await res.json();
      
      if (res.ok && data.valid) {
        if (data.discountType === 'PERCENTAGE') {
          setDiscountPercent(data.discountValue);
          setDiscountFlat(0);
        } else {
          setDiscountFlat(data.discountValue);
          setDiscountPercent(0);
        }
        setPromoMessage(data.message);
      } else {
        setDiscountPercent(0);
        setDiscountFlat(0);
        setPromoMessage(data.message || 'Invalid promo code');
        setTimeout(() => setPromoMessage(''), 3000);
      }
    } catch (err) {
      setPromoMessage('Error validating promo code');
      setTimeout(() => setPromoMessage(''), 2000);
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const finalSubtotal = cartTotal;
  const discountAmount = discountFlat > 0 
    ? discountFlat 
    : (finalSubtotal * discountPercent) / 100;
  
  const platformFee = 0;
  const processingFee = paymentMethod === 'stripe'
    ? Math.round(((finalSubtotal - discountAmount) * 0.029) + 30)
    : 0;
  const finalTotal = Math.max(0, finalSubtotal - discountAmount + platformFee + processingFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage('');
    setCheckoutStep('sending');

    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

    const purchaseDurationSeconds = Math.round((Date.now() - checkoutStartTime) / 1000);

    try {
      const response = await fetch(`${API_URL}/products/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId || null,
          customerName,
          guestEmail: email,
          guestPhone: phone,
          deliveryAddress: `${address}, ${selectedTown}, ${selectedCounty}`,
          paymentMethod,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity
          })),
          discountCode: promoCode || null,
          purchaseDurationSeconds,
          userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : null,
          embed: true,
          mpesaNumber: mpesaNumber || null
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Checkout request failed.');
      }

      // Save address if new
      if (userId && selectedAddressId === 'new') {
        const isAlreadySaved = savedAddresses.some(
          a => a.county.toLowerCase() === selectedCounty.toLowerCase() &&
               a.town.toLowerCase() === selectedTown.toLowerCase() &&
               a.address.toLowerCase() === address.toLowerCase()
        );
        if (!isAlreadySaved) {
          try {
            await fetch(`${API_URL}/products/addresses`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId,
                county: selectedCounty,
                town: selectedTown,
                address,
                isDefault: savedAddresses.length === 0
              })
            });
          } catch (addrErr) {
            console.error('Failed to save checkout address:', addrErr);
          }
        }
      }

      const resData = await response.json();

      if (paymentMethod === 'wallet') {
        clearCart();
        setCheckoutStep('success');
        setIsSubmitting(false);
        router.push(`/checkout/success?order_id=${resData.order.id}`);
        return;
      }

      if (resData.clientSecret) {
        setStripeClientSecret(resData.clientSecret);
        setStripeOrderId(resData.order.id);
        setStripePaymentIntentId(resData.paymentIntentId);
        setIsStripeModalOpen(true);
        setIsSubmitting(false);
        setCheckoutStep('idle');
      } else {
        throw new Error('Stripe Client Secret not returned by server.');
      }

    } catch (err: any) {
      const errorMsg = err.message || 'Checkout failed. Please check your inventory availability.';
      setErrorMessage(errorMsg);
      setCheckoutStep('idle');
      setIsSubmitting(false);

      // Record failed checkout attempt
      try {
        await fetch(`${API_URL}/products/failed-attempt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            userId: userId || null,
            cartItems: cart,
            errorMessage: `Stripe/Checkout creation error: ${errorMsg}`
          })
        });
      } catch (logErr) {
        console.error('Failed to log failed checkout record:', logErr);
      }

      setSupportModalErrors([errorMsg]);
      setShowSupportModal(true);
    }
  };

  const handleRemoveItemAttempt = (productId: string) => {
    if (cart.length === 1) {
      setPendingRemoveProductId(productId);
      setShowRemoveConfirmModal(true);
    } else {
      removeItem(productId);
      setTriggerValidationCount(prev => prev + 1);
    }
  };

  const handleSyncItemAttempt = (productId: string, newQty: number, product: any) => {
    if (newQty <= 0) {
      if (cart.length === 1) {
        setPendingRemoveProductId(productId);
        setShowRemoveConfirmModal(true);
      } else {
        removeItem(productId);
        setTriggerValidationCount(prev => prev + 1);
      }
    } else {
      syncItem(productId, newQty, product);
      setTriggerValidationCount(prev => prev + 1);
    }
  };

  const countyObject = countiesData.find(c => c.name === selectedCounty);
  const townsList = countyObject ? countyObject.towns : [];

  // Render Shimmer Shimmer Loader
  if (isCartLoading || (cart.length > 0 && isCheckingSecurity)) {
    return (
      <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
          .shimmer-loader {
            background: linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite linear;
          }
          .dark .shimmer-loader {
            background: linear-gradient(90deg, #1e2220 25%, #2a2e2c 50%, #1e2220 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite linear;
          }
        `}} />
        <Header 
          isDarkMode={isDarkMode} 
          toggleTheme={toggleTheme} 
          cartItemCount={cartCount} 
          setIsCartOpen={() => {}} 
        />
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-12">
          <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 mb-2 tracking-tight">Checkout</h1>
          <p className="text-ink-muted dark:text-gray-450 mb-8 font-mono text-[11px] uppercase tracking-wider">Confirm details & secure payment</p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-6 shadow-sm space-y-6">
              <div className="bg-brand-50/25 dark:bg-brand-900/5 border border-brand-200/40 dark:border-brand-900/10 rounded-sm p-4 space-y-3">
                <h3 className="font-bold text-[12px] text-brand-700 dark:text-brand-400 flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                  <span>Running security & validation checks...</span>
                </h3>
              </div>
              <div className="space-y-4">
                <div className="h-4 w-1/4 shimmer-loader rounded-xs"></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-10 shimmer-loader rounded-xs"></div>
                  <div className="h-10 shimmer-loader rounded-xs"></div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5 bg-white dark:bg-dark-card border border-gray-250 dark:border-dark-border rounded-sm p-6 shadow-sm space-y-6">
              <div className="h-4 w-1/3 shimmer-loader rounded-xs"></div>
              <div className="h-20 shimmer-loader rounded-xs"></div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
        <Header 
          isDarkMode={isDarkMode} 
          toggleTheme={toggleTheme} 
          cartItemCount={0} 
          setIsCartOpen={() => {}} 
        />
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-12 flex items-center justify-center animate-fade-in">
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-12 max-w-[420px] w-full text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 mx-auto">
              <i className="ph-bold ph-shield-check text-xl"></i>
            </div>
            <div>
              <h3 className="font-bold text-[15px] text-ink-dark dark:text-gray-200 uppercase tracking-wider font-mono">Payment Verified!</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-400 mt-1 leading-relaxed">
                Your order is confirmed. Redirecting to receipt page...
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme} 
        cartItemCount={cartCount} 
        setIsCartOpen={() => {}} 
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-12">
        <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 mb-2 tracking-tight">Checkout</h1>
        <p className="text-ink-muted dark:text-gray-450 mb-8 font-mono text-[11px] uppercase tracking-wider">Confirm details & secure payment</p>

        {cart.length === 0 ? (
          <div className="border border-dashed border-gray-300 dark:border-dark-border/80 rounded-sm p-16 text-center flex flex-col items-center justify-center space-y-4 bg-white dark:bg-dark-card shadow-sm">
            <div className="w-14 h-14 rounded-full bg-gray-50 dark:bg-dark-bg flex items-center justify-center text-ink-muted">
              <i className="ph ph-shopping-cart text-2xl"></i>
            </div>
            <div>
              <h3 className="font-semibold text-[15px] text-ink-dark dark:text-gray-200 mb-1">Your cart is empty</h3>
              <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs leading-relaxed mx-auto">
                Add objects from our storefront catalog before processing checkout.
              </p>
            </div>
            <button onClick={() => router.push('/')} className="px-6 py-2.5 bg-brand-500 text-white hover:bg-brand-600 rounded-sm text-[12px] font-medium transition-colors btn-press">
              Explore Storefront
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Checkout Form */}
            <div className="lg:col-span-7 flex flex-col space-y-8">
              {!userId && checkoutStep === 'idle' && (
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-8 shadow-dense dark:shadow-dense-dark text-center flex flex-col items-center justify-center py-16 space-y-5">
                  <div className="w-16 h-16 rounded-full bg-brand-500/10 dark:bg-brand-500/15 flex items-center justify-center">
                    <i className="ph-bold ph-user-circle text-3xl text-brand-500"></i>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-1">Sign in to continue</h3>
                    <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mx-auto leading-relaxed">
                      To protect your purchase and enable order tracking, we require you to sign in or create an account before checkout.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="px-6 py-2.5 bg-brand-500 text-white rounded-sm text-[12px] font-semibold hover:bg-brand-600 transition-colors shadow-dense btn-press flex items-center gap-1.5"
                    >
                      <i className="ph ph-sign-in text-sm"></i>
                      <span>Sign In</span>
                    </button>
                    <button
                      onClick={() => router.push('/')}
                      className="px-6 py-2.5 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 rounded-sm text-[12px] font-medium hover:border-brand-500 transition-colors btn-press"
                    >
                      Back to Store
                    </button>
                  </div>
                </div>
              )}

              {userId && checkoutStep === 'idle' && (
                <form onSubmit={handleSubmit} className="space-y-8">
                  {securityErrors.length > 0 && (
                    <div className="bg-amber-50 dark:bg-amber-950/15 border border-amber-250 dark:border-amber-900/30 text-amber-800 dark:text-amber-400 p-3.5 rounded-sm space-y-1.5 text-[12px] font-medium shadow-sm">
                      <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                        <i className="ph-bold ph-warning-circle text-base"></i>
                        <span>Shopping Cart Warning</span>
                      </div>
                      <div className="space-y-1">
                        {securityErrors.map((err, i) => (
                          <div key={i} className="flex items-start gap-1.5">
                            <span className="text-[14px] leading-none shrink-0">•</span>
                            <span>{err}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 1: Buyer Info */}
                  <div className="step-container pb-4">
                    <div className="flex items-center space-x-3 mb-5 relative z-10">
                      <div className="w-[30px] h-[30px] rounded-full bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border flex items-center justify-center text-[11px] font-bold text-ink-dark dark:text-gray-200 shadow-sm shrink-0">
                        01
                      </div>
                      <h2 className="text-[15px] font-semibold text-ink-dark dark:text-gray-100">Buyer Information</h2>
                    </div>
                    
                    <div className="pl-[42px] grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="flex flex-col space-y-1.5 relative group">
                        <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Full Name</label>
                        <div className="relative">
                          <i className="ph ph-user absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-550 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                          <input 
                            type="text" 
                            required 
                            placeholder="e.g. John Doe" 
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col space-y-1.5 relative group">
                        <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                          <i className="ph ph-envelope-simple absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-555 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                          <input 
                            type="email" 
                            required 
                            placeholder="name@example.com" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Delivery Address */}
                  <div className="step-container pb-4">
                    <div className="flex items-center space-x-3 mb-5 relative z-10">
                      <div className="w-[30px] h-[30px] rounded-full bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border flex items-center justify-center text-[11px] font-bold text-ink-dark dark:text-gray-200 shadow-sm shrink-0">
                        02
                      </div>
                      <h2 className="text-[15px] font-semibold text-ink-dark dark:text-gray-100">Delivery Address</h2>
                    </div>

                    <div className="pl-[42px] flex flex-col space-y-4">
                      {savedAddresses.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {savedAddresses.map((addr) => {
                            const isChecked = selectedAddressId === addr.id;
                            return (
                              <label key={addr.id} className="relative cursor-pointer group">
                                <input 
                                  type="radio" 
                                  name="address_selection" 
                                  value={addr.id} 
                                  className="sr-only payment-radio" 
                                  checked={isChecked} 
                                  onChange={() => {
                                    setSelectedAddressId(addr.id);
                                    setSelectedCounty(addr.county);
                                    setSelectedTown(addr.town);
                                    setAddress(addr.address);
                                  }}
                                />
                                <div className="flex flex-col p-4 border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-dark-card hover:border-brand-300 dark:hover:border-brand-500/50 transition-all h-full relative shadow-sm">
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center space-x-2 text-ink-dark dark:text-gray-200 font-semibold text-[13px]">
                                      <i className="ph-fill ph-house text-brand-500 text-lg"></i>
                                      <span>
                                        {addr.town} 
                                        {addr.isDefault && (
                                          <span className="text-[10px] text-ink-muted font-mono uppercase tracking-widest ml-1 bg-gray-100 dark:bg-dark-border px-1.5 py-0.5 rounded-xs">
                                            Default
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                    <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 radio-indicator transition-colors relative"></div>
                                  </div>
                                  <div className="flex flex-col space-y-0.5 text-[12px] text-ink-muted dark:text-gray-500">
                                    <span className="text-ink-dark dark:text-gray-300 font-medium">{customerName || 'Recipient'}</span>
                                    <span>{addr.address}</span>
                                    <span>{addr.county}, {addr.town}</span>
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      <label className="relative cursor-pointer group">
                        <input 
                          type="radio" 
                          name="address_selection" 
                          value="new" 
                          className="sr-only payment-radio" 
                          checked={selectedAddressId === 'new'} 
                          onChange={() => {
                            setSelectedAddressId('new');
                            setSelectedCounty('');
                            setSelectedTown('');
                            setAddress('');
                          }}
                        />
                        <div className="flex items-center p-3.5 border border-dashed border-gray-300 dark:border-gray-600 rounded-sm bg-transparent hover:bg-white dark:hover:bg-dark-card hover:border-brand-300 dark:hover:border-brand-500/50 transition-all shadow-sm">
                          <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 radio-indicator transition-colors relative mr-3"></div>
                          <span className="text-[13px] font-medium text-ink-dark dark:text-gray-200 flex items-center group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                            <i className="ph ph-plus mr-1.5 text-lg"></i> Ship to a new address
                          </span>
                        </div>
                      </label>

                      {selectedAddressId === 'new' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                          <div className="flex flex-col space-y-1.5 relative group">
                            <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">County</label>
                            <div className="relative">
                              <i className="ph ph-map-pin absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-550 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                              <select 
                                required
                                value={selectedCounty}
                                onChange={(e) => {
                                  setSelectedCounty(e.target.value);
                                  setSelectedTown('');
                                }}
                                className="w-full pl-10 pr-8 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm appearance-none cursor-pointer"
                              >
                                <option value="" disabled>Select County</option>
                                {countiesData.map(c => (
                                  <option key={c.code} value={c.name}>{c.name}</option>
                                ))}
                              </select>
                              <i className="ph ph-caret-down absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"></i>
                            </div>
                          </div>
                          
                          <div className="flex flex-col space-y-1.5 relative group">
                            <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Town / Area</label>
                            <div className="relative">
                              <i className="ph ph-buildings absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-555 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                              <select 
                                required
                                disabled={!selectedCounty}
                                value={selectedTown}
                                onChange={(e) => setSelectedTown(e.target.value)}
                                className="w-full pl-10 pr-8 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm appearance-none cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
                              >
                                <option value="" disabled>Select Town</option>
                                {townsList.map(t => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                              <i className="ph ph-caret-down absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"></i>
                            </div>
                          </div>

                          <div className="flex flex-col space-y-1.5 relative group md:col-span-2">
                            <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Street Address / Office</label>
                            <div className="relative">
                              <i className="ph ph-signpost absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-555 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                              <input 
                                type="text" 
                                required
                                placeholder="Building name, Floor, Apartment number..." 
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col space-y-1.5 relative group md:col-span-2">
                        <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider flex justify-between">
                          <span>Delivery Instructions</span>
                          <span className="text-ink-muted font-mono normal-case">Optional</span>
                        </label>
                        <textarea 
                          rows={2} 
                          placeholder="Any specific instructions for the courier?" 
                          value={customInstructions}
                          onChange={(e) => setCustomInstructions(e.target.value)}
                          className="w-full p-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm resize-y"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Payment Method */}
                  <div className="step-container pb-2">
                    <div className="flex items-center space-x-3 mb-5 relative z-10">
                      <div className="w-[30px] h-[30px] rounded-full bg-brand-500 border border-brand-600 flex items-center justify-center text-[11px] font-bold text-white shadow-sm shrink-0">
                        03
                      </div>
                      <h2 className="text-[15px] font-semibold text-ink-dark dark:text-gray-100">Payment Method</h2>
                    </div>
                    
                    <div className="pl-[42px] flex flex-col space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="relative cursor-pointer group">
                          <input 
                            type="radio" 
                            name="payment_method" 
                            value="stripe" 
                            className="sr-only payment-radio" 
                            checked={paymentMethod === 'stripe'} 
                            onChange={() => setPaymentMethod('stripe')}
                          />
                          <div className="flex flex-col p-4 border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-dark-card hover:border-brand-300 dark:hover:border-brand-500/50 transition-all h-full relative shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-2 text-ink-dark dark:text-gray-200 font-semibold text-[13px]">
                                <i className="ph-fill ph-credit-card text-brand-500 text-lg"></i>
                                <span>Stripe Credit Card</span>
                              </div>
                              <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 radio-indicator transition-colors relative"></div>
                            </div>
                            <span className="text-[11px] text-ink-muted dark:text-gray-500 leading-relaxed">Pay securely using Visa, Mastercard, or AMEX via Stripe elements.</span>
                          </div>
                        </label>

                        <label className="relative cursor-pointer group">
                          <input 
                            type="radio" 
                            name="payment_method" 
                            value="wallet" 
                            className="sr-only payment-radio" 
                            checked={paymentMethod === 'wallet'} 
                            onChange={() => setPaymentMethod('wallet')}
                          />
                          <div className="flex flex-col p-4 border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-dark-card hover:border-brand-300 dark:hover:border-brand-500/50 transition-all h-full relative shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-2 text-ink-dark dark:text-gray-200 font-semibold text-[13px]">
                                <i className="ph-fill ph-wallet text-brand-500 text-lg"></i>
                                <span>Wallet Balance</span>
                              </div>
                              <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 radio-indicator transition-colors relative"></div>
                            </div>
                            <span className="text-[11px] text-ink-muted dark:text-gray-500 leading-relaxed flex items-center">
                              Balance: <span className="font-mono font-medium text-ink-dark dark:text-gray-300 ml-1">Kes {walletBalance !== null ? walletBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 }) : '0.00'}</span>
                            </span>
                          </div>
                        </label>
                      </div>

                      <div className="h-px bg-gray-100 dark:bg-[#1F2320]"></div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="flex flex-col space-y-1.5 relative group">
                          <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider">Contact Phone</label>
                          <div className="relative">
                            <i className="ph ph-device-mobile absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-550 text-lg group-focus-within:text-brand-500 transition-colors"></i>
                            <input 
                              type="tel" 
                              required 
                              placeholder="+254 700 000 000" 
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] font-mono text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col space-y-1.5 relative group">
                          <label className="text-[11px] font-semibold text-ink-dark dark:text-gray-300 uppercase tracking-wider flex justify-between">
                            <span>M-Pesa Number</span>
                            <span className="text-ink-muted font-mono normal-case">Optional</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold">M</span>
                            <input 
                              type="tel" 
                              placeholder="07XX XXX XXX" 
                              value={mpesaNumber}
                              onChange={(e) => setMpesaNumber(e.target.value)}
                              className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm text-[13px] font-mono text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all shadow-sm"
                            />
                          </div>
                        </div>
                      </div>

                      {(!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) && (
                        <div>
                          <label className="block text-[11px] font-bold text-amber-600 dark:text-amber-400 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                            <i className="ph-bold ph-key font-bold text-amber-500"></i>
                            Stripe Publishable Key (Required for testing)
                          </label>
                          <input 
                            type="text" 
                            required
                            value={stripeKey}
                            onChange={(e) => {
                              setStripeKey(e.target.value);
                              localStorage.setItem('myseller_stripe_pub_key', e.target.value);
                            }}
                            className="w-full bg-amber-50/10 dark:bg-amber-950/10 border border-amber-300 dark:border-amber-500/30 focus:border-amber-500 focus:outline-none p-2.5 rounded-sm transition-colors text-ink-dark dark:text-gray-100 font-mono text-[11px]" 
                            placeholder="pk_test_..."
                          />
                        </div>
                      )}

                      {errorMessage && (
                        <div className="bg-red-50 dark:bg-red-550/10 border border-red-200 dark:border-red-500/30 text-red-650 dark:text-red-400 p-3.5 rounded-sm flex items-center gap-2.5 font-medium shadow-sm animate-fade-in mt-4">
                          <i className="ph ph-warning-circle text-lg shrink-0"></i>
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <div className="pt-4">
                        <button 
                          type="submit" 
                          disabled={isSubmitting}
                          className="w-full bg-brand-500 text-white font-semibold text-[14px] py-3.5 rounded-sm hover:bg-brand-600 shadow-dense dark:shadow-dense-dark transition-all btn-press flex items-center justify-center relative overflow-hidden"
                        >
                          <span className={`flex items-center transition-opacity duration-150 ${isSubmitting ? 'opacity-0' : 'opacity-100'}`}>
                            <i className="ph-fill ph-lock-key mr-2"></i> {paymentMethod === 'stripe' ? 'Proceed to Secure Payment' : 'Pay via Wallet Balance'}
                          </span>
                          {isSubmitting && (
                            <div className="absolute inset-0 bg-brand-600 flex items-center justify-center transition-opacity duration-150">
                              <i className="ph ph-circle-notch animate-spin text-xl text-white"></i>
                            </div>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {checkoutStep === 'sending' && (
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-8 shadow-dense dark:shadow-dense-dark text-center flex flex-col items-center justify-center py-16 space-y-4">
                  <div className="w-12 h-12 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                  <div>
                    <h3 className="font-bold text-[15px] text-ink-dark dark:text-gray-200">Preparing Secure Transaction...</h3>
                    <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs mt-1">
                      Connecting to gateway to authorize your escrow payment safely.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Order Summary Column */}
            <div className="lg:col-span-5 relative">
              <OrderSummary
                cart={cart}
                removeItem={handleRemoveItemAttempt}
                syncItem={handleSyncItemAttempt}
                setTriggerValidationCount={setTriggerValidationCount}
                promoCode={promoCode}
                setPromoCode={setPromoCode}
                isValidatingPromo={isValidatingPromo}
                handleApplyPromo={handleApplyPromo}
                promoMessage={promoMessage}
                discountPercent={discountPercent}
                discountFlat={discountFlat}
                finalSubtotal={finalSubtotal}
                discountAmount={discountAmount}
                paymentMethod={paymentMethod}
                processingFee={processingFee}
                finalTotal={finalTotal}
              />
            </div>
          </div>
        )}
      </main>

      <Footer />

      {/* Support Error Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-dark-card w-full max-w-[480px] rounded-sm shadow-2xl p-6 border border-gray-200 dark:border-dark-border animate-fade-in space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                <i className="ph-bold ph-shield-check text-xl"></i>
              </div>
              <div className="space-y-1 flex-1">
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100 uppercase tracking-wider font-mono">
                  Your Checkout is Protected
                </h3>
                <p className="text-[12px] text-ink-muted dark:text-gray-400 leading-relaxed">
                  Don't worry, your payment card has <strong>not</strong> been charged and your selected items remain safely in your cart. We encountered the following issue while validating your order:
                </p>
              </div>
            </div>

            <div className="bg-red-50/50 dark:bg-red-950/10 border border-red-200/50 dark:border-red-900/20 p-4 rounded-sm space-y-2">
              {supportModalErrors.map((err, i) => (
                <div key={i} className="flex items-start gap-2 text-[12px] text-red-650 dark:text-red-400 font-medium">
                  <i className="ph-bold ph-x-circle text-base shrink-0 mt-0.5"></i>
                  <span>{err}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowSupportModal(false)}
                className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press"
              >
                Go Back & Adjust Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stripe Elements Custom Modal Overlay */}
      <StripePaymentModal
        isOpen={isStripeModalOpen}
        onClose={() => setIsStripeModalOpen(false)}
        clientSecret={stripeClientSecret}
        orderId={stripeOrderId}
        paymentIntentId={stripePaymentIntentId}
        email={email}
        amount={finalTotal}
        stripeKey={stripeKey}
        onSuccess={(confirmedOrder) => {
          setIsStripeModalOpen(false);
          setCheckoutStep('success');
          clearCart();
          router.push(`/checkout/success?order_id=${confirmedOrder.id}`);
        }}
      />

      <QuickAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => setShowAuthModal(false)}
      />

      {/* Remove Item Confirmation Modal */}
      {showRemoveConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1A1D1B] w-full max-w-[380px] rounded-sm shadow-2xl p-6 border border-gray-200 dark:border-dark-border animate-[fadeIn_0.2s_ease-out] space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">
                <i className="ph-bold ph-trash text-lg"></i>
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100 uppercase tracking-wider font-mono">
                  Empty Cart?
                </h3>
                <p className="text-[12px] text-ink-muted dark:text-gray-405 leading-relaxed">
                  This is the last item in your cart. Removing it will clear your checkout. Are you sure you want to proceed?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowRemoveConfirmModal(false);
                  setPendingRemoveProductId(null);
                }}
                className="px-4 py-2 border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 rounded-sm text-[12px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingRemoveProductId) {
                    removeItem(pendingRemoveProductId);
                    setTriggerValidationCount(prev => prev + 1);
                  }
                  setShowRemoveConfirmModal(false);
                  setPendingRemoveProductId(null);
                }}
                className="px-4 py-2 bg-red-500 hover:bg-red-650 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press"
              >
                Yes, Empty Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
