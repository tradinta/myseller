'use client';

import React, { useEffect, useState, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './Topbar.module.css';
import NotificationCenter from '../NotificationCenter/NotificationCenter';
import { authClient } from '@/lib/auth-client';

function MagneticButton({ children, className, onClick }: any) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  return (
    <button
      className={className}
      onClick={onClick}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ 
          x: (e.clientX - rect.left - rect.width / 2) * 0.2, 
          y: (e.clientY - rect.top - rect.height / 2) * 0.2 
        });
      }}
      onMouseLeave={() => { setPos({ x: 0, y: 0 }); setIsActive(false); }}
      onMouseDown={() => setIsActive(true)}
      onMouseUp={() => setIsActive(false)}
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px) scale(${isActive ? 0.95 : 1})`,
        transition: pos.x === 0 && pos.y === 0 ? 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'transform 0.05s linear',
      }}
    >
      {children}
    </button>
  );
}

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: activeMember } = authClient.useActiveMember();
  const [isDark, setIsDark] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [activeOrderStatus, setActiveOrderStatus] = useState<string | null>(null);

  useEffect(() => {
    const handleOrderLoaded = (e: CustomEvent) => {
      setActiveOrderStatus(e.detail?.orderStatus || null);
    };
    window.addEventListener('order-loaded', handleOrderLoaded as EventListener);
    return () => {
      window.removeEventListener('order-loaded', handleOrderLoaded as EventListener);
    };
  }, []);

  useEffect(() => {
    setActiveOrderStatus(null);
  }, [pathname]);

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    if (isCurrentlyDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('color-theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('color-theme', 'dark');
      setIsDark(true);
    }
  };

  // Breadcrumbs detection
  const getBreadcrumbs = () => {
    if (pathname.startsWith('/orders/')) {
      const id = pathname.split('/').pop();
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Sales</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <Link href="/orders">Orders</Link>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>#{id}</span>
        </>
      );
    }
    if (pathname.startsWith('/orders')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Sales</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Orders</span>
        </>
      );
    }
    if (pathname.startsWith('/shipments/')) {
      const id = pathname.split('/').pop();
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <Link href="/shipments">Shipments</Link>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>#{id}</span>
        </>
      );
    }
    if (pathname.startsWith('/shipments')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Shipments</span>
        </>
      );
    }
    if (pathname.startsWith('/wallet')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Finance</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Wallet & Payouts</span>
        </>
      );
    }
    if (pathname.startsWith('/transactions')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Finance</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Transactions</span>
        </>
      );
    }
    if (pathname.startsWith('/refunds')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Finance</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Refunds</span>
        </>
      );
    }
    if (pathname.startsWith('/statements')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Finance</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Statements & Tax</span>
        </>
      );
    }
    if (pathname.startsWith('/store/reviews')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Storefront</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Reviews</span>
        </>
      );
    }
    if (pathname.startsWith('/store/messages')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Storefront</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Messages</span>
        </>
      );
    }
    if (pathname.startsWith('/store/members')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Storefront</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Members</span>
        </>
      );
    }
    if (pathname.startsWith('/store')) {
      const sub = pathname.split('/').pop() || 'home';
      const subLabel = sub === 'profile' ? 'Profile' : sub === 'billing' ? 'Plans' : sub === 'settings' ? 'Settings' : 'Home';
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Storefront</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>{subLabel}</span>
        </>
      );
    }
    if (pathname.startsWith('/marketing')) {
      const tab = pathname.split('/').pop() || 'promotions';
      const tabLabel = tab === 'promotions' ? 'Promo Codes' : tab === 'collabs' ? 'Platform Collabs' : 'Affiliates';
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Marketing</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>{tabLabel}</span>
        </>
      );
    }
    if (pathname === '/inventory/new') {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Catalog</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <Link href="/inventory">Inventory</Link>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Add Product</span>
        </>
      );
    }
    if (pathname.startsWith('/inventory/')) {
      const id = pathname.split('/').pop();
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Catalog</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <Link href="/inventory">Inventory</Link>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>#{id}</span>
        </>
      );
    }
    if (pathname.startsWith('/inventory')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Catalog</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Inventory</span>
        </>
      );
    }
    if (pathname.startsWith('/analytics')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Analytics</span>
        </>
      );
    }
    if (pathname.startsWith('/support')) {
      return (
        <>
          <span>Workspace</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Support</span>
        </>
      );
    }
    return (
      <>
        <span>Workspace</span>
        <span className={styles.breadcrumbSeparator}>//</span>
        <span className={styles.breadcrumbActive}>Dashboard</span>
      </>
    );
  };

  // Search input placeholder detection
  const getSearchPlaceholder = () => {
    if (pathname.startsWith('/orders')) return "Search orders, customers (Press '/')";
    if (pathname.startsWith('/shipments')) return "Search tracking, orders (Press '/')";
    if (pathname.startsWith('/inventory')) return "Search products, SKUs, inventory (Press '/')";
    if (pathname.startsWith('/wallet')) return "Search payouts (Press '/')";
    if (pathname.startsWith('/transactions')) return "Search transactions (Press '/')";
    if (pathname.startsWith('/refunds')) return "Search refunds (Press '/')";
    if (pathname.startsWith('/statements')) return "Search tax years, statements (Press '/')";
    if (pathname.startsWith('/store/members')) return "Search team members (Press '/')";
    if (pathname.startsWith('/store/reviews')) return "Search reviews (Press '/')";
    if (pathname.startsWith('/store/messages')) return "Search messages (Press '/')";
    if (pathname.startsWith('/marketing')) return "Search campaigns (Press '/')";
    if (pathname.startsWith('/analytics')) return "Search reports, key metrics (Press '/')";
    if (pathname.startsWith('/support')) return "Search tickets, messages (Press '/')";
    return "Search dashboard (Press '/')";
  };

  const toggleDropdown = (key: string) => {
    if (dropdownOpen === key) setDropdownOpen(null);
    else setDropdownOpen(key);
  };

  // Main Action button render
  const renderAction = () => {
    if (pathname.startsWith('/orders/')) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Link 
            href="/orders" 
            className={styles.btnSecondary} 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '4px', 
              textDecoration: 'none', 
              color: 'var(--text-secondary)', 
              border: '1px solid var(--border-color)', 
              padding: '0.5rem 0.75rem', 
              borderRadius: 'var(--radius-sm)', 
              fontSize: '13px', 
              background: 'var(--card-bg)', 
              height: '36px', 
              boxSizing: 'border-box' 
            }}
          >
            <i className="ph ph-arrow-left"></i> Back
          </Link>

          <button className={styles.btnSecondary} onClick={() => window.print()}>
            <i className="ph ph-printer"></i> Print
          </button>
          
          <div className="relative" ref={dropdownRef}>
            <button className={styles.btnSecondary} onClick={() => toggleDropdown('order-actions')}>
              More Actions <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 2 }}></i>
            </button>
            <div className={`${styles.dropdownMenu} ${dropdownOpen === 'order-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
              <button className={styles.dropdownItem}><i className="ph ph-envelope"></i> Contact Customer</button>
              <button className={styles.dropdownItem}><i className="ph ph-x-circle"></i> Cancel Order</button>
              <div className={styles.dropdownDivider}></div>
              <button className={styles.dropdownItem}><i className="ph ph-pencil"></i> Edit Details</button>
            </div>
          </div>

          {activeOrderStatus !== 'shipped' && activeOrderStatus !== 'cancelled' && (
            <>
              <div className={styles.divider}></div>
              <MagneticButton 
                className={styles.primaryAction}
                onClick={() => window.dispatchEvent(new CustomEvent('trigger-fulfill-order'))}
              >
                Fulfill Order
              </MagneticButton>
            </>
          )}
        </div>
      );
    }
    if (pathname === '/orders') {
      return (
        <MagneticButton 
          className={styles.primaryAction} 
          onClick={() => window.dispatchEvent(new CustomEvent('open-create-order-modal'))}
        >
          <i className="ph ph-plus"></i> Create Order
        </MagneticButton>
      );
    }
    if (pathname.startsWith('/shipments/')) {
      return (
        <button className={styles.btnSecondary} onClick={() => window.print()}>
          <i className="ph ph-printer"></i> Print
        </button>
      );
    }
    if (pathname === '/shipments') {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('shipment-actions')}>
            Shipment Actions <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'shipment-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem}><i className="ph ph-barcode"></i> Create Label</button>
            <button className={styles.dropdownItem}><i className="ph ph-printer"></i> Batch Print Labels</button>
          </div>
        </div>
      );
    }
    if (pathname === '/wallet') {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('wallet-actions')}>
            Payout Actions <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'wallet-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-payout-modal')); }}>
              <i className="ph ph-lightning" style={{ marginRight: 6 }}></i> Request Instant Payout
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-add-funds-modal')); }}>
              <i className="ph ph-plus-circle" style={{ marginRight: 6 }}></i> Add Funds to Treasury
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-link-bank-modal')); }}>
              <i className="ph ph-bank" style={{ marginRight: 6 }}></i> Link New Account
            </button>
            <div className={styles.dropdownDivider}></div>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('export-payouts-ledger')); }}>
              <i className="ph ph-download-simple" style={{ marginRight: 6 }}></i> Export Payouts Ledger
            </button>
          </div>
        </div>
      );
    }
    if (pathname === '/transactions') {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('transaction-actions')}>
            Transaction Actions <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'transaction-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-export-modal')); }}>
              <i className="ph ph-download-simple" style={{ marginRight: 6 }}></i> Export Transactions CSV
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('bulk-refund-selected')); }}>
              <i className="ph ph-arrow-u-up-left text-red-500" style={{ marginRight: 6 }}></i> Refund Selected Charges
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-filter-drawer')); }}>
              <i className="ph ph-faders" style={{ marginRight: 6 }}></i> Advanced Filters Drawer
            </button>
          </div>
        </div>
      );
    }
    if (pathname === '/refunds') {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('refund-actions')}>
            Refund Actions <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'refund-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('process-first-pending-refund')); }}>
              <i className="ph ph-check-square text-brand-500" style={{ marginRight: 6 }}></i> Process Pending Claims
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-refund-modal')); }}>
              <i className="ph ph-arrow-counter-clockwise" style={{ marginRight: 6 }}></i> Issue Manual Refund
            </button>
            <div className={styles.dropdownDivider}></div>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-export-modal')); }}>
              <i className="ph ph-download-simple" style={{ marginRight: 6 }}></i> Export Refunds PDF
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-filter-drawer')); }}>
              <i className="ph ph-faders" style={{ marginRight: 6 }}></i> Filter Claims Drawer
            </button>
          </div>
        </div>
      );
    }
    if (pathname === '/statements') {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('statements-actions')}>
            Export Statements <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'statements-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('download-statement-pdf')); }}>
              <i className="ph ph-file-pdf" style={{ marginRight: 6 }}></i> PDF Format
            </button>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('download-statement-csv')); }}>
              <i className="ph ph-file-xls" style={{ marginRight: 6 }}></i> CSV/Excel Format
            </button>
            <div className={styles.dropdownDivider}></div>
            <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-custom-report-modal')); }}>
              <i className="ph ph-chart-bar" style={{ marginRight: 6 }}></i> Custom Report
            </button>
          </div>
        </div>
      );
    }
    if (pathname === '/store/members') {
      const isUserAdminOrOwner = activeMember?.role === 'owner' || activeMember?.role === 'admin';
      if (!isUserAdminOrOwner) return null;
      return (
        <MagneticButton 
          className={styles.primaryAction}
          onClick={() => window.dispatchEvent(new CustomEvent('open-invite-modal'))}
        >
          <i className="ph ph-user-plus"></i> Invite Member
        </MagneticButton>
      );
    }
    if (pathname.endsWith('/promotions')) {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('promotions-actions')}>
            <i className="ph ph-plus"></i> Create Promotion <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'promotions-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <div style={{ padding: '0.25rem' }}>
              <div className={styles.dropdownHeader}>Standard</div>
              <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-create-promo-modal', { detail: 'Code' })); }}>
                <i className="ph-fill ph-tag text-purple-600" style={{ marginRight: 6 }}></i> Discount Code
              </button>
              <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-create-promo-modal', { detail: 'Auto' })); }}>
                <i className="ph-fill ph-lightning text-amber-500" style={{ marginRight: 6 }}></i> Automatic Discount
              </button>
              <div className={styles.dropdownDivider}></div>
              <div className={styles.dropdownHeader}>Advanced</div>
              <button className={styles.dropdownItem} onClick={() => { setDropdownOpen(null); window.dispatchEvent(new CustomEvent('open-create-promo-modal', { detail: 'BOGO' })); }}>
                <i className="ph-fill ph-shopping-bag text-blue-500" style={{ marginRight: 6 }}></i> Buy X Get Y (BOGO)
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (pathname.endsWith('/collabs')) {
      return (
        <MagneticButton className={styles.primaryAction}>
          <i className="ph ph-envelope-simple"></i> View Invitations
        </MagneticButton>
      );
    }
    if (pathname.endsWith('/affiliates')) {
      return (
        <MagneticButton className={styles.primaryAction}>
          <i className="ph ph-plus-circle"></i> Recruit Creator
        </MagneticButton>
      );
    }
    if (pathname.startsWith('/inventory/')) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Link href="/inventory" className={styles.btnSecondary} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '13px', background: 'var(--card-bg)', height: '36px', boxSizing: 'border-box' }}>
            <i className="ph ph-arrow-left"></i> Back
          </Link>
          <button 
            className={styles.primaryAction} 
            onClick={() => window.dispatchEvent(new CustomEvent('edit-product-action'))}
            style={{ height: '36px' }}
          >
            <i className="ph ph-pencil"></i> Adjust Stock
          </button>
        </div>
      );
    }
    if (pathname === '/inventory') {
      return (
        <Link href="/inventory/new" style={{ textDecoration: 'none' }}>
          <button 
            className={styles.primaryAction} 
            style={{ height: '36px' }}
          >
            <i className="ph ph-plus"></i> Add Product
          </button>
        </Link>
      );
    }
    if (pathname.startsWith('/analytics')) {
      return (
        <div className="relative" ref={dropdownRef}>
          <button className={styles.primaryAction} onClick={() => toggleDropdown('analytics-actions')} style={{ height: '36px' }}>
            Export Report <i className="ph ph-caret-down" style={{ fontSize: 10, marginLeft: 6 }}></i>
          </button>
          <div className={`${styles.dropdownMenu} ${dropdownOpen === 'analytics-actions' ? styles.dropdownActive : styles.dropdownHidden}`}>
            <button className={styles.dropdownItem}><i className="ph ph-file-pdf"></i> Download PDF</button>
            <button className={styles.dropdownItem}><i className="ph ph-file-xls"></i> Download CSV</button>
          </div>
        </div>
      );
    }
    if (pathname.startsWith('/support')) {
      return (
        <button 
          className={styles.primaryAction} 
          onClick={() => window.dispatchEvent(new CustomEvent('open-new-ticket-modal'))}
          style={{ height: '36px' }}
        >
          <i className="ph ph-plus"></i> Submit Ticket
        </button>
      );
    }
    return null;
  };

  return (
    <header className={styles.header}>
      <div className={styles.breadcrumb}>
        {getBreadcrumbs()}
      </div>

      <div className={styles.actions}>
        <div className={styles.searchContainer}>
          <i className={`ph ph-magnifying-glass ${styles.searchIcon}`}></i>
          <input 
            ref={searchInputRef}
            type="text" 
            placeholder={getSearchPlaceholder()} 
            className={styles.searchInput} 
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
          />
          <div className={styles.searchShortcut}>
            <span className={styles.shortcutKey}>
              {isSearchFocused ? 'Esc' : '/'}
            </span>
          </div>
        </div>

        <button 
          className={`btn-press ${styles.iconBtn}`} 
          onClick={toggleTheme}
          aria-label="Toggle Dark Mode"
        >
          <div className={styles.themeToggleContent}>
            <i className={`ph-fill ph-sun ${styles.sunIcon}`}></i>
            <i className={`ph-fill ph-moon ${styles.moonIcon}`}></i>
            
            <div className={styles.stars}>
              <svg className={`${styles.star1} animate-twinkle`} viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
              <svg className={`${styles.star2} animate-twinkle-slow`} viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
              <svg className={`${styles.star3} animate-twinkle-fast`} viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/></svg>
            </div>
          </div>
        </button>

        <NotificationCenter />

        {renderAction()}
      </div>
    </header>
  );
}
