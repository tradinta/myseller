'use client';

import React, { useState } from 'react';
import styles from './RolesTab.module.css';

const systemRoles = [
  {
    id: 'r1',
    title: 'Owner',
    isSystem: true,
    description: 'Full account controls, billing, store deletion, and payout credentials access. Cannot be suspended.',
    membersCount: 1,
    scopes: {
      orders: 'write',
      inventory: 'write',
      finance: 'write',
      team: 'write',
      marketing: 'write',
      settings: 'write'
    }
  },
  {
    id: 'r2',
    title: 'Admin',
    isSystem: true,
    description: 'Manage store configuration, invite members, view analytics, and edit all store catalogs.',
    membersCount: 2,
    scopes: {
      orders: 'write',
      inventory: 'write',
      finance: 'write',
      team: 'write',
      marketing: 'write',
      settings: 'read'
    }
  },
  {
    id: 'r3',
    title: 'Developer',
    isSystem: false,
    description: 'Access webhooks, API tokens, developer settings, logs, and sandbox environments.',
    membersCount: 1,
    scopes: {
      orders: 'read',
      inventory: 'write',
      finance: 'none',
      team: 'none',
      marketing: 'none',
      settings: 'write'
    }
  },
  {
    id: 'r4',
    title: 'Support Specialist',
    isSystem: false,
    description: 'Process refunds, search order history, manage user issues, and view listing configurations.',
    membersCount: 2,
    scopes: {
      orders: 'write',
      inventory: 'read',
      finance: 'read',
      team: 'none',
      marketing: 'none',
      settings: 'none'
    }
  },
  {
    id: 'r5',
    title: 'Analyst (Read-Only)',
    isSystem: true,
    description: 'Read-only access across metrics, catalogs, statements, and campaign insights.',
    membersCount: 1,
    scopes: {
      orders: 'read',
      inventory: 'read',
      finance: 'read',
      team: 'read',
      marketing: 'read',
      settings: 'read'
    }
  }
];

const functionalAreas = [
  { key: 'orders', name: 'Orders & Shipments', description: 'View, fulfill, cancel, and update customer order states.' },
  { key: 'inventory', name: 'Inventory & Products', description: 'Edit listing details, modify stock levels, and set product options.' },
  { key: 'finance', name: 'Financials & Payouts', description: 'View bank info, initiate payouts, view transaction tables, and access taxes.' },
  { key: 'team', name: 'Team Settings', description: 'Invite new team members, edit roles, and view login histories.' },
  { key: 'marketing', name: 'Marketing & Promos', description: 'Configure discount codes, join campaigns, and manage affiliates.' },
  { key: 'settings', name: 'Global Store Settings', description: 'Edit developer configurations, API keys, webhook integrations, and meta scopes.' }
];

interface RolesTabProps {
  roleCounts?: {
    owner: number;
    admin: number;
    developer: number;
    support: number;
    analyst: number;
  };
}

export default function RolesTab({ roleCounts }: RolesTabProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<string>('r1');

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

  const dynamicRoles = systemRoles.map(r => {
    if (!roleCounts) return r;
    let count = 0;
    if (r.title === 'Owner') count = roleCounts.owner;
    else if (r.title === 'Admin') count = roleCounts.admin;
    else if (r.title === 'Developer') count = roleCounts.developer;
    else if (r.title === 'Support Specialist') count = roleCounts.support;
    else if (r.title === 'Analyst (Read-Only)') count = roleCounts.analyst;
    return { ...r, membersCount: count };
  });

  const selectedRole = dynamicRoles.find(r => r.id === selectedRoleId) || dynamicRoles[0];

  const renderIndicator = (level: string) => {
    if (level === 'write') {
      return (
        <span className={styles.matrixIndicator} title="Write Access">
          <i className={`ph-fill ph-check-circle ${styles.iconCheck}`}></i>
        </span>
      );
    } else if (level === 'read') {
      return (
        <span className={styles.matrixIndicator} title="Read-Only">
          <i className={`ph-fill ph-minus-circle ${styles.iconPartial}`}></i>
        </span>
      );
    } else {
      return (
        <span className={styles.matrixIndicator} title="No Access">
          <i className={`ph-fill ph-x-circle ${styles.iconClose}`}></i>
        </span>
      );
    }
  };

  return (
    <div className={styles.container}>


      <div className={`${styles.body} ${styles.staggerAnim}`}>
        
        {/* Metrics Grid */}
        <div className={styles.gridCards}>
          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Active Custom Roles</span>
              <i className="ph ph-shield-check" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>2</span>
              <span className={styles.metricSub} style={{ marginTop: 0 }}>/ 12 max</span>
            </div>
            <div className={styles.metricSub}>3 default system roles configured</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Authorization Matrix</span>
              <i className="ph ph-table" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>36</span>
            </div>
            <div className={styles.metricSub}>Individual scope cells computed</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Audited Actions (30d)</span>
              <i className="ph ph-shield-warning" style={{ color: 'var(--text-muted)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>412</span>
            </div>
            <div className={styles.metricSub}>All permission changes logged</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricHeader}>
              <span className={styles.metricTitle}>Assigned Members</span>
              <i className="ph ph-users" style={{ color: 'var(--brand-500)', fontSize: '1.125rem', opacity: 0.8 }}></i>
            </div>
            <div className={styles.metricValueRow}>
              <span className={styles.metricValue}>{dynamicRoles.reduce((sum, r) => sum + r.membersCount, 0)}</span>
            </div>
            <div className={styles.metricSub}>Of active storefront members</div>
          </div>
        </div>

        {/* Section Layout */}
        <div className={styles.sectionLayout}>
          
          {/* Main Panel: Matrix */}
          <div className={styles.mainPanel}>
            <div className={styles.panelTitle}>Permission Scopes Matrix</div>
            <div className={styles.matrixCard}>
              <div className={styles.matrixHeader}>
                <h3 className={styles.matrixTitle}>Functional Scopes per Role</h3>
                <div style={{ display: 'flex', gap: '0.75rem', fontSize: 11, color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><i className={`ph-fill ph-check-circle ${styles.iconCheck}`}></i> Write</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><i className={`ph-fill ph-minus-circle ${styles.iconPartial}`}></i> Read</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><i className={`ph-fill ph-x-circle ${styles.iconClose}`}></i> None</span>
                </div>
              </div>

              <div className={styles.matrixScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ width: '40%' }}>Permission Scope</th>
                      {dynamicRoles.map(r => (
                        <th key={r.id} style={{ textAlign: 'center', width: '12%', color: r.id === selectedRoleId ? 'var(--brand-600)' : 'var(--text-muted)' }}>
                          {r.title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {functionalAreas.map(area => (
                      <tr key={area.key} className={styles.tableRow}>
                        <td>
                          <div className={styles.cellScope}>
                            <span className={styles.scopeTitle}>{area.name}</span>
                            <span className={styles.scopeDesc}>{area.description}</span>
                          </div>
                        </td>
                        {dynamicRoles.map(r => {
                          const level = r.scopes[area.key as keyof typeof r.scopes] || 'none';
                          const isSelected = r.id === selectedRoleId;
                          return (
                            <td key={r.id} style={{ backgroundColor: isSelected ? 'var(--brand-50)' : 'transparent', transition: 'background-color 0.2s' }}>
                              {renderIndicator(level)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Side Panel: Custom and System Roles list */}
          <div className={styles.sidePanel}>
            <div className={styles.panelTitle}>Configured Roles</div>
            {dynamicRoles.map(r => {
              const isActive = r.id === selectedRoleId;
              return (
                <div key={r.id} className={`${styles.sideCard} ${isActive ? styles.activeRoleCard : ''}`} onClick={() => setSelectedRoleId(r.id)} style={{ cursor: 'pointer' }}>
                  <div className={styles.sideCardHeader}>
                    <h4 className={styles.sideCardTitle}>
                      {r.title}
                    </h4>
                    <span className={r.isSystem ? styles.badgeSystem : styles.badgeCustom}>
                      {r.isSystem ? 'System' : 'Custom'}
                    </span>
                  </div>
                  <div className={styles.sideCardBody}>{r.description}</div>
                  <div className={styles.sideCardFooter}>
                    <span>{r.membersCount} member{r.membersCount === 1 ? '' : 's'} assigned</span>
                    {isActive && <span style={{ color: 'var(--brand-600)', fontWeight: 600 }}>Viewing matrix</span>}
                  </div>
                </div>
              );
            })}
          </div>

        </div>

      </div>
    </div>
  );
}
