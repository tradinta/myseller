'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface RefundImpactData {
  merchantRevenue: number;
  items: { productName: string; quantity: number; sku: string }[];
  influencerName: string | null;
  commissionAmount: number;
  promoCode: string | null;
  buyerName: string;
  buyerRefundAmount: number;
}

interface RefundModalProps {
  isOpen: boolean;
  isBulk: boolean;
  orderIds: string[];
  totalAmount: number;
  onClose: () => void;
  onSuccess: () => void;
  formatCurrency: (val: number, isFee?: boolean) => string;
  styles: any;
}

type ModalStep = 'loading' | 'impact' | 'confirm' | 'success' | 'error';

export default function RefundModal({
  isOpen,
  isBulk,
  orderIds,
  totalAmount,
  onClose,
  onSuccess,
  formatCurrency,
  styles,
}: RefundModalProps) {
  const [step, setStep] = useState<ModalStep>('loading');
  const [impacts, setImpacts] = useState<RefundImpactData[] | null>(null);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch impacts
  useEffect(() => {
    if (!isOpen || orderIds.length === 0) return;
    
    let isMounted = true;
    setStep('loading');
    setImpacts(null);
    setReason('');
    setErrorMessage('');

    const fetchImpacts = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        // Simulate a slight delay for a smoother loader transition
        await new Promise(resolve => setTimeout(resolve, 800));

        const fetched = await Promise.all(
          orderIds.map(async (id) => {
            const res = await fetch(`${API_URL}/orders/${id}/refund-impact`);
            if (!res.ok) throw new Error(`Order ${id} could not be analysed.`);
            return res.json();
          })
        );

        if (isMounted) {
          setImpacts(fetched);
          setStep('impact');
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(err.message || 'Failed to estimate refund impact.');
          setStep('error');
        }
      }
    };

    fetchImpacts();

    return () => {
      isMounted = false;
    };
  }, [isOpen, orderIds]);

  if (!isOpen) return null;

  const handleConfirmRefund = async () => {
    setIsSubmitting(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      let successCount = 0;
      let failCount = 0;

      for (const id of orderIds) {
        try {
          const res = await fetch(`${API_URL}/orders/${id}/refund`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason })
          });
          if (res.ok) successCount++;
          else failCount++;
        } catch {
          failCount++;
        }
      }

      if (failCount === 0) {
        setStep('success');
        onSuccess();
      } else {
        throw new Error(
          isBulk
            ? `Successfully refunded ${successCount} orders, but ${failCount} failed to process.`
            : 'Order refund failed. Check transaction logs for details.'
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Refund failed to execute.');
      setStep('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Aggregated items for view
  const aggregatedItems: { [sku: string]: { name: string; quantity: number } } = {};
  impacts?.forEach(imp => {
    imp.items.forEach(itm => {
      if (aggregatedItems[itm.sku]) {
        aggregatedItems[itm.sku].quantity += itm.quantity;
      } else {
        aggregatedItems[itm.sku] = { name: itm.productName, quantity: itm.quantity };
      }
    });
  });
  const itemsList = Object.keys(aggregatedItems);

  // Aggregated influencers list
  const affectedInfluencers = impacts?.filter(imp => imp.influencerName !== null) || [];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1.5rem',
      animation: 'fadeIn 0.2s ease'
    }}>
      <div style={{
        maxWidth: '540px',
        width: '100%',
        backgroundColor: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '90vh',
        overflow: 'hidden',
        color: 'var(--text-primary)'
      }} onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {step === 'loading' && 'Analyzing Refund Impact'}
            {step === 'impact' && (isBulk ? 'Bulk Impact Assessment' : 'Refund Impact Assessment')}
            {step === 'confirm' && 'Log Refund Reason'}
            {step === 'success' && 'Refund Completed'}
            {step === 'error' && 'Action Failed'}
          </h3>
          {step !== 'loading' && step !== 'success' && (
            <button 
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '1.25rem',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <i className="ph ph-x"></i>
            </button>
          )}
        </div>

        {/* Body */}
        <div style={{
          padding: '1.5rem',
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem'
        }}>

          {/* Step 0: Loading state */}
          {step === 'loading' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '3rem 1rem',
              gap: '1.25rem',
              textAlign: 'center'
            }}>
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{
                  width: '3.5rem',
                  height: '3.5rem',
                  border: '3px solid var(--border-color)',
                  borderTopColor: 'var(--brand-500)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }}></div>
                <i className="ph ph-magnifying-glass" style={{
                  position: 'absolute',
                  fontSize: '1.25rem',
                  color: 'var(--brand-500)'
                }}></i>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <strong style={{ fontSize: '0.95rem', fontWeight: 600 }}>Calculating Adjustments...</strong>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '320px', lineHeight: '1.4' }}>
                  Querying real-time inventory levels, buyer wallet nodes, and referral promotion records.
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Impact Report */}
          {step === 'impact' && (
            <>
              <div style={{ 
                backgroundColor: 'rgba(239, 68, 68, 0.05)', 
                border: '1px solid rgba(239, 68, 68, 0.15)', 
                borderRadius: '8px', 
                padding: '1rem',
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start'
              }}>
                <i className="ph ph-warning-octagon" style={{ fontSize: '1.25rem', color: '#ef4444', marginTop: '0.1rem' }}></i>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.85rem', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase' }}>Clawback Notification</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    Confirming this refund will deduct funds from your account balance and return the selected items to inventory.
                  </p>
                </div>
              </div>

              {/* Financial Balance adjustments */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ padding: '1rem', backgroundColor: 'var(--bg-color)', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Seller Available Debit</span>
                  <strong style={{ fontSize: '1.1rem', color: '#ef4444', fontFamily: 'monospace' }}>{formatCurrency(-totalAmount)}</strong>
                </div>
                <div style={{ padding: '1rem', backgroundColor: 'var(--bg-color)', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Buyer Balance Credit</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--brand-500)', fontFamily: 'monospace' }}>{formatCurrency(totalAmount)}</strong>
                </div>
              </div>

              {/* Inventory details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <i className="ph ph-package" style={{ fontSize: '0.9rem' }}></i> Restocked items (+qty)
                </label>
                <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)' }}>
                        <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)' }}>Product Name</th>
                        <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-muted)' }}>Restock Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemsList.length === 0 ? (
                        <tr>
                          <td colSpan={2} style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>No products in list.</td>
                        </tr>
                      ) : (
                        itemsList.map(sku => (
                          <tr key={sku} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '0.5rem 0.75rem' }}>
                              {aggregatedItems[sku].name} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>({sku})</span>
                            </td>
                            <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: 700, color: 'var(--brand-500)', fontFamily: 'monospace' }}>
                              +{aggregatedItems[sku].quantity}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Influencer Payout adjustments */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <i className="ph ph-users" style={{ fontSize: '0.9rem' }}></i> Affiliate commissions cancelled
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {affectedInfluencers.length === 0 ? (
                    <div style={{ padding: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-color)', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                      No affiliate discount or influencer codes are linked to these sales.
                    </div>
                  ) : (
                    affectedInfluencers.map((imp, idx) => (
                      <div key={idx} style={{ padding: '0.75rem', fontSize: '0.85rem', backgroundColor: 'var(--bg-color)', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>{imp.influencerName}</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem', fontFamily: 'monospace' }}>({imp.promoCode})</span>
                        </div>
                        <span style={{ fontWeight: 600, color: '#ef4444', fontFamily: 'monospace' }}>
                          -{formatCurrency(imp.commissionAmount)} commission
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* Step 2: Confirmation / Reason Input */}
          {step === 'confirm' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ 
                backgroundColor: 'var(--bg-color)', 
                border: '1px solid var(--border-color)', 
                borderRadius: '8px', 
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Grand Total Refund Amount</span>
                <strong style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                  {formatCurrency(totalAmount)}
                </strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Clawed back from organizational revenue across {orderIds.length} {orderIds.length === 1 ? 'order' : 'orders'}.
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Reason for Refund (Saved to Audit Log)
                </label>
                <textarea
                  rows={4}
                  placeholder="Explain why this refund is being logged (e.g., customer size swap, product defective/damaged in shipment, order cancelled before dispatch)..."
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    fontSize: '0.9rem',
                    backgroundColor: 'var(--card-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'inherit'
                  }}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {/* Step 3: Success Screen */}
          {step === 'success' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2.5rem 1rem',
              gap: '1rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: '4rem',
                height: '4rem',
                borderRadius: '50%',
                backgroundColor: 'rgba(122, 140, 116, 0.1)',
                color: 'var(--brand-500)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.25rem'
              }}>
                <i className="ph ph-check-circle"></i>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <strong style={{ fontSize: '1.15rem', fontWeight: 600 }}>Refund Processed Successfully</strong>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '320px', lineHeight: '1.4' }}>
                  The ledger records have been updated, inventory levels restored, and transaction notifications dispatched to the buyer.
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Error Screen */}
          {step === 'error' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2.5rem 1rem',
              gap: '1rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: '4rem',
                height: '4rem',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.25rem'
              }}>
                <i className="ph ph-warning-circle"></i>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <strong style={{ fontSize: '1.15rem', fontWeight: 600, color: '#ef4444' }}>Refund Action Failed</strong>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '320px', lineHeight: '1.4' }}>
                  An error occurred while attempting to write adjustments to the database.
                </p>
                {errorMessage && (
                  <div style={{
                    marginTop: '0.5rem',
                    padding: '0.75rem',
                    fontSize: '0.8rem',
                    fontFamily: 'monospace',
                    backgroundColor: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    color: '#ef4444',
                    textAlign: 'left',
                    maxHeight: '100px',
                    overflowY: 'auto'
                  }}>
                    {errorMessage}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          gap: '0.75rem'
        }}>
          {step === 'impact' && (
            <>
              <button 
                onClick={onClose}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  backgroundColor: 'transparent',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => setStep('confirm')}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  backgroundColor: 'var(--brand-500)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Next: Confirm Reversal
              </button>
            </>
          )}

          {step === 'confirm' && (
            <>
              <button 
                onClick={() => setStep('impact')}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  backgroundColor: 'transparent',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
                disabled={isSubmitting}
              >
                Back to Impact
              </button>
              <button 
                onClick={handleConfirmRefund}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
                disabled={isSubmitting || !reason.trim()}
              >
                {isSubmitting ? 'Refunding...' : 'Confirm & Refund'}
              </button>
            </>
          )}

          {step === 'success' && (
            <button 
              onClick={onClose}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                backgroundColor: 'var(--brand-500)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Done
            </button>
          )}

          {step === 'error' && (
            <button 
              onClick={onClose}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                backgroundColor: 'transparent',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Dismiss
            </button>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
