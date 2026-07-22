import React, { useState } from 'react';
import Link from 'next/link';
import { Product } from '@/types';

interface ProductCardProps {
  product: Product | any;
  onAddToCart?: (product: any, e: React.MouseEvent) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (e: React.MouseEvent) => void;
  tag?: { text: string; classes: string } | null;
}

const ProductIllustrationFallback = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full text-ink-muted dark:text-gray-500 bg-[#E8E6E1] dark:bg-[#1A1D1B] p-6 rounded-xs" fill="none" stroke="currentColor" strokeWidth="1">
    <path d="M 0,10 L 100,10 M 0,20 L 100,20 M 0,30 L 100,30 M 0,40 L 100,40 M 0,50 L 100,50 M 0,60 L 100,60 M 0,70 L 100,70 M 0,80 L 100,80 M 0,90 L 100,90" strokeOpacity="0.06" />
    <path d="M 10,0 L 10,100 M 20,0 L 20,100 M 30,0 L 30,100 M 40,0 L 40,100 M 50,0 L 50,100 M 60,0 L 60,100 M 70,0 L 70,100 M 80,0 L 80,100 M 90,0 L 90,100" strokeOpacity="0.06" />
    <circle cx="50" cy="50" r="22" strokeDasharray="3,3" strokeOpacity="0.6" />
    <rect x="28" y="28" width="44" height="44" rx="2" strokeWidth="1.2" strokeOpacity="0.9" />
    <line x1="28" y1="28" x2="72" y2="72" strokeOpacity="0.4" strokeDasharray="2,2" />
    <line x1="72" y1="28" x2="28" y2="72" strokeOpacity="0.4" strokeDasharray="2,2" />
    <circle cx="50" cy="50" r="4" fill="currentColor" fillOpacity="0.15" />
  </svg>
);

export default function ProductCard({ 
  product, 
  onAddToCart, 
  isWishlisted = false, 
  onToggleWishlist,
  tag = null 
}: ProductCardProps) {
  const isOutOfStock = product.status === 'Out of Stock' || product.stock === 0 || product.inStock === false;
  const [imgError, setImgError] = useState(false);

  const productImg = product.image || product.media?.[0];

  const currentPrice = Number(product.price) || 0;
  const comparePrice = product.comparePrice ? Number(product.comparePrice) : (currentPrice * 1.25);
  const hasDiscount = comparePrice > currentPrice;
  const discountPct = hasDiscount ? Math.round(((comparePrice - currentPrice) / comparePrice) * 100) : 0;

  // Verified Store check
  let isVerified = true;
  if (product.organization?.verified === false || product.sellerVerified === false) {
    isVerified = false;
  }

  return (
    <div className={`group flex flex-col bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all overflow-hidden relative ${isOutOfStock ? 'opacity-80 hover:opacity-100' : 'cursor-pointer h-full'}`}>
        
        <Link href={`/product/${product.id}`} className="absolute inset-0 z-0"></Link>

        {isOutOfStock ? (
            <div className="absolute top-2 left-2 z-10 bg-gray-100 text-gray-600 dark:bg-[#1F2320] dark:text-gray-400 px-1.5 py-0.5 rounded-xs text-[10px] font-medium border border-gray-200 dark:border-dark-border">
                Out of Stock
            </div>
        ) : hasDiscount ? (
            <div className="absolute top-2 left-2 z-10 bg-red-500 text-white px-1.5 py-0.5 rounded-xs text-[10px] font-bold shadow-sm">
                -{discountPct}%
            </div>
        ) : tag ? (
            <div className={`absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded-xs text-[9px] font-medium border tracking-wide uppercase ${tag.classes}`}>
                {tag.text}
            </div>
        ) : null}

        <div className="absolute top-2 right-2 z-10">
            <button 
                onClick={(e) => {
                    e.preventDefault();
                    if (onToggleWishlist) onToggleWishlist(e);
                }} 
                className="w-6 h-6 bg-white/90 dark:bg-[#1A1D1B]/90 backdrop-blur-sm rounded-xs flex items-center justify-center text-ink-muted hover:text-red-500 border border-gray-200 dark:border-dark-border shadow-sm transition-colors btn-press"
                title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
                <i className={isWishlisted ? "ph-fill ph-heart text-xs text-red-500" : "ph ph-heart text-xs"}></i>
            </button>
        </div>
        
        {/* Image Area */}
        <div className="aspect-[4/5] bg-[#F3F2EE] dark:bg-[#121413] relative overflow-hidden p-3 pointer-events-none flex items-center justify-center">
            {imgError || !productImg ? (
                <ProductIllustrationFallback />
            ) : (
                <div className="block w-full h-full flex items-center justify-center">
                    <img 
                        src={productImg} 
                        alt={product.name || product.title} 
                        onError={() => setImgError(true)}
                        className={`w-full h-full object-cover rounded-xs mix-blend-multiply dark:mix-blend-normal transition-transform duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${isOutOfStock ? 'grayscale' : 'group-hover:scale-105'}`} 
                    />
                </div>
            )}
            
            {!isOutOfStock && onAddToCart && (
              <div className="absolute inset-x-2 bottom-2 translate-y-[20px] opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 ease-out z-10 pointer-events-auto">
                  <button 
                      onClick={(e) => onAddToCart(product, e)} 
                      className="w-full bg-white/95 dark:bg-[#1A1D1B]/95 backdrop-blur-md text-ink-dark dark:text-gray-100 text-[11px] font-medium py-1.5 rounded-xs border border-gray-200 dark:border-dark-border shadow-sm hover:border-brand-500 transition-colors flex items-center justify-center btn-press"
                  >
                      <i className="ph ph-plus mr-1.5 text-xs"></i> Quick Add
                  </button>
              </div>
            )}
        </div>

        {/* Text Area */}
        <div className="p-2.5 flex flex-col flex-1 bg-white dark:bg-dark-card border-t border-gray-100 dark:border-dark-border relative z-10 pointer-events-none">
            <Link href={`/product/${product.id}`} className="font-medium text-[12px] text-ink-dark dark:text-gray-200 leading-tight hover:text-brand-500 transition-colors pointer-events-auto line-clamp-1 mb-1">
                {product.name || product.title}
            </Link>

            {/* Pricing Section: Discounted & Struck-Through Original Price */}
            <div className="flex items-baseline space-x-1.5 mb-1.5">
                <span className="font-mono text-[13px] font-bold text-ink-dark dark:text-gray-100">
                    KES {currentPrice.toLocaleString()}
                </span>
                {hasDiscount && (
                    <span className="font-mono text-[11px] text-ink-muted dark:text-gray-500 line-through">
                        KES {comparePrice.toLocaleString()}
                    </span>
                )}
            </div>
            
            <div className="flex justify-between items-center mt-0.5">

                {product.sellerName || product.organization?.name ? (
                    <span className="text-[9.5px] text-ink-muted dark:text-gray-400 bg-surface-bg dark:bg-[#121413] px-1.5 py-0.5 rounded-xs border border-gray-100 dark:border-[#1F2320] flex items-center truncate max-w-full">
                        <span>Sold by&nbsp;</span>
                        <Link href={`/seller/${product.sellerSlug || product.sellerId || product.organization?.slug || product.organization?.id || 'kyoto-04'}`} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline pointer-events-auto truncate">
                          {product.sellerName || product.organization?.name}
                        </Link>
                        {isVerified ? (
                          <i className="ph-fill ph-seal-check text-brand-500 text-[11px] ml-1 shrink-0" title="Verified Store"></i>
                        ) : (
                          <i className="ph ph-warning-circle text-amber-600 dark:text-amber-500 text-[11px] ml-1 shrink-0" title="Unverified Store"></i>
                        )}
                    </span>
                ) : (
                    <div />
                )}
            </div>

            {isOutOfStock && (
                <div className="mt-2 pointer-events-auto">
                    <button className="w-full text-center text-[11px] font-medium text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border rounded-xs py-1 hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors">
                        Notify Me
                    </button>
                </div>
            )}
        </div>
    </div>
  );
}
