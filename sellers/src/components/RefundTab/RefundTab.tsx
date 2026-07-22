'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from './RefundTab.module.css';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';

interface Refund {
  id: string;
  orderId: string;
  customer: {
    name: string;
    email: string;
    initials: string;
  };
  reason: string;
  amount: number;
  status: string;
  date: string;
}

export default function RefundTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id || '';

  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters state
  const [activeTab, setActiveTab] = useState<'all' | 'requires_action' | 'processing'>('all');
  const [dateRange, setDateRange] = useState<'all' | '30days' | 'today' | 'yesterday'>('all');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'loading' } | null>(null);

  // Popover toggle states
  const [isDatePopoverOpen, setIsDatePopoverOpen] = useState(false);
  const [rowMenuOpenId, setRowMenuOpenId] = useState<string | null>(null);

  // Drawer options
  const [selectedReason, setSelectedReason] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState({
    Processed: true,
    Pending: true,
    Failed: true
  });

  const dateRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const fetchRefunds = async () => {
    if (!orgId) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(`http://localhost:3001/api/orders/seller-refunds?orgId=${orgId}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped: Refund[] = data.map((r: any) => {
            const initials = r.order?.customerName
              ? r.order.customerName.trim().split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
              : 'CU';
            const dateObj = new Date(r.createdAt);
            const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

            return {
              id: r.id,
              orderId: r.orderId,
              customer: {
                name: r.order?.customerName || 'Guest Customer',
                email: r.order?.guestEmail || '',
                initials
              },
              reason: r.reason || 'Requested by Customer',
              amount: Number(r.amountRefunded),
              status: 'Processed',
              date: `${dateStr}, ${timeStr}`
            };
          });
          setRefunds(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to fetch refunds:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRefunds();
  }, [orgId]);

  // Listen to Topbar actions
  useEffect(() => {
    const handleIssueRefund = () => triggerToast('Redirect to Orders to refund specific order transactions', 'success');
    const handleExportTrigger = () => handleExport();
    const handleProcessFirstPending = () => {
      const pending = refunds.find(r => r.status === 'Pending');
      if (pending) {
        handleProcessPendingRefund(pending.id);
      } else {
        triggerToast('No pending refunds requiring action.', 'success');
      }
    };
    const handleOpenDrawer = () => setIsFilterDrawerOpen(true);

    window.addEventListener('open-refund-modal', handleIssueRefund);
    window.addEventListener('open-export-modal', handleExportTrigger);
    window.addEventListener('process-first-pending-refund', handleProcessFirstPending);
    window.addEventListener('open-filter-drawer', handleOpenDrawer);

    return () => {
      window.removeEventListener('open-refund-modal', handleIssueRefund);
      window.removeEventListener('open-export-modal', handleExportTrigger);
      window.removeEventListener('process-first-pending-refund', handleProcessFirstPending);
      window.removeEventListener('open-filter-drawer', handleOpenDrawer);
    };
  }, [refunds]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isDatePopoverOpen && dateRef.current && !dateRef.current.contains(target)) {
        setIsDatePopoverOpen(false);
      }
      if (rowMenuOpenId && rowRefs.current[rowMenuOpenId] && !rowRefs.current[rowMenuOpenId]?.contains(target)) {
        setRowMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isDatePopoverOpen, rowMenuOpenId]);

  const triggerToast = (message: string, type: 'success' | 'loading' = 'success', duration = 3000) => {
    setToast({ message, type });
    if (type === 'success') {
      setTimeout(() => setToast(null), duration);
    }
  };

  const copyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    triggerToast(`Copied ID ${id}`, 'success');
  };

  const handleProcessPendingRefund = (refundId: string) => {
    setRowMenuOpenId(null);
    triggerToast(`Processing refund transfer...`, 'loading');

    setTimeout(() => {
      const updated = refunds.map(r => {
        if (r.id === refundId) {
          return { ...r, status: 'Processed' };
        }
        return r;
      });
      setRefunds(updated);
      setToast(null);
      triggerToast('Refund processed successfully!', 'success');
      logActivity(`Processed pending refund: ${refundId}`, 'success', 'ph-check-circle');
    }, 1500);
  };

  const handleExport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      triggerToast('Failed to open PDF print window.', 'success');
      return;
    }

    const totalRefundedVal = filteredRefunds.reduce((sum, r) => sum + r.amount, 0);
    const avgRefundVal = filteredRefunds.length > 0 ? totalRefundedVal / filteredRefunds.length : 0;
    const pendingRefundVal = filteredRefunds.filter(r => r.status === 'Pending').length;

    const tableRowsHtml = filteredRefunds.map(r => `
      <tr style="border-bottom: 1px solid #e2e8f0; font-size: 12px;">
        <td style="padding: 10px; font-family: monospace; font-weight: 600;">${r.id}</td>
        <td style="padding: 10px; font-family: monospace;">${r.orderId}</td>
        <td style="padding: 10px;">
          <div style="font-weight: 500;">${r.customer.name}</div>
          <div style="font-size: 11px; color: #64748b;">${r.customer.email}</div>
        </td>
        <td style="padding: 10px;">${r.reason}</td>
        <td style="padding: 10px; color: #dc2626; font-weight: 600;">-${formatCurrency(r.amount)}</td>
        <td style="padding: 10px;">
          <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 500; background-color: ${
            r.status === 'Processed' ? 'rgba(122, 140, 116, 0.1)' : r.status === 'Pending' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(220, 38, 38, 0.1)'
          }; color: ${
            r.status === 'Processed' ? '#7a8c74' : r.status === 'Pending' ? '#d97706' : '#dc2626'
          };">
            ${r.status}
          </span>
        </td>
        <td style="padding: 10px; text-align: right; color: #64748b;">${r.date}</td>
      </tr>
    `).join('');

    const html = `
      <html>
        <head>
          <title>Refunds Export - ${new Date().toLocaleDateString()}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; padding: 40px; background-color: #ffffff; }
            h1 { font-size: 24px; font-weight: 700; margin-bottom: 5px; color: #1e293b; }
            .subtitle { font-size: 14px; color: #64748b; margin-top: 0; margin-bottom: 25px; }
            .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; }
            .metric-card { border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; display: flex; flex-direction: column; background: #f8fafc; }
            .metric-title { font-size: 10px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
            .metric-value { font-size: 18px; font-weight: 700; color: #0f172a; font-family: monospace; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { text-align: left; padding: 12px 10px; border-bottom: 2px solid #cbd5e1; font-weight: 600; font-size: 11px; color: #475569; text-transform: uppercase; }
            tr:nth-child(even) { background-color: #f8fafc; }
          </style>
        </head>
        <body>
          <h1>Refunds History Report</h1>
          <p class="subtitle">Generated on ${new Date().toLocaleString()} &bull; Total Items: ${filteredRefunds.length}</p>
          
          <div class="metrics-grid">
            <div class="metric-card">
              <span class="metric-title">Total Refunded</span>
              <span class="metric-value">-${formatCurrency(totalRefundedVal)}</span>
            </div>
            <div class="metric-card">
              <span class="metric-title">Refund Count</span>
              <span class="metric-value">${filteredRefunds.length}</span>
            </div>
            <div class="metric-card">
              <span class="metric-title">Avg. Refund Amount</span>
              <span class="metric-value">-${formatCurrency(avgRefundVal)}</span>
            </div>
            <div class="metric-card">
              <span class="metric-title">Pending Refunds</span>
              <span class="metric-value">${pendingRefundVal}</span>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Refund ID</th>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Reason</th>
                <th>Amount</th>
                <th>Status</th>
                <th style="text-align: right;">Date Issued</th>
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

  const resetAllFilters = () => {
    setDateRange('all');
    setSelectedReason('all');
    setStatusFilter({
      Processed: true,
      Pending: true,
      Failed: true
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(Math.abs(amount));
  };

  // Filter pipeline
  const filteredRefunds = refunds.filter(r => {
    // 1. Tab check
    if (activeTab === 'requires_action' && r.status !== 'Pending') return false;
    if (activeTab === 'processing' && r.status !== 'Processing' && r.status !== 'Pending') return false;

    // 2. Date range check
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    if (dateRange === 'today' && !r.date.includes(todayStr)) return false;
    if (dateRange === 'yesterday' && !r.date.includes(yesterdayStr)) return false;

    // 3. Reason check
    if (selectedReason !== 'all' && r.reason !== selectedReason) return false;

    // 4. Status filter check
    if (!statusFilter[r.status as keyof typeof statusFilter]) return false;

    return true;
  });

  const hasActiveFilters = dateRange !== 'all' || selectedReason !== 'all' || !Object.values(statusFilter).every(Boolean);

  const renderSkeletonRow = (idx: number) => (
    <tr key={`skeleton-${idx}`} className={styles.tableRow} style={{ pointerEvents: 'none' }}>
      <td>
        <div className={styles.skeletonPulse} style={{ width: '100px', height: '16px', borderRadius: 4 }}></div>
      </td>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className={styles.skeletonPulse} style={{ width: '28px', height: '28px', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div className={styles.skeletonPulse} style={{ width: '80px', height: '12px', borderRadius: 3 }}></div>
            <div className={styles.skeletonPulse} style={{ width: '110px', height: '10px', borderRadius: 3 }}></div>
          </div>
        </div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: '90px', height: '20px', borderRadius: 10 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: '70px', height: '16px', borderRadius: 4 }}></div>
      </td>
      <td>
        <div className={styles.skeletonPulse} style={{ width: '75px', height: '20px', borderRadius: 4 }}></div>
      </td>
      <td style={{ textAlign: 'right' }}>
        <div className={styles.skeletonPulse} style={{ width: '80px', height: '16px', borderRadius: 4, marginLeft: 'auto' }}></div>
      </td>
      <td></td>
    </tr>
  );

  const totalRefunded = refunds.reduce((sum, r) => sum + r.amount, 0);
  const avgRefund = refunds.length > 0 ? totalRefunded / refunds.length : 0;
  const pendingCount = refunds.filter(r => r.status === 'Pending').length;

  return (
    <div className={styles.container}>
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

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <div className={styles.breadcrumbPath}>
            <span>Store</span>
            <span className={styles.breadcrumbSep}>/</span>
            <span className={styles.breadcrumbActive}>Refunds History</span>
          </div>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.btnSecondary} onClick={handleExport}>
            <i className="ph ph-export" style={{ marginRight: 6 }}></i> Export History
          </button>
        </div>
      </div>

      {/* Body */}
      <div className={styles.body}>
        {/* Metrics Grid */}
        <div className={styles.metricsGrid}>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Total Refunded</span>
            <div className={styles.metricRow}>
              {isLoading ? (
                <div className={styles.skeletonPulse} style={{ width: '120px', height: '24px', borderRadius: 4 }}></div>
              ) : (
                <span className={styles.metricValue}>-{formatCurrency(totalRefunded)}</span>
              )}
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Refund Count</span>
            <div className={styles.metricRow}>
              {isLoading ? (
                <div className={styles.skeletonPulse} style={{ width: '60px', height: '24px', borderRadius: 4 }}></div>
              ) : (
                <span className={styles.metricValue}>{refunds.length}</span>
              )}
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Avg. Refund Amount</span>
            <div className={styles.metricRow}>
              {isLoading ? (
                <div className={styles.skeletonPulse} style={{ width: '100px', height: '24px', borderRadius: 4 }}></div>
              ) : (
                <span className={styles.metricValue}>-{formatCurrency(avgRefund)}</span>
              )}
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Pending Refunds</span>
            <div className={styles.metricRow}>
              {isLoading ? (
                <div className={styles.skeletonPulse} style={{ width: '60px', height: '24px', borderRadius: 4 }}></div>
              ) : (
                <span className={styles.metricValue}>{pendingCount}</span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.tableContainer}>
          {/* Toolbar */}
          <div className={styles.toolbar}>
            <div className={styles.tabs}>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Refunds
              </button>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'requires_action' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('requires_action')}
              >
                Requires Action
              </button>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'processing' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('processing')}
              >
                Processing
              </button>
            </div>

            <div className={styles.toolbarFilters}>
              <div className={styles.dropdownBtnWrapper} ref={dateRef}>
                <button className={styles.filterBtnSolid} onClick={() => setIsDatePopoverOpen(!isDatePopoverOpen)}>
                  <i className="ph ph-calendar-blank"></i> 
                  {dateRange === 'all' && 'All Time'}
                  {dateRange === '30days' && 'Last 30 Days'}
                  {dateRange === 'today' && 'Today'}
                  {dateRange === 'yesterday' && 'Yesterday'}
                  <i className="ph ph-caret-down" style={{ fontSize: 10 }}></i>
                </button>

                {isDatePopoverOpen && (
                  <div className={styles.filterPopover}>
                    <button className={styles.popoverItem} onClick={() => { setDateRange('all'); setIsDatePopoverOpen(false); }}>All Time</button>
                    <button className={styles.popoverItem} onClick={() => { setDateRange('30days'); setIsDatePopoverOpen(false); }}>Last 30 Days</button>
                    <button className={styles.popoverItem} onClick={() => { setDateRange('today'); setIsDatePopoverOpen(false); }}>Today</button>
                    <button className={styles.popoverItem} onClick={() => { setDateRange('yesterday'); setIsDatePopoverOpen(false); }}>Yesterday</button>
                  </div>
                )}
              </div>

              <button className={`${styles.filterBtnSolid} ${hasActiveFilters ? styles.filterActive : ''}`} onClick={() => setIsFilterDrawerOpen(true)}>
                <i className="ph ph-faders"></i> Filter
                {hasActiveFilters && <span className={styles.activeIndicatorDot}></span>}
              </button>

              {hasActiveFilters && (
                <button className={styles.clearFiltersBtn} onClick={resetAllFilters}>
                  Clear All
                </button>
              )}
            </div>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Refund ID</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Date Issued</th>
                  <th style={{ width: 48, textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => renderSkeletonRow(idx))
                ) : filteredRefunds.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      <i className="ph ph-folder-open" style={{ fontSize: 32, marginBottom: '0.5rem', display: 'block' }}></i>
                      No refunds found matching the filters.
                    </td>
                  </tr>
                ) : (
                  filteredRefunds.map(r => {
                    let statusClass = styles.statusSuccess;
                    let statusDot = <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--brand-500)', marginRight: 4 }}></div>;
                    
                    if (r.status === 'Pending') {
                      statusClass = styles.statusPending;
                      statusDot = <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#f59e0b', marginRight: 4, animation: 'pulse 2s infinite' }}></div>;
                    } else if (r.status === 'Failed') {
                      statusClass = styles.statusFailed;
                      statusDot = <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#dc2626', marginRight: 4 }}></div>;
                    }

                    return (
                      <tr key={r.id} className={styles.tableRow}>
                        <td>
                          <div className={`${styles.refundId} ${styles.mono}`} onClick={() => copyId(r.id)}>
                            <i className="ph ph-arrow-u-down-left"></i> {r.id}
                            <button className={`${styles.copyBtn} ${copiedId === r.id ? styles.copySuccess : ''}`}>
                              <i className={copiedId === r.id ? 'ph-fill ph-check-circle' : 'ph ph-copy'}></i>
                            </button>
                          </div>
                          <div className={styles.orderRef}>
                            <Link href={`/orders/${r.orderId}`}>Ref: {r.orderId}</Link>
                          </div>
                        </td>
                        <td>
                          <div className={styles.customerCell}>
                            <div className={styles.avatar}>{r.customer.initials}</div>
                            <div className={styles.customerDetails}>
                              <span className={styles.customerName}>{r.customer.name}</span>
                              <span className={styles.customerEmail}>{r.customer.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={styles.reasonPill}>{r.reason}</span>
                        </td>
                        <td className={`${styles.amountRefund} ${styles.mono}`}>-{formatCurrency(r.amount)}</td>
                        <td>
                          <span className={`${styles.statusPill} ${statusClass}`}>
                            {statusDot}
                            {r.status}
                          </span>
                        </td>
                        <td className={styles.dateCell} style={{ textAlign: 'right' }}>
                          {r.date}
                        </td>
                        <td>
                          <div 
                            className={styles.rowMenuWrapper}
                            ref={el => { rowRefs.current[r.id] = el; }}
                          >
                            <button 
                              className={styles.actionBtn}
                              onClick={() => setRowMenuOpenId(rowMenuOpenId === r.id ? null : r.id)}
                            >
                              <i className="ph ph-dots-three-vertical"></i>
                            </button>

                            {rowMenuOpenId === r.id && (
                              <div className={styles.rowContextMenu}>
                                <div className={styles.contextHeader}>Actions &bull; {r.id}</div>
                                <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); copyId(r.id); }}>
                                  <i className="ph ph-copy"></i> Copy ID
                                </button>
                                {r.status === 'Pending' && (
                                  <button className={styles.contextItem} onClick={() => handleProcessPendingRefund(r.id)}>
                                    <i className="ph ph-check"></i> Process Refund
                                  </button>
                                )}
                                <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); handleExport(); }}>
                                  <i className="ph ph-file-pdf"></i> Download PDF
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.tableFooter}>
            <div className={styles.footerText}>
              Showing <span>1</span> to <span>{filteredRefunds.length}</span> of <span>{refunds.length}</span> refunds
            </div>
            <div className={styles.pagination}>
              <button className={styles.pageBtn} disabled><i className="ph ph-caret-double-left"></i></button>
              <button className={styles.pageBtn} disabled><i className="ph ph-caret-left"></i></button>
              <span className={styles.pageInfo}>1 / 1</span>
              <button className={styles.pageBtn} disabled><i className="ph ph-caret-right"></i></button>
              <button className={styles.pageBtn} disabled><i className="ph ph-caret-double-right"></i></button>
            </div>
          </div>

        </div>
      </div>

      {/* Slide-out Advanced Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className={styles.drawerOverlay} onClick={() => setIsFilterDrawerOpen(false)}>
          <div className={styles.drawerContent} onClick={e => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h3>Filter Refunds</h3>
              <button className={styles.drawerCloseBtn} onClick={() => setIsFilterDrawerOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.filterSection}>
                <label className={styles.sectionLabel}>Status Checklist</label>
                <div className={styles.checkboxGroup}>
                  {Object.keys(statusFilter).map(st => (
                    <label key={st} className={styles.checkboxLabel}>
                      <input 
                        type="checkbox" 
                        checked={statusFilter[st as keyof typeof statusFilter]}
                        onChange={e => setStatusFilter({
                          ...statusFilter,
                          [st]: e.target.checked
                        })}
                      />
                      <span>{st}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className={styles.filterSection}>
                <label className={styles.sectionLabel}>Refund Reason</label>
                <select 
                  className={styles.reasonSelect}
                  value={selectedReason}
                  onChange={e => setSelectedReason(e.target.value)}
                >
                  <option value="all">All Reasons</option>
                  <option value="Returned Items">Returned Items</option>
                  <option value="Fraudulent Charge">Fraudulent Charge</option>
                  <option value="Duplicate Order">Duplicate Order</option>
                  <option value="Requested by Customer">Requested by Customer</option>
                </select>
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <button className={styles.drawerResetBtn} onClick={resetAllFilters}>Reset Filters</button>
              <button className={styles.drawerApplyBtn} onClick={() => setIsFilterDrawerOpen(false)}>Apply Filters</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
