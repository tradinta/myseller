'use client';

import React, { useState, useEffect } from 'react';
import styles from './AnalyticsTab.module.css';

interface KPI {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  trendText: string;
}

export default function AnalyticsTab() {
  const [duration, setDuration] = useState<'7days' | '30days' | 'ytd'>('30days');

  // Simulated metrics based on selected duration
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);

  useEffect(() => {
    // Generate simulated data based on duration
    let multiplier = 1;
    if (duration === '7days') multiplier = 0.25;
    if (duration === 'ytd') multiplier = 6.2;

    setKpis([
      {
        title: 'Total Revenue',
        value: `$${(245840 * multiplier).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        change: duration === '7days' ? '+4.2%' : duration === 'ytd' ? '+24.8%' : '+12.4%',
        isPositive: true,
        trendText: 'vs prior period'
      },
      {
        title: 'Visitor Sessions',
        value: (84200 * multiplier).toLocaleString(undefined, { maximumFractionDigits: 0 }),
        change: duration === '7days' ? '-1.8%' : duration === 'ytd' ? '+18.5%' : '+8.2%',
        isPositive: duration !== '7days',
        trendText: 'vs prior period'
      },
      {
        title: 'Conversion Rate',
        value: duration === '7days' ? '3.42%' : duration === 'ytd' ? '3.18%' : '3.25%',
        change: duration === '7days' ? '+0.15%' : duration === 'ytd' ? '+0.45%' : '+0.24%',
        isPositive: true,
        trendText: 'vs prior period'
      },
      {
        title: 'Refund Rate',
        value: '0.78%',
        change: '-0.12%',
        isPositive: true, // Lower refund rate is positive
        trendText: 'vs prior period'
      }
    ]);

    setTopProducts([
      { name: 'Apex Noise-Cancelling Headphones', sales: Math.round(1220 * multiplier), revenue: 299 * Math.round(1220 * multiplier), conv: '5.1%' },
      { name: 'Chronos Titanium Smartwatch', sales: Math.round(780 * multiplier), revenue: 399 * Math.round(780 * multiplier), conv: '2.4%' },
      { name: 'Terra Cotton Canvas Tote', sales: Math.round(3100 * multiplier), revenue: 35 * Math.round(3100 * multiplier), conv: '34.8%' },
      { name: 'Aura Minimalist Desk Lamp', sales: Math.round(840 * multiplier), revenue: 89 * Math.round(840 * multiplier), conv: '6.7%' }
    ]);
  }, [duration]);

  return (
    <div className={styles.container}>
      {/* Time duration filters */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarTitle}>
          <h3>Analytics Performance Insights</h3>
          <p>Real-time visual reporting of your store operations</p>
        </div>
        <div className={styles.durationSelector}>
          <button 
            onClick={() => setDuration('7days')}
            className={`${styles.durBtn} ${duration === '7days' ? styles.durBtnActive : ''}`}
          >
            Last 7 Days
          </button>
          <button 
            onClick={() => setDuration('30days')}
            className={`${styles.durBtn} ${duration === '30days' ? styles.durBtnActive : ''}`}
          >
            Last 30 Days
          </button>
          <button 
            onClick={() => setDuration('ytd')}
            className={`${styles.durBtn} ${duration === 'ytd' ? styles.durBtnActive : ''}`}
          >
            Year to Date
          </button>
        </div>
      </div>

      <div className={styles.scrollArea}>
        {/* KPIs grid */}
        <div className={styles.kpiGrid}>
          {kpis.map((k, i) => (
            <div key={i} className={styles.kpiCard}>
              <span className={styles.kpiTitle}>{k.title}</span>
              <div className={styles.kpiMain}>
                <span className={styles.kpiVal}>{k.value}</span>
                <span className={`${styles.kpiChange} ${k.isPositive ? styles.changePos : styles.changeNeg}`}>
                  {k.change}
                </span>
              </div>
              <span className={styles.kpiSub}>{k.trendText}</span>
            </div>
          ))}
        </div>

        {/* Charts and details */}
        <div className={styles.chartsGrid}>
          {/* Main Sales Trend Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderFlex}>
              <h4 className={styles.cardTitle}>Sales Progression</h4>
              <span className={styles.chartLegend}><span className={styles.dot}></span> Gross Revenue ($)</span>
            </div>
            <div className={styles.chartBox}>
              <svg viewBox="0 0 600 220" className={styles.svgChart}>
                <line x1="0" y1="20" x2="600" y2="20" stroke="var(--border-color)" strokeDasharray="3" />
                <line x1="0" y1="70" x2="600" y2="70" stroke="var(--border-color)" strokeDasharray="3" />
                <line x1="0" y1="120" x2="600" y2="120" stroke="var(--border-color)" strokeDasharray="3" />
                <line x1="0" y1="170" x2="600" y2="170" stroke="var(--border-color)" strokeDasharray="3" />
                <line x1="0" y1="210" x2="600" y2="210" stroke="var(--border-color)" />

                {/* Shaded Area */}
                <path 
                  d="M0 210 Q 75 160, 150 140 T 300 90 T 450 110 T 600 60 L 600 210 Z" 
                  fill="rgba(122, 140, 116, 0.08)" 
                />

                {/* Curve */}
                <path 
                  d="M0 210 Q 75 160, 150 140 T 300 90 T 450 110 T 600 60" 
                  fill="none" 
                  stroke="var(--brand-500)" 
                  strokeWidth="3.5" 
                />
                
                <circle cx="150" cy="140" r="4" fill="var(--brand-600)" />
                <circle cx="300" cy="90" r="5" fill="var(--brand-600)" stroke="var(--card-bg)" strokeWidth="2" />
                <circle cx="450" cy="110" r="4" fill="var(--brand-600)" />
                <circle cx="600" cy="60" r="4" fill="var(--brand-600)" />
              </svg>
              <div className={styles.chartXLabels}>
                <span>Wk 1</span>
                <span>Wk 2</span>
                <span>Wk 3</span>
                <span>Wk 4</span>
                <span>Wk 5</span>
              </div>
            </div>
          </div>

          {/* Traffic Channel Sources */}
          <div className={styles.card}>
            <h4 className={styles.cardTitle}>Acquisition Channels</h4>
            <div className={styles.trafficList}>
              <div className={styles.trafficItem}>
                <div className={styles.trafficMeta}>
                  <span>Direct Search</span>
                  <strong>42%</strong>
                </div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: '42%', backgroundColor: 'var(--brand-500)' }}></div>
                </div>
              </div>

              <div className={styles.trafficItem}>
                <div className={styles.trafficMeta}>
                  <span>Creator Referrals</span>
                  <strong>31%</strong>
                </div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: '31%', backgroundColor: '#9F7AEA' }}></div>
                </div>
              </div>

              <div className={styles.trafficItem}>
                <div className={styles.trafficMeta}>
                  <span>Email Marketing</span>
                  <strong>15%</strong>
                </div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: '15%', backgroundColor: '#ED8936' }}></div>
                </div>
              </div>

              <div className={styles.trafficItem}>
                <div className={styles.trafficMeta}>
                  <span>Paid Advertising</span>
                  <strong>12%</strong>
                </div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: '12%', backgroundColor: '#48BB78' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top selling catalog items */}
        <div className={styles.card} style={{ marginTop: '1.5rem' }}>
          <h4 className={styles.cardTitle}>Top Selling Listing Items</h4>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product Label</th>
                <th>Volume Sold</th>
                <th>Estimated Gross Revenue</th>
                <th>Conversion Rate</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((p, idx) => (
                <tr key={idx} className={styles.tableRow}>
                  <td className={styles.prodName}>{p.name}</td>
                  <td><strong>{p.sales.toLocaleString()}</strong> units</td>
                  <td className={styles.revenueText}>${p.revenue.toLocaleString()}</td>
                  <td><span className={styles.convBadge}>{p.conv}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
