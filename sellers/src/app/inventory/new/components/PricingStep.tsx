'use client';

import React from 'react';

interface PricingStepProps {
  selectedCat: string | null;
  price: string;
  onPriceChange: (val: string) => void;
  comparePrice: string;
  onComparePriceChange: (val: string) => void;
  cost: string;
  onCostChange: (val: string) => void;
  sku: string;
  onSkuChange: (val: string) => void;
  barcode: string;
  onBarcodeChange: (val: string) => void;
  quantity: number;
  onQuantityChange: (val: number) => void;
  alertChecked: boolean;
  onAlertCheckedChange: (val: boolean) => void;
  grossMargin: number;
  netProfit: number;
  direction: 'forward' | 'backward';
  styles: any;
}

export default function PricingStep({
  selectedCat,
  price,
  onPriceChange,
  comparePrice,
  onComparePriceChange,
  cost,
  onCostChange,
  sku,
  onSkuChange,
  barcode,
  onBarcodeChange,
  quantity,
  onQuantityChange,
  alertChecked,
  onAlertCheckedChange,
  grossMargin,
  netProfit,
  direction,
  styles
}: PricingStepProps) {

  const triggerAutoSku = () => {
    const prefix = selectedCat ? selectedCat.substring(0, 3).toUpperCase() : 'PRD';
    const random = Math.floor(1000 + Math.random() * 9000);
    onSkuChange(`${prefix}-ITEM-${random}`);
  };

  return (
    <div className={`animate-${direction === 'forward' ? 'slide-in-right' : 'slide-in-left'} space-y-6`}>
      <div className="mb-2">
        <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Pricing & Inventory</h2>
        <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">Specify listing values, inventory metrics, and stock units.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Pricing Panel */}
        <div className="lg:col-span-6 bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs space-y-5">
          <h3 className="text-[12.5px] font-bold text-ink-dark dark:text-gray-200 border-b border-gray-100 dark:border-dark-border pb-2.5">Sales Valuation</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">Price *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-[11px] font-bold">KSh</span>
                <input 
                  type="number" 
                  value={price}
                  onChange={(e) => onPriceChange(e.target.value)}
                  className="w-full pl-11 pr-3 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[13.5px] text-ink-dark dark:text-gray-100 font-mono font-bold outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">Compare price</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-[11px] font-bold">KSh</span>
                <input 
                  type="number" 
                  value={comparePrice}
                  onChange={(e) => onComparePriceChange(e.target.value)}
                  className="w-full pl-11 pr-3 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[13.5px] text-ink-muted dark:text-gray-500 font-mono line-through decoration-gray-400 outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">Cost per item</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-[11px] font-bold">KSh</span>
                <input 
                  type="number" 
                  value={cost}
                  onChange={(e) => onCostChange(e.target.value)}
                  className="w-full pl-11 pr-3 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[13.5px] text-ink-dark dark:text-gray-100 font-mono font-medium outline-none focus:border-brand-500"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
            <div className="text-[12px] text-ink-muted dark:text-gray-500 font-medium">Estimated Margins</div>
            <div className="flex items-center space-x-5">
              <div className="flex flex-col text-right">
                <span className="text-[9px] font-bold uppercase tracking-wider text-ink-muted dark:text-gray-500 mb-0.5">Gross Margin</span>
                <span className={`font-mono font-semibold ${grossMargin <= 10 ? 'text-red-500' : grossMargin > 45 ? 'text-brand-600 dark:text-brand-400' : 'text-amber-500'}`}>
                  {grossMargin.toFixed(1)}%
                </span>
              </div>
              <div className="w-px h-6 bg-gray-200 dark:bg-dark-border"></div>
              <div className="flex flex-col text-right">
                <span className="text-[9px] font-bold uppercase tracking-wider text-ink-muted dark:text-gray-500 mb-0.5">Net Profit</span>
                <span className={`font-mono font-semibold ${grossMargin <= 10 ? 'text-red-500' : grossMargin > 45 ? 'text-brand-600 dark:text-brand-400' : 'text-amber-500'}`}>
                  KSh {netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Inventory panel */}
        <div className="lg:col-span-6 bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs">
          <h3 className="text-[12.5px] font-bold text-ink-dark dark:text-gray-200 border-b border-gray-100 dark:border-dark-border pb-2.5 mb-4">Stock Ledger</h3>
          
          {selectedCat === 'digital' ? (
            <div className="py-6 text-center text-ink-muted dark:text-gray-500 text-[12px] font-medium">
              Digital Goods are instantly distributed. Unlimited stock is maintained automatically.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">SKU Code</label>
                  <div className="relative flex items-center">
                    <input 
                      type="text" 
                      value={sku}
                      onChange={(e) => onSkuChange(e.target.value)}
                      className="w-full pr-16 pl-3 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[12px] text-ink-dark dark:text-gray-100 font-mono uppercase font-bold outline-none focus:border-brand-500"
                    />
                    <button type="button" onClick={triggerAutoSku} className="absolute right-1.5 text-[9px] bg-white dark:bg-[#121513] border border-gray-250 dark:border-dark-border px-2 py-1 rounded shadow-xs hover:bg-gray-55 dark:hover:bg-dark-hover font-bold text-brand-600 dark:text-brand-400">AUTO</button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">Barcode (GTIN)</label>
                  <input 
                    type="text" 
                    value={barcode}
                    onChange={(e) => onBarcodeChange(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[12px] text-ink-dark dark:text-gray-100 font-mono font-semibold outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted dark:text-gray-400 mb-1.5">Warehouse Quantity</label>
                  <input 
                    type="number" 
                    value={quantity}
                    onChange={(e) => onQuantityChange(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[13px] text-ink-dark dark:text-gray-100 font-mono text-center font-bold outline-none focus:border-brand-500"
                  />
                </div>

                <div className="pt-5">
                  <label className="flex items-center space-x-3 cursor-pointer select-none relative">
                    <input 
                      type="checkbox" 
                      checked={alertChecked} 
                      onChange={(e) => onAlertCheckedChange(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4 bg-gray-200 dark:bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-500"></div>
                    <span className="text-[11.5px] font-bold text-ink-dark dark:text-gray-255">Alert on low stock</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
