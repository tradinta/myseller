import { useState, useEffect, useCallback } from 'react';
import { getWishlistItems, toggleWishlistItem, isProductWishlisted } from '../lib/wishlist-service';
import { Product } from '../types';

export function useWishlist(userId?: string) {
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    try {
      const items = await getWishlistItems(userId);
      setWishlist(items);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Load wishlist and listen to updates
  useEffect(() => {
    loadWishlist();

    const handleUpdate = () => {
      loadWishlist();
    };

    window.addEventListener('myseller_wishlist_update', handleUpdate);
    return () => {
      window.removeEventListener('myseller_wishlist_update', handleUpdate);
    };
  }, [userId, loadWishlist]);

  const dispatchUpdate = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('myseller_wishlist_update'));
    }
  };

  const handleToggle = async (productId: string, productData?: any) => {
    const isAdded = await toggleWishlistItem(productId, userId, productData);
    await loadWishlist();
    dispatchUpdate();
    return isAdded;
  };

  const checkIsWishlisted = useCallback((productId: string) => {
    return wishlist.some((p) => p.id === productId);
  }, [wishlist]);

  return {
    wishlist,
    loading,
    toggleWishlist: handleToggle,
    checkIsWishlisted,
    refreshWishlist: loadWishlist
  };
}
