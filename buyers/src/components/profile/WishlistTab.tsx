'use client';

import React from 'react';
import Link from 'next/link';
import ProductCard from '../ProductCard';
import { useWishlist } from '@/hooks/useWishlist';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';

export default function WishlistTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  
  const { wishlist, toggleWishlist, loading } = useWishlist(userId);
  const { syncItem } = useCart(userId);

  const handleMoveAllToCart = async () => {
    for (const item of wishlist) {
      await syncItem(item.id, 1, item);
      await toggleWishlist(item.id, item);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-[12px] text-ink-muted dark:text-gray-500 font-mono">Curating saved objects...</span>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="border border-dashed border-gray-300 dark:border-dark-border/80 rounded-sm p-12 text-center flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-dark-card flex items-center justify-center text-ink-muted">
          <i className="ph ph-bookmark-simple text-xl"></i>
        </div>
        <div>
          <h3 className="font-semibold text-ink-dark dark:text-gray-200 mb-1">No Saved Objects</h3>
          <p className="text-[12px] text-ink-muted dark:text-gray-500 max-w-xs leading-relaxed mx-auto">
            You haven't saved any objects to your wishlist yet. Curate items you're interested in while browsing.
          </p>
        </div>
        <Link href="/" className="px-4 py-2 bg-brand-500 text-white hover:bg-brand-600 rounded-sm text-[12px] font-medium transition-colors btn-press">
          Browse Storefront
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex justify-end mb-6">
          <div className="flex items-center space-x-2">
              <button 
                onClick={handleMoveAllToCart}
                className="flex items-center space-x-2 text-[12px] font-medium text-ink-dark dark:text-gray-200 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-3 py-1.5 rounded-sm hover:border-brand-400 dark:hover:border-brand-500 transition-colors shadow-sm btn-press cursor-pointer"
              >
                  <i className="ph ph-shopping-cart"></i>
                  <span>Move All to Cart</span>
              </button>
          </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((item) => (
              <ProductCard 
                  key={item.id} 
                  product={item} 
                  isWishlisted={true} 
                  onToggleWishlist={() => toggleWishlist(item.id, item)}
              />
          ))}
      </div>
    </>
  );
}
