import React from 'react';
import styles from './InventoryTab.module.css';
import { Product } from './InventoryTab';

interface InventoryKPIsProps {
  products: Product[];
}

export default function InventoryKPIs({ products }: InventoryKPIsProps) {
  const totalSkus = products.length;
  const rawInventoryValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  const inventoryValueStr = `Kes ${rawInventoryValue.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
  const lowStockAlertsCount = products.filter(p => p.stock > 0 && p.stock <= 10).length;
  const activeCampaignsCount = products.filter(p => p.marketing && p.marketing.length > 0).length;

  return (
    <div className={styles.kpiContainer}>
      <div className={styles.kpiCard}>
        <div className={styles.kpiLabel}>TOTAL SKUS</div>
        <div className={styles.kpiRow}>
          <span className={styles.kpiValue}>{totalSkus}</span>
          <span className={styles.kpiBadgeGreen}>
            <i className="ph ph-trend-up"></i> +12 Active
          </span>
        </div>
      </div>
      
      <div className={styles.kpiCard}>
        <div className={styles.kpiLabel}>INVENTORY VALUE</div>
        <div className={styles.kpiRow}>
          <span className={styles.kpiValue}>{inventoryValueStr}</span>
          <span className={styles.kpiSubtext}>Based on cost</span>
        </div>
      </div>

      <div className={styles.kpiCard}>
        <div className={styles.kpiLabel}>LOW STOCK ALERTS</div>
        <div className={styles.kpiRow}>
          <span className={styles.kpiValue}>{lowStockAlertsCount}</span>
          <span className={styles.kpiBadgeOrange}>
            <i className="ph ph-warning"></i> Needs Action
          </span>
        </div>
      </div>

      <div className={styles.kpiCard}>
        <div className={styles.kpiLabel}>ACTIVE CAMPAIGNS</div>
        <div className={styles.kpiRow}>
          <span className={styles.kpiValue}>{activeCampaignsCount}</span>
          <span className={styles.kpiBadgeBlue}>
            <i className="ph ph-megaphone-simple"></i> Running
          </span>
        </div>
      </div>
    </div>
  );
}
