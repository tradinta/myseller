import React from 'react';
import styles from './InventoryTab.module.css';
import { Product } from './InventoryTab';

interface InventoryLedgerViewProps {
  products: Product[];
  onRowClick: (id: string) => void;
}

export default function InventoryLedgerView({ products, onRowClick }: InventoryLedgerViewProps) {
  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Product Details</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock & Status</th>
            <th>Marketing Action</th>
            <th>Sales Stats</th>
            <th>Revenue</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.id} className={styles.tableRow} onClick={() => onRowClick(p.id)}>
              <td className={styles.prodCell}>
                <div className={styles.prodThumb}>
                  <img src={p.image} alt={p.name} />
                </div>
                <div className={styles.prodInfo}>
                  <span className={styles.prodName}>{p.name}</span>
                  <span className={styles.prodId}>{p.id}</span>
                </div>
              </td>
              <td><code className={styles.skuCode}>{p.sku}</code></td>
              <td>{p.category}</td>
              <td className={styles.priceCell}>Kes {p.price.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
              <td>
                <div className={styles.stockStatus}>
                  <span className={`${styles.statusDot} ${
                    p.status === 'In Stock' ? styles.dotInStock : 
                    p.status === 'Low Stock' ? styles.dotLowStock : styles.dotOutStock
                  }`}></span>
                  <span>{p.stock} units ({p.status})</span>
                </div>
              </td>
              <td>
                {p.marketing.length > 0 ? (
                  <div className={styles.marketingListTable}>
                    {p.marketing.map((m, idx) => (
                      <span key={idx} className={`${styles.mBadge} ${
                        m.type === 'promo' ? styles.mPromo : 
                        m.type === 'coupon' ? styles.mCoupon : styles.mAffiliate
                      }`} title={m.details}>
                        {m.label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className={styles.noMarketingText}>None</span>
                )}
              </td>
              <td>
                <div className={styles.salesStatWrap}>
                  <span><strong>{p.stats.sales}</strong> sales</span>
                  <span>Views: {p.stats.views.toLocaleString()}</span>
                </div>
              </td>
              <td className={styles.revenueCell}>Kes {p.stats.revenue.toLocaleString('en-KE')}</td>
              <td onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => window.location.href = `/inventory/new?edit=${p.id}`}
                  className="px-2.5 py-1 bg-brand-50 text-brand-600 dark:bg-brand-500/20 dark:text-brand-300 hover:bg-brand-100 rounded text-[11px] font-bold transition-all"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
