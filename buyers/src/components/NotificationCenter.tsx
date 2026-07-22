'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { authClient } from '@/lib/auth-client';
import { createPortal } from 'react-dom';

// Audio chime using Web Audio API
const playChime = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = audioCtx.currentTime;
    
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

interface Notification {
  id: string;
  title: string;
  body: string;
  type: string;
  actionUrl: string | null;
  actionLabel: string | null;
  isRead: boolean;
  createdAt: string;
  metadata?: any;
}

export default function NotificationCenter() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'All' | 'Unread'>('All');
  
  // Realtime Toast State
  const [toast, setToast] = useState<Notification | null>(null);
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  
  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };
  const API_URL = getApiUrl();
  
  const fetchNotifications = async () => {
    if (!session?.user) return;
    try {
      const url = new URL(`${API_URL}/notifications`);
      url.searchParams.append('userId', session.user.id);
      
      const res = await fetch(url.toString(), {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchNotifications();
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user) return;
    
    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    
    socketRef.current = socket;
    
    socket.on('connect', () => {
      console.log('WS: Buyer Notification Center connected.');
    });
    
    socket.on('notification:received', (newNotif: Notification) => {
      console.log('WS: Received buyer notification:', newNotif);
      setNotifications(prev => [newNotif, ...prev]);
      playChime();
      
      setToast(newNotif);
      setTimeout(() => {
        setToast(null);
      }, 5000);
    });
    
    return () => {
      socket.disconnect();
    };
  }, [session?.user?.id]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAllRead = async () => {
    if (!session?.user) return;
    try {
      const url = new URL(`${API_URL}/notifications/read-all`);
      url.searchParams.append('userId', session.user.id);
      
      const res = await fetch(url.toString(), {
        method: 'POST',
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
    } catch (e) {
      console.error('Failed to mark all as read:', e);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'POST',
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (e) {
      console.error('Failed to mark read:', e);
    }
  };

  const handleArchive = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`${API_URL}/notifications/${id}/archive`, {
        method: 'POST',
      });
      if (res.ok) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (e) {
      console.error('Failed to archive notification:', e);
    }
  };

  const handleClearAll = async () => {
    if (!session?.user) return;
    try {
      const url = new URL(`${API_URL}/notifications/archive-all`);
      url.searchParams.append('userId', session.user.id);
      
      const res = await fetch(url.toString(), {
        method: 'POST',
      });
      if (res.ok) {
        setNotifications([]);
      }
    } catch (e) {
      console.error('Failed to clear notifications:', e);
    }
  };

  const handleActionClick = (notif: Notification) => {
    handleMarkAsRead(notif.id);
    setIsOpen(false);
    if (notif.actionUrl) {
      router.push(notif.actionUrl);
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case 'purchase':
      case 'code_use':
        return <i className="ph ph-shopping-bag text-emerald-600 dark:text-emerald-400"></i>;
      case 'rating':
        return <i className="ph ph-star text-amber-500"></i>;
      case 'reply':
      case 'message':
        return <i className="ph ph-chat-text text-blue-500"></i>;
      case 'invite_receive':
      case 'campaign_accept':
        return <i className="ph ph-handshake text-purple-500"></i>;
      case 'order_status':
        return <i className="ph ph-truck text-indigo-500"></i>;
      default:
        return <i className="ph ph-bell text-gray-500"></i>;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'Unread') return !n.isRead;
    return true;
  });

  if (!session) return null;

  return (
    <div className="relative inline-block" ref={containerRef}>
      {/* Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="relative text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-100 transition-colors flex items-center btn-press"
        aria-label="Notifications"
      >
        <i className="ph ph-bell text-lg"></i>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-[3px] bg-brand-500 text-white text-[8px] font-bold flex items-center justify-center rounded-full border border-white dark:border-dark-bg shadow-sm">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Card */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 bg-white/90 dark:bg-dark-bg/95 border border-gray-200 dark:border-dark-border rounded-sm shadow-xl backdrop-blur-md z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between p-3 bg-gray-50/50 dark:bg-white/[0.02] border-b border-gray-200 dark:border-dark-border">
            <span className="text-[12px] font-bold text-ink-dark dark:text-gray-200">Notifications</span>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllRead} 
                  className="text-[10px] font-semibold text-brand-500 hover:text-brand-600"
                >
                  Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button 
                  onClick={handleClearAll} 
                  className="text-[10px] font-semibold text-ink-muted hover:text-red-500"
                >
                  Archive all
                </button>
              )}
            </div>
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 px-3 py-1.5 border-b border-gray-200 dark:border-dark-border">
            <button 
              onClick={() => setFilter('All')} 
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-sm transition-colors ${filter === 'All' ? 'bg-brand-500 text-white' : 'text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover'}`}
            >
              All
            </button>
            <button 
              onClick={() => setFilter('Unread')} 
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-sm transition-colors ${filter === 'Unread' ? 'bg-brand-500 text-white' : 'text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover'}`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* List */}
          <div className="max-h-[320px] overflow-y-auto divide-y divide-gray-100 dark:divide-dark-border">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-ink-muted">
                <i className="ph ph-bell-slash text-2xl mb-1 text-gray-300 dark:text-gray-700"></i>
                <span className="text-[11px]">No notifications</span>
              </div>
            ) : (
              filteredNotifications.map(notif => (
                <div 
                  key={notif.id} 
                  className={`p-3 flex gap-2.5 relative hover:bg-gray-50/50 dark:hover:bg-dark-hover/30 transition-colors ${!notif.isRead ? 'bg-brand-500/[0.02]' : ''}`}
                >
                  {/* Icon avatar */}
                  <div className="w-7 h-7 rounded-sm bg-gray-100 dark:bg-dark-hover flex items-center justify-center flex-shrink-0 text-sm">
                    {renderIcon(notif.type)}
                  </div>

                  {/* Body info */}
                  <div className="flex-grow min-w-0">
                    <div className="flex items-baseline justify-between mb-0.5">
                      <span className="text-[11px] font-bold text-ink-dark dark:text-gray-200 truncate pr-2">
                        {notif.title}
                      </span>
                      <span className="text-[9px] text-ink-muted dark:text-gray-500 flex-shrink-0">
                        {formatTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-[10px] text-ink-base dark:text-gray-400 leading-normal mb-1.5 break-words">
                      {notif.body}
                    </p>

                    <div className="flex items-center gap-1.5">
                      {notif.actionUrl && (
                        <button 
                          onClick={() => handleActionClick(notif)} 
                          className="text-[9px] font-bold text-white bg-brand-500 hover:bg-brand-600 px-2 py-0.5 rounded-sm"
                        >
                          {notif.actionLabel || 'View'}
                        </button>
                      )}
                      <button 
                        onClick={(e) => handleArchive(notif.id, e)} 
                        className="text-[9px] font-medium text-ink-muted hover:text-red-500 border border-gray-200 dark:border-dark-border hover:border-red-200 px-1.5 py-0.5 rounded-sm"
                      >
                        Archive
                      </button>
                    </div>
                  </div>

                  {!notif.isRead && (
                    <span className="absolute top-3.5 right-3 w-1.5 h-1.5 bg-brand-500 rounded-full"></span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Slide-in toast alert */}
      {mounted && toast && createPortal(
        <div 
          onClick={() => { setToast(null); router.push(toast.actionUrl || '#'); }}
          className="fixed bottom-4 right-4 w-72 bg-white/95 dark:bg-[#1A1D1B]/95 border border-gray-200 dark:border-dark-border rounded-sm shadow-xl p-3 flex gap-2.5 items-center z-[9999] cursor-pointer animate-in slide-in-from-bottom-8 fade-in duration-300"
        >
          <div className="w-8 h-8 rounded-sm bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-500 text-base flex-shrink-0">
            {renderIcon(toast.type)}
          </div>
          <div className="min-w-0 flex-grow">
            <div className="text-[11px] font-bold text-ink-dark dark:text-gray-100 truncate mb-0.5">
              {toast.title}
            </div>
            <div className="text-[10px] text-ink-base dark:text-gray-400 line-clamp-2">
              {toast.body}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
