'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './TransactionTab.module.css';
import { authClient } from '@/lib/auth-client';

import TransactionMetrics from './TransactionMetrics';
import TransactionFilters from './TransactionFilters';
import TransactionTable from './TransactionTable';
import TransactionDrawer from './TransactionDrawer';
import RefundModal from './RefundModal';

export interface Transaction {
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

export default function TransactionTab() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [txns, setTxns] = useState<Transaction[]>([]);
  const [walletBalance, setWalletBalance] = useState(0.00);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [rowMenuOpenId, setRowMenuOpenId] = useState<string | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'loading' } | null>(null);

  const [refundModalState, setRefundModalState] = useState<{
    isOpen: boolean;
    isBulk: boolean;
    orderIds: string[];
    totalAmount: number;
  } | null>(null);

  // Filters State
  const [activeTab, setActiveTab] = useState<'all' | 'succeeded' | 'pending'>('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days'>('all');
  const [selectedMethod, setSelectedMethod] = useState<string>('all');
  const [isDatePopoverOpen, setIsDatePopoverOpen] = useState(false);
  const [isMethodPopoverOpen, setIsMethodPopoverOpen] = useState(false);

  // Advanced Filters Panel
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [statusFilter, setStatusFilter] = useState({
    Succeeded: true,
    Pending: true,
    Failed: true,
    Refunded: true
  });

  const [isLoading, setIsLoading] = useState(true);

  // Refs for click outside
  const dateRef = useRef<HTMLDivElement | null>(null);
  const methodRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const fetchTransactions = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/wallet?userId=${userId}`);
      if (!res.ok) throw new Error('Failed to fetch wallet transactions');
      const data = await res.json();

      setWalletBalance(Number(data.balance) || 0);

      if (data.transactions && data.transactions.length > 0) {
        // Filter out non-seller/non-sale inflows (like influencer commissions)
        const allowedTypes = ['MERCHANT_SALE', 'WITHDRAWAL', 'DEPOSIT'];
        const validTransactions = data.transactions.filter((tx: any) => allowedTypes.includes(tx.type));

        const mapped: Transaction[] = validTransactions.map((tx: any) => {
          const amt = Number(tx.amount);
          const dateObj = new Date(tx.createdAt);
          const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          
          let tType = 'charge';
          if (tx.type === 'WITHDRAWAL') tType = 'payout';
          else if (tx.type === 'DEPOSIT') tType = 'deposit';
          else if (tx.type === 'REFUND' || tx.type === 'CLAWBACK') tType = 'refund';
          else if (tx.status === 'FAILED') tType = 'failed';

          let orderRef = '';
          if (tx.referenceId) {
            orderRef = `#${tx.referenceId}`;
          }

          let method = 'Visa';
          let methodSub = 'Card';
          if (tx.paymentMethod) {
            const pm = tx.paymentMethod.toLowerCase();
            if (pm.includes('visa')) {
              method = 'Visa';
              methodSub = 'Visa';
            } else if (pm.includes('mastercard') || pm.includes('master')) {
              method = 'Mastercard';
              methodSub = 'Mastercard';
            } else if (pm.includes('card')) {
              method = 'Visa';
              methodSub = 'Card';
            } else if (pm.includes('paypal')) {
              method = 'PayPal';
              methodSub = 'PayPal';
            } else if (pm.includes('mpesa')) {
              method = 'Mpesa';
              methodSub = 'Mpesa';
            } else if (pm.includes('ach') || pm.includes('bank')) {
              method = 'ACH';
              methodSub = 'Bank Transfer';
            }
          } else if (tx.description.toLowerCase().includes('chase') || tx.description.toLowerCase().includes('bank')) {
            method = 'ACH';
            methodSub = 'Chase Checking';
          } else if (tx.description.toLowerCase().includes('debit') || tx.description.toLowerCase().includes('card')) {
            method = 'Visa';
            methodSub = 'Business Debit';
          }

          let statusText = 'Succeeded';
          if (tx.status === 'PENDING') statusText = 'Pending';
          else if (tx.status === 'FAILED') statusText = 'Failed';
          else if (tx.type === 'REFUND' || tx.type === 'CLAWBACK') statusText = 'Refunded';

          const otherCharges = tx.partnerShare ? Number(tx.partnerShare) : 0;
          const net = amt - otherCharges;

          return {
            id: tx.id,
            type: tType,
            date: dateStr,
            time: timeStr,
            descText: tx.description,
            orderRef,
            customer: tx.customerName || 'Customer',
            method,
            methodSub,
            status: statusText,
            amount: amt,
            fee: otherCharges,
            net
          };
        });

        // Default layout order sorted by status ('Succeeded' first, then others)
        const sorted = [...mapped].sort((a, b) => {
          if (a.status === 'Succeeded' && b.status !== 'Succeeded') return -1;
          if (a.status !== 'Succeeded' && b.status === 'Succeeded') return 1;
          return 0;
        });

        setTxns(sorted);
      } else {
        setTxns([]);
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [userId]);

  // Listen to Topbar actions
  useEffect(() => {
    const handleExport = () => handleBulkExport();
    const handleBulkRefundListener = () => handleBulkRefundTrigger();
    const handleOpenDrawer = () => setIsFilterDrawerOpen(true);

    window.addEventListener('open-export-modal', handleExport);
    window.addEventListener('bulk-refund-selected', handleBulkRefundListener);
    window.addEventListener('open-filter-drawer', handleOpenDrawer);

    return () => {
      window.removeEventListener('open-export-modal', handleExport);
      window.removeEventListener('bulk-refund-selected', handleBulkRefundListener);
      window.removeEventListener('open-filter-drawer', handleOpenDrawer);
    };
  }, [selected, txns]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isDatePopoverOpen && dateRef.current && !dateRef.current.contains(target)) {
        setIsDatePopoverOpen(false);
      }
      if (isMethodPopoverOpen && methodRef.current && !methodRef.current.contains(target)) {
        setIsMethodPopoverOpen(false);
      }
      if (rowMenuOpenId && rowRefs.current[rowMenuOpenId] && !rowRefs.current[rowMenuOpenId]?.contains(target)) {
        setRowMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isDatePopoverOpen, isMethodPopoverOpen, rowMenuOpenId]);

  const triggerToast = (message: string, type: 'success' | 'loading' = 'success', duration = 3000) => {
    setToast({ message, type });
    if (type === 'success') {
      setTimeout(() => setToast(null), duration);
    }
  };

  const copyTxn = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    triggerToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatCurrency = (val: number, isFee: boolean = false) => {
    const prefix = val < 0 && !isFee ? '-' : (isFee && val > 0 ? '-' : (isFee && val < 0 ? '+' : ''));
    const formattedVal = Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${prefix}Kes ${formattedVal}`;
  };

  const handleRefundTransaction = (txnId: string) => {
    setRowMenuOpenId(null);
    const item = txns.find(t => t.id === txnId);
    if (!item) return;

    if (item.status === 'Refunded' || item.type === 'refund') {
      triggerToast('Transaction is already refunded.', 'success');
      return;
    }

    const orderId = item.orderRef.replace('#', '');
    if (!orderId) {
      triggerToast('No order associated with this transaction.', 'success');
      return;
    }

    setRefundModalState({
      isOpen: true,
      isBulk: false,
      orderIds: [orderId],
      totalAmount: item.amount
    });
  };

  const handleBulkRefundTrigger = () => {
    const targets = Array.from(selected).filter(id => {
      const t = txns.find(x => x.id === id);
      return t && t.status !== 'Refunded' && t.type !== 'refund';
    });

    if (targets.length === 0) {
      triggerToast('No refundable charges selected.', 'success');
      return;
    }

    const ordersInfo = targets.map(id => {
      const t = txns.find(x => x.id === id)!;
      return {
        orderId: t.orderRef.replace('#', ''),
        amount: t.amount
      };
    });

    const totalAmount = ordersInfo.reduce((sum, o) => sum + o.amount, 0);
    const orderIds = ordersInfo.map(o => o.orderId);

    setRefundModalState({
      isOpen: true,
      isBulk: true,
      orderIds,
      totalAmount
    });
  };

  const handleBulkExport = () => {
    const targets = selected.size > 0 ? Array.from(selected) : filteredTxns.map(t => t.id);
    triggerToast(`Exporting ${targets.length} transactions as CSV...`, 'loading');
    setTimeout(() => {
      setToast(null);
      triggerToast('Export completed successfully!', 'success');
      setSelected(new Set());
    }, 2000);
  };

  const resetAllFilters = () => {
    setDateRange('all');
    setSelectedMethod('all');
    setMinAmount('');
    setMaxAmount('');
    setStatusFilter({
      Succeeded: true,
      Pending: true,
      Failed: true,
      Refunded: true
    });
  };

  // Filter pipeline
  const filteredTxns = txns.filter(t => {
    // 1. Tab check
    if (activeTab === 'succeeded' && t.status !== 'Succeeded') return false;
    if (activeTab === 'pending' && t.status !== 'Pending') return false;

    // 2. Date range check
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    if (dateRange === 'today' && t.date !== todayStr) return false;
    if (dateRange === 'yesterday' && t.date !== yesterdayStr) return false;

    // 3. Method check
    if (selectedMethod !== 'all' && t.method !== selectedMethod) return false;

    // 4. Amount range check
    const amt = Math.abs(t.amount);
    if (minAmount && amt < parseFloat(minAmount)) return false;
    if (maxAmount && amt > parseFloat(maxAmount)) return false;

    // 5. Drawer status checkboxes
    if (!statusFilter[t.status as keyof typeof statusFilter]) return false;

    return true;
  });

  const toggleAll = () => {
    if (selected.size === filteredTxns.length && filteredTxns.length > 0) setSelected(new Set());
    else setSelected(new Set(filteredTxns.map(t => t.id)));
  };

  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  // Calculate metrics dynamically
  const netVolume = txns
    .filter(t => t.status === 'Succeeded')
    .reduce((sum, t) => sum + t.net, 0);

  const pendingVolume = txns
    .filter(t => t.status === 'Pending')
    .reduce((sum, t) => sum + t.net, 0);

  const refundsVolume = txns
    .filter(t => t.status === 'Refunded')
    .reduce((sum, t) => sum + t.amount, 0);

  const hasActiveFilters = dateRange !== 'all' || selectedMethod !== 'all' || !!minAmount || !!maxAmount || !Object.values(statusFilter).every(Boolean);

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

      <div className={styles.body}>
        
        {/* Metric Cards Subcomponent */}
        <TransactionMetrics 
          walletBalance={walletBalance}
          netVolume={netVolume}
          pendingVolume={pendingVolume}
          refundsVolume={refundsVolume}
          isLoading={isLoading}
          formatCurrency={formatCurrency}
          styles={styles}
        />

        {/* Table Container */}
        <div className={styles.tableContainer}>
          
          {/* Filters Subcomponent */}
          <TransactionFilters 
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            dateRange={dateRange}
            setDateRange={setDateRange}
            selectedMethod={selectedMethod}
            setSelectedMethod={setSelectedMethod}
            isDatePopoverOpen={isDatePopoverOpen}
            setIsDatePopoverOpen={setIsDatePopoverOpen}
            isMethodPopoverOpen={isMethodPopoverOpen}
            setIsMethodPopoverOpen={setIsMethodPopoverOpen}
            setIsFilterDrawerOpen={setIsFilterDrawerOpen}
            hasActiveFilters={hasActiveFilters}
            resetAllFilters={resetAllFilters}
            dateRef={dateRef}
            methodRef={methodRef}
            styles={styles}
          />

          {/* Table Grid Subcomponent */}
          <TransactionTable 
            filteredTxns={filteredTxns}
            selected={selected}
            isLoading={isLoading}
            toggleAll={toggleAll}
            toggleRow={toggleRow}
            copyTxn={copyTxn}
            copiedId={copiedId}
            setSelectedTxn={setSelectedTxn}
            rowMenuOpenId={rowMenuOpenId}
            setRowMenuOpenId={setRowMenuOpenId}
            handleRefundTransaction={handleRefundTransaction}
            triggerToast={triggerToast}
            formatCurrency={formatCurrency}
            rowRefs={rowRefs}
            styles={styles}
          />

        </div>

      </div>

      {/* Sticky Bulk Action Bar */}
      {selected.size > 0 && (
        <div className={styles.bulkActionBar}>
          <div className={styles.bulkInfo}>
            <i className="ph ph-check-square"></i>
            <span><strong>{selected.size}</strong> items selected</span>
          </div>
          <div className={styles.bulkButtons}>
            <button className={styles.bulkSecBtn} onClick={handleBulkExport}>
              <i className="ph ph-download-simple"></i> Export Selected
            </button>
            <button className={styles.bulkPriBtn} onClick={handleBulkRefundTrigger}>
              <i className="ph ph-arrow-u-up-left"></i> Refund Selected
            </button>
            <div className={styles.bulkDivider}></div>
            <button className={styles.bulkCloseBtn} onClick={() => setSelected(new Set())}>
              <i className="ph ph-x"></i>
            </button>
          </div>
        </div>
      )}

      {/* Slide-out Advanced Filter Drawer */}
      {isFilterDrawerOpen && (
        <div className={styles.drawerOverlay} onClick={() => setIsFilterDrawerOpen(false)}>
          <div className={styles.drawerContent} onClick={e => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h3>Advanced Filters</h3>
              <button className={styles.drawerCloseBtn} onClick={() => setIsFilterDrawerOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.filterSection}>
                <label className={styles.sectionLabel}>Transaction Status</label>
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
                <label className={styles.sectionLabel}>Amount range (Kes)</label>
                <div className={styles.inputRange}>
                  <input 
                    type="number" 
                    placeholder="Min" 
                    value={minAmount}
                    onChange={e => setMinAmount(e.target.value)}
                  />
                  <span>to</span>
                  <input 
                    type="number" 
                    placeholder="Max" 
                    value={maxAmount}
                    onChange={e => setMaxAmount(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <button className={styles.drawerResetBtn} onClick={resetAllFilters}>Reset Filters</button>
              <button className={styles.drawerApplyBtn} onClick={() => setIsFilterDrawerOpen(false)}>Apply Filters</button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Slide-out Drawer */}
      <TransactionDrawer 
        selectedTxn={selectedTxn}
        onClose={() => setSelectedTxn(null)}
        formatCurrency={formatCurrency}
        styles={styles}
      />

      {/* Multi-Step Educational Refund Modal */}
      <RefundModal 
        isOpen={refundModalState?.isOpen || false}
        isBulk={refundModalState?.isBulk || false}
        orderIds={refundModalState?.orderIds || []}
        totalAmount={refundModalState?.totalAmount || 0}
        onClose={() => setRefundModalState(null)}
        onSuccess={() => { fetchTransactions(); setRefundModalState(null); }}
        formatCurrency={formatCurrency}
        styles={styles}
      />

    </div>
  );
}
