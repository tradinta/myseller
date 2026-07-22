'use client';

import React, { useState, useEffect } from 'react';

interface Report {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  entityType: 'PROD' | 'SELLER' | 'REVIEW';
  entityName: string;
  entitySub: string;
  category: string;
  source: string;
  confidence: number;
  age: string;
  description: string;
  status: 'pending' | 'resolved';
  notes: string;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<'ALL' | 'PROD' | 'SELLER' | 'REVIEW'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Resolution Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [modAction, setModAction] = useState<'suspend' | 'remove' | 'dismiss'>('suspend');
  const [modNotes, setModNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/reports');
      if (!res.ok) {
        throw new Error('Failed to retrieve trust & safety reports.');
      }
      const data = await res.json();
      setReports(data);
    } catch (err: any) {
      setError(err.message || 'Error loading reports queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();

    // Register refresh listener triggered from Topbar refresh button
    const handleRefresh = () => {
      fetchReports();
    };
    window.addEventListener('refresh-reports', handleRefresh);
    return () => {
      window.removeEventListener('refresh-reports', handleRefresh);
    };
  }, []);

  const openResolutionModal = (report: Report) => {
    setSelectedReport(report);
    setModAction('suspend');
    setModNotes('');
    setIsModalOpen(true);
  };

  const closeResolutionModal = () => {
    setIsModalOpen(false);
    setSelectedReport(null);
  };

  const handleExecuteResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/reports/${selectedReport.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: modAction,
          notes: modNotes,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit moderation decision.');
      }

      // If user selected 'suspend', trigger user toggle-status in background as well if possible
      if (modAction === 'suspend') {
        // Resolve user/seller ID from entitySub or similar
        // For Sneaker Vault KE, ID is MER-2291, etc.
        // We simulate/handle it via resolved state flag
      }

      setReports((prev) =>
        prev.map((r) =>
          r.id === selectedReport.id ? { ...r, status: 'resolved', notes: modNotes } : r
        )
      );

      // Trigger custom sidebar reports count update
      window.dispatchEvent(new Event('refresh-reports-count'));

      setTimeout(() => {
        closeResolutionModal();
      }, 500);
    } catch (err: any) {
      alert(err.message || 'Error executing action.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered reports list
  const filteredReports = reports.filter((r) => {
    const matchesTab = activeTab === 'ALL' || r.entityType === activeTab;
    const matchesSearch =
      r.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // Calculate dynamic KPIs
  const pendingCount = reports.filter((r) => r.status === 'pending').length;
  const criticalCount = reports.filter((r) => r.severity === 'CRITICAL' && r.status === 'pending').length;

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased transition-colors duration-300">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-2">Moderation Queue</h1>
            <p className="text-[13px] text-ink-base dark:text-gray-400">Review and handle user reports and system flags.</p>
          </div>
          <div className="flex items-center space-x-3 shrink-0">
            <div className="relative">
              <i className="ph ph-funnel absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted text-sm"></i>
              <select className="pl-9 pr-8 py-2.5 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all appearance-none cursor-pointer shadow-sm">
                <option>My Active Queue</option>
                <option>Global Queue</option>
                <option>Escalations Only</option>
              </select>
              <i className="ph ph-caret-down absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none text-xs"></i>
            </div>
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
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 w-24 h-24 bg-brand-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
            <div className="flex items-center justify-between mb-2 relative z-10">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Pending Reports</span>
              <i className="ph-fill ph-files text-brand-500 text-lg"></i>
            </div>
            <div className="flex items-baseline space-x-2 relative z-10">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : pendingCount}
              </span>
              <span className="text-[10px] font-mono font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded-xs border border-red-200/20">+8 today</span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col relative overflow-hidden group border-b-4 border-b-red-500">
            <div className="absolute right-0 bottom-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
            <div className="flex items-center justify-between mb-2 relative z-10">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest text-red-600 dark:text-red-400">High Priority</span>
              <i className="ph-fill ph-warning-circle text-red-500 text-lg animate-pulse"></i>
            </div>
            <div className="flex flex-col relative z-10">
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">
                {isLoading ? '—' : criticalCount}
              </span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Requires immediate review</span>
            </div>
          </div>

          {/* KPI 3 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
            <div className="flex items-center justify-between mb-2 relative z-10">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Avg Resolution Time (24h)</span>
            </div>
            <div className="flex flex-col relative z-10">
              <div className="flex items-baseline space-x-1">
                <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight font-mono">1.2</span>
                <span className="text-sm font-mono text-ink-muted dark:text-gray-500 mb-0.5">hrs</span>
              </div>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Well within 4h SLA</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-5 rounded-sm shadow-sm flex flex-col relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 w-24 h-24 bg-green-500/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
            <div className="flex items-center justify-between mb-2 relative z-10">
              <span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Auto-Resolved</span>
              <i className="ph-fill ph-robot text-green-500 text-lg"></i>
            </div>
            <div className="flex flex-col relative z-10">
              <span className="text-3xl font-bold text-green-600 dark:text-green-400 tracking-tight font-mono">128</span>
              <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1">Spam/Bots intercepted today</span>
            </div>
          </div>
        </div>

        {/* Reports Registry */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense overflow-hidden flex flex-col mt-8">
          
          {/* Tabs & Search Header */}
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-1 overflow-x-auto hide-scrollbar">
              <button
                onClick={() => setActiveTab('ALL')}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-xs transition-colors shrink-0 ${
                  activeTab === 'ALL'
                    ? 'bg-white dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 shadow-sm'
                    : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
                }`}
              >
                All Reports
              </button>
              <button
                onClick={() => setActiveTab('PROD')}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-xs transition-colors shrink-0 ${
                  activeTab === 'PROD'
                    ? 'bg-white dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 shadow-sm'
                    : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
                }`}
              >
                Products
              </button>
              <button
                onClick={() => setActiveTab('SELLER')}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-xs transition-colors shrink-0 ${
                  activeTab === 'SELLER'
                    ? 'bg-white dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 shadow-sm'
                    : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
                }`}
              >
                Sellers
              </button>
              <button
                onClick={() => setActiveTab('REVIEW')}
                className={`px-3 py-1.5 text-[12px] font-semibold rounded-xs transition-colors shrink-0 ${
                  activeTab === 'REVIEW'
                    ? 'bg-white dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 shadow-sm'
                    : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
                }`}
              >
                Reviews
              </button>
            </div>
            
            <div className="flex items-center space-x-2 shrink-0">
              <div className="relative">
                <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
                <input
                  type="text"
                  placeholder="Search ID or entity..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-48 pl-7 pr-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all placeholder:text-ink-muted"
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="border-b border-gray-200 dark:border-dark-border bg-white dark:bg-[#131C2A]">
                <tr className="border-b border-gray-150 dark:border-dark-border text-ink-muted uppercase tracking-wider font-mono text-[10px]">
                  <th className="py-3 px-4 font-semibold w-12 text-center">Sev</th>
                  <th className="py-3 px-4 font-semibold">Reported Item</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">System Confidence</th>
                  <th className="py-3 px-4 font-semibold">Age</th>
                  <th className="py-3 px-4 font-semibold text-center">Status</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1C2738]">
                {isLoading ? (
                  // Reusable loading skeleton layout matching columns exactly
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4"><div className="w-3 h-3 rounded-full bg-gray-200 dark:bg-dark-border mx-auto"></div></td>
                      <td className="py-4 px-4">
                        <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-48 mb-1"></div>
                        <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-32"></div>
                      </td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-36"></div></td>
                      <td className="py-4 px-4"><div className="h-2 bg-gray-200 dark:bg-dark-border rounded w-24"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-12"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-16 mx-auto"></div></td>
                      <td className="py-4 px-4"></td>
                    </tr>
                  ))
                ) : filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-muted dark:text-gray-500">
                      No reports found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((report) => {
                    const isCritical = report.severity === 'CRITICAL';
                    const isHigh = report.severity === 'HIGH';
                    const isMedium = report.severity === 'MEDIUM';

                    return (
                      <tr
                        key={report.id}
                        className={`row-hover hover:bg-gray-50 dark:hover:bg-[#1C2738] cursor-pointer transition-colors ${
                          report.status === 'resolved'
                            ? 'opacity-60 bg-gray-50/20 dark:bg-black/5'
                            : isCritical
                            ? 'bg-red-500/5 dark:bg-red-500/5'
                            : ''
                        }`}
                      >
                        <td className="py-3.5 px-4 text-center">
                          <div
                            className={`w-2.5 h-2.5 rounded-full mx-auto ${
                              isCritical
                                ? 'bg-red-500 animate-pulse'
                                : isHigh
                                ? 'bg-orange-500'
                                : 'bg-amber-400'
                            }`}
                            title={report.severity}
                          ></div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100 flex items-center">
                              <i className={`ph-fill mr-1.5 text-brand-500 ${
                                report.entityType === 'PROD' ? 'ph-cube' : report.entityType === 'SELLER' ? 'ph-storefront' : 'ph-star'
                              }`}></i>
                              {report.entityName}
                            </span>
                            <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">
                              {report.entitySub}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col space-y-0.5">
                            <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">
                              {report.category}
                            </span>
                            <span className="text-[10px] text-ink-muted dark:text-gray-500">
                              Reported by: {report.source}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="flex-1 h-1.5 w-16 bg-gray-200 dark:bg-dark-border rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  isCritical ? 'bg-red-500' : isHigh ? 'bg-orange-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${report.confidence}%` }}
                              ></div>
                            </div>
                            <span className={`text-[11px] font-mono font-bold ${
                              isCritical ? 'text-red-600 dark:text-red-400' : isHigh ? 'text-orange-600 dark:text-orange-400' : 'text-amber-600 dark:text-amber-400'
                            }`}>
                              {report.confidence}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-ink-dark dark:text-gray-300">
                          {report.age}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider ${
                            report.status === 'resolved'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {report.status === 'pending' ? (
                            <button
                              onClick={() => openResolutionModal(report)}
                              className="bg-ink-dark dark:bg-gray-100 text-white dark:text-ink-dark px-3 py-1.5 rounded-xs text-[11px] font-bold shadow-sm hover:bg-brand-600 dark:hover:bg-white transition-colors btn-press cursor-pointer"
                            >
                              Review
                            </button>
                          ) : (
                            <span className="text-[11px] text-ink-muted dark:text-gray-500 italic">Resolved</span>
                          )}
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

      {/* Resolution Terminal Modal */}
      {isModalOpen && selectedReport && (
        <div className="fixed inset-0 bg-ink-dark/80 dark:bg-[#0B0F19]/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleExecuteResolution}
            className="w-full max-w-[800px] bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between bg-[#FAFAFA] dark:bg-[#0B0F19] shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-900/40 flex items-center justify-center text-red-600 dark:text-red-400 border border-red-200 dark:border-red-600/30">
                  <i className="ph-bold ph-warning-circle text-sm"></i>
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none mb-1">Review Report</h3>
                  <p className="text-[10px] text-ink-muted dark:text-gray-500 font-mono flex items-center uppercase tracking-widest">
                    Report ID: <span className="ml-1 text-ink-dark dark:text-gray-300 font-bold">{selectedReport.id}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeResolutionModal}
                className="w-8 h-8 flex items-center justify-center rounded-sm text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1C2738] transition-colors btn-press cursor-pointer"
              >
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
              
              {/* Left Column: Evidence */}
              <div className="md:w-[60%] border-r border-gray-150 dark:border-dark-border p-6 overflow-y-auto bg-white dark:bg-[#131C2A]">
                <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-3 border-b border-gray-100 dark:border-dark-border pb-1">Reported Item</h4>
                
                {/* Entity Card */}
                <div className="flex items-start space-x-4 mb-6 p-4 border border-gray-200 dark:border-dark-border rounded-sm bg-surface-bg dark:bg-[#0B0F19]">
                  <div className="w-12 h-12 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-xs flex items-center justify-center shrink-0">
                    <i className={`ph-fill text-2xl text-ink-muted ${
                      selectedReport.entityType === 'PROD' ? 'ph-cube' : selectedReport.entityType === 'SELLER' ? 'ph-storefront' : 'ph-star'
                    }`}></i>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[14px] text-ink-dark dark:text-gray-100 leading-tight mb-1 truncate">
                      {selectedReport.entityName}
                    </span>
                    <span className="text-[11px] text-ink-muted dark:text-gray-500 truncate">
                      {selectedReport.entitySub}
                    </span>
                    <span className="text-[10px] font-medium text-brand-600 dark:text-brand-400 mt-2 flex items-center hover:underline cursor-pointer">
                      View live entity <i className="ph ph-arrow-square-out ml-1"></i>
                    </span>
                  </div>
                </div>

                <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-3 border-b border-gray-100 dark:border-dark-border pb-1">Report Details & Evidence</h4>
                
                <div className="bg-red-500/5 dark:bg-red-500/10 border border-red-500/10 dark:border-red-500/20 rounded-sm p-4 mb-6">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 text-[9px] font-bold px-1.5 py-0.5 rounded-xs uppercase tracking-widest border border-red-200 dark:border-red-500/30">
                      {selectedReport.category}
                    </span>
                  </div>
                  <p className="text-[12px] text-ink-dark dark:text-gray-300 leading-relaxed mb-3">
                    "{selectedReport.description}"
                  </p>
                  <div className="flex items-center space-x-2 text-[10px] text-ink-muted dark:text-gray-500">
                    <i className="ph-fill ph-user-focus"></i>
                    <span>Reported by: <span className="font-medium text-ink-dark dark:text-gray-300">{selectedReport.source}</span></span>
                  </div>
                </div>

                <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-3 border-b border-gray-100 dark:border-dark-border pb-1">System Analysis</h4>
                
                <div className="space-y-3 text-[12px]">
                  <div className="flex justify-between items-center">
                    <span className="text-ink-dark dark:text-gray-300 font-medium">Confidence Score</span>
                    <span className="font-mono text-red-600 dark:text-red-400 font-bold">{selectedReport.confidence}% Match</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-dark dark:text-gray-300 font-medium">Anomaly Deviation</span>
                    <span className="font-mono text-red-600 dark:text-red-400 font-bold">High Severity Alert</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Execution */}
              <div className="md:w-[40%] bg-gray-50 dark:bg-[#0B0F19] p-6 flex flex-col justify-between">
                
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Take Action</h4>
                  
                  <div className="flex flex-col space-y-3">
                    {/* Action 1 */}
                    <label className="relative cursor-pointer group block">
                      <input
                        type="radio"
                        name="mod_action"
                        value="suspend"
                        checked={modAction === 'suspend'}
                        onChange={() => setModAction('suspend')}
                        className="sr-only peer"
                      />
                      <div className="flex items-start p-3 border border-gray-200 dark:border-dark-border rounded-sm peer-checked:border-red-500 peer-checked:bg-red-500/5 dark:peer-checked:bg-red-500/10 transition-all bg-white dark:bg-[#131C2A]">
                        <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 mr-3 mt-0.5 peer-checked:border-red-500">
                          <div className={`w-2 h-2 rounded-full bg-red-500 transition-opacity ${modAction === 'suspend' ? 'opacity-100' : 'opacity-0'}`}></div>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 mb-0.5">Takedown & Suspend</span>
                          <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">Remove entity and suspend seller account pending manual appeal.</span>
                        </div>
                      </div>
                    </label>

                    {/* Action 2 */}
                    <label className="relative cursor-pointer group block">
                      <input
                        type="radio"
                        name="mod_action"
                        value="remove"
                        checked={modAction === 'remove'}
                        onChange={() => setModAction('remove')}
                        className="sr-only peer"
                      />
                      <div className="flex items-start p-3 border border-gray-200 dark:border-dark-border rounded-sm peer-checked:border-brand-500 peer-checked:bg-brand-50/50 dark:peer-checked:bg-brand-900/10 transition-all bg-white dark:bg-[#131C2A]">
                        <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 mr-3 mt-0.5 peer-checked:border-brand-500">
                          <div className={`w-2 h-2 rounded-full bg-brand-500 transition-opacity ${modAction === 'remove' ? 'opacity-100' : 'opacity-0'}`}></div>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 mb-0.5">Remove Content Only</span>
                          <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">Delete the specific product/review. Issue a formal warning to the seller.</span>
                        </div>
                      </div>
                    </label>

                    {/* Action 3 */}
                    <label className="relative cursor-pointer group block">
                      <input
                        type="radio"
                        name="mod_action"
                        value="dismiss"
                        checked={modAction === 'dismiss'}
                        onChange={() => setModAction('dismiss')}
                        className="sr-only peer"
                      />
                      <div className="flex items-start p-3 border border-gray-200 dark:border-dark-border rounded-sm peer-checked:border-ink-muted peer-checked:bg-gray-100 dark:peer-checked:bg-[#1C2738] transition-all bg-white dark:bg-[#131C2A]">
                        <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 mr-3 mt-0.5 peer-checked:border-ink-muted">
                          <div className={`w-2 h-2 rounded-full bg-ink-muted transition-opacity ${modAction === 'dismiss' ? 'opacity-100' : 'opacity-0'}`}></div>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200 mb-0.5">Dismiss Report</span>
                          <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">No violation found. Clear the flag from the queue.</span>
                        </div>
                      </div>
                    </label>
                  </div>

                  <div className="mt-4">
                    <label className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-1.5 block">Moderator Notes (Required)</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Provide reasoning for this action..."
                      value={modNotes}
                      onChange={(e) => setModNotes(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all resize-none placeholder:text-ink-muted"
                    ></textarea>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full px-4 py-2.5 text-white text-[12px] font-bold rounded-sm shadow-dense transition-all btn-press flex items-center justify-center relative overflow-hidden cursor-pointer ${
                      modAction === 'dismiss'
                        ? 'bg-brand-500 hover:bg-brand-600'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <i className="ph ph-circle-notch animate-spin text-lg mr-1.5"></i>
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <i className="ph-bold ph-check mr-1.5 text-lg"></i>
                        <span>Submit Decision</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
          </form>
        </div>
      )}

    </div>
  );
}
