'use client';

import React from 'react';
import Link from 'next/link';

const CATEGORIES = [
  { id: 'apparel', name: 'Clothes', icon: 'ph-t-shirt' },
  { id: 'phones', name: 'Phones', icon: 'ph-device-mobile' },
  { id: 'tvs', name: 'TVs', icon: 'ph-television' },
  { id: 'sound_systems', name: 'Sound Systems', icon: 'ph-speaker-hifi' },
  { id: 'laptops', name: 'Laptops', icon: 'ph-laptop' },
  { id: 'home', name: 'Household', icon: 'ph-armchair' },
  { id: 'vehicles', name: 'Vehicles', icon: 'ph-car' },
  { id: 'other_electronics', name: 'Electronics', icon: 'ph-plug' },
  { id: 'foodstuffs', name: 'Groceries', icon: 'ph-cookie' },
  { id: 'automotive', name: 'Parts', icon: 'ph-wrench' },
  { id: 'beauty', name: 'Cosmetics', icon: 'ph-sparkles' },
  { id: 'agriculture', name: 'Farming', icon: 'ph-plant' },
  { id: 'construction', name: 'Hardware', icon: 'ph-hammer' },
  { id: 'digital', name: 'Digital Goods', icon: 'ph-file-code' },
];

interface CategoryGridProps {
  onSelectCategory?: (category: string) => void;
}

export default function CategoryGrid({ onSelectCategory }: CategoryGridProps) {
  const handleViewAll = (e: React.MouseEvent) => {
    if (onSelectCategory) {
      e.preventDefault();
      onSelectCategory('All');
      const element = document.getElementById('catalog-grid');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleCategoryClick = (catId: string, e: React.MouseEvent) => {
    if (onSelectCategory) {
      e.preventDefault();
      // Map frontend selection keys if they differ, but we can match them exactly!
      // 'All' or the actual category key name format
      // Note: 'apparel' matches Clothes in the list, but let's resolve name mapped inside page.tsx
      // In page.tsx: the categories are 'All', 'Clothes', 'Phones', 'TVs', 'Sound Systems', 'Laptops', 'Household Items', 'Vehicles', 'Other Electronics', 'Foodstuffs & Groceries', 'Automotive & Parts', 'Beauty & Cosmetics', 'Agriculture & Farming', 'Construction & Hardware', 'Digital Goods & Ebooks', 'Other'
      // Let's resolve the exact display name used in page.tsx so the filter matches page.tsx categories array!
      const catMap: Record<string, string> = {
        'apparel': 'Clothes',
        'phones': 'Phones',
        'tvs': 'TVs',
        'sound_systems': 'Sound Systems',
        'laptops': 'Laptops',
        'home': 'Household Items',
        'vehicles': 'Vehicles',
        'other_electronics': 'Other Electronics',
        'foodstuffs': 'Foodstuffs & Groceries',
        'automotive': 'Automotive & Parts',
        'beauty': 'Beauty & Cosmetics',
        'agriculture': 'Agriculture & Farming',
        'construction': 'Construction & Hardware',
        'digital': 'Digital Goods & Ebooks',
      };

      const mappedName = catMap[catId] || catId;
      onSelectCategory(mappedName);
    }
  };

  return (
    <section className="max-w-[1600px] w-full mx-auto px-6 py-5 border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-[12px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Shop by Category</h3>
            <Link 
              href="/" 
              onClick={handleViewAll}
              className="text-[11px] text-ink-muted dark:text-gray-500 hover:text-brand-500 transition-colors flex items-center font-mono font-medium"
            >
                View All <i className="ph ph-arrow-right ml-1"></i>
            </Link>
        </div>
        
        <div className="flex flex-nowrap md:flex-wrap gap-2 overflow-x-auto pb-2 scrollbar-none select-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {CATEGORIES.map(cat => (
              <Link 
                href={`/category/${encodeURIComponent(cat.id)}`} 
                key={cat.id} 
                onClick={(e) => handleCategoryClick(cat.id, e)}
                className="group flex items-center bg-white dark:bg-dark-card hover:bg-gray-50 dark:hover:bg-[#1C201D] border border-gray-200 dark:border-dark-border rounded-xs px-3 py-1.5 hover:border-brand-500 dark:hover:border-brand-400 transition-all shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover shrink-0"
              >
                  <i className={`ph ${cat.icon} text-[14px] text-ink-muted dark:text-gray-400 group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors mr-2`}></i>
                  <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 leading-none">{cat.name}</span>
              </Link>
            ))}
        </div>
    </section>
  );
}
