import { useState, useEffect, useCallback, useRef } from 'react';
import { getCartItems, syncCartItem, removeCartItem, clearCart } from '../lib/cart-service';
import { CartItem } from '../types';

export function useCart(userId?: string) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Track whether we're in the middle of a local optimistic update.
  // While true, incoming loadCart calls from the event listener are suppressed
  // so they don't overwrite the optimistic state with stale DB data.
  const suppressReloadRef = useRef(false);

  const loadCart = useCallback(async () => {
    if (suppressReloadRef.current) return;

    // Optimistically load from local cache on mount
    if (typeof window !== 'undefined') {
      const local = localStorage.getItem('myseller_cart');
      if (local) {
        try {
          setCart(JSON.parse(local));
          setLoading(false);
        } catch {}
      }
    }

    try {
      const items = await getCartItems(userId);
      if (!suppressReloadRef.current) {
        setCart(items);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Load on mount and userId changes
  useEffect(() => {
    loadCart();

    const handleUpdate = () => {
      loadCart();
    };

    window.addEventListener('myseller_cart_update', handleUpdate);
    return () => {
      window.removeEventListener('myseller_cart_update', handleUpdate);
    };
  }, [userId, loadCart]);

  const dispatchUpdate = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('myseller_cart_update'));
    }
  };

  const handleSyncItem = async (productId: string, qty: number, productData?: any) => {
    // Suppress reloads while we do the optimistic update
    suppressReloadRef.current = true;

    const updated = await syncCartItem(productId, qty, userId, productData);
    setCart(updated);

    // Re-enable reloads after a short delay (enough for the DB sync debounce to settle)
    setTimeout(() => {
      suppressReloadRef.current = false;
    }, 600);

    // Don't dispatch update for same-tab — we already set state above.
    // Only dispatch for other tabs / components like the header cart badge.
    dispatchUpdate();

    return updated;
  };

  const handleRemoveItem = async (productId: string) => {
    suppressReloadRef.current = true;
    const updated = await removeCartItem(productId, userId);
    setCart(updated);
    setTimeout(() => { suppressReloadRef.current = false; }, 600);
    dispatchUpdate();
    return updated;
  };

  const handleClearCart = async () => {
    await clearCart(userId);
    setCart([]);
    dispatchUpdate();
  };

  const cartTotal = cart.reduce((sum, item) => {
    const price = Number(item.product?.price) || 0;
    return sum + price * item.quantity;
  }, 0);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return {
    cart,
    loading,
    cartTotal,
    cartCount,
    syncItem: handleSyncItem,
    removeItem: handleRemoveItem,
    clearCart: handleClearCart,
    refreshCart: loadCart
  };
}
