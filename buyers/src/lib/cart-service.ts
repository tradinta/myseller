import { CartItem } from '@/types';

// Helper to get raw API URL
export function getApiUrl() {
  let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
  if (baseUrl.endsWith('/')) {
    baseUrl = baseUrl.slice(0, -1);
  }
  return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
}

// ─── Serialized localStorage access ───
// Prevents race conditions when multiple syncCartItem calls fire in rapid succession.
// Every read-modify-write goes through this lock so they execute sequentially.
let cartMutex: Promise<any> = Promise.resolve();

function withCartLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const next = cartMutex.then(fn, fn);
  cartMutex = next.then(() => {}, () => {});
  return next;
}

function readLocalCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem('myseller_cart');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

function writeLocalCart(items: CartItem[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('myseller_cart', JSON.stringify(items));
  }
}

// Debounced DB sync — collapses rapid clicks into one network request per product
const pendingDbSyncs = new Map<string, ReturnType<typeof setTimeout>>();

function debouncedDbSync(userId: string, productId: string, quantity: number) {
  const key = `${userId}:${productId}`;
  const existing = pendingDbSyncs.get(key);
  if (existing) clearTimeout(existing);

  pendingDbSyncs.set(key, setTimeout(() => {
    pendingDbSyncs.delete(key);
    fetch(`${getApiUrl()}/products/cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ userId, productId, quantity }),
    }).catch((e) => {
      console.error('Failed to sync cart item to DB in background:', e);
    });
  }, 400));
}


// 1. Get Cart
export async function getCartItems(userId?: string): Promise<CartItem[]> {
  const localItems = readLocalCart();

  if (userId) {
    try {
      const res = await fetch(`${getApiUrl()}/products/cart?userId=${userId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const dbItems = await res.json();
        writeLocalCart(dbItems);
        return dbItems;
      }
    } catch (e) {
      console.error('Failed to fetch DB cart, falling back to local:', e);
    }
  }

  return localItems;
}

// 2. Add/Sync item to cart (serialized through mutex)
export function syncCartItem(productId: string, quantity: number, userId?: string, productData?: any): Promise<CartItem[]> {
  return withCartLock(() => {
    // Always read the LATEST localStorage value inside the lock
    const localItems = readLocalCart();

    const existingIdx = localItems.findIndex((item) => item.product.id === productId);
    if (existingIdx > -1) {
      if (quantity <= 0) {
        localItems.splice(existingIdx, 1);
      } else {
        localItems[existingIdx].quantity = quantity;
      }
    } else if (quantity > 0 && productData) {
      localItems.push({
        id: `local-crt-${Date.now()}`,
        userId: userId || 'guest',
        productId,
        quantity,
        product: productData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    writeLocalCart(localItems);

    // Debounced DB sync — won't trigger re-reads
    if (userId) {
      debouncedDbSync(userId, productId, quantity);
    }

    return localItems;
  });
}

// 3. Remove Cart item
export async function removeCartItem(productId: string, userId?: string): Promise<CartItem[]> {
  return withCartLock(() => {
    let localItems = readLocalCart();
    localItems = localItems.filter((item) => item.product.id !== productId);
    writeLocalCart(localItems);

    if (userId) {
      fetch(`${getApiUrl()}/products/cart/${productId}?userId=${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      }).catch((e) => {
        console.error('Failed to delete cart item from DB in background:', e);
      });
    }

    return localItems;
  });
}

// 4. Clear Cart
export async function clearCart(userId?: string): Promise<void> {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('myseller_cart');
  }

  if (userId) {
    fetch(`${getApiUrl()}/products/cart?userId=${userId}`, {
      method: 'DELETE',
      credentials: 'include',
    }).catch((e) => {
      console.error('Failed to clear DB cart in background:', e);
    });
  }
}
