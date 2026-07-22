import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

export default function OrdersTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Cancellation states
  const [selectedOrderToCancel, setSelectedOrderToCancel] = useState<any | null>(null);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string>('');
  const [cancelReason, setCancelReason] = useState<string>('Incorrect items ordered');

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  useEffect(() => {
    if (!userId) return;

    const fetchOrders = async () => {
      try {
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

        const response = await fetch(`${API_URL}/orders/user-orders?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          setOrders(data);
        }
      } catch (err) {
        console.error('Failed to load user orders:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [userId]);

  const handleCancelOrder = async () => {
    if (!selectedOrderToCancel) return;
    setCancellingOrderId(selectedOrderToCancel.id);
    setCancelError('');

    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const response = await fetch(`${API_URL}/orders/${selectedOrderToCancel.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to cancel the order.');
      }

      const updated = await response.json();
      
      // Update local state orders list
      setOrders(prev => prev.map(o => o.id === updated.id ? { ...o, orderStatus: updated.orderStatus, paymentStatus: updated.paymentStatus } : o));
      setShowCancelConfirmModal(false);
      setSelectedOrderToCancel(null);
    } catch (err: any) {
      setCancelError(err.message || 'Failed to cancel order.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStepState = (status: string, step: number) => {
    const statusPriorityMap: Record<string, number> = {
      'pending': 1,
      'processing': 2,
      'dispatched': 3,
      'shipped': 3,
      'delivered': 4
    };
    
    const currentPriority = statusPriorityMap[status.toLowerCase()] || 1;
    
    if (currentPriority > step) {
      return 'completed';
    } else if (currentPriority === step) {
      return 'active';
    } else {
      return 'pending';
    }
  };

  const renderStepIcon = (state: string, defaultIcon: string) => {
    if (state === 'completed') {
      return (
        <div className="w-6 h-6 rounded-full bg-brand-500 text-white flex items-center justify-center border-2 border-white dark:border-dark-card mb-2 shadow-sm shrink-0">
          <i className="ph-bold ph-check text-[10px]"></i>
        </div>
      );
    } else if (state === 'active') {
      return (
        <div className="w-6 h-6 rounded-full bg-surface-card dark:bg-[#1A1D1B] text-brand-500 border-2 border-brand-500 mb-2 shadow-sm relative shrink-0">
          <div className="absolute inset-1 bg-brand-500 rounded-full animate-pulse"></div>
        </div>
      );
    } else {
      return (
        <div className="w-6 h-6 rounded-full bg-gray-100 dark:bg-[#1F2320] text-ink-muted border-2 border-white dark:border-dark-card mb-2 shadow-sm flex items-center justify-center shrink-0">
          <i className={`ph-fill ${defaultIcon} text-[10px]`}></i>
        </div>
      );
    }
  };

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
        <i className="ph ph-lock text-4xl text-ink-muted"></i>
        <h3 className="text-[15px] font-bold text-ink-dark dark:text-gray-200">Log in to view orders</h3>
        <p className="text-[12px] text-ink-muted max-w-xs leading-relaxed">
          Please log in to your account to review your purchase history and track active deliveries.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-ink-muted text-[12px] font-mono">Retrieving order history...</p>
      </div>
    );
  }

  // Filter orders based on active tab ('delivered' / 'cancelled' is archived, everything else is active)
  // Only display paid/refunded orders to the user in their profile order history
  const filteredOrders = orders.filter(order => {
    if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded') return false;
    const isInactive = order.orderStatus?.toLowerCase() === 'delivered' || order.orderStatus?.toLowerCase() === 'cancelled';
    return activeTab === 'archived' ? isInactive : !isInactive;
  });

  const totalOrders = filteredOrders.length;
  const totalPages = Math.ceil(totalOrders / pageSize);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <>
      <div className="flex justify-end mb-6">
        <div className="flex bg-white dark:bg-[#1A1D1B] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm">
          <button 
            onClick={() => setActiveTab('active')}
            className={`px-4 py-1.5 text-[12px] font-medium rounded-xs transition-colors btn-press ${activeTab === 'active' ? 'bg-surface-bg dark:bg-[#282D29] text-ink-dark dark:text-gray-200 shadow-sm border border-gray-200 dark:border-transparent' : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'}`}
          >
            Active
          </button>
          <button 
            onClick={() => setActiveTab('archived')}
            className={`px-4 py-1.5 text-[12px] font-medium rounded-xs transition-colors btn-press ${activeTab === 'archived' ? 'bg-surface-bg dark:bg-[#282D29] text-ink-dark dark:text-gray-200 shadow-sm border border-gray-200 dark:border-transparent' : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'}`}
          >
            Archived
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-8 shadow-sm">
          <i className="ph ph-shopping-bag-open text-4xl text-brand-500"></i>
          <h3 className="text-[15px] font-bold text-ink-dark dark:text-gray-200">No {activeTab} orders</h3>
          <p className="text-[12px] text-ink-muted max-w-xs leading-relaxed">
            There are no {activeTab} orders found in your profile history at this moment.
          </p>
        </div>
      ) : (
        <div className="flex flex-col space-y-6">
          {paginatedOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const firstItemTitle = order.items?.[0]?.product?.title || 'Product Item';
            const remainingCount = (order.items?.length || 0) - 1;
            const itemLabel = remainingCount > 0 
              ? `${firstItemTitle} + ${remainingCount} other item${remainingCount > 1 ? 's' : ''}`
              : firstItemTitle;

            const total = Number(order.totalAmount);

            return (
              <div 
                key={order.id}
                className="bg-surface-card dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all overflow-hidden flex flex-col group animate-[fadeIn_0.2s_ease-out]"
              >
                {/* Order Header */}
                <div className="bg-brand-50/20 dark:bg-brand-900/5 border-b border-gray-100 dark:border-dark-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-6 flex-wrap gap-y-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-0.5">Order #</span>
                      <span className="font-mono text-[13px] font-semibold text-ink-dark dark:text-gray-100">
                        {order.id.slice(0, 12)}...
                      </span>
                    </div>
                    <div className="h-8 w-px bg-gray-200 dark:bg-dark-border hidden sm:block"></div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-0.5">Order Date</span>
                      <span className="font-mono text-[12px] text-ink-dark dark:text-gray-200">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                    <div className="h-8 w-px bg-gray-200 dark:bg-dark-border hidden sm:block"></div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-0.5">Total</span>
                      <span className="font-mono text-[12px] font-bold text-brand-600 dark:text-brand-400">
                        Kes {total.toLocaleString('en-KE')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {order.paymentStatus === 'refunded' ? (
                      <span className="bg-red-50 text-red-750 dark:bg-red-500/10 dark:text-red-400 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-red-200 dark:border-red-500/25">
                        Refunded
                      </span>
                    ) : order.orderStatus?.toLowerCase() === 'cancelled' ? (
                      <span className="bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-400 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-gray-200 dark:border-dark-border">
                        Cancelled
                      </span>
                    ) : order.orderStatus?.toLowerCase() === 'delivered' ? (
                      <span className="bg-emerald-50 text-emerald-705 dark:bg-emerald-500/10 dark:text-emerald-400 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-emerald-200/50 dark:border-emerald-500/25">
                        Delivered
                      </span>
                    ) : (
                      <span className="bg-blue-50 text-blue-755 dark:bg-blue-500/10 dark:text-blue-400 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-blue-200 dark:border-blue-500/25 animate-pulse">
                        {order.orderStatus || 'Pending'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Logistics Timeline */}
                {order.orderStatus?.toLowerCase() !== 'delivered' && order.orderStatus?.toLowerCase() !== 'cancelled' && (
                  <div className="p-6 border-b border-gray-100 dark:border-dark-border bg-white dark:bg-dark-card">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-[12px] font-semibold text-ink-dark dark:text-gray-100 flex items-center capitalize font-mono">
                        <i className="ph-fill ph-truck mr-2 text-brand-500"></i> 
                        Status: {order.orderStatus}
                      </h3>
                    </div>

                    {/* Tracker Progress Bar */}
                    <div className="relative w-full max-w-xl mx-auto flex justify-between pt-2">
                      <div className="absolute top-[20px] left-[24px] right-[24px] h-px z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(to right, currentColor 33%, transparent 0%)', backgroundPosition: 'bottom', backgroundSize: '6px 1px', backgroundRepeat: 'repeat-x' }}></div>
                      
                      {/* Step 1: Placed */}
                      <div className="flex flex-col items-center relative z-10 w-24">
                        {renderStepIcon(getStepState(order.orderStatus, 1), 'ph-notepad')}
                        <span className="text-[9px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider text-center">Placed</span>
                      </div>

                      {/* Step 2: Processing */}
                      <div className="flex flex-col items-center relative z-10 w-24">
                        {renderStepIcon(getStepState(order.orderStatus, 2), 'ph-gear')}
                        <span className="text-[9px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider text-center">Processing</span>
                      </div>

                      {/* Step 3: On the Way */}
                      <div className="flex flex-col items-center relative z-10 w-24">
                        {renderStepIcon(getStepState(order.orderStatus, 3), 'ph-truck')}
                        <span className="text-[9px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider text-center">On the Way</span>
                      </div>

                      {/* Step 4: Delivered */}
                      <div className="flex flex-col items-center relative z-10 w-24">
                        {renderStepIcon(getStepState(order.orderStatus, 4), 'ph-house')}
                        <span className="text-[9px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider text-center">Delivered</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Items Footer Row */}
                <div className="p-4 bg-[#FAFAFA] dark:bg-[#1A1D1B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      {order.items?.slice(0, 3).map((item: any, idx: number) => {
                        const img = item.product?.media?.[0] || item.product?.image || 'https://placehold.co/100x100/D1D5DB/4B5563?text=P';
                        return (
                          <div 
                            key={item.id} 
                            style={{ zIndex: 10 - idx }} 
                            className={`w-9 h-9 rounded-sm border-2 border-white dark:border-[#161917] relative overflow-hidden bg-gray-100 dark:bg-[#1F2320] transition-transform duration-200 hover:translate-x-2 ${idx > 0 ? '-ml-4' : ''}`}
                            title={item.product?.title}
                          >
                            <img src={img} className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200 leading-tight">
                        {itemLabel}
                      </span>
                      <span className="text-[10px] text-ink-muted dark:text-gray-500">
                        Secure buyer checkout transaction
                      </span>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-4 py-1.5 rounded-sm text-[12px] font-medium hover:border-brand-400 dark:hover:border-brand-500 transition-colors shadow-sm btn-press shrink-0 w-full sm:w-auto text-center"
                  >
                    {isExpanded ? 'Hide Details' : 'View Order Details'}
                  </button>
                </div>

                {/* Expanded Details Accordion */}
                {isExpanded && (
                  <div className="border-t border-gray-100 dark:border-dark-border p-6 bg-gray-50/50 dark:bg-dark-bg/25 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Delivery destination details */}
                      <div>
                        <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-2 font-mono">Delivery Details</h4>
                        <div className="flex flex-col text-[12px] text-ink-dark dark:text-gray-300 space-y-0.5">
                          <span className="font-semibold text-ink-dark dark:text-gray-100">{order.customerName}</span>
                          <span>{order.deliveryAddress}</span>
                          {order.guestPhone && (
                            <span className="font-mono text-[11px] text-ink-muted mt-1.5 pt-1.5 border-t border-gray-100 dark:border-[#1F2320]">
                              Phone: {order.guestPhone}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Payment authentication details */}
                      <div>
                        <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-2 font-mono">Payment Status</h4>
                        <div className="flex flex-col text-[12px] text-ink-dark dark:text-gray-300 space-y-1">
                          <div className={`flex items-center space-x-2 font-bold uppercase tracking-wider text-[10px] ${
                            order.paymentStatus === 'refunded' ? 'text-red-650 dark:text-red-400' : 'text-brand-600 dark:text-brand-400'
                          }`}>
                            <i className={order.paymentStatus === 'refunded' ? "ph-fill ph-x-circle text-base" : "ph-fill ph-check-circle text-base"}></i>
                            <span>{order.paymentStatus} via Secure Card</span>
                          </div>
                          <span className="text-[10px] text-ink-muted">
                            {order.paymentStatus === 'refunded' ? 'Refunded back to buyer wallet balance' : 'Authorized securely and escrowed'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Itemized breakdown receipt */}
                    <div className="border-t border-gray-100 dark:border-dark-border pt-4">
                      <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-3 font-mono">Itemized Receipt</h4>
                      <div className="space-y-3">
                        {order.items?.map((item: any) => {
                          const product = item.product;
                          const image = product?.media?.[0] || product?.image || 'https://placehold.co/100x100/E8E6E1/8A9A86?text=Product';
                          return (
                            <div key={item.id} className="flex items-center justify-between text-[12px] bg-white dark:bg-[#1A1D1B] border border-gray-100 dark:border-dark-border p-2 rounded-xs">
                              <div className="flex items-center space-x-3 min-w-0">
                                <img src={image} alt={product?.title} className="w-8 h-8 rounded-xs object-cover border border-gray-200 dark:border-dark-border" />
                                <span className="truncate font-medium text-ink-dark dark:text-gray-200">{product?.title || 'Product Item'}</span>
                                <span className="font-mono text-ink-muted text-[11px]">x{item.quantity}</span>
                              </div>
                              <span className="font-mono text-ink-dark dark:text-gray-300">
                                Kes {Number(item.price).toLocaleString('en-KE')}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Cancel Order Action */}
                    {(order.orderStatus?.toLowerCase() === 'processing' || order.orderStatus?.toLowerCase() === 'pending') && (
                      <div className="pt-4 border-t border-gray-100 dark:border-dark-border flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderToCancel(order);
                            setCancelReason('Incorrect items ordered');
                            setShowCancelConfirmModal(true);
                          }}
                          className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/25 rounded-sm transition-colors btn-press flex items-center gap-1.5"
                        >
                          <i className="ph ph-x-circle text-sm"></i> Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-dark-border/40 text-[12px] font-medium text-ink-muted">
              <span>Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalOrders)} of {totalOrders} orders</span>
              <div className="flex items-center space-x-1.5 bg-white dark:bg-[#1A1D1B] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm">
                <button
                  type="button"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 rounded-xs transition-colors hover:text-ink-dark disabled:opacity-30 disabled:pointer-events-none hover:bg-gray-50 dark:hover:bg-dark-hover font-semibold"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pNum = idx + 1;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setCurrentPage(pNum)}
                      className={`px-3 py-1.5 rounded-xs font-mono font-bold transition-all ${currentPage === pNum ? 'bg-brand-500 text-white shadow-dense' : 'hover:bg-gray-50 dark:hover:bg-dark-hover hover:text-ink-dark'}`}
                    >
                      {pNum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 rounded-xs transition-colors hover:text-ink-dark disabled:opacity-30 disabled:pointer-events-none hover:bg-gray-50 dark:hover:bg-dark-hover font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cancel Order Confirmation Modal */}
      {showCancelConfirmModal && selectedOrderToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1A1D1B] w-full max-w-[420px] rounded-sm shadow-2xl p-6 border border-gray-200 dark:border-dark-border animate-[fadeIn_0.2s_ease-out] space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">
                <i className="ph-bold ph-warning-octagon text-lg"></i>
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h3 className="font-bold text-[14px] text-ink-dark dark:text-gray-100 uppercase tracking-wider font-mono">
                  Cancel Order?
                </h3>
                <p className="text-[12px] text-ink-muted dark:text-gray-405 leading-relaxed">
                  Are you sure you want to cancel order <span className="font-mono font-bold text-ink-dark dark:text-gray-200">#{selectedOrderToCancel.id.slice(0, 12)}</span>?
                </p>
                {selectedOrderToCancel.paymentStatus === 'paid' && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-500/5 p-2 rounded-xs border border-emerald-100 dark:border-emerald-500/10 mt-2">
                    A full refund of Kes {Number(selectedOrderToCancel.totalAmount).toLocaleString('en-KE')} will be credited back to your wallet balance instantly.
                  </p>
                )}
                <div className="mt-4 space-y-1.5 text-left">
                  <label className="text-[10px] font-bold text-ink-muted uppercase tracking-wider block">
                    Reason for cancellation
                  </label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full text-[12px] bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-xs px-2.5 py-1.5 focus:border-brand-500 outline-none text-ink-dark dark:text-gray-200"
                  >
                    <option value="Incorrect items ordered">Incorrect items ordered</option>
                    <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                    <option value="Changed my mind">Changed my mind</option>
                    <option value="Delivery time is too long">Delivery time is too long</option>
                    <option value="Other reason">Other reason</option>
                  </select>
                </div>
                {cancelError && (
                  <p className="text-[11px] text-red-650 dark:text-red-400 font-bold bg-red-50 dark:bg-red-500/5 p-2 rounded-xs border border-red-100 dark:border-red-500/10 mt-2">
                    {cancelError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={!!cancellingOrderId}
                onClick={() => {
                  setShowCancelConfirmModal(false);
                  setSelectedOrderToCancel(null);
                  setCancelError('');
                }}
                className="px-4 py-2 border border-gray-250 dark:border-dark-border text-ink-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-sm text-[12px] font-semibold transition-colors btn-press"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={!!cancellingOrderId}
                onClick={handleCancelOrder}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-sm text-[12px] font-semibold transition-colors btn-press flex items-center gap-1.5"
              >
                {cancellingOrderId ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancel</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
