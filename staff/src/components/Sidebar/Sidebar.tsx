'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';
import { authClient } from '@/lib/auth-client';

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.reload();
  };

  return (
    <aside className={styles.sidebar}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.logoIcon}>
          <i className="ph ph-shield-checkered"></i>
        </div>
        <span className={styles.logoText}>MySeller Staff</span>
      </div>

      {/* Nav Container */}
      <div className={styles.navContainer}>
        <div>
          <div className={styles.navSectionTitle}>Management</div>

          <Link href="/" className={`${styles.navItem} ${pathname === '/' ? styles.navItemActive : ''}`}>
            <i className={`ph ph-squares-four ${styles.navIcon}`}></i>
            <span>Overview</span>
          </Link>

          <Link href="/campaigns" className={`${styles.navItem} ${pathname.startsWith('/campaigns') ? styles.navItemActive : ''}`}>
            <i className={`ph ph-megaphone ${styles.navIcon}`}></i>
            <span>Special Sales</span>
          </Link>

          <Link href="/carousel" className={`${styles.navItem} ${pathname.startsWith('/carousel') ? styles.navItemActive : ''}`}>
            <i className={`ph ph-slideshow ${styles.navIcon}`}></i>
            <span>Carousel Banners</span>
          </Link>

          <Link href="/collabs" className={`${styles.navItem} ${pathname.startsWith('/collabs') ? styles.navItemActive : ''}`}>
            <i className={`ph ph-handshake ${styles.navIcon}`}></i>
            <span>Platform Collabs</span>
          </Link>
        </div>

        <div>
          <div className={styles.navSectionTitle}>Security & Audit</div>

          <Link href="/audit" className={`${styles.navItem} ${pathname.startsWith('/audit') ? styles.navItemActive : ''}`}>
            <i className={`ph ph-shield-check ${styles.navIcon}`}></i>
            <span>Security Audit</span>
          </Link>

          <Link href="/finance" className={`${styles.navItem} ${pathname.startsWith('/finance') ? styles.navItemActive : ''}`}>
            <i className={`ph ph-wallet ${styles.navIcon}`}></i>
            <span>Finance Ops</span>
          </Link>
        </div>
      </div>

      {/* Profile Section */}
      <div className={styles.profileSection}>
        <div className={styles.profileAvatar}>
          {session?.user?.image ? (
            <img src={session.user.image} alt={session.user.name || 'Staff User'} />
          ) : (
            <span>{session?.user?.name?.charAt(0) || 'S'}</span>
          )}
        </div>
        <div className={styles.profileInfo}>
          <div className={styles.profileName}>{session?.user?.name || 'Internal Staff'}</div>
          <div className={styles.profileRole}>Operations Admin</div>
        </div>
        <button 
          onClick={handleLogout}
          className="text-gray-400 hover:text-red-400 transition-colors p-1.5 rounded-xs"
          title="Sign Out"
        >
          <i className="ph ph-sign-out text-base"></i>
        </button>
      </div>
    </aside>
  );
}
