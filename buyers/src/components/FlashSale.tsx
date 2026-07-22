'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import styles from './FlashSale.module.css';

interface ProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  comparePrice?: number;
  stock: number;
  image: string;
  sellerName?: string;
}

interface CampaignItem {
  id: string;
  slug: string;
  name: string;
  reqMerchantDiscount: number;
  status: string;
}

const fetcher = (url: string) => fetch(url).then(res => res.json());

export default function FlashSale() {
  const [timeRemaining, setTimeRemaining] = useState((8 * 3600) + (45 * 60) + 12);

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
  const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => prev > 0 ? prev - 1 : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Fetch campaigns using SWR (5 Min Client Cache)
  const { data: rawCampaigns, isLoading: isCampLoading } = useSWR(
    `${cleanUrl}/marketing/global-campaigns`,
    fetcher,
    {
      dedupingInterval: 5 * 60 * 1000,
      revalidateOnFocus: false,
    }
  );

  const activeCamp: CampaignItem | null = Array.isArray(rawCampaigns)
    ? rawCampaigns.find((c: any) => c.status === 'live') || null
    : null;

  // 2. Fetch products for active live campaign using SWR
  const { data: rawCampaignProducts, isLoading: isProdLoading } = useSWR(
    activeCamp ? `${cleanUrl}/marketing/global-campaigns/${activeCamp.id}/products` : null,
    fetcher,
    {
      dedupingInterval: 5 * 60 * 1000,
      revalidateOnFocus: false,
    }
  );

  const products: ProductItem[] = Array.isArray(rawCampaignProducts)
    ? rawCampaignProducts.map((cp: any) => ({
        id: cp.productId || cp.id,
        name: cp.title,
        category: cp.category || 'General',
        price: Number(cp.campaignPrice || cp.originalPrice),
        comparePrice: Number(cp.originalPrice),
        stock: cp.stock || 15,
        image: cp.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80',
        sellerName: cp.sellerName || 'Verified Merchant'
      }))
    : [];

  const isLoading = isCampLoading || (activeCamp && isProdLoading);

  // HIDE SECTION ENTIRELY IF NO LIVE SALE OR NO SUBMITTED CAMPAIGN PRODUCTS
  if (!isLoading && (!activeCamp || products.length === 0)) {
    return null;
  }

  if (isLoading) {
    return (
      <section className="max-w-[1600px] w-full mx-auto px-6 pb-10 mt-6 border-b border-gray-200 dark:border-dark-border mb-6">
        <div className="w-full h-48 bg-gray-100 dark:bg-dark-card animate-pulse rounded-sm"></div>
      </section>
    );
  }

  const h = Math.floor(timeRemaining / 3600).toString().padStart(2, '0');
  const m = Math.floor((timeRemaining % 3600) / 60).toString().padStart(2, '0');
  const s = (timeRemaining % 60).toString().padStart(2, '0');

  const campaignTitle = activeCamp ? activeCamp.name : 'Special Occasion Flash Sale';
  const campaignSlug = activeCamp ? activeCamp.slug : 'flash-sale-daily';

  return (
    <section className="max-w-[1600px] w-full mx-auto px-6 pb-10 mt-6 border-b border-gray-200 dark:border-dark-border mb-6">
        {/* Section Header */}
        <div className="flex items-end justify-between mb-6">
            <div>
                <div className="flex items-center space-x-2 mb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Limited Merchant Allocation</span>
                </div>
                <h3 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">{campaignTitle}</h3>
            </div>
            
            <div className="flex flex-col items-end">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5">Window closes in</span>
                <div className="flex items-center space-x-1.5 font-mono text-[15px] font-medium text-ink-dark dark:text-gray-100 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-2.5 py-1 rounded-sm shadow-sm">
                    <span>{h}</span><span className="text-brand-500/50 -mt-0.5">:</span>
                    <span>{m}</span><span className="text-brand-500/50 -mt-0.5">:</span>
                    <span>{s}</span>
                </div>
            </div>
        </div>

        {/* Horizontal Scroll Area */}
        <div className={`flex gap-4 overflow-x-auto pb-4 -mx-6 px-6 sm:mx-0 sm:px-0 snap-x snap-mandatory ${styles.hideScrollbar}`}>
            {products.map((p) => {
              const discountPct = p.comparePrice && p.comparePrice > p.price
                ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100)
                : 20;

              return (
                <div key={p.id} className="w-[260px] md:w-[280px] shrink-0 snap-start group flex flex-col bg-surface-card dark:bg-dark-card border border-red-100 dark:border-red-900/20 rounded-sm shadow-sm hover:shadow-dense transition-all overflow-hidden relative cursor-pointer">
                    <div className="absolute top-2 left-2 z-10 bg-red-500 text-white px-1.5 py-0.5 rounded-xs text-[10px] font-bold shadow-sm">
                        -{discountPct}%
                    </div>
                    <div className="h-48 bg-[#F3F2EE] dark:bg-[#121413] relative overflow-hidden p-4">
                        <Link href={`/product/${p.id}`} className="block w-full h-full flex items-center justify-center">
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal group-hover:scale-105 transition-transform duration-700" />
                        </Link>
                    </div>
                    <div className="p-3 flex flex-col flex-1 bg-white dark:bg-dark-card border-t border-gray-100 dark:border-dark-border">
                        <Link href={`/product/${p.id}`} className="font-medium text-[13px] text-ink-dark dark:text-gray-200 leading-tight mb-1 hover:text-brand-500 transition-colors line-clamp-1">
                          {p.name}
                        </Link>
                        <div className="flex items-baseline space-x-2 mb-2">
                            <span className="font-mono text-[13px] font-medium text-red-600 dark:text-red-400">KES {p.price.toFixed(2)}</span>
                            {p.comparePrice && (
                              <span className="font-mono text-[11px] text-ink-muted line-through">KES {p.comparePrice.toFixed(2)}</span>
                            )}
                        </div>
                        <div className="mt-auto">
                            <div className="flex justify-between text-[10px] text-ink-muted mb-1 font-mono">
                                <span>Available Stock:</span>
                                <span className="text-red-500 font-medium">{p.stock} Units Left</span>
                            </div>
                            <div className="h-1 w-full bg-gray-100 dark:bg-[#1A1D1B] rounded-full overflow-hidden">
                                <div className="h-full bg-red-500" style={{ width: '65%' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
              );
            })}

            {/* Special Sale CTA Card */}
            <Link 
              href={`/campaign/${campaignSlug}`}
              className="w-[180px] shrink-0 snap-start flex flex-col items-center justify-center bg-gray-50 dark:bg-[#161917] border border-dashed border-gray-300 dark:border-dark-border rounded-sm hover:border-brand-500 transition-colors cursor-pointer group"
            >
                <i className="ph ph-arrow-right text-2xl text-ink-muted group-hover:text-brand-500 mb-2 transition-colors"></i>
                <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200">View All Special Deals</span>
            </Link>
        </div>
    </section>
  );
}
