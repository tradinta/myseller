'use client';

import React from 'react';

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  orderNumber: string;
  orderDetails: any;
  isLoading: boolean;
}

export function OrderDrawer({ isOpen, onClose, orderNumber, orderDetails, isLoading }: OrderDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#151716] border-l border-gray-200 dark:border-dark-border h-full flex flex-col shadow-2xl p-6 text-left animate-in slide-in-from-right duration-350">
        <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-dark-border">
          <div>
            <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100 flex items-center">
              <i className="ph ph-shopping-bag mr-2 text-[#7A8C74]"></i> Order Inspection
            </h3>
            <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">ID: {orderNumber || 'Unknown'}</span>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 transition-colors"
          >
            <i className="ph ph-x text-lg"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {isLoading ? (
            <div className="h-40 flex flex-col items-center justify-center text-ink-muted">
              <div className="w-6 h-6 border-2 border-[#7A8C74] border-t-transparent rounded-full animate-spin mb-2"></div>
              <span className="text-[11px]">Loading order details...</span>
            </div>
          ) : orderDetails ? (
            <div className="space-y-4">
              {/* Summary */}
              <div className="bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border/40 p-4 rounded-sm space-y-2">
                <div className="flex justify-between text-[12px]">
                  <span className="text-ink-muted dark:text-gray-400">Customer:</span>
                  <span className="font-semibold text-ink-dark dark:text-gray-200">{orderDetails.customerName}</span>
                </div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-ink-muted dark:text-gray-400">Email:</span>
                  <span className="font-mono text-ink-dark dark:text-gray-200">{orderDetails.guestEmail || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-ink-muted dark:text-gray-400">Created:</span>
                  <span className="text-ink-dark dark:text-gray-200">{new Date(orderDetails.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-ink-muted dark:text-gray-400">Status:</span>
                  <span className="font-bold text-emerald-500 uppercase text-[10px] tracking-wide">{orderDetails.orderStatus}</span>
                </div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-ink-muted dark:text-gray-400">Payment:</span>
                  <span className="font-bold text-brand-500 uppercase text-[10px] tracking-wide">{orderDetails.paymentStatus}</span>
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Delivery Address</span>
                <p className="text-[12px] bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border/40 p-3 rounded-sm leading-relaxed text-ink-base dark:text-gray-300">
                  {orderDetails.deliveryAddress}
                </p>
              </div>

              {/* Items */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Ordered Items</span>
                <div className="space-y-2">
                  {orderDetails.items?.map((item: any) => (
                    <div key={item.id} className="flex items-center space-x-3 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border/40 p-3 rounded-sm">
                      <div className="w-10 h-10 bg-gray-100 dark:bg-gray-800 rounded-xs overflow-hidden shrink-0 flex items-center justify-center">
                        {item.product?.media?.[0] ? (
                          <img src={item.product.media[0]} alt="Product" className="w-full h-full object-cover" />
                        ) : (
                          <i className="ph ph-tag text-gray-500 text-lg"></i>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[12px] font-bold text-ink-dark dark:text-gray-200 truncate">{item.product?.title || 'Product'}</h4>
                        <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">SKU: {item.product?.sku}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 block">${Number(item.price).toFixed(2)}</span>
                        <span className="text-[10px] text-ink-muted dark:text-gray-500 block">Qty: {item.quantity}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-dark-border">
                <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100">Total Charged:</span>
                <span className="text-lg font-mono font-bold text-brand-500">${Number(orderDetails.totalAmount).toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="text-center text-ink-muted text-[12px] py-8">
              Order details not found or unavailable.
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-dark-border mt-auto">
          <button 
            onClick={onClose}
            className="w-full bg-[#7A8C74] hover:bg-[#62735C] text-white py-2 rounded-sm text-[12px] font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
