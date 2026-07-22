'use client';

import React from 'react';

interface OrderItem {
  product: {
    id: string;
    title?: string;
    name?: string;
    price: number;
    image?: string;
    media?: string[];
    organization?: {
      name: string;
    };
    sellerName?: string;
  };
  quantity: number;
}

interface OrderSummaryProps {
  cart: OrderItem[];
  removeItem: (productId: string) => void;
  syncItem: (productId: string, quantity: number, product: any) => void;
  setTriggerValidationCount: React.Dispatch<React.SetStateAction<number>>;
  promoCode: string;
  setPromoCode: (code: string) => void;
  isValidatingPromo: boolean;
  handleApplyPromo: () => void;
  promoMessage: string;
  discountPercent: number;
  discountFlat: number;
  finalSubtotal: number;
  discountAmount: number;
  paymentMethod: string;
  processingFee: number;
  finalTotal: number;
}

export default function OrderSummary({
  cart,
  removeItem,
  syncItem,
  setTriggerValidationCount,
  promoCode,
  setPromoCode,
  isValidatingPromo,
  handleApplyPromo,
  promoMessage,
  discountPercent,
  discountFlat,
  finalSubtotal,
  discountAmount,
  paymentMethod,
  processingFee,
  finalTotal,
}: OrderSummaryProps) {
  return (
    <div className="sticky top-24 bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark overflow-hidden flex flex-col">
      
      <div className="p-5 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B]">
        <h2 className="text-[13px] font-semibold text-ink-dark dark:text-gray-100 uppercase tracking-wider flex items-center">
          <i className="ph ph-receipt mr-2 text-ink-muted"></i> Order Manifest
        </h2>
      </div>

      {/* Items List */}
      <div className="p-5 flex flex-col space-y-4">
        {cart.map((item) => {
          const imgUrl = item.product.image || item.product.media?.[0];
          return (
            <div key={item.product.id} className="flex items-start space-x-4">
              <div className="w-16 h-16 rounded-xs bg-[#F3F2EE] dark:bg-[#121413] border border-gray-200 dark:border-dark-border overflow-hidden shrink-0 relative flex items-center justify-center">
                {imgUrl ? (
                  <img 
                    src={imgUrl} 
                    alt={item.product.title || item.product.name} 
                    className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" 
                  />
                ) : (
                  <i className="ph ph-image text-2xl text-ink-muted"></i>
                )}
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-ink-dark dark:bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-dark-card">
                  {item.quantity}
                </span>
              </div>
              <div className="flex-1 min-w-0 flex flex-col pt-1">
                <div className="flex justify-between items-start gap-1">
                  <h3 className="font-semibold text-[13px] text-ink-dark dark:text-gray-100 truncate mb-1">
                    {item.product.title || item.product.name || 'Central Listing'}
                  </h3>
                  <button 
                    type="button" 
                    onClick={() => {
                      removeItem(item.product.id);
                      setTriggerValidationCount(prev => prev + 1);
                    }}
                    className="text-red-400 hover:text-red-650 dark:hover:text-red-400 transition-colors shrink-0 btn-press"
                  >
                    <i className="ph ph-trash text-sm"></i>
                  </button>
                </div>
                <span className="text-[11px] text-ink-muted dark:text-gray-550 mb-1 font-mono">
                  Seller: {item.product.organization?.name || item.product.sellerName || 'Central Merchant'}
                </span>
                <div className="flex items-center justify-between mt-2">
                  {/* Quantity Modifier Buttons */}
                  <div className="flex items-center space-x-1.5 border border-gray-200 dark:border-dark-border rounded-sm bg-surface-bg dark:bg-[#121413] p-0.5">
                    <button 
                      type="button" 
                      onClick={() => {
                        if (item.quantity > 1) {
                          syncItem(item.product.id, item.quantity - 1, item.product);
                          setTriggerValidationCount(prev => prev + 1);
                        }
                      }}
                      disabled={item.quantity <= 1}
                      className="w-5 h-5 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-dark-hover rounded-xs transition-colors text-ink-muted hover:text-ink-dark disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <i className="ph ph-minus text-[9px]"></i>
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1) {
                          syncItem(item.product.id, val, item.product);
                          setTriggerValidationCount(prev => prev + 1);
                        }
                      }}
                      onBlur={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (isNaN(val) || val < 1) {
                          syncItem(item.product.id, 1, item.product);
                          setTriggerValidationCount(prev => prev + 1);
                        }
                      }}
                      className="w-10 text-[11px] font-mono font-bold text-center text-ink-dark dark:text-gray-200 bg-transparent border-none outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                    />
                    <button 
                      type="button" 
                      onClick={() => {
                        syncItem(item.product.id, item.quantity + 1, item.product);
                        setTriggerValidationCount(prev => prev + 1);
                      }}
                      className="w-5 h-5 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-dark-hover rounded-xs transition-colors text-ink-muted hover:text-ink-dark"
                    >
                      <i className="ph ph-plus text-[9px]"></i>
                    </button>
                  </div>
                  <span className="font-mono font-medium text-[13px] text-ink-dark dark:text-gray-200">
                    Kes {(item.product.price * item.quantity).toLocaleString('en-KE')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-px bg-gray-100 dark:bg-[#1F2320] mx-5"></div>

      {/* Promo Code */}
      <div className="p-5">
        <div className="flex space-x-2">
          <input 
            type="text" 
            placeholder="Promo code" 
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value)}
            className="flex-1 px-3 py-2 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none focus:border-brand-500 transition-colors uppercase font-mono"
          />
          <button 
            type="button"
            disabled={isValidatingPromo}
            onClick={handleApplyPromo}
            className="px-4 py-2 bg-gray-100 dark:bg-[#282D29] text-ink-dark dark:text-gray-200 text-[12px] font-medium rounded-sm border border-gray-200 dark:border-dark-border hover:bg-gray-200 dark:hover:bg-dark-hover transition-colors btn-press flex items-center gap-1.5"
          >
            {isValidatingPromo ? (
              <div className="w-3.5 h-3.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            ) : 'Apply'}
          </button>
        </div>
        {promoMessage && (
          <p className={`text-[11px] font-medium mt-2 font-mono ${discountPercent > 0 || discountFlat > 0 ? 'text-brand-600 dark:text-brand-400' : 'text-red-500'}`}>{promoMessage}</p>
        )}
      </div>

      {/* Calculations (Ledger style) */}
      <div className="px-5 py-4 bg-[#FAFAFA] dark:bg-[#1A1D1B] receipt-dash">
        <div className="space-y-2.5 mb-4 text-[12px]">
          <div className="flex justify-between items-center">
            <span className="text-ink-muted dark:text-gray-550">Items Subtotal</span>
            <span className="font-mono text-ink-dark dark:text-gray-300 font-medium">Kes {finalSubtotal.toLocaleString('en-KE')}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between items-center text-brand-600 dark:text-brand-400 font-medium">
              <span>Promo Discount {discountPercent > 0 ? `(${discountPercent}%)` : ''}</span>
              <span className="font-mono">-Kes {discountAmount.toLocaleString('en-KE')}</span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-ink-muted dark:text-gray-550">Platform Fee</span>
            <span className="font-mono text-brand-600 dark:text-brand-400 font-medium bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded-xs">Free (Kes 0)</span>
          </div>
          {paymentMethod === 'stripe' && (
            <div className="flex justify-between items-center" id="row-card-fee">
              <span className="text-ink-muted dark:text-gray-550">Card Processing (2.9% + 30)</span>
              <span className="font-mono text-ink-dark dark:text-gray-300 font-medium">Kes {processingFee.toLocaleString('en-KE')}</span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-ink-muted dark:text-gray-550">Escrow Delivery Fee</span>
            <span className="font-mono text-brand-600 dark:text-brand-400 font-medium bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded-xs">Free</span>
          </div>
        </div>
        
        <div className="flex justify-between items-end pt-3 border-t border-gray-200 dark:border-dark-border">
          <span className="text-[14px] font-bold text-ink-dark dark:text-gray-100">Total Bill</span>
          <span className="font-mono text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Kes {finalTotal.toLocaleString('en-KE')}</span>
        </div>
      </div>

      {/* Trust Footer */}
      <div className="p-4 bg-surface-bg dark:bg-[#121413] flex items-center justify-center space-x-2 border-t border-gray-200 dark:border-dark-border">
        <i className="ph-fill ph-lock-key text-brand-500 text-lg"></i>
        <span className="text-[10px] text-ink-muted dark:text-gray-550 font-mono tracking-wide">Industry Standard Security. TLS Encrypted.</span>
      </div>

    </div>
  );
}
