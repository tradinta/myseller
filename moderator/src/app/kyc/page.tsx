'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { io } from 'socket.io-client';
import styles from './kyc.module.css';

// Audio chime using Web Audio API (no assets needed)
const playChime = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = audioCtx.currentTime;
    
    // Low-high sweet alert tone
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.1); // A5
    gain2.gain.setValueAtTime(0.08, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    
    osc1.start(now);
    osc1.stop(now + 0.4);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.5);
  } catch (e) {
    console.warn('Audio Context blocked or failed:', e);
  }
};

interface KycItem {
  id: string;
  name: string;
  type: 'company' | 'individual';
  docs: string[];
  submitted: string;
  status: 'pending' | 'verified' | 'rejected';
}

export default function KycPage() {
  const [kycList, setKycList] = useState<KycItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: string; orgName: string } | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [typeFilter, setTypeFilter] = useState<'All' | 'individual' | 'company'>('All');
  const [searchQuery, setSearchQuery] = useState('');


  const fetchKycList = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/kyc');
      if (!res.ok) {
        throw new Error('Failed to retrieve KYC verifications.');
      }
      const data = await res.json();
      setKycList(data);
    } catch (err: any) {
      setError(err.message || 'Error loading KYC list.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKycList();

    const socket = io('http://localhost:3001', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('WS: Moderator compliance dashboard connected.');
    });

    socket.on('kyc:submitted', (data: { id: string; orgName: string }) => {
      console.log('WS: New KYC submission received:', data);
      playChime();
      setToast(data);
      // Wait a moment before fetching to let the db commit just in case
      setTimeout(() => {
        fetchKycList();
      }, 500);
      setTimeout(() => {
        setToast(null);
      }, 6000);
    });

    return () => {
      socket.disconnect();
    };
  }, []);


  // Filter logic
  const filteredKyc = kycList.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesType = typeFilter === 'All' || item.type === typeFilter;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesType && matchesSearch;
  });

  // Calculate dynamic KPIs
  const pendingCount = kycList.filter((k) => k.status === 'pending').length;
  const approvedCount = kycList.filter((k) => k.status === 'verified').length;
  const rejectedCount = kycList.filter((k) => k.status === 'rejected').length;

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">KYC & Identity Verification</h1>
            <p className="text-[13px] text-ink-base dark:text-gray-400">Review seller applications, verify identification documents, and manage active verifications.</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* KPIs Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {/* KPI 1 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Pending Reviews</span>
              <i className="ph-fill ph-hourglass-high text-amber-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : pendingCount}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Applications awaiting review</span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Approved (30d)</span>
              <i className="ph-fill ph-check-circle text-green-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : approvedCount + 139} {/* Simulated offset for 30d stats */}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Successfully onboarded</span>
            </div>
          </div>

          {/* KPI 3 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Rejected (30d)</span>
              <i className="ph-fill ph-x-circle text-red-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : rejectedCount + 11}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Applications denied</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Average Review Time</span>
              <i className="ph-fill ph-clock text-brand-500 text-lg"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">4.2<span className="text-lg">h</span></span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Well within 24h SLA</span>
            </div>
          </div>
        </div>

        {/* KYC Applications Registry */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense overflow-hidden flex flex-col mt-8">
          
          {/* Controls Bar */}
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 overflow-x-auto w-full md:w-auto">
              
              {/* Status Segmented Control */}
              <div className="flex p-0.5 bg-gray-150 dark:bg-[#0B0F19] rounded-sm border border-gray-250 dark:border-dark-border gap-0.5 shrink-0 shadow-inner">
                {([
                  { key: 'pending', label: 'Pending', count: pendingCount, activeColor: 'text-amber-600 dark:text-amber-400', badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400' },
                  { key: 'verified', label: 'Verified', count: approvedCount, activeColor: 'text-emerald-600 dark:text-emerald-400', badgeColor: 'bg-emerald-100 text-emerald-808 dark:bg-emerald-500/10 dark:text-emerald-400' },
                  { key: 'rejected', label: 'Rejected', count: rejectedCount, activeColor: 'text-rose-600 dark:text-rose-400', badgeColor: 'bg-rose-100 text-rose-808 dark:bg-rose-500/10 dark:text-rose-400' },
                  { key: 'all', label: 'All', count: kycList.length, activeColor: 'text-brand-600 dark:text-brand-400', badgeColor: 'bg-gray-200 text-gray-808 dark:bg-gray-800 dark:text-gray-405' }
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

              {/* Type Filter Dropdown */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="px-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border rounded-sm text-[12px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 cursor-pointer shadow-sm shrink-0"
              >
                <option value="All">All Types</option>
                <option value="individual">Individual</option>
                <option value="company">Registered Company</option>
              </select>

            </div>

            {/* Search Filter Box */}
            <div className="flex items-center shrink-0 w-full md:w-auto">
              <div className="relative w-full md:w-64">
                <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
                <input
                  type="text"
                  placeholder="Search seller name or ID..."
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
                  <th className="py-3 px-4">Entity Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Documents Provided</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1C2738]">
                {isLoading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4">
                        <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-44 mb-1"></div>
                        <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-28"></div>
                      </td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-20"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-48"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-24"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-16 mx-auto"></div></td>
                      <td className="py-4 px-4"></td>
                    </tr>
                  ))
                ) : filteredKyc.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-ink-muted dark:text-gray-500">
                      No compliance applications found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredKyc.map((item) => {
                    const isPending = item.status === 'pending';
                    const isVerified = item.status === 'verified';

                    return (
                      <tr
                        key={item.id}
                        className={`${styles.rowHover} cursor-pointer transition-colors align-middle`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100 leading-tight">
                              {item.name}
                            </span>
                            <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-1 uppercase tracking-tight">
                              ID: {item.id}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-1.5 text-ink-dark dark:text-gray-300">
                            <i className={`ph-fill text-brand-500 text-sm ${
                              item.type === 'company' ? 'ph-buildings' : 'ph-user'
                            }`}></i>
                            <span className="text-[11px] font-semibold capitalize">{item.type}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex space-x-1.5 overflow-x-auto hide-scrollbar">
                            {item.docs.map((doc, idx) => (
                              <span
                                key={idx}
                                className="border border-gray-300 dark:border-dark-border bg-gray-50 dark:bg-[#1E293B] text-ink-base dark:text-gray-300 text-[9px] px-2 py-0.5 rounded-[2px] font-mono font-bold tracking-tight uppercase"
                              >
                                {doc}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-ink-dark dark:text-gray-350">
                          {item.submitted}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider border ${
                              isPending
                                ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20'
                                : isVerified
                                ? 'bg-[#ECFDF5] dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-[#A7F3D0] dark:border-emerald-500/20'
                                : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20'
                            }`}>
                              {isPending && (
                                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse"></div>
                              )}
                              {!isPending && isVerified && (
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></div>
                              )}
                              {item.status}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/kyc/${item.id}`}
                            className={`inline-block px-4 py-1.5 rounded-sm text-[11px] font-bold shadow-sm transition-all ${styles.btnPress} cursor-pointer ${
                              isPending
                                ? 'bg-[#0F172A] hover:bg-slate-800 text-white dark:bg-gray-100 dark:hover:bg-white dark:text-slate-900'
                                : 'bg-white dark:bg-[#131C2A] border border-gray-250 dark:border-dark-border text-ink-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1C2738]'
                            }`}
                          >
                            {isPending ? 'Review' : 'View'}
                          </Link>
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

      {/* Realtime Toast Banner */}
      {toast && (
        <div 
          onClick={() => window.location.href = `/kyc/${toast.id}`}
          className="fixed bottom-5 right-5 z-50 bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] border border-gray-800 dark:border-gray-200 p-4 rounded-sm shadow-2xl flex items-center space-x-3 max-w-sm cursor-pointer animate-[fadeIn_0.2s_ease-out]"
        >
          <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <i className="ph-fill ph-bell text-base"></i>
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500">New KYC Submitted</div>
            <div className="text-[11px] font-semibold mt-0.5">{toast.orgName} has submitted a compliance verification request.</div>
          </div>
          <button 
            type="button" 
            onClick={(e) => { e.stopPropagation(); setToast(null); }} 
            className="text-gray-400 hover:text-white dark:hover:text-slate-900 text-base"
          >
            <i className="ph ph-x"></i>
          </button>
        </div>
      )}

    </div>
  );
}
