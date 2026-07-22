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

interface TransactionTableProps {
  filteredTxns: Transaction[];
  selected: Set<string>;
  isLoading: boolean;
  toggleAll: () => void;
  toggleRow: (id: string) => void;
  copyTxn: (id: string) => void;
  copiedId: string | null;
  setSelectedTxn: (t: Transaction) => void;
  rowMenuOpenId: string | null;
  setRowMenuOpenId: (id: string | null) => void;
  handleRefundTransaction: (id: string) => void;
  triggerToast: (msg: string, type: 'success' | 'loading') => void;
  formatCurrency: (val: number, isFee?: boolean) => string;
  rowRefs: React.MutableRefObject<{ [key: string]: HTMLDivElement | null }>;
  styles: any;
}

export default function TransactionTable({
  filteredTxns,
  selected,
  isLoading,
  toggleAll,
  toggleRow,
  copyTxn,
  copiedId,
  setSelectedTxn,
  rowMenuOpenId,
  setRowMenuOpenId,
  handleRefundTransaction,
  triggerToast,
  formatCurrency,
  rowRefs,
  styles,
}: TransactionTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th style={{ width: 40, textAlign: 'center' }}>
              <input 
                type="checkbox" 
                className={styles.checkbox} 
                onChange={toggleAll} 
                checked={selected.size === filteredTxns.length && filteredTxns.length > 0} 
              />
            </th>
            <th>Transaction ID</th>
            <th>Date</th>
            <th>Order ID</th>
            <th>Method</th>
            <th>Status</th>
            <th style={{ textAlign: 'right' }}>Amount</th>
            <th style={{ textAlign: 'right' }}>Other Charges</th>
            <th style={{ textAlign: 'right', color: 'var(--text-primary)' }}>Net</th>
            <th style={{ width: 48, textAlign: 'center' }}></th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <tr key={`skeleton-${idx}`} className={styles.tableRow} style={{ pointerEvents: 'none' }}>
                <td style={{ textAlign: 'center' }}>
                  <div className={styles.skeletonCheckbox}></div>
                </td>
                <td>
                  <div className={styles.txnIdWrapper}>
                    <div className={styles.skeletonText} style={{ width: '90px', height: '16px' }}></div>
                  </div>
                </td>
                <td className={styles.dateCell}>
                  <div className={styles.skeletonText} style={{ width: '80px', height: '16px' }}></div>
                </td>
                <td>
                  <div className={styles.skeletonText} style={{ width: '60px', height: '16px' }}></div>
                </td>
                <td>
                  <div className={styles.skeletonText} style={{ width: '70px', height: '16px' }}></div>
                </td>
                <td>
                  <div className={styles.skeletonText} style={{ width: '75px', height: '16px' }}></div>
                </td>
                <td className={styles.amountText} style={{ textAlign: 'right' }}>
                  <div className={styles.skeletonText} style={{ width: '65px', height: '16px', marginLeft: 'auto' }}></div>
                </td>
                <td className={styles.feeText} style={{ textAlign: 'right' }}>
                  <div className={styles.skeletonText} style={{ width: '50px', height: '16px', marginLeft: 'auto' }}></div>
                </td>
                <td className={styles.netText} style={{ textAlign: 'right' }}>
                  <div className={styles.skeletonText} style={{ width: '65px', height: '16px', marginLeft: 'auto' }}></div>
                </td>
                <td></td>
              </tr>
            ))
          ) : filteredTxns.length === 0 ? (
            <tr>
              <td colSpan={10} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                <i className="ph ph-folder-open" style={{ fontSize: 32, marginBottom: '0.5rem', display: 'block' }}></i>
                No transactions matched the active filters.
              </td>
            </tr>
          ) : (
            filteredTxns.map((t) => {
              const isSelected = selected.has(t.id);
              let rowClass = `${styles.tableRow} ${isSelected ? styles.rowSelected : ''}`;
              if (t.type === 'refund') rowClass += ` ${styles.rowRefund}`;
              if (t.type === 'failed') rowClass += ` ${styles.failedText}`;

              let iconClass = styles.iconCharge;
              let iconElement = <i className="ph ph-arrow-down-left"></i>;
              if (t.type === 'refund') {
                iconClass = styles.iconRefund;
                iconElement = <i className="ph ph-arrow-up-right"></i>;
              } else if (t.type === 'failed') {
                iconClass = styles.iconFailed;
                iconElement = <i className="ph ph-x"></i>;
              }

              let methodSvg = null;
              if (t.method === 'Visa') {
                methodSvg = (
                  <svg width="16" height="11" viewBox="0 0 16 11" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: 'currentColor' }}>
                    <path d="M6.0125 7.5L7.8875 1.5H10.15L8.275 7.5H6.0125ZM11.45 1.6375C11.1625 1.525 10.6625 1.4125 10.025 1.4125C7.9 1.4125 6.4375 2.5 6.425 4.3125C6.4125 5.6375 7.65 6.375 8.5875 6.825C9.55 7.2875 9.875 7.575 9.875 7.975C9.875 8.5875 9.1125 8.8625 8.325 8.8625C7.3875 8.8625 6.7875 8.625 6.3 8.4L5.95 10.0375C6.4375 10.2625 7.275 10.45 8.1625 10.45C10.4875 10.45 11.9125 9.35 11.9375 7.4625C11.95 6.325 11.2375 5.4875 9.5375 4.675C8.7125 4.2875 8.1875 4.025 8.1875 3.5125C8.1875 3.0375 8.7375 2.7625 9.5 2.7625C10.1375 2.75 10.65 2.875 11.0375 3.0375L11.45 1.6375ZM15.425 7.5H16L15.175 1.5H13.4125C13.0625 1.5 12.7875 1.675 12.65 2.0125L10.7875 7.5H13.0625L13.5125 6.275H16L15.425 7.5ZM14.125 4.6375L14.7125 3.0125L15.05 4.6375H14.125ZM3.7 7.5L5.4375 1.5H3.325L1.875 6.55L1.5875 5.1C1.5 4.7125 1.225 4.475 0.8875 4.4125L0.0125 4.3125L0 4.675C0.375 4.8 0.775 5.025 1.05 5.2875L2.3 7.5H3.7Z" fill="currentColor"/>
                  </svg>
                );
              } else if (t.method === 'Mastercard') {
                methodSvg = (
                  <svg width="16" height="10" viewBox="0 0 16 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="5" cy="5" r="5" fill="#EB001B"/>
                    <circle cx="11" cy="5" r="5" fill="#F79E1B"/>
                  </svg>
                );
              } else if (t.method === 'ACH') {
                methodSvg = <i className="ph-fill ph-bank" style={{ color: 'var(--text-muted)' }}></i>;
              } else if (t.method === 'PayPal') {
                methodSvg = <i className="ph-fill ph-paypal-logo" style={{ color: '#0079C1' }}></i>;
              } else if (t.method === 'Apple Pay') {
                methodSvg = <i className="ph-fill ph-apple-logo" style={{ color: 'var(--text-primary)' }}></i>;
              }

              let statusPillClass = styles.statusSuccess;
              if (t.status === 'Pending') statusPillClass = styles.statusPending;
              else if (t.status === 'Refunded') statusPillClass = styles.statusRefunded;
              else if (t.status === 'Failed') statusPillClass = styles.statusFailed;

              return (
                <tr 
                  key={t.id} 
                  className={rowClass}
                  onClick={() => setSelectedTxn(t)}
                  style={{ cursor: 'pointer' }}
                >
                  <td style={{ textAlign: 'center' }}>
                    <input 
                      type="checkbox" 
                      className={styles.checkbox} 
                      checked={isSelected} 
                      onChange={() => toggleRow(t.id)} 
                      onClick={(e) => e.stopPropagation()} 
                    />
                  </td>
                  <td>
                    <div className={styles.txnIdWrapper}>
                      <div className={`${styles.txnIdIcon} ${iconClass}`}>{iconElement}</div>
                      <span className={`${styles.txnId} ${styles.mono}`}>{t.id}</span>
                      <button 
                        className={`${styles.copyBtn} ${copiedId === t.id ? styles.copySuccess : ''}`} 
                        onClick={(e) => { e.stopPropagation(); copyTxn(t.id); }}
                      >
                        <i className={copiedId === t.id ? 'ph-fill ph-check-circle' : 'ph ph-copy'}></i>
                      </button>
                    </div>
                  </td>
                  <td className={styles.dateCell}>
                    {t.date}, <span className={styles.dateTime}>{t.time}</span>
                  </td>
                  <td>
                    {t.orderRef ? (
                      <Link 
                        href={`/orders/${t.orderRef.replace('#', '')}`} 
                        style={{ color: 'var(--brand-500)', fontWeight: 600, textDecoration: 'none' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {t.orderRef}
                      </Link>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td style={{ opacity: t.type === 'refund' ? 0.8 : 1 }}>
                    <div className={styles.methodPill}>
                      {methodSvg}
                      <span className={styles.methodText}>{t.methodSub}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`${styles.statusPill} ${statusPillClass}`}>
                      {t.status === 'Succeeded' && <i className="ph ph-check" style={{ marginRight: 4 }}></i>}
                      {t.status === 'Pending' && (
                        <span style={{ display: 'inline-flex', position: 'relative', width: 6, height: 6, marginRight: 6 }}>
                          <span style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: '50%', backgroundColor: '#fbbf24', opacity: 0.75, animation: 'pingSlow 2s infinite' }}></span>
                          <span style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '50%', backgroundColor: '#f59e0b' }}></span>
                        </span>
                      )}
                      {t.status}
                    </span>
                  </td>
                  <td className={`${styles.amountText} ${styles.mono}`} style={{ textAlign: 'right' }}>{formatCurrency(t.amount)}</td>
                  <td className={`${styles.feeText} ${styles.mono}`} style={{ textAlign: 'right' }}>{formatCurrency(t.fee, true)}</td>
                  <td className={`${styles.netText} ${styles.mono}`} style={{ textAlign: 'right', color: t.type === 'refund' ? 'var(--text-muted)' : '' }}>{formatCurrency(t.net)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div 
                      className={styles.rowMenuWrapper}
                      ref={el => { rowRefs.current[t.id] = el; }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button 
                        className={styles.actionBtn}
                        onClick={() => setRowMenuOpenId(rowMenuOpenId === t.id ? null : t.id)}
                      >
                        <i className="ph ph-dots-three" style={{ fontSize: 18 }}></i>
                      </button>

                      {rowMenuOpenId === t.id && (
                        <div className={styles.rowContextMenu}>
                          <div className={styles.contextHeader}>Actions &bull; {t.id}</div>
                          <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); copyTxn(t.id); }}>
                            <i className="ph ph-copy"></i> Copy Txn ID
                          </button>
                          <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); triggerToast('Receipt download initiated!', 'success'); }}>
                            <i className="ph ph-receipt"></i> Get Receipt
                          </button>
                          {t.status !== 'Refunded' && t.type !== 'refund' && (
                            <button className={`${styles.contextItem} ${styles.itemDanger}`} onClick={() => handleRefundTransaction(t.id)}>
                              <i className="ph ph-arrow-u-up-left"></i> Refund Charge
                            </button>
                          )}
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
  );
}
