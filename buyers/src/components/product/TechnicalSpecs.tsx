'use client';

import React, { useState } from 'react';

interface TechnicalSpecsProps {
  product: any;
}

export default function TechnicalSpecs({ product }: TechnicalSpecsProps) {
  const [specsOpen, setSpecsOpen] = useState(true);
  const [careOpen, setCareOpen] = useState(false);

  if (!product) return null;

  return (
    <div className="w-full">
      {/* Technical Specifications (Dense Data) */}
      <div className="border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-[#161917] shadow-sm overflow-hidden mt-4">
        {/* Accordion Header 1 */}
        <button 
          className="w-full flex items-center justify-between p-4 bg-[#FAFAFA] dark:bg-[#1A1D1B] border-b border-gray-200 dark:border-dark-border hover:bg-gray-100 dark:hover:bg-[#202422] transition-colors text-left" 
          onClick={() => setSpecsOpen(!specsOpen)}
        >
          <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Technical Specifications</span>
          <i className={`ph ${specsOpen ? 'ph-minus' : 'ph-plus'} text-ink-muted dark:text-gray-400`}></i>
        </button>
        
        {/* Accordion Content 1 */}
        <div className={specsOpen ? 'block' : 'hidden'}>
          <div className="grid grid-cols-2 text-[12px]">
            <div className="border-b border-r border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Material</span>
              <span className="font-medium text-ink-dark dark:text-gray-300">Stoneware (85% Clay)</span>
            </div>
            <div className="border-b border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Glaze</span>
              <span className="font-medium text-ink-dark dark:text-gray-300">Proprietary Matte</span>
            </div>
            <div className="border-b border-r border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Volume</span>
              <span className="font-mono text-ink-dark dark:text-gray-300">300ml / 10oz</span>
            </div>
            <div className="border-b border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Weight (Dry)</span>
              <span className="font-mono text-ink-dark dark:text-gray-300">340g</span>
            </div>
            <div className="border-b border-r border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Dimensions (mm)</span>
              <span className="font-mono text-[11px] text-ink-dark dark:text-gray-300">H: 85 // W: 120 // Ø: 80</span>
            </div>
            <div className="border-b border-gray-100 dark:border-[#1F2320] p-3 flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase mb-0.5">Origin</span>
              <span className="font-medium text-ink-dark dark:text-gray-300 text-xs">Lab 04, Kyoto JP</span>
            </div>
            <div className="border-r border-gray-100 dark:border-[#1F2320] p-3 col-span-2 flex justify-between items-center bg-gray-50/50 dark:bg-transparent">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase">System ID / SKU</span>
              <span className="font-mono text-[11px] font-medium text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded-xs border border-transparent dark:border-brand-500/20">{product.sku || '...'}</span>
            </div>
          </div>
        </div>

        {/* Accordion Header 2 */}
        <button 
          className="w-full flex items-center justify-between p-4 bg-[#FAFAFA] dark:bg-[#1A1D1B] border-t border-gray-200 dark:border-dark-border hover:bg-gray-100 dark:hover:bg-[#202422] transition-colors text-left" 
          onClick={() => setCareOpen(!careOpen)}
        >
          <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Care Instructions</span>
          <i className={`ph ${careOpen ? 'ph-minus' : 'ph-plus'} text-ink-muted dark:text-gray-400`}></i>
        </button>
        {/* Accordion Content 2 */}
        <div className={`${careOpen ? 'block' : 'hidden'} p-4 text-[12px] text-ink-base dark:text-gray-400 leading-relaxed border-t border-gray-100 dark:border-[#1F2320]`}>
          <ul className="space-y-2 list-none p-0 m-0">
            <li className="flex items-start"><i className="ph-fill ph-check-circle text-brand-500 mr-2 mt-0.5 text-sm"></i> Dishwasher safe (top rack recommended).</li>
            <li className="flex items-start"><i className="ph-fill ph-check-circle text-brand-500 mr-2 mt-0.5 text-sm"></i> Microwave safe for everyday use.</li>
            <li className="flex items-start"><i className="ph-fill ph-warning-circle text-amber-500 mr-2 mt-0.5 text-sm"></i> Avoid sudden, extreme temperature changes to prevent thermal shock.</li>
          </ul>
        </div>
      </div>

      {/* Shipping Hint */}
      <div className="mt-6 flex items-start space-x-3 p-3 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm">
        <i className="ph ph-truck text-lg text-ink-muted dark:text-gray-500 mt-0.5"></i>
        <div>
          <p className="text-[12px] font-medium text-ink-dark dark:text-gray-200 mb-0.5">Express Shipping Available</p>
          <p className="text-[11px] text-ink-muted dark:text-gray-500">Order within <span className="font-mono font-medium text-brand-600 dark:text-brand-400">04:21:00</span> for dispatch today.</p>
        </div>
      </div>

      {/* Traceability & Certifications */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="border border-gray-200 dark:border-dark-border rounded-sm p-2 flex items-center space-x-2 bg-white dark:bg-dark-card">
          <i className="ph ph-leaf text-brand-500 text-lg"></i>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-ink-muted dark:text-gray-500 font-semibold">Footprint</span>
            <span className="text-[11px] font-mono text-ink-dark dark:text-gray-200">2.4kg CO2e</span>
          </div>
        </div>
        <div className="border border-gray-200 dark:border-dark-border rounded-sm p-2 flex items-center space-x-2 bg-white dark:bg-dark-card">
          <i className="ph ph-flask text-brand-500 text-lg"></i>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-ink-muted dark:text-gray-500 font-semibold">Certification</span>
            <span className="text-[11px] font-mono text-ink-dark dark:text-gray-200">ISO 14001</span>
          </div>
        </div>
      </div>
    </div>
  );
}
