import { Product } from '@/types';
import { getApiUrl } from './cart-service';

// 1. Get Wishlist Items
export async function getWishlistItems(userId?: string): Promise<Product[]> {
  if (userId) {
    try {
      const res = await fetch(`${getApiUrl()}/products/wishlist?userId=${userId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.error('Failed to fetch DB wishlist, falling back to local:', e);
    }
  }

  // Fallback to localStorage
  if (typeof window !== 'undefined') {
    const local = localStorage.getItem('myseller_wishlist');
    return local ? JSON.parse(local) : [];
  }
  return [];
}

// 2. Toggle item in wishlist
export async function toggleWishlistItem(productId: string, userId?: string, productData?: any): Promise<boolean> {
  if (userId) {
    try {
      const res = await fetch(`${getApiUrl()}/products/${productId}/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        const data = await res.json();
        return !!data.wishlisted;
      }
    } catch (e) {
      console.error('Failed to toggle DB wishlist:', e);
    }
  }

  // Local storage toggle
  let items = await getWishlistItems(userId);
  const existingIdx = items.findIndex((p) => p.id === productId);
  let wishlisted = false;

  if (existingIdx > -1) {
    items.splice(existingIdx, 1);
    wishlisted = false;
  } else if (productData) {
    items.push(productData);
    wishlisted = true;
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem('myseller_wishlist', JSON.stringify(items));
  }
  return wishlisted;
}

// 3. Check if product is in wishlist
export async function isProductWishlisted(productId: string, userId?: string): Promise<boolean> {
  const items = await getWishlistItems(userId);
  return items.some((p) => p.id === productId);
}
