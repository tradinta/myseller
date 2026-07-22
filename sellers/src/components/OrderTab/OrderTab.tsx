'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import styles from './OrderTab.module.css';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';

// Types for our orders
type OrderStatus = 'pending' | 'processing' | 'shipped' | 'cancelled';
type PaymentStatus = 'paid' | 'authorized' | 'refunded';

interface Order {
  id: string;
  date: string;
  time: string;
  customerName: string;
  customerEmail?: string;
  customerDetail?: string;
  avatarUrl?: string;
  fallbackInitials: string;
  fallbackBg: string;
  fallbackColor: string;
  status: OrderStatus;
  statusLabel: string;
  statusSubtext?: string;
  payment: PaymentStatus;
  paymentLabel: string;
  total: string;
  isVip?: boolean;
  hasBeacon?: boolean;
  createdAtRaw?: string;
}

const initialOrders: Order[] = [];

function CountUp({ value, prefix = '', suffix = '', decimals = 0 }: { value: number, prefix?: string, suffix?: string, decimals?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 1000;
    let startTime: number | null = null;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 4);
      setCount(value * easeOut);
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value]);

  return <>{prefix}{count.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</>;
}

function MetricCard({ title, valueStr, trend, icon, isUp, isNeutral, rawValue, isCurrency, currencyPrefix, isLoading }: any) {
  const [mousePos, setMousePos] = useState({ x: -200, y: -200 });

  return (
    <div 
      className={styles.metricCard}
      onMouseMove={(e) => {
        if (isLoading) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setMousePos({ x: -200, y: -200 })}
      style={{ '--mouse-x': `${mousePos.x}px`, '--mouse-y': `${mousePos.y}px` } as React.CSSProperties}
    >
      <span className={styles.metricTitle}>{title}</span>
      <div className={styles.metricValueRow}>
        {isLoading ? (
          <>
            <div className={styles.skeletonPulse} style={{ width: 100, height: 24, marginTop: 4 }}></div>
            <div className={styles.skeletonPulse} style={{ width: 45, height: 16 }}></div>
          </>
        ) : (
          <>
            <span className={styles.metricValue}>
              {rawValue !== undefined ? <CountUp value={rawValue} prefix={isCurrency ? (currencyPrefix || "$") : ""} decimals={isCurrency ? 2 : 0} /> : valueStr}
            </span>
            <span className={`${styles.metricTrend} ${isUp ? styles.trendUp : isNeutral ? styles.trendNeutral : styles.trendDown}`}>
              {icon && <i className={icon} style={{ marginRight: 2 }}></i>} {trend}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export default function OrderTab() {
  const router = useRouter();

  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id || '';

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = async () => {
    if (!orgId) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(`http://localhost:3001/api/orders/seller-orders?orgId=${orgId}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped = data.map((o: any) => {
            const initials = o.customerName.split(' ').map((n: any) => n[0]).join('').slice(0, 2).toUpperCase() || 'CU';
            
            let statusLabel = 'Unfulfilled';
            if (o.orderStatus === 'shipped') statusLabel = 'Fulfilled';
            else if (o.orderStatus === 'processing') statusLabel = 'Processing';
            else if (o.orderStatus === 'cancelled') statusLabel = 'Cancelled';

            let paymentLabel = 'Paid';
            if (o.paymentStatus === 'pending') paymentLabel = 'Unpaid';
            else if (o.paymentStatus === 'authorized') paymentLabel = 'Authorized';
            else if (o.paymentStatus === 'refunded') paymentLabel = 'Refunded';

            const dateObj = new Date(o.createdAt);
            const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

            return {
              id: o.id,
              date: dateStr,
              time: timeStr,
              customerName: o.customerName,
              customerEmail: o.guestEmail || '',
              fallbackInitials: initials,
              fallbackBg: o.paymentStatus === 'paid' ? 'rgba(168, 85, 247, 0.1)' : 'rgba(122, 140, 116, 0.1)',
              fallbackColor: o.paymentStatus === 'paid' ? '#a855f7' : '#7a8c74',
              status: o.orderStatus as OrderStatus,
              statusLabel: statusLabel,
              statusSubtext: `${o.items?.length || 0} item${o.items?.length === 1 ? '' : 's'}`,
              payment: (o.paymentStatus === 'paid' ? 'paid' : o.paymentStatus === 'refunded' ? 'refunded' : 'authorized') as PaymentStatus,
              paymentLabel: paymentLabel,
              total: `Kes ${Number(o.totalAmount).toLocaleString('en-KE')}`,
              isVip: false,
              hasBeacon: false,
              createdAtRaw: o.createdAt
            };
          });
          setOrders(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [orgId]);

  // Selection states
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());

  // Interactive drop-down popover toggles
  const [isDateRangeOpen, setIsDateRangeOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [rowMenuOpenId, setRowMenuOpenId] = useState<string | null>(null);
  
  // Custom dialog modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Active Date Range state: 'today' | 'yesterday' | '7d' | '30d' | '90d'
  const [selectedDateRange, setSelectedDateRange] = useState<'today' | 'yesterday' | '7d' | '30d' | '90d'>('30d');

  // Quick category tabs: 'all' | 'unfulfilled' | 'unpaid' | 'returns'
  const [activeTab, setActiveTab] = useState<'all' | 'unfulfilled' | 'unpaid' | 'returns'>('all');

  // Advanced Filter states
  const [filterPayment, setFilterPayment] = useState<string>('paid');
  const [filterFulfillment, setFilterFulfillment] = useState<string>('All');
  const [filterMinTotal, setFilterMinTotal] = useState<string>('');
  const [filterVipOnly, setFilterVipOnly] = useState<boolean>(false);

  // Creation form states
  const [newCustName, setNewCustName] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newTotal, setNewTotal] = useState('');
  const [newFulfillment, setNewFulfillment] = useState<OrderStatus>('pending');
  const [newPayment, setNewPayment] = useState<PaymentStatus>('paid');
  const [newIsVip, setNewIsVip] = useState(false);

  // Toast indicator state for premium animations
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'loading' } | null>(null);

  // Refs for closing popovers on click outside
  const dateRangeRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const rowMenuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Listen to Topbar actions trigger
  useEffect(() => {
    const handleOpenCreateModal = () => setIsCreateModalOpen(true);
    window.addEventListener('open-create-order-modal', handleOpenCreateModal);
    return () => window.removeEventListener('open-create-order-modal', handleOpenCreateModal);
  }, []);

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isDateRangeOpen && dateRangeRef.current && !dateRangeRef.current.contains(target)) {
        setIsDateRangeOpen(false);
      }
      if (isExportOpen && exportRef.current && !exportRef.current.contains(target)) {
        setIsExportOpen(false);
      }
      if (rowMenuOpenId) {
        const currentMenu = rowMenuRefs.current[rowMenuOpenId];
        if (currentMenu && !currentMenu.contains(target)) {
          setRowMenuOpenId(null);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDateRangeOpen, isExportOpen, rowMenuOpenId]);

  // Utility to show temporary notification toast
  const triggerToast = (message: string, type: 'success' | 'loading' = 'success', duration = 3000) => {
    setToast({ message, type });
    if (type === 'success') {
      setTimeout(() => setToast(null), duration);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedOrders(new Set(filteredOrders.map(o => o.id)));
    } else {
      setSelectedOrders(new Set());
    }
  };

  const handleSelectOne = (id: string) => {
    const newSelected = new Set(selectedOrders);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedOrders(newSelected);
  };

  // Orders creation function
  const handleCreateOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTotal = parseFloat(newTotal) || 0.0;

    try {
      const res = await fetch('http://localhost:3001/api/orders/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: newCustName,
          customerEmail: newCustEmail,
          totalAmount: cleanTotal,
          orderStatus: newFulfillment,
          paymentStatus: newPayment,
          orgId
        })
      });

      if (res.ok) {
        const created = await res.json();
        setIsCreateModalOpen(false);
        setNewCustName('');
        setNewCustEmail('');
        setNewTotal('');
        setNewFulfillment('pending');
        setNewPayment('paid');
        setNewIsVip(false);
        triggerToast(`Order ${created.id} created successfully!`, 'success');
        await logActivity(`Created manual order for customer: ${newCustName} (Total: Kes ${cleanTotal})`, 'success', 'ph-shopping-bag');
        fetchOrders();
      } else {
        const errorData = await res.json();
        triggerToast(errorData.message || 'Failed to create order on server.', 'success');
      }
    } catch (err) {
      triggerToast('Failed to create order.', 'success');
    }
  };

  // Bulk Actions
  const handleBulkMarkShipped = async () => {
    const selectedList = Array.from(selectedOrders);
    try {
      const res = await fetch('http://localhost:3001/api/orders/bulk-fulfillment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: selectedList })
      });
      if (res.ok) {
        fetchOrders();
        setSelectedOrders(new Set());
        triggerToast(`Marked ${selectedList.length} orders as Fulfilled`, 'success');
        await logActivity(`Bulk fulfilled ${selectedList.length} orders`, 'success', 'ph-package');
      } else {
        triggerToast('Failed to fulfill orders on server.', 'success');
      }
    } catch (err) {
      triggerToast('Failed to fulfill orders.', 'success');
    }
  };

  const handleBulkCancel = async () => {
    const selectedList = Array.from(selectedOrders);
    const selectedOrdersDetails = orders.filter(o => selectedOrders.has(o.id));
    const paidSelected = selectedOrdersDetails.filter(o => o.payment === 'paid');
    const unpaidSelected = selectedOrdersDetails.filter(o => o.payment !== 'paid');

    if (unpaidSelected.length === 0) {
      triggerToast('No unpaid orders selected to cancel.', 'success');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/api/orders/bulk-cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: selectedList })
      });
      if (res.ok) {
        const data = await res.json();
        fetchOrders();
        setSelectedOrders(new Set());
        if (data.skippedCount > 0) {
          triggerToast(`Cancelled ${data.count} unpaid orders. ${data.skippedCount} paid orders were skipped.`, 'success', 5000);
        } else {
          triggerToast(`Cancelled ${data.count} orders successfully.`, 'success');
        }
        await logActivity(`Bulk cancelled ${selectedList.length} orders`, 'warning', 'ph-x-circle');
      } else {
        triggerToast('Failed to cancel orders on server.', 'success');
      }
    } catch (err) {
      triggerToast('Failed to cancel orders.', 'success');
    }
  };

  // Contextual Row Menu Actions
  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus, label: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchOrders();
        setRowMenuOpenId(null);
        triggerToast(`Order ${orderId} updated to ${label}`, 'success');
        await logActivity(`Updated status of order #${orderId} to ${label}`, 'success', 'ph-clock');
      } else {
        triggerToast('Failed to update status on server.', 'success');
      }
    } catch (err) {
      triggerToast('Failed to update order status.', 'success');
    }
  };

  const handleRefundOrder = async (orderId: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/refund`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchOrders();
        setRowMenuOpenId(null);
        triggerToast(`Refunded order ${orderId}`, 'success');
        await logActivity(`Refunded order #${orderId}`, 'danger', 'ph-arrow-counter-clockwise');
      } else {
        triggerToast('Failed to refund order on server.', 'success');
      }
    } catch (err) {
      triggerToast('Failed to refund order.', 'success');
    }
  };

  const handleExportCSV = () => {
    const headers = ['Order ID', 'Date', 'Time', 'Customer', 'Email', 'Fulfillment', 'Payment', 'Total'];
    const rows = filteredOrders.map(o => [
      o.id,
      o.date,
      o.time,
      o.customerName,
      o.customerEmail,
      o.statusLabel,
      o.paymentLabel,
      o.total
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.map(val => `"${val}"`).join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `orders_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('CSV export complete. File downloaded.', 'success');
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      triggerToast('Failed to open PDF print window.', 'success');
      return;
    }
    
    const tableRowsHtml = filteredOrders.map(o => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px; font-weight: 600;">${o.id}</td>
        <td style="padding: 10px;">${o.date} ${o.time}</td>
        <td style="padding: 10px;">${o.customerName}<br/><span style="font-size: 11px; color: #64748b;">${o.customerEmail}</span></td>
        <td style="padding: 10px;">${o.statusLabel}</td>
        <td style="padding: 10px;">${o.paymentLabel}</td>
        <td style="padding: 10px; text-align: right; font-family: monospace;">${o.total}</td>
      </tr>
    `).join('');

    const html = `
      <html>
        <head>
          <title>Orders Export - ${new Date().toLocaleDateString()}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; padding: 40px; }
            h1 { font-size: 24px; font-weight: 700; margin-bottom: 5px; }
            p { font-size: 14px; color: #64748b; margin-top: 0; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { text-align: left; padding: 12px 10px; border-bottom: 2px solid #cbd5e1; font-weight: 600; font-size: 13px; color: #475569; }
            tr:nth-child(even) { background-color: #f8fafc; }
          </style>
        </head>
        <body>
          <h1>Orders Export Report</h1>
          <p>Generated on ${new Date().toLocaleString()} &bull; Total Orders: ${filteredOrders.length}</p>
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date & Time</th>
                <th>Customer Details</th>
                <th>Fulfillment</th>
                <th>Payment</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    triggerToast('PDF report generated.', 'success');
  };

  const handleExportGoogleSheets = () => {
    handleExportCSV();
    triggerToast('CSV downloaded. Import this CSV into Google Sheets (File > Import).', 'success', 5000);
  };

  // Date Range filter utility using raw createdAt string
  const matchesDateRange = (dateRawStr?: string) => {
    if (!dateRawStr) return true;
    const orderDate = new Date(dateRawStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - orderDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (selectedDateRange === 'today') {
      return orderDate.toDateString() === now.toDateString();
    }
    if (selectedDateRange === 'yesterday') {
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      return orderDate.toDateString() === yesterday.toDateString();
    }
    if (selectedDateRange === '7d') {
      return diffDays <= 7;
    }
    if (selectedDateRange === '30d') {
      return diffDays <= 30;
    }
    if (selectedDateRange === '90d') {
      return diffDays <= 90;
    }
    return true;
  };

  // Master Filter Pipeline
  const filteredOrders = orders.filter(o => {
    // 1. Quick Tabs
    if (activeTab === 'unfulfilled' && o.status !== 'pending') return false;
    if (activeTab === 'unpaid' && o.payment !== 'authorized') return false;
    if (activeTab === 'returns' && o.payment !== 'refunded') return false;

    // 2. Date Range
    if (!matchesDateRange(o.createdAtRaw)) return false;

    // 3. Payment Status
    if (filterPayment !== 'All' && o.payment !== filterPayment) return false;

    // 4. Fulfillment Status
    if (filterFulfillment !== 'All' && o.status !== filterFulfillment) return false;

    // 5. VIP customer check
    if (filterVipOnly && !o.isVip) return false;

    // 6. Minimum Order Value total
    if (filterMinTotal) {
      const orderVal = parseFloat(o.total.replace('$', '').replace('Kes', '').replace(/,/g, '').trim()) || 0;
      const minVal = parseFloat(filterMinTotal) || 0;
      if (orderVal < minVal) return false;
    }

    return true;
  });

  const allSelected = filteredOrders.length > 0 && selectedOrders.size === filteredOrders.length;

  // Pagination Slice
  const totalResults = filteredOrders.length;
  const totalPages = Math.ceil(totalResults / pageSize) || 1;
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Active advanced filters counter
  let activeFilterCount = 0;
  if (filterPayment !== 'All') activeFilterCount++;
  if (filterFulfillment !== 'All') activeFilterCount++;
  if (filterMinTotal) activeFilterCount++;
  if (filterVipOnly) activeFilterCount++;

  // Date Range Text helper
  const dateRangeLabel = {
    today: 'Today',
    yesterday: 'Yesterday',
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '90d': 'Last 90 Days'
  }[selectedDateRange];

  // Dynamic Metric Calculations
  const paidOrders = orders.filter(o => o.payment === 'paid');

  const totalRevenue = paidOrders.reduce((sum, o) => {
    const cleaned = parseFloat(o.total.replace('Kes', '').replace(/,/g, '').trim()) || 0;
    return sum + cleaned;
  }, 0);

  const totalOrders = paidOrders.length;
  const avgOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;
  const pendingFulfillmentCount = orders.filter(o => o.status === 'pending').length;

  const renderSkeletonRow = (idx: number) => (
    <tr key={`skeleton-${idx}`} style={{ animation: 'none' }}>
      <td style={{ textAlign: 'center' }}>
        <div className={styles.skeletonPulse} style={{ width: 16, height: 16, margin: '0 auto', borderRadius: 4 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 100, height: 16, borderRadius: 4 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 80, height: 16, borderRadius: 4 }}></div>
      </td>
      <td>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div className={styles.skeletonPulse} style={{ width: 24, height: 24, borderRadius: '50%', marginRight: 8, flexShrink: 0 }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className={styles.skeletonPulse} style={{ width: 120, height: 12, borderRadius: 3 }}></div>
            <div className={styles.skeletonPulse} style={{ width: 160, height: 10, borderRadius: 3 }}></div>
          </div>
        </div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 70, height: 20, borderRadius: 4 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 55, height: 20, borderRadius: 4 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 80, height: 16, borderRadius: 4, marginLeft: 'auto' }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: 20, height: 20, borderRadius: 4, margin: '0 auto' }}></div>
      </td>
    </tr>
  );

  return (
    <div className={styles.container}>
      {/* Toast Notification Container */}
      {toast && (
        <div className={`${styles.toastNotify} ${toast.type === 'loading' ? styles.toastLoading : styles.toastSuccess}`}>
          {toast.type === 'loading' ? (
            <i className="ph ph-spinner-gap animate-spin"></i>
          ) : (
            <i className="ph ph-check-circle"></i>
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Metrics Section */}
      <div className={styles.metricsGrid}>
        <MetricCard 
          title="Total Revenue" 
          rawValue={totalRevenue} 
          isCurrency={true} 
          currencyPrefix="Kes "
          trend="+12%" 
          icon="ph ph-trend-up" 
          isUp={true} 
          isLoading={isLoading}
        />
        <MetricCard 
          title="Orders" 
          rawValue={totalOrders} 
          trend="+5%" 
          icon="ph ph-trend-up" 
          isUp={true} 
          isLoading={isLoading}
        />
        <MetricCard 
          title="Avg. Order Value" 
          rawValue={avgOrderValue} 
          isCurrency={true} 
          currencyPrefix="Kes "
          trend="-1.2%" 
          icon="ph ph-trend-down" 
          isLoading={isLoading}
        />
        <MetricCard 
          title="Pending Fulfillment" 
          rawValue={pendingFulfillmentCount} 
          trend="Requires action" 
          isNeutral={true} 
          isLoading={isLoading}
        />
      </div>

      {/* Table Section */}
      <div className={styles.tableSection}>
        {/* Table Toolbar */}
        <div className={styles.tableToolbar}>
          {/* Quick tab filters */}
          <div className={styles.tabs}>
            <button 
              className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
              onClick={() => { setActiveTab('all'); setCurrentPage(1); }}
            >
              All
            </button>
            <button 
              className={`${styles.tabBtn} ${activeTab === 'unfulfilled' ? styles.tabBtnActive : ''}`}
              onClick={() => { setActiveTab('unfulfilled'); setCurrentPage(1); }}
            >
              Unfulfilled
            </button>
            <button 
              className={`${styles.tabBtn} ${activeTab === 'unpaid' ? styles.tabBtnActive : ''}`}
              onClick={() => { setActiveTab('unpaid'); setCurrentPage(1); }}
            >
              Unpaid
            </button>
            <button 
              className={`${styles.tabBtn} ${activeTab === 'returns' ? styles.tabBtnActive : ''}`}
              onClick={() => { setActiveTab('returns'); setCurrentPage(1); }}
            >
              Returns
            </button>
          </div>

          <div className={styles.filters}>
            <div className={styles.divider}></div>
            
            {/* Interactive Date Range Popover */}
            <div className={styles.popoverWrapper} ref={dateRangeRef}>
              <button 
                className={`${styles.filterBtn} ${isDateRangeOpen ? styles.filterBtnActive : ''}`}
                onClick={() => {
                  setIsDateRangeOpen(!isDateRangeOpen);
                  setIsExportOpen(false);
                }}
              >
                <i className="ph ph-calendar-blank" style={{ marginRight: 4 }}></i>
                {dateRangeLabel}
                <i className="ph ph-caret-down" style={{ marginLeft: 6, fontSize: 10 }}></i>
              </button>
              
              {isDateRangeOpen && (
                <div className={styles.popoverDropdown}>
                  <div className={styles.popoverHeader}>Date Range Selector</div>
                  <button 
                    className={`${styles.popoverItem} ${selectedDateRange === 'today' ? styles.popoverItemActive : ''}`}
                    onClick={() => { setSelectedDateRange('today'); setIsDateRangeOpen(false); setCurrentPage(1); }}
                  >
                    Today
                  </button>
                  <button 
                    className={`${styles.popoverItem} ${selectedDateRange === 'yesterday' ? styles.popoverItemActive : ''}`}
                    onClick={() => { setSelectedDateRange('yesterday'); setIsDateRangeOpen(false); setCurrentPage(1); }}
                  >
                    Yesterday
                  </button>
                  <button 
                    className={`${styles.popoverItem} ${selectedDateRange === '7d' ? styles.popoverItemActive : ''}`}
                    onClick={() => { setSelectedDateRange('7d'); setIsDateRangeOpen(false); setCurrentPage(1); }}
                  >
                    Last 7 Days
                  </button>
                  <button 
                    className={`${styles.popoverItem} ${selectedDateRange === '30d' ? styles.popoverItemActive : ''}`}
                    onClick={() => { setSelectedDateRange('30d'); setIsDateRangeOpen(false); setCurrentPage(1); }}
                  >
                    Last 30 Days
                  </button>
                  <button 
                    className={`${styles.popoverItem} ${selectedDateRange === '90d' ? styles.popoverItemActive : ''}`}
                    onClick={() => { setSelectedDateRange('90d'); setIsDateRangeOpen(false); setCurrentPage(1); }}
                  >
                    Last 90 Days
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Advanced Filters Toggle */}
            <button 
              className={`${styles.filterBtn} ${styles.filterBtnBordered} ${isFilterPanelOpen || activeFilterCount > 0 ? styles.filterBtnActive : ''}`}
              onClick={() => {
                setIsFilterPanelOpen(!isFilterPanelOpen);
                setIsDateRangeOpen(false);
                setIsExportOpen(false);
              }}
            >
              <i className="ph ph-faders" style={{ marginRight: 4 }}></i>
              Filter
              {activeFilterCount > 0 && <span className={styles.filterBadge}>{activeFilterCount}</span>}
            </button>

            {/* Interactive Export Dropdown */}
            <div className={styles.popoverWrapper} ref={exportRef}>
              <button 
                className={`${styles.filterBtn} ${styles.filterBtnBordered} ${isExportOpen ? styles.filterBtnActive : ''}`}
                onClick={() => {
                  setIsExportOpen(!isExportOpen);
                  setIsDateRangeOpen(false);
                }}
              >
                <i className="ph ph-export" style={{ marginRight: 4 }}></i>
                Export
              </button>
              
              {isExportOpen && (
                <div className={styles.popoverDropdownRight}>
                  <div className={styles.popoverHeader}>Export Orders</div>
                  <button className={styles.popoverItem} onClick={() => { setIsExportOpen(false); handleExportCSV(); }}>
                    <i className="ph ph-file-csv" style={{ marginRight: 6, color: '#10B981' }}></i> Export as CSV
                  </button>
                  <button className={styles.popoverItem} onClick={() => { setIsExportOpen(false); handleExportPDF(); }}>
                    <i className="ph ph-file-pdf" style={{ marginRight: 6, color: '#EF4444' }}></i> Export as PDF Report
                  </button>
                  <button className={styles.popoverItem} onClick={() => { setIsExportOpen(false); handleExportGoogleSheets(); }}>
                    <i className="ph ph-microsoft-excel" style={{ marginRight: 6, color: '#2563EB' }}></i> Export to Google Sheets
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Slide Down Advanced Filters Drawer */}
        {isFilterPanelOpen && (
          <div className={styles.advancedFiltersPanel}>
            <div className={styles.filterGrid}>
              <div className={styles.filterCell}>
                <label>Fulfillment Status</label>
                <select value={filterFulfillment} onChange={(e) => { setFilterFulfillment(e.target.value); setCurrentPage(1); }}>
                  <option value="All">All statuses</option>
                  <option value="pending">Unfulfilled</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Fulfilled</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className={styles.filterCell}>
                <label>Payment status</label>
                <select value={filterPayment} onChange={(e) => { setFilterPayment(e.target.value); setCurrentPage(1); }}>
                  <option value="All">All statuses</option>
                  <option value="paid">Paid</option>
                  <option value="authorized">Authorized</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className={styles.filterCell}>
                <label>Min. order total ($)</label>
                <input 
                  type="number" 
                  placeholder="e.g. 50" 
                  value={filterMinTotal}
                  onChange={(e) => { setFilterMinTotal(e.target.value); setCurrentPage(1); }}
                />
              </div>

              <div className={styles.filterCellCheckbox}>
                <label className={styles.checkboxContainer}>
                  <input 
                    type="checkbox" 
                    checked={filterVipOnly} 
                    onChange={(e) => { setFilterVipOnly(e.target.checked); setCurrentPage(1); }} 
                  />
                  <span>VIP Customers Only</span>
                </label>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className={styles.filtersResetRow}>
                <button 
                  className={styles.resetBtn}
                  onClick={() => {
                    setFilterPayment('All');
                    setFilterFulfillment('All');
                    setFilterMinTotal('');
                    setFilterVipOnly(false);
                    setCurrentPage(1);
                  }}
                >
                  <i className="ph ph-x-circle"></i> Reset all active filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bulk Action Controls Bar */}
        {selectedOrders.size > 0 && (
          <div className={styles.bulkActionBar}>
            <div className={styles.bulkCount}>
              <i className="ph ph-check-square-offset"></i>
              <span>Selected <strong>{selectedOrders.size}</strong> orders</span>
            </div>
            <div className={styles.bulkBtnGroup}>
              <button className={styles.bulkBtnPrimary} onClick={handleBulkMarkShipped}>
                <i className="ph ph-truck"></i> Mark Fulfilled
              </button>
              <button className={styles.bulkBtnDanger} onClick={handleBulkCancel}>
                <i className="ph ph-x-circle"></i> Cancel Orders
              </button>
              <button className={styles.bulkBtnCancel} onClick={() => setSelectedOrders(new Set())}>
                Deselect
              </button>
            </div>
          </div>
        )}

        {/* Table Wrapper */}
        <div className={styles.tableWrapper}>
          {isLoading ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <input type="checkbox" disabled />
                  </th>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Fulfillment</th>
                  <th>Payment</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ width: 48, textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, idx) => renderSkeletonRow(idx))}
              </tbody>
            </table>
          ) : paginatedOrders.length === 0 ? (
            <div className={styles.emptyStateContainer}>
              <i className="ph ph-package"></i>
              <h3>No matching orders found</h3>
              <p>Try clearing active filters or modifying search keywords.</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <input 
                      type="checkbox" 
                      checked={allSelected} 
                      onChange={handleSelectAll} 
                    />
                  </th>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Fulfillment</th>
                  <th>Payment</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ width: 48, textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order, i) => {
                  const isSelected = selectedOrders.has(order.id);
                  let rowClass = styles.row;
                  if (isSelected) rowClass += ` ${styles.rowChecked}`;
                  else if (order.status === 'cancelled') rowClass += ` ${styles.rowCancelled}`;

                  return (
                    <tr 
                      key={order.id} 
                      className={rowClass} 
                      style={{ animationDelay: `${i * 0.03}s` }}
                    >
                      <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={isSelected} 
                          onChange={() => handleSelectOne(order.id)} 
                        />
                      </td>
                      <td>
                        <div 
                          className={styles.orderId} 
                          style={{ display: 'flex', alignItems: 'center' }}
                          onClick={() => router.push(`/orders/${order.id}`)}
                        >
                          {order.id}
                          {order.hasBeacon && (
                            <span style={{ marginLeft: 6, display: 'flex', position: 'relative', width: 8, height: 8 }}>
                              <span style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: '50%', backgroundColor: 'var(--brand-400)', opacity: 0.75, animation: 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite' }}></span>
                              <span style={{ position: 'relative', width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--brand-500)' }}></span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }} onClick={() => router.push(`/orders/${order.id}`)}>
                        {order.date}, <span style={{ color: 'var(--text-secondary)' }}>{order.time}</span>
                      </td>
                      <td onClick={() => router.push(`/orders/${order.id}`)}>
                        <div style={{ display: 'flex', alignItems: 'center', opacity: order.status === 'cancelled' ? 0.7 : 1 }}>
                          {order.avatarUrl ? (
                            <img src={order.avatarUrl} alt="Avatar" className={styles.avatar} />
                          ) : (
                            <div className={styles.avatarFallback} style={{ backgroundColor: order.fallbackBg, color: order.fallbackColor }}>
                              {order.fallbackInitials}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 500, color: 'var(--text-primary)', textDecoration: order.status === 'cancelled' ? 'line-through' : 'none' }}>
                              {order.customerName}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                              {order.isVip && <i className="ph-fill ph-star" style={{ color: '#f97316', marginRight: 2 }}></i>}
                              {order.customerEmail || order.customerDetail}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td onClick={() => router.push(`/orders/${order.id}`)}>
                        <span className={`${styles.statusPill} ${
                          order.status === 'pending' ? styles.statusPending :
                          order.status === 'shipped' ? styles.statusShipped :
                          order.status === 'processing' ? styles.statusProcessing :
                          styles.statusCancelled
                        }`}>
                          {order.status === 'pending' && <span className={styles.statusPendingIndicator}></span>}
                          {order.status === 'processing' && <i className="ph ph-spinner-gap" style={{ marginRight: 4, animation: 'spin 1s linear infinite' }}></i>}
                          {order.status === 'shipped' && <i className="ph ph-check" style={{ marginRight: 4 }}></i>}
                          {order.status === 'cancelled' && <i className="ph ph-x" style={{ marginRight: 4 }}></i>}
                          {order.statusLabel}
                        </span>
                        {order.statusSubtext && (
                          <div style={{ fontSize: 11, color: order.status === 'pending' ? 'var(--brand-600)' : 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', fontWeight: order.status === 'pending' ? 500 : 400 }}>
                            {order.status === 'pending' && order.statusSubtext === 'Expedited' && <i className="ph ph-clock-countdown" style={{ marginRight: 4 }}></i>}
                            {order.statusSubtext}
                          </div>
                        )}
                      </td>
                      <td onClick={() => router.push(`/orders/${order.id}`)}>
                        <span className={`${styles.statusPill} ${
                          order.payment === 'paid' ? styles.statusShipped :
                          order.payment === 'authorized' ? styles.statusPending :
                          styles.statusNeutral
                        }`}>
                          {order.paymentLabel}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 500, color: order.status === 'cancelled' ? 'var(--text-muted)' : 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', textDecoration: order.status === 'cancelled' ? 'line-through' : 'none' }} onClick={() => router.push(`/orders/${order.id}`)}>
                        {order.total}
                      </td>
                      
                      {/* Contextual Action Popover Button */}
                      <td style={{ textAlign: 'center' }}>
                        <div 
                          className={styles.rowMenuWrapper}
                          ref={el => { rowMenuRefs.current[order.id] = el; }}
                        >
                          <button 
                            className={`${styles.actionBtn} ${rowMenuOpenId === order.id ? styles.actionBtnActive : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (rowMenuOpenId === order.id) setRowMenuOpenId(null);
                              else setRowMenuOpenId(order.id);
                            }}
                          >
                            <i className="ph ph-dots-three" style={{ fontSize: 18 }}></i>
                          </button>

                          {rowMenuOpenId === order.id && (
                            <div className={styles.rowContextMenu}>
                              <div className={styles.contextHeader}>Actions &bull; {order.id}</div>
                              
                              {order.status !== 'shipped' && order.status !== 'cancelled' && (
                                <button 
                                  className={styles.contextItem}
                                  onClick={() => handleUpdateOrderStatus(order.id, 'shipped', 'Fulfilled')}
                                >
                                  <i className="ph ph-check-circle" style={{ color: '#10B981' }}></i> Mark as Fulfilled
                                </button>
                              )}

                              {order.status === 'pending' && (
                                <button 
                                  className={styles.contextItem}
                                  onClick={() => handleUpdateOrderStatus(order.id, 'processing', 'Processing')}
                                >
                                  <i className="ph ph-spinner-gap" style={{ color: '#3b82f6' }}></i> Mark as Processing
                                </button>
                              )}

                              {order.payment !== 'refunded' && (
                                <button 
                                  className={styles.contextItem}
                                  onClick={() => handleRefundOrder(order.id)}
                                >
                                  <i className="ph ph-arrow-counter-clockwise" style={{ color: '#F59E0B' }}></i> Refund & Cancel
                                </button>
                              )}

                              <button 
                                className={styles.contextItem}
                                onClick={() => {
                                  setRowMenuOpenId(null);
                                  triggerToast(`Invoice generated for ${order.id}`, 'success');
                                }}
                              >
                                <i className="ph ph-printer"></i> Print Invoice
                              </button>

                              {order.status !== 'cancelled' && (
                                <>
                                  <div className={styles.contextDivider}></div>
                                  {order.payment === 'paid' ? (
                                    <button 
                                      className={`${styles.contextItem} text-gray-400 cursor-not-allowed`}
                                      disabled
                                      title="Paid orders cannot be cancelled directly. Please refund instead."
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <i className="ph ph-trash" style={{ opacity: 0.5 }}></i> Cancel Order (Paid)
                                    </button>
                                  ) : (
                                    <button 
                                      className={`${styles.contextItem} ${styles.contextItemDanger}`}
                                      onClick={() => handleUpdateOrderStatus(order.id, 'cancelled', 'Cancelled')}
                                    >
                                      <i className="ph ph-trash"></i> Cancel Order
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Section */}
        <div className={styles.pagination}>
          <div className={styles.pageInfo}>
            Showing <b>{(currentPage - 1) * pageSize + 1}</b> to <b>{Math.min(currentPage * pageSize, totalResults)}</b> of <b>{totalResults}</b> results
          </div>
          
          <div className={styles.pageControls}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              Rows per page:
              <select 
                className={styles.rowsSelect}
                value={pageSize}
                onChange={(e) => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            
            <div className={styles.pageNav}>
              <button 
                className={styles.pageBtn} 
                onClick={() => setCurrentPage(1)} 
                disabled={currentPage === 1}
              >
                <i className="ph ph-caret-double-left"></i>
              </button>
              <button 
                className={styles.pageBtn} 
                onClick={() => setCurrentPage(prev => prev - 1)} 
                disabled={currentPage === 1}
              >
                <i className="ph ph-caret-left"></i>
              </button>
              <div className={styles.pageCounter}>{currentPage} / {totalPages}</div>
              <button 
                className={styles.pageBtn} 
                onClick={() => setCurrentPage(prev => prev + 1)} 
                disabled={currentPage === totalPages}
              >
                <i className="ph ph-caret-right"></i>
              </button>
              <button 
                className={styles.pageBtn} 
                onClick={() => setCurrentPage(totalPages)} 
                disabled={currentPage === totalPages}
              >
                <i className="ph ph-caret-double-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create Order Modal Overlay */}
      {isCreateModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsCreateModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Create Manual Order</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className={styles.modalCloseBtn}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className={styles.formLayout}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Customer Name *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Sarah Miller" 
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Customer Email *</label>
                  <input 
                    type="email" 
                    placeholder="e.g. sarah.m@example.com" 
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Order Amount ($) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="e.g. 142.00" 
                    value={newTotal}
                    onChange={(e) => setNewTotal(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Fulfillment State</label>
                  <select 
                    value={newFulfillment}
                    onChange={(e) => setNewFulfillment(e.target.value as OrderStatus)}
                  >
                    <option value="pending">Unfulfilled (Pending)</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Fulfilled (Shipped)</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Payment Status</label>
                  <select 
                    value={newPayment}
                    onChange={(e) => setNewPayment(e.target.value as PaymentStatus)}
                  >
                    <option value="paid">Paid</option>
                    <option value="authorized">Authorized</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div className={styles.formGroupCheckbox}>
                  <label className={styles.checkboxContainer}>
                    <input 
                      type="checkbox" 
                      checked={newIsVip} 
                      onChange={(e) => setNewIsVip(e.target.checked)} 
                    />
                    <span>Mark Customer as VIP</span>
                  </label>
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setIsCreateModalOpen(false)}
                  className={styles.modalCancelBtn}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={styles.modalSubmitBtn}
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
