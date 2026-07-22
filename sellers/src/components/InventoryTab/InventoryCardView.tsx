import React from 'react';
import styles from './InventoryTab.module.css';
import { Product } from './InventoryTab';

interface InventoryCardViewProps {
  products: Product[];
  onRowClick: (id: string) => void;
}

export default function InventoryCardView({ products, onRowClick }: InventoryCardViewProps) {
  return (
    <div className={styles.cardGrid}>
      {products.map(p => (
        <div key={p.id} className={styles.productCard} onClick={() => onRowClick(p.id)}>
          <div className={styles.cardHeader}>
            <div className={styles.cardImageContainer}>
              <img src={p.image} alt={p.name} />
            </div>
            <span className={`${styles.statusBadge} ${
              p.status === 'In Stock' ? styles.badgeInStock : 
              p.status === 'Low Stock' ? styles.badgeLowStock : 
              p.status === 'Draft' ? styles.badgeLowStock :
              p.status === 'Unpublished' ? styles.badgeOutStock : styles.badgeOutStock
            }`}>
              {p.status} ({p.stock})
            </span>
          </div>

          <div className={styles.cardBody}>
            <span className={styles.cardSku}>{p.sku} &bull; {p.category}</span>
            <h4 className={styles.cardTitle}>{p.name}</h4>
            <div className={styles.cardPrice}>Kes {p.price.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</div>
            
            {p.marketing.length > 0 ? (
              <div className={styles.marketingList}>
                {p.marketing.map((m, idx) => (
                  <span key={idx} className={`${styles.mBadge} ${
                    m.type === 'promo' ? styles.mPromo : 
                    m.type === 'coupon' ? styles.mCoupon : styles.mAffiliate
                  }`} title={m.details}>
                    <i className={`ph-fill ${
                      m.type === 'promo' ? 'ph-lightning' : 
                      m.type === 'coupon' ? 'ph-tag' : 'ph-users-three'
                    }`}></i>
                    {m.label}
                  </span>
                ))}
              </div>
            ) : (
              <span className={styles.noMarketingText}>No active marketing</span>
            )}

            <div className={styles.cardMetricsGrid}>
              <div className={styles.miniMetric}>
                <span>Views</span>
                <strong>{p.stats.views.toLocaleString()}</strong>
              </div>
              <div className={styles.miniMetric}>
                <span>Sales</span>
                <strong>{p.stats.sales.toLocaleString()}</strong>
              </div>
              <div className={styles.miniMetric}>
                <span>Revenue</span>
                <strong>Kes {p.stats.revenue.toLocaleString('en-KE')}</strong>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-gray-150 dark:border-dark-border flex items-center justify-between">
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); window.location.href = `/inventory/new?edit=${p.id}`; }}
                className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
              >
                <i className="ph ph-pencil-simple"></i> Edit Item
              </button>
              <button 
                type="button"
                onClick={() => onRowClick(p.id)}
                className="text-[11px] font-bold text-ink-muted hover:text-ink-dark dark:hover:text-gray-200"
              >
                View Details &rarr;
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
