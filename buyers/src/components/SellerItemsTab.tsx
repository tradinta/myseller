import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface SellerItemsTabProps {
  sellerId: string;
}

export default function SellerItemsTab({ sellerId }: SellerItemsTabProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [category, setCategory] = useState('All Items');
  const [sortBy, setSortBy] = useState('Newly Listed');
  const [availableCategories, setAvailableCategories] = useState<string[]>(['All Items']);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Dynamic category list populator based on all org items
  useEffect(() => {
    async function loadAllCategories() {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        const res = await fetch(`${API_URL}/products?organizationId=${sellerId}`);
        if (res.ok) {
          const data = await res.json();
          const itemsList = Array.isArray(data) ? data : (data.items || []);
          const cats = new Set<string>();
          itemsList.forEach((item: any) => {
            if (item.category) {
              const formatted = item.category.charAt(0).toUpperCase() + item.category.slice(1);
              cats.add(formatted);
            }
          });
          setAvailableCategories(['All Items', ...Array.from(cats)]);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    if (sellerId) {
      loadAllCategories();
    }
  }, [sellerId]);

  // Paginated items fetcher
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        const queryParams = new URLSearchParams({
          organizationId: sellerId,
          page: page.toString(),
          limit: '12',
          category: category !== 'All Items' ? category : '',
          sortBy: sortBy,
          search: debouncedSearch
        });

        const res = await fetch(`${API_URL}/products?${queryParams.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data.items || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
        }
      } catch (err) {
        console.error('Failed to fetch store products:', err);
      } finally {
        setLoading(false);
      }
    }
    if (sellerId) {
      fetchProducts();
    }
  }, [sellerId, page, category, sortBy, debouncedSearch]);

  // Reset page to 1 when filters change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value);
    setPage(1);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortBy(e.target.value);
    setPage(1);
  };

  return (
    <div className="animate-in fade-in duration-300">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2 rounded-sm shadow-sm gap-3">
          <div className="flex items-center space-x-2 flex-wrap gap-y-2">
              <div className="flex items-center space-x-1.5 px-2 py-1 bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-xs">
                  <i className="ph ph-faders text-ink-muted dark:text-gray-500 text-xs"></i>
                  <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200">Filters</span>
              </div>
              <div className="h-4 w-px bg-gray-200 dark:bg-dark-border mx-1 hidden sm:block"></div>
              <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">Category:</span>
              <select 
                value={category} 
                onChange={handleCategoryChange}
                className="bg-transparent text-[11px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none cursor-pointer border-none p-0 w-auto"
              >
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat} className="bg-white dark:bg-dark-card">{cat}</option>
                  ))}
              </select>
          </div>

          {/* Search Bar Input */}
          <div className="relative w-full md:max-w-xs">
              <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted dark:text-gray-500 text-[13px]"></i>
              <input 
                type="text"
                placeholder="Search items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 placeholder-ink-muted transition-colors"
              />
          </div>
          
          <div className="flex items-center space-x-2 shrink-0">
              <span className="text-[11px] text-ink-muted dark:text-gray-500">Sort:</span>
              <select 
                value={sortBy} 
                onChange={handleSortChange}
                className="bg-transparent text-[11px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none cursor-pointer border-none p-0"
              >
                  <option className="bg-white dark:bg-dark-card">Newly Listed</option>
                  <option className="bg-white dark:bg-dark-card">Price: High to Low</option>
                  <option className="bg-white dark:bg-dark-card">Price: Low to High</option>
              </select>
          </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
          {[1, 2, 3, 4].map(idx => (
            <div key={idx} className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-3 space-y-3 animate-pulse">
              <div className="aspect-[4/5] bg-gray-250 dark:bg-zinc-800 rounded-sm"></div>
              <div className="h-4 bg-gray-200 dark:bg-zinc-800 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-zinc-800 rounded w-1/4"></div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-12 text-center bg-white dark:bg-dark-card border border-dashed border-gray-200 dark:border-dark-border rounded-sm">
          <i className="ph ph-package text-3xl text-ink-muted dark:text-gray-650 mb-2 animate-bounce"></i>
          <p className="text-[12px] text-ink-muted font-medium">No items found in this store.</p>
        </div>
      ) : (
        <>
          {/* Product Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
              {products.map((product) => {
                  const isOutOfStock = product.quantity <= 0;
                  const isLowStock = product.quantity > 0 && product.quantity <= 5;
                  const hasDiscount = product.comparePrice && product.comparePrice > product.price;
                  const imageSrc = (product.media && product.media.length > 0) ? product.media[0] : 'https://placehold.co/400x500/E8E6E1/8A9A86?text=Product';

                  return (
                      <div key={product.id} className="group flex flex-col bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all overflow-hidden relative cursor-pointer h-full">
                          
                          {/* Badges */}
                          {isOutOfStock ? (
                            <div className="absolute top-2 left-2 z-10 bg-red-50 text-red-750 dark:bg-red-500/25 dark:text-red-300 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-red-200 dark:border-red-500/30 tracking-wide uppercase">
                                Sold Out
                            </div>
                          ) : isLowStock ? (
                            <div className="absolute top-2 left-2 z-10 bg-amber-50 text-amber-750 dark:bg-amber-500/25 dark:text-amber-300 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-amber-200 dark:border-amber-500/30 tracking-wide uppercase">
                                Only {product.quantity} Left
                            </div>
                          ) : hasDiscount ? (
                            <div className="absolute top-2 left-2 z-10 bg-brand-50 text-brand-700 dark:bg-brand-500/25 dark:text-brand-300 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-brand-200 dark:border-brand-500/30 tracking-wide uppercase">
                                Sale
                            </div>
                          ) : null}

                          <div className="absolute top-2 right-2 z-10">
                              <button className="w-6 h-6 bg-white/90 dark:bg-[#1A1D1B]/90 backdrop-blur-sm rounded-xs flex items-center justify-center text-ink-muted hover:text-red-500 border border-gray-200 dark:border-dark-border shadow-sm transition-colors">
                                  <i className="ph ph-heart text-xs"></i>
                              </button>
                          </div>
                          
                          <div className="aspect-[4/5] bg-[#F3F2EE] dark:bg-[#121413] relative overflow-hidden p-3">
                              <Link href={`/product/${product.id}`} className="block w-full h-full flex items-center justify-center">
                                  <img 
                                    src={imageSrc} 
                                    alt={product.title} 
                                    className="w-full h-full object-cover rounded-xs mix-blend-multiply dark:mix-blend-normal group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]" 
                                  />
                              </Link>
                              <div className="absolute inset-x-2 bottom-2 translate-y-10 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200" style={{ transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)' }}>
                                  <Link href={`/product/${product.id}`} className="w-full bg-white/95 dark:bg-[#1A1D1B]/95 backdrop-blur-md text-ink-dark dark:text-gray-100 text-[11px] font-medium py-1.5 rounded-xs border border-gray-200 dark:border-dark-border shadow-sm hover:border-brand-500 transition-colors flex items-center justify-center">
                                      <i className="ph ph-eye mr-1.5 text-xs"></i> View Product
                                  </Link>
                              </div>
                          </div>
                          <div className="p-2.5 flex flex-col flex-1 bg-white dark:bg-dark-card border-t border-gray-100 dark:border-dark-border">
                              <div className="flex justify-between items-start mb-0.5">
                                  <Link href={`/product/${product.id}`} className="font-medium text-[12px] text-ink-dark dark:text-gray-200 leading-tight hover:text-brand-500 transition-colors truncate max-w-[140px]">{product.title}</Link>
                                  <div className="flex flex-col items-end">
                                      <span className="font-mono text-[12px] font-medium text-ink-dark dark:text-gray-200">Kes {Number(product.price).toLocaleString('en-KE')}</span>
                                      {hasDiscount && (
                                        <span className="font-mono text-[9px] text-ink-muted dark:text-gray-500 line-through">Kes {Number(product.comparePrice).toLocaleString('en-KE')}</span>
                                      )}
                                  </div>
                              </div>
                              <p className="text-[10px] text-ink-muted dark:text-gray-500 font-mono">{product.brand || 'Original'}</p>
                          </div>
                      </div>
                  );
              })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between">
                <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
                    Showing <span className="font-medium text-ink-dark dark:text-gray-200">{(page - 1) * 12 + 1}-{Math.min(page * 12, total)}</span> of <span className="font-medium text-ink-dark dark:text-gray-200">{total}</span> Items
                </p>
                <div className="flex items-center space-x-1">
                    <button 
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-xs disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors"
                    >
                        <i className="ph ph-caret-left text-xs"></i>
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pNum = idx + 1;
                      const isCurrent = pNum === page;
                      return (
                        <button 
                          key={pNum}
                          onClick={() => setPage(pNum)}
                          className={`w-7 h-7 flex items-center justify-center border rounded-xs font-mono text-[11px] transition-colors ${
                            isCurrent 
                              ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 font-medium" 
                              : "border-transparent hover:border-gray-200 dark:hover:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200"
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                    <button 
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-xs transition-colors disabled:opacity-50"
                    >
                        <i className="ph ph-caret-right text-xs"></i>
                    </button>
                </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
