'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { authClient } from '@/lib/auth-client';
import styles from './NotificationCenter.module.css';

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
  const { data: activeOrg } = authClient.useActiveOrganization();
  
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'All' | 'Unread' | 'Archived'>('All');
  
  // Realtime Toast State
  const [toast, setToast] = useState<Notification | null>(null);
  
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
  
  // 1. Fetch initial notifications
  const fetchNotifications = async () => {
    if (!session?.user) return;
    try {
      const url = new URL(`${API_URL}/notifications`);
      if (activeOrg?.id) {
        url.searchParams.append('organizationId', activeOrg.id);
      }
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
  }, [session?.user?.id, activeOrg?.id]);

  // 2. Initialize Realtime WebSocket Connection
  useEffect(() => {
    if (!session?.user) return;
    
    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    
    socketRef.current = socket;
    
    socket.on('connect', () => {
      console.log('WS: Notification Center connected.');
    });
    
    socket.on('notification:received', (newNotif: Notification) => {
      console.log('WS: Received notification:', newNotif);
      setNotifications(prev => [newNotif, ...prev]);
      playChime();
      
      // Trigger temporary Toast popup
      setToast(newNotif);
      setTimeout(() => {
        setToast(null);
      }, 5000);
    });
    
    return () => {
      socket.disconnect();
    };
  }, [session?.user?.id, activeOrg?.id]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute Unread count
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAllRead = async () => {
    if (!session?.user) return;
    try {
      const url = new URL(`${API_URL}/notifications/read-all`);
      if (activeOrg?.id) {
        url.searchParams.append('organizationId', activeOrg.id);
      }
      url.searchParams.append('userId', session.user.id);
      
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
      if (activeOrg?.id) {
        url.searchParams.append('organizationId', activeOrg.id);
      }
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

  // Helper to format time relative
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

  // Helper for notification type avatar
  const renderAvatar = (type: string) => {
    switch (type) {
      case 'purchase':
      case 'code_use':
        return <div className={`${styles.avatar} styles.avatarPurchase`}><i className="ph ph-shopping-bag"></i></div>;
      case 'rating':
        return <div className={`${styles.avatar} styles.avatarRating`}><i className="ph ph-star"></i></div>;
      case 'reply':
      case 'message':
        return <div className={styles.avatar}><i className="ph ph-chat-text"></i></div>;
      case 'invite_receive':
      case 'campaign_accept':
        return <div className={styles.avatar}><i className="ph ph-handshake"></i></div>;
      case 'order_status':
        return <div className={styles.avatar}><i className="ph ph-truck"></i></div>;
      default:
        return <div className={styles.avatar}><i className="ph ph-bell"></i></div>;
    }
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(n => {
    if (filter === 'Unread') return !n.isRead;
    return true;
  });

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Bell trigger button */}
      <button className={styles.bellBtn} onClick={() => setIsOpen(!isOpen)} aria-label="Notifications">
        <i className={`ph ph-bell ${styles.bellIcon}`}></i>
        {unreadCount > 0 && (
          <span className={styles.notifDot}>
            <span style={{ transform: 'scale(1)' }}>{unreadCount}</span>
          </span>
        )}
      </button>

      {/* Floating Dropdown Panel */}
      <div className={`${styles.dropdown} ${isOpen ? styles.dropdownActive : styles.dropdownHidden}`}>
        <div className={styles.header}>
          <span className={styles.title}>Notifications</span>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {unreadCount > 0 && (
              <button className={styles.actionBtn} onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
            {notifications.length > 0 && (
              <button className={styles.actionBtn} style={{ color: 'var(--text-muted)' }} onClick={handleClearAll}>
                Archive all
              </button>
            )}
          </div>
        </div>

        {/* Tab filters */}
        <div className={styles.filters}>
          <button 
            className={`${styles.filterTab} ${filter === 'All' ? styles.filterTabActive : ''}`}
            onClick={() => setFilter('All')}
          >
            All
          </button>
          <button 
            className={`${styles.filterTab} ${filter === 'Unread' ? styles.filterTabActive : ''}`}
            onClick={() => setFilter('Unread')}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Notification list */}
        <div className={styles.list}>
          {filteredNotifications.length === 0 ? (
            <div className={styles.emptyState}>
              <i className={`ph ph-bell-slash ${styles.emptyIcon}`}></i>
              <span>No notifications yet</span>
            </div>
          ) : (
            filteredNotifications.map(notif => (
              <div 
                key={notif.id} 
                className={`${styles.item} ${!notif.isRead ? styles.itemUnread : ''}`}
                onClick={() => handleMarkAsRead(notif.id)}
              >
                {renderAvatar(notif.type)}
                <div className={styles.content}>
                  <div className={styles.itemHeader}>
                    <span className={styles.itemTitle}>{notif.title}</span>
                    <span className={styles.time}>{formatTime(notif.createdAt)}</span>
                  </div>
                  <p className={styles.body}>{notif.body}</p>
                  
                  <div className={styles.actionsRow}>
                    {notif.actionUrl && (
                      <button className={styles.actionLinkBtn} onClick={() => handleActionClick(notif)}>
                        {notif.actionLabel || 'View Detail'}
                      </button>
                    )}
                    <button className={styles.archiveBtn} onClick={(e) => handleArchive(notif.id, e)}>
                      Archive
                    </button>
                  </div>
                </div>
                {!notif.isRead && <span className={styles.unreadDot}></span>}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Realtime banner alert Toast */}
      {toast && (
        <div className={styles.toast} onClick={() => { setToast(null); router.push(toast.actionUrl || '#'); }}>
          {renderAvatar(toast.type)}
          <div style={{ flexGrow: 1 }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '2px' }}>
              {toast.title}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
              {toast.body}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
