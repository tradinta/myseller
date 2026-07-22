'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import styles from './shopDetails.module.css';

interface MerchantItem {
  id: string;
  name: string;
  status: 'Active' | 'Offline' | 'Suspended';
  kycVerified: boolean;
  gmv: string;
  productsCount: number;
  rating: number;
  joined: string;
  ownerName: string;
  ownerInitials: string;
  ownerEmail: string;
  ownerPhone: string;
  adminName: string | null;
  adminEmail: string | null;
  escrowBalance: string;
  availablePayout: string;
  nextPayout: string;
  plan: string;
}

export default function ShopDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const shopId = params.id as string;

  const [shop, setShop] = useState<MerchantItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchShopDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/merchants/${shopId}`);
      if (!res.ok) {
        throw new Error('Failed to retrieve merchant store details.');
      }
      const data = await res.json();
      setShop(data);
    } catch (err: any) {
      setError(err.message || 'Error loading shop details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (shopId) {
      fetchShopDetails();
    }
  }, [shopId]);

  const handleAction = async (action: 'suspend' | 'activate' | 'offline') => {
    if (!shop || isSubmitting) return;

    let confirmationMessage = '';
    if (action === 'suspend') {
      confirmationMessage = 'Are you sure you want to suspend this account? All active listings will be hidden, and payout capabilities will be locked.';
    } else if (action === 'offline') {
      confirmationMessage = 'Are you sure you want to put this store offline? Listings will be temporarily hidden for maintenance.';
    } else {
      confirmationMessage = 'Are you sure you want to activate/reactivate this merchant account?';
    }

    if (!confirm(confirmationMessage)) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/merchants/${shopId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        throw new Error('Failed to execute administrative action.');
      }

      const result = await res.json();
      setShop((prev) => (prev ? { ...prev, status: result.status } : null));
    } catch (err: any) {
      alert(err.message || 'Error executing action.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6 lg:p-8 animate-pulse bg-surface-bg dark:bg-dark-bg space-y-6">
        <div className="h-6 bg-gray-200 dark:bg-dark-border rounded w-40"></div>
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-gray-200 dark:bg-dark-border rounded-xs"></div>
          <div className="space-y-2">
            <div className="h-6 bg-gray-200 dark:bg-dark-border rounded w-64"></div>
            <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-44"></div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-gray-200 dark:bg-dark-border rounded-xs"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="flex-1 p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-center space-y-4">
        <div className="text-red-500 font-bold text-lg">Error loading store profile</div>
        <p className="text-ink-base dark:text-gray-400">{error || 'Store profile records could not be resolved.'}</p>
        <button
          onClick={() => router.push('/shops')}
          className={`bg-brand-600 text-white px-4 py-2 rounded-sm text-[12px] font-medium hover:bg-brand-700 transition-colors ${styles.btnPress} cursor-pointer`}
        >
          Back to Directory
        </button>
      </div>
    );
  }

  const isActive = shop.status === 'Active';
  const isSuspended = shop.status === 'Suspended';
  const isOffline = shop.status === 'Offline';

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      <div className="max-w-[1000px] mx-auto space-y-6">
        
        {/* Navigation Breadcrumb & Back */}
        <button
          onClick={() => router.push('/shops')}
          className={`flex items-center text-brand-600 dark:text-brand-400 hover:underline text-[12px] font-bold ${styles.btnPress} cursor-pointer mb-2`}
        >
          <i className="ph ph-arrow-left mr-1.5 text-lg"></i> Back to Merchant Directory
        </button>

        {/* Identity Header */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-6 rounded-sm shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className={`w-16 h-16 rounded-xs flex items-center justify-center font-bold text-2xl shadow-sm shrink-0 ${
              isSuspended
                ? 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400'
                : 'bg-[#1A1D1B] text-white'
            }`}>
              {shop.ownerInitials}
            </div>
            <div className="flex flex-col">
              <h1 className={`text-xl font-bold tracking-tight leading-none mb-2 ${isSuspended ? 'text-red-700 dark:text-red-400' : 'text-ink-dark dark:text-gray-100'}`}>
                {shop.name}
              </h1>
              <div className="flex items-center space-x-2 text-[11px] font-mono text-ink-muted dark:text-gray-500 mb-2.5">
                <span>ID: {shop.id}</span>
                <span>•</span>
                <span>Joined {shop.joined}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-widest border flex items-center ${
                  isActive
                    ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20'
                    : isSuspended
                    ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
                    : 'bg-gray-150 dark:bg-gray-800 text-ink-muted dark:text-gray-400 border-gray-250 dark:border-gray-700'
                }`}>
                  {shop.status}
                </span>
                <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-widest border border-brand-200 dark:border-brand-600/30 flex items-center">
                  <i className={`ph-fill ${shop.kycVerified ? 'ph-seal-check' : 'ph-clock'} mr-1`}></i>
                  {shop.kycVerified ? 'KYC Verified' : 'Pending KYC'}
                </span>
              </div>
            </div>
          </div>
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center self-start sm:self-center shrink-0"
          >
            Visit Public Store <i className="ph ph-arrow-square-out ml-1"></i>
          </a>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense flex flex-col">
            <span className="text-[9px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5">Lifetime GMV</span>
            <span className="text-[15px] font-mono font-bold text-ink-dark dark:text-gray-100">{shop.gmv}</span>
          </div>
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense flex flex-col">
            <span className="text-[9px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5">Total Orders</span>
            <span className="text-[15px] font-mono font-bold text-ink-dark dark:text-gray-100">142</span>
          </div>
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense flex flex-col">
            <span className="text-[9px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5">Active Listings</span>
            <span className="text-[15px] font-mono font-bold text-ink-dark dark:text-gray-100">{shop.productsCount}</span>
          </div>
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense flex flex-col">
            <span className="text-[9px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5">Avg. Rating</span>
            <div className="flex items-center text-[15px] font-mono font-bold text-ink-dark dark:text-gray-100">
              {shop.rating > 0 ? (
                <>
                  {shop.rating} <i className="ph-fill ph-star text-amber-500 ml-1 text-sm"></i>
                </>
              ) : (
                <span className="text-[11px] text-ink-muted font-sans font-normal">N/A</span>
              )}
            </div>
          </div>
        </div>

        {/* Ownership & Financial Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Card 1: Ownership */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden shadow-dense">
            <div className="p-3 border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
              <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                <i className="ph ph-users mr-1.5 text-ink-muted"></i> Ownership & Team
              </h3>
            </div>
            <div className="p-4 divide-y divide-gray-100 dark:divide-[#1C2738]">
              {/* Owner */}
              <div className="flex items-center justify-between pb-3.5">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-700 dark:text-brand-300 font-bold text-[11px]">
                    {shop.ownerInitials}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100 flex items-center">
                      {shop.ownerName} <span className="ml-2 bg-gray-100 dark:bg-[#1C2738] text-ink-muted dark:text-gray-400 px-1.5 py-0.5 rounded-xs text-[9px] font-medium border border-gray-200 dark:border-dark-border">Owner</span>
                    </span>
                    <span className="text-[11px] text-ink-muted dark:text-gray-500">{shop.ownerEmail} • {shop.ownerPhone}</span>
                  </div>
                </div>
                <button
                  onClick={() => alert(`Messaging channel initiated with ${shop.ownerName}`)}
                  className="text-brand-600 dark:text-brand-400 hover:underline text-[11px] font-medium cursor-pointer"
                >
                  Message
                </button>
              </div>

              {/* Members */}
              {shop.adminName && (
                <div className="flex items-center justify-between pt-3.5">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#1C2738] flex items-center justify-center text-ink-muted dark:text-gray-400 font-bold text-[11px]">
                      AW
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200 flex items-center">
                        {shop.adminName} <span className="ml-2 bg-gray-100 dark:bg-[#1C2738] text-ink-muted dark:text-gray-400 px-1.5 py-0.5 rounded-xs text-[9px] font-medium border border-gray-200 dark:border-dark-border">Admin</span>
                      </span>
                      <span className="text-[11px] text-ink-muted dark:text-gray-500">{shop.adminEmail}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Financial Health */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden shadow-dense">
            <div className="p-3 border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
              <h3 className="text-[11px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                <i className="ph ph-bank mr-1.5 text-ink-muted"></i> Financial Health
              </h3>
            </div>
            <div className="p-4 grid grid-cols-2 gap-y-4 gap-x-6">
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Current Escrow</span>
                <span className="font-mono text-[13px] font-bold text-ink-dark dark:text-gray-200">{shop.escrowBalance}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Available Payout</span>
                <span className="font-mono text-[13px] font-bold text-green-600 dark:text-green-400">{shop.availablePayout}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Scheduled Payout</span>
                <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">{shop.nextPayout}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Platform Plan</span>
                <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">{shop.plan}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Administrative Actions */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-6 shadow-dense">
          <h3 className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider mb-4 flex items-center">
            <i className="ph ph-warning-circle mr-1.5 text-lg"></i> Administrative Operations
          </h3>
          <div className="flex flex-col sm:flex-row gap-4">
            
            {/* Force Offline Toggle */}
            {!isSuspended && (
              <button
                type="button"
                onClick={() => handleAction(isOffline ? 'activate' : 'offline')}
                disabled={isSubmitting}
                className={`flex-1 px-4 py-2.5 bg-white dark:bg-[#1C2738] border border-gray-300 dark:border-dark-border text-ink-dark dark:text-gray-200 text-[12px] font-bold rounded-sm shadow-sm hover:bg-gray-55 dark:hover:bg-[#2A3B4D] transition-colors ${styles.btnPress} text-center cursor-pointer`}
              >
                {isOffline ? 'Bring Store Online' : 'Force Store Offline'}
              </button>
            )}

            {/* Suspend / Reactivate */}
            <button
              type="button"
              onClick={() => handleAction(isSuspended ? 'activate' : 'suspend')}
              disabled={isSubmitting}
              className={`flex-1 px-4 py-2.5 border text-[12px] font-bold rounded-sm shadow-sm transition-colors ${styles.btnPress} text-center cursor-pointer ${
                isSuspended
                  ? 'bg-green-50 dark:bg-green-950/15 border-green-200 dark:border-green-800/40 text-green-700 dark:text-green-400 hover:bg-green-100'
                  : 'bg-red-50 dark:bg-red-950/15 border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-400 hover:bg-red-100'
              }`}
            >
              {isSuspended ? 'Lift Suspension / Reactivate' : 'Suspend Merchant Account'}
            </button>
          </div>
          <p className="text-[10px] text-ink-muted dark:text-gray-500 mt-3 text-center">
            Actions execute immediately and are captured in compliance system log traces.
          </p>
        </div>

      </div>
    </div>
  );
}
