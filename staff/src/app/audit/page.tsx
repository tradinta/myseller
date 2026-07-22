'use client';

import React, { useState, useEffect } from 'react';

interface AuditLogItem {
  id: string;
  title: string;
  device: string;
  ipAddress: string;
  type: string;
  icon: string;
  createdAt: string;
  userName: string;
  userEmail: string;
  userRole: string;
}

export default function SecurityAuditPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;
      const res = await fetch(`${cleanUrl}/marketing/audit-logs`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {
      console.error('Failed to fetch security audit logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.ipAddress.includes(searchTerm);
    const matchesType = typeFilter === 'all' || log.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-gray-200 dark:border-dark-border gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <i className="ph ph-shield-check text-brand-500 text-lg"></i>
            <span className="text-[11px] font-mono uppercase tracking-widest text-brand-500 font-bold">Audit Trail</span>
          </div>
          <h1 className="text-2xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Security Audit Log</h1>
          <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">
            Immutable log of all administrative actions, campaign status updates, banner changes, and security events.
          </p>
        </div>

        <button 
          onClick={fetchLogs}
          className="flex items-center space-x-2 px-3 py-2 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 text-xs font-semibold rounded-xs hover:border-brand-500 transition-colors w-fit shadow-sm"
        >
          <i className="ph ph-arrows-clockwise"></i>
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
        <div className="relative w-full md:w-80">
          <i className="ph ph-magnifying-glass absolute left-3 top-2.5 text-ink-muted text-sm"></i>
          <input
            type="text"
            placeholder="Search action, user, or IP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <span className="text-xs text-ink-muted dark:text-gray-400">Filter Event:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="py-2 px-3 text-xs bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs text-ink-dark dark:text-gray-100 outline-none focus:border-brand-500"
          >
            <option value="all">All Events</option>
            <option value="info">Info / Standard</option>
            <option value="warning">Warnings</option>
            <option value="critical">Critical Actions</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-xs overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-ink-muted">
            <i className="ph ph-spinner animate-spin text-2xl text-brand-500 mb-2"></i>
            <p className="text-xs font-mono">Loading security audit records...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-ink-muted">
            <i className="ph ph-shield-slash text-3xl mb-2"></i>
            <p className="text-sm font-medium text-ink-dark dark:text-gray-300">No audit logs matching query</p>
            <p className="text-xs text-ink-muted dark:text-gray-500 mt-1">Actions performed by staff members will automatically record here.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-black/20 border-b border-gray-200 dark:border-dark-border text-[10px] uppercase font-mono tracking-wider text-ink-muted dark:text-gray-400">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Device & IP</th>
                <th className="py-3 px-4 text-right">Event Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-dark-border/50 text-xs">
              {filteredLogs.map(log => {
                const dateStr = new Date(log.createdAt).toLocaleString();
                const isWarning = log.type === 'warning';
                const isCritical = log.type === 'critical';

                return (
                  <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-black/10 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted dark:text-gray-400">
                      {dateStr}
                    </td>
                    <td className="py-3 px-4 font-medium text-ink-dark dark:text-gray-200">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center text-[10px] font-bold">
                          {log.userName.charAt(0)}
                        </div>
                        <div>
                          <span>{log.userName}</span>
                          <span className="block text-[10px] font-mono text-ink-muted dark:text-gray-500">{log.userEmail}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-ink-dark dark:text-gray-200 font-medium">
                      <div className="flex items-center space-x-2">
                        <i className={`ph ${log.icon || 'ph-shield-check'} ${isCritical ? 'text-red-500' : isWarning ? 'text-amber-500' : 'text-brand-500'}`}></i>
                        <span>{log.title}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-ink-muted dark:text-gray-400">
                      <div>{log.device}</div>
                      <div className="text-[10px] text-gray-400">{log.ipAddress}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`px-2 py-0.5 text-[10px] font-bold font-mono uppercase rounded-xs border ${
                        isCritical
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-900/30'
                          : isWarning
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-900/30'
                          : 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-900/30'
                      }`}>
                        {log.type}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
