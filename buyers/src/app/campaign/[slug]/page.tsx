'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';

export default function CampaignLandingPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [campaign, setCampaign] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const { cart, cartTotal, cartCount, syncItem, removeItem } = useCart(userId);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    async function loadCampaignData() {
      setLoading(true);
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
        
        const res = await fetch(`${cleanUrl}/marketing/global-campaigns`);
        if (res.ok) {
          const campaigns = await res.json();
          const match = campaigns.find((c: any) => c.slug === slug || c.id === slug);
          if (match) {
            setCampaign(match);
            
            // Fetch campaign products
            const prodRes = await fetch(`${cleanUrl}/marketing/global-campaigns/${match.id}/products`);
            if (prodRes.ok) {
              const prodData = await prodRes.json();
              setProducts(prodData);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load campaign landing data:', err);
      } finally {
        setLoading(false);
      }
    }

    if (slug) loadCampaignData();
  }, [slug]);

  const handleAddToCart = async (p: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const productItem = {
      id: p.productId || p.id,
      name: p.title,
      price: p.campaignPrice || p.originalPrice,
      comparePrice: p.originalPrice,
      image: p.image || 'https://placehold.co/400x400',
      stock: p.stock || 10,
      sellerName: p.sellerName || 'Verified Merchant'
    };
    const existing = cart.find(item => item.product.id === productItem.id);
    const currentQty = existing ? existing.quantity : 0;
    await syncItem(productItem.id, currentQty + 1, productItem as any);
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col">
      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={() => setIsDarkMode(!isDarkMode)} 
        cartItemCount={cartCount} 
        setIsCartOpen={setIsCartOpen} 
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-6 py-6 space-y-8">
        
        {/* Campaign Hero Banner */}
        <div className="relative w-full h-[280px] md:h-[340px] rounded-sm overflow-hidden border border-gray-200 dark:border-dark-border bg-ink-dark text-white flex flex-col justify-center p-8 md:p-12 shadow-dense">
          {campaign?.bannerUrl && (
            <img src={campaign.bannerUrl} alt={campaign.name} className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-overlay" />
          )}
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-red-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-xs">
                Official Special Sale
              </span>
              {campaign?.reqCondition && (
                <span className="text-[11px] font-mono text-gray-300 border border-white/20 px-2 py-0.5 rounded-xs">
                  {campaign.reqCondition}
                </span>
              )}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">{campaign?.name || 'Special Sale Event'}</h1>
            <p className="text-[13px] text-gray-300 max-w-xl">{campaign?.description || 'Exclusive merchant-funded deals available for a limited time.'}</p>
          </div>
        </div>

        {/* Product Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-gray-200 dark:border-dark-border pb-3">
            <h2 className="text-base font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wider">
              Participating Products ({products.length})
            </h2>
            <span className="text-[11px] font-mono text-ink-muted">Verified Merchants</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-ink-muted font-mono">Loading campaign deals...</div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
              <p className="text-ink-muted">No products currently listed in this campaign.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {products.map((p) => (
                <div key={p.id} className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden flex flex-col group hover:border-brand-500 transition-all shadow-sm">
                  {/* Badge */}
                  <div className="relative h-44 bg-[#F3F2EE] dark:bg-[#121413] p-3 flex items-center justify-center">
                    <span className="absolute top-2 left-2 bg-red-500 text-white font-bold text-[10px] px-1.5 py-0.5 rounded-xs shadow-xs z-10">
                      -{p.discountPercent.toFixed(0)}%
                    </span>
                    <img src={p.image || 'https://placehold.co/400x400'} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>

                  {/* Details */}
                  <div className="p-3 flex flex-col flex-1 justify-between space-y-2">
                    <div>
                      <span className="text-[10px] text-ink-muted block truncate font-mono">{p.sellerName}</span>
                      <h4 className="font-semibold text-[12px] text-ink-dark dark:text-gray-200 line-clamp-2 leading-tight mt-0.5">{p.title}</h4>
                    </div>

                    <div className="pt-2 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
                      <div>
                        <span className="text-[14px] font-mono font-bold text-red-600 dark:text-red-400">KES {p.campaignPrice.toFixed(2)}</span>
                        <span className="text-[10px] font-mono text-ink-muted line-through block">KES {p.originalPrice.toFixed(2)}</span>
                      </div>
                      <button 
                        onClick={(e) => handleAddToCart(p, e)}
                        className="bg-ink-dark dark:bg-gray-100 text-white dark:text-ink-dark w-8 h-8 rounded-xs flex items-center justify-center hover:bg-brand-500 transition-colors"
                        title="Add to Cart"
                      >
                        <i className="ph ph-shopping-bag"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      <Footer />

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        cartTotal={cartTotal}
        updateCartQuantity={async (id, delta) => {
          const item = cart.find(i => i.product.id === id);
          if (item) await syncItem(id, item.quantity + delta, item.product);
        }}
        onCheckout={() => {
          setIsCartOpen(false);
          router.push('/checkout');
        }}
      />
    </div>
  );
}
