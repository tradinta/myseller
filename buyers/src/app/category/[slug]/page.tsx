'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import MpesaModal from '@/components/MpesaModal';
import { Product, CartItem } from '@/types';
import Link from 'next/link';
import sidebarStyles from '@/components/Sidebar.module.css';
import ProductCard from '@/components/ProductCard';
import { useCart } from '@/hooks/useCart';
import { authClient } from '@/lib/auth-client';

const CATEGORY_DEFINITIONS: Record<string, {
  name: string;
  description: string;
  subcategories: string[];
  customFilters: Array<{
    key: string;
    label: string;
    options: string[];
  }>;
}> = {
  apparel: {
    name: 'Clothes',
    description: 'Premium everyday wear, functional outerwear, and precision footwear designed with high-quality fabrics.',
    subcategories: ['Shirts', 'Pants', 'Shoes', 'Dresses', 'Jackets', 'Activewear'],
    customFilters: [
      { key: 'gender', label: 'Gender', options: ['Unisex', 'Mens', 'Womens', 'Kids'] },
      { key: 'material', label: 'Material', options: ['Cotton', 'Linen', 'Polyester', 'Denim'] }
    ]
  },
  phones: {
    name: 'Phones',
    description: 'State of the art mobile hardware, unlocked smartphones, feature devices, and essential mobile accessories.',
    subcategories: ['Smartphones', 'Refurbished Phones', 'Feature Phones', 'Phone Accessories'],
    customFilters: [
      { key: 'brand', label: 'Brand', options: ['Apple', 'Samsung', 'Xiaomi', 'TECNO', 'Infinix'] },
      { key: 'storage', label: 'Storage', options: ['32 GB', '64 GB', '128 GB', '256 GB', '512 GB'] },
      { key: 'ram', label: 'RAM', options: ['4 GB', '6 GB', '8 GB', '12 GB'] }
    ]
  },
  tvs: {
    name: 'TVs & Displays',
    description: 'High-resolution television displays, smart OLED panels, home cinema projectors, and mount kits.',
    subcategories: ['Smart TVs', 'Digital TVs', 'Projectors', 'TV Mounts'],
    customFilters: [
      { key: 'brand', label: 'Brand', options: ['Samsung', 'LG', 'Sony', 'Hisense', 'TCL'] },
      { key: 'screenSize', label: 'Screen Size', options: ['32 inches', '43 inches', '50 inches', '55 inches', '65 inches'] }
    ]
  },
  sound_systems: {
    name: 'Sound Systems',
    description: 'Acoustic soundbars, wireless bluetooth speakers, high-fidelity home theater subwoofers, and studio gear.',
    subcategories: ['Subwoofers', 'Soundbars', 'Bluetooth Speakers', 'Home Theaters'],
    customFilters: [
      { key: 'brand', label: 'Brand', options: ['Sony', 'JBL', 'Sayona', 'Ampex'] },
      { key: 'channels', label: 'Channels', options: ['2.1 Channel', '3.1 Channel', '5.1 Channel', 'Soundbar'] }
    ]
  },
  laptops: {
    name: 'Laptops',
    description: 'High-performance computers, portable ARM workhorses, desktop setups, and mechanical keyboards.',
    subcategories: ['MacBooks', 'Windows Laptops', 'Gaming Laptops', 'Desktop PCs'],
    customFilters: [
      { key: 'brand', label: 'Brand', options: ['HP', 'Dell', 'Lenovo', 'Apple', 'Asus'] },
      { key: 'ram', label: 'RAM', options: ['8 GB', '16 GB', '32 GB'] }
    ]
  },
  home: {
    name: 'Household',
    description: 'Premium home furniture, durable kitchenware, elegant ambient decor, and high-thread bedding.',
    subcategories: ['Furniture', 'Kitchenware', 'Home Decor', 'Bedding'],
    customFilters: [
      { key: 'material', label: 'Material', options: ['Mahogany', 'Oak', 'MDF', 'Velvet', 'Leather'] }
    ]
  },
  vehicles: {
    name: 'Vehicles',
    description: 'Premium passenger cars, high-performance SUVs, town commuter motorcycles, and bicycles.',
    subcategories: ['Sedans', 'SUVs', 'Motorcycles', 'Bicycles'],
    customFilters: [
      { key: 'make', label: 'Brand / Make', options: ['Toyota', 'Subaru', 'Honda', 'Nissan', 'Mazda'] }
    ]
  },
  foodstuffs: {
    name: 'Groceries',
    description: 'Premium organic produce, local pantry grains, fresh farm greens, and frozen foodstuffs.',
    subcategories: ['Grains', 'Cooking Oils', 'Fresh Vegetables', 'Packaged Foods'],
    customFilters: [
      { key: 'storageType', label: 'Storage Type', options: ['Ambient', 'Refrigerated', 'Frozen'] }
    ]
  },
  beauty: {
    name: 'Cosmetics',
    description: 'Dermatologist tested skincare, beauty makeup tools, signature fragrances, and hair products.',
    subcategories: ['Skin Care', 'Makeup', 'Fragrances', 'Hair Care'],
    customFilters: [
    ]
  }
};

const KENYA_COUNTIES_ALL = [

  'All Locations',
  'Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita Taveta',
  'Garissa', 'Wajir', 'Mandera', 'Marsabit', 'Isiolo', 'Meru',
  'Tharaka Nithi', 'Embu', 'Kitui', 'Machakos', 'Makueni', 'Nyandarua',
  'Nyeri', 'Kirinyaga', "Murang'a", 'Kiambu', 'Turkana', 'West Pokot',
  'Samburu', 'Trans Nzoia', 'Uasin Gishu', 'Elgeyo Marakwet', 'Nandi',
  'Baringo', 'Laikipia', 'Nakuru', 'Narok', 'Kajiado', 'Kericho',
  'Bomet', 'Kakamega', 'Vihiga', 'Bungoma', 'Busia', 'Siaya',
  'Kisumu', 'Homa Bay', 'Migori', 'Kisii', 'Nyamira', 'Nairobi'
];

export default function CategoryPage() {

  const params = useParams();
  const rawSlug = params.slug as string;
  const slug = decodeURIComponent(rawSlug);
  
  // Format the slug nicely for fallback headers
  const categoryName = slug
    .split('_')
    .join(' ')
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const activeDef = CATEGORY_DEFINITIONS[slug.toLowerCase()] || {
    name: categoryName,
    description: `Browse our premium catalog of ${categoryName} objects. High-quality products selected for functional durability.`,
    subcategories: [],
    customFilters: []
  };

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'idle' | 'sending' | 'prompt' | 'success'>('idle');
  const [mpesaPhone, setMpesaPhone] = useState('');

  // Session & Cart synchronization
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const { cart, cartTotal, cartCount, syncItem } = useCart(userId);

  // Products & Filter States
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [selectedSpecifics, setSelectedSpecifics] = useState<Record<string, string>>({});
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedCounty, setSelectedCounty] = useState('All Locations');
  const [countyQuery, setCountyQuery] = useState('');
  const [verifiedStoresOnly, setVerifiedStoresOnly] = useState(false);
  const [priceRange, setPriceRange] = useState(500000);
  const [sortBy, setSortBy] = useState('latest');


  // Initialize theme & Rich SEO Metadata (Google JSON-LD, Keywords, OpenGraph)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pageTitle = `${activeDef.name} Deals in Kenya // Best Prices // MySeller`;
      const description = `Shop top-rated ${activeDef.name} in Kenya on MySeller. ${activeDef.description} Fast M-Pesa delivery across Nairobi and all 47 Kenya counties.`;
      const keywords = `${activeDef.name} Kenya, buy ${activeDef.name} Nairobi, best ${activeDef.name} prices, ${activeDef.subcategories.join(', ')}, MySeller Kenya, M-Pesa online shopping`;

      document.title = pageTitle;

      // Meta Description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.getElementsByTagName('head')[0].appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', description);

      // Meta Keywords
      let metaKeywords = document.querySelector('meta[name="keywords"]');
      if (!metaKeywords) {
        metaKeywords = document.createElement('meta');
        metaKeywords.setAttribute('name', 'keywords');
        document.getElementsByTagName('head')[0].appendChild(metaKeywords);
      }
      metaKeywords.setAttribute('content', keywords);

      // OpenGraph Tags
      let ogTitle = document.querySelector('meta[property="og:title"]');
      if (!ogTitle) {
        ogTitle = document.createElement('meta');
        ogTitle.setAttribute('property', 'og:title');
        document.getElementsByTagName('head')[0].appendChild(ogTitle);
      }
      ogTitle.setAttribute('content', pageTitle);

      let ogDesc = document.querySelector('meta[property="og:description"]');
      if (!ogDesc) {
        ogDesc = document.createElement('meta');
        ogDesc.setAttribute('property', 'og:description');
        document.getElementsByTagName('head')[0].appendChild(ogDesc);
      }
      ogDesc.setAttribute('content', description);

      // JSON-LD Structured Data Schema for Google Search Indexing
      let schemaScript = document.getElementById('jsonld-category-schema');
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.id = 'jsonld-category-schema';
        schemaScript.setAttribute('type', 'application/ld+json');
        document.getElementsByTagName('head')[0].appendChild(schemaScript);
      }
      const schemaData = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": activeDef.name,
        "description": description,
        "url": window.location.href,
        "breadcrumb": {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://myseller.co.ke" },
            { "@type": "ListItem", "position": 2, "name": "Categories", "item": "https://myseller.co.ke/categories" },
            { "@type": "ListItem", "position": 3, "name": activeDef.name, "item": window.location.href }
          ]
        }
      };
      schemaScript.textContent = JSON.stringify(schemaData);

      const isDark = localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
      setIsDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [slug, activeDef.name, activeDef.description]);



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
          }
          
          const idNum = p.id ? p.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 42;
          const rating = parseFloat((4.0 + (idNum % 10) / 10).toFixed(1));
          const reviewsCount = (idNum % 200) + 12;

          return {
            id: p.id,
            name: p.title,
            sku: p.sku,
            category: p.category || '',
            price: productPrice,
            comparePrice: p.comparePrice ? Number(p.comparePrice) : productPrice * 1.25,
            stock: productStock,
            status: productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock',
            location: 'Kyoto JP',
            rating,
            reviewsCount,
            image: p.media && p.media.length > 0 ? p.media[0] : defaultImg,
            condition: 'New',
            categorySpecifics: p.categorySpecifics || {},
            sellerName: p.organization?.name || 'Kyoto Ceramics Lab',
            sellerSlug: p.organization?.slug || null,
            sellerId: p.organization?.id || null
          };
        });

        setProducts(mappedProducts);
      } catch (err) {
        console.error('Error fetching category products:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Save page view analytics
  useEffect(() => {
    if (!slug) return;

    // 1. Post to backend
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

    // 2. Increment in localStorage for quick client access
    try {
      const stored = localStorage.getItem('myseller_category_views');
      const views = stored ? JSON.parse(stored) : {};
      views[slug] = (views[slug] || 0) + 1;
      localStorage.setItem('myseller_category_views', JSON.stringify(views));
    } catch (e) {}
  }, [slug, userId]);

  const handleCheckout = () => {
    setIsCartOpen(false);
    setIsMpesaModalOpen(true);
    setCheckoutStep('idle');
  };

  const handleMpesaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutStep('sending');
    setTimeout(() => setCheckoutStep('prompt'), 2000);
  };

  const handleSimulatePin = () => {
    setCheckoutStep('success');
    setTimeout(() => {
      setIsMpesaModalOpen(false);
      setCheckoutStep('idle');
    }, 3000);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    const item = cart.find(i => i.product.id === id);
    if (item) {
      syncItem(id, item.quantity + delta);
    }
  };

  // Get current products belonging to this category with normalized alias matching
  const categoryProducts = products.filter(p => {
    const normP = (p.category || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const normSlug = (slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    
    if (normP === normSlug) return true;
    if (normP.length > 2 && normSlug.length > 2 && (normP.includes(normSlug) || normSlug.includes(normP))) return true;

    // Custom Aliases
    if (normSlug.includes('sound') || normSlug.includes('audio') || normSlug === 'soundsystems') {
      if (normP.includes('sound') || normP.includes('audio') || normP.includes('speaker') || normP.includes('subwoofer') || normP.includes('electro')) return true;
    }
    if (normSlug.includes('phone')) {
      if (normP.includes('phone') || normP.includes('mobile') || normP.includes('electro')) return true;
    }
    if (normSlug.includes('laptop')) {
      if (normP.includes('laptop') || normP.includes('computer') || normP.includes('pc') || normP.includes('electro')) return true;
    }
    if (normSlug.includes('tv')) {
      if (normP.includes('tv') || normP.includes('display') || normP.includes('screen') || normP.includes('electro')) return true;
    }
    if (normSlug.includes('cloth') || normSlug === 'apparel') {
      if (normP.includes('cloth') || normP.includes('wear') || normP.includes('fashion') || normP.includes('apparel')) return true;
    }
    if (normSlug.includes('home') || normSlug === 'household') {
      if (normP.includes('home') || normP.includes('house') || normP.includes('furniture') || normP.includes('kitchen') || normP.includes('decor')) return true;
    }

    return false;
  });


  // Filter products by subcategory, custom specifics, stock, price, county, and store verification
  const filteredProducts = categoryProducts.filter(p => {
    // Stock filter
    if (inStockOnly && p.stock <= 0) return false;
    
    // Price limit
    if (p.price > priceRange) return false;

    // Kenya County location filter
    if (selectedCounty !== 'All Locations') {
      const pLoc = (p.location || '').toLowerCase();
      const countySlug = selectedCounty.toLowerCase();
      if (!pLoc.includes(countySlug) && !countySlug.includes(pLoc)) return false;
    }

    // Verified store filter
    if (verifiedStoresOnly && p.sellerName === 'Kyoto Ceramics Lab') return false;
    
    // Subcategory filter
    if (selectedSubcategory !== 'All') {
      const pSub = p.categorySpecifics?.subcategory || '';
      if (pSub.toLowerCase() !== selectedSubcategory.toLowerCase()) return false;
    }
    
    // Custom specifics filter
    for (const [key, val] of Object.entries(selectedSpecifics)) {
      if (val) {
        const pVal = p.categorySpecifics?.[key] || '';
        if (pVal.toLowerCase() !== val.toLowerCase()) return false;
      }
    }
    
    return true;
  });


  // Sort filtered products (Push Out-of-Stock items to the bottom)
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aOut = a.stock === 0 || a.status === 'Out of Stock';
    const bOut = b.stock === 0 || b.status === 'Out of Stock';
    if (aOut && !bOut) return 1;  // Demote out-of-stock to bottom
    if (!aOut && bOut) return -1; // Keep in-stock at top

    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    return 0; // Default latest addition
  });


  return (
    <div className="min-h-screen bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col transition-colors duration-300">
      <Header 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme} 
        cartItemCount={cartCount} 
        setIsCartOpen={setIsCartOpen} 
      />

      <main className="flex-1 w-full flex flex-col transition-colors duration-300">
        
        {/* Category Header */}
        <div className="bg-surface-card dark:bg-dark-card border-b border-gray-200 dark:border-dark-border py-8">
            <div className="max-w-[1600px] w-full mx-auto px-6">
                
                {/* Structural Breadcrumbs */}
                <div className="flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-500 font-medium tracking-wide mb-4">
                    <Link href="/" className="hover:text-ink-dark dark:hover:text-gray-300 transition-colors">Storefront</Link>
                    <span className="text-brand-500/50 font-mono">//</span>
                    <span className="text-brand-600 dark:text-brand-400 capitalize">{activeDef.name}</span>
                </div>

                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="max-w-2xl">
                        <h1 className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-3 capitalize">{activeDef.name}</h1>
                        <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed">
                            {activeDef.description}
                        </p>
                    </div>
                    
                    {/* Meta Stats */}
                    <div className="flex items-center space-x-4 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm p-3 shadow-sm shrink-0">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-0.5">Active Items</span>
                            <span className="font-mono text-lg text-ink-dark dark:text-gray-100 leading-none">{categoryProducts.length}</span>
                        </div>
                        <div className="h-8 w-px bg-gray-200 dark:bg-dark-border"></div>
                        <div className="flex flex-col">
                            <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-0.5">Newest Item</span>
                            <span className="font-mono text-[12px] text-ink-dark dark:text-gray-250 mt-1 truncate max-w-[125px]">
                              {categoryProducts[0]?.name || 'N/A'}
                            </span>
                        </div>
                    </div>

                </div>
            </div>
        </div>

        {/* Main Content Matrix */}
        <div className="max-w-[1600px] w-full mx-auto px-6 py-6 flex flex-col md:flex-row gap-8">
            
            {/* Dense Sidebar Filters */}
            <aside className="hidden md:flex w-56 shrink-0 flex-col space-y-6">
                
                {/* Subcategories */}
                {activeDef.subcategories.length > 0 && (
                  <div>
                      <h3 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2">Subcategory</h3>
                      <div className="flex flex-col space-y-1 -mx-2">
                          <button
                            onClick={() => setSelectedSubcategory('All')}
                            className={`text-left text-[12px] px-2 py-1.5 rounded-xs transition-colors mx-2 ${
                              selectedSubcategory === 'All'
                                ? 'text-ink-dark dark:text-gray-200 font-semibold bg-gray-100 dark:bg-[#1A1D1B]'
                                : 'text-ink-base dark:text-gray-400 hover:text-ink-dark hover:bg-gray-50 dark:hover:bg-dark-hover'
                            }`}
                          >
                            All {activeDef.name}
                          </button>
                          {activeDef.subcategories.map(sub => (
                            <button
                              key={sub}
                              onClick={() => setSelectedSubcategory(sub)}
                              className={`text-left text-[12px] px-2 py-1.5 rounded-xs transition-colors flex justify-between mx-2 ${
                                selectedSubcategory === sub
                                  ? 'text-ink-dark dark:text-gray-200 font-semibold bg-gray-100 dark:bg-[#1A1D1B]'
                                  : 'text-ink-base dark:text-gray-400 hover:text-ink-dark hover:bg-gray-50 dark:hover:bg-dark-hover'
                              }`}
                            >
                              {sub}
                            </button>
                          ))}
                      </div>
                  </div>
                )}

                {/* Custom specifics filters */}
                {activeDef.customFilters.map(filter => (
                  <div key={filter.key} className="pt-4 border-t border-gray-200 dark:border-dark-border">
                      <h3 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2">{filter.label}</h3>
                      <div className="flex flex-col space-y-1 -mx-2">
                          <button
                            onClick={() => {
                              setSelectedSpecifics(prev => {
                                const next = { ...prev };
                                delete next[filter.key];
                                return next;
                              });
                            }}
                            className={`text-left text-[12px] px-2 py-1.5 rounded-xs transition-colors mx-2 ${
                              !selectedSpecifics[filter.key]
                                ? 'text-ink-dark dark:text-gray-200 font-semibold bg-gray-100 dark:bg-[#1A1D1B]'
                                : 'text-ink-base dark:text-gray-400 hover:text-ink-dark hover:bg-gray-50 dark:hover:bg-dark-hover'
                            }`}
                          >
                            All {filter.label}
                          </button>
                          {filter.options.map(opt => (
                            <button
                              key={opt}
                              onClick={() => {
                                setSelectedSpecifics(prev => ({
                                  ...prev,
                                  [filter.key]: opt
                                }));
                              }}
                              className={`text-left text-[12px] px-2 py-1.5 rounded-xs transition-colors mx-2 ${
                                selectedSpecifics[filter.key] === opt
                                  ? 'text-ink-dark dark:text-gray-200 font-semibold bg-gray-100 dark:bg-[#1A1D1B]'
                                  : 'text-ink-base dark:text-gray-400 hover:text-ink-dark hover:bg-gray-50 dark:hover:bg-dark-hover'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                      </div>
                  </div>
                ))}

                {/* Kenya 47 County Autocomplete Location Filter */}
                <div className="pt-4 border-t border-gray-200 dark:border-dark-border">
                    <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-2 flex items-center justify-between">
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
                    </h3>

                    {/* Autocomplete Input */}
                    <div className="relative mb-2">
                      <input
                        type="text"
                        placeholder="Type county (e.g. Nairobi, Kisumu...)"
                        value={countyQuery}
                        onChange={(e) => setCountyQuery(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
                      />
                      {countyQuery && (
                        <button 
                          onClick={() => setCountyQuery('')} 
                          className="absolute right-2 top-2 text-gray-400 hover:text-gray-200 text-xs"
                        >
                          <i className="ph ph-x"></i>
                        </button>
                      )}
                    </div>

                    {/* County List */}
                    <div className="flex flex-col space-y-0.5 -mx-2 max-h-48 overflow-y-auto scrollbar-thin">
                      {KENYA_COUNTIES_ALL.filter(c => c.toLowerCase().includes(countyQuery.toLowerCase())).length === 0 ? (
                        <div className="text-[11px] text-ink-muted px-2 py-1 italic">No county matches</div>
                      ) : (
                        KENYA_COUNTIES_ALL.filter(c => c.toLowerCase().includes(countyQuery.toLowerCase())).map(county => (
                          <button
                            key={county}
                            onClick={() => setSelectedCounty(county)}
                            className={`text-[12px] font-medium px-2 py-1 rounded-xs mx-2 transition-colors flex justify-between items-center text-left ${
                              selectedCounty === county
                                ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold'
                                : 'text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover'
                            }`}
                          >
                            <span>{county}</span>
                            {selectedCounty === county && <i className="ph ph-check text-xs"></i>}
                          </button>
                        ))
                      )}
                    </div>
                </div>

                <div className="h-px w-full bg-gray-200 dark:bg-dark-border"></div>


                {/* Stock State */}
                <div>
                    <div className="flex items-center justify-between mb-3 cursor-pointer group">
                        <h3 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Availability</h3>
                        <i className="ph ph-minus text-ink-muted group-hover:text-ink-dark dark:group-hover:text-gray-200 transition-colors"></i>
                    </div>
                    <div className="flex flex-col space-y-2.5">
                        <label className="flex items-center space-x-2.5 group cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={inStockOnly} 
                              onChange={(e) => setInStockOnly(e.target.checked)} 
                              className={sidebarStyles.checkbox} 
                            />
                            <span className="text-[12px] text-ink-base dark:text-gray-400 group-hover:text-ink-dark dark:group-hover:text-gray-200 transition-colors">In Stock Only</span>
                        </label>
                    </div>
                </div>

                <div className="h-px w-full bg-gray-200 dark:bg-dark-border"></div>

                {/* Price Filter */}
                <div>
                    <h3 className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-3">Price Limit</h3>
                    <div className="px-1">
                        <input 
                          type="range" 
                          min="0" 
                          max="500000" 
                          step="5000"
                          value={priceRange} 
                          onChange={(e) => setPriceRange(Number(e.target.value))} 
                          className={`w-full ${sidebarStyles.rangeSlider}`} 
                        />
                        <div className="flex justify-between text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-2">
                            <span>KES 0</span>
                            <span className="text-ink-dark dark:text-gray-200 font-medium">KES {priceRange.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </aside>
            
            {/* Main Grid Area */}
            <div className="flex-1 flex flex-col min-w-0">
                
                {/* Mobile horizontal scrolling pills for subcategories and filters */}
                <div className="md:hidden flex flex-col space-y-2.5 mb-4">
                  
                  {/* Availability quick filter */}
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <button
                      onClick={() => setInStockOnly(!inStockOnly)}
                      className={`shrink-0 px-3 py-1 rounded-xs text-[12px] font-medium transition-colors border ${
                        inStockOnly
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                      }`}
                    >
                      <i className="ph ph-check mr-1 text-[11px]"></i> In Stock Only
                    </button>
                    
                    <div className="h-4 w-px bg-gray-200 dark:bg-dark-border shrink-0"></div>

                    {/* Price quick slider */}
                    <div className="flex items-center space-x-2 shrink-0 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border px-3 py-1 rounded-xs text-[12px] text-ink-base dark:text-gray-400">
                      <span>Max: KES {priceRange.toLocaleString()}</span>
                      <input 
                        type="range" 
                        min="0" 
                        max="500000" 
                        step="5000"
                        value={priceRange} 
                        onChange={(e) => setPriceRange(Number(e.target.value))} 
                        className="w-16 h-1 accent-brand-500 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>


                  {activeDef.subcategories.length > 0 && (

                    <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                      <button
                        onClick={() => setSelectedSubcategory('All')}
                        className={`shrink-0 px-3 py-1 rounded-xs text-[12px] font-medium transition-colors border ${
                          selectedSubcategory === 'All'
                            ? 'bg-ink-dark dark:bg-gray-100 text-white dark:text-dark-bg border-ink-dark dark:border-gray-100'
                            : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                        }`}
                      >
                        All
                      </button>
                      {activeDef.subcategories.map(sub => (
                        <button
                          key={sub}
                          onClick={() => setSelectedSubcategory(sub)}
                          className={`shrink-0 px-3 py-1 rounded-xs text-[12px] font-medium transition-colors border ${
                            selectedSubcategory === sub
                              ? 'bg-ink-dark dark:bg-gray-100 text-white dark:text-dark-bg border-ink-dark dark:border-gray-100'
                              : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                          }`}
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  )}

                  {activeDef.customFilters.map(filter => (
                    <div key={filter.key} className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                      <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-wider shrink-0">{filter.label}:</span>
                      <button
                        onClick={() => {
                          setSelectedSpecifics(prev => {
                            const next = { ...prev };
                            delete next[filter.key];
                            return next;
                          });
                        }}
                        className={`shrink-0 px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors border ${
                          !selectedSpecifics[filter.key]
                            ? 'bg-ink-dark dark:bg-gray-100 text-white dark:text-dark-bg border-ink-dark dark:border-gray-100'
                            : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                        }`}
                      >
                        All
                      </button>
                      {filter.options.map(opt => (
                        <button
                          key={opt}
                          onClick={() => {
                            setSelectedSpecifics(prev => ({
                              ...prev,
                              [filter.key]: opt
                            }));
                          }}
                          className={`shrink-0 px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors border ${
                            selectedSpecifics[filter.key] === opt
                              ? 'bg-ink-dark dark:bg-gray-100 text-white dark:text-dark-bg border-ink-dark dark:border-gray-100'
                              : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Active Filters & Sort */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2 rounded-sm shadow-sm gap-3">
                    <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        <span className="text-[11px] font-medium text-ink-muted dark:text-gray-500 uppercase tracking-wider ml-1">Active:</span>
                        {inStockOnly && (
                          <span className="flex items-center space-x-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs text-[11px] text-ink-dark dark:text-gray-200 shrink-0">
                              <span>In Stock Only</span>
                              <i className="ph ph-x cursor-pointer hover:text-brand-500 transition-colors" onClick={() => setInStockOnly(false)}></i>
                          </span>
                        )}
                        {selectedSubcategory !== 'All' && (
                          <span className="flex items-center space-x-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs text-[11px] text-ink-dark dark:text-gray-200 shrink-0">
                              <span>{selectedSubcategory}</span>
                              <i className="ph ph-x cursor-pointer hover:text-brand-500 transition-colors" onClick={() => setSelectedSubcategory('All')}></i>
                          </span>
                        )}
                        {Object.entries(selectedSpecifics).map(([key, val]) => (
                          <span key={key} className="flex items-center space-x-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border px-1.5 py-0.5 rounded-xs text-[11px] text-ink-dark dark:text-gray-200 shrink-0">
                              <span className="capitalize">{key}: {val}</span>
                              <i className="ph ph-x cursor-pointer hover:text-brand-500 transition-colors" onClick={() => {
                                setSelectedSpecifics(prev => {
                                  const next = { ...prev };
                                  delete next[key];
                                  return next;
                                });
                              }}></i>
                          </span>
                        ))}
                        {(inStockOnly || selectedSubcategory !== 'All' || Object.keys(selectedSpecifics).length > 0) && (
                          <button 
                            onClick={() => {
                              setInStockOnly(false);
                              setSelectedSubcategory('All');
                              setSelectedSpecifics({});
                            }}
                            className="text-[10px] text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 underline underline-offset-2 ml-1 shrink-0"
                          >
                            Clear All
                          </button>
                        )}
                    </div>
                    
                    <div className="flex items-center space-x-2 shrink-0 border-l border-gray-200 dark:border-dark-border pl-3 ml-auto sm:ml-0">
                        <span className="text-[11px] text-ink-muted dark:text-gray-500">Sort:</span>
                        <select 
                          value={sortBy} 
                          onChange={(e) => setSortBy(e.target.value)} 
                          className="bg-transparent text-[11px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none cursor-pointer"
                        >
                            <option value="latest">Latest Additions</option>
                            <option value="price-asc">Price: Low to High</option>
                            <option value="price-desc">Price: High to Low</option>
                        </select>
                    </div>
                </div>

                {/* Product Grid Area */}
                {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4 w-full">
                        {Array.from({ length: 8 }).map((_, idx) => (
                            <div key={idx} className="animate-pulse flex flex-col space-y-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2.5 rounded-xs">
                                <div className="bg-gray-100 dark:bg-[#1C201D] aspect-[4/5] w-full rounded-xs"></div>
                                <div className="h-4 bg-gray-100 dark:bg-[#1C201D] w-3/4 rounded-xs"></div>
                                <div className="h-3 bg-gray-100 dark:bg-[#1C201D] w-1/2 rounded-xs"></div>
                                <div className="h-4 bg-gray-100 dark:bg-[#1C201D] w-1/4 rounded-xs mt-2"></div>
                            </div>
                        ))}
                    </div>
                ) : sortedProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 w-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs shadow-sm">
                        <i className="ph ph-cube text-4xl text-ink-muted dark:text-gray-600 mb-3"></i>
                        <p className="text-[13px] font-medium text-ink-dark dark:text-gray-200">No active products match selected filter matrix.</p>
                        <p className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Try relaxing price parameters or clearing sub-taxonomy options.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-4">
                        {sortedProducts.map((product) => (
                            <ProductCard 
                                key={product.id}
                                product={product}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
      </main>

      <Footer />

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
