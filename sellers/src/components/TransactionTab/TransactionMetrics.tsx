'use client';

import React from 'react';

interface TransactionMetricsProps {
  walletBalance: number;
  netVolume: number;
  pendingVolume: number;
  refundsVolume: number;
  isLoading: boolean;
  formatCurrency: (val: number, isFee?: boolean) => string;
  styles: any;
}

export default function TransactionMetrics({
  walletBalance,
  netVolume,
  pendingVolume,
  refundsVolume,
  isLoading,
  formatCurrency,
  styles,
}: TransactionMetricsProps) {
  return (
    <div className={styles.metricsGrid}>
      {/* Net Volume */}
      <div className={styles.metricCard}>
        <div className={styles.cardDecoration}></div>
        <div className={styles.metricHeader}>
          <span className={styles.metricTitle}>
            Net Volume{' '}
            <i 
              className="ph-fill ph-info" 
              style={{ marginLeft: 4, opacity: 0.5 }} 
              title="Total net payout volume from succeeded payments"
            ></i>
          </span>
          <i className={`ph ph-chart-line-up ${styles.metricIconPrimary}`}></i>
        </div>
        <div className={styles.metricValue}>
          {isLoading ? (
            <div className={styles.skeletonText} style={{ width: '100px', height: '24px', margin: '4px 0' }}></div>
          ) : (
            formatCurrency(netVolume)
          )}
        </div>
        <div className={styles.metricSub}>
          <i className="ph ph-trend-up" style={{ marginRight: 4 }}></i> +8.4% <span className={styles.metricSubText}>vs last month</span>
        </div>
      </div>

      {/* Available Balance */}
      <div className={`${styles.metricCard} ${styles.metricCardBorderPrimary}`}>
        <div className={styles.cardGlow}></div>
        <div className={styles.metricHeader}>
          <span className={styles.metricTitle} style={{ color: 'var(--text-primary)' }}>Available Balance</span>
          <div className={styles.pulseDot}>
            <div className={styles.pulseDotPing}></div>
            <div className={styles.pulseDotSolid}></div>
          </div>
        </div>
        <div className={styles.metricValue}>
          {isLoading ? (
            <div className={styles.skeletonText} style={{ width: '110px', height: '24px', margin: '4px 0' }}></div>
          ) : (
            formatCurrency(walletBalance)
          )}
        </div>
        <div className={`${styles.metricSub} ${styles.metricSubNeutral}`}>
          <i className="ph ph-calendar-blank" style={{ marginRight: 4 }}></i> Next payout: Tomorrow
        </div>
      </div>

      {/* Pending */}
      <div className={styles.metricCard}>
        <div className={styles.metricHeader}>
          <span className={styles.metricTitle}>Pending</span>
          <i className="ph ph-clock" style={{ color: '#f59e0b' }}></i>
        </div>
        <div className={styles.metricValue}>
          {isLoading ? (
            <div className={styles.skeletonText} style={{ width: '90px', height: '24px', margin: '4px 0' }}></div>
          ) : (
            formatCurrency(pendingVolume)
          )}
        </div>
        <div className={`${styles.metricSub} ${styles.metricSubNeutral}`}>
          Clearing in 1-3 business days
        </div>
      </div>

      {/* Refunds & Fees */}
      <div className={styles.metricCard}>
        <div className={styles.metricHeader}>
          <span className={styles.metricTitle}>Refunds & Fees</span>
          <i className="ph ph-arrow-u-up-left" style={{ color: '#ef4444' }}></i>
        </div>
        <div className={styles.metricValue}>
          {isLoading ? (
            <div className={styles.skeletonText} style={{ width: '80px', height: '24px', margin: '4px 0' }}></div>
          ) : (
            formatCurrency(refundsVolume)
          )}
        </div>
        <div className={`${styles.metricSub} ${styles.metricSubDanger}`}>
          <i className="ph ph-trend-down" style={{ marginRight: 4 }}></i> -1.2% <span className={styles.metricSubText}>of net volume</span>
        </div>
      </div>
    </div>
  );
}
