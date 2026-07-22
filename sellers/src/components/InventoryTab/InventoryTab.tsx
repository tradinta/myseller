'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './InventoryTab.module.css';
import InventoryKPIs from './InventoryKPIs';
import InventoryCardView from './InventoryCardView';
import InventoryLedgerView from './InventoryLedgerView';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  marketing: {
    type: 'promo' | 'coupon' | 'affiliate' | 'none';
    label: string;
    details?: string;
  }[];
  stats: {
    views: number;
    sales: number;
    revenue: number;
    conversion: number;
  };
  image: string;
  createdAt?: string;
}

// Initial mock products list (disabled to show only real database listings)
export const initialProducts: Product[] = [];

export default function InventoryTab() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    async function fetchProducts() {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const res = await fetch(`${API_URL}/products?includeHidden=true`);
        if (!res.ok) {
          throw new Error('Failed to fetch products');
        }
        const data = await res.json();
        
        const mappedProducts: Product[] = data.map((p: any) => {
          const idNum = p.id ? p.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 42;
          
          let marketingList: Product['marketing'] = [];
          if (idNum % 2 === 0) {
            const mType = (idNum % 3 === 0) ? 'promo' : (idNum % 3 === 1) ? 'coupon' : 'affiliate';
            marketingList = [{
              type: mType,
              label: mType === 'promo' ? 'Cyber Deal (15% Off)' : mType === 'coupon' ? 'GET10 (10% Off)' : '@creator collab active',
              details: mType === 'promo' ? 'Active storewide promotion' : mType === 'coupon' ? 'Active coupon code' : '10% creator referral tier'
            }];
          }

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

          const productPrice = Number(p.price) || 0.00;
          const productStock = Number(p.quantity) || 0;
          const realViews = Number(p.stats?.views) || 0;
          const realSales = Number(p.stats?.sales) || 0;
          const realRevenue = Number(p.stats?.revenue) || 0;
          const realConversion = Number(p.stats?.conversion) || 0;
          
          return {
            id: p.id,
            name: p.title,
            sku: p.sku,
            category: p.category,
            price: productPrice,
            stock: productStock,
            status: p.status || (productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock'),
            marketing: marketingList,
            stats: {
              views: realViews,
              sales: realSales,
              revenue: realRevenue,
              conversion: realConversion
            },
            image: p.media && p.media.length > 0 ? p.media[0] : defaultImg,
            createdAt: p.createdAt
          };
        });

        // Set products directly from the API list to avoid mixing mock items
        setProducts(mappedProducts);
      } catch (err) {
        console.error('Error fetching inventory products:', err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // View state: 'card' | 'ledger'
  const [viewType, setViewType] = useState<'card' | 'ledger'>('card');

  // Active quick status filters: 'all' | 'published' | 'low_stock' | 'drafts'
  const [activeQuickTab, setActiveQuickTab] = useState<'all' | 'published' | 'low_stock' | 'drafts'>('all');

  // Filter panels toggles
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isSortPanelOpen, setIsSortPanelOpen] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedMarketing, setSelectedMarketing] = useState('All');
  
  // Sort State
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'sku' | 'priceAsc' | 'priceDesc' | 'stockAsc' | 'stockDesc' | 'views'>('newest');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Sync state (mocked/not saving back to list since we read DB live)
  const saveProductsList = (updated: Product[]) => {
    setProducts(updated);
  };

  // Filter computation
  const filteredProducts = products.filter(p => {
    // Quick status tabs
    if (activeQuickTab === 'published' && (p.status === 'Draft' || p.status === 'Unpublished' || p.status === 'Archived')) return false;
    if (activeQuickTab === 'low_stock' && (p.stock === 0 || p.stock > 10 || p.status === 'Draft' || p.status === 'Unpublished')) return false;
    if (activeQuickTab === 'drafts' && p.status !== 'Draft' && p.status !== 'Unpublished') return false;

    // Advanced search query and select inputs
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || p.status === selectedStatus;
    
    let matchesMarketing = true;
    if (selectedMarketing !== 'All') {
      if (selectedMarketing === 'none') {
        matchesMarketing = p.marketing.length === 0;
      } else {
        matchesMarketing = p.marketing.some(m => m.type === selectedMarketing);
      }
    }

    return matchesSearch && matchesCategory && matchesStatus && matchesMarketing;
  });

  // Sort computation
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'newest') {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'sku') {
      return a.sku.localeCompare(b.sku);
    }
    if (sortBy === 'priceAsc') {
      return a.price - b.price;
    }
    if (sortBy === 'priceDesc') {
      return b.price - a.price;
    }
    if (sortBy === 'stockAsc') {
      return a.stock - b.stock;
    }
    if (sortBy === 'stockDesc') {
      return b.stock - a.stock;
    }
    if (sortBy === 'views') {
      return b.stats.views - a.stats.views;
    }
    return 0;
  });

  // Pagination slice
  const totalItems = sortedProducts.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedProducts = sortedProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Auto adjust page if filter leaves page empty
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [sortedProducts, totalPages, currentPage]);

  const handleRowClick = (id: string) => {
    router.push(`/inventory/${id}`);
  };

  // KPI card calculation formulas
  const totalSkus = products.length + 834;
  const rawInventoryValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0) + 1221500;
  const inventoryValueStr = `$${(rawInventoryValue / 1000000).toFixed(2)}M`;
  const lowStockAlertsCount = products.filter(p => p.stock > 0 && p.stock <= 10).length + 15;
  const activeCampaignsCount = 4; // Hardcoded count showing campaigns running

  // Active advanced filters counter
  let activeFilterCount = 0;
  if (searchQuery) activeFilterCount++;
  if (selectedCategory !== 'All') activeFilterCount++;
  if (selectedStatus !== 'All') activeFilterCount++;
  if (selectedMarketing !== 'All') activeFilterCount++;

  return (
    <div className={styles.container}>
      {/* 4 Premium KPIs Header Grid */}
      <InventoryKPIs products={products} />

      {/* Styled filter and actions row */}
      <div className={styles.actionRowBar}>
        {/* Left Tabs */}
        <div className={styles.quickTabs}>
          <button 
            className={`${styles.tabBtn} ${activeQuickTab === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => { setActiveQuickTab('all'); setCurrentPage(1); }}
          >
            All Inventory
          </button>
          <button 
            className={`${styles.tabBtn} ${activeQuickTab === 'published' ? styles.tabBtnActive : ''}`}
            onClick={() => { setActiveQuickTab('published'); setCurrentPage(1); }}
          >
            Published
          </button>
          <button 
            className={`${styles.tabBtn} ${activeQuickTab === 'low_stock' ? styles.tabBtnActive : ''}`}
            onClick={() => { setActiveQuickTab('low_stock'); setCurrentPage(1); }}
          >
            Low Stock
          </button>
          <button 
            className={`${styles.tabBtn} ${activeQuickTab === 'drafts' ? styles.tabBtnActive : ''}`}
            onClick={() => { setActiveQuickTab('drafts'); setCurrentPage(1); }}
          >
            Drafts
          </button>
        </div>

        {/* Right Action buttons */}
        <div className={styles.rightActionsGroup}>
          <button 
            className={`${styles.iconActionBtn} ${isFilterPanelOpen || activeFilterCount > 0 ? styles.iconActionActive : ''}`}
            onClick={() => {
              setIsFilterPanelOpen(!isFilterPanelOpen);
              setIsSortPanelOpen(false);
            }}
          >
            <i className="ph ph-sliders"></i>
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className={styles.actionCountBadge}>{activeFilterCount}</span>
            )}
          </button>

          <button 
            className={`${styles.iconActionBtn} ${isSortPanelOpen ? styles.iconActionActive : ''}`}
            onClick={() => {
              setIsSortPanelOpen(!isSortPanelOpen);
              setIsFilterPanelOpen(false);
            }}
          >
            <i className="ph ph-arrows-down-up"></i>
            <span>Sort</span>
          </button>

          <div className={styles.verticalDivider}></div>

          <div className={styles.viewToggleInline}>
            <button 
              onClick={() => setViewType('ledger')} 
              className={`${styles.viewBtnInline} ${viewType === 'ledger' ? styles.viewBtnInlineActive : ''}`}
              title="Ledger View"
            >
              <i className="ph ph-list"></i>
            </button>
            <button 
              onClick={() => setViewType('card')} 
              className={`${styles.viewBtnInline} ${viewType === 'card' ? styles.viewBtnInlineActive : ''}`}
              title="Card View"
            >
              <i className="ph ph-squares-four"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Expanded filters drawer */}
      {isFilterPanelOpen && (
        <div className={styles.expandedFilterPanel}>
          <div className={styles.expandedFilterGrid}>
            <div className={styles.filterFormGroup}>
              <label>Search Query</label>
              <div className={styles.searchWrap}>
                <i className="ph ph-magnifying-glass"></i>
                <input 
                  type="text" 
                  placeholder="Filter name or SKU..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                />
                {searchQuery && (
                  <button className={styles.clearInputBtn} onClick={() => setSearchQuery('')}>
                    <i className="ph ph-x"></i>
                  </button>
                )}
              </div>
            </div>

            <div className={styles.filterFormGroup}>
              <label>Product Category</label>
              <select value={selectedCategory} onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}>
                <option value="All">All Categories</option>
                <option value="Electronics">Electronics</option>
                <option value="Home & Living">Home & Living</option>
                <option value="Clothes">Clothes</option>
                <option value="Household Items">Household Items</option>
                <option value="Kitchen Accessories">Kitchen Accessories</option>
                <option value="Books & Media">Books & Media</option>
                <option value="Toys & Hobbies">Toys & Hobbies</option>
                <option value="Sports & Outdoors">Sports & Outdoors</option>
                <option value="Furniture">Furniture</option>
                <option value="Accessories">Accessories</option>
                <option value="Other Niches">Other Niches</option>
              </select>
            </div>

            <div className={styles.filterFormGroup}>
              <label>Marketing Activity</label>
              <select value={selectedMarketing} onChange={(e) => { setSelectedMarketing(e.target.value); setCurrentPage(1); }}>
                <option value="All">All Campaigns</option>
                <option value="promo">Active Promotion</option>
                <option value="coupon">Coupon Active</option>
                <option value="affiliate">Affiliate Active</option>
                <option value="none">No Marketing</option>
              </select>
            </div>

            <div className={styles.filterFormGroup}>
              <label>Inventory Availability</label>
              <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}>
                <option value="All">All Statuses</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className={styles.clearFiltersRow}>
              <button 
                className={styles.resetFiltersBtn}
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSelectedMarketing('All');
                  setSelectedStatus('All');
                  setCurrentPage(1);
                }}
              >
                <i className="ph ph-x-circle"></i> Clear All Active Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Expanded Sort popover */}
      {isSortPanelOpen && (
        <div className={styles.expandedSortPanel}>
          <span className={styles.sortTitle}>Sort Products By</span>
          <div className={styles.sortOptionsGrid}>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'newest' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('newest')}
            >
              Newest First
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'name' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('name')}
            >
              Name (A-Z)
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'sku' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('sku')}
            >
              SKU Code
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'priceAsc' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('priceAsc')}
            >
              Price: Low to High
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'priceDesc' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('priceDesc')}
            >
              Price: High to Low
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'stockAsc' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('stockAsc')}
            >
              Stock: Low to High
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'stockDesc' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('stockDesc')}
            >
              Stock: High to Low
            </button>
            <button 
              className={`${styles.sortOptionBtn} ${sortBy === 'views' ? styles.sortOptionBtnActive : ''}`}
              onClick={() => setSortBy('views')}
            >
              Views / Popularity
            </button>
          </div>
        </div>
      )}

      {/* Main Layout Scroll Area */}
      <div className={styles.scrollArea}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner}></div>
            <p>Loading inventory items...</p>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <i className="ph ph-shopping-bag-open"></i>
            <h3>No products found</h3>
            <p>Adjust your search criteria or register a new product to list it in catalog.</p>
          </div>
        ) : viewType === 'card' ? (
          <InventoryCardView products={paginatedProducts} onRowClick={handleRowClick} />
        ) : (
          <InventoryLedgerView products={paginatedProducts} onRowClick={handleRowClick} />
        )}
      </div>

      {/* Pagination Footer */}
      <div className={styles.paginationFooter}>
        <div className={styles.paginationInfo}>
          <span>Showing <strong>{(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)}</strong> of <strong>{totalItems}</strong> products</span>
          <div className={styles.pageSizeSelect}>
            <label>Show</label>
            <select value={pageSize} onChange={(e) => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }}>
              <option value={4}>4 per page</option>
              <option value={5}>5 per page</option>
              <option value={8}>8 per page</option>
              <option value={12}>12 per page</option>
            </select>
          </div>
        </div>

        <div className={styles.paginationControls}>
          <button 
            disabled={currentPage === 1} 
            onClick={() => setCurrentPage(prev => prev - 1)}
            className={styles.pageBtn}
          >
            <i className="ph ph-caret-left"></i> Previous
          </button>
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentPage(idx + 1)}
              className={`${styles.pageNumBtn} ${currentPage === idx + 1 ? styles.pageNumActive : ''}`}
            >
              {idx + 1}
            </button>
          ))}
          <button 
            disabled={currentPage === totalPages} 
            onClick={() => setCurrentPage(prev => prev + 1)}
            className={styles.pageBtn}
          >
            Next <i className="ph ph-caret-right"></i>
          </button>
        </div>
      </div>
    </div>
  );
}
