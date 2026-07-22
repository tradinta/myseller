'use client';

import React, { useState } from 'react';
import styles from './CollabsTab.module.css';

const initialCampaigns = [
  {
    id: 'c1',
    title: 'Cyber Week 2026',
    subtitle: 'Platform-wide Mega Event',
    gradClass: styles.campaignGradCyber,
    phIcon: 'ph-fill ph-ticket',
    status: 'Active',
    description: 'The largest holiday shopping event. Opt-in with a minimum 15% discount storewide to get featured placements on the homepage, category collections, and cart recommendations.',
    optInDeadline: 'Oct 15, 2026',
    discountRequired: '15% Min',
    enrolledProducts: 14,
    revenue: '$14,250.00',
    lift: '+31.4%',
    views: '84.2K',
    productsList: [
      { name: 'Classic Leather Boots', sales: '$6,420.00', clicks: '2.4K' },
      { name: 'Waterproof Trail Pack', sales: '$4,110.00', clicks: '1.8K' },
      { name: 'Merino Wool Socks (3-Pack)', sales: '$3,720.00', clicks: '1.2K' }
    ]
  },
  {
    id: 'c2',
    title: 'Spring Solstice Sale',
    subtitle: 'Seasonal Catalog Focus',
    gradClass: styles.campaignGradSpring,
    phIcon: 'ph-fill ph-leaf',
    status: 'Upcoming',
    description: 'Spring curation collection. Active optimization for lightweight apparel, outdoor gear, and garden essentials. Featured in dedicated newsletters sent to 1.2M shoppers.',
    optInDeadline: 'Feb 10, 2027',
    discountRequired: '10% Min',
    enrolledProducts: 6,
    revenue: '-',
    lift: '-',
    views: '-',
    productsList: [
      { name: 'Canvas Hammock Set', sales: '-', clicks: '-' },
      { name: 'Ultra-light Sleeping Pad', sales: '-', clicks: '-' }
    ]
  }
];

const mockOpportunities = [
  {
    id: 'o1',
    title: 'Back to School Bash',
    subtitle: 'Targeted Student Campaign',
    description: 'Special promotion for backpacks, tech accessories, and desk organizers. Must provide a student discount code.',
    deadline: '5 days left',
    requirements: '12% Discount'
  },
  {
    id: 'o2',
    title: 'Green Friday 2026',
    subtitle: 'Eco-conscious Curation',
    description: 'Exclusively featuring verified sustainable items. Spotlight placement for certified carbon-neutral products.',
    deadline: '12 days left',
    requirements: 'Spotlight'
  }
];

export default function CollabsTab() {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [opportunities, setOpportunities] = useState(mockOpportunities);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'upcoming'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleTheme = () => {
    const root = document.documentElement;
    if (root.classList.contains('dark')) {
      root.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
    } else {
      root.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
    }
  };

  const handleOptIn = (oppId: string) => {
    const opp = opportunities.find(o => o.id === oppId);
    if (!opp) return;

    // Remove from opportunities
    setOpportunities(opportunities.filter(o => o.id !== oppId));

    // Add to campaigns
    const newCamp = {
      id: opp.id,
      title: opp.title,
      subtitle: opp.subtitle,
      gradClass: styles.campaignGradFlash,
      phIcon: 'ph-fill ph-lightning',
      status: 'Upcoming',
      description: opp.description,
      optInDeadline: 'Enrolled',
      discountRequired: opp.requirements,
      enrolledProducts: 1,
      revenue: '-',
      lift: '-',
      views: '-',
      productsList: [
        { name: 'Sample Store Item', sales: '-', clicks: '-' }
      ]
    };

    setCampaigns([newCamp, ...campaigns]);
  };

  const toggleExpand = (id: string) => {
    if (expandedId === id) setExpandedId(null);
    else setExpandedId(id);
  };

  const filteredCampaigns = campaigns.filter(c => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return c.status === 'Active';
    if (activeTab === 'upcoming') return c.status === 'Upcoming';
    return true;
  });

  return (
    <div className={styles.container}>


      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        {/* Metrics Grid */}
        <div className={styles.gridCards}>
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Collab Revenue</span>
              <i className="ph ph-currency-dollar" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>$14,250</span>
            </div>
            <div className={`${styles.metricSub} ${styles.metricSubPositive}`}>
              <i className="ph ph-trend-up" style={{ marginRight: 4 }}></i> 22.4% of total sales
            </div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Featured Impressions</span>
              <i className="ph ph-eye" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>84.2K</span>
            </div>
            <div className={styles.metricSub}>+12K organic visibility boost</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Conversion Lift</span>
              <i className="ph ph-arrows-up-right" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>+31.4%</span>
            </div>
            <div className={styles.metricSub}>Compared to baseline conversion</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Joined Campaigns</span>
              <i className="ph ph-folder-open" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>{campaigns.length}</span>
            </div>
            <div className={styles.metricSub}>{opportunities.length} open opportunities</div>
          </div>
        </div>

        {/* Section Layout */}
        <div className={styles.sectionLayout}>
          
          {/* Main Panel */}
          <div className={styles.mainPanel}>
            <div className={styles.tabHeaderRow}>
              <div className={styles.filterTabs}>
                <button className={`${styles.filterTabBtn} ${activeTab === 'all' ? styles.filterTabActive : ''}`} onClick={() => setActiveTab('all')}>Joined Events ({campaigns.length})</button>
                <button className={`${styles.filterTabBtn} ${activeTab === 'active' ? styles.filterTabActive : ''}`} onClick={() => setActiveTab('active')}>Active</button>
                <button className={`${styles.filterTabBtn} ${activeTab === 'upcoming' ? styles.filterTabActive : ''}`} onClick={() => setActiveTab('upcoming')}>Upcoming</button>
              </div>
            </div>

            {filteredCampaigns.map(c => {
              const isExpanded = expandedId === c.id;
              return (
                <div key={c.id} className={styles.campaignCard}>
                  <div className={`${styles.campaignHeaderGrad} ${c.gradClass}`}>
                    <div className={styles.headerOverlays}></div>
                    <div className={styles.campaignHeaderContent}>
                      <div className={styles.campaignIconBox}>
                        <i className={c.phIcon} style={{ fontSize: 20 }}></i>
                      </div>
                      <div>
                        <h3 className={styles.campaignTitle}>{c.title}</h3>
                        <div className={styles.campaignSubtitle}>{c.subtitle}</div>
                      </div>
                    </div>
                    <div>
                      <span className={`${styles.statusBadge} ${c.status === 'Active' ? styles.statusBadgeActive : ''}`}>
                        {c.status === 'Active' && <span className={styles.pulseDot} style={{ marginRight: 6 }}></span>}
                        {c.status}
                      </span>
                    </div>
                  </div>

                  <div className={styles.campaignBody}>
                    <p className={styles.campaignDescription}>{c.description}</p>
                    
                    <div className={styles.campaignDetailsGrid}>
                      <div>
                        <div className={styles.detailLabel}>Opt-in Deadline</div>
                        <div className={styles.detailValue}>{c.optInDeadline}</div>
                      </div>
                      <div>
                        <div className={styles.detailLabel}>Requirements</div>
                        <div className={styles.detailValue}>{c.discountRequired}</div>
                      </div>
                      <div>
                        <div className={styles.detailLabel}>Featured Listings</div>
                        <div className={`${styles.detailValue} ${styles.detailValueHighlight}`}>{c.enrolledProducts} items</div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className={styles.collabDetailSection}>
                        <div className={styles.collabDetailHeader}>Performance & Coverage</div>
                        <div className={styles.productList}>
                          {c.productsList.map((p, idx) => (
                            <div key={idx} className={styles.productItem}>
                              <span className={styles.productName}>{p.name}</span>
                              <div className={styles.productMetrics}>
                                <span>Sales: {p.sales}</span>
                                <span>Clicks: {p.clicks}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={styles.campaignFooter}>
                    <div className={styles.footerLeft}>
                      {c.status === 'Active' ? (
                        <span className={styles.coverageIndicator} style={{ color: 'var(--brand-600)', fontWeight: 500 }}>
                          <i className="ph ph-trend-up"></i> Dynamic pricing is live
                        </span>
                      ) : (
                        <span className={styles.coverageIndicator}>
                          <i className="ph ph-info"></i> Auto-starts at event time
                        </span>
                      )}
                    </div>
                    <div className={styles.footerRight}>
                      <button className={styles.btnSecondary} onClick={() => toggleExpand(c.id)}>
                        {isExpanded ? 'Hide Details' : 'View Performance'}
                      </button>
                      <button className={styles.btnPrimary} style={{ backgroundColor: 'var(--brand-500)' }}>
                        Manage Products
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Side Panel: Opportunities */}
          <div className={styles.sidePanel}>
            <div className={styles.panelTitle}>Eligible Campaigns</div>
            {opportunities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}>
                <i className="ph ph-check-circle" style={{ fontSize: 24, marginBottom: 8, color: 'var(--brand-500)' }}></i>
                <div style={{ fontSize: 12, fontWeight: 500 }}>You've reviewed all available opportunities.</div>
              </div>
            ) : (
              opportunities.map(o => (
                <div key={o.id} className={styles.sideCard}>
                  <div className={styles.sideCardHeader}>
                    <h4 className={styles.sideCardTitle}>{o.title}</h4>
                    <span className={styles.badgeGreen}>{o.requirements}</span>
                  </div>
                  <div className={styles.sideCardBody}>{o.description}</div>
                  <div className={styles.sideCardFooter}>
                    <span className={styles.deadlineText}>
                      <i className="ph ph-clock"></i> {o.deadline}
                    </span>
                    <button className={styles.btnSecondary} style={{ fontSize: 11, padding: '0.25rem 0.5rem' }} onClick={() => handleOptIn(o.id)}>
                      Quick Join
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
