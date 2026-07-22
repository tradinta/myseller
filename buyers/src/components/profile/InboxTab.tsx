'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { io, Socket } from 'socket.io-client';
import { authClient } from '@/lib/auth-client';

interface Message {
  id: string;
  senderId: string;
  senderType: 'BUYER' | 'SELLER';
  content: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  status: 'SENT' | 'DELIVERED' | 'READ';
  createdAt: string;
}

interface InboxTabProps {
  activeConversationId?: string;
}

export default function InboxTab({ activeConversationId }: InboxTabProps) {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [conversations, setConversations] = useState<any[]>([]);
  const [isLoadingConvs, setIsLoadingConvs] = useState(true);
  const [filter, setFilter] = useState('All');
  const [hoveredStars, setHoveredStars] = useState(0);

  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsTotal, setReviewsTotal] = useState(0);
  const [reviewsPages, setReviewsPages] = useState(1);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  const [alerts, setAlerts] = useState<any[]>([]);
  const [alertsPage, setAlertsPage] = useState(1);
  const [alertsTotal, setAlertsTotal] = useState(0);
  const [alertsPages, setAlertsPages] = useState(1);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [alertReadFilter, setAlertReadFilter] = useState('all');

  // Active chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [opponentTyping, setOpponentTyping] = useState(false);
  const [sellerPresence, setSellerPresence] = useState<{ isOnline: boolean; lastSeen: string } | null>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  
  const socketRef = useRef<Socket | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasInitialScrolled = useRef(false);

  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };
  const API_URL = getApiUrl();

  const scrollToBottom = (behavior: 'smooth' | 'auto' = 'smooth') => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  const formatSidebarDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
    const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (itemDate.getTime() === startOfToday.getTime()) {
      return timeStr;
    } else if (itemDate.getTime() === startOfYesterday.getTime()) {
      return `Yesterday, ${timeStr}`;
    } else {
      const datePart = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `${datePart}, ${timeStr}`;
    }
  };

  // Reset scroll state on active subtab change
  useEffect(() => {
    hasInitialScrolled.current = false;
  }, [activeConversationId]);

  // Scroll to bottom only on initial load
  useEffect(() => {
    if (!isLoadingMessages && messages.length > 0 && !hasInitialScrolled.current) {
      scrollToBottom('auto');
      hasInitialScrolled.current = true;
    }
  }, [messages, isLoadingMessages]);

  // 1. Fetch conversations list
  const fetchConversations = async () => {
    if (!userId) return;
    try {
      const res = await fetch(`${API_URL}/chat/conversations`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    } finally {
      setIsLoadingConvs(false);
    }
  };

  // 1.5 Fetch user reviews
  const fetchReviews = async (pageVal = reviewsPage) => {
    if (!userId) return;
    setIsLoadingReviews(true);
    try {
      const res = await fetch(`${API_URL}/products/reviews/user?userId=${userId}&page=${pageVal}&limit=5`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(data.items || []);
        setReviewsTotal(data.total || 0);
        setReviewsPages(data.pages || 1);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  // 1.6 Fetch user alerts (notifications)
  const fetchAlerts = async (pageVal = alertsPage, statusVal = alertReadFilter) => {
    if (!userId) return;
    setIsLoadingAlerts(true);
    try {
      let url = `${API_URL}/notifications?userId=${userId}&filter=Alerts&page=${pageVal}&limit=5`;
      if (statusVal !== 'all') {
        url += `&status=${statusVal}`;
      }
      const res = await fetch(url, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.items || []);
        setAlertsTotal(data.total || 0);
        setAlertsPages(data.pages || 1);
      }
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    } finally {
      setIsLoadingAlerts(false);
    }
  };

  // 1.7 Actions on Alerts
  const markAlertAsRead = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        fetchAlerts();
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const archiveAlert = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/notifications/${id}/archive`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        fetchAlerts();
      }
    } catch (err) {
      console.error('Failed to archive notification:', err);
    }
  };

  const markAllAlertsRead = async () => {
    try {
      const res = await fetch(`${API_URL}/notifications/read-all?userId=${userId}`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        fetchAlerts();
      }
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const clearAllAlerts = async () => {
    try {
      const res = await fetch(`${API_URL}/notifications/clear?userId=${userId}`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        fetchAlerts();
      }
    } catch (err) {
      console.error('Failed to clear alerts:', err);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchConversations();
    }
  }, [userId]);

  useEffect(() => {
    if (userId && (filter === 'All' || filter === 'Reviews')) {
      fetchReviews(reviewsPage);
    }
  }, [userId, reviewsPage, filter]);

  useEffect(() => {
    if (userId && (filter === 'All' || filter === 'Alerts')) {
      fetchAlerts(alertsPage, alertReadFilter);
    }
  }, [userId, alertsPage, filter, alertReadFilter]);

  const activeConv = conversations.find(c => c.id === activeConversationId);

  // 2. Fetch messages & presence when activeConversationId is selected
  useEffect(() => {
    if (!activeConversationId || !userId) return;

    async function loadMessages() {
      setIsLoadingMessages(true);
      try {
        // Load messages
        const msgRes = await fetch(`${API_URL}/chat/conversations/${activeConversationId}/messages`, {
          credentials: 'include',
        });
        if (msgRes.ok) {
          const msgs = await msgRes.json();
          setMessages(msgs);
        }

        // Mark as read
        await fetch(`${API_URL}/chat/conversations/${activeConversationId}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'BUYER' }),
          credentials: 'include',
        });
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setIsLoadingMessages(false);
      }
    }

    loadMessages();
  }, [activeConversationId, userId]);

  // 3. Connect Socket.io for Realtime active chat
  useEffect(() => {
    if (!activeConversationId || !userId || !activeConv) return;

    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('chat:join', { conversationId: activeConversationId });
    });

    const handleIncomingMessage = (data: { message: Message; conversationId: string }) => {
      if (data.conversationId === activeConversationId) {
        setMessages(prev => {
          if (prev.some(m => m.id === data.message.id)) return prev;
          if (data.message.senderType === 'BUYER') {
            const tempIndex = prev.findIndex(m => 
              m.id.startsWith('temp-') && 
              (
                (m.content && m.content === data.message.content) || 
                (m.fileUrl && m.fileUrl === data.message.fileUrl)
              )
            );
            if (tempIndex !== -1) {
              const updated = [...prev];
              updated[tempIndex] = data.message;
              return updated;
            }
          }
          return [...prev, data.message];
        });
        setTimeout(scrollToBottom, 50);

        if (data.message.senderType === 'SELLER') {
          fetch(`${API_URL}/chat/conversations/${activeConversationId}/read`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'BUYER' }),
            credentials: 'include',
          });
        }
      }
    };

    socket.on('chat:message', handleIncomingMessage);
    socket.on('chat:message_received', handleIncomingMessage);

    socket.on('chat:status_update', (data: { conversationId: string; status: 'READ' }) => {
      if (data.conversationId === activeConversationId) {
        setMessages(prev => prev.map(m => m.senderType === 'BUYER' ? { ...m, status: 'READ' } : m));
      }
    });

    socket.on('chat:typing', (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (data.conversationId === activeConversationId && data.userId !== userId) {
        setOpponentTyping(data.isTyping);
        setTimeout(scrollToBottom, 50);
      }
    });

    const fetchSellerPresence = async () => {
      if (!activeConv.organizationId) return;
      try {
        const res = await fetch(`${API_URL}/chat/presence/org/${activeConv.organizationId}`, {
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          setSellerPresence(data);
        }
      } catch (err) {
        console.error('Failed to fetch seller presence:', err);
      }
    };

    fetchSellerPresence();

    socket.on('presence:status', () => {
      fetchSellerPresence();
    });

    return () => {
      socket.disconnect();
    };
  }, [activeConversationId, userId, activeConv?.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);

    if (!socketRef.current || !activeConversationId) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('chat:typing', { conversationId: activeConversationId, isTyping: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('chat:typing', { conversationId: activeConversationId, isTyping: false });
    }, 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setFilePreview(URL.createObjectURL(file));
    } else {
      setFilePreview(null);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() && !selectedFile) return;
    if (!activeConversationId || !userId) return;

    const content = inputText.trim();
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: tempId,
      senderId: userId,
      senderType: 'BUYER',
      content: content || null,
      fileUrl: filePreview || (selectedFile ? URL.createObjectURL(selectedFile) : null),
      fileName: selectedFile?.name || null,
      fileType: selectedFile?.type || null,
      fileSize: selectedFile?.size || null,
      status: 'SENT',
      createdAt: new Date().toISOString(),
    };

    // Optimistically update
    setMessages(prev => [...prev, optimisticMessage]);
    setTimeout(scrollToBottom, 50);

    setInputText('');
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socketRef.current?.emit('chat:typing', { conversationId: activeConversationId, isTyping: false });

    try {
      let uploadedUrl = null;
      if (selectedFile) {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', selectedFile);

        const uploadRes = await fetch(`${API_URL}/upload?folder=chat`, {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });
        if (!uploadRes.ok) throw new Error('File upload failed');
        const uploadData = await uploadRes.json();
        uploadedUrl = uploadData.url;
        setIsUploading(false);
      }

      const res = await fetch(`${API_URL}/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConversationId,
          content: content || null,
          fileUrl: uploadedUrl,
          fileName: selectedFile?.name || null,
          fileType: selectedFile?.type || null,
          fileSize: selectedFile?.size || null,
          role: 'BUYER',
        }),
        credentials: 'include',
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? msg : m));
        setTimeout(scrollToBottom, 50);
        // Refresh conversations list to update preview
        fetchConversations();
      } else {
        setMessages(prev => prev.filter(m => m.id !== tempId));
      }
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setIsUploading(false);
    }
  };

  const formatMessageTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const formatSellerPresence = () => {
    if (!sellerPresence) return 'Offline';
    if (sellerPresence.isOnline) return 'Online';
    const date = new Date(sellerPresence.lastSeen);
    if (isNaN(date.getTime()) || date.getTime() === 0) return 'Offline';
    return `Last seen ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  // ----------------------------------------------------
  // RENDER OPTION 1: ACTIVE CHAT SCREEN
  // ----------------------------------------------------
  if (activeConversationId) {
    if (isLoadingMessages) {
      return (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm min-h-[300px]">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-brand-500 border-t-transparent mb-3"></div>
          <span className="text-[12px] text-ink-muted dark:text-gray-400">Loading conversation...</span>
        </div>
      );
    }

    if (!activeConv) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm text-center">
          <i className="ph ph-warning-circle text-3xl text-red-500 mb-2"></i>
          <h4 className="font-bold text-ink-dark dark:text-gray-200 mb-1">Conversation Not Found</h4>
          <p className="text-[12px] text-ink-muted dark:text-gray-500 mb-4">This chat thread does not exist or you do not have permission to view it.</p>
          <Link href="/profile/inbox" className="px-4 py-2 bg-brand-500 text-white rounded-sm text-[12px] font-semibold transition-colors">
            Back to Inbox
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-col bg-white dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border rounded-sm overflow-hidden h-[500px]">
        {/* Chat Header */}
        <div className="px-5 py-3 border-b border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/profile/inbox" className="text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-150 dark:hover:bg-dark-hover transition-colors shrink-0">
              <i className="ph-bold ph-arrow-left text-sm"></i>
            </Link>
            <div>
              <div className="font-bold text-[13px] text-ink-dark dark:text-gray-100 flex items-center gap-1.5">
                <span>{activeConv.organization?.name || 'Seller'}</span>
                <span className={`w-2 h-2 rounded-full ${sellerPresence?.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`}></span>
              </div>
              <div className="text-[10px] text-ink-muted dark:text-gray-500">{formatSellerPresence()}</div>
            </div>
          </div>
        </div>

        {/* Message Stream */}
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/50 dark:bg-[#131514]/30 font-sans">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-ink-muted dark:text-gray-500 py-12">
              <i className="ph ph-chats text-4xl mb-2 text-ink-muted/30"></i>
              <span className="text-[11px]">Send a message to start dealing.</span>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderType === 'BUYER';
              return (
                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-xl p-3 shadow-xs ${
                    isMine 
                      ? 'bg-brand-500 text-white rounded-br-none' 
                      : 'bg-[#F3F2EE] dark:bg-[#202522] text-ink-dark dark:text-gray-200 rounded-bl-none border border-gray-200/50 dark:border-dark-border/40'
                  }`}>
                    {msg.content && (
                      <div className="text-[12px] leading-relaxed break-words whitespace-pre-wrap">{msg.content}</div>
                    )}
                    {msg.fileUrl && (
                      msg.fileType?.startsWith('image/') ? (
                        <div className="mt-2 mb-1 overflow-hidden rounded-md cursor-pointer hover:opacity-95 transition-opacity max-w-[320px] border border-transparent">
                          <img 
                            src={msg.fileUrl} 
                            alt="Attachment" 
                            onClick={() => setLightboxImage(msg.fileUrl)}
                            className="w-full h-auto max-h-[240px] object-cover" 
                          />
                        </div>
                      ) : (
                        <div className="mt-1 flex items-center gap-2.5 bg-black/10 dark:bg-black/30 p-2 rounded-lg border border-white/5">
                          <div className="w-8 h-8 rounded-md bg-black/20 flex items-center justify-center text-sm shrink-0">
                            <i className="ph ph-file-text"></i>
                          </div>
                          <div className="min-w-0">
                            <a href={msg.fileUrl} target="_blank" rel="noreferrer" className="block text-[11px] font-medium underline truncate hover:text-brand-200">
                              {msg.fileName}
                            </a>
                            <span className="text-[9px] text-white/60 dark:text-gray-400/60 block mt-0.5">
                              {formatFileSize(msg.fileSize)}
                            </span>
                          </div>
                        </div>
                      )
                    )}
                    <div className="flex items-center justify-end gap-1.5 mt-1.5 text-[9px] opacity-70">
                      <span>{formatMessageTime(msg.createdAt)}</span>
                      {isMine && (
                        <span>
                          {msg.id.startsWith('temp-') ? (
                            <i className="ph ph-spinner animate-spin text-[10px]"></i>
                          ) : msg.status === 'READ' ? (
                            <i className="ph-bold ph-checks text-[11px] text-emerald-300"></i>
                          ) : msg.status === 'DELIVERED' ? (
                            <i className="ph ph-checks text-[11px]"></i>
                          ) : (
                            <i className="ph ph-check text-[11px]"></i>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {opponentTyping && (
            <div className="flex justify-start">
              <div className="bg-[#F3F2EE] dark:bg-[#202522] border border-gray-250/30 dark:border-dark-border/40 p-2.5 rounded-xl rounded-bl-none flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

        </div>

        {/* Selected File Preview */}
        {selectedFile && (
          <div className="px-5 py-2.5 border-t border-gray-200 dark:border-dark-border bg-gray-500/5 dark:bg-white/[0.02] flex items-center justify-between gap-3 animate-fadeIn duration-150">
            <div className="flex items-center gap-3 min-w-0">
              {filePreview ? (
                <div className="w-10 h-10 rounded-sm border border-gray-250 dark:border-dark-border overflow-hidden bg-black/10 shrink-0">
                  <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-sm border border-gray-250 dark:border-dark-border bg-gray-100 dark:bg-dark-card flex items-center justify-center text-lg text-ink-muted shrink-0">
                  <i className="ph ph-file-text"></i>
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-ink-dark dark:text-gray-250 truncate">{selectedFile.name}</div>
                <div className="text-[9px] text-ink-muted dark:text-gray-500">{formatFileSize(selectedFile.size)}</div>
              </div>
            </div>
            <button 
              type="button" 
              onClick={() => {
                setSelectedFile(null);
                setFilePreview(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="w-6 h-6 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center cursor-pointer transition-colors"
            >
              <i className="ph ph-trash text-xs"></i>
            </button>
          </div>
        )}

        {/* Input Composer */}
        <form onSubmit={handleSend} className="px-5 py-3 border-t border-gray-200 dark:border-dark-border bg-white dark:bg-[#1A1D1B] flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
          />
          
          <button 
            type="button" 
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-md bg-gray-50 dark:bg-[#161917] border border-gray-200 dark:border-dark-border flex items-center justify-center text-ink-muted hover:text-brand-500 dark:hover:text-brand-400 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
            title="Attach file"
          >
            {isUploading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-brand-500 border-t-transparent" />
            ) : (
              <i className="ph ph-paperclip text-base"></i>
            )}
          </button>

          <input 
            type="text" 
            value={inputText}
            onChange={handleInputChange}
            placeholder="Type your message..."
            className="flex-grow h-9 px-3 bg-gray-50 dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-md text-[12px] text-ink-dark dark:text-gray-100 placeholder-ink-muted/65 focus:outline-none focus:border-brand-500 transition-colors"
          />
          <button 
            type="submit" 
            disabled={!inputText.trim() && !selectedFile}
            className="w-9 h-9 rounded-md bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:hover:bg-brand-500 cursor-pointer shrink-0"
          >
            <i className="ph ph-paper-plane-right text-base"></i>
          </button>
        </form>
      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER OPTION 2: CONVERSATIONS LIST & PLAIN ALERTS/REVIEWS
  // ----------------------------------------------------
  return (
    <>
      <div className="flex justify-end mb-6">
        <div className="flex bg-white dark:bg-[#1A1D1B] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm">
          {['All', 'Messages', 'Reviews', 'Alerts'].map(f => (
            <button 
              key={f} 
              onClick={() => setFilter(f)} 
              className={`px-4 py-1.5 text-[12px] font-medium rounded-xs shadow-sm border transition-colors ${
                filter === f 
                  ? 'bg-surface-bg dark:bg-[#282D29] text-ink-dark dark:text-gray-200 border-gray-200 dark:border-transparent' 
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200 border-transparent bg-transparent shadow-none'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col space-y-4">
        {/* Real Message Cards */}
        {(filter === 'All' || filter === 'Messages') && (
          isLoadingConvs ? (
            <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
              Loading message threads...
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
              No conversations yet. Start a chat from a product page!
            </div>
          ) : (
            conversations.map((conv) => {
              const lastMsg = conv.messages?.[0];
              const previewText = lastMsg?.content || (lastMsg?.fileUrl ? 'Shared a file attachment' : 'No messages yet');
              const hasNew = lastMsg && lastMsg.senderType === 'SELLER' && lastMsg.status !== 'READ';
              
              return (
                <Link
                  key={conv.id}
                  href={`/profile/inbox/${conv.id}`}
                  className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all flex flex-col sm:flex-row gap-5 group cursor-pointer relative overflow-hidden"
                >
                  {hasNew && <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>}
                  <div className="w-10 h-10 rounded-xs bg-[#F3F2EE] dark:bg-[#121413] flex items-center justify-center border border-gray-100 dark:border-[#1F2320] shrink-0 text-ink-dark dark:text-gray-200 font-mono font-bold uppercase">
                    {conv.organization?.name?.substring(0, 2) || 'SE'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-semibold text-[14px] text-ink-dark dark:text-gray-100">{conv.organization?.name || 'Seller'}</h4>
                        {hasNew && (
                          <span className="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider border border-brand-200 dark:border-brand-500/30">
                            New Message
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">
                        {lastMsg ? formatSidebarDate(lastMsg.createdAt) : ''}
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-base dark:text-gray-400 line-clamp-2 leading-relaxed">
                      {previewText}
                    </p>
                    <div className="mt-4 flex space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-4 py-1.5 rounded-sm text-[12px] font-medium hover:border-brand-400 dark:hover:border-brand-500 transition-colors shadow-sm">
                        Reply
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })
          )
        )}

        {/* Alert Card */}
        {(filter === 'All' || filter === 'Alerts') && (
          <div className="space-y-4">
            {filter === 'Alerts' && (
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-gray-50 dark:bg-white/[0.02] p-3 rounded-sm border border-gray-200 dark:border-dark-border mb-2 text-left">
                {/* Status filters */}
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Status:</span>
                  {['all', 'unread', 'read'].map(statusOption => (
                    <button
                      key={statusOption}
                      onClick={() => {
                        setAlertReadFilter(statusOption);
                        setAlertsPage(1);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs border transition-all ${
                        alertReadFilter === statusOption
                          ? 'bg-[#7A8C74] text-white border-[#7A8C74] shadow-sm'
                          : 'bg-white dark:bg-dark-card text-ink-muted border-gray-200 dark:border-dark-border hover:text-ink-dark'
                      }`}
                    >
                      {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={markAllAlertsRead}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 hover:border-brand-500 rounded-xs shadow-sm transition-colors btn-press cursor-pointer"
                  >
                    <i className="ph ph-checks mr-1"></i> Read All
                  </button>
                  <button
                    onClick={clearAllAlerts}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-xs shadow-sm transition-colors btn-press cursor-pointer"
                  >
                    <i className="ph ph-trash mr-1"></i> Clear All
                  </button>
                </div>
              </div>
            )}

            {isLoadingAlerts ? (
              <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
                Loading alerts...
              </div>
            ) : alerts.length === 0 ? (
              <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
                No alerts found.
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((notif) => {
                  const getAlertIcon = (type: string) => {
                    switch (type) {
                      case 'purchase':
                      case 'order_status':
                        return <i className="ph-fill ph-package text-lg text-emerald-500"></i>;
                      case 'rating':
                      case 'reply':
                        return <i className="ph-fill ph-star text-lg text-amber-500"></i>;
                      case 'campaign_accept':
                      case 'invite_receive':
                        return <i className="ph-fill ph-megaphone text-lg text-purple-500"></i>;
                      case 'code_use':
                        return <i className="ph-fill ph-tag text-lg text-blue-500"></i>;
                      case 'message':
                        return <i className="ph-fill ph-chat-circle text-lg text-[#7A8C74]"></i>;
                      default:
                        return <i className="ph-fill ph-bell text-lg text-gray-500"></i>;
                    }
                  };

                  return (
                    <div
                      key={notif.id}
                      className={`p-5 bg-white dark:bg-dark-card border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all flex flex-col sm:flex-row gap-5 group relative text-left ${
                        !notif.isRead ? 'border-brand-200 dark:border-brand-900/30' : 'border-gray-200 dark:border-dark-border'
                      }`}
                    >
                      {!notif.isRead && (
                        <div className="absolute top-0 right-0 w-2 h-2 rounded-full bg-brand-500 m-3" title="Unread"></div>
                      )}
                      
                      <div className="w-10 h-10 rounded-full bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center shrink-0">
                        {getAlertIcon(notif.type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-semibold text-[14px] text-ink-dark dark:text-gray-100">{notif.title}</h4>
                          <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">{formatSidebarDate(notif.createdAt)}</span>
                        </div>
                        <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed">
                          {notif.body}
                        </p>
                        
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          {notif.actionUrl && (
                            <a
                              href={notif.actionUrl}
                              className="bg-[#7A8C74] hover:bg-[#687862] text-white px-4 py-1.5 rounded-sm text-[12px] font-medium transition-colors shadow-sm btn-press flex items-center"
                            >
                              <i className="ph ph-arrow-square-out mr-1.5"></i> {notif.actionLabel || 'Inspect'}
                            </a>
                          )}
                          {!notif.isRead && (
                            <button
                              onClick={() => markAlertAsRead(notif.id)}
                              className="bg-surface-bg dark:bg-[#1A1D1B] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 px-4 py-1.5 rounded-sm text-[12px] font-medium hover:border-brand-400 transition-colors shadow-sm btn-press"
                            >
                              Mark Read
                            </button>
                          )}
                          <button
                            onClick={() => archiveAlert(notif.id)}
                            className="text-ink-muted hover:text-red-500 text-[12px] font-medium px-2 py-1.5 transition-colors flex items-center"
                            title="Archive Alert"
                          >
                            <i className="ph ph-archive mr-1"></i> Archive
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filter === 'Alerts' && (
                  <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-150 dark:border-dark-border">
                    <button
                      onClick={() => setAlertsPage(Math.max(1, alertsPage - 1))}
                      disabled={alertsPage === 1}
                      className="px-3 py-1.5 text-[11px] font-semibold border border-gray-200 dark:border-dark-border text-ink-muted disabled:opacity-40 rounded-sm hover:border-gray-300 dark:hover:border-gray-700 bg-white dark:bg-dark-card transition-colors disabled:cursor-not-allowed"
                    >
                      <i className="ph ph-caret-left mr-1"></i> Previous
                    </button>
                    <span className="text-[11px] font-mono text-ink-muted">
                      Page {alertsPage} of {alertsPages}
                    </span>
                    <button
                      onClick={() => setAlertsPage(Math.min(alertsPages, alertsPage + 1))}
                      disabled={alertsPage === alertsPages}
                      className="px-3 py-1.5 text-[11px] font-semibold border border-gray-200 dark:border-dark-border text-ink-muted disabled:opacity-40 rounded-sm hover:border-gray-300 dark:hover:border-gray-700 bg-white dark:bg-dark-card transition-colors disabled:cursor-not-allowed"
                    >
                      Next <i className="ph ph-caret-right ml-1"></i>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Review Card */}
        {(filter === 'All' || filter === 'Reviews') && (
          <div className="space-y-4">
            {isLoadingReviews ? (
              <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
                Loading reviews...
              </div>
            ) : reviews.length === 0 ? (
              <div className="p-8 text-center text-[12px] text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm">
                No reviews yet. Write a review from an order details page!
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover transition-all flex flex-col sm:flex-row gap-5 group relative text-left"
                  >
                    <div className="w-12 h-12 rounded-sm bg-[#F3F2EE] dark:bg-[#121413] flex items-center justify-center shrink-0 border border-gray-200 dark:border-dark-border overflow-hidden">
                      {rev.product?.media?.[0] ? (
                        <img src={rev.product.media[0]} className="w-full h-full object-cover" />
                      ) : (
                        <i className="ph ph-package text-gray-400 text-lg"></i>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1.5">
                        <div>
                          <h4 className="font-semibold text-[14px] text-ink-dark dark:text-gray-100 hover:underline">
                            <a href={`/product/${rev.product?.id}`}>{rev.product?.title || 'Unknown Product'}</a>
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex items-center text-amber-500 text-xs">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <i
                                  key={star}
                                  className={star <= rev.rating ? 'ph-fill ph-star' : 'ph ph-star text-gray-300 dark:text-[#282D29]'}
                                ></i>
                              ))}
                            </div>
                            {rev.isVerified && (
                              <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider border border-emerald-200/50 dark:border-emerald-500/20">
                                Verified Purchase
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] text-ink-muted dark:text-gray-400">
                            {rev.product?.organization?.name && (
                              <span className="flex items-center gap-1">
                                <i className="ph ph-storefront"></i>
                                <span>Seller: <span className="font-semibold text-ink-dark dark:text-gray-300">{rev.product.organization.name}</span></span>
                              </span>
                            )}
                            {rev.orderId && (
                              <span className="flex items-center gap-1">
                                <i className="ph ph-hash"></i>
                                <span>Order: <span className="font-mono font-semibold text-ink-dark dark:text-gray-300">{rev.orderId}</span></span>
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">{formatSidebarDate(rev.createdAt)}</span>
                      </div>
                      
                      <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed mb-3">
                        {rev.comment}
                      </p>

                      {rev.imageUrl && (
                        <div className="mb-3 max-w-[120px] rounded-xs overflow-hidden border border-gray-200 dark:border-dark-border cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setLightboxImage(rev.imageUrl)}>
                          <img src={rev.imageUrl} className="w-full h-auto object-cover max-h-[80px]" alt="Review upload" />
                        </div>
                      )}

                      {/* Store Reply */}
                      {rev.replyComment && (
                        <div className="bg-gray-50 dark:bg-[#161917] border-l-2 border-brand-400 dark:border-brand-500 p-3 rounded-xs mb-3 text-left">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[11px] font-bold text-ink-dark dark:text-gray-200">Store Response</span>
                            {rev.replyCreatedAt && (
                              <span className="text-[9px] font-mono text-ink-muted">{formatSidebarDate(rev.replyCreatedAt)}</span>
                            )}
                          </div>
                          <p className="text-[12px] text-ink-base dark:text-gray-450 italic leading-relaxed">
                            "{rev.replyComment}"
                          </p>
                        </div>
                      )}

                      {/* Metadata reactions count */}
                      <div className="flex items-center space-x-3 text-xs text-ink-muted">
                        <span className="flex items-center gap-1">
                          <i className="ph ph-thumbs-up"></i> {rev.likes || 0} Helpful
                        </span>
                        <span className="flex items-center gap-1">
                          <i className="ph ph-thumbs-down"></i> {rev.dislikes || 0} Unhelpful
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {filter === 'Reviews' && (
                  <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-150 dark:border-dark-border">
                    <button
                      onClick={() => setReviewsPage(Math.max(1, reviewsPage - 1))}
                      disabled={reviewsPage === 1}
                      className="px-3 py-1.5 text-[11px] font-semibold border border-gray-200 dark:border-dark-border text-ink-muted disabled:opacity-40 rounded-sm hover:border-gray-300 dark:hover:border-gray-700 bg-white dark:bg-dark-card transition-colors disabled:cursor-not-allowed"
                    >
                      <i className="ph ph-caret-left mr-1"></i> Previous
                    </button>
                    <span className="text-[11px] font-mono text-ink-muted">
                      Page {reviewsPage} of {reviewsPages}
                    </span>
                    <button
                      onClick={() => setReviewsPage(Math.min(reviewsPages, reviewsPage + 1))}
                      disabled={reviewsPage === reviewsPages}
                      className="px-3 py-1.5 text-[11px] font-semibold border border-gray-200 dark:border-dark-border text-ink-muted disabled:opacity-40 rounded-sm hover:border-gray-300 dark:hover:border-gray-700 bg-white dark:bg-dark-card transition-colors disabled:cursor-not-allowed"
                    >
                      Next <i className="ph ph-caret-right ml-1"></i>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {lightboxImage && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm transition-opacity duration-300"
          onClick={() => setLightboxImage(null)}
        >
          <button 
            type="button"
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors p-2 text-2xl cursor-pointer"
            onClick={() => setLightboxImage(null)}
          >
            <i className="ph ph-x"></i>
          </button>
          <div className="max-w-[90vw] max-h-[90vh] p-2 flex items-center justify-center">
            <img src={lightboxImage} alt="Fullscreen" className="max-w-full max-h-[90vh] object-contain rounded-sm select-none shadow-2xl animate-zoomIn" />
          </div>
        </div>
      )}
    </>
  );
}
