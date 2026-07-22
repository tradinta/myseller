'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import InfoModal from '@/components/InfoModal';
import { authClient } from '@/lib/auth-client';
import CartDrawer from '@/components/CartDrawer';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import TechnicalSpecs from '@/components/product/TechnicalSpecs';
import ReviewsSection from '@/components/product/ReviewsSection';
import RatingWizardModal from '@/components/product/RatingWizardModal';
import ChatModal from '@/components/ChatModal';
import styles from './page.module.css';

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const { cart, cartTotal, cartCount, syncItem } = useCart(userId);
  const { toggleWishlist, checkIsWishlisted } = useWishlist(userId);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [activeThumb, setActiveThumb] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState('Cloud White');
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [isRatingWizardOpen, setIsRatingWizardOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [infoModalConfig, setInfoModalConfig] = useState<{
    title: string;
    description: React.ReactNode;
    icon?: string;
    iconColorClass?: string;
  }>({ title: '', description: null, icon: '', iconColorClass: '' });

  const openInfoModal = (type: 'verified' | 'direct' | 'unverified-shop') => {
    if (type === 'direct') {
      setInfoModalConfig({
        title: 'Direct Deal Purchases',
        icon: 'ph-bold ph-handshake',
        iconColorClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-250 dark:border-amber-500/35',
        description: (
          <div className="space-y-3">
            <p>This review is marked as a <strong>Direct Deal</strong> because the buyer completed their purchase directly with the seller rather than through MySeller checkout.</p>
            <p>We allow any local customer to leave feedback to build community trust, but MySeller cannot confirm order payment receipt or item dispatch for outside deals.</p>
          </div>
        )
      });
    } else if (type === 'verified') {
      setInfoModalConfig({
        title: 'Verified Purchase',
        icon: 'ph-bold ph-seal-check',
        iconColorClass: 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-200 dark:border-brand-500/20',
        description: (
          <div className="space-y-3">
            <p>This review is marked as a <strong>Verified Purchase</strong> because the transaction was completed securely via MySeller checkouts.</p>
            <p>MySeller confirms that this customer purchased this specific listing from the seller, paid the list price, and the order transaction was processed successfully.</p>
          </div>
        )
      });
    } else if (type === 'unverified-shop') {
      setInfoModalConfig({
        title: 'Shop Verification Policy',
        icon: 'ph-bold ph-warning',
        iconColorClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-250 dark:border-amber-500/30',
        description: (
          <div className="space-y-3">
            <p>This shop is currently <strong>Unverified</strong> on MySeller.</p>
            <p>To establish a secure trading environment, verified shops complete verification of their business registration, inventory stock, and identity.</p>
            <p>For unverified shops, we strongly advise using MySeller\'s built-in escrow checkout system which protects your payment until you verify delivery.</p>
          </div>
        )
      });
    }
    setIsInfoModalOpen(true);
  };

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDarkMode(true);
    }
  }, []);

  useEffect(() => {
    async function getProductDetails() {
      if (!params || !params.id) return;
      const productId = params.id as string;
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        const res = await fetch(`${API_URL}/products/${productId}`);
        if (!res.ok) throw new Error('Product not found in database');
        const p = await res.json();
        const productPrice = Number(p.price) || 0.00;
        const productStock = Number(p.quantity) || 0;
        let defaultImg = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=150&q=80';
        const mainImg = p.media && p.media.length > 0 ? p.media[0] : defaultImg;
        // Set dynamic SEO Title (with // separator), product image favicon, & OpenGraph meta tags
        document.title = `${p.title} // KES ${productPrice.toLocaleString()} // MySeller`;
        
        // Dynamically set product photo as tab favicon
        let favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
        if (!favicon) {
          favicon = document.createElement('link');
          favicon.rel = 'shortcut icon';
          document.getElementsByTagName('head')[0].appendChild(favicon);
        }
        favicon.href = mainImg;

        // Meta Description
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.setAttribute('name', 'description');
          document.getElementsByTagName('head')[0].appendChild(metaDesc);
        }
        metaDesc.setAttribute('content', `${p.title} - KES ${productPrice.toLocaleString()}. ${p.description ? p.description.slice(0, 150) : 'Buy directly on MySeller with M-Pesa.'}`);

        // OpenGraph Image & Title
        let ogImg = document.querySelector('meta[property="og:image"]');
        if (!ogImg) {
          ogImg = document.createElement('meta');
          ogImg.setAttribute('property', 'og:image');
          document.getElementsByTagName('head')[0].appendChild(ogImg);
        }
        ogImg.setAttribute('content', mainImg);

        const isBuyable = p.isBuyable !== false && !p.isArchived && p.status !== 'Draft' && p.status !== 'Unpublished' && p.status !== 'Archived';


        setProduct({



          id: p.id,
          name: p.title,
          sku: p.sku,
          category: p.category,
          price: productPrice,
          comparePrice: p.comparePrice ? Number(p.comparePrice) : productPrice * 1.25,
          stock: productStock,
          status: p.status || (productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock'),
          isBuyable,
          rating: 4.8,
          reviewsCount: 128,
          image: mainImg,
          media: p.media && p.media.length > 0 ? p.media : [mainImg],
          description: p.description || 'No description available.',
          sellerName: p.organization?.name || 'Kyoto Ceramics Lab',
          sellerId: p.organization?.id || null,
          organization: p.organization
        });
        setMainImage(mainImg);
      } catch (err) {
        console.warn('Failed to fetch from API:', err);
      }
    }
    getProductDetails();
  }, [params?.id]);

  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} | MySeller`;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', product.description || `Buy ${product.name} on MySeller`);
    const mainImg = product.image || '';
    if (mainImg) {
      let linkIcon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
      if (!linkIcon) {
        linkIcon = document.createElement('link');
        linkIcon.rel = 'icon';
        document.head.appendChild(linkIcon);
      }
      linkIcon.href = mainImg;
    }
    async function recordView() {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        await fetch(`${API_URL}/products/${product.id}/view`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: userId || null, userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : '' })
        });
      } catch (err) {
        console.error('Failed to record product view:', err);
      }
    }
    recordView();
  }, [product, userId]);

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

  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);

  useEffect(() => {
    async function getReviewsAndRecommended() {
      if (!params || !params.id) return;
      const productId = params.id as string;
      setIsLoadingReviews(true);
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        
        // Fetch reviews
        const res = await fetch(`${API_URL}/products/${productId}/reviews?userId=${userId || ''}`);
        if (res.ok) {
          const data = await res.json();
          setReviews(data);
        }

        // Fetch real recommended products
        const prodRes = await fetch(`${API_URL}/products`);
        if (prodRes.ok) {
          const allProds = await prodRes.json();
          const filtered = allProds
            .filter((p: any) => p.id !== productId)
            .slice(0, 4)
            .map((p: any) => {
              const origPrice = Number(p.price) || 0;
              const defaultImg = p.media && p.media.length > 0 ? p.media[0] : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80';
              return {
                id: p.id,
                name: p.title,
                category: p.category,
                price: origPrice,
                comparePrice: p.comparePrice ? Number(p.comparePrice) : origPrice * 1.2,
                stock: p.quantity || 10,
                image: defaultImg,
                sellerName: p.organization?.name || 'Verified Merchant',
                rating: 4.8,
                reviewsCount: 24,
              };
            });
          setRecommendedProducts(filtered);
        }
      } catch (err) {
        console.warn('Failed to fetch reviews/recommended:', err);
      } finally {
        setIsLoadingReviews(false);
      }
    }
    getReviewsAndRecommended();
  }, [params?.id, userId]);

  const galleryImages = (product && product.media && product.media.length > 0) ? product.media : [product?.image || ''];


  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} cartItemCount={cartCount} setIsCartOpen={setIsCartOpen} />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-8">
        <div className="flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-500 font-medium tracking-wide mb-8">
          <Link href="/" className="hover:text-ink-dark dark:hover:text-gray-300 transition-colors">Storefront</Link>
          <span className="text-brand-500/50 font-mono">//</span>
          <span className="text-ink-dark dark:text-gray-100">{product?.name || 'Loading...'}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          {/* Gallery */}
          <div className="lg:col-span-7 flex flex-col md:flex-row gap-4 h-fit lg:sticky lg:top-24">
            <div className="flex md:flex-col gap-3 order-2 md:order-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0 w-full md:w-20 shrink-0">
              {product && galleryImages.map((src: string, idx: number) => (
                <button 
                  key={idx} 
                  onClick={() => { setMainImage(src); setActiveThumb(idx); }}
                  className={`w-16 h-20 md:w-full md:h-24 bg-[#F3F2EE] dark:bg-[#121413] rounded-sm overflow-hidden border-2 transition-all ${activeThumb === idx ? 'border-brand-500 dark:border-brand-400 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                >
                  <img src={src} alt="Thumb" className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" />
                </button>
              ))}
            </div>
            <div className="flex-1 order-1 md:order-2 bg-[#F3F2EE] dark:bg-[#121413] rounded-sm relative overflow-hidden aspect-[4/5] md:aspect-auto md:h-[650px] border border-gray-200/50 dark:border-dark-border flex items-center justify-center">
              {mainImage ? (
                <img src={mainImage} alt={product?.name} className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" />
              ) : (
                <div className="w-full h-full bg-gray-200 dark:bg-zinc-800 animate-pulse" />
              )}
            </div>
          </div>

          {/* Details */}
          <div className="lg:col-span-5 flex flex-col">
            {product && (
              <>
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="bg-brand-50 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400 px-1.5 py-0.5 rounded-xs text-[10px] font-medium border border-brand-200 dark:border-brand-500/30">Bestseller</span>
                    <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">{product.status}</span>
                  </div>
                  <h1 className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-1">{product.name}</h1>
                  <div className="flex items-center space-x-2.5 mb-3">
                    <Link href={`/seller/${product.organization?.slug || product.organization?.id || 'kyoto-04'}`} className="text-[12px] text-ink-base dark:text-gray-400 hover:text-brand-500 dark:hover:text-brand-400 transition-colors font-semibold">
                      Sold by {product.sellerName}
                    </Link>
                    {product.organization?.verified ? (
                      <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-brand-200 dark:border-brand-500/30 flex items-center shrink-0">
                        <i className="ph-fill ph-seal-check mr-1 text-[10px]"></i> Verified
                      </span>
                    ) : (
                      <button onClick={() => openInfoModal('unverified-shop')} className="text-[9px] bg-amber-50 text-amber-705 dark:bg-amber-500/20 px-1.5 py-0.5 rounded-xs font-bold border border-amber-250 hover:underline flex items-center shrink-0">
                        <i className="ph ph-warning-circle mr-1 text-[10px]"></i> Unverified
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-xl font-medium text-ink-dark dark:text-gray-100">Kes {product.price.toLocaleString('en-KE')}</span>
                </div>

                <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed mb-8">{product.description}</p>

                <div className="border-t border-gray-200 dark:border-dark-border pt-6 mb-8">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase">Finish / Color</span>
                      <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">{selectedColor}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {['Cloud White', 'Moss Green', 'Obsidian'].map((color, i) => (
                        <label key={color} className="relative cursor-pointer group">
                          <input type="radio" name="color" value={color} className="sr-only" checked={selectedColor === color} onChange={(e) => setSelectedColor(e.target.value)} />
                          <div className={`w-8 h-8 rounded-sm border-2 transition-all ${selectedColor === color ? 'border-brand-500' : 'border-transparent'} ${i === 0 ? 'bg-[#E8E6E1]' : i === 1 ? 'bg-[#8A9A86]' : 'bg-[#33312E]'}`} />
                        </label>
                      ))}
                    </div>
                  </div>

                  {product.isBuyable === false && (
                    <div className="p-3.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-900/50 rounded-sm text-[12.5px] text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-2 mb-4 animate-pop-in">
                      <i className="ph ph-warning-circle text-lg text-amber-600 dark:text-amber-400"></i>
                      <span>This item is currently offline / unavailable for purchase.</span>
                    </div>
                  )}

                  <div className="space-y-3 mt-8">
                    <div className="flex space-x-3">
                      <div className="flex items-center border border-gray-300 dark:border-dark-border rounded-sm bg-white dark:bg-[#1A1D1B] w-24 shrink-0">
                        <button className="w-8 h-10 flex items-center justify-center text-ink-muted" onClick={() => setQuantity(q => q > 1 ? q - 1 : 1)}><i className="ph ph-minus" /></button>
                        <span className="w-8 text-center font-mono">{quantity}</span>
                        <button className="w-8 h-10 flex items-center justify-center text-ink-muted" onClick={() => setQuantity(q => q < 99 ? q + 1 : 99)}><i className="ph ph-plus" /></button>
                      </div>
                      
                      <button 
                        disabled={isAddingToCart || isBuyingNow || product.isBuyable === false}
                        onClick={async () => {
                          setIsAddingToCart(true);
                          try { await syncItem(product.id, quantity, product); setIsCartOpen(true); } 
                          catch (err) { console.error(err); } 
                          finally { setIsAddingToCart(false); }
                        }}
                        className="flex-1 border border-brand-500 text-brand-500 font-medium text-[13px] rounded-sm hover:bg-brand-50 dark:hover:bg-brand-500/5 transition-all btn-press disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {product.isBuyable === false ? 'Unavailable' : (isAddingToCart ? 'Adding...' : 'Add to Cart')}
                      </button>

                      <button 
                        onClick={() => toggleWishlist(product.id, product)}
                        className={`w-12 h-10 border border-gray-300 dark:border-dark-border rounded-sm flex items-center justify-center transition-colors ${checkIsWishlisted(product.id) ? 'text-red-500' : 'text-ink-base'}`}
                      >
                        <i className={`text-lg ${checkIsWishlisted(product.id) ? 'ph-fill ph-heart' : 'ph ph-heart'}`} />
                      </button>
                    </div>

                    <button 
                      disabled={isBuyingNow || isAddingToCart || product.isBuyable === false}
                      onClick={async () => {
                        setIsBuyingNow(true);
                        try { await syncItem(product.id, quantity, product); router.push('/checkout'); } 
                        catch (err) { console.error(err); setIsBuyingNow(false); }
                      }}
                      className="w-full bg-brand-500 text-white font-semibold text-[13px] py-3 rounded-sm hover:bg-brand-600 transition-all btn-press disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {product.isBuyable === false ? 'Item Offline' : (isBuyingNow ? 'Preparing Checkout...' : 'Buy Now')}
                    </button>

                    <button 
                      onClick={() => {
                        if (!userId) {
                          router.push('/login?redirect=' + encodeURIComponent(window.location.pathname));
                        } else {
                          setIsChatOpen(true);
                        }
                      }}
                      className="w-full border border-gray-300 dark:border-dark-border text-ink-base dark:text-gray-305 font-semibold text-[13px] py-3 rounded-sm hover:bg-gray-50 dark:hover:bg-brand-500/5 transition-all btn-press mt-2"
                    >
                      Message Seller
                    </button>
                  </div>
                </div>

                <TechnicalSpecs product={product} />
              </>
            )}
          </div>
        </div>

        <div className="h-px w-full bg-gray-200 dark:bg-dark-border my-16" />

        <ReviewsSection 
          reviews={reviews} 
          userId={userId} 
          onOpenRatingWizard={() => setIsRatingWizardOpen(true)} 
          onReviewsChange={(updated) => setReviews(updated)}
          isStoreVerified={product?.organization?.verified === true}
          isLoading={isLoadingReviews}
        />

        <div className="h-px w-full bg-gray-200 dark:bg-dark-border my-16" />

        {recommendedProducts.length > 0 && (
          <div className="mb-8">
            <h3 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-6">Complementary Objects & Recommendations</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {recommendedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}

      </main>

      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        cart={cart} 
        cartTotal={cartTotal}
        updateCartQuantity={(pId, d) => {
          const item = cart.find(i => i.product.id === pId);
          if (item) syncItem(pId, item.quantity + d, item.product);
        }}
        onCheckout={() => { setIsCartOpen(false); router.push('/checkout'); }}
      />

      <InfoModal 
        isOpen={isInfoModalOpen} 
        onClose={() => setIsInfoModalOpen(false)} 
        title={infoModalConfig.title} 
        description={infoModalConfig.description} 
        icon={infoModalConfig.icon} 
        iconColorClass={infoModalConfig.iconColorClass} 
      />

      <RatingWizardModal 
        isOpen={isRatingWizardOpen} 
        onClose={() => setIsRatingWizardOpen(false)} 
        productId={product?.id || ''} 
        userId={userId} 
        onReviewSubmitted={(newReview) => setReviews(prev => [newReview, ...prev])} 
      />

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        organizationId={product?.sellerId || ''}
        sellerName={product?.sellerName || ''}
      />

      <Footer />
    </div>
  );
}
