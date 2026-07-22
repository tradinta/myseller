'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './WalletTab.module.css';
import { authClient } from '@/lib/auth-client';

interface Payout {
  id: string;
  status: string;
  date: string;
  time: string;
  destType: string;
  destName: string;
  destSub: string;
  expectedDate: string | null;
  amount: number;
}

const initialPayouts: Payout[] = [
  {
    id: 'po_8N9x',
    status: 'In Transit',
    date: 'Oct 24',
    time: '00:01:12',
    destType: 'Bank',
    destName: 'Chase Checking',
    destSub: '••••4242',
    expectedDate: 'Oct 25',
    amount: 1850.00
  },
  {
    id: 'po_7M2m',
    status: 'Paid',
    date: 'Oct 23',
    time: '00:01:05',
    destType: 'Bank',
    destName: 'Chase Checking',
    destSub: '••••4242',
    expectedDate: null,
    amount: 2104.50
  },
  {
    id: 'po_6L1b',
    status: 'Paid instantly',
    date: 'Oct 22',
    time: '14:30:22',
    destType: 'Card',
    destName: 'Business Debit',
    destSub: '••••8810',
    expectedDate: null,
    amount: 500.00
  },
  {
    id: 'po_5K9c',
    status: 'Failed',
    date: 'Oct 21',
    time: '00:01:10',
    destType: 'Bank',
    destName: 'Old Account',
    destSub: '••••1122',
    expectedDate: 'Account closed',
    amount: 3410.20
  }
];

export default function WalletTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [balance, setBalance] = useState(0.00);
  const [pendingBalance, setPendingBalance] = useState(0.00);
  
  // Dialog modal states
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [isLinkOpen, setIsLinkOpen] = useState(false);

  // Copied & toast animations
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'loading' } | null>(null);

  // Dropdown states
  const [rowMenuOpenId, setRowMenuOpenId] = useState<string | null>(null);
  const [destMenuOpen, setDestMenuOpen] = useState<string | null>(null); // 'chase' or 'debit'

  // Tab filtering
  const [activeTab, setActiveTab] = useState<'all' | 'manual'>('all');

  // Input states
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [withdrawDest, setWithdrawDest] = useState('Chase Checking (••••4242)');
  const [addFundsAmt, setAddFundsAmt] = useState('');
  const [newBankName, setNewBankName] = useState('');
  const [newRouting, setNewRouting] = useState('');
  const [newAccount, setNewAccount] = useState('');

  const rowRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const destRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const fetchWallet = async () => {
    if (!userId) return;
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/wallet?userId=${userId}`);
      if (!res.ok) throw new Error('Failed to fetch wallet');
      const data = await res.json();
      
      setBalance(Number(data.balance) || 0.00);
      
      // Calculate pending balance: sum of PENDING transaction amounts
      const pending = data.transactions
        .filter((tx: any) => tx.status === 'PENDING')
        .reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);
      setPendingBalance(pending);

      // Map DB transactions to Payout rows
      if (data.transactions && data.transactions.length > 0) {
        const mapped: Payout[] = data.transactions.map((tx: any) => {
          const amt = Math.abs(Number(tx.amount));
          const dateObj = new Date(tx.createdAt);
          const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          
          let destType = 'Bank';
          let destName = 'Chase Checking';
          let destSub = '••••4242';
          
          if (tx.description.toLowerCase().includes('debit') || tx.description.toLowerCase().includes('card')) {
            destType = 'Card';
            destName = 'Business Debit';
            destSub = '••••8810';
          }
          
          let statusText = 'Paid';
          if (tx.status === 'PENDING') {
            statusText = 'In Transit';
          } else if (tx.status === 'FAILED') {
            statusText = 'Failed';
          } else if (tx.type === 'WITHDRAWAL' && destType === 'Card') {
            statusText = 'Paid instantly';
          }

          return {
            id: tx.id,
            status: statusText,
            date: dateStr,
            time: timeStr,
            destType,
            destName,
            destSub,
            expectedDate: tx.status === 'PENDING' ? 'Est. Payout' : null,
            amount: amt
          };
        });
        setPayouts(mapped);
      } else {
        setPayouts([]);
      }
    } catch (err) {
      console.error('Error fetching wallet:', err);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchWallet();
    }
  }, [userId]);

  // Listen to Topbar actions
  useEffect(() => {
    const handlePayOut = () => setIsWithdrawOpen(true);
    const handleAddFunds = () => setIsAddFundsOpen(true);
    const handleLinkBank = () => setIsLinkOpen(true);
    const handleExportLedgerTrigger = () => handleExportLedger();

    window.addEventListener('open-payout-modal', handlePayOut);
    window.addEventListener('open-add-funds-modal', handleAddFunds);
    window.addEventListener('open-link-bank-modal', handleLinkBank);
    window.addEventListener('export-payouts-ledger', handleExportLedgerTrigger);

    return () => {
      window.removeEventListener('open-payout-modal', handlePayOut);
      window.removeEventListener('open-add-funds-modal', handleAddFunds);
      window.removeEventListener('open-link-bank-modal', handleLinkBank);
      window.removeEventListener('export-payouts-ledger', handleExportLedgerTrigger);
    };
  }, []);

  const savePayouts = (updated: Payout[], newBal: number) => {
    setPayouts(updated);
    setBalance(newBal);
  };

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rowMenuOpenId && rowRefs.current[rowMenuOpenId] && !rowRefs.current[rowMenuOpenId]?.contains(target)) {
        setRowMenuOpenId(null);
      }
      if (destMenuOpen && destRefs.current[destMenuOpen] && !destRefs.current[destMenuOpen]?.contains(target)) {
        setDestMenuOpen(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [rowMenuOpenId, destMenuOpen]);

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
    triggerToast(`Copied ID ${id} to clipboard!`, 'success');
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmt);
    if (!amount || amount <= 0 || amount > balance || !userId) {
      triggerToast('Invalid payout amount or insufficient funds.', 'success');
      return;
    }

    const isInstant = withdrawDest.includes('Debit');
    triggerToast('Initiating withdrawal request...', 'loading');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/wallet/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount,
          destType: isInstant ? 'Card' : 'Bank',
          destName: isInstant ? 'Business Debit' : 'Chase Checking',
          destSub: isInstant ? '••••8810' : '••••4242'
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Withdrawal failed');
      }

      await fetchWallet();
      setIsWithdrawOpen(false);
      setWithdrawAmt('');
      setToast(null);
      triggerToast(`Fulfillment request of Kes ${amount.toFixed(2)} sent!`, 'success');
    } catch (err: any) {
      setToast(null);
      triggerToast(err.message || 'Withdrawal failed', 'success');
    }
  };

  const handleAddFundsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(addFundsAmt);
    if (!amount || amount <= 0 || !userId) return;

    triggerToast('Processing deposit to treasury...', 'loading');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/wallet/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, amount })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Deposit failed');
      }

      await fetchWallet();
      setIsAddFundsOpen(false);
      setAddFundsAmt('');
      setToast(null);
      triggerToast(`Treasury refilled with Kes ${amount.toFixed(2)}`, 'success');
    } catch (err: any) {
      setToast(null);
      triggerToast(err.message || 'Deposit failed', 'success');
    }
  };

  const handleLinkBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankName || !newAccount) return;

    setIsLinkOpen(false);
    setNewBankName('');
    setNewRouting('');
    setNewAccount('');

    triggerToast(`Account verification initiated for ${newBankName}!`, 'success');
  };

  const handleExportLedger = () => {
    triggerToast('Exporting payouts history to CSV format...', 'loading');
    setTimeout(() => {
      setToast(null);
      triggerToast('Payouts ledger downloaded successfully!', 'success');
    }, 2000);
  };

  const filteredPayouts = payouts.filter(p => {
    if (activeTab === 'manual') {
      return p.status === 'Paid instantly' || p.amount < 1000; // mocks manual
    }
    return true;
  });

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

      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        <div className={styles.topSection}>
          {/* Main Wallet Vault Card */}
          <div className={`${styles.walletVault} ${styles.walletPattern}`}>
            <div className={styles.vaultGlow}></div>
            <div className={styles.vaultBody}>
              <div className={styles.vaultHeader}>
                <div className={styles.vaultTitleWrapper}>
                  <div className={styles.vaultIconBox}>
                    <i className="ph-fill ph-wallet text-white text-lg"></i>
                  </div>
                  <span className={styles.vaultTitle}>MySeller Treasury</span>
                </div>
                <span className={styles.statusActive}>
                  <div className={styles.pulseDot}>
                    <div className={styles.pulseDotPing}></div>
                    <div className={styles.pulseDotSolid}></div>
                  </div>
                  Active
                </span>
              </div>
              
              <div>
                <div className={styles.balanceLabel}>Available to Pay Out</div>
                <div className={styles.balanceRow}>
                  <span className={styles.mainBalance}>Kes {balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span className={styles.balanceCurrency}>KES</span>
                </div>
              </div>

              <div className={styles.vaultStats}>
                <div>
                  <div className={styles.statLabel}>Pending Clearance <i className="ph-fill ph-info" style={{ marginLeft: 4, cursor: 'help' }} title="Funds from recent transactions clearing within 1-3 business days"></i></div>
                  <div className={styles.statValue}>Kes {pendingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                </div>
                <div>
                  <div className={styles.statLabel}>Reserved Funds <i className="ph-fill ph-info" style={{ marginLeft: 4, cursor: 'help' }} title="Rolling reserve held for disputes and chargebacks"></i></div>
                  <div className={styles.statValue}>Kes 450.00</div>
                </div>
              </div>
            </div>

            <div className={styles.vaultFooter}>
              <span className={styles.autoPayoutText}>Auto-payouts: Daily at 12:00 AM</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className={styles.btnVaultSec} onClick={() => setIsAddFundsOpen(true)}>Add Funds</button>
                <button className={styles.btnVaultPri} onClick={() => setIsWithdrawOpen(true)}>Pay Out Now</button>
              </div>
            </div>
          </div>

          {/* Linked Accounts Sidebar */}
          <div className={styles.linkedSidebar}>
            <h3 className={styles.sidebarTitle}>Payout Destinations</h3>
            
            <div className={`${styles.accountCard} ${styles.accountCardPrimary}`} ref={el => { destRefs.current['chase'] = el; }}>
              <div className={styles.defaultTag}>DEFAULT</div>
              <div className={styles.acctBody}>
                <div className={`${styles.acctIconBox} ${styles.acctIconBank}`}>
                  <i className="ph-fill ph-bank text-lg"></i>
                </div>
                <div>
                  <div className={styles.acctName}>Chase Checking</div>
                  <div className={styles.acctSub}>•••• 4242</div>
                </div>
              </div>
              <div className={styles.acctFooter}>
                <span className={styles.acctMeta}>Routing: •••••221</span>
                <button 
                  className={styles.manageBtn}
                  onClick={() => setDestMenuOpen(destMenuOpen === 'chase' ? null : 'chase')}
                >
                  Manage <i className="ph ph-caret-down" style={{ marginLeft: 2 }}></i>
                </button>
              </div>

              {destMenuOpen === 'chase' && (
                <div className={styles.destDropdown}>
                  <button className={styles.destDropdownItem} onClick={() => { setDestMenuOpen(null); triggerToast('Chase bank details verified!', 'success'); }}>
                    <i className="ph ph-shield-check"></i> Verify details
                  </button>
                  <button className={styles.destDropdownItem} onClick={() => { setDestMenuOpen(null); triggerToast('Destination updated successfully', 'success'); }}>
                    <i className="ph ph-pencil"></i> Edit details
                  </button>
                </div>
              )}
            </div>

            <div className={`${styles.accountCard} ${styles.accountCardSecondary}`} ref={el => { destRefs.current['debit'] = el; }}>
              <div className={styles.acctBody}>
                <div className={`${styles.acctIconBox} ${styles.acctIconCard}`}>
                  <i className="ph-fill ph-credit-card text-lg"></i>
                </div>
                <div>
                  <div className={styles.acctName}>Business Debit</div>
                  <div className={styles.acctSub}>•••• 8810</div>
                </div>
              </div>
              <div className={styles.acctFooter}>
                <span className={styles.acctMeta}><i className="ph ph-lightning" style={{ marginRight: 4 }}></i> Instant payouts eligible</span>
                <button 
                  className={styles.manageBtn}
                  onClick={() => setDestMenuOpen(destMenuOpen === 'debit' ? null : 'debit')}
                >
                  Manage <i className="ph ph-caret-down" style={{ marginLeft: 2 }}></i>
                </button>
              </div>

              {destMenuOpen === 'debit' && (
                <div className={styles.destDropdown}>
                  <button className={styles.destDropdownItem} onClick={() => { setDestMenuOpen(null); triggerToast('Set debit card as default', 'success'); }}>
                    <i className="ph ph-check"></i> Make Default
                  </button>
                  <button className={styles.destDropdownItem} onClick={() => { setDestMenuOpen(null); triggerToast('Instant eligibility checked', 'success'); }}>
                    <i className="ph ph-lightning"></i> Run speed check
                  </button>
                </div>
              )}
            </div>

            <button className={styles.linkNewBtn} onClick={() => setIsLinkOpen(true)}>
              <i className="ph ph-plus" style={{ marginRight: 6 }}></i> Link New Account
            </button>
          </div>
        </div>

        {/* Next Payout Tracker */}
        <div className={styles.trackerCard}>
          <div className={styles.trackerHeader}>
            <h3 className={styles.trackerTitle}>
              <i className="ph-fill ph-calendar-check" style={{ color: 'var(--brand-500)', marginRight: 8, fontSize: '1.125rem' }}></i> 
              Next Scheduled Payout
            </h3>
            <span className={styles.trackerAmount}>Kes {pendingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>

          <div className={styles.timeline}>
            <div className={styles.timelineBg}></div>
            <div className={styles.timelineFill}></div>

            <div className={styles.stepNode}>
              <div className={`${styles.stepIcon} ${styles.iconCompleted}`}><i className="ph ph-check"></i></div>
              <span className={`${styles.stepTitle} ${styles.titleCompleted}`}>Processed</span>
              <span className={styles.stepSub}>Oct 23, 11:59 PM</span>
            </div>

            <div className={styles.stepNode}>
              <div className={`${styles.stepIcon} ${styles.iconCurrent}`}><div className={styles.pulseTransit}></div></div>
              <span className={`${styles.stepTitle} ${styles.titleCurrent}`}>In Transit</span>
              <span className={styles.stepSub}>ACH Transfer</span>
            </div>

            <div className={styles.stepNode} style={{ opacity: 0.5 }}>
              <div className={`${styles.stepIcon} ${styles.iconFuture}`}><i className="ph ph-bank"></i></div>
              <span className={`${styles.stepTitle} ${styles.titleFuture}`}>Arrival</span>
              <span className={styles.stepSub}>Est. Oct 25</span>
            </div>
          </div>
        </div>

        <div className={styles.tableSection}>
          <div className={styles.tableHeader}>
            <div className={styles.tabs}>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('all')}
              >
                Past Payouts
              </button>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'manual' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('manual')}
              >
                Manual Withdrawals
              </button>
            </div>
            <button className={styles.filterBtnSolid} onClick={handleExportLedger}>
              <i className="ph ph-download-simple" style={{ color: 'var(--text-muted)' }}></i> Export Ledger
            </button>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Payout ID</th>
                  <th>Initiated</th>
                  <th>Destination</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ width: 48, textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredPayouts.map(po => {
                  let rowClass = styles.tableRow;
                  if (po.status === 'Failed') rowClass += ` ${styles.rowFailed}`;

                  let iconClass = styles.iconPaid;
                  let iconElement = <i className="ph ph-arrow-up-right"></i>;
                  if (po.status === 'In Transit') {
                    iconClass = styles.iconTransit;
                  } else if (po.status === 'Paid instantly') {
                    iconClass = styles.iconInstant;
                    iconElement = <i className="ph ph-lightning"></i>;
                  } else if (po.status === 'Failed') {
                    iconClass = styles.iconFailedRed;
                    iconElement = <i className="ph ph-warning-circle"></i>;
                  }

                  let statusClass = styles.statusSuccess;
                  if (po.status === 'In Transit') statusClass = styles.statusTransit;
                  else if (po.status === 'Failed') statusClass = styles.statusFailed;

                  return (
                    <tr key={po.id} className={rowClass}>
                      <td>
                        <div className={styles.payoutIdWrapper}>
                          <div className={`${styles.payoutIdIcon} ${iconClass}`}>{iconElement}</div>
                          <span className={`${styles.payoutId} ${styles.mono}`}>{po.id}</span>
                          <button className={`${styles.copyBtn} ${copiedId === po.id ? styles.copySuccess : ''}`} onClick={(e) => { e.stopPropagation(); copyId(po.id); }}>
                            <i className={copiedId === po.id ? 'ph-fill ph-check-circle' : 'ph ph-copy'}></i>
                          </button>
                        </div>
                      </td>
                      <td className={`${styles.dateCell} ${styles.mono}`}>
                        {po.date}, <span className={styles.dateTime}>{po.time}</span>
                      </td>
                      <td>
                        <div className={styles.destCell}>
                          {po.destType === 'Bank' ? <i className="ph-fill ph-bank" style={{ color: 'var(--text-muted)' }}></i> : <i className="ph-fill ph-credit-card" style={{ color: 'var(--text-muted)' }}></i>}
                          <span className={styles.destName}>{po.destName}</span>
                          <span className={`${styles.destSub} ${styles.mono}`}>{po.destSub}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.statusPill} ${statusClass}`}>
                          {po.status === 'In Transit' && <i className="ph ph-airplane-tilt" style={{ marginRight: 4 }}></i>}
                          {po.status === 'Paid' || po.status === 'Paid instantly' ? <i className="ph ph-check" style={{ marginRight: 4 }}></i> : null}
                          {po.status === 'Failed' && <i className="ph ph-x" style={{ marginRight: 4 }}></i>}
                          {po.status}
                        </span>
                        {po.expectedDate && (
                          <div className={po.status === 'Failed' ? styles.statusSubRed : styles.statusSub}>
                            {po.status === 'In Transit' ? `Expected ${po.expectedDate}` : po.expectedDate}
                          </div>
                        )}
                      </td>
                      <td className={`${styles.amount} ${styles.mono} ${po.status === 'Failed' ? styles.amountFailed : ''}`} style={{ textAlign: 'right' }}>
                        Kes {po.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div 
                          className={styles.rowMenuWrapper}
                          ref={el => { rowRefs.current[po.id] = el; }}
                        >
                          <button 
                            className={styles.actionBtn}
                            onClick={() => setRowMenuOpenId(rowMenuOpenId === po.id ? null : po.id)}
                          >
                            <i className="ph ph-dots-three" style={{ fontSize: 18 }}></i>
                          </button>

                          {rowMenuOpenId === po.id && (
                            <div className={styles.rowContextMenu}>
                              <div className={styles.contextHeader}>Payout &bull; {po.id}</div>
                              <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); copyId(po.id); }}>
                                <i className="ph ph-copy"></i> Copy reference
                              </button>
                              <button className={styles.contextItem} onClick={() => { setRowMenuOpenId(null); triggerToast('Payout receipt downloaded!', 'success'); }}>
                                <i className="ph ph-download-simple"></i> Get receipt
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className={styles.tableFooter}>
            <button className={styles.viewAllBtn} onClick={() => triggerToast('No older payouts to display', 'success')}>View all historical payouts</button>
          </div>
        </div>

      </div>

      {/* Pay Out Now modal overlay */}
      {isWithdrawOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsWithdrawOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Request Payout</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsWithdrawOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className={styles.formLayout}>
              <div className={styles.balanceStatusBox}>
                <span>Available Treasury Balance</span>
                <strong>Kes {balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
              </div>

              <div className={styles.formGroup}>
                <label>Withdrawal Amount (Kes) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  placeholder="e.g. 5000.00" 
                  value={withdrawAmt}
                  onChange={e => setWithdrawAmt(e.target.value)}
                  max={balance}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Payout Destination</label>
                <select value={withdrawDest} onChange={e => setWithdrawDest(e.target.value)}>
                  <option value="Chase Checking (••••4242)">Chase Checking (••••4242) &bull; Free (1-2 days)</option>
                  <option value="Business Debit (••••8810)">Business Debit (••••8810) &bull; Instant ($1.50 Fee)</option>
                </select>
              </div>

              <div className={styles.modalFooter}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setIsWithdrawOpen(false)}>Cancel</button>
                <button type="submit" className={styles.modalSubmitBtn}>Confirm Withdrawal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Funds modal overlay */}
      {isAddFundsOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsAddFundsOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Add Funds to Treasury</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsAddFundsOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleAddFundsSubmit} className={styles.formLayout}>
              <div className={styles.formGroup}>
                <label>Amount to Add (Kes) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  placeholder="e.g. 1000.00" 
                  value={addFundsAmt}
                  onChange={e => setAddFundsAmt(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Funding Source</label>
                <select>
                  <option>Chase Checking (••••4242)</option>
                </select>
              </div>

              <div className={styles.modalFooter}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setIsAddFundsOpen(false)}>Cancel</button>
                <button type="submit" className={styles.modalSubmitBtn}>Deposit Funds</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Account modal overlay */}
      {isLinkOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsLinkOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Link Payout Destination</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsLinkOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <form onSubmit={handleLinkBankSubmit} className={styles.formLayout}>
              <div className={styles.formGroup}>
                <label>Bank Name *</label>
                <input 
                  type="text" 
                  placeholder="e.g. Chase Bank, Wells Fargo" 
                  value={newBankName}
                  onChange={e => setNewBankName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Routing Number *</label>
                  <input 
                    type="text" 
                    placeholder="9 digits" 
                    value={newRouting}
                    onChange={e => setNewRouting(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Account Number *</label>
                  <input 
                    type="text" 
                    placeholder="Account number" 
                    value={newAccount}
                    onChange={e => setNewAccount(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setIsLinkOpen(false)}>Cancel</button>
                <button type="submit" className={styles.modalSubmitBtn}>Link Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
