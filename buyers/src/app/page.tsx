'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import HeroCarousel from '@/components/HeroCarousel';
import CategoryGrid from '@/components/CategoryGrid';
import TrendingBento from '@/components/TrendingBento';
import FlashSale from '@/components/FlashSale';
import Sidebar, { KENYA_COUNTIES_ALL } from '@/components/Sidebar';

import ProductGrid from '@/components/ProductGrid';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import MpesaModal from '@/components/MpesaModal';
import { Product, CartItem } from '@/types';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';

export default function MarketplacePage() {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [priceRange, setPriceRange] = useState(500000);
  const [selectedCounty, setSelectedCounty] = useState('All Locations');
  const [mobileCountyQuery, setMobileCountyQuery] = useState('');
  const [verifiedStoresOnly, setVerifiedStoresOnly] = useState(false);
  const [loading, setLoading] = useState(true);




  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const { cart, cartTotal, cartCount, syncItem, removeItem, clearCart } = useCart(userId);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'idle' | 'sending' | 'prompt' | 'success'>('idle');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Initialize theme
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDark = localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
      setIsDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
    }
  };

  // Load products from API with fallback
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        const res = await fetch(`${API_URL}/products`);
        if (!res.ok) {
          throw new Error('Failed to fetch products');
        }
        const data = await res.json();
        
        const mappedProducts: Product[] = data.map((p: any) => {
          const productPrice = Number(p.price) || 0.00;
          const productStock = Number(p.quantity) || 0;
          
          let defaultImg = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=150&q=80';
          const cat = p.category?.toLowerCase() || '';
          if (cat.includes('living') || cat.includes('home')) {
            defaultImg = 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=150&q=80';
          } else if (cat.includes('electro')) {
            defaultImg = 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=150&q=80';
          } else if (cat.includes('cloth') || cat.includes('wear') || cat.includes('fashion')) {
            defaultImg = 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=150&q=80';
          } else if (cat.includes('kitchen')) {
            defaultImg = 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=150&q=80';
          } else if (cat.includes('furniture')) {
            defaultImg = 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=150&q=80';
          }

          const idNum = p.id ? p.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 42;
          const rating = parseFloat((4.0 + (idNum % 10) / 10).toFixed(1));
          const reviewsCount = (idNum % 200) + 12;

          return {
            id: p.id,
            name: p.title,
            sku: p.sku,
            category: p.category,
            price: productPrice,
            comparePrice: p.comparePrice ? Number(p.comparePrice) : productPrice * 1.25,
            stock: productStock,
            status: productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock',
            location: 'Kyoto JP',
            rating,
            reviewsCount,
            image: p.media && p.media.length > 0 ? p.media[0] : defaultImg,
            condition: 'New',
            isFlashSale: idNum % 5 === 0,
            isNewArrival: idNum % 3 === 0,
            sellerName: p.organization?.name || 'Kyoto Ceramics Lab',
            sellerSlug: p.organization?.slug || null,
            sellerId: p.organization?.id || null
          };
        });

        setProducts(mappedProducts);
        
        const uniqueCats = Array.from(new Set(mappedProducts.map((p: any) => p.category))) as string[];
        setCategories(['All', ...uniqueCats]);
      } catch (err) {
        console.error('Error fetching storefront products:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
    window.addEventListener('storage', fetchProducts);
    return () => window.removeEventListener('storage', fetchProducts);
  }, []);

  // Track selected category changes (filter page views)
  useEffect(() => {
    if (!selectedCategory || selectedCategory === 'All') return;
    
    const nameToSlug: Record<string, string> = {
      'Clothes': 'apparel',
      'Phones': 'phones',
      'TVs': 'tvs',
      'Sound Systems': 'sound_systems',
      'Laptops': 'laptops',
      'Household Items': 'home',
      'Vehicles': 'vehicles',
      'Other Electronics': 'other_electronics',
      'Foodstuffs & Groceries': 'foodstuffs',
      'Automotive & Parts': 'automotive',
      'Beauty & Cosmetics': 'beauty',
      'Agriculture & Farming': 'agriculture',
      'Construction & Hardware': 'construction',
      'Digital Goods & Ebooks': 'digital',
    };
    
    const slug = nameToSlug[selectedCategory] || selectedCategory.toLowerCase();

    async function trackView() {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        
        await fetch(`${API_URL}/products/track-category-view`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            category: slug,
            userId: userId || undefined,
            userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined
          })
        });
      } catch (e) {
        console.warn('Backend category view tracker failed:', e);
      }
    }
    
    trackView();

    try {
      const stored = localStorage.getItem('myseller_category_views');
      const views = stored ? JSON.parse(stored) : {};
      views[slug] = (views[slug] || 0) + 1;
      localStorage.setItem('myseller_category_views', JSON.stringify(views));
    } catch (e) {}
  }, [selectedCategory, userId]);

  // Filter & sort products (Push Out-of-Stock items to the bottom)
  const filteredProducts = products
    .filter(p => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (inStockOnly && p.stock === 0) return false;
      if (p.price > priceRange) return false;
      if (selectedCounty !== 'All Locations') {
        const pLoc = (p.location || '').toLowerCase();
        const countySlug = selectedCounty.toLowerCase();
        if (!pLoc.includes(countySlug) && !countySlug.includes(pLoc)) return false;
      }
      if (verifiedStoresOnly && p.sellerName === 'Kyoto Ceramics Lab') return false;
      return true;
    })
    .sort((a, b) => {
      const aOut = a.stock === 0 || a.status === 'Out of Stock';
      const bOut = b.stock === 0 || b.status === 'Out of Stock';
      if (aOut && !bOut) return 1;  // Demote out-of-stock to bottom
      if (!aOut && bOut) return -1; // Keep in-stock at top
      return 0;
    });



  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const existing = cart.find(item => item.product.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    await syncItem(product.id, currentQty + 1, product);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = async (id: string, delta: number) => {
    const existing = cart.find(item => item.product.id === id);
    if (existing) {
      await syncItem(id, existing.quantity + delta, existing.product);
    }
  };

  const handleRemoveItem = async (id: string) => {
    await removeItem(id);
  };

  const handleCheckout = () => {
    setIsCartOpen(false);
    router.push('/checkout');
  };

  const handleMpesaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutStep('sending');
    setTimeout(() => setCheckoutStep('prompt'), 2000);
  };

  const handleSimulatePin = () => {
    setCheckoutStep('success');
    setTimeout(async () => {
      await clearCart();
      setIsMpesaModalOpen(false);
      setCheckoutStep('idle');
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme} 
        cartItemCount={cartCount} 
        setIsCartOpen={setIsCartOpen} 
      />

      <main className="flex-1 w-full flex flex-col transition-colors duration-300">
        <HeroCarousel />
        
        <CategoryGrid onSelectCategory={setSelectedCategory} />

        <TrendingBento onSelectCategory={setSelectedCategory} />
        
        <FlashSale />

        {/* Main Grid area with Sidebar */}
        <div id="catalog-grid" className="max-w-[1600px] w-full mx-auto px-6 py-6 flex flex-col md:flex-row gap-8">
          <div className="hidden md:block">
            <Sidebar 
              categories={categories}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              inStockOnly={inStockOnly}
              setInStockOnly={setInStockOnly}
              selectedCounty={selectedCounty}
              setSelectedCounty={setSelectedCounty}
              verifiedStoresOnly={verifiedStoresOnly}
              setVerifiedStoresOnly={setVerifiedStoresOnly}
            />
          </div>

          <div className="flex-1 flex flex-col min-w-0">
            {/* Mobile Categories Scrolling Pill Bar */}
            <div className="md:hidden flex items-center space-x-2 overflow-x-auto pb-4 px-1 select-none scrollbar-none mb-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <button 
                onClick={() => setIsFilterDrawerOpen(true)}
                className="flex items-center space-x-1.5 shrink-0 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-3 py-1.5 rounded-xs text-[12px] font-medium text-ink-dark dark:text-gray-200 shadow-sm btn-press"
              >
                <i className="ph ph-sliders-horizontal text-[13px]"></i>
                <span>Filters</span>
                {(inStockOnly || priceRange < 500000) && (
                  <span className="w-1.5 h-1.5 bg-brand-500 rounded-full"></span>
                )}
              </button>
              
              <div className="h-4 w-px bg-gray-200 dark:bg-dark-border shrink-0"></div>

              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 px-4 py-1.5 rounded-xs text-[12px] font-medium transition-colors btn-press ${
                    selectedCategory === cat
                      ? 'bg-ink-dark dark:bg-gray-100 text-white dark:text-dark-bg'
                      : 'bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                  }`}
                >
                  {cat === 'All' ? 'All Items' : cat}
                </button>
              ))}
            </div>


            <ProductGrid 
              products={filteredProducts}
              inStockOnly={inStockOnly}
              setInStockOnly={setInStockOnly}
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              handleAddToCart={handleAddToCart}
              loading={loading}
            />
          </div>
        </div>
      </main>

      <Footer />

      {/* Mobile Filter Bottom Sheet */}
      {isFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex items-end justify-center">
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes slideUp {
              from { transform: translateY(100%); }
              to { transform: translateY(0); }
            }
            .animate-slide-up {
              animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
          `}} />
          {/* Backdrop */}
          <div 
            onClick={() => setIsFilterDrawerOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
          ></div>
          
          {/* Sheet */}
          <div className="relative w-full bg-white dark:bg-dark-card rounded-t-xl border-t border-gray-200 dark:border-dark-border p-6 shadow-2xl flex flex-col space-y-6 max-h-[85vh] overflow-y-auto animate-slide-up z-10">
            {/* Pull bar indicator */}
            <div className="w-12 h-1 bg-gray-200 dark:bg-[#282D29] rounded-full mx-auto -mt-2 mb-2"></div>
            
            <div className="flex justify-between items-center pb-2 border-b border-gray-100 dark:border-[#282D29]">
              <h3 className="text-[13px] font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wider">Catalog Filters</h3>
              <button 
                onClick={() => setIsFilterDrawerOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 dark:bg-[#1A1D1B] flex items-center justify-center text-ink-muted hover:text-ink-dark"
              >
                <i className="ph ph-x text-sm"></i>
              </button>
            </div>

            {/* Categories Section */}
            <div>
              <h4 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2">Product Categories</h4>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-xs text-[11px] font-medium transition-colors ${
                      selectedCategory === cat
                        ? 'bg-brand-500 text-white font-bold'
                        : 'bg-gray-100 dark:bg-[#1A1D1B] text-ink-base dark:text-gray-400 hover:text-ink-dark'
                    }`}
                  >
                    {cat === 'All' ? 'All Items' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Kenya 47 County Autocomplete Filter */}
            <div>
              <h4 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center">
                  <i className="ph ph-map-pin text-brand-500 mr-1 text-xs"></i> Kenya County
                </span>
                {selectedCounty !== 'All Locations' && (
                  <span 
                    onClick={() => setSelectedCounty('All Locations')}
                    className="text-[10px] text-brand-500 font-normal cursor-pointer hover:underline"
                  >
                    Reset
                  </span>
                )}
              </h4>
              <input
                type="text"
                placeholder="Type county (e.g. Nairobi, Kisumu...)"
                value={mobileCountyQuery}
                onChange={(e) => setMobileCountyQuery(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500 mb-2"
              />
              <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                {KENYA_COUNTIES_ALL.filter(c => c.toLowerCase().includes(mobileCountyQuery.toLowerCase())).map(county => (
                  <button
                    key={county}
                    onClick={() => setSelectedCounty(county)}
                    className={`px-2 py-0.5 rounded-xs text-[11px] transition-colors border ${
                      selectedCounty === county
                        ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500 font-bold'
                        : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                    }`}
                  >
                    {county}
                  </button>
                ))}
              </div>
            </div>

            {/* Merchant & Availability section */}
            <div>
              <h4 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Merchant & Stock</h4>
              <div className="flex flex-col space-y-2.5">
                <label className="flex items-center space-x-2.5 group cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded-xs border-gray-300 text-brand-500 focus:ring-brand-500 cursor-pointer"
                    checked={inStockOnly} 
                    onChange={(e) => setInStockOnly(e.target.checked)} 
                  />
                  <span className="text-[12px] text-ink-base dark:text-gray-400">In Stock only</span>
                </label>
                <label className="flex items-center space-x-2.5 group cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded-xs border-gray-300 text-brand-500 focus:ring-brand-500 cursor-pointer"
                    checked={verifiedStoresOnly} 
                    onChange={(e) => setVerifiedStoresOnly(e.target.checked)} 
                  />
                  <span className="text-[12px] text-brand-600 dark:text-brand-400 font-medium flex items-center">
                    <i className="ph ph-seal-check mr-1"></i> Verified Stores Only
                  </span>
                </label>
              </div>
            </div>

            {/* Price section */}
            <div>
              <h4 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Price Range (KES)</h4>
              <input 
                type="range" 
                min="0" 
                max="500000" 
                step="5000"
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full h-1 bg-gray-200 dark:bg-dark-border rounded-lg appearance-none cursor-pointer accent-brand-500" 
              />
              <div className="flex justify-between text-[11px] font-mono text-ink-muted mt-2">
                <span>KES 0</span>
                <span className="text-brand-500 font-bold">KES {priceRange.toLocaleString()}</span>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex gap-4 pt-4 border-t border-gray-100 dark:border-dark-border">
              <button 
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedCounty('All Locations');
                  setInStockOnly(false);
                  setVerifiedStoresOnly(false);
                  setPriceRange(500000);
                  setIsFilterDrawerOpen(false);
                }}
                className="flex-1 bg-gray-100 hover:bg-gray-200 dark:bg-[#1A1D1B] dark:hover:bg-[#282D29] text-ink-dark dark:text-gray-100 py-2.5 rounded-sm text-[12px] font-medium transition-colors"
              >
                Reset
              </button>
              <button 
                onClick={() => setIsFilterDrawerOpen(false)}
                className="flex-1 bg-brand-500 hover:bg-brand-600 text-white py-2.5 rounded-sm text-[12px] font-medium transition-colors"
              >
                Apply Filters
              </button>
            </div>

          </div>
        </div>
      )}

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        cartTotal={cartTotal}
        updateCartQuantity={handleUpdateQuantity}
        onCheckout={handleCheckout}
      />

      <MpesaModal 
        showMpesaModal={isMpesaModalOpen}
        setShowMpesaModal={setIsMpesaModalOpen}
        checkoutStep={checkoutStep}
        setCheckoutStep={setCheckoutStep}
        mpesaPhone={mpesaPhone}
        setMpesaPhone={setMpesaPhone}
        cartTotal={cartTotal}
        handleMpesaSubmit={handleMpesaSubmit}
        handleSimulatePin={handleSimulatePin}
      />
    </div>
  );
}
