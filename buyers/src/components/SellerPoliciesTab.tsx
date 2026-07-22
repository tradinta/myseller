import React from 'react';

interface SellerPoliciesTabProps {
  shipping?: string;
  returns?: string;
}

export default function SellerPoliciesTab({ shipping, returns }: SellerPoliciesTabProps) {
  const shippingText = shipping || 'All orders are processed within 1-2 business days. We offer global shipping via premium courier partners. All packages are carbon-neutral and utilize fully biodegradable protective materials.';
  const returnsText = returns || 'Given the nature of bespoke ceramics, we accept returns only for damaged items within 14 days of receipt. Please contact our support line with photographic evidence to initiate a replacement immediately.';

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-8 shadow-sm">
      <h2 className="text-xl font-bold mb-6 text-ink-dark dark:text-gray-100">Store Policies</h2>
      <div className="mb-8">
        <h3 className="text-[14px] font-semibold mb-2 text-ink-dark dark:text-gray-200 flex items-center">
          <i className="ph ph-package mr-2 text-brand-500"></i>Shipping Details
        </h3>
        <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed">
          {shippingText}
        </p>
      </div>
      <div>
        <h3 className="text-[14px] font-semibold mb-2 text-ink-dark dark:text-gray-200 flex items-center">
          <i className="ph ph-arrow-u-up-left mr-2 text-brand-500"></i>Returns & Exchanges
        </h3>
        <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed">
          {returnsText}
        </p>
      </div>
    </div>
  );
}
