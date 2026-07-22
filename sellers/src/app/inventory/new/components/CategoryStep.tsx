'use client';

import React, { useState } from 'react';
import { CATEGORIES } from '../categories';

interface CategoryStepProps {
  onSelectSubcategory: (catId: string, subCat: string, customText?: string) => void;
  direction: 'forward' | 'backward';
}

const SUBCATEGORIES: Record<string, string[]> = {
  phones: [
    'Smartphones',
    'Feature Phones (Kabambe)',
    'Tablets & iPads',
    'Phone Chargers & Cables',
    'Cases, Covers & Protectors',
    'Other Phone Accessories'
  ],
  tvs: [
    'Smart TVs',
    'Digital LED TVs',
    'Curved Screens',
    'TV Wall Mounts & Brackets',
    'Decoders & Android TV Boxes'
  ],
  sound_systems: [
    'Subwoofers & Home Theaters',
    'Bluetooth Speakers',
    'PA & DJ Sound Systems',
    'Headphones & Earbuds',
    'Soundbars & Audio Receivers'
  ],
  laptops: [
    'Office & Student Laptops',
    'Gaming Laptops',
    'Desktop PCs & Monitors',
    'Keyboards, Mice & USB Hubs',
    'Laptop Bags & Sleeves'
  ],
  vehicles: [
    'Cars & SUVs',
    'Motorcycles & Bodabodas',
    'Bicycles',
    'Trucks & Commercial Vehicles',
    'TukTuks & Three-Wheelers'
  ],
  other_electronics: [
    'Microwaves & Ovens',
    'Smart Watches & Fitbands',
    'Powerbanks & Battery packs',
    'CCTV Security Cameras',
    'Smart Bulbs & Home Automation',
    'Electric Kettles & Blenders'
  ],
  apparel: [
    'Mens Clothing (Shirts, Jeans, Suits)',
    'Womens Clothing (Dresses, Tops, Skirts)',
    'Mens Shoes (Sneakers, Official, Boots)',
    'Womens Shoes (Heels, Flats, Sneakers)',
    'Kids Clothing & Shoes',
    'Bags, Belts & Fashion Accessories'
  ],
  home: [
    'Living Room Furniture (Sofas, Tables)',
    'Bedroom Furniture (Beds, Wardrobes)',
    'Cookware, Cutlery & Plates',
    'Bedsheets, Duvets & Pillows',
    'Curtains & Carpets',
    'Lighting & Home Wall Decor'
  ],
  automotive: [
    'Engine Spare Parts',
    'Car Tyres, Rims & Valves',
    'Car Audio & Radio Systems',
    'Lubricants & Engine Oils',
    'Motorcycle Spare Parts',
    'Car Cleaning & Care Products'
  ],
  beauty: [
    'Skin Care Lotions & Oils',
    'Hair Wigs & Hair Care Oils',
    'Fragrances & Perfumes',
    'Makeup & Cosmetics Kit'
  ],
  agriculture: [
    'Certified Farming Seeds',
    'Crop Fertilizers & Pesticides',
    'Jembes, Pangas & Hand Tools',
    'Animal Feeds & Supplements'
  ],
  foodstuffs: [
    'Rice, Maize Meal & Grains',
    'Cooking Oils & Baking Fats',
    'Fresh Produce (Onions, Potatoes)',
    'Kenyan Tea, Coffee & Cocoa'
  ],
  construction: [
    'Cement, Sand & Gravel',
    'Iron Sheets & Steel Nails',
    'Paints & Primers',
    'Plumbing & Bathroom Fitting',
    'Electrical Wires & Switches'
  ],
  digital: [
    'Ebooks & PDF Guides',
    'Software License Keys',
    'Airtime & Gift Vouchers',
    'Online Video Course Materials'
  ],
  other: [
    'Stationery & Novels',
    'Toys & Baby Products',
    'Gym Weights & Sports Items',
    'Custom Miscellaneous Products'
  ]
};

export default function CategoryStep({
  onSelectSubcategory,
  direction
}: CategoryStepProps) {
  // Highlighted IDs for the 6 core categories
  const popularIds = ['phones', 'tvs', 'sound_systems', 'laptops', 'vehicles', 'other_electronics'];

  const popularCategories = CATEGORIES.filter(c => popularIds.includes(c.id));
  const otherCategories = CATEGORIES.filter(c => !popularIds.includes(c.id));

  // Subcategory view state
  const [activeCategory, setActiveCategory] = useState<any | null>(null);
  const [customText, setCustomText] = useState('');

  const handleCategoryClick = (cat: any) => {
    setActiveCategory(cat);
  };

  const handleSubcategoryClick = (subCatName: string) => {
    if (subCatName === 'Custom Miscellaneous Products' || activeCategory.id === 'other') {
      // Don't auto-advance yet, let them input custom text if needed
      if (!customText) {
        // If they just clicked it, we will show the text field first
        return;
      }
    }
    onSelectSubcategory(activeCategory.id, subCatName, customText);
  };

  if (activeCategory) {
    const subcats = SUBCATEGORIES[activeCategory.id] || [];
    const isOtherCat = activeCategory.id === 'other';

    return (
      <div className="animate-slide-in-right max-w-3xl mx-auto py-4">
        {/* Header & Back Button */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              setActiveCategory(null);
              setCustomText('');
            }}
            className="flex items-center justify-center w-8 h-8 rounded-full border border-gray-200 dark:border-dark-border bg-white dark:bg-[#121513] text-ink-base dark:text-gray-300 hover:bg-[#F9F8F6] dark:hover:bg-[#1E2220] transition-all"
          >
            <i className="ph ph-arrow-left text-sm font-bold"></i>
          </button>
          <div>
            <span className="text-[10px] text-brand-500 uppercase tracking-widest font-bold">Category selected</span>
            <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 flex items-center gap-1.5 mt-0.5">
              <i className={`ph ${activeCategory.icon} text-brand-500`}></i> {activeCategory.name}
            </h2>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs">
          <h3 className="text-[12px] font-bold text-ink-muted dark:text-gray-400 uppercase tracking-widest mb-4">
            Select sub-category to continue
          </h3>

          {/* Subcategory options rendered as horizontal layout grids */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
            {subcats.map((sub, i) => {
              const isCustomField = sub === 'Custom Miscellaneous Products';
              const isSelected = isCustomField && customText !== '';
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (isCustomField) {
                      // Just focus or show input
                    } else {
                      onSelectSubcategory(activeCategory.id, sub);
                    }
                  }}
                  className={`text-left p-3.5 border rounded-lg transition-all text-[12.5px] font-semibold flex items-center justify-between ${
                    isCustomField
                      ? 'border-dashed border-gray-350 dark:border-gray-700 bg-gray-50/50 dark:bg-transparent'
                      : 'border-gray-200 dark:border-dark-border bg-white dark:bg-[#181C19] hover:border-brand-500 hover:bg-brand-50/5 dark:hover:bg-brand-950/10'
                  }`}
                >
                  <span className="text-ink-dark dark:text-gray-200">{sub}</span>
                  {!isCustomField && (
                    <i className="ph ph-caret-right text-brand-500 text-xs"></i>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom specifications field for custom inputs */}
          {(isOtherCat || customText !== '' || subcats.some(s => s === 'Custom Miscellaneous Products')) && (
            <div className="border-t border-gray-100 dark:border-dark-border pt-5 mt-5 animate-pop-in">
              <label className="block text-[11px] font-bold text-ink-dark dark:text-gray-200 mb-1.5 uppercase tracking-widest">
                Specify Sub-Category Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Handmade Handbags, Fishing Gears..."
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded text-[12.5px] text-ink-dark dark:text-gray-150 font-semibold outline-none focus:border-brand-500 shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customText.trim() !== '') {
                      onSelectSubcategory(activeCategory.id, isOtherCat ? 'Custom Miscellaneous' : 'Custom Miscellaneous Products', customText);
                    }
                  }}
                  disabled={customText.trim() === ''}
                  className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded text-[12px] font-bold transition-all shadow-xs shrink-0"
                >
                  Confirm & Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`animate-${direction === 'forward' ? 'slide-in-right' : 'slide-in-left'} space-y-8`}>
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Select Category</h2>
        <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1 font-medium leading-relaxed">
          Choose a category to unlock customized attributes and set up your variations.
        </p>
      </div>

      {/* Group 1: 6 Highlighted categories (Styled nicely) */}
      <div>
        <h3 className="text-[10px] text-brand-500 dark:text-brand-400 font-bold uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
          <i className="ph ph-star-four"></i> Core Categories
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {popularCategories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => handleCategoryClick(cat)}
              className="cursor-pointer p-5 border border-gray-200 dark:border-dark-border bg-white dark:bg-[#121513] rounded-xl flex flex-col items-center justify-center text-center transition-all hover:-translate-y-0.5 hover:shadow-md hover:border-brand-500 group relative overflow-hidden"
            >
              {/* Subtle background glow on hover */}
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-500/0 to-brand-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 shadow-xs transition-transform group-hover:scale-110 ${cat.colorClass}`}>
                <i className={`ph ${cat.icon} text-lg`}></i>
              </div>
              <h4 className="font-bold text-[13px] text-ink-dark dark:text-gray-150 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                {cat.name}
              </h4>
              <p className="text-[10.5px] text-ink-muted dark:text-gray-500 mt-1 line-clamp-2 px-1 max-w-[200px] leading-relaxed">
                {cat.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Group 2: 9 Other smaller/broader categories */}
      <div>
        <h3 className="text-[10px] text-ink-muted dark:text-gray-500 font-bold uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
          <i className="ph ph-squares-four"></i> More Categories
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {otherCategories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => handleCategoryClick(cat)}
              className="cursor-pointer p-4 border border-gray-200 dark:border-dark-border bg-white dark:bg-[#121513] rounded-lg flex flex-col items-center justify-center text-center transition-all hover:-translate-y-0.5 hover:shadow-sm hover:border-gray-400 dark:hover:border-gray-600 group"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2.5 shadow-xs ${cat.colorClass}`}>
                <i className={`ph ${cat.icon} text-sm`}></i>
              </div>
              <h4 className="font-bold text-[12px] text-ink-dark dark:text-gray-200">
                {cat.name}
              </h4>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
