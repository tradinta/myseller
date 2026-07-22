'use client';

import React, { useState, useEffect } from 'react';
import styles from './users.module.css';

interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: string;
  joinedDate: string;
  status: 'active' | 'suspended';
  totalOrders: number;
  lifetimeSpent: number;
}

interface OrderDetail {
  id: string;
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
}

interface UserDetail extends SystemUser {
  phone: string;
  walletBalance: number;
  recentOrders: OrderDetail[];
}

export default function UsersPage() {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Suspended'>('All');
  const [spendingFilter, setSpendingFilter] = useState<'All' | 'VIP' | 'Has Purchases' | 'No Purchases'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Drawer States
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/users');
      if (!res.ok) {
        throw new Error('Failed to retrieve users directory.');
      }
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Error connecting to backend.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Fetch Detailed Profile when drawer opens
  useEffect(() => {
    if (!selectedUserId) {
      setUserDetail(null);
      return;
    }

    const fetchDetail = async () => {
      setIsLoadingDetail(true);
      try {
        const res = await fetch(`http://localhost:3001/api/moderator/users/${selectedUserId}`);
        if (!res.ok) throw new Error('Failed to fetch user profile details.');
        const data = await res.json();
        setUserDetail(data);
      } catch (err: any) {
        alert(err.message || 'Error loading profile.');
        setSelectedUserId(null);
      } finally {
        setIsLoadingDetail(false);
      }
    };

    fetchDetail();
  }, [selectedUserId]);

  const handleToggleStatus = async (userId: string) => {
    setIsTogglingStatus(true);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/users/${userId}/toggle-status`, {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Failed to update user account status.');
      }
      const result = await res.json();

      // Update in main list
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: result.status } : u))
      );

      // Update in drawer view
      if (userDetail && userDetail.id === userId) {
        setUserDetail((prev) => prev ? { ...prev, status: result.status } : null);
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    } finally {
      setIsTogglingStatus(false);
    }
  };

  // Export CSV Action
  const handleExportCSV = () => {
    if (users.length === 0) return;

    const headers = ['User ID', 'Name', 'Email', 'Role', 'Status', 'Total Orders', 'Lifetime Spent', 'Joined Date'];
    const rows = filteredUsers.map((u) => [
      u.id,
      u.name,
      u.email,
      u.role,
      u.status,
      u.totalOrders,
      `KES ${u.lifetimeSpent}`,
      u.joinedDate,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((val) => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `customer_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter Logic
  const filteredUsers = users.filter((u) => {
    // Search filter
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());

    // Status filter
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Active' && u.status === 'active') ||
      (statusFilter === 'Suspended' && u.status === 'suspended');

    // Spending filter
    let matchesSpending = true;
    if (spendingFilter === 'VIP') {
      matchesSpending = u.lifetimeSpent >= 50000;
    } else if (spendingFilter === 'Has Purchases') {
      matchesSpending = u.totalOrders > 0;
    } else if (spendingFilter === 'No Purchases') {
      matchesSpending = u.totalOrders === 0;
    }

    return matchesSearch && matchesStatus && matchesSpending;
  });

  // Calculate Overview Stats
  const totalBuyers = users.filter((u) => u.role === 'Buyer').length;
  const active30d = users.filter((u) => u.status === 'active').length;
  const totalSpentAll = users.reduce((sum, u) => sum + u.lifetimeSpent, 0);
  const avgLtv = users.length > 0 ? Math.round(totalSpentAll / users.length) : 0;
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Title & Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">
              Customer Management
            </h1>
            <p className="text-[13px] text-ink-base dark:text-gray-400">
              View registered buyers, analyze purchase history, and handle account support actions.
            </p>
          </div>
          <button
            onClick={handleExportCSV}
            className={`bg-[#0F172A] hover:bg-slate-800 text-white dark:bg-gray-100 dark:hover:bg-white dark:text-slate-900 px-4 py-2 rounded-sm text-[12px] font-bold shadow-sm flex items-center cursor-pointer ${styles.btnPress}`}
          >
            <i className="ph ph-export mr-1.5 text-sm"></i> Export CSV
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">
                Total Buyers
              </span>
              <i className="ph-fill ph-users text-brand-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '...' : totalBuyers}
              </span>
              <span className="text-[11px] text-green-600 dark:text-green-500 font-medium mt-1">
                Registered customer accounts
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">
                Active Buyers
              </span>
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '...' : active30d}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 font-medium">
                Unrestricted status
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">
                Avg Lifetime Value
              </span>
              <i className="ph-fill ph-currency-dollar text-brand-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                KES {isLoading ? '...' : avgLtv.toLocaleString()}
              </span>
              <span className="text-[11px] text-green-600 dark:text-green-500 font-medium mt-1">
                Average total spend
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-widest">
                Suspended Accounts
              </span>
              <i className="ph-fill ph-lock-key text-red-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '...' : suspendedCount}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 font-medium">
                Policy access violations
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400 flex items-start space-x-3">
            <i className="ph-bold ph-warning text-lg shrink-0 mt-0.5"></i>
            <div>
              <h4 className="font-bold">Database Sync Warning</h4>
              <p className="text-[12px] mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Filters & Table Card */}
        <div className="bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border rounded-sm shadow-dense flex flex-col">
          
          {/* Controls Bar */}
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 w-full md:w-auto overflow-x-auto hide-scrollbar">
              
              {/* Status Segmented Control */}
              <div className="flex p-0.5 bg-gray-150 dark:bg-[#0B0F19] rounded-sm border border-gray-250 dark:border-dark-border gap-0.5 shrink-0 shadow-inner">
                {([
                  { key: 'All', label: 'All Statuses', count: users.length, activeColor: 'text-brand-600 dark:text-brand-400', badgeColor: 'bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-400' },
                  { key: 'Active', label: 'Active', count: active30d, activeColor: 'text-emerald-600 dark:text-emerald-400', badgeColor: 'bg-emerald-100 text-emerald-808 dark:bg-emerald-500/10 dark:text-emerald-400' },
                  { key: 'Suspended', label: 'Suspended', count: suspendedCount, activeColor: 'text-rose-600 dark:text-rose-400', badgeColor: 'bg-rose-100 text-rose-808 dark:bg-rose-500/10 dark:text-rose-400' }
                ] as const).map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`flex items-center space-x-1.5 px-3 py-1 text-[11px] font-bold rounded-xs transition-all duration-200 cursor-pointer ${
                        isActive
                          ? `bg-white dark:bg-[#1E293B] ${tab.activeColor} shadow-md`
                          : 'text-ink-muted dark:text-gray-450 hover:text-ink-dark dark:hover:text-gray-100 hover:bg-white/50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {!isLoading && (
                        <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-full font-semibold ${tab.badgeColor}`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Spending Selector */}
              <select
                value={spendingFilter}
                onChange={(e) => setSpendingFilter(e.target.value as any)}
                className="px-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border rounded-sm text-[12px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 cursor-pointer shadow-sm shrink-0"
              >
                <option value="All">All Spending</option>
                <option value="VIP">VIP (KES 50k+)</option>
                <option value="Has Purchases">Has Purchases</option>
                <option value="No Purchases">No Purchases</option>
              </select>
            </div>
            
            {/* Search Input */}
            <div className="flex items-center w-full md:w-auto shrink-0">
              <div className="relative w-full md:w-64">
                <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
                <input
                  type="text"
                  placeholder="Search by name, email, or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all placeholder:text-ink-muted shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="border-b border-gray-200 dark:border-dark-border bg-white dark:bg-[#131C2A]">
                <tr className="border-b border-gray-150 dark:border-dark-border text-ink-muted uppercase tracking-wider font-mono text-[9px] font-bold">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Total Orders</th>
                  <th className="py-3 px-4">Lifetime Spent</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1C2738]">
                {isLoading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-dark-border shrink-0"></div>
                          <div className="space-y-1">
                            <div className="h-3.5 bg-gray-200 dark:bg-dark-border rounded w-32"></div>
                            <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-44"></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-16"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-12 mx-auto"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-8"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-20"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-24"></div></td>
                      <td className="py-4 px-4"></td>
                    </tr>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-muted dark:text-gray-500">
                      No user accounts found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const isBuyer = user.role === 'Buyer';
                    const isSuspended = user.status === 'suspended';
                    const initials = user.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr
                        key={user.id}
                        onClick={() => setSelectedUserId(user.id)}
                        className={`${styles.rowHover} cursor-pointer transition-colors align-middle`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-[11px] shrink-0 border border-brand-100 dark:border-brand-900/30">
                              {initials}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100 leading-tight">
                                {user.name}
                              </span>
                              <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-1">
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wide border ${
                            user.role === 'Staff'
                              ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-500/20'
                              : user.role === 'Seller'
                              ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20'
                              : 'bg-gray-50 dark:bg-gray-500/10 text-ink-base dark:text-gray-300 border-gray-200 dark:border-gray-550/20'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider border ${
                              isSuspended
                                ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20'
                                : 'bg-[#ECFDF5] dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-[#A7F3D0] dark:border-emerald-500/20'
                            }`}>
                              {!isSuspended && (
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></div>
                              )}
                              {isSuspended && (
                                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></div>
                              )}
                              {user.status}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[12px] text-ink-dark dark:text-gray-300">
                          {user.totalOrders}
                        </td>
                        <td className="py-3 px-4 font-mono text-[12px] font-semibold text-ink-dark dark:text-gray-100">
                          KES {user.lifetimeSpent.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-ink-muted dark:text-gray-500">
                          {user.joinedDate}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <i className="ph ph-caret-right text-ink-muted"></i>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Drawer Overlay */}
      <div
        className={`${styles.drawerBackdrop} ${selectedUserId ? styles.drawerBackdropActive : ''}`}
        onClick={() => setSelectedUserId(null)}
      />

      {/* Slide-over Drawer */}
      <div className={`${styles.drawerContainer} ${selectedUserId ? styles.drawerContainerActive : ''}`}>
        
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border flex items-center justify-between bg-[#FAFAFA] dark:bg-[#0B0F19] shrink-0">
          <h2 className="text-[11px] font-bold text-ink-dark dark:text-gray-100 uppercase tracking-wider flex items-center">
            <i className="ph ph-user-circle mr-2 text-brand-500 text-base"></i> Customer Profile
          </h2>
          <button
            onClick={() => setSelectedUserId(null)}
            className={`w-8 h-8 flex items-center justify-center rounded-sm text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-[#1C2738] transition-colors cursor-pointer ${styles.btnPress}`}
          >
            <i className="ph ph-x text-lg"></i>
          </button>
        </div>

        {/* Drawer Body */}
        {isLoadingDetail ? (
          <div className="flex-1 p-6 space-y-6 animate-pulse">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-dark-border"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-48"></div>
                <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-36"></div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 bg-gray-200 dark:bg-dark-border rounded"></div>
              ))}
            </div>
            <div className="h-40 bg-gray-200 dark:bg-dark-border rounded"></div>
          </div>
        ) : (
          userDetail && (
            <>
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-surface-bg dark:bg-[#0B0F19]/20">
                
                {/* Identity Header */}
                <div className="flex items-start space-x-4">
                  <div className="w-16 h-16 bg-brand-50 dark:bg-brand-900/50 rounded-full flex items-center justify-center text-brand-700 dark:text-brand-300 font-bold text-2xl border border-brand-100 dark:border-brand-900/30 shrink-0">
                    {userDetail.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="flex flex-col pt-1">
                    <h1 className="text-lg font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none mb-1.5">
                      {userDetail.name}
                    </h1>
                    <div className="flex flex-col space-y-1 text-[11px] text-ink-muted dark:text-gray-400 mb-2">
                      <span className="flex items-center">
                        <i className="ph ph-envelope-simple mr-1.5"></i> {userDetail.email}
                      </span>
                      <span className="flex items-center font-mono">
                        <i className="ph ph-phone mr-1.5"></i> {userDetail.phone}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-widest border ${
                        userDetail.status === 'suspended'
                          ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200'
                          : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200'
                      }`}>
                        {userDetail.status}
                      </span>
                      {userDetail.lifetimeSpent >= 50000 && (
                        <span className="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-widest border border-amber-200 dark:border-amber-500/20 flex items-center">
                          <i className="ph-fill ph-star mr-1"></i> VIP Tier
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border p-3 rounded-sm flex flex-col justify-between shadow-sm">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1">
                      Lifetime Spent
                    </span>
                    <span className="text-[12px] font-mono font-bold text-ink-dark dark:text-gray-100">
                      KES {userDetail.lifetimeSpent.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border p-3 rounded-sm flex flex-col justify-between shadow-sm">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1">
                      Total Orders
                    </span>
                    <span className="text-[12px] font-mono font-bold text-ink-dark dark:text-gray-100">
                      {userDetail.totalOrders}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border p-3 rounded-sm flex flex-col justify-between shadow-sm">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1">
                      Avg Order
                    </span>
                    <span className="text-[12px] font-mono font-bold text-ink-dark dark:text-gray-100">
                      KES {userDetail.totalOrders > 0 ? Math.round(userDetail.lifetimeSpent / userDetail.totalOrders).toLocaleString() : 0}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border p-3 rounded-sm flex flex-col justify-between shadow-sm">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1">
                      Returns
                    </span>
                    <span className="text-[12px] font-mono font-bold text-ink-dark dark:text-gray-100">
                      0
                    </span>
                  </div>
                </div>

                {/* Recent Orders List */}
                <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden shadow-sm">
                  <div className="p-3 border-b border-gray-100 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19] flex items-center justify-between">
                    <h3 className="text-[10px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                      <i className="ph ph-shopping-bag mr-1.5 text-ink-muted"></i> Recent Orders
                    </h3>
                  </div>
                  <div className="divide-y divide-gray-100 dark:divide-dark-border">
                    {userDetail.recentOrders.length === 0 ? (
                      <div className="p-4 text-center text-ink-muted dark:text-gray-500 text-[11px]">
                        No purchase history found for this account.
                      </div>
                    ) : (
                      userDetail.recentOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-[#1C2738] transition-colors"
                        >
                          <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-ink-dark dark:text-gray-200 font-mono">
                              {order.id}
                            </span>
                            <span className="text-[10px] text-ink-muted dark:text-gray-500 mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[11px] font-semibold text-ink-dark dark:text-gray-100">
                              KES {order.totalAmount.toLocaleString()}
                            </span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm border ${
                              order.orderStatus === 'delivered'
                                ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-200'
                                : order.orderStatus === 'cancelled'
                                ? 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border-red-200'
                                : 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200'
                            }`}>
                              {order.orderStatus}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Wallet Info */}
                <div className="bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden shadow-sm">
                  <div className="p-3 border-b border-gray-100 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19]">
                    <h3 className="text-[10px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                      <i className="ph ph-wallet mr-1.5 text-ink-muted"></i> Platform Wallet & Credits
                    </h3>
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">
                        Available Credit
                      </span>
                      <span className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                        KES {userDetail.walletBalance.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Drawer Footer Actions */}
              <div className="p-5 border-t border-gray-200 dark:border-dark-border bg-white dark:bg-[#131C2A] shrink-0 space-y-4">
                <h3 className="text-[10px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider">
                  Support Actions
                </h3>
                <div className="flex gap-3">
                  <a
                    href={`mailto:${userDetail.email}`}
                    className={`flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-650 text-ink-dark dark:text-gray-200 text-[11px] font-bold rounded-sm hover:bg-gray-50 dark:hover:bg-[#1C2738] transition-all text-center shadow-sm flex items-center justify-center ${styles.btnPress}`}
                  >
                    <i className="ph ph-envelope-simple mr-1.5 text-sm"></i> Email User
                  </a>
                  <button
                    onClick={() => alert(`Password reset trigger sent to ${userDetail.email}`)}
                    className={`flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-650 text-ink-dark dark:text-gray-200 text-[11px] font-bold rounded-sm hover:bg-gray-50 dark:hover:bg-[#1C2738] transition-all shadow-sm flex items-center justify-center cursor-pointer ${styles.btnPress}`}
                  >
                    <i className="ph ph-key mr-1.5 text-sm"></i> Reset Password
                  </button>
                </div>

                <div className="border-t border-gray-100 dark:border-dark-border pt-4">
                  <button
                    disabled={isTogglingStatus}
                    onClick={() => handleToggleStatus(userDetail.id)}
                    className={`w-full px-4 py-2 border text-[11px] font-bold rounded-sm transition-all shadow-sm flex items-center justify-center cursor-pointer ${styles.btnPress} ${
                      userDetail.status === 'suspended'
                        ? 'bg-emerald-55 bg-white dark:bg-transparent border-emerald-350 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                        : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20'
                    }`}
                  >
                    <i className="ph ph-lock-key mr-1.5 text-sm"></i>
                    {isTogglingStatus
                      ? 'Processing...'
                      : userDetail.status === 'suspended'
                      ? 'Reactivate Account'
                      : 'Suspend Account'}
                  </button>
                </div>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}
