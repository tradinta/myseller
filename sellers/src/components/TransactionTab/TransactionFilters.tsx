'use client';

import React from 'react';

interface TransactionFiltersProps {
  activeTab: 'all' | 'succeeded' | 'pending';
  setActiveTab: (val: 'all' | 'succeeded' | 'pending') => void;
  dateRange: 'all' | 'today' | 'yesterday' | '7days' | '30days';
  setDateRange: (val: 'all' | 'today' | 'yesterday' | '7days' | '30days') => void;
  selectedMethod: string;
  setSelectedMethod: (val: string) => void;
  isDatePopoverOpen: boolean;
  setIsDatePopoverOpen: (val: boolean) => void;
  isMethodPopoverOpen: boolean;
  setIsMethodPopoverOpen: (val: boolean) => void;
  setIsFilterDrawerOpen: (val: boolean) => void;
  hasActiveFilters: boolean;
  resetAllFilters: () => void;
  dateRef: React.RefObject<HTMLDivElement | null>;
  methodRef: React.RefObject<HTMLDivElement | null>;
  styles: any;
}

export default function TransactionFilters({
  activeTab,
  setActiveTab,
  dateRange,
  setDateRange,
  selectedMethod,
  setSelectedMethod,
  isDatePopoverOpen,
  setIsDatePopoverOpen,
  isMethodPopoverOpen,
  setIsMethodPopoverOpen,
  setIsFilterDrawerOpen,
  hasActiveFilters,
  resetAllFilters,
  dateRef,
  methodRef,
  styles,
}: TransactionFiltersProps) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.tabs}>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Transactions
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'succeeded' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('succeeded')}
        >
          Succeeded
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'pending' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending <span style={{ marginLeft: 6, width: 6, height: 6, borderRadius: '50%', backgroundColor: '#fbbf24', display: 'inline-block' }}></span>
        </button>
      </div>
      <div className={styles.toolbarFilters}>
        {/* Date Filter Dropdown */}
        <div className={styles.dropdownBtnWrapper} ref={dateRef}>
          <button className={styles.filterBtnSolid} onClick={() => setIsDatePopoverOpen(!isDatePopoverOpen)}>
            <i className="ph ph-calendar-blank"></i> 
            {dateRange === 'all' && 'All Time'}
            {dateRange === 'today' && 'Today (Oct 24)'}
            {dateRange === 'yesterday' && 'Yesterday (Oct 23)'}
            {dateRange === '7days' && 'Last 7 Days'}
            {dateRange === '30days' && 'Last 30 Days'}
            <i className="ph ph-caret-down" style={{ fontSize: 10 }}></i>
          </button>

          {isDatePopoverOpen && (
            <div className={styles.filterPopover}>
              <button className={styles.popoverItem} onClick={() => { setDateRange('all'); setIsDatePopoverOpen(false); }}>All Time</button>
              <button className={styles.popoverItem} onClick={() => { setDateRange('today'); setIsDatePopoverOpen(false); }}>Today</button>
              <button className={styles.popoverItem} onClick={() => { setDateRange('yesterday'); setIsDatePopoverOpen(false); }}>Yesterday</button>
              <button className={styles.popoverItem} onClick={() => { setDateRange('7days'); setIsDatePopoverOpen(false); }}>Last 7 Days</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('all'); setDateRange('30days'); setIsDatePopoverOpen(false); }}>Last 30 Days</button>
            </div>
          )}
        </div>

        <div className={styles.toolbarDivider}></div>

        {/* Method Filter Dropdown */}
        <div className={styles.dropdownBtnWrapper} ref={methodRef}>
          <button className={styles.filterBtnSolid} onClick={() => setIsMethodPopoverOpen(!isMethodPopoverOpen)}>
            <i className="ph ph-credit-card"></i> Method: {selectedMethod === 'all' ? 'All' : selectedMethod} 
            <i className="ph ph-caret-down" style={{ fontSize: 10 }}></i>
          </button>

          {isMethodPopoverOpen && (
            <div className={styles.filterPopover}>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('all'); setIsMethodPopoverOpen(false); }}>All Methods</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('Visa'); setIsMethodPopoverOpen(false); }}>Visa</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('Mastercard'); setIsMethodPopoverOpen(false); }}>Mastercard</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('ACH'); setIsMethodPopoverOpen(false); }}>ACH</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('PayPal'); setIsMethodPopoverOpen(false); }}>PayPal</button>
              <button className={styles.popoverItem} onClick={() => { setSelectedMethod('Apple Pay'); setIsMethodPopoverOpen(false); }}>Apple Pay</button>
            </div>
          )}
        </div>

        <button className={`${styles.filterBtnSolid} ${hasActiveFilters ? styles.filterActive : ''}`} onClick={() => setIsFilterDrawerOpen(true)}>
          <i className="ph ph-faders"></i> More Filters
          {hasActiveFilters && <span className={styles.activeIndicatorDot}></span>}
        </button>

        {hasActiveFilters && (
          <button className={styles.clearFiltersBtn} onClick={resetAllFilters}>
            Clear All
          </button>
        )}
      </div>
    </div>
  );
}
