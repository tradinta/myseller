'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './ProductDetail.module.css';
import { Product, initialProducts } from '../InventoryTab/InventoryTab';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';

export default function ProductDetail({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: activeOrg } = authClient.useActiveOrganization();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [product, setProduct] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states for stock adjustment
  const [stockAdjustmentMode, setStockAdjustmentMode] = useState<'add' | 'subtract' | 'set'>('add');
  const [stockAmount, setStockAmount] = useState('10');

  // Form states for interactive chart
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d');
  const [visibleSeries, setVisibleSeries] = useState<{ views: boolean; sales: boolean }>({ views: true, sales: true });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Form states for editing product
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editOrgId, setEditOrgId] = useState('');

  // Confirmation Flow & Stock Adjust Loading
  const [confirmCampaignToVoid, setConfirmCampaignToVoid] = useState<any | null>(null);
  const [isVoidSubmitting, setIsVoidSubmitting] = useState(false);
  const [isStockUpdating, setIsStockUpdating] = useState(false);

  // Reviews integration
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [activeReplyReviewId, setActiveReplyReviewId] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<{ [key: string]: string }>({});
  const [isReplyingMap, setIsReplyingMap] = useState<{ [key: string]: boolean }>({});

  // Load product data
  useEffect(() => {
    async function loadProduct() {
      try {
        const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
        const res = await fetch(`${API_URL}/products/${productId}`);
        if (!res.ok) {
          throw new Error('Product not found in database');
        }
        const p = await res.json();

        // Generate stable mock values based on product ID/SKU string
        const idNum = p.id ? p.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) : 42;
        const sales = (idNum % 400) + 45;
        const views = sales * (12 + (idNum % 15));
        const conversion = parseFloat(((sales / views) * 100).toFixed(1));

        let marketingList: any[] = [];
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

        const stats = p.stats ? {
          views: Number(p.stats.views) || 0,
          sales: Number(p.stats.sales) || 0,
          revenue: Number(p.stats.revenue) || 0,
          conversion: Number(p.stats.conversion) || 0.0
        } : {
          views,
          sales,
          revenue: sales * productPrice,
          conversion
        };

        const marketing = p.marketing || marketingList;
        const recentSales = p.recentSales || [];

        setProduct({
          id: p.id,
          name: p.title,
          sku: p.sku,
          category: p.category,
          price: productPrice,
          stock: productStock,
          status: productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock',
          marketing,
          stats,
          recentSales,
          stockHistory: p.stockHistory || [],
          viewsTimeline: p.viewsTimeline || [],
          salesTimeline: p.salesTimeline || [],
          image: p.media && p.media.length > 0 ? p.media[0] : defaultImg,
          createdAt: p.createdAt,
          organizationId: p.organizationId,
          description: p.description || ''
        });
      } catch (err) {
        console.error('Failed to load product from API:', err);
      }
    }

    loadProduct();
  }, [productId]);

  const fetchReviews = async () => {
    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${productId}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const handleReplySubmit = async (reviewId: string) => {
    const text = replyTextMap[reviewId] || '';
    if (!text.trim()) return;

    setIsReplyingMap(prev => ({ ...prev, [reviewId]: true }));
    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;

      const res = await fetch(`${API_URL}/products/reviews/${reviewId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replyComment: text })
      });

      if (!res.ok) {
        throw new Error('Failed to submit reply.');
      }

      triggerToast('Reply successfully posted.');
      await logActivity(`Replied to buyer review on product: ${product?.name || productId}`, 'success', 'ph-chat-text');
      setActiveReplyReviewId(null);
      fetchReviews();
    } catch (err: any) {
      console.error('Failed to submit reply:', err);
      triggerToast(`Error: ${err.message || 'Failed to submit reply.'}`);
    } finally {
      setIsReplyingMap(prev => ({ ...prev, [reviewId]: false }));
    }
  };

  // Listen to Topbar stock adjustment event
  useEffect(() => {
    const handleEditProduct = () => {
      // Focus on stock input or trigger adjustment section
      const element = document.getElementById('stock-adjust-section');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        // Add highlight animation
        element.classList.add(styles.highlightSection);
        setTimeout(() => element.classList.remove(styles.highlightSection), 2000);
      }
    };
    window.addEventListener('edit-product-action', handleEditProduct);
    return () => window.removeEventListener('edit-product-action', handleEditProduct);
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleStockUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || isStockUpdating) return;

    setIsStockUpdating(true);
    const amount = parseInt(stockAmount) || 0;
    let finalStock = product.stock;

    if (stockAdjustmentMode === 'add') {
      finalStock += amount;
    } else if (stockAdjustmentMode === 'subtract') {
      finalStock = Math.max(0, finalStock - amount);
    } else {
      finalStock = Math.max(0, amount);
    }

    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          quantity: finalStock
        })
      });

      if (!res.ok) {
        throw new Error('Failed to update stock in database.');
      }

      const data = await res.json();
      const updatedDbProd = data.product;
      const productStock = Number(updatedDbProd.quantity) || 0;

      let statusVal: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
      if (productStock === 0) statusVal = 'Out of Stock';
      else if (productStock <= 10) statusVal = 'Low Stock';

      // Refetch product details to load stock ledger logs
      const refreshedRes = await fetch(`${API_URL}/products/${product.id}`);
      if (refreshedRes.ok) {
        const refreshedP = await refreshedRes.json();
        setProduct((prev: any) => ({
          ...prev,
          stock: productStock,
          status: statusVal,
          stockHistory: refreshedP.stockHistory || prev.stockHistory
        }));
      } else {
        setProduct((prev: any) => ({
          ...prev,
          stock: productStock,
          status: statusVal
        }));
      }

      setStockAmount('');
      triggerToast(`Inventory stock successfully updated to ${productStock} units.`);
      await logActivity(`Adjusted stock of ${product.name} to ${productStock} units`, 'success', 'ph-package');
    } catch (err: any) {
      console.error('Failed to update stock:', err);
      triggerToast(`Error: ${err.message || 'Failed to update stock level.'}`);
    } finally {
      setIsStockUpdating(false);
    }
  };

  const getProcessedData = () => {
    const now = new Date();
    let dataPointsCount = 7;
    let labelFormatter: (d: Date) => string = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
    let tooltipFormatter: (d: Date) => string = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    let dateIntervals: Date[] = [];

    if (timeRange === '24h') {
      dataPointsCount = 24;
      labelFormatter = (d) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      tooltipFormatter = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      for (let i = 23; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 60 * 60000);
        d.setMinutes(0, 0, 0);
        dateIntervals.push(d);
      }
    } else if (timeRange === '7d') {
      dataPointsCount = 7;
      labelFormatter = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
      tooltipFormatter = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60000);
        d.setHours(0, 0, 0, 0);
        dateIntervals.push(d);
      }
    } else {
      dataPointsCount = 30;
      labelFormatter = (d) => d.toLocaleDateString('en-US', { day: 'numeric' });
      tooltipFormatter = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60000);
        d.setHours(0, 0, 0, 0);
        dateIntervals.push(d);
      }
    }

    const views = product?.viewsTimeline || [];
    const sales = product?.salesTimeline || [];

    const data = dateIntervals.map((dateStart, idx) => {
      const nextDate = new Date(dateStart);
      if (timeRange === '24h') {
        nextDate.setHours(nextDate.getHours() + 1);
      } else {
        nextDate.setDate(nextDate.getDate() + 1);
      }

      const startMs = dateStart.getTime();
      const endMs = nextDate.getTime();
      let viewCount = views.filter((vt: string) => {
        const t = new Date(vt).getTime();
        return t >= startMs && t < endMs;
      }).length;

      let saleCount = sales.filter((st: any) => {
        const t = new Date(st.date).getTime();
        return t >= startMs && t < endMs;
      }).reduce((sum: number, st: any) => sum + Number(st.quantity), 0);

      // If database contains little/no data, provide a rich realistic fallback
      if (views.length < 5) {
        const hash = (product?.id ? product.id.charCodeAt(idx % product.id.length) : idx) + idx;
        const totalV = product?.stats?.views || 150;
        const totalS = product?.stats?.sales || 15;
        const baseViews = Math.max(1, Math.round(totalV / dataPointsCount));
        const baseSales = Math.max(0, Math.round(totalS / dataPointsCount));

        const devV = (hash % 7) - 3;
        const devS = (hash % 3) - 1;

        viewCount = Math.max(2, baseViews + devV);
        saleCount = Math.max(0, baseSales + devS);
        if (saleCount > viewCount) saleCount = Math.floor(viewCount * 0.2);
      }

      return {
        dateLabel: labelFormatter(dateStart),
        fullLabel: tooltipFormatter(dateStart),
        views: viewCount,
        sales: saleCount,
      };
    });

    return data;
  };

  const handleRemoveMarketing = async (campaignId: string, label: string) => {
    if (!product) return;

    if (!campaignId) {
      setProduct((prev: any) => ({
        ...prev,
        marketing: prev.marketing.filter((m: any) => m.label !== label)
      }));
      triggerToast('Marketing campaign link terminated.');
      return;
    }

    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;

      const res = await fetch(`${API_URL}/marketing/promotions/${campaignId}/void`, {
        method: 'POST'
      });

      if (!res.ok) {
        throw new Error('Failed to void promotion.');
      }

      setProduct((prev: any) => ({
        ...prev,
        marketing: prev.marketing.filter((m: any) => m.id !== campaignId)
      }));

      triggerToast(`Campaign "${label}" successfully voided and unlinked.`);
      await logActivity(`Voided marketing campaign link "${label}" on product: ${product.name}`, 'warning', 'ph-tag-slash');
    } catch (err: any) {
      console.error(err);
      triggerToast(`Error: ${err.message || 'Failed to void campaign.'}`);
    }
  };

  const openEditModal = () => {
    if (!product) return;
    setEditTitle(product.name);
    setEditPrice(product.price.toString());
    setEditStock(product.stock.toString());
    setEditCategory(product.category);
    setEditSku(product.sku);
    setEditDescription(product.description || '');
    setEditOrgId(product.organizationId || '');
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: editTitle,
          price: parseFloat(editPrice) || 0.00,
          quantity: parseInt(editStock, 10) || 0,
          category: editCategory,
          sku: editSku,
          description: editDescription,
          organizationId: editOrgId || null
        })
      });

      if (!res.ok) {
        throw new Error('Failed to update product');
      }

      const data = await res.json();
      const updatedDbProd = data.product;
      
      const productPrice = Number(updatedDbProd.price) || 0.00;
      const productStock = Number(updatedDbProd.quantity) || 0;

      setProduct((prev: any) => ({
        ...prev,
        name: updatedDbProd.title,
        sku: updatedDbProd.sku,
        category: updatedDbProd.category,
        price: productPrice,
        stock: productStock,
        status: productStock === 0 ? 'Out of Stock' : productStock <= 10 ? 'Low Stock' : 'In Stock',
        organizationId: updatedDbProd.organizationId,
        description: updatedDbProd.description || ''
      }));

      setShowEditModal(false);
      triggerToast('Product details updated.');
      await logActivity(`Updated product ${product.name}`, 'info', 'ph-pencil');
    } catch (err: any) {
      console.error('Failed to update product:', err);
      triggerToast(`Error: ${err.message || 'Failed to save changes.'}`);
    }
  };

  const handleToggleUnpublish = async () => {
    if (!product) return;
    const newStatus = product.status === 'Unpublished' ? 'In Stock' : 'Unpublished';
    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${product.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update status');
      setProduct((prev: any) => ({ ...prev, status: newStatus }));
      triggerToast(newStatus === 'Unpublished' ? 'Item taken down temporarily. Hidden from website.' : 'Item published and live on website.');
      await logActivity(`${newStatus === 'Unpublished' ? 'Took down' : 'Published'} product ${product.name}`, 'info', 'ph-eye-slash');
    } catch (err: any) {
      triggerToast(`Error updating status: ${err.message}`);
    }
  };

  const handleDeleteProduct = async () => {
    if (!product) return;
    if (!window.confirm(`Are you sure you want to delete "${product.name}"? It will be soft-deleted and removed from catalog.`)) {
      return;
    }
    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${product.id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete product');
      triggerToast(`Product "${product.name}" deleted.`);
      await logActivity(`Soft-deleted product ${product.name}`, 'warning', 'ph-trash');
      router.push('/inventory');
    } catch (err: any) {
      triggerToast(`Error deleting product: ${err.message}`);
    }
  };

  const handleLinkToActiveOrg = async () => {
    if (!product || !activeOrg) return;
    try {
      const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const API_URL = baseApiUrl.endsWith('/api') ? baseApiUrl : `${baseApiUrl}/api`;
      const res = await fetch(`${API_URL}/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          organizationId: activeOrg.id
        })
      });

      if (!res.ok) {
        throw new Error('Failed to associate product');
      }

      setProduct((prev: any) => ({
        ...prev,
        organizationId: activeOrg.id
      }));

      triggerToast(`Product successfully associated with "${activeOrg.name}".`);
      await logActivity(`Linked product "${product.name}" to storefront: ${activeOrg.name}`, 'success', 'ph-link');
    } catch (err: any) {
      console.error(err);
      triggerToast('Error linking product to shop.');
    }
  };

  if (!product) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Retrieving product data...</p>
      </div>
    );
  }



  return (
    <div className={styles.container}>
      {/* Success Notification */}
      {toastMessage && (
        <div className={styles.toastWrap}>
          <i className="ph-fill ph-check-circle"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className={styles.body}>
        {activeOrg && !product.organizationId && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'rgba(217, 119, 6, 0.1)',
            border: '1px solid rgba(217, 119, 6, 0.2)',
            padding: '12px 16px',
            borderRadius: '6px',
            marginBottom: '20px',
            color: '#d97706',
            fontSize: '13px',
            fontWeight: 500
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="ph-fill ph-warning-circle" style={{ fontSize: '18px' }}></i>
              This listing is not linked to any active organization/shop storefront.
            </span>
            <button 
              onClick={handleLinkToActiveOrg} 
              style={{
                backgroundColor: '#d97706',
                color: '#ffffff',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600
              }}
            >
              Link to {activeOrg.name}
            </button>
          </div>
        )}

        {/* Main Details Panel */}
        <div className={styles.mainGrid}>
          
          {/* Column Left: Overview and Chart */}
          <div className={styles.leftCol}>
            
            {/* Overview Card */}
            <div className={styles.card}>
              <div className={styles.prodSummaryHeader}>
                <div className={styles.imageFrame}>
                  <img src={product.image} alt={product.name} />
                </div>
                <div className={styles.summaryMeta} style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', gap: '16px' }}>
                    <div>
                      <span className={styles.categoryBadge}>{product.category}</span>
                      <h1 className={styles.productTitle} style={{ marginTop: '4px', marginBottom: 0 }}>{product.name}</h1>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button 
                        onClick={() => router.push(`/inventory/new?edit=${product.id}`)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: 'var(--brand-500)',
                          color: 'white',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <i className="ph ph-pencil-simple-line"></i> Edit in Wizard
                      </button>
                      <button 
                        onClick={handleToggleUnpublish}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: product.status === 'Unpublished' ? '#10b981' : '#f59e0b',
                          color: 'white',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <i className={`ph ${product.status === 'Unpublished' ? 'ph-eye' : 'ph-eye-slash'}`}></i>
                        {product.status === 'Unpublished' ? 'Publish Online' : 'Take Down'}
                      </button>
                      <button 
                        onClick={handleDeleteProduct}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: 'transparent',
                          color: '#ef4444',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <i className="ph ph-trash"></i> Delete
                      </button>
                    </div>
                  </div>
                  <div className={styles.skuRow}>
                    <span>SKU: <code>{product.sku}</code></span>
                    <span>&bull;</span>
                    <span>System ID: <code>{product.id}</code></span>
                  </div>
                  
                  <div className={styles.summaryStats}>
                    <div className={styles.statBox}>
                      <label>Retail Price</label>
                      <span className={styles.priceVal}>Kes {product.price.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className={styles.statBox}>
                      <label>Stock Status</label>
                      <span className={`${styles.statusPill} ${
                        product.status === 'In Stock' ? styles.pillInStock :
                        product.status === 'Low Stock' ? styles.pillLowStock : styles.pillOutStock
                      }`}>
                        {product.status} ({product.stock} left)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* KPIs Grid */}
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <div className={styles.kpiHeader}>
                  <span>Total Views</span>
                  <i className="ph ph-eye"></i>
                </div>
                <div className={styles.kpiValue}>
                  {product.stats.views.toLocaleString()}
                </div>
                <div className={styles.kpiTrendPositive}>
                  <i className="ph ph-arrow-up-right"></i> +14.2% vs last month
                </div>
              </div>

              <div className={styles.kpiCard}>
                <div className={styles.kpiHeader}>
                  <span>Sales Volume</span>
                  <i className="ph ph-shopping-bag"></i>
                </div>
                <div className={styles.kpiValue}>
                  {product.stats.sales.toLocaleString()}
                </div>
                <div className={styles.kpiTargetBar}>
                  <div className={styles.targetProgressLabel}>
                    <span>Target progress</span>
                    <span>{Math.min(100, Math.round((product.stats.sales / 1500) * 100))}%</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div 
                      className={styles.progressFill} 
                      style={{ width: `${Math.min(100, (product.stats.sales / 1500) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className={styles.kpiCard}>
                <div className={styles.kpiHeader}>
                  <span>Total Revenue</span>
                  <span className="font-sans text-[13px] text-ink-muted">Kes</span>
                </div>
                <div className={styles.kpiValue} style={{ fontSize: '18px' }}>
                  Kes {product.stats.revenue.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                </div>
                <div className={styles.kpiTrendPositive}>
                  <i className="ph ph-arrow-up-right"></i> +8.5% average order size
                </div>
              </div>

              <div className={styles.kpiCard}>
                <div className={styles.kpiHeader}>
                  <span>Conversion Rate</span>
                  <i className="ph ph-chart-line-up"></i>
                </div>
                <div className={styles.kpiValue}>
                  {product.stats.conversion}%
                </div>
                <div className={styles.kpiTrendNeutral}>
                  Average add-to-cart: 12.8%
                </div>
              </div>
            </div>

            {/* Sales Chart representation */}
            <div className={styles.card}>
              <div className={styles.chartHeaderControls}>
                <div>
                  <h3 className={styles.sectionHeaderTitle}>Sales & Views Analytics</h3>
                  <p className={styles.sectionHeaderSubtitle}>Hourly and daily trends tracking product performance metrics</p>
                </div>
                
                {/* Time Range Filter */}
                <div className={styles.chartFilters}>
                  {(['24h', '7d', '30d'] as const).map((range) => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => {
                        setTimeRange(range);
                        setHoveredIndex(null);
                      }}
                      className={`${styles.filterBtn} ${timeRange === range ? styles.filterBtnActive : ''}`}
                    >
                      {range === '24h' ? '24 Hours' : range === '7d' ? '7 Days' : '30 Days'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles to show/hide series */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div className={styles.seriesToggles}>
                  <button
                    type="button"
                    onClick={() => setVisibleSeries(prev => ({ ...prev, views: !prev.views }))}
                    className={`${styles.seriesToggleBtn} ${visibleSeries.views ? `${styles.seriesToggleBtnActive} ${styles.seriesToggleBtnActiveViews}` : ''}`}
                  >
                    <span className={styles.legendDotBrand}></span>
                    Views
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleSeries(prev => ({ ...prev, sales: !prev.sales }))}
                    className={`${styles.seriesToggleBtn} ${visibleSeries.sales ? `${styles.seriesToggleBtnActive} ${styles.seriesToggleBtnActiveSales}` : ''}`}
                  >
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#3b82f6' }}></span>
                    Purchases
                  </button>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Conversion: <strong style={{ color: 'var(--text-primary)' }}>{product.stats?.conversion || 0.0}%</strong>
                </div>
              </div>
              
              {(() => {
                const chartData = getProcessedData();
                const maxVal = Math.max(
                  1,
                  ...chartData.map(d => Math.max(
                    visibleSeries.views ? d.views : 0,
                    visibleSeries.sales ? d.sales : 0
                  ))
                );

                const getPoints = (key: 'views' | 'sales') => {
                  const width = 500;
                  const height = 160;
                  const paddingLeft = 30;
                  const paddingRight = 10;
                  const paddingTop = 20;

                  const plotWidth = width - paddingLeft - paddingRight;
                  const plotHeight = height - paddingTop;

                  return chartData.map((d, index) => {
                    const x = paddingLeft + (index / (chartData.length - 1)) * plotWidth;
                    const val = d[key];
                    const y = paddingTop + plotHeight - (val / maxVal) * plotHeight;
                    return { x, y, val };
                  });
                };

                const viewsPoints = getPoints('views');
                const salesPoints = getPoints('sales');

                const getSvgPath = (points: { x: number; y: number }[]) => {
                  if (points.length === 0) return '';
                  let path = `M ${points[0].x} ${points[0].y}`;
                  for (let i = 1; i < points.length; i++) {
                    const cpX1 = points[i - 1].x + (points[i].x - points[i - 1].x) / 3;
                    const cpY1 = points[i - 1].y;
                    const cpX2 = points[i - 1].x + 2 * (points[i].x - points[i - 1].x) / 3;
                    const cpY2 = points[i].y;
                    path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${points[i].x} ${points[i].y}`;
                  }
                  return path;
                };

                const getSvgAreaPath = (points: { x: number; y: number }[]) => {
                  if (points.length === 0) return '';
                  const linePath = getSvgPath(points);
                  const bottomY = 160;
                  return `${linePath} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z`;
                };

                const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  const width = rect.width;
                  const height = rect.height;

                  const paddingLeft = 30;
                  const paddingRight = 10;
                  const plotWidth = 500 - paddingLeft - paddingRight;

                  const svgX = (x / width) * 500;
                  const svgY = (y / height) * 200;
                  const chartX = svgX - paddingLeft;

                  if (chartX < 0 || chartX > plotWidth) {
                    setHoveredIndex(null);
                    return;
                  }

                  const index = Math.round((chartX / plotWidth) * (chartData.length - 1));
                  if (index >= 0 && index < chartData.length) {
                    setHoveredIndex(index);
                    setTooltipPos({ x: svgX, y: svgY });
                  }
                };

                return (
                  <div className={styles.chartContainerRelative}>
                    <div className={styles.chartContainer}>
                      <svg 
                        viewBox="0 0 500 200" 
                        className={styles.svgChart}
                        onMouseMove={handleMouseMove}
                        onMouseLeave={() => setHoveredIndex(null)}
                      >
                        {/* Grid Lines */}
                        <line x1="30" y1="20" x2="490" y2="20" stroke="var(--border-color)" strokeDasharray="3" />
                        <line x1="30" y1="55" x2="490" y2="55" stroke="var(--border-color)" strokeDasharray="3" />
                        <line x1="30" y1="90" x2="490" y2="90" stroke="var(--border-color)" strokeDasharray="3" />
                        <line x1="30" y1="125" x2="490" y2="125" stroke="var(--border-color)" strokeDasharray="3" />
                        <line x1="30" y1="160" x2="490" y2="160" stroke="var(--border-color)" />

                        {/* Y-axis labels */}
                        <text x="5" y="24" fill="var(--text-muted)" fontSize="9" fontWeight="500">{Math.round(maxVal)}</text>
                        <text x="5" y="94" fill="var(--text-muted)" fontSize="9" fontWeight="500">{Math.round(maxVal / 2)}</text>
                        <text x="5" y="164" fill="var(--text-muted)" fontSize="9" fontWeight="500">0</text>

                        {/* Views Shaded Area */}
                        {visibleSeries.views && viewsPoints.length > 0 && (
                          <path 
                            d={getSvgAreaPath(viewsPoints)} 
                            fill="rgba(122, 140, 116, 0.08)" 
                            style={{ transition: 'd 0.3s ease' }}
                          />
                        )}

                        {/* Sales Shaded Area */}
                        {visibleSeries.sales && salesPoints.length > 0 && (
                          <path 
                            d={getSvgAreaPath(salesPoints)} 
                            fill="rgba(59, 130, 246, 0.05)" 
                            style={{ transition: 'd 0.3s ease' }}
                          />
                        )}

                        {/* Views Trend line */}
                        {visibleSeries.views && viewsPoints.length > 0 && (
                          <path 
                            d={getSvgPath(viewsPoints)} 
                            fill="none" 
                            stroke="var(--brand-500)" 
                            strokeWidth="2.5" 
                            strokeLinecap="round"
                            style={{ transition: 'd 0.3s ease' }}
                          />
                        )}

                        {/* Sales Trend line */}
                        {visibleSeries.sales && salesPoints.length > 0 && (
                          <path 
                            d={getSvgPath(salesPoints)} 
                            fill="none" 
                            stroke="#3b82f6" 
                            strokeWidth="2.5" 
                            strokeLinecap="round"
                            style={{ transition: 'd 0.3s ease' }}
                          />
                        )}

                        {/* Hover vertical bar */}
                        {hoveredIndex !== null && (
                          <line
                            x1={viewsPoints[hoveredIndex].x}
                            y1="20"
                            x2={viewsPoints[hoveredIndex].x}
                            y2="160"
                            stroke="var(--brand-300)"
                            strokeWidth="1.5"
                            strokeDasharray="2"
                          />
                        )}

                        {/* Hover points */}
                        {hoveredIndex !== null && visibleSeries.views && (
                          <circle
                            cx={viewsPoints[hoveredIndex].x}
                            cy={viewsPoints[hoveredIndex].y}
                            r="5"
                            fill="var(--brand-600)"
                            stroke="white"
                            strokeWidth="1.5"
                          />
                        )}

                        {/* Hover Sales Point */}
                        {hoveredIndex !== null && visibleSeries.sales && (
                          <circle
                            cx={salesPoints[hoveredIndex].x}
                            cy={salesPoints[hoveredIndex].y}
                            r="5"
                            fill="#2563eb"
                            stroke="white"
                            strokeWidth="1.5"
                          />
                        )}

                        {/* X-axis labels (render 4-5 labels depending on size) */}
                        {chartData.map((d, index) => {
                          const step = Math.max(1, Math.floor(chartData.length / 6));
                          if (index % step !== 0 && index !== chartData.length - 1) return null;

                          return (
                            <text
                              key={index}
                              x={viewsPoints[index].x}
                              y="180"
                              fill="var(--text-muted)"
                              fontSize="9"
                              fontWeight="500"
                              textAnchor="middle"
                            >
                              {d.dateLabel}
                            </text>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Tooltip Overlay */}
                    {hoveredIndex !== null && (
                      <div 
                        className={styles.chartTooltip}
                        style={{
                          left: `${Math.min(340, Math.max(10, tooltipPos.x - 70))}px`,
                          top: `${Math.min(100, Math.max(5, tooltipPos.y - 85))}px`,
                        }}
                      >
                        <span className={styles.tooltipTitle}>{chartData[hoveredIndex].fullLabel}</span>
                        {visibleSeries.views && (
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>
                              <span className={styles.legendDotBrand}></span> Views
                            </span>
                            <span className={styles.tooltipVal}>{chartData[hoveredIndex].views}</span>
                          </div>
                        )}
                        {visibleSeries.sales && (
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#3b82f6' }}></span> Purchases
                            </span>
                            <span className={styles.tooltipVal}>{chartData[hoveredIndex].sales}</span>
                          </div>
                        )}
                        {visibleSeries.views && visibleSeries.sales && chartData[hoveredIndex].views > 0 && (
                          <div className={styles.tooltipRow} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '4px', marginTop: '2px' }}>
                            <span className={styles.tooltipLabel} style={{ fontSize: '11px', fontWeight: 600 }}>Conv. Rate</span>
                            <span className={styles.tooltipVal} style={{ fontSize: '11px', color: 'var(--brand-600)' }}>
                              {((chartData[hoveredIndex].sales / chartData[hoveredIndex].views) * 100).toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Recent Orders List */}
            <div className={styles.card}>
              <h3 className={styles.sectionHeaderTitle}>Recent Sales Activities</h3>
              <p className={styles.sectionHeaderSubtitle}>Recent buyer acquisitions matching this product listing</p>
              
              <table className={styles.recentTable}>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer Name</th>
                    <th>Date & Time</th>
                    <th>Qty</th>
                    <th>Total Price</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(!product.recentSales || product.recentSales.length === 0) ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '24px', opacity: 0.5 }}>
                        No recent sales recorded yet for this product listing.
                      </td>
                    </tr>
                  ) : (
                    product.recentSales.map((tx: any, i: number) => (
                      <tr key={i}>
                        <td><code className={styles.txCode}>{tx.id}</code></td>
                        <td className={styles.customerName}>{tx.customer}</td>
                        <td>
                          {tx.date && (tx.date.includes('T') || tx.date.includes('-'))
                            ? new Date(tx.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : tx.date}
                        </td>
                        <td>{tx.qty}</td>
                        <td className={styles.txTotal}>Kes {tx.total.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
                        <td><span className={styles.completedBadge}>{tx.status}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Customer Feedback & Reviews */}
            <div className={styles.card}>
              <h3 className={styles.sectionHeaderTitle}>Customer Feedback & Reviews</h3>
              <p className={styles.sectionHeaderSubtitle}>View and reply to customer ratings and experience reports</p>

              {isLoadingReviews ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
                  <div className={styles.spinner}></div>
                </div>
              ) : reviews.length > 0 ? (
                <div className={styles.reviewsList}>
                  {reviews.map((r: any) => {
                    const hasReply = !!r.replyComment;
                    const isReplying = activeReplyReviewId === r.id;
                    const replyVal = replyTextMap[r.id] !== undefined ? replyTextMap[r.id] : (r.replyComment || '');

                    return (
                      <div key={r.id} className={styles.reviewItem}>
                        <div className={styles.reviewHeader}>
                          <div className={styles.reviewUserRow}>
                            {r.userImage ? (
                              <img src={r.userImage} alt={r.userName} className={styles.reviewAvatar} />
                            ) : (
                              <div className={styles.reviewUserInitials}>
                                {r.userName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className={styles.reviewMeta}>
                              <span className={styles.reviewUserName}>{r.userName}</span>
                              <div className={styles.reviewRatingRow}>
                                <div className={styles.stars}>
                                  {Array.from({ length: 5 }).map((_, idx) => (
                                    <i 
                                      key={idx} 
                                      className={`ph-fill ph-star ${idx < r.rating ? styles.starFilled : styles.starEmpty}`}
                                    ></i>
                                  ))}
                                </div>
                                {r.isVerified && (
                                  <span className={styles.verifiedPill}>Verified Purchase</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className={styles.reviewDate}>
                            {new Date(r.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                        </div>

                        <p className={styles.reviewComment}>{r.comment}</p>

                        {r.imageUrl && (
                          <img src={r.imageUrl} alt="Review attachment" className={styles.reviewPhoto} />
                        )}

                        {/* Existing Reply */}
                        {hasReply && !isReplying && (
                          <div className={styles.merchantReplyBox}>
                            <div className={styles.replyHeaderRow}>
                              <span className={styles.replyTitle}>Your Response</span>
                              {r.replyCreatedAt && (
                                <span className={styles.replyDate}>
                                  {new Date(r.replyCreatedAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  })}
                                </span>
                              )}
                            </div>
                            <p className={styles.replyText}>{r.replyComment}</p>
                            <button 
                              onClick={() => {
                                setReplyTextMap(prev => ({ ...prev, [r.id]: r.replyComment }));
                                setActiveReplyReviewId(r.id);
                              }}
                              className={styles.replyEditBtn}
                            >
                              Edit Response
                            </button>
                          </div>
                        )}

                        {/* Write Reply / Edit Form */}
                        {isReplying && (
                          <div className={styles.replyForm}>
                            <textarea
                              value={replyVal}
                              onChange={(e) => setReplyTextMap(prev => ({ ...prev, [r.id]: e.target.value }))}
                              placeholder="Write a public reply to this review..."
                              className={styles.replyTextarea}
                              maxLength={500}
                            />
                            <div className={styles.replyActions}>
                              <button 
                                onClick={() => setActiveReplyReviewId(null)}
                                className={styles.replyCancelBtn}
                                disabled={isReplyingMap[r.id]}
                              >
                                Cancel
                              </button>
                              <button 
                                onClick={() => handleReplySubmit(r.id)}
                                className={styles.replySubmitBtn}
                                disabled={isReplyingMap[r.id] || !replyVal.trim()}
                              >
                                {isReplyingMap[r.id] ? 'Posting...' : 'Post Response'}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Show Reply Button if no reply and not in reply mode */}
                        {!hasReply && !isReplying && (
                          <button 
                            onClick={() => {
                              setReplyTextMap(prev => ({ ...prev, [r.id]: '' }));
                              setActiveReplyReviewId(r.id);
                            }}
                            style={{
                              alignSelf: 'flex-start',
                              backgroundColor: 'transparent',
                              color: 'var(--brand-600)',
                              border: '1px solid rgba(122, 140, 116, 0.3)',
                              padding: '4px 12px',
                              borderRadius: '4px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              marginTop: '4px'
                            }}
                          >
                            Reply to Review
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.reviewsEmpty}>
                  No customer reviews have been submitted for this product yet.
                </div>
              )}
            </div>

          </div>

          {/* Column Right: Actions, Stock adjustments, and Campaign enrollments */}
          <div className={styles.rightCol}>
            
            {/* Quick stock adjustments */}
            <div id="stock-adjust-section" className={styles.card}>
              <div className={styles.cardHeaderFlex}>
                <h3 className={styles.sectionHeaderTitle}>Adjust Stock Level</h3>
                <i className="ph ph-package" style={{ color: 'var(--brand-500)', fontSize: 18 }}></i>
              </div>
              <p className={styles.sectionHeaderSubtitle}>Increment, decrement or rewrite system inventory ledger</p>
              
              <form onSubmit={handleStockUpdate} className={styles.stockForm}>
                <div className={styles.modeToggleGroup}>
                  <button 
                    type="button"
                    onClick={() => setStockAdjustmentMode('add')}
                    className={`${styles.modeBtn} ${stockAdjustmentMode === 'add' ? styles.modeBtnActive : ''}`}
                  >
                    <i className="ph ph-plus"></i> Add
                  </button>
                  <button 
                    type="button"
                    onClick={() => setStockAdjustmentMode('subtract')}
                    className={`${styles.modeBtn} ${stockAdjustmentMode === 'subtract' ? styles.modeBtnActive : ''}`}
                  >
                    <i className="ph ph-minus"></i> Subtract
                  </button>
                  <button 
                    type="button"
                    onClick={() => setStockAdjustmentMode('set')}
                    className={`${styles.modeBtn} ${stockAdjustmentMode === 'set' ? styles.modeBtnActive : ''}`}
                  >
                    Set Fixed
                  </button>
                </div>

                <div className={styles.inputFormRow}>
                  <input 
                    type="number"
                    value={stockAmount}
                    onChange={(e) => setStockAmount(e.target.value)}
                    placeholder="Enter units..."
                    min="0"
                    required
                    className={styles.stockInput}
                    disabled={isStockUpdating}
                  />
                  <button type="submit" className={styles.stockSubmitBtn} disabled={isStockUpdating}>
                    {isStockUpdating ? 'Applying...' : 'Apply'}
                  </button>
                </div>
              </form>

              {/* Stock Ledger History */}
              <div className={styles.stockHistoryWrapper}>
                <h4 className={styles.historyTitle}>Stock Ledger History</h4>
                {product.stockHistory && product.stockHistory.length > 0 ? (
                  <div className={styles.historyList}>
                    {product.stockHistory.map((log: any, idx: number) => (
                      <div key={idx} className={styles.historyItem}>
                        <div className={styles.historyLeft}>
                          <span className={`${styles.historyChange} ${log.change.startsWith('+') ? styles.textSuccess : styles.textDanger}`}>
                            {log.change}
                          </span>
                          <span className={styles.historyDate}>
                            {new Date(log.timestamp).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className={styles.historyRight}>
                          <span>{log.oldQuantity} &rarr; {log.newQuantity}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.historyEmpty}>No stock adjustments recorded yet.</div>
                )}
              </div>
            </div>

            {/* Marketing Section */}
            <div className={styles.card}>
              <div className={styles.cardHeaderFlex}>
                <h3 className={styles.sectionHeaderTitle}>Linked Campaigns</h3>
              </div>
              <p className={styles.sectionHeaderSubtitle}>Active marketing campaigns and creator affiliations linked to this product (Campaign enrollment is managed in the marketing tab)</p>

              {product.marketing.length > 0 ? (
                <div className={styles.campaignListWrapper}>
                  {product.marketing.map((m: any, idx: number) => (
                    <div key={idx} className={styles.campaignListItem}>
                      <div className={styles.campaignItemBody}>
                        <div className={styles.campaignTitleRow}>
                          <span className={`${styles.mBadge} ${
                            m.type === 'promo' ? styles.mPromo : 
                            m.type === 'coupon' ? styles.mCoupon : styles.mAffiliate
                          }`}>
                            <i className={`ph-fill ${
                              m.type === 'promo' ? 'ph-lightning' : 
                              m.type === 'coupon' ? 'ph-tag' : 'ph-users-three'
                            }`}></i>
                            {m.type === 'promo' ? 'Promotion' : m.type === 'coupon' ? 'Coupon' : 'Affiliate'}
                          </span>
                          <strong className={styles.campaignMainLabel}>{m.label}</strong>
                        </div>
                        <span className={styles.campaignDescText}>{m.details}</span>
                      </div>
                      <button 
                        onClick={() => setConfirmCampaignToVoid({ id: m.id, label: m.label })}
                        className={styles.removeCampBtn}
                        title="Unlink campaign"
                      >
                        <i className="ph ph-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.noCampaignBox}>
                  <i className="ph ph-megaphone-simple"></i>
                  <span>No active promotions or affiliations linked to this product listing.</span>
                </div>
              )}
            </div>

            {/* Catalog Info */}
            <div className={styles.card} style={{ backgroundColor: 'var(--hover-bg)' }}>
              <h3 className={styles.sectionHeaderTitle}>Catalog Ledger Settings</h3>
              <div className={styles.ledgerInfoRow}>
                <span>Default Tax Class</span>
                <strong>Standard Goods (8%)</strong>
              </div>
              <div className={styles.ledgerInfoRow}>
                <span>Shipment Profile</span>
                <strong>Flat Weight Profile</strong>
              </div>
              <div className={styles.ledgerInfoRow}>
                <span>Last Updated</span>
                <strong>Today, 10:24 AM</strong>
              </div>
            </div>

          </div>

        </div>
      </div>



      {/* Edit Product Modal Overlay */}
      {showEditModal && (
        <div className={styles.modalOverlay} onClick={() => setShowEditModal(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Edit Product Details</h3>
              <button onClick={() => setShowEditModal(false)} className={styles.closeBtn}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className={styles.enrollForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Product Title *</label>
                <input 
                  type="text" 
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className={styles.modalInput}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Price ($) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    required
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Stock Qty *</label>
                  <input 
                    type="number" 
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    required
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Category *</label>
                  <input 
                    type="text" 
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    required
                    className={styles.modalInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>SKU *</label>
                  <input 
                    type="text" 
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    required
                    className={styles.modalInput}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Description</label>
                <textarea 
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className={styles.modalInput}
                  style={{ minHeight: '80px', resize: 'vertical' }}
                />
              </div>

              {activeOrg && (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Storefront Organization Link</label>
                  <select 
                    value={editOrgId}
                    onChange={(e) => setEditOrgId(e.target.value)}
                    className={styles.modalInput}
                  >
                    <option value="">Unlinked (No Organization)</option>
                    <option value={activeOrg.id}>Link to Active Shop: {activeOrg.name}</option>
                  </select>
                </div>
              )}

              <div className={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setShowEditModal(false)}
                  className={styles.modalCancelBtn}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.modalSubmitBtn}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Campaign Void Confirmation Modal */}
      {confirmCampaignToVoid && (
        <div className={styles.modalOverlay} onClick={() => setConfirmCampaignToVoid(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Void Marketing Campaign</h3>
              <button onClick={() => setConfirmCampaignToVoid(null)} className={styles.closeBtn}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ef4444'
                }}>
                  <i className="ph-fill ph-warning" style={{ fontSize: '20px' }}></i>
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 600 }}>Void Campaign: "{confirmCampaignToVoid.label}"</h4>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Action is irreversible</span>
                </div>
              </div>

              <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-secondary)', margin: 0 }}>
                Voiding this campaign is permanent. The promotion code will be deactivated immediately, and no future influencer payouts will be registered for it.
              </p>

              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Are you sure you want to proceed?
              </div>

              <div className={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setConfirmCampaignToVoid(null)}
                  className={styles.modalCancelBtn}
                  disabled={isVoidSubmitting}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  onClick={async () => {
                    setIsVoidSubmitting(true);
                    await handleRemoveMarketing(confirmCampaignToVoid.id, confirmCampaignToVoid.label);
                    setIsVoidSubmitting(false);
                    setConfirmCampaignToVoid(null);
                  }}
                  className={styles.modalSubmitBtn}
                  style={{ backgroundColor: '#ef4444' }}
                  disabled={isVoidSubmitting}
                >
                  {isVoidSubmitting ? 'Voiding...' : 'Confirm Void'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
