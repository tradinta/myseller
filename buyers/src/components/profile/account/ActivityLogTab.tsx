'use client';

import React, { useState } from 'react';

export interface ActivityItem {
  id: string;
  title: string;
  timestamp: string; // "YYYY-MM-DD HH:MM:SS" or ISO
  device: string;
  ipAddress: string;
  icon: string;
  type: string; // 'success' | 'warning' | 'danger' | 'info'
}

const Skeleton = ({ className }: { className?: string }) => (
  <div className={`animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-[#1F2320] dark:via-[#2F3531] dark:to-[#1F2320] rounded-xs ${className || 'h-4 w-24'}`} />
);

interface ActivityLogTabProps {
  activities: ActivityItem[];
  mfaEnabled?: boolean;
  passkeysCount?: number;
  isLoading?: boolean;
  isMfaLoading?: boolean;
  isPasskeysLoading?: boolean;
}

export default function ActivityLogTab({ 
  activities, 
  mfaEnabled = false, 
  passkeysCount = 0,
  isLoading = false,
  isMfaLoading = false,
  isPasskeysLoading = false
}: ActivityLogTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [eventType, setEventType] = useState('All');
  const [dateRange, setDateRange] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 5;

  // Extract date helper
  const parseActivityDate = (timestampStr: string): Date => {
    return new Date(timestampStr.replace(' ', 'T'));
  };

  // Helper to map country flag based on location
  const getCountryCode = (ipAddressStr: string) => {
    const lower = ipAddressStr.toLowerCase();
    if (lower.includes('kenya') || lower.includes(', ke')) return 'ke';
    if (lower.includes('netherlands') || lower.includes(', nl')) return 'nl';
    if (lower.includes('russia') || lower.includes(', ru')) return 'ru';
    if (lower.includes('united states') || lower.includes(', us')) return 'us';
    if (lower.includes('united kingdom') || lower.includes(', gb')) return 'gb';
    if (lower.includes('germany') || lower.includes(', de')) return 'de';
    return 'ke'; // Default to Kenya since it's the home country for myseller.co.ke
  };

  // Calculate stats
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const activitiesLast7Days = activities.filter(act => parseActivityDate(act.timestamp) >= sevenDaysAgo);
  const blockedLoginsCount = activities.filter(act => 
    act.title.toLowerCase().includes('failed') || 
    act.title.toLowerCase().includes('blocked') || 
    act.title.toLowerCase().includes('suspicious') ||
    act.type === 'danger'
  ).length;

  // Generate bar heights for the last 7 days chart
  const getBarHeights = () => {
    const counts = Array(7).fill(0);
    activitiesLast7Days.forEach(act => {
      const diffTime = Math.abs(now.getTime() - parseActivityDate(act.timestamp).getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays < 7) {
        counts[6 - diffDays]++; // 6 is today, 0 is 6 days ago
      }
    });

    const maxCount = Math.max(...counts, 1);
    return counts.map(c => ({
      count: c,
      heightPercent: Math.max(15, Math.min(100, (c / maxCount) * 100))
    }));
  };

  const chartBars = getBarHeights();

  // Filter activities
  const filteredActivities = activities.filter(item => {
    // 1. Search term match
    const query = searchTerm.toLowerCase();
    const matchesSearch = 
      item.title.toLowerCase().includes(query) ||
      item.device.toLowerCase().includes(query) ||
      item.ipAddress.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    // 2. Event type match
    if (eventType !== 'All') {
      const titleLower = item.title.toLowerCase();
      if (eventType === 'Logins') {
        const isLogin = titleLower.includes('login') || titleLower.includes('logged');
        if (!isLogin) return false;
      } else if (eventType === 'Settings') {
        const isSettings = 
          titleLower.includes('password') || 
          titleLower.includes('email') || 
          titleLower.includes('mfa') || 
          titleLower.includes('two-factor') || 
          titleLower.includes('passkey') || 
          titleLower.includes('profile') || 
          titleLower.includes('rule');
        if (!isSettings) return false;
      } else if (eventType === 'Failed') {
        const isFailed = titleLower.includes('failed') || titleLower.includes('blocked') || item.type === 'danger' || item.type === 'warning';
        if (!isFailed) return false;
      }
    }

    // 3. Date range match
    if (dateRange !== 'All') {
      const itemDate = parseActivityDate(item.timestamp);
      if (dateRange === 'Last 7 Days') {
        if (itemDate < sevenDaysAgo) return false;
      } else if (dateRange === 'Last 30 Days') {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        if (itemDate < thirtyDaysAgo) return false;
      }
    }

    return true;
  });

  // Paginated activities
  const totalPages = Math.ceil(filteredActivities.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedActivities = filteredActivities.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Helper to format date label
  const formatTimeLabel = (timestampStr: string) => {
    try {
      const date = parseActivityDate(timestampStr);
      const isToday = date.toDateString() === now.toDateString();
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      if (isToday) {
        return { date: 'Today', time: timeStr };
      }
      return { date: date.toISOString().split('T')[0], time: timeStr };
    } catch {
      return { date: 'Recent', time: '' };
    }
  };

  const handleDownloadReport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activities, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `myseller_security_report_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Activity Summary Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Stat 1 */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense dark:shadow-dense-dark flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Activity Last 7 Days</span>
            <i className="ph ph-activity text-brand-500 text-base"></i>
          </div>
          <div className="flex items-end justify-between flex-1">
            {isLoading ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none">
                {activitiesLast7Days.length}
              </span>
            )}
            
            {/* Mini CSS Bar Chart */}
            <div className="flex items-end space-x-1 h-8 opacity-80">
              {isLoading ? (
                [1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <Skeleton key={n} className="w-1.5 h-6 rounded-t-xs" />
                ))
              ) : (
                chartBars.map((bar, idx) => (
                  <div 
                    key={idx}
                    title={`${bar.count} events`}
                    className={`w-1.5 rounded-t-xs transition-all duration-300 ${
                      idx === 6 ? 'bg-brand-500 dark:bg-brand-400' : 'bg-gray-200 dark:bg-dark-border'
                    }`}
                    style={{ height: `${bar.heightPercent}%` }}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense dark:shadow-dense-dark flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Blocked / Warnings</span>
            <i className="ph ph-shield-warning text-amber-500 text-base"></i>
          </div>
          <div className="flex items-baseline space-x-2">
            {isLoading ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <>
                <span className="text-3xl font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none">
                  {blockedLoginsCount}
                </span>
                {blockedLoginsCount > 0 && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 rounded-xs uppercase tracking-wider">
                    Action Required
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-sm shadow-dense dark:shadow-dense-dark flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Active Security Rules</span>
            <i className="ph ph-sliders text-ink-muted dark:text-gray-500 text-base"></i>
          </div>
          <div className="flex flex-col space-y-1.5">
            {isMfaLoading || isPasskeysLoading ? (
              <div className="flex items-center space-x-2">
                <Skeleton className="w-1.5 h-1.5 rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            ) : (!mfaEnabled && passkeysCount === 0) ? (
              <span className="text-[11px] text-ink-muted dark:text-gray-500 italic">No active rules</span>
            ) : (
              <>
                {mfaEnabled && (
                  <div className="flex items-center space-x-2 animate-fadeIn">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
                    <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200">Require 2FA</span>
                  </div>
                )}
                {passkeysCount > 0 && (
                  <div className="flex items-center space-x-2 animate-fadeIn">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
                    <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200">Passkey Biometrics</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Dense Filter & Control Bar */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-2 rounded-sm shadow-dense dark:shadow-dense-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto">
          {/* Date Range Selector */}
          <div className="relative shrink-0">
            <select 
              value={dateRange}
              onChange={(e) => { setDateRange(e.target.value); setCurrentPage(1); }}
              className="appearance-none flex items-center pl-3 pr-8 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors cursor-pointer"
            >
              <option value="All">All Time</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
            </select>
            <i className="ph ph-caret-down absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none text-xs"></i>
          </div>
          
          {/* Event Type Selector */}
          <div className="relative shrink-0">
            <select 
              value={eventType}
              onChange={(e) => { setEventType(e.target.value); setCurrentPage(1); }}
              className="appearance-none flex items-center pl-3 pr-8 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-colors cursor-pointer"
            >
              <option value="All">All Activity</option>
              <option value="Logins">Logins</option>
              <option value="Settings">Settings Changed</option>
              <option value="Failed">Failed / Warnings</option>
            </select>
            <i className="ph ph-caret-down absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none text-xs"></i>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 shrink-0">
          <div className="relative">
            <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
            <input 
              type="text" 
              placeholder="Search IP, device or title..." 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-40 sm:w-48 pl-7 pr-3 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all placeholder:text-ink-muted"
            />
          </div>
          <button 
            onClick={handleDownloadReport}
            className="flex items-center px-2.5 py-1.5 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] font-semibold text-ink-dark dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press" 
            title="Download JSON Report"
          >
            <i className="ph ph-download-simple"></i>
          </button>
        </div>
      </div>

      {/* Activity List */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense dark:shadow-dense-dark overflow-hidden">
        
        {/* Ledger Header */}
        <div className="px-4 py-2 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B] flex items-center justify-between hidden sm:flex">
          <div className="w-32 shrink-0"><span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Date & Time</span></div>
          <div className="flex-1"><span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Activity</span></div>
          <div className="w-48 shrink-0"><span className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Device & Location</span></div>
        </div>

        {/* Ledger Rows */}
        <div className="divide-y divide-gray-100 dark:divide-[#1F2320]">
          {isLoading ? (
            [1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4">
                {/* Time */}
                <div className="flex flex-col shrink-0 sm:w-32 space-y-1.5">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-2.5 w-12" />
                </div>
                {/* Event Detail */}
                <div className="flex items-center flex-1 space-x-3">
                  <div className="w-8 h-8 rounded-xs bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center shrink-0">
                    <Skeleton className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col space-y-1.5 flex-1">
                    <div className="flex items-center space-x-2">
                      <Skeleton className="h-3.5 w-40" />
                      <Skeleton className="h-3 w-10" />
                    </div>
                    <Skeleton className="h-3 w-72" />
                  </div>
                </div>
                {/* Location */}
                <div className="flex flex-col shrink-0 sm:w-48 space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
            ))
          ) : paginatedActivities.length > 0 ? (
            paginatedActivities.map((item) => {
              const { date, time } = formatTimeLabel(item.timestamp);
              const isWarningOrDanger = 
                item.type === 'warning' || 
                item.type === 'danger' || 
                item.title.toLowerCase().includes('failed') || 
                item.title.toLowerCase().includes('suspicious');

              const isRevokeOrDisable = 
                item.title.toLowerCase().includes('revoke') || 
                item.title.toLowerCase().includes('deactivate') || 
                item.title.toLowerCase().includes('disable') || 
                item.title.toLowerCase().includes('delete');

              return (
                <div 
                  key={item.id} 
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between p-4 transition-colors gap-4 cursor-pointer relative ${
                    isWarningOrDanger 
                      ? 'hover:bg-red-50/30 dark:hover:bg-red-900/5' 
                      : 'hover:bg-[#FDFCFB] dark:hover:bg-[#1D211E]'
                  }`}
                >
                  {/* Time */}
                  <div className="flex flex-col shrink-0 sm:w-32">
                    <span className="text-[12px] font-mono text-ink-dark dark:text-gray-200">{date}</span>
                    <span className={`text-[10px] font-mono ${isWarningOrDanger ? 'text-red-500' : 'text-ink-muted dark:text-gray-500'}`}>{time}</span>
                  </div>

                  {/* Event Detail */}
                  <div className="flex items-start sm:items-center flex-1 min-w-0 space-x-3">
                    <div className={`w-8 h-8 rounded-xs border flex items-center justify-center shrink-0 ${
                      isWarningOrDanger 
                        ? 'border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400' 
                        : isRevokeOrDisable
                        ? 'border-amber-200 dark:border-amber-900/30 bg-amber-50 dark:bg-amber-900/10 text-amber-600 dark:text-amber-500'
                        : 'border-brand-200 dark:border-brand-500/30 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400'
                    }`}>
                      <i className={`ph-fill ${item.icon || 'ph-gear'} text-sm`}></i>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className={`text-[13px] font-medium truncate ${
                          isWarningOrDanger 
                            ? 'text-red-600 dark:text-red-400' 
                            : 'text-ink-dark dark:text-gray-100'
                        }`}>
                          {item.title}
                        </span>
                        {isWarningOrDanger && (
                          <span className="shrink-0 flex items-center text-[9px] font-bold uppercase tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-1.5 py-0.5 rounded-xs border border-red-200 dark:border-red-900/30">
                            Warning
                          </span>
                        )}
                        {item.title.toLowerCase().includes('2fa') && !isWarningOrDanger && (
                          <span className="shrink-0 flex items-center text-[9px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded-xs border border-brand-200 dark:border-brand-500/20">
                            MFA
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-ink-muted dark:text-gray-500 truncate mt-0.5">
                        {item.title.toLowerCase().includes('login') 
                          ? 'Authentication request verified via matching credentials.' 
                          : item.title.toLowerCase().includes('mfa') 
                          ? 'Verification check performed on the requested security channel.' 
                          : 'Configuration or access token successfully updated.'}
                      </span>
                    </div>
                  </div>

                  {/* Location & Quick Action */}
                  <div className="flex flex-col sm:items-start shrink-0 sm:w-48 bg-surface-bg dark:bg-[#121413] sm:bg-transparent sm:dark:bg-transparent p-2 sm:p-0 rounded-xs border border-gray-100 dark:border-[#1F2320] sm:border-none relative">
                    <div className="flex items-center space-x-1.5 text-[11px] text-ink-dark dark:text-gray-300">
                      <i className="ph-fill ph-device-mobile text-ink-muted"></i>
                      <span className="truncate max-w-[150px]">{item.device}</span>
                    </div>
                    <div className="flex items-center space-x-1.5 mt-1">
                      <img 
                        src={`https://flagcdn.com/w20/${getCountryCode(item.ipAddress)}.png`} 
                        alt="Flag" 
                        className="w-3.5 h-auto rounded-xs opacity-80 border border-gray-200 dark:border-dark-border"
                      />
                      <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 truncate max-w-[150px]">
                        {item.ipAddress}
                      </span>
                    </div>

                    {/* Quick actions that appear on hover */}
                    {isWarningOrDanger && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 bg-white dark:bg-dark-card pl-2 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center shadow-[-10px_0_10px_rgba(255,255,255,1)] dark:shadow-[-10px_0_10px_rgba(22,25,23,1)]">
                        <a 
                          href="/profile/account/security"
                          className="bg-red-500 hover:bg-red-600 text-white text-[10px] font-semibold px-2.5 py-1.5 rounded-xs shadow-sm btn-press transition-colors"
                        >
                          Secure Account
                        </a>
                      </div>
                    )}
                  </div>
                  <i className="ph ph-caret-down absolute right-4 top-1/2 -translate-y-1/2 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block"></i>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border flex items-center justify-center mx-auto text-ink-muted">
                <i className="ph ph-clipboard-text text-xl"></i>
              </div>
              <div>
                <p className="text-[12px] font-bold text-ink-dark dark:text-gray-300">No matching activities found</p>
                <p className="text-[11px] text-ink-muted dark:text-gray-500">Try modifying your search query or filters.</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Pagination Footer */}
        <div className="p-3 border-t border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B] flex items-center justify-between">
          <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
            Showing <span className="font-semibold text-ink-dark dark:text-gray-200">{filteredActivities.length > 0 ? startIndex + 1 : 0}–{Math.min(startIndex + itemsPerPage, filteredActivities.length)}</span> of <span className="font-semibold text-ink-dark dark:text-gray-200">{filteredActivities.length}</span> Events
          </p>
          <div className="flex items-center space-x-1">
            <button 
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-xs disabled:opacity-50 transition-colors shadow-sm bg-white dark:bg-dark-card hover:bg-gray-50 dark:hover:bg-dark-hover"
            >
              <i className="ph ph-caret-left text-xs"></i>
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button 
                key={idx}
                onClick={() => handlePageChange(idx + 1)}
                className={`w-7 h-7 flex items-center justify-center border rounded-xs font-mono text-[11px] font-medium shadow-sm transition-colors ${
                  currentPage === idx + 1 
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400'
                    : 'border-transparent hover:border-gray-200 dark:hover:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 bg-white dark:bg-dark-card'
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button 
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-xs disabled:opacity-50 transition-colors shadow-sm bg-white dark:bg-dark-card hover:bg-gray-50 dark:hover:bg-dark-hover"
            >
              <i className="ph ph-caret-right text-xs"></i>
            </button>
          </div>
        </div>

      </div>

      {/* Footer Context Note */}
      <div className="flex items-start space-x-2.5 p-3 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm mt-6">
        <i className="ph ph-info mt-0.5 text-ink-muted dark:text-gray-500 text-base"></i>
        <p className="text-[11px] text-ink-muted dark:text-gray-500 leading-relaxed">
          Security logs are kept for <span className="font-semibold text-ink-dark dark:text-gray-300">90 days</span>. If you see activity you don't recognize, you should immediately <a href="/profile/account/security" className="text-brand-600 dark:text-brand-400 hover:underline font-semibold">sign out unknown devices</a> and change your password.
        </p>
      </div>
    </div>
  );
}
