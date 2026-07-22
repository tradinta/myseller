'use client';

import React from 'react';
import Link from 'next/link';
import { Product } from '@/types';
import styles from './ProductGrid.module.css';
import ProductCard from './ProductCard';
import { useWishlist } from '@/hooks/useWishlist';
import { authClient } from '@/lib/auth-client';

interface ProductGridProps {
  products: Product[];
  inStockOnly: boolean;
  setInStockOnly: (val: boolean) => void;
  priceRange: number;
  setPriceRange: (val: number) => void;
  handleAddToCart: (product: Product, e: React.MouseEvent) => void;
  loading?: boolean;
}

export default function ProductGrid({
  products, inStockOnly, setInStockOnly, priceRange, setPriceRange, handleAddToCart, loading = false
}: ProductGridProps) {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const { toggleWishlist, checkIsWishlisted } = useWishlist(userId);
  
  // Dummy tags and icons for demo purposes
  const getDummyTag = (index: number) => {
    if (index === 0) return { text: 'Bestseller', classes: 'bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-400 border-brand-200 dark:border-brand-500/30' };
    if (index === 3) return { text: 'New Arrival', classes: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-800/30' };
    return null;
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col min-w-0">
        {/* Active Filters & Sort Placeholder */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2 rounded-sm shadow-sm gap-3 opacity-60">
          <div className="h-4 bg-gray-200 dark:bg-dark-border/40 rounded-xs animate-pulse w-32"></div>
          <div className="h-4 bg-gray-200 dark:bg-dark-border/40 rounded-xs animate-pulse w-24"></div>
        </div>

        {/* Skeleton Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="flex flex-col bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden relative">
              <div className="aspect-[4/5] bg-gray-100 dark:bg-[#121413] animate-pulse relative p-3">
                <div className="w-full h-full bg-gray-200 dark:bg-[#1A1D1B] rounded-xs"></div>
              </div>
              <div className="p-2.5 flex flex-col flex-1 bg-white dark:bg-dark-card border-t border-gray-100 dark:border-dark-border space-y-2">
                <div className="flex justify-between items-start">
                  <div className="h-3.5 bg-gray-200 dark:bg-[#1A1D1B] rounded-xs animate-pulse w-2/3"></div>
                  <div className="h-3.5 bg-gray-200 dark:bg-[#1A1D1B] rounded-xs animate-pulse w-1/4"></div>
                </div>
                <div className="h-2.5 bg-gray-200 dark:bg-[#1A1D1B] rounded-xs animate-pulse w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Active Filters & Sort */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2 rounded-sm shadow-sm gap-3">
          <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {(inStockOnly || priceRange < 500000) ? (
                <>
                  <span className="text-[11px] font-medium text-ink-muted dark:text-gray-500 uppercase tracking-wider ml-1">Active:</span>
                  {inStockOnly && (
                    <span className="flex items-center space-x-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs text-[11px] text-ink-dark dark:text-gray-200">
                        <span>In Stock</span>
                        <i className="ph ph-x cursor-pointer hover:text-brand-500 transition-colors" onClick={() => setInStockOnly(false)}></i>
                    </span>
                  )}
                  {priceRange < 500000 && (
                    <span className="flex items-center space-x-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs text-[11px] text-ink-dark dark:text-gray-200">
                        <span>Under KES {priceRange.toLocaleString()}</span>
                        <i className="ph ph-x cursor-pointer hover:text-brand-500 transition-colors" onClick={() => setPriceRange(500000)}></i>
                    </span>
                  )}
                  <button 
                    onClick={() => { setInStockOnly(false); setPriceRange(500000); }}
                    className="text-[10px] text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 underline underline-offset-2 ml-1"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <span className="text-[11px] text-ink-muted dark:text-gray-500 ml-1">No active filters</span>
              )}
          </div>
          
          <div className="flex items-center space-x-2 shrink-0 border-l border-gray-200 dark:border-dark-border pl-3 ml-auto sm:ml-0">
              <span className="text-[11px] text-ink-muted dark:text-gray-500">Sort:</span>
              <select className="bg-transparent text-[11px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none cursor-pointer">
                  <option>Newest Items</option>
                  <option>Price: Low to High</option>
                  <option>Price: High to Low</option>
              </select>
          </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-ink-muted dark:text-gray-500 border border-dashed border-gray-200 dark:border-dark-border rounded-sm">
              <i className="ph ph-package text-4xl mb-4"></i>
              <p className="text-[13px]">No products match your current filter criteria.</p>
          </div>
      ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
              {products.map((product, index) => (
                  <ProductCard 
                      key={product.id}
                      product={product}
                      onAddToCart={handleAddToCart}
                      tag={getDummyTag(index)}
                      isWishlisted={checkIsWishlisted(product.id)}
                      onToggleWishlist={() => toggleWishlist(product.id, product)}
                  />
              ))}
          </div>
      )}

      {/* Dense Pagination */}
      <div className="mt-8 pt-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between">
          <p className="text-[12px] text-ink-muted dark:text-gray-500 font-mono">
              Showing <span className="font-medium text-ink-dark dark:text-gray-200">1-{Math.min(products.length, 12)}</span> of <span className="font-medium text-ink-dark dark:text-gray-200">{products.length}</span>
          </p>
          <div className="flex items-center space-x-1">
              <button className="w-8 h-8 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-sm disabled:opacity-50" disabled>
                  <i className="ph ph-caret-left"></i>
              </button>
              <button className="w-8 h-8 flex items-center justify-center border border-brand-500 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 font-mono text-[12px] font-medium rounded-sm">1</button>
              <button className="w-8 h-8 flex items-center justify-center border border-transparent hover:border-gray-200 dark:hover:border-dark-border text-ink-base dark:text-gray-400 font-mono text-[12px] rounded-sm transition-colors">2</button>
              <button className="w-8 h-8 flex items-center justify-center border border-transparent text-ink-base dark:text-gray-400 font-mono text-[12px] pointer-events-none">...</button>
              <button className="w-8 h-8 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm transition-colors">
                  <i className="ph ph-caret-right"></i>
              </button>
          </div>
      </div>
    </div>
  );
}
