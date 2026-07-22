'use client';

import React, { useEffect, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import styles from './Topbar.module.css';

export default function Topbar() {
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isDark, setIsDark] = useState(true);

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

  const getBreadcrumbs = () => {
    if (pathname.startsWith('/campaigns')) {
      return (
        <>
          <span>Staff Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Marketing</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Special Sales</span>
        </>
      );
    }
    if (pathname.startsWith('/carousel')) {
      return (
        <>
          <span>Staff Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Storefront</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Carousel Banners</span>
        </>
      );
    }
    if (pathname.startsWith('/audit')) {
      return (
        <>
          <span>Staff Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span>Security</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Security Audit</span>
        </>
      );
    }
    if (pathname.startsWith('/collabs')) {
      return (
        <>
          <span>Staff Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Platform Collabs</span>
        </>
      );
    }
    if (pathname.startsWith('/finance')) {
      return (
        <>
          <span>Staff Operations</span>
          <span className={styles.breadcrumbSeparator}>//</span>
          <span className={styles.breadcrumbActive}>Finance Ops</span>
        </>
      );
    }
    return (
      <>
        <span>Staff Operations</span>
        <span className={styles.breadcrumbSeparator}>//</span>
        <span className={styles.breadcrumbActive}>Overview</span>
      </>
    );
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
            placeholder="Search staff dashboard (Press '/')"
            className={styles.searchInput}
          />
          <div className={styles.searchShortcut}>/</div>
        </div>

        <button 
          className={styles.iconBtn} 
          onClick={toggleTheme}
          title="Toggle Dark Mode"
        >
          <i className={`ph ${isDark ? 'ph-sun' : 'ph-moon'}`}></i>
        </button>
      </div>
    </header>
  );
}
