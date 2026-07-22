'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './ShipmentDetail.module.css';

export default function ShipmentDetail({ shipmentId }: { shipmentId: string }) {
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const [shipment, setShipment] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) setIsDark(true);
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    if (root.classList.contains('dark')) {
      root.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
      setIsDark(false);
    } else {
      root.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
      setIsDark(true);
    }
  };

  useEffect(() => {
    const fetchShipmentDetail = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`http://localhost:3001/api/orders/shipments/${shipmentId}`);
        if (res.ok) {
          const data = await res.json();
          setShipment({
            id: data.fulfillment.trackingNumber || data.fulfillment.id,
            orderId: data.id,
            carrierName: data.fulfillment.carrierName,
            method: data.fulfillment.method,
            vehiclePlate: data.fulfillment.vehiclePlate,
            driverPhone: data.fulfillment.driverPhone,
            pickupOffice: data.fulfillment.pickupOffice,
            notes: data.fulfillment.notes,
            status: data.fulfillment.status || 'SHIPPED',
            createdAt: new Date(data.fulfillment.createdAt).toLocaleString(),
            customerName: data.customerName,
            address: data.deliveryAddress,
            totalAmount: data.totalAmount,
            isMock: false
          });
        } else {
          // Fallback to mockup data based on shipmentId
          setShipment(getMockShipment(shipmentId));
        }
      } catch (err) {
        console.error('Error fetching shipment:', err);
        setShipment(getMockShipment(shipmentId));
      } finally {
        setIsLoading(false);
      }
    };

    fetchShipmentDetail();
  }, [shipmentId]);

  const getMockShipment = (id: string) => {
    const isException = id === '1Z9999999999999999';
    return {
      id: id,
      orderId: 'ORD-9022',
      carrierName: id.startsWith('1Z') ? 'UPS' : id.startsWith('9400') ? 'USPS' : 'FedEx',
      method: 'COURIER',
      vehiclePlate: 'N/A',
      driverPhone: 'N/A',
      pickupOffice: 'Austin Local Distribution Center',
      notes: 'Please leave at front door if no answer.',
      status: isException ? 'EXCEPTION' : 'SHIPPED',
      createdAt: 'Oct 24, 2026 at 2:32 PM',
      customerName: 'Michael Chen',
      address: '789 Congress Avenue, Suite 400, Austin, TX 78701',
      totalAmount: 185.00,
      isMock: true
    };
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.contentInner}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ height: 40, width: 250, backgroundColor: 'var(--border-color)', borderRadius: 4, opacity: 0.6, animation: 'pulse 1.5s infinite' }}></div>
              <div style={{ height: 20, width: 400, backgroundColor: 'var(--border-color)', borderRadius: 4, opacity: 0.6, animation: 'pulse 1.5s infinite' }}></div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginTop: 15 }}>
                <div style={{ height: 350, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 6, opacity: 0.6, animation: 'pulse 1.5s infinite' }}></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ height: 120, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 6, opacity: 0.6, animation: 'pulse 1.5s infinite' }}></div>
                  <div style={{ height: 180, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 6, opacity: 0.6, animation: 'pulse 1.5s infinite' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.contentInner} style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <i className="ph ph-warning" style={{ fontSize: 48, color: '#dc2626', marginBottom: 16 }}></i>
            <h1 className={styles.trackingId}>Shipment Not Found</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>The tracking code {shipmentId} could not be resolved.</p>
            <Link href="/shipments" style={{ display: 'inline-block', marginTop: 16, color: 'var(--brand-600)', textDecoration: 'underline' }}>Back to Shipments</Link>
          </div>
        </div>
      </div>
    );
  }

  // Format Status Message and color
  let statusMsg = 'In Transit';
  let statusColor = '#2563eb';
  if (shipment.status === 'DELIVERED') {
    statusMsg = 'Delivered';
    statusColor = '#7A8C74';
  } else if (shipment.status === 'EXCEPTION') {
    statusMsg = 'Delivery Exception';
    statusColor = '#dc2626';
  }

  // Format Method Label
  let serviceLabel = 'Courier Delivery';
  if (shipment.method === 'MATATU_SACCO') serviceLabel = 'Matatu Sacco Office Pickup';
  if (shipment.method === 'RIDER') serviceLabel = 'Local Rider Courier';
  if (shipment.method === 'PICKUP') serviceLabel = 'In-Store Counter Pickup';

  return (
    <div className={styles.container}>
      {/* Header bar */}
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <div className={styles.breadcrumbPath}>
            <Link href="/shipments" className={styles.breadcrumbLink}>SHIPMENTS</Link>
            <span className={styles.breadcrumbSep}>/</span>
            <span className={styles.breadcrumbActive}>{shipment.id.substring(0, 12)}...</span>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button className={styles.btnSecondary} onClick={() => router.push('/shipments')}>
            <i className="ph ph-arrow-left" style={{ marginRight: 6 }}></i> Back to List
          </button>
          
          <button className={styles.btnSecondary} onClick={toggleTheme}>
            <i className={isDark ? 'ph ph-sun' : 'ph ph-moon'}></i>
          </button>

          <button className={styles.btnSecondary} onClick={() => window.print()}>
            <i className="ph ph-printer"></i> Print
          </button>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.contentInner}>
          
          {/* Title Section */}
          <div className={styles.titleSection}>
            <div className={styles.titleRow}>
              <h1 className={styles.trackingId}>{shipment.id}</h1>
              <span className={styles.pill} style={{ backgroundColor: `${statusColor}1A`, color: statusColor }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: statusColor, marginRight: 6, animation: shipment.status !== 'DELIVERED' ? 'pulse 2s infinite' : 'none' }}></div>
                {statusMsg}
              </span>
              <span className={`${styles.pill} ${styles.pillUps}`}>{shipment.carrierName}</span>
            </div>
            <div className={styles.metaText}>
              <span>Created {shipment.createdAt}</span>
              <span style={{ display: 'flex', alignItems: 'center' }}>
                <i className="ph ph-truck" style={{ marginRight: 4 }}></i> {serviceLabel}
              </span>
              <button 
                className={styles.copyBtn} 
                title="Copy Tracking Number"
                onClick={() => {
                  navigator.clipboard.writeText(shipment.id);
                  alert('Tracking number copied to clipboard!');
                }}
              >
                <i className="ph ph-copy"></i>
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Left Column */}
            <div className={styles.colLeft}>
              
              {/* Progress Tracker Visual */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Tracking Progress</h2>
                </div>
                <div className={styles.progressBody}>
                  
                  <div className={styles.trackerVisual}>
                    <div className={styles.trackerLine}></div>
                    <div 
                      className={styles.trackerLineActive} 
                      style={{ width: shipment.status === 'DELIVERED' ? '100%' : shipment.status === 'EXCEPTION' ? '30%' : '60%' }}
                    ></div>
                    
                    <div className={styles.trackerNode}>
                      <div className={`${styles.trackerIcon} ${styles.trackerIconActive}`}><i className="ph ph-package"></i></div>
                      <span className={styles.trackerLabel} style={{ color: 'var(--text-primary)' }}>Dispatched</span>
                    </div>
                    
                    <div className={styles.trackerNode}>
                      <div className={`${styles.trackerIcon} ${shipment.status !== 'EXCEPTION' ? styles.trackerIconActive : ''}`}><i className="ph ph-truck"></i></div>
                      <span className={styles.trackerLabel} style={{ color: shipment.status !== 'EXCEPTION' ? 'var(--text-primary)' : 'var(--text-muted)' }}>In Transit</span>
                    </div>

                    <div className={styles.trackerNode}>
                      <div className={`${styles.trackerIcon} ${shipment.status === 'DELIVERED' ? styles.trackerIconActive : shipment.status !== 'EXCEPTION' ? styles.trackerIconPulse : ''}`}>
                        <i className="ph ph-map-pin"></i>
                      </div>
                      <span className={styles.trackerLabel} style={{ color: shipment.status === 'DELIVERED' ? 'var(--text-primary)' : shipment.status !== 'EXCEPTION' ? '#3b82f6' : 'var(--text-muted)', fontWeight: shipment.status !== 'DELIVERED' && shipment.status !== 'EXCEPTION' ? 600 : 500 }}>
                        Out for Delivery
                      </span>
                    </div>

                    <div className={styles.trackerNode}>
                      <div className={`${styles.trackerIcon} ${shipment.status === 'DELIVERED' ? styles.trackerIconActive : ''}`}><i className="ph ph-house"></i></div>
                      <span className={styles.trackerLabel} style={{ color: shipment.status === 'DELIVERED' ? '#7A8C74' : 'var(--text-muted)', fontWeight: shipment.status === 'DELIVERED' ? 600 : 500 }}>
                        Delivered
                      </span>
                    </div>
                  </div>

                  <div className={styles.historyList}>
                    {shipment.status === 'DELIVERED' && (
                      <div className={styles.historyItem}>
                        <div className={styles.historyLine}></div>
                        <div className={`${styles.historyDot} ${styles.dotActive}`}><i className="ph ph-check"></i></div>
                        <div className={styles.historyContent}>
                          <div className={styles.historyRow}>
                            <span className={styles.historyTitle}>Delivered Successfully</span>
                            <span className={styles.historyDate}>Completed</span>
                          </div>
                          <div className={styles.historyLoc}>{shipment.pickupOffice || shipment.address}</div>
                        </div>
                      </div>
                    )}

                    {shipment.status === 'EXCEPTION' && (
                      <div className={styles.historyItem}>
                        <div className={styles.historyLine}></div>
                        <div className={`${styles.historyDot}`} style={{ backgroundColor: '#dc2626' }}><i className="ph ph-warning-circle"></i></div>
                        <div className={styles.historyContent}>
                          <div className={styles.historyRow}>
                            <span className={styles.historyTitle} style={{ color: '#dc2626' }}>Delivery Exception</span>
                            <span className={styles.historyDate}>Attention Required</span>
                          </div>
                          <div className={styles.historyLoc}>{shipment.notes || 'Please resolve vehicle/route issue.'}</div>
                        </div>
                      </div>
                    )}

                    <div className={styles.historyItem}>
                      <div className={styles.historyLine}></div>
                      <div className={`${styles.historyDot} ${shipment.status !== 'EXCEPTION' ? styles.dotActive : ''}`}><i className="ph ph-check"></i></div>
                      <div className={styles.historyContent}>
                        <div className={styles.historyRow}>
                          <span className={styles.historyTitle}>Dispatched out of Hub</span>
                          <span className={styles.historyDate}>{shipment.createdAt}</span>
                        </div>
                        <div className={styles.historyLoc}>{shipment.carrierName} - {serviceLabel}</div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Package Details */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Package Details</h2>
                </div>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Dispatch Method</span>
                    <span className={styles.detailValue}>{serviceLabel}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Carrier / Sacco</span>
                    <span className={styles.detailValue}>{shipment.carrierName}</span>
                  </div>
                  {shipment.method === 'MATATU_SACCO' && (
                    <>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Vehicle Plate</span>
                        <span className={styles.detailValue} style={{ fontWeight: 600 }}>{shipment.vehiclePlate}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Driver Phone</span>
                        <span className={styles.detailValue}>{shipment.driverPhone}</span>
                      </div>
                    </>
                  )}
                  {shipment.method === 'RIDER' && (
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Rider Phone</span>
                      <span className={styles.detailValue}>{shipment.driverPhone}</span>
                    </div>
                  )}
                  {shipment.pickupOffice && shipment.method !== 'PICKUP' && (
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Pickup Counter Office</span>
                      <span className={styles.detailValue}>{shipment.pickupOffice}</span>
                    </div>
                  )}
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Fulfillment ID</span>
                    <span className={`${styles.detailValue} ${styles.detailMono}`}>{shipment.id.substring(0, 16)}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column */}
            <div className={styles.colRight}>
              
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Related Order</h2>
                </div>
                <div className={styles.orderRefBody}>
                  <Link href={`/orders/${shipment.orderId}`} className={styles.orderLink}>
                    <i className="ph ph-shopping-bag"></i> View Order #{shipment.orderId}
                  </Link>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>To (Destination)</h2>
                  <button 
                    className={styles.cardAction}
                    onClick={() => {
                      navigator.clipboard.writeText(`${shipment.customerName}\n${shipment.address}`);
                      alert('Address copied to clipboard!');
                    }}
                  >
                    <i className="ph ph-copy"></i>
                  </button>
                </div>
                <div className={styles.addressBody}>
                  <div className={styles.addressText}>
                    <span>{shipment.customerName}</span><br/>
                    {shipment.address}
                  </div>
                  <div className={styles.mapBg}>
                    <i className="ph ph-map-pin"></i>
                  </div>
                </div>
              </div>

              {shipment.notes && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>Delivery Notes</h2>
                  </div>
                  <div className={styles.addressBody}>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      "{shipment.notes}"
                    </p>
                  </div>
                </div>
              )}

              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Shipping Cost</h2>
                </div>
                <div className={styles.costBody}>
                  <div className={styles.costRow}>
                    <span>Base Rate ({serviceLabel})</span>
                    <span className={styles.costMono}>Kes 350.00</span>
                  </div>
                  <div className={styles.costRow}>
                    <span>Fuel Surcharge</span>
                    <span className={styles.costMono}>Kes 0.00</span>
                  </div>
                  <div className={styles.costTotal}>
                    <span>Total Cost</span>
                    <span className={styles.costMono}>Kes 350.00</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
