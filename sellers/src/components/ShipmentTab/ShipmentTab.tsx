'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './ShipmentTab.module.css';
import { authClient } from '@/lib/auth-client';

interface Shipment {
  id: string;
  orderId: string;
  carrier: string;
  service: string;
  status: string;
  statusMsg: string;
  statusSub?: string;
  statusColor: string;
  progress: number;
  isPulsing?: boolean;
  city: string;
  country: string;
  date: string;
  isException?: boolean;
  opacity?: number;
}

// Initial mock shipments list (disabled to show only real shipment fulfillments)
const mockShipments: Shipment[] = [];

export default function ShipmentTab() {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Organization hooks
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);
  const orgId = currentOrg?.id || '';

  // Data states
  const [realShipments, setRealShipments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isCreateLabelOpen, setIsCreateLabelOpen] = useState(false);
  const [isBatchPrintOpen, setIsBatchPrintOpen] = useState(false);

  // Create Label Form state
  const [unfulfilledOrders, setUnfulfilledOrders] = useState<any[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [method, setMethod] = useState<'MATATU_SACCO' | 'COURIER' | 'RIDER' | 'PICKUP'>('MATATU_SACCO');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [pickupOffice, setPickupOffice] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generatedLabel, setGeneratedLabel] = useState<any | null>(null);

  // Fetch real shipments from db orders
  const fetchRealShipments = async () => {
    if (!orgId) return;
    try {
      setIsLoading(true);
      const res = await fetch(`http://localhost:3001/api/orders/seller-shipments?orgId=${orgId}`);
      if (res.ok) {
        const data = await res.json();
        setRealShipments(data);
      }
    } catch (err) {
      console.error('Failed to fetch shipments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRealShipments();
  }, [orgId]);

  // Fetch unfulfilled orders when opening the create label modal
  useEffect(() => {
    if (!orgId || !isCreateLabelOpen) return;
    fetch(`http://localhost:3001/api/orders/seller-orders?orgId=${orgId}`)
      .then(res => res.json())
      .then(data => {
        const unfulfilled = data.filter((o: any) => o.orderStatus === 'pending' || o.orderStatus === 'processing');
        setUnfulfilledOrders(unfulfilled);
        if (unfulfilled.length > 0) {
          setSelectedOrderId(unfulfilled[0].id);
        }
      })
      .catch(err => console.error('Failed to fetch unfulfilled orders:', err));
  }, [orgId, isCreateLabelOpen]);

  // Subscribe to topbar actions
  useEffect(() => {
    const handleCreateLabel = () => {
      setGeneratedLabel(null);
      setIsCreateLabelOpen(true);
    };
    const handleBatchPrint = () => {
      setIsBatchPrintOpen(true);
    };
    window.addEventListener('trigger-create-label', handleCreateLabel);
    window.addEventListener('trigger-batch-print', handleBatchPrint);
    return () => {
      window.removeEventListener('trigger-create-label', handleCreateLabel);
      window.removeEventListener('trigger-batch-print', handleBatchPrint);
    };
  }, []);

  // Format real shipments
  const formattedRealShipments: Shipment[] = realShipments.map(order => {
    const f = order.fulfillment;
    let service = 'Ground';
    if (f.method === 'MATATU_SACCO') service = 'Matatu Sacco';
    if (f.method === 'RIDER') service = 'Boda Rider';
    if (f.method === 'PICKUP') service = 'Counter Pickup';
    if (f.method === 'COURIER') service = 'Courier Service';

    return {
      id: f.trackingNumber || f.id || order.id,
      orderId: order.id,
      carrier: f.carrierName || 'Courier',
      service: service,
      status: f.status || 'SHIPPED',
      statusMsg: f.status === 'DELIVERED' ? 'Delivered' : 'In Transit',
      statusColor: f.status === 'DELIVERED' ? '#7A8C74' : '#3b82f6',
      progress: f.status === 'DELIVERED' ? 100 : 60,
      city: order.deliveryAddress?.split(',')[0] || 'Nairobi',
      country: 'Kenya',
      date: new Date(f.updatedAt || f.createdAt).toLocaleDateString(),
      isException: false
    };
  });

  const shipments = [...formattedRealShipments, ...mockShipments];

  const toggleAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelected(new Set(shipments.map(s => s.id)));
    else setSelected(new Set());
  };

  const toggleOne = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    e.stopPropagation();
    const newSet = new Set(selected);
    if (e.target.checked) newSet.add(id);
    else newSet.delete(id);
    setSelected(newSet);
  };

  const handleCreateLabelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) {
      alert('Please select an order');
      return;
    }
    if (!carrierName) {
      alert('Carrier or Sacco name is required');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`http://localhost:3001/api/orders/${selectedOrderId}/fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

      if (!res.ok) throw new Error('Failed to create shipping label');
      const data = await res.json();
      
      // Set label preview
      setGeneratedLabel({
        id: data.fulfillment.trackingNumber || data.fulfillment.id,
        orderId: selectedOrderId,
        method,
        carrierName,
        trackingNumber: trackingNumber || 'N/A',
        vehiclePlate: vehiclePlate || 'N/A',
        driverPhone: driverPhone || 'N/A',
        pickupOffice: pickupOffice || 'N/A',
        notes: notes || '',
        customerName: data.order.customerName,
        destination: data.order.deliveryAddress
      });

      // Refresh list
      fetchRealShipments();
    } catch (err: any) {
      alert(err.message || 'Error creating label');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>

      <div className={styles.body}>
        <div className={styles.metricsGrid}>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Labels Created</span>
            <div className={styles.metricRow}>
              <span className={styles.metricValue}>842</span>
              <span className={`${styles.metricTrend} ${styles.trendUp}`}><i className="ph ph-trend-up" style={{ marginRight: 2 }}></i> +12%</span>
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>In Transit</span>
            <div className={styles.metricRow}>
              <span className={styles.metricValue}>124</span>
              <span className={`${styles.metricTrend} ${styles.metricBlue}`}><span className={styles.pulseDot}></span> Active</span>
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>Delivery Exceptions</span>
            <div className={styles.metricRow}>
              <span className={`${styles.metricValue} ${styles.metricRed}`}>3</span>
              <span className={`${styles.metricTrend}`} style={{ color: 'var(--text-muted)' }}>Requires action</span>
            </div>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricTitle}>On-Time Delivery</span>
            <div className={styles.metricRow}>
              <span className={styles.metricValue}>96.8%</span>
              <span className={`${styles.metricTrend} ${styles.trendUp}`}><i className="ph ph-trend-up" style={{ marginRight: 2 }}></i> +0.5%</span>
            </div>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <div className={styles.toolbar}>
            <div className={styles.tabs}>
              <button className={`${styles.tabBtn} ${styles.tabActive}`}>All</button>
              <button className={styles.tabBtn}>Label Created</button>
              <button className={styles.tabBtn}>In Transit</button>
              <button className={styles.tabBtn}>Delivered</button>
              <button className={`${styles.tabBtn} ${styles.tabException}`}>
                Exceptions <span className={styles.exceptionBadge}>3</span>
              </button>
            </div>
            <div className={styles.toolbarFilters}>
              <button className={styles.filterBtn}>
                <i className="ph ph-calendar-blank"></i> Last 7 Days <i className="ph ph-caret-down" style={{ fontSize: 10 }}></i>
              </button>
              <div className={styles.filterDivider}></div>
              <button className={`${styles.filterBtn} ${styles.filterBtnSolid}`}>
                <i className="ph ph-faders"></i> Filter
              </button>
              <button className={`${styles.filterBtn} ${styles.filterBtnSolid}`}>
                <i className="ph ph-export"></i> Export
              </button>
            </div>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <input type="checkbox" className={styles.checkbox} onChange={toggleAll} checked={selected.size === shipments.length && shipments.length > 0} />
                  </th>
                  <th>Tracking Number</th>
                  <th>Carrier</th>
                  <th>Transit Status</th>
                  <th>Destination</th>
                  <th style={{ textAlign: 'right' }}>Last Updated <i className="ph ph-arrow-down" style={{ color: 'var(--brand-500)', marginLeft: 4 }}></i></th>
                  <th style={{ width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {shipments.map(s => {
                  const isChecked = selected.has(s.id);
                  let rowClass = styles.tableRow;
                  if (s.isException) rowClass += ` ${styles.rowException}`;
                  else if (isChecked) rowClass += ` ${styles.rowSelected}`;
                  
                  let carrierBadgeClass = styles.carrierBadge;
                  if (s.carrier === 'UPS') carrierBadgeClass += ` ${styles.carrierUps}`;
                  else if (s.carrier === 'USPS') carrierBadgeClass += ` ${styles.carrierUsps}`;
                  else if (s.carrier === 'FDX') carrierBadgeClass += ` ${styles.carrierFdx}`;

                  return (
                    <tr 
                      key={s.id} 
                      className={rowClass} 
                      style={{ opacity: s.opacity || 1 }}
                      onClick={() => router.push(`/shipments/${s.id}`)}
                    >
                      <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <input type="checkbox" className={styles.checkbox} checked={isChecked} onChange={(e) => toggleOne(e, s.id)} />
                      </td>
                      <td>
                        <div className={styles.trackingCell}>
                          <a href="#" className={styles.trackingNum} onClick={e => { e.preventDefault(); router.push(`/shipments/${s.id}`); }}>{s.id}</a>
                          <div className={styles.orderRef}>Order <a href={`/orders/${s.orderId}`} onClick={e => { e.stopPropagation(); router.push(`/orders/${s.orderId}`); }}>#{s.orderId}</a></div>
                        </div>
                      </td>
                      <td>
                        <div className={styles.carrierCell}>
                          <span className={carrierBadgeClass}>{s.carrier}</span>
                          <span className={styles.carrierService}>{s.service}</span>
                        </div>
                      </td>
                      <td>
                        <div className={styles.statusCell}>
                          <div className={styles.statusLine} style={{ color: s.statusColor }}>
                            <div className={styles.statusDot} style={{ backgroundColor: s.statusColor, animation: s.isPulsing ? 'pulse 2s infinite' : 'none' }}></div>
                            {s.statusMsg}
                          </div>
                          {s.statusSub ? (
                            <div style={{ fontSize: 11, color: s.statusColor, opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.statusSub}</div>
                          ) : (
                            <div className={styles.progressBg}>
                              <div className={styles.progressFill} style={{ width: `${s.progress}%`, backgroundColor: s.statusColor }}></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className={styles.destCell}>
                          <span className={styles.destCity}>{s.city}</span>
                          <span className={styles.destCountry}>{s.country}</span>
                        </div>
                      </td>
                      <td className={styles.dateCell}>
                        {s.date.split(',')[0]}, <span className={styles.dateSub}>{s.date.split(',')[1]}</span>
                      </td>
                      <td>
                        <button className={styles.actionBtn} onClick={e => e.stopPropagation()}>
                          <i className="ph ph-dots-three text-lg"></i>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.tableFooter}>
            <div className={styles.footerText}>
              Showing <span>1</span> to <span>10</span> of <span>842</span> results
            </div>
            <div className={styles.pagination}>
              <div className={styles.rowsPerPage}>
                Rows per page:
                <select className={styles.select}>
                  <option>25</option>
                  <option>50</option>
                </select>
              </div>
              <div className={styles.pageControls}>
                <button className={styles.pageBtn} disabled><i className="ph ph-caret-double-left"></i></button>
                <button className={styles.pageBtn} disabled><i className="ph ph-caret-left"></i></button>
                <span className={styles.pageInfo}>1 / 34</span>
                <button className={styles.pageBtn}><i className="ph ph-caret-right"></i></button>
                <button className={styles.pageBtn}><i className="ph ph-caret-double-right"></i></button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Create Label Modal */}
      {isCreateLabelOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsCreateLabelOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 550 }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Generate Shipping Label</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsCreateLabelOpen(false)}>
                <i className="ph ph-x" style={{ fontSize: 18 }}></i>
              </button>
            </div>
            
            {generatedLabel ? (
              <div className={styles.modalBody}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', backgroundColor: 'rgba(122,140,116,0.1)', color: 'var(--brand-600)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 8 }}>
                    <i className="ph ph-barcode"></i>
                  </div>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 650 }}>Label Generated Successfully!</h4>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Verify the dispatch manifest details below.</p>
                </div>

                <div className={styles.labelPreviewCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #000', paddingBottom: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 16, color: 'black' }}>MYSELLER DISPATCH</span>
                    <span style={{ fontWeight: 700, color: 'black' }}>{generatedLabel.method.replace('_', ' ')}</span>
                  </div>
                  
                  <div style={{ fontSize: 11, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12, color: 'black' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: 9, color: '#666' }}>FROM (SENDER):</strong>
                      {currentOrg?.name || 'My Shop'}<br/>
                      Seller Portal Hub
                    </div>
                    <div>
                      <strong style={{ display: 'block', fontSize: 9, color: '#666' }}>TO (CUSTOMER):</strong>
                      {generatedLabel.customerName}<br/>
                      {generatedLabel.destination}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #000', paddingTop: 8, fontSize: 11, color: 'black' }}>
                    <div><strong>Carrier/Sacco:</strong> {generatedLabel.carrierName}</div>
                    {generatedLabel.method === 'MATATU_SACCO' && (
                      <>
                        <div><strong>Plate Number:</strong> {generatedLabel.vehiclePlate}</div>
                        <div><strong>Driver Phone:</strong> {generatedLabel.driverPhone}</div>
                      </>
                    )}
                    {generatedLabel.method !== 'PICKUP' && (
                      <div><strong>Office/Ref:</strong> {generatedLabel.pickupOffice}</div>
                    )}
                    {generatedLabel.notes && (
                      <div style={{ marginTop: 4, fontStyle: 'italic' }}><strong>Notes:</strong> {generatedLabel.notes}</div>
                    )}
                  </div>

                  <div className={styles.barcodeBox}>
                    {generatedLabel.id}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button 
                    type="button" 
                    className={styles.btnSecondary} 
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => window.print()}
                  >
                    <i className="ph ph-printer" style={{ marginRight: 6 }}></i> Print Label
                  </button>
                  <button 
                    type="button" 
                    className={styles.btnPrimary} 
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setIsCreateLabelOpen(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateLabelSubmit}>
                <div className={styles.modalBody}>
                  {unfulfilledOrders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                      <i className="ph ph-check-circle" style={{ fontSize: 40, color: 'var(--brand-500)', marginBottom: 12, display: 'block' }}></i>
                      <p style={{ margin: 0 }}>All orders have already been fulfilled!</p>
                    </div>
                  ) : (
                    <>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Select Order</label>
                        <select 
                          className={styles.inputSelect} 
                          value={selectedOrderId} 
                          onChange={(e) => setSelectedOrderId(e.target.value)}
                          required
                        >
                          {unfulfilledOrders.map((o: any) => (
                            <option key={o.id} value={o.id}>
                              Order #{o.id} - {o.customerName} (Kes {parseFloat(o.totalAmount).toLocaleString()})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Dispatch Mode</label>
                        <select 
                          className={styles.inputSelect} 
                          value={method} 
                          onChange={(e: any) => {
                            setMethod(e.target.value);
                            if (e.target.value === 'MATATU_SACCO') setCarrierName('2NK Sacco');
                            else if (e.target.value === 'COURIER') setCarrierName('Wells Fargo');
                            else setCarrierName('');
                          }}
                        >
                          <option value="MATATU_SACCO">Matatu Sacco (Local delivery)</option>
                          <option value="COURIER">Courier Service (G4S / Fargo)</option>
                          <option value="RIDER">Boda Rider (Local city)</option>
                          <option value="PICKUP">In-Store Pickup</option>
                        </select>
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>
                          {method === 'MATATU_SACCO' ? 'Sacco / Line Name' : method === 'COURIER' ? 'Courier Carrier' : 'Carrier Name'}
                        </label>
                        <input 
                          type="text" 
                          placeholder="e.g. 2NK Sacco, G4S, Wells Fargo"
                          className={styles.inputSelect}
                          value={carrierName}
                          onChange={(e) => setCarrierName(e.target.value)}
                          required
                        />
                      </div>

                      {method === 'MATATU_SACCO' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className={styles.formGroup}>
                            <label className={styles.formLabel}>Vehicle Plate</label>
                            <input 
                              type="text" 
                              placeholder="e.g. KCD 123X"
                              className={styles.inputSelect}
                              value={vehiclePlate}
                              onChange={(e) => setVehiclePlate(e.target.value)}
                            />
                          </div>
                          <div className={styles.formGroup}>
                            <label className={styles.formLabel}>Driver Phone</label>
                            <input 
                              type="text" 
                              placeholder="e.g. 0712345678"
                              className={styles.inputSelect}
                              value={driverPhone}
                              onChange={(e) => setDriverPhone(e.target.value)}
                            />
                          </div>
                        </div>
                      )}

                      {method === 'RIDER' && (
                        <div className={styles.formGroup}>
                          <label className={styles.formLabel}>Rider Phone / Details</label>
                          <input 
                            type="text" 
                            placeholder="e.g. 0712345678"
                            className={styles.inputSelect}
                            value={driverPhone}
                            onChange={(e) => setDriverPhone(e.target.value)}
                          />
                        </div>
                      )}

                      {method !== 'PICKUP' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className={styles.formGroup}>
                            <label className={styles.formLabel}>Office / Booking Counter</label>
                            <input 
                              type="text" 
                              placeholder="e.g. Nyeri Stage Counter 4"
                              className={styles.inputSelect}
                              value={pickupOffice}
                              onChange={(e) => setPickupOffice(e.target.value)}
                            />
                          </div>
                          <div className={styles.formGroup}>
                            <label className={styles.formLabel}>Booking Reference / Waybill</label>
                            <input 
                              type="text" 
                              placeholder="e.g. Receipt #9012"
                              className={styles.inputSelect}
                              value={trackingNumber}
                              onChange={(e) => setTrackingNumber(e.target.value)}
                            />
                          </div>
                        </div>
                      )}

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Dispatch Notes</label>
                        <textarea 
                          rows={2} 
                          placeholder="Instructions for pickup or driver..."
                          className={styles.textareaField}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>
                
                <div className={styles.modalFooter}>
                  <button 
                    type="button" 
                    className={styles.btnSecondary} 
                    onClick={() => setIsCreateLabelOpen(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  {unfulfilledOrders.length > 0 && (
                    <button 
                      type="submit" 
                      className={styles.btnPrimary}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Generating...' : 'Generate Label'}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Batch Print Labels Modal */}
      {isBatchPrintOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsBatchPrintOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 650 }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Batch Print Labels</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsBatchPrintOpen(false)}>
                <i className="ph ph-x" style={{ fontSize: 18 }}></i>
              </button>
            </div>
            
            <div className={styles.modalBody}>
              {selected.size === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <i className="ph ph-printer" style={{ fontSize: 40, color: 'var(--text-muted)', marginBottom: 12, display: 'block' }}></i>
                  <p style={{ margin: 0, fontSize: 13 }}>No shipments selected. Please close this modal, check the boxes next to the shipments you want to print, and select "Batch Print Labels" again.</p>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 15, fontSize: 13, color: 'var(--text-secondary)' }}>
                    Ready to print <strong>{selected.size}</strong> shipping label{selected.size > 1 ? 's' : ''}. Look at the scrollable preview below.
                  </div>

                  <div style={{ maxHeight: 350, overflowY: 'auto', paddingRight: 6, marginBottom: 20 }}>
                    {shipments
                      .filter((s) => selected.has(s.id))
                      .map((shipment) => (
                        <div key={shipment.id} className={styles.labelPreviewCard} style={{ pageBreakAfter: 'always' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #000', paddingBottom: 8, marginBottom: 8 }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: 'black' }}>MYSELLER BATCH LABEL</span>
                            <span style={{ fontWeight: 700, fontSize: 12, color: 'black' }}>{shipment.carrier} - {shipment.service}</span>
                          </div>
                          
                          <div style={{ fontSize: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12, color: 'black' }}>
                            <div>
                              <strong style={{ display: 'block', fontSize: 8, color: '#666' }}>SENDER:</strong>
                              {currentOrg?.name || 'My Shop'}<br/>
                              Seller Hub Office
                            </div>
                            <div>
                              <strong style={{ display: 'block', fontSize: 8, color: '#666' }}>RECIPIENT:</strong>
                              Order #{shipment.orderId}<br/>
                              {shipment.city}, {shipment.country}
                            </div>
                          </div>

                          <div className={styles.barcodeBox} style={{ height: 40, margin: '8px 0' }}>
                            {shipment.id}
                          </div>
                          <div style={{ fontSize: 9, textAlign: 'center', fontWeight: 600, color: 'black' }}>
                            {shipment.id}
                          </div>
                        </div>
                      ))}
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button 
                      type="button" 
                      className={styles.btnSecondary} 
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setIsBatchPrintOpen(false)}
                    >
                      Cancel
                    </button>
                    <button 
                      type="button" 
                      className={styles.btnPrimary} 
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => {
                        window.print();
                        setIsBatchPrintOpen(false);
                      }}
                    >
                      <i className="ph ph-printer" style={{ marginRight: 6 }}></i> Confirm & Print
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
