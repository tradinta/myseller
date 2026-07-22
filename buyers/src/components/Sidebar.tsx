'use client';

import React, { useState } from 'react';
import styles from './Sidebar.module.css';

interface SidebarProps {
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  priceRange: number;
  setPriceRange: (val: number) => void;
  inStockOnly: boolean;
  setInStockOnly: (val: boolean) => void;
  selectedCounty?: string;
  setSelectedCounty?: (val: string) => void;
  verifiedStoresOnly?: boolean;
  setVerifiedStoresOnly?: (val: boolean) => void;
}

export const KENYA_COUNTIES_ALL = [
  'All Locations',
  'Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita Taveta',
  'Garissa', 'Wajir', 'Mandera', 'Marsabit', 'Isiolo', 'Meru',
  'Tharaka Nithi', 'Embu', 'Kitui', 'Machakos', 'Makueni', 'Nyandarua',
  'Nyeri', 'Kirinyaga', "Murang'a", 'Kiambu', 'Turkana', 'West Pokot',
  'Samburu', 'Trans Nzoia', 'Uasin Gishu', 'Elgeyo Marakwet', 'Nandi',
  'Baringo', 'Laikipia', 'Nakuru', 'Narok', 'Kajiado', 'Kericho',
  'Bomet', 'Kakamega', 'Vihiga', 'Bungoma', 'Busia', 'Siaya',
  'Kisumu', 'Homa Bay', 'Migori', 'Kisii', 'Nyamira', 'Nairobi'
];

export default function Sidebar({
  categories,
  selectedCategory,
  setSelectedCategory,
  priceRange,
  setPriceRange,
  inStockOnly,
  setInStockOnly,
  selectedCounty = 'All Locations',
  setSelectedCounty,
  verifiedStoresOnly = false,
  setVerifiedStoresOnly,
}: SidebarProps) {
  const [countyQuery, setCountyQuery] = useState('');

  const filteredCounties = KENYA_COUNTIES_ALL.filter(c =>
    c.toLowerCase().includes(countyQuery.toLowerCase())
  );

  return (
    <aside className="w-full md:w-56 shrink-0 flex flex-col space-y-6 font-sans">
      
      {/* Product Categories */}
      <div>
          <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2">Product Categories</h3>
          <div className="flex flex-col space-y-1 -mx-2">
              <button
                  onClick={() => setSelectedCategory('All')}
                  className={`text-[12px] font-medium px-2 py-1.5 rounded-xs mx-2 transition-colors flex justify-between items-center text-left ${
                    selectedCategory === 'All' 
                      ? 'bg-gray-100 dark:bg-[#1A1D1B] text-ink-dark dark:text-gray-200 font-bold' 
                      : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover'
                  }`}
              >
                  All Products
              </button>
              {categories.filter(c => c !== 'All').map(cat => (
                <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-[12px] font-medium px-2 py-1.5 rounded-xs mx-2 transition-colors flex justify-between items-center text-left ${
                      selectedCategory === cat 
                        ? 'bg-gray-100 dark:bg-[#1A1D1B] text-ink-dark dark:text-gray-200 font-bold' 
                        : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover'
                    }`}
                >
                    {cat}
                </button>
              ))}
          </div>
      </div>

      <div className="h-px w-full bg-gray-200 dark:bg-dark-border"></div>

      {/* Kenya 47 County Autocomplete Location Filter */}
      <div>
          <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span className="flex items-center">
              <i className="ph ph-map-pin text-brand-500 mr-1 text-xs"></i> Kenya County
            </span>
            {selectedCounty !== 'All Locations' && (
              <span 
                onClick={() => setSelectedCounty && setSelectedCounty('All Locations')}
                className="text-[10px] text-brand-500 font-normal cursor-pointer hover:underline"
              >
                Reset
              </span>
            )}
          </h3>

          {/* Autocomplete Search Input */}
          <div className="relative mb-2">
            <input
              type="text"
              placeholder="Type county (e.g. Nairobi, Kisumu...)"
              value={countyQuery}
              onChange={(e) => setCountyQuery(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
            />
            {countyQuery && (
              <button 
                onClick={() => setCountyQuery('')} 
                className="absolute right-2 top-2 text-gray-400 hover:text-gray-200 text-xs"
              >
                <i className="ph ph-x"></i>
              </button>
            )}
          </div>

          {/* County Roster List */}
          <div className="flex flex-col space-y-0.5 -mx-2 max-h-48 overflow-y-auto scrollbar-thin">
            {filteredCounties.length === 0 ? (
              <div className="text-[11px] text-ink-muted px-2 py-1 italic">No county matches</div>
            ) : (
              filteredCounties.map(county => (
                <button
                  key={county}
                  onClick={() => setSelectedCounty && setSelectedCounty(county)}
                  className={`text-[12px] font-medium px-2 py-1 rounded-xs mx-2 transition-colors flex justify-between items-center text-left ${
                    selectedCounty === county
                      ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold'
                      : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover'
                  }`}
                >
                  <span>{county}</span>
                  {selectedCounty === county && <i className="ph ph-check text-xs"></i>}
                </button>
              ))
            )}
          </div>
      </div>

      <div className="h-px w-full bg-gray-200 dark:bg-dark-border"></div>

      {/* Availability & Verified Stores */}
      <div>
          <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Merchant & Stock</h3>
          <div className="flex flex-col space-y-2.5">
              <label className="flex items-center space-x-2.5 group cursor-pointer">
                  <input type="checkbox" className={styles.checkbox} checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                  <span className="text-[12px] text-ink-base dark:text-gray-400 group-hover:text-ink-dark dark:group-hover:text-gray-200 transition-colors">In Stock Only</span>
              </label>
              {setVerifiedStoresOnly && (
                <label className="flex items-center space-x-2.5 group cursor-pointer">
                    <input type="checkbox" className={styles.checkbox} checked={verifiedStoresOnly} onChange={(e) => setVerifiedStoresOnly(e.target.checked)} />
                    <span className="text-[12px] text-brand-600 dark:text-brand-400 font-medium group-hover:underline flex items-center">
                      <i className="ph ph-seal-check mr-1"></i> Verified Stores Only
                    </span>
                </label>
              )}
          </div>
      </div>

      <div className="h-px w-full bg-gray-200 dark:bg-dark-border"></div>

      {/* Price Range Filter */}
      <div>
          <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Price Range (KES)</h3>
          <div className="px-1">
              <input 
                type="range" 
                min="0" 
                max="500000" 
                step="5000"
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className={`w-full ${styles.rangeSlider}`} 
              />
              <div className="flex justify-between text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-2">
                  <span>KES 0</span>
                  <span className="text-ink-dark dark:text-gray-200 font-medium">KES {priceRange.toLocaleString()}</span>
              </div>
          </div>
      </div>
    </aside>
  );
}
