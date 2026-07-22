'use client';

import React from 'react';
import { CartItem } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  cartTotal: number;
  updateCartQuantity: (id: string, delta: number) => void;
  onCheckout: () => void;
}

export default function CartDrawer({
  isOpen, onClose, cart, cartTotal, updateCartQuantity, onCheckout
}: CartDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink-dark/40 backdrop-blur-sm transition-opacity animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-[380px] bg-white dark:bg-dark-bg h-full shadow-2xl flex flex-col animate-slide-up sm:animate-none border-l border-gray-200 dark:border-dark-border">
        
        <div className="p-5 border-b border-gray-200 dark:border-dark-border flex items-center justify-between bg-surface-bg dark:bg-dark-bg">
          <div>
            <h2 className="text-[15px] font-bold text-ink-dark dark:text-gray-100 flex items-center gap-2">
              <i className="ph-bold ph-shopping-bag text-brand-500"></i> Your Cart
            </h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-gray-200 dark:hover:bg-dark-hover transition-colors">
            <i className="ph-bold ph-x text-base"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-ink-muted">
              <i className="ph-thin ph-shopping-bag text-5xl mb-3"></i>
              <p className="text-[14px] font-bold text-ink-dark dark:text-gray-200 mb-1">Your cart is empty</p>
              <p className="text-[12px]">Add items to get started.</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product.id} className="flex gap-3 bg-surface-bg dark:bg-dark-hover p-3 rounded-lg border border-gray-200 dark:border-dark-border">
                <div className="w-20 h-20 rounded-md bg-white dark:bg-dark-bg overflow-hidden shrink-0 border border-gray-100 dark:border-dark-border">
                  <img src={item.product.image || item.product.media?.[0]} alt={item.product.name || item.product.title} className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" />
                </div>
                <div className="flex-1 flex flex-col py-0.5">
                  <h4 className="font-semibold text-[13px] leading-snug mb-1 text-ink-dark dark:text-gray-100 line-clamp-2">{item.product.name}</h4>
                  <div className="text-[13px] font-bold font-mono text-ink-dark dark:text-gray-200 mb-auto">KSh {item.product.price.toLocaleString()}</div>
                  
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center bg-white dark:bg-dark-bg border border-gray-200 dark:border-dark-border rounded h-7">
                      <button onClick={() => updateCartQuantity(item.product.id, -1)} className="w-7 h-full flex items-center justify-center hover:text-brand-500 transition-colors"><i className="ph-bold ph-minus text-[10px]"></i></button>
                      <span className="w-6 text-center text-[12px] font-bold font-mono">{item.quantity}</span>
                      <button onClick={() => updateCartQuantity(item.product.id, 1)} className="w-7 h-full flex items-center justify-center hover:text-brand-500 transition-colors"><i className="ph-bold ph-plus text-[10px]"></i></button>
                    </div>
                    <button onClick={() => updateCartQuantity(item.product.id, -item.quantity)} className="text-[11px] font-semibold text-ink-muted hover:text-red-500 transition-colors flex items-center gap-1">
                      <i className="ph ph-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 bg-surface-bg dark:bg-dark-bg border-t border-gray-200 dark:border-dark-border">
            <div className="flex justify-between text-[13px] font-medium text-ink-muted mb-2">
              <span>Subtotal</span>
              <span className="font-mono">KSh {cartTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[13px] font-medium text-ink-muted mb-3">
              <span>Delivery</span>
              <span className="text-brand-600 dark:text-brand-400 font-bold text-[11px] uppercase tracking-wider">Free</span>
            </div>
            <div className="flex justify-between text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-5 border-t border-gray-200 dark:border-dark-border pt-3">
              <span>Total</span>
              <span className="font-mono text-brand-600 dark:text-brand-400">KSh {cartTotal.toLocaleString()}</span>
            </div>
            <button 
              onClick={onCheckout}
              className="w-full h-11 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[13px] flex items-center justify-center gap-2 transition-all shadow-sm btn-press"
            >
              <i className="ph-fill ph-device-mobile"></i> Checkout with M-Pesa
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
