'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './OrderDetail.module.css';
import { logActivity } from '@/lib/audit-logger';

export default function OrderDetail({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fulfillment Modal State
  const [isFulfillModalOpen, setIsFulfillModalOpen] = useState(false);
  const [method, setMethod] = useState<'MATATU_SACCO' | 'COURIER' | 'RIDER' | 'PICKUP'>('MATATU_SACCO');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [pickupOffice, setPickupOffice] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [successMsgText, setSuccessMsgText] = useState('');

  const getWhatsAppMessage = (currentOrder: any) => {
    if (!currentOrder) return '';
    const carrier = carrierName || currentOrder.fulfillment?.carrierName || '';
    const tracking = trackingNumber || currentOrder.fulfillment?.trackingNumber || '';
    const plate = vehiclePlate || currentOrder.fulfillment?.vehiclePlate || '';
    const phone = driverPhone || currentOrder.fulfillment?.driverPhone || '';
    const office = pickupOffice || currentOrder.fulfillment?.pickupOffice || '';
    
    let carrierTypeLabel = 'Matatu Sacco';
    if (method === 'COURIER') carrierTypeLabel = 'Courier Service';
    if (method === 'RIDER') carrierTypeLabel = 'Boda Rider';
    if (method === 'PICKUP') carrierTypeLabel = 'Counter Pickup';

    return `Hi ${currentOrder.customerName}, your order #${currentOrder.id} from our shop has been dispatched!\n` +
      `🚌 Mode: ${carrierTypeLabel}\n` +
      `🏢 Carrier: ${carrier}\n` +
      (tracking ? `🔢 Booking Receipt/Ref: ${tracking}\n` : '') +
      (plate ? `🚗 Vehicle Plate: ${plate}\n` : '') +
      (phone ? `📞 Driver Contact: ${phone}\n` : '') +
      (office ? `📍 Pickup Office/Stage: ${office}\n` : '') +
      `Thank you for shopping with us!`;
  };

  const handleCopyNotification = () => {
    navigator.clipboard.writeText(getWhatsAppMessage(order));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFulfillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carrierName) {
      alert('Carrier / Sacco name is required');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`http://localhost:3001/api/orders/${order.id}/fulfill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          method,
          carrierName,
          trackingNumber: trackingNumber || undefined,
          vehiclePlate: method === 'MATATU_SACCO' ? vehiclePlate : undefined,
          driverPhone: method === 'MATATU_SACCO' || method === 'RIDER' ? driverPhone : undefined,
          pickupOffice: method !== 'PICKUP' ? pickupOffice : undefined,
          notes: notes || undefined
        })
      });

      if (!res.ok) {
        throw new Error('Fulfillment failed');
      }

      const updated = await res.json();
      setOrder(updated.order);
      setIsFulfillModalOpen(false);
      await logActivity(`Fulfilled order #${order.id} via ${method}`, 'success', 'ph-package');
      
      const msg = getWhatsAppMessage(updated.order);
      setSuccessMsgText(msg);
      setIsSuccessModalOpen(true);
      
      // Auto copy
      try {
        navigator.clipboard.writeText(msg);
      } catch (copyErr) {
        console.error('Failed to copy to clipboard automatically', copyErr);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to fulfill order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchOrderDetails = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}`);
      if (!res.ok) {
        throw new Error('Order not found on server');
      }
      const data = await res.json();
      setOrder(data);
    } catch (err: any) {
      console.error('Error fetching order details:', err);
      setError(err.message || 'Failed to load order details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  useEffect(() => {
    if (order) {
      window.dispatchEvent(new CustomEvent('order-loaded', { detail: order }));
    }
  }, [order]);

  useEffect(() => {
    const handleTriggerFulfill = () => {
      setIsFulfillModalOpen(true);
    };
    window.addEventListener('trigger-fulfill-order', handleTriggerFulfill);
    return () => {
      window.removeEventListener('trigger-fulfill-order', handleTriggerFulfill);
    };
  }, []);

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.contentInner}>
            <div className="animate-pulse space-y-6">
              <div className="h-10 bg-gray-200 dark:bg-zinc-800 rounded w-1/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-zinc-800 rounded w-1/3"></div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div className="h-48 bg-gray-200 dark:bg-zinc-800 rounded"></div>
                  <div className="h-32 bg-gray-200 dark:bg-zinc-800 rounded"></div>
                </div>
                <div className="space-y-4">
                  <div className="h-32 bg-gray-200 dark:bg-zinc-800 rounded"></div>
                  <div className="h-32 bg-gray-200 dark:bg-zinc-800 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.contentInner} style={{ textAlign: 'center', padding: '40px 0' }}>
            <i className="ph ph-warning-circle" style={{ fontSize: 48, color: '#EF4444', marginBottom: 16 }}></i>
            <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Order Not Found</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{error || 'This order does not exist or has been deleted.'}</p>
            <Link href="/portal/orders" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition" style={{ textDecoration: 'none' }}>
              Back to Orders List
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const subtotal = order.items?.reduce((sum: number, item: any) => sum + (Number(item.price) * item.quantity), 0) || 0;
  const total = Number(order.totalAmount);
  const initials = order.customerName.split(' ').map((n: any) => n[0]).join('').slice(0, 2).toUpperCase() || 'CU';

  const dateObj = new Date(order.createdAt);
  const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const formattedTime = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  // Checkout timeline variables
  let checkoutStartedText = '';
  let checkoutCompletedText = '';
  if (order.analytics?.purchaseDurationSeconds) {
    const startTs = new Date(dateObj.getTime() - order.analytics.purchaseDurationSeconds * 1000);
    checkoutStartedText = startTs.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    checkoutCompletedText = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  }

  // Fulfillment Badge Helper
  let fulfillmentClass = styles.pillUnfulfilled;
  let fulfillmentLabel = 'Unfulfilled';
  if (order.orderStatus === 'shipped') {
    fulfillmentClass = styles.pillPaid;
    fulfillmentLabel = 'Fulfilled';
  } else if (order.orderStatus === 'processing') {
    fulfillmentClass = styles.pillUnfulfilled;
    fulfillmentLabel = 'Processing';
  } else if (order.orderStatus === 'cancelled') {
    fulfillmentClass = styles.pillUnfulfilled; // generic
    fulfillmentLabel = 'Cancelled';
  }

  // Payment Badge Helper
  let paymentClass = styles.pillPaid;
  let paymentLabel = 'Paid';
  if (order.paymentStatus === 'pending') {
    paymentClass = styles.pillUnfulfilled;
    paymentLabel = 'Unpaid';
  } else if (order.paymentStatus === 'refunded') {
    paymentClass = styles.pillUnfulfilled;
    paymentLabel = 'Refunded';
  }

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.contentInner}>
          
          {/* Title & Meta */}
          <div className={styles.titleSection}>
            <div className={styles.titleRow}>
              <h1 className={styles.orderId}>#{order.id}</h1>
              <span className={`${styles.pill} ${paymentClass}`}>{paymentLabel}</span>
              <span className={`${styles.pill} ${fulfillmentClass}`}>
                {order.orderStatus === 'pending' && <span className={styles.pulseDot}></span>}
                {fulfillmentLabel}
              </span>
            </div>
            <div className={styles.metaText}>
              <span>Placed on {formattedDate} at {formattedTime}</span>
              <span style={{ display: 'flex', alignItems: 'center' }}>
                <i className="ph ph-storefront" style={{ marginRight: 4 }}></i> Mpesa checkout / counter pickup
              </span>
            </div>
          </div>

          <div className={styles.grid}>
            
            {/* Left Column */}
            <div className={styles.colLeft}>
              
              {/* Line Items Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>
                    {order.orderStatus === 'shipped' ? 'Fulfilled Items' : 'Unfulfilled Items'} ({order.items?.length || 0})
                  </h2>
                </div>
                <div>
                  {order.items?.map((item: any) => {
                    const itemImage = item.product.media && item.product.media.length > 0 
                      ? item.product.media[0] 
                      : 'https://placehold.co/128x128/E1E5DF/62735C?text=Product';
                    return (
                      <div key={item.id} className={styles.itemRow}>
                        <div className={styles.itemImage}>
                          <img src={itemImage} alt={item.product.title} />
                        </div>
                        <div className={styles.itemDetails}>
                          <div>
                            <span className={styles.itemName}>{item.product.title}</span>
                            <div className={styles.itemVariant}>Category: {item.product.category}</div>
                            <div className={styles.itemSku}>SKU: {item.product.sku}</div>
                          </div>
                          <div className={styles.itemPriceCol}>
                            <div className={styles.itemPrice}>Kes {Number(item.price).toLocaleString('en-KE')}</div>
                            <div className={styles.itemQty}>x {item.quantity}</div>
                          </div>
                        </div>
                        <div className={styles.itemTotalCol}>
                          <div className={styles.itemTotal}>Kes {Number(Number(item.price) * item.quantity).toLocaleString('en-KE')}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className={styles.cardFooter}>
                  <span className={styles.cardFooterText}>
                    <i className="ph ph-package" style={{ marginRight: 6, fontSize: 16 }}></i> All items are in stock at Main Warehouse
                  </span>
                </div>
              </div>

              {/* Payment Summary */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Payment Summary</h2>
                  <span className={styles.summaryHeaderMeta}>Payment via {order.paymentMethod?.toUpperCase() || 'MPESA'}</span>
                </div>
                <div className={styles.summaryBody}>
                  <div className={styles.summaryRow}>
                    <span>Subtotal ({order.items?.length || 0} item{order.items?.length === 1 ? '' : 's'})</span>
                    <span className={styles.summaryValue}>Kes {subtotal.toLocaleString('en-KE')}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Shipping</span>
                    <span className={styles.summaryValue}>Kes 0.00</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>Tax</span>
                    <span className={styles.summaryValue}>Kes 0.00</span>
                  </div>
                  
                  <div className={styles.summaryDivider}></div>
                  
                  <div className={styles.summaryTotalRow}>
                    <span className={styles.summaryTotalLabel}>Total</span>
                    <span className={styles.summaryTotalValue}>Kes {total.toLocaleString('en-KE')}</span>
                  </div>

                  <div className={styles.paidBanner}>
                    <div className={styles.paidBannerText}>
                      <i className={`ph-fill ph-check-circle ${styles.paidBannerIcon}`}></i>
                      {order.paymentStatus === 'paid' ? 'Paid by customer' : order.paymentStatus === 'refunded' ? 'Refunded' : 'Unpaid / Pending'}
                    </div>
                    <span className={styles.summaryTotalLabel}>Kes {total.toLocaleString('en-KE')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className={styles.colRight}>
              
              {/* Fulfillment Tracking Info */}
              {order.fulfillment && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>Fulfillment Details</h2>
                    <span style={{ fontSize: 11, color: '#10B981', display: 'flex', alignItems: 'center', fontWeight: 500 }}>
                      <span className={styles.pulseDot} style={{ backgroundColor: '#10B981', marginRight: 4 }}></span> Dispatched
                    </span>
                  </div>
                  <div className={styles.tagsBody} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Fulfillment Method</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <i className={`ph ph-${
                          order.fulfillment.method === 'MATATU_SACCO' ? 'van' : 
                          order.fulfillment.method === 'COURIER' ? 'truck' : 
                          order.fulfillment.method === 'RIDER' ? 'moped' : 'storefront'
                        }`}></i>
                        {order.fulfillment.method === 'MATATU_SACCO' ? 'Matatu Sacco' : 
                         order.fulfillment.method === 'COURIER' ? 'Courier Service' : 
                         order.fulfillment.method === 'RIDER' ? 'Local Rider' : 'Counter Pickup'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Carrier Name</span>
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{order.fulfillment.carrierName}</span>
                    </div>

                    {order.fulfillment.vehiclePlate && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Vehicle Plate</span>
                        <span 
                          style={{ 
                            fontWeight: 600, 
                            color: 'var(--text-primary)', 
                            backgroundColor: 'var(--bg-color)', 
                            border: '1px solid var(--border-color)',
                            padding: '2px 6px', 
                            borderRadius: 4, 
                            fontFamily: 'monospace',
                            fontSize: 12
                          }}
                        >
                          {order.fulfillment.vehiclePlate}
                        </span>
                      </div>
                    )}

                    {order.fulfillment.driverPhone && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Driver Phone</span>
                        <span style={{ fontWeight: 500 }}>
                          <a 
                            href={`tel:${order.fulfillment.driverPhone}`} 
                            style={{ 
                              color: 'var(--brand-600)', 
                              textDecoration: 'none', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: 4,
                              fontWeight: 600
                            }}
                          >
                            <i className="ph ph-phone-call"></i>
                            {order.fulfillment.driverPhone}
                          </a>
                        </span>
                      </div>
                    )}

                    {order.fulfillment.trackingNumber && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Waybill / Receipt #</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                          {order.fulfillment.trackingNumber}
                        </span>
                      </div>
                    )}

                    {order.fulfillment.pickupOffice && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Pickup Location</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)', textAlign: 'right', maxWidth: '60%' }}>
                          {order.fulfillment.pickupOffice}
                        </span>
                      </div>
                    )}

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 4 }}>
                      <button 
                        onClick={handleCopyNotification} 
                        className={styles.btnSecondary} 
                        style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '8px 12px' }}
                      >
                        <i className={`ph ${copied ? 'ph-check' : 'ph-whatsapp-logo'}`} style={{ marginRight: 6, color: copied ? '#10B981' : '#25D366' }}></i>
                        {copied ? 'Copied Details!' : 'Copy WhatsApp Message'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Customer */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Customer</h2>
                </div>
                <div className={styles.customerBody}>
                  <div className={styles.customerProfile}>
                    <div className={styles.customerAvatar}>{initials}</div>
                    <div>
                      <span className={styles.customerName}>{order.customerName}</span>
                      <div className={styles.customerMeta}>Verified customer</div>
                    </div>
                  </div>
                  <div className={styles.infoLine}>
                    <i className={`ph ph-envelope-simple ${styles.infoIcon}`}></i>
                    <a href={`mailto:${order.guestEmail}`}>{order.guestEmail || 'No email provided'}</a>
                  </div>
                  {order.guestPhone && (
                    <div className={styles.infoLine}>
                      <i className={`ph ph-phone ${styles.infoIcon}`}></i>
                      <span>{order.guestPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Shipping Address */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Delivery Address</h2>
                </div>
                <div className={styles.addressBody}>
                  <div className={styles.addressText}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{order.customerName}</span><br/>
                    {order.deliveryAddress}
                  </div>
                  <div className={styles.addressMapIcon}>
                    <i className="ph ph-map-pin"></i>
                  </div>
                </div>
              </div>

              {/* Conversion Analytics / Insights */}
              {order.analytics && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>Conversion Insights</h2>
                    <span style={{ fontSize: 11, color: '#10B981', display: 'flex', alignItems: 'center', fontWeight: 500 }}>
                      <span className={styles.pulseDot} style={{ backgroundColor: '#10B981', marginRight: 4 }}></span> Active Conversion
                    </span>
                  </div>
                  <div className={styles.tagsBody} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {order.analytics.deviceType && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Device & OS</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <i className={`ph ph-${order.analytics.deviceType === 'desktop' ? 'monitor' : order.analytics.deviceType === 'mobile' ? 'phone' : 'tablet'}`}></i>
                          {order.analytics.deviceType.charAt(0).toUpperCase() + order.analytics.deviceType.slice(1)} ({order.analytics.os || 'Unknown OS'})
                        </span>
                      </div>
                    )}
                    {order.analytics.browser && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Browser</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{order.analytics.browser}</span>
                      </div>
                    )}
                    {(order.analytics.city || order.analytics.country) && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Location</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <i className="ph ph-globe"></i>
                          {[order.analytics.city, order.analytics.region, order.analytics.country].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}
                    {checkoutStartedText && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Started Checkout</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{checkoutStartedText}</span>
                      </div>
                    )}
                    {checkoutCompletedText && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Completed Order</span>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{checkoutCompletedText}</span>
                      </div>
                    )}
                    {order.analytics.purchaseDurationSeconds && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Checkout Duration</span>
                        <span style={{ fontWeight: 500, color: '#10B981' }}>{order.analytics.purchaseDurationSeconds} seconds</span>
                      </div>
                    )}

                    {/* Discount Codes & Promotions info */}
                    {(order.analytics?.discountCode || order.promotionInfo) && (
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 4 }}>
                        <label className={styles.inputLabel} style={{ marginBottom: 6 }}>Discount Applied</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span 
                              style={{ 
                                fontFamily: 'monospace', 
                                backgroundColor: 'rgba(16, 185, 129, 0.1)', 
                                color: '#10B981', 
                                padding: '2px 6px', 
                                borderRadius: '4px', 
                                fontWeight: 600,
                                fontSize: 12
                              }}
                            >
                              <i className="ph ph-tag" style={{ marginRight: 4 }}></i>
                              {order.promotionInfo?.code || order.analytics?.discountCode}
                            </span>
                            {order.promotionInfo && (
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                ({order.promotionInfo.discountType === 'PERCENTAGE' ? `${order.promotionInfo.discountValue}% Off` : `Kes ${Number(order.promotionInfo.discountValue).toLocaleString('en-KE')} Off`})
                              </span>
                            )}
                          </div>
                          
                          {order.promotionInfo && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <div>Scope: <strong style={{ color: 'var(--text-primary)' }}>{order.promotionInfo.scope === 'ALL' ? 'All products' : 'Specific products'}</strong></div>
                              {order.promotionInfo.influencer && (
                                <div>
                                  Partner: <strong style={{ color: 'var(--text-primary)' }}>@{order.promotionInfo.influencer.username}</strong>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {(order.analytics.utmSource || order.analytics.referrer) && (
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 4 }}>
                        <label className={styles.inputLabel} style={{ marginBottom: 6 }}>Acquisition Campaign</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                          {order.analytics.utmSource && (
                            <div><span style={{ color: 'var(--text-muted)' }}>Source:</span> <strong style={{ color: 'var(--text-primary)' }}>{order.analytics.utmSource}</strong></div>
                          )}
                          {order.analytics.utmMedium && (
                            <div><span style={{ color: 'var(--text-muted)' }}>Medium:</span> <strong style={{ color: 'var(--text-primary)' }}>{order.analytics.utmMedium}</strong></div>
                          )}
                          {order.analytics.utmCampaign && (
                            <div><span style={{ color: 'var(--text-muted)' }}>Campaign:</span> <strong style={{ color: 'var(--text-primary)' }}>{order.analytics.utmCampaign}</strong></div>
                          )}
                          {order.analytics.referrer && (
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                              <span style={{ color: 'var(--text-muted)' }}>Referrer:</span> <span style={{ color: 'var(--text-secondary)' }} title={order.analytics.referrer}>{order.analytics.referrer}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tags & Notes */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Tags & Notes</h2>
                </div>
                <div className={styles.tagsBody}>
                  <div>
                    <label className={styles.inputLabel}>Internal Notes</label>
                    <textarea className={styles.textarea} rows={2} placeholder="Add a note..."></textarea>
                  </div>
                  <div>
                    <label className={styles.inputLabel}>Tags</label>
                    <div className={styles.tagsContainer}>
                      <span className={styles.tag}>
                        online-order
                      </span>
                      <span className={styles.tag}>
                        mpesa
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Timeline Full Width Bottom */}
          <div className={styles.card} style={{ marginTop: '0.5rem', marginBottom: '2rem' }}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Timeline</h2>
            </div>
            <div className={styles.timelineBody}>
              <div className={styles.timelineList}>
                
                {order.fulfillment && (
                  <div className={styles.timelineItem}>
                    <div className={styles.timelineLine}></div>
                    <div className={`${styles.timelineIcon} ${styles.iconPrimary}`} style={{ backgroundColor: '#10B981' }}>
                      <i className="ph ph-van" style={{ fontSize: 12 }}></i>
                    </div>
                    <div className={styles.timelineContent}>
                      <div className={styles.timelineRow}>
                        <span className={styles.timelineText}>
                          Order Dispatched via {order.fulfillment.carrierName}
                        </span>
                        <span className={styles.timelineTime}>
                          {new Date(order.fulfillment.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <div className={styles.timelineSubtext} style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                        {order.fulfillment.method === 'MATATU_SACCO' && (
                          <span>Vehicle Plate: <strong>{order.fulfillment.vehiclePlate}</strong> | Driver Contact: <strong>{order.fulfillment.driverPhone}</strong></span>
                        )}
                        {order.fulfillment.pickupOffice && (
                          <span>Collect at Stage/Office: <strong>{order.fulfillment.pickupOffice}</strong></span>
                        )}
                        {order.fulfillment.trackingNumber && (
                          <span>Waybill/Receipt #: <strong>{order.fulfillment.trackingNumber}</strong></span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className={styles.timelineItem}>
                  <div className={styles.timelineLine}></div>
                  <div className={`${styles.timelineIcon} ${styles.iconPrimary}`}>
                    <i className="ph ph-credit-card" style={{ fontSize: 12 }}></i>
                  </div>
                  <div className={styles.timelineContent}>
                    <div className={styles.timelineRow}>
                      <span className={styles.timelineText}>
                        Payment of Kes {total.toLocaleString('en-KE')} confirmed via {order.paymentMethod?.toUpperCase() || 'MPESA'}
                      </span>
                      <span className={styles.timelineTime}>{formattedDate}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.timelineItem}>
                  <div className={styles.timelineLine}></div>
                  <div className={`${styles.timelineIcon} ${styles.iconSecondary}`}>
                    <i className="ph ph-shopping-bag" style={{ fontSize: 12 }}></i>
                  </div>
                  <div className={styles.timelineContent}>
                    <div className={styles.timelineRow}>
                      <span className={styles.timelineText}>Order created</span>
                      <span className={styles.timelineTime}>{formattedDate}</span>
                    </div>
                    <div className={styles.timelineSubtext}>Customer checkout completed.</div>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Fulfillment Modal Overlay */}
      {isFulfillModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsFulfillModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Fulfill Order & Dispatch</h3>
              <button className={styles.modalClose} onClick={() => setIsFulfillModalOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>
            <form onSubmit={handleFulfillSubmit}>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label className={styles.inputLabel}>Delivery Method</label>
                  <div className={styles.radioCards}>
                    <div 
                      className={`${styles.radioCard} ${method === 'MATATU_SACCO' ? styles.radioCardActive : ''}`}
                      onClick={() => {
                        setMethod('MATATU_SACCO');
                        setCarrierName('');
                      }}
                    >
                      <i className={`ph ph-van ${styles.radioCardIcon}`}></i>
                      <span className={styles.radioCardLabel}>Matatu Sacco</span>
                    </div>
                    <div 
                      className={`${styles.radioCard} ${method === 'COURIER' ? styles.radioCardActive : ''}`}
                      onClick={() => {
                        setMethod('COURIER');
                        setCarrierName('');
                      }}
                    >
                      <i className={`ph ph-truck ${styles.radioCardIcon}`}></i>
                      <span className={styles.radioCardLabel}>Courier Service</span>
                    </div>
                    <div 
                      className={`${styles.radioCard} ${method === 'RIDER' ? styles.radioCardActive : ''}`}
                      onClick={() => {
                        setMethod('RIDER');
                        setCarrierName('Boda Boda');
                      }}
                    >
                      <i className={`ph ph-moped ${styles.radioCardIcon}`}></i>
                      <span className={styles.radioCardLabel}>Local Rider</span>
                    </div>
                    <div 
                      className={`${styles.radioCard} ${method === 'PICKUP' ? styles.radioCardActive : ''}`}
                      onClick={() => {
                        setMethod('PICKUP');
                        setCarrierName('Store Counter');
                      }}
                    >
                      <i className={`ph ph-storefront ${styles.radioCardIcon}`}></i>
                      <span className={styles.radioCardLabel}>Counter Pickup</span>
                    </div>
                  </div>
                </div>

                {/* Sacco / Courier Name */}
                {method !== 'RIDER' && method !== 'PICKUP' && (
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>
                      {method === 'MATATU_SACCO' ? 'Sacco / Public Transit Name' : 'Courier Provider'}
                    </label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      placeholder={method === 'MATATU_SACCO' ? 'e.g. 2NK Sacco, Mololine, Kinatwa' : 'e.g. G4S, Wells Fargo, Fargo Courier'} 
                      value={carrierName}
                      onChange={(e) => setCarrierName(e.target.value)}
                      required
                    />
                  </div>
                )}

                {/* Vehicle Plate (Matatu Sacco only) */}
                {method === 'MATATU_SACCO' && (
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Vehicle Plate Number</label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      placeholder="e.g. KCD 123X" 
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value)}
                    />
                  </div>
                )}

                {/* Driver Contact (Matatu Sacco or Rider) */}
                {(method === 'MATATU_SACCO' || method === 'RIDER') && (
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Driver / Rider Phone</label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      placeholder="e.g. 0712345678" 
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                    />
                  </div>
                )}

                {/* Waybill / Booking Reference */}
                {method !== 'PICKUP' && (
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Receipt / Booking Reference #</label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      placeholder="e.g. Booking #9084" 
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                    />
                  </div>
                )}

                {/* Pickup Destination Stage/Office */}
                {method !== 'PICKUP' && (
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Pickup Town Stage / Office Location</label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      placeholder="e.g. Nyeri Stage Office, Wells Fargo Eldoret office" 
                      value={pickupOffice}
                      onChange={(e) => setPickupOffice(e.target.value)}
                    />
                  </div>
                )}

                {/* Dispatch Notes */}
                <div className={styles.formGroup}>
                  <label className={styles.inputLabel}>Delivery Notes</label>
                  <textarea 
                    className={styles.textarea} 
                    rows={2} 
                    placeholder="E.g. Collect package at Matatu sacco booking counter." 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              
              <div className={styles.modalFooter}>
                <button 
                  type="button" 
                  className={styles.btnSecondary} 
                  onClick={() => setIsFulfillModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={styles.btnPrimary}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Saving...' : 'Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Success Modal Overlay */}
      {isSuccessModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsSuccessModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div style={{ textAlign: 'center', padding: '1.5rem 1rem 0.5rem 1rem' }}>
              <div 
                style={{ 
                  width: 56, 
                  height: 56, 
                  borderRadius: '50%', 
                  backgroundColor: 'rgba(16, 185, 129, 0.1)', 
                  color: '#10B981', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  margin: '0 auto 1.2rem auto',
                  fontSize: 28
                }}
              >
                <i className="ph ph-check-circle" style={{ fontSize: 32 }}></i>
              </div>
              <h3 className={styles.modalTitle} style={{ marginBottom: 8, fontSize: 18, fontWeight: 750 }}>Order Dispatched!</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 20 }}>
                The order status has been updated to <strong>shipped</strong>. The dispatch details have been automatically copied to your clipboard.
              </p>

              <div style={{ textAlign: 'left', marginBottom: 20 }}>
                <label className={styles.inputLabel} style={{ marginBottom: 6, display: 'block', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  WhatsApp Dispatch Notification
                </label>
                <textarea 
                  className={styles.textarea} 
                  rows={6} 
                  value={successMsgText} 
                  readOnly 
                  onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                  style={{ 
                    fontFamily: 'monospace', 
                    fontSize: 12, 
                    backgroundColor: 'var(--bg-color)', 
                    border: '1px solid var(--border-color)',
                    padding: 10,
                    borderRadius: 6,
                    width: '100%',
                    resize: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(successMsgText);
                    alert('Copied to clipboard!');
                  }}
                  type="button"
                  className={styles.btnSecondary} 
                  style={{ flex: 1, justifyContent: 'center', gap: 6 }}
                >
                  <i className="ph ph-copy"></i>
                  Copy Message
                </button>
                {order && (
                  <a 
                    href={`https://wa.me/${order.guestPhone ? order.guestPhone.replace(/\D/g, '') : ''}?text=${encodeURIComponent(successMsgText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnPrimary}
                    style={{ flex: 1, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#25D366', borderColor: '#25D366', color: '#fff' }}
                  >
                    <i className="ph ph-whatsapp-logo"></i>
                    Send to Customer
                  </a>
                )}
              </div>
              
              <button 
                onClick={() => setIsSuccessModalOpen(false)}
                type="button"
                className={styles.btnSecondary}
                style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
