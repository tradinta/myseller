'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function DynamicPortalHeaders() {
  const pathname = usePathname();

  useEffect(() => {
    // 1. DYNAMIC PAGE TITLES WITH LIVE BADGES
    let title = 'MySeller Portal';

    if (pathname === '/') {
      title = 'Operations Dashboard | MySeller';
    } else if (pathname.startsWith('/sophia')) {
      title = 'Sophia AI Assistant | MySeller';
    } else if (pathname.startsWith('/orders')) {
      title = 'Orders (142 Pending) | MySeller';
    } else if (pathname.startsWith('/shipments')) {
      title = 'Logistics & Shipments | MySeller';
    } else if (pathname.startsWith('/inventory')) {
      const parts = pathname.split('/');
      if (parts.length > 2 && parts[2] !== 'new') {
        title = 'Listing Detail | MySeller';
      } else if (parts[2] === 'new') {
        title = 'New Catalog Listing | MySeller';
      } else {
        title = 'Inventory Catalog | MySeller';
      }
    } else if (pathname.startsWith('/wallet')) {
      title = 'Treasury & Wallet Payouts | MySeller';
    } else if (pathname.startsWith('/transactions')) {
      title = 'Ledger Transactions | MySeller';
    } else if (pathname.startsWith('/statements')) {
      title = 'Financial Account Statements | MySeller';
    } else if (pathname.startsWith('/refunds')) {
      title = 'Customer Refunds Ledger | MySeller';
    } else if (pathname.startsWith('/marketing')) {
      title = 'Campaign Promotions | MySeller';
    } else if (pathname.startsWith('/store/members')) {
      title = 'Organization Members | MySeller';
    } else if (pathname.startsWith('/store/messages')) {
      title = 'Store Messages (3 Unread) | MySeller';
    } else if (pathname.startsWith('/store/reviews')) {
      title = 'Store Ratings & Reviews | MySeller';
    } else if (pathname.startsWith('/store')) {
      title = 'Storefront Administration | MySeller';
    } else if (pathname.startsWith('/analytics')) {
      title = 'Intelligence Analytics | MySeller';
    } else if (pathname.startsWith('/support')) {
      title = 'Helpdesk Support Center | MySeller';
    }

    document.title = title;

    // 2. DYNAMIC FAVICON WITH NOTIFICATION BADGES
    // Find or create SVG link favicon tag in head
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      document.getElementsByTagName('head')[0].appendChild(link);
    }

    // Set badge for active attention states (orders, inbox messages, reviews feedback)
    const hasBadge = pathname.startsWith('/orders') || 
                      pathname.startsWith('/inbox') || 
                      pathname.startsWith('/store/messages') || 
                      pathname.startsWith('/store/reviews');

    // Create a high-quality vector favicon with prefers-color-scheme media support built in
    const badgeMarkup = hasBadge 
      ? `<circle cx="26" cy="6" r="5" fill="#EF4444" stroke="#ffffff" stroke-width="1.5" />`
      : '';

    const svgString = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
        <style>
          .bg { fill: #7A8C74; }
          .shape { fill: #ffffff; }
          @media (prefers-color-scheme: dark) {
            .bg { fill: #9EB097; }
            .shape { fill: #1E201C; }
          }
        </style>
        <rect width="32" height="32" rx="8" class="bg" />
        <path d="M16 6 L25 11 L25 21 L16 26 L7 21 L7 11 Z" fill="none" stroke="currentColor" stroke-width="2.5" class="shape" />
        <polygon points="16,11 20,18 12,18" fill="currentColor" class="shape" />
        ${badgeMarkup}
      </svg>
    `.trim();

    link.href = `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
  }, [pathname]);

  return null;
}
