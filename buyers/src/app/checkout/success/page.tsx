'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

function SuccessPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('order_id');

  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const { clearCart } = useCart(userId);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const verifiedRef = React.useRef(false);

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

  useEffect(() => {
    if (!sessionId && !orderId) {
      setStatus('error');
      setErrorMessage('No Stripe session ID or order ID detected. Please try checking out again.');
      return;
    }

    if (verifiedRef.current) return;
    verifiedRef.current = true;

    const confirmPayment = async () => {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        if (sessionId) {
          // Confirm via Stripe Session
          const response = await fetch(`${API_URL}/products/checkout/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
          });

          if (!response.ok) {
            throw new Error('Failed to verify transaction status');
          }

          const data = await response.json();
          if (data.success) {
            setStatus('success');
            setOrder(data.order);
            // Clear cart on success
            await clearCart();
          } else {
            setStatus('error');
            setErrorMessage('Payment verification pending. If this is unexpected, please contact support.');
          }
        } else if (orderId) {
          // Direct fetch for completed wallet payments
          const response = await fetch(`${API_URL}/orders/${orderId}`);
          if (!response.ok) {
            throw new Error('Failed to retrieve order details.');
          }
          const data = await response.json();
          setStatus('success');
          setOrder(data);
          // Clear cart on success
          await clearCart();
        }
      } catch (err: any) {
        console.error('Payment confirmation error:', err.message);
        setStatus('error');
        setErrorMessage(err.message || 'Error occurred while verifying payment.');
      }
    };

    confirmPayment();
  }, [sessionId, orderId, clearCart]);

  // Formatted Dates for Timeline
  const formattedDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const originalSubtotal = order?.items?.reduce((acc: number, item: any) => {
    const originalPrice = Number(item.product?.price || item.price);
    return acc + (originalPrice * item.quantity);
  }, 0) || Number(order?.totalAmount) || 0;

  const totalPaid = Number(order?.totalAmount) || originalSubtotal;
  const discountAmount = originalSubtotal - totalPaid;

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300 relative overflow-x-hidden">
      
      {/* Dynamic Embedded Styles for Animations & Layout */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scaleIn {
            0% { transform: scale(0.5); opacity: 0; }
            100% { transform: scale(1); opacity: 1; }
        }
        @keyframes slideUpFade {
            0% { transform: translateY(20px); opacity: 0; }
            100% { transform: translateY(0); opacity: 1; }
        }
        .animate-scale-in { animation: scaleIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up-1 { animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .animate-slide-up-2 { animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; }
        .animate-slide-up-3 { animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards; }
        
        .btn-press { transition: transform 0.05s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
        .btn-press:active { transform: scale(0.97); }

        .receipt-dash {
            background-image: linear-gradient(to right, #E1E5DF 50%, transparent 50%);
            background-position: bottom;
            background-size: 8px 1px;
            background-repeat: repeat-x;
        }
        .dark .receipt-dash {
            background-image: linear-gradient(to right, #282D29 50%, transparent 50%);
        }
        .opacity-0-init { opacity: 0; }
      `}} />

      {/* Background Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-start justify-center overflow-hidden">
        <div className="w-[800px] h-[600px] bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl -translate-y-1/2"></div>
      </div>

      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme} 
        cartItemCount={0} 
        setIsCartOpen={() => {}} 
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 relative z-10 flex flex-col items-center justify-center">
        
        {status === 'loading' && (
          <div className="w-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-16 shadow-sm text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-200">Verifying Your Payment...</h2>
            <p className="text-ink-muted dark:text-gray-500 max-w-xs leading-relaxed text-[12px]">
              Please hold on while we securely verify your card authorization details with Stripe.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="w-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-16 shadow-sm text-center flex flex-col items-center justify-center space-y-6">
            <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex items-center justify-center text-red-500">
              <i className="ph-bold ph-x-circle text-3xl"></i>
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-ink-dark dark:text-gray-200 mb-2">Verification Failed</h2>
              <p className="text-[12px] text-red-600 dark:text-red-400 max-w-xs mx-auto leading-relaxed">
                {errorMessage}
              </p>
            </div>
            <button 
              onClick={() => router.push('/checkout')}
              className="px-6 py-2.5 bg-brand-500 text-white hover:bg-brand-600 rounded-sm text-[12px] font-medium transition-colors shadow-dense btn-press"
            >
              Return to Checkout
            </button>
          </div>
        )}

        {status === 'success' && (
          <div className="w-full flex flex-col items-center">
            
            {/* Hero: Success Badge & Headline */}
            <div className="flex flex-col items-center text-center mb-12 animate-scale-in">
              <div className="relative w-20 h-20 mb-6 flex items-center justify-center">
                {/* Glowing backdrop */}
                <div className="absolute inset-0 bg-brand-500/20 dark:bg-brand-500/10 rounded-full blur-xl animate-pulse"></div>
                {/* Crisp Badge */}
                <div className="relative w-16 h-16 bg-white dark:bg-dark-card border-2 border-brand-500 dark:border-brand-400 rounded-full flex items-center justify-center shadow-glow dark:shadow-glow-dark">
                  <i className="ph-bold ph-check text-3xl text-brand-500 dark:text-brand-400"></i>
                </div>
              </div>
              
              <h1 className="text-3xl sm:text-4xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-3">Order Confirmed!</h1>
              <p className="text-[14px] text-ink-base dark:text-gray-400 leading-relaxed max-w-md">
                We have received your order and are preparing it for delivery. A detailed receipt has been dispatched to your email address.
              </p>
              
              <div className="mt-6 inline-flex items-center bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm rounded-sm px-4 py-2">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mr-3">Order ID</span>
                <span className="font-mono text-[14px] font-bold text-brand-600 dark:text-brand-400 tracking-wider">
                  #{orderId || order?.id || 'N/A'}
                </span>
              </div>
            </div>

            {/* Fulfillment Timeline */}
            <div className="w-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-6 shadow-sm mb-6 opacity-0-init animate-slide-up-1">
              <h2 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-6 flex items-center">
                <i className="ph ph-git-commit mr-2 text-ink-muted"></i> Delivery Progress Timeline
              </h2>
              
              <div className="relative flex flex-col md:flex-row justify-between w-full">
                {/* Background Line (Desktop) */}
                <div className="hidden md:block absolute top-[11px] left-8 right-8 h-px bg-gray-200 dark:bg-dark-border z-0"></div>
                {/* Background Line (Mobile) */}
                <div className="md:hidden absolute top-4 bottom-4 left-[11px] w-px bg-gray-200 dark:bg-dark-border z-0"></div>

                {/* Step 1: Placed */}
                <div className="relative z-10 flex md:flex-col items-center md:items-center text-left md:text-center group mb-6 md:mb-0">
                  <div className="w-6 h-6 rounded-full bg-brand-500 border-4 border-white dark:border-dark-card flex items-center justify-center shrink-0 shadow-sm mr-4 md:mr-0 md:mb-3">
                    <i className="ph-bold ph-check text-white text-[10px]"></i>
                  </div>
                  <div>
                    <span className="block text-[12px] font-bold text-ink-dark dark:text-gray-200 leading-tight">Order Placed</span>
                    <span className="block text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">{formattedDate}</span>
                  </div>
                </div>

                {/* Step 2: Processing (Active) */}
                <div className="relative z-10 flex md:flex-col items-center md:items-center text-left md:text-center group mb-6 md:mb-0">
                  <div className="w-6 h-6 rounded-full bg-white dark:bg-dark-card border-2 border-brand-500 flex items-center justify-center shrink-0 shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(22,25,23,1)] mr-4 md:mr-0 md:mb-3 relative">
                    <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></div>
                  </div>
                  <div>
                    <span className="block text-[12px] font-bold text-ink-dark dark:text-gray-200 leading-tight">Processing</span>
                    <span className="block text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">Preparing items</span>
                  </div>
                </div>

                {/* Step 3: Dispatched */}
                <div className="relative z-10 flex md:flex-col items-center md:items-center text-left md:text-center group mb-6 md:mb-0 opacity-50">
                  <div className="w-6 h-6 rounded-full bg-surface-bg dark:bg-[#1A1D1B] border-2 border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0 shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(22,25,23,1)] mr-4 md:mr-0 md:mb-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                  </div>
                  <div>
                    <span className="block text-[12px] font-medium text-ink-dark dark:text-gray-200 leading-tight">On the Way</span>
                    <span className="block text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">Estimated arrival: 1-2 days</span>
                  </div>
                </div>

                {/* Step 4: Delivered */}
                <div className="relative z-10 flex md:flex-col items-center md:items-center text-left md:text-center group opacity-50">
                  <div className="w-6 h-6 rounded-full bg-surface-bg dark:bg-[#1A1D1B] border-2 border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0 shadow-[0_0_0_4px_rgba(255,255,255,1)] dark:shadow-[0_0_0_4px_rgba(22,25,23,1)] mr-4 md:mr-0 md:mb-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                  </div>
                  <div>
                    <span className="block text-[12px] font-medium text-ink-dark dark:text-gray-200 leading-tight">Delivered</span>
                    <span className="block text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">Estimated arrival: 3-4 days</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Details (Receipt Style) */}
            <div className="w-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm overflow-hidden mb-6 opacity-0-init animate-slide-up-2">
              
              <div className="p-6 pb-4 border-b border-gray-100 dark:border-[#1F2320]">
                <h2 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                  <i className="ph ph-receipt mr-2 text-ink-muted"></i> Items in Your Order
                </h2>
              </div>

              {/* Items List */}
              <div className="p-6 space-y-4">
                {order?.items?.map((item: any) => {
                  const product = item.product;
                  const productImage = product?.media?.[0] || product?.image || 'https://placehold.co/200x200/E8E6E1/8A9A86?text=Product';
                  return (
                    <div key={item.id} className="flex items-start space-x-4">
                      <div className="w-16 h-16 rounded-xs bg-[#F3F2EE] dark:bg-[#121413] border border-gray-200 dark:border-dark-border overflow-hidden shrink-0">
                        <img 
                          src={productImage} 
                          alt={product?.title || 'Product'} 
                          className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" 
                        />
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="font-semibold text-[13px] text-ink-dark dark:text-gray-100 truncate">
                            {product?.title || 'Product Item'}
                          </h3>
                          <div className="flex items-center space-x-2 ml-4">
                            {Number(item.price) < Number(product?.price || item.price) && (
                              <span className="font-mono text-[11px] text-ink-muted dark:text-gray-500 line-through">
                                Kes {(Number(product?.price) * item.quantity).toLocaleString('en-KE')}
                              </span>
                            )}
                            <span className="font-mono font-medium text-[13px] text-ink-dark dark:text-gray-100">
                              Kes {(Number(item.price) * item.quantity).toLocaleString('en-KE')}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col text-[11px] text-ink-muted dark:text-gray-500 font-mono">
                          <span>Category: {product?.category || 'Standard'}</span>
                          <span>Qty: {String(item.quantity).padStart(2, '0')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Receipt Calculations */}
              <div className="px-6 py-4 bg-[#FAFAFA] dark:bg-[#1A1D1B] receipt-dash">
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-ink-muted dark:text-gray-500">Subtotal</span>
                    <span className="font-mono text-ink-dark dark:text-gray-300">
                      Kes {originalSubtotal.toLocaleString('en-KE')}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[12px]">
                      <span className="text-brand-600 dark:text-brand-400 font-medium">Discount Applied</span>
                      <span className="font-mono text-brand-600 dark:text-brand-400">
                        -Kes {discountAmount.toLocaleString('en-KE')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[12px]">
                    <span className="text-ink-muted dark:text-gray-500">Delivery Fee</span>
                    <span className="font-mono text-brand-600 dark:text-brand-400 font-bold uppercase text-[10px]">Free</span>
                  </div>
                </div>
                
                <div className="flex justify-between items-end pt-3 border-t border-gray-200 dark:border-dark-border">
                  <span className="text-[13px] font-bold text-ink-dark dark:text-gray-100">Total Paid</span>
                  <span className="font-mono text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight">
                    Kes {totalPaid.toLocaleString('en-KE')}
                  </span>
                </div>
              </div>
            </div>

            {/* Logistics & Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full opacity-0-init animate-slide-up-3 mb-10">
              
              {/* Destination */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm p-6">
                <h2 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-4 flex items-center">
                  <i className="ph ph-map-pin mr-2 text-ink-muted"></i> Delivery Details
                </h2>
                <div className="flex flex-col space-y-1 text-[13px] text-ink-base dark:text-gray-300 leading-relaxed font-medium">
                  <span className="font-semibold text-ink-dark dark:text-gray-200">
                    {order?.customerName || 'Customer'}
                  </span>
                  <span>{order?.deliveryAddress || 'N/A'}</span>
                  <span className="text-[11px] text-ink-muted dark:text-gray-500 font-mono mt-2 pt-2 border-t border-gray-100 dark:border-[#1F2320]">
                    {order?.guestPhone || 'No contact phone'}
                  </span>
                </div>
              </div>

              {/* Billing */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm p-6">
                <h2 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-4 flex items-center">
                  <i className="ph ph-credit-card mr-2 text-ink-muted"></i> Payment Details
                </h2>
                {order?.paymentMethod === 'wallet' ? (
                  <>
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-6 bg-brand-50 dark:bg-brand-900/10 border border-brand-200 dark:border-brand-900/30 rounded-xs flex items-center justify-center shrink-0">
                        <i className="ph-bold ph-wallet text-brand-600 dark:text-brand-400 text-xs"></i>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-semibold text-ink-dark dark:text-gray-200">MySeller Wallet</span>
                        <span className="text-[10px] text-ink-muted dark:text-gray-500">Deducted from Account Balance</span>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-1 text-[12px] text-ink-base dark:text-gray-400 pt-3 border-t border-gray-100 dark:border-[#1F2320]">
                      <span className="text-[10px] uppercase tracking-widest text-ink-muted mb-1 font-semibold">Payment Method</span>
                      <span className="font-mono text-[10px]">Centralized Wallet Purchase</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-6 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-xs flex items-center justify-center shrink-0">
                        <span className="font-bold italic text-blue-800 dark:text-blue-400 text-[10px] uppercase">{order?.cardBrand || 'Card'}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-mono font-medium text-ink-dark dark:text-gray-200">•••• •••• •••• {order?.cardLast4 || '••••'}</span>
                        <span className="text-[10px] text-ink-muted dark:text-gray-500">Secure Card Authorization</span>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-1 text-[12px] text-ink-base dark:text-gray-400 pt-3 border-t border-gray-100 dark:border-[#1F2320]">
                      <span className="text-[10px] uppercase tracking-widest text-ink-muted mb-1 font-semibold">Reference ID</span>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-ink-muted dark:text-gray-450">
                          {order?.stripeAuthCode 
                            ? `${order.stripeAuthCode.slice(0, 8)}•••${order.stripeAuthCode.slice(-4)}` 
                            : (sessionId 
                                ? `${sessionId.slice(0, 8)}•••${sessionId.slice(-4)}` 
                                : 'N/A')}
                        </span>
                        {(order?.stripeAuthCode || sessionId) && (
                          <button
                            type="button"
                            onClick={() => {
                              const val = order?.stripeAuthCode || sessionId;
                              if (val) {
                                navigator.clipboard.writeText(val);
                              }
                            }}
                            className="text-brand-500 hover:text-brand-600 text-[10px] font-bold transition-colors flex items-center gap-1 hover:underline"
                          >
                            <i className="ph ph-copy text-xs"></i> Copy
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

            </div>

            {/* Global Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4 w-full opacity-0-init animate-slide-up-3" style={{ animationDelay: '0.4s' }}>
              <button 
                onClick={() => router.push('/profile/orders')} 
                className="w-full sm:w-auto bg-brand-500 text-white px-8 py-3 rounded-sm text-[13px] font-medium hover:bg-brand-600 transition-colors btn-press shadow-dense dark:shadow-dense-dark text-center flex items-center justify-center gap-2"
              >
                <i className="ph ph-trend-up text-base"></i>
                <span>Track in Your Profile</span>
              </button>
              <button 
                onClick={() => router.push('/')} 
                className="w-full sm:w-auto bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-100 px-6 py-3 rounded-sm text-[13px] font-medium hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors btn-press shadow-sm text-center flex items-center justify-center"
              >
                <span>Return to Store</span>
              </button>
            </div>

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <SuccessPageContent />
    </Suspense>
  );
}
