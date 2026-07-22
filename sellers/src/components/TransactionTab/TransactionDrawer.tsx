'use client';

import React from 'react';
import Link from 'next/link';

interface Transaction {
  id: string;
  type: string;
  date: string;
  time: string;
  descText: string;
  orderRef: string;
  customer: string;
  method: string;
  methodSub: string;
  status: string;
  amount: number;
  fee: number;
  net: number;
}

interface TransactionDrawerProps {
  selectedTxn: Transaction | null;
  onClose: () => void;
  formatCurrency: (val: number, isFee?: boolean) => string;
  styles: any;
}

export default function TransactionDrawer({
  selectedTxn,
  onClose,
  formatCurrency,
  styles,
}: TransactionDrawerProps) {
  if (!selectedTxn) return null;

  return (
    <div className={styles.drawerOverlay} onClick={onClose}>
      <div className={styles.drawerContent} onClick={e => e.stopPropagation()}>
        <div className={styles.drawerHeader}>
          <h3>Transaction Details</h3>
          <button className={styles.drawerCloseBtn} onClick={onClose}>
            <i className="ph ph-x"></i>
          </button>
        </div>

        <div className={styles.drawerBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Transaction ID</label>
              <strong className={styles.mono} style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{selectedTxn.id}</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
              <div>
                <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Type</label>
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {selectedTxn.type === 'charge' ? 'Sales Revenue' : selectedTxn.type === 'payout' ? 'Withdrawal Payout' : selectedTxn.type === 'deposit' ? 'Treasury Deposit' : 'Refund'}
                </span>
              </div>

              <div>
                <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Status</label>
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{selectedTxn.status}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
              <div>
                <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Date</label>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{selectedTxn.date}</span>
              </div>

              <div>
                <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Time</label>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{selectedTxn.time}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
              <div>
                <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Payment Method</label>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{selectedTxn.methodSub}</span>
              </div>

              {selectedTxn.orderRef && (
                <div>
                  <label className={styles.sectionLabel} style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Order Link</label>
                  <Link 
                    href={`/orders/${selectedTxn.orderRef.replace('#', '')}`}
                    style={{ color: 'var(--brand-500)', fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem' }}
                    onClick={onClose}
                  >
                    {selectedTxn.orderRef}
                  </Link>
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Gross Amount</span>
                <span className={styles.mono} style={{ color: 'var(--text-primary)' }}>{formatCurrency(selectedTxn.amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Other Charges (Influencer Share)</span>
                <span className={styles.mono} style={{ color: 'var(--text-muted)' }}>{formatCurrency(selectedTxn.fee, true)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Net Inflow</span>
                <span className={styles.mono} style={{ fontWeight: 700, color: 'var(--brand-500)', fontSize: '1.1rem' }}>{formatCurrency(selectedTxn.net)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.drawerFooter}>
          <button className={styles.drawerResetBtn} style={{ width: '100%' }} onClick={onClose}>Close Details</button>
        </div>
      </div>
    </div>
  );
}
