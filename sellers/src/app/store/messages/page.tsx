'use client';

import React, { useState, useRef, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';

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

interface Conversation {
  id: string;
  buyerId: string;
  organizationId: string;
  buyer: {
    id: string;
    name: string;
    image: string | null;
    email: string;
  };
  organization: {
    id: string;
    name: string;
    logo: string | null;
  };
  messages: Message[];
  updatedAt: string;
}

interface Order {
  id: string;
  customerName: string;
  deliveryAddress: string;
  paymentStatus: string;
  orderStatus: string;
  totalAmount: string;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    price: string;
    product: {
      title: string;
      media: string[];
    };
  }>;
}

export default function InboxPage() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [opponentPresence, setOpponentPresence] = useState<{ isOnline: boolean; lastSeen: string } | null>(null);
  const [opponentTyping, setOpponentTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  
  const [isLoadingConvs, setIsLoadingConvs] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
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
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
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

  // Scroll to bottom only on initial load
  useEffect(() => {
    if (!isLoadingMessages && messages.length > 0 && !hasInitialScrolled.current) {
      scrollToBottom('auto');
      hasInitialScrolled.current = true;
    }
  }, [messages, isLoadingMessages]);

  // 1. Fetch conversations
  useEffect(() => {
    if (!currentOrg?.id) return;

    async function loadConversations() {
      setIsLoadingConvs(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/chat/conversations?orgId=${currentOrg?.id}`, {
          credentials: 'include',
        });
        if (!res.ok) {
          throw new Error(`Server responded with status ${res.status}: ${res.statusText}`);
        }
        const data = await res.json();
        setConversations(data);
        if (data.length > 0 && !activeConvId) {
          setActiveConvId(data[0].id);
        }
      } catch (err: any) {
        console.error('Failed to load conversations:', err);
        setError(err.message || 'Could not fetch active inquiries from service.');
      } finally {
        setIsLoadingConvs(false);
      }
    }

    loadConversations();
  }, [currentOrg?.id]);

  const activeChat = conversations.find(c => c.id === activeConvId);

  // 2. Fetch messages & presence & orders for selected conversation
  useEffect(() => {
    if (!activeConvId || !activeChat) return;
    hasInitialScrolled.current = false;
    const convId = activeConvId;
    const buyerId = activeChat.buyerId;

    async function loadConvDetails() {
      setIsLoadingMessages(true);
      setIsLoadingOrders(true);
      try {
        // Fetch messages
        const msgRes = await fetch(`${API_URL}/chat/conversations/${convId}/messages`, {
          credentials: 'include',
        });
        if (msgRes.ok) {
          const msgs = await msgRes.json();
          setMessages(msgs);
        }

        // Mark as read
        await fetch(`${API_URL}/chat/conversations/${convId}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'SELLER' }),
          credentials: 'include',
        });

        // Fetch user orders with seller
        const orderRes = await fetch(
          `${API_URL}/chat/conversations/${convId}/buyer-orders?orgId=${currentOrg?.id}&buyerId=${buyerId}`,
          { credentials: 'include' }
        );
        if (orderRes.ok) {
          const orders = await orderRes.json();
          setBuyerOrders(orders);
        }

        // Fetch opponent presence status
        const presRes = await fetch(`${API_URL}/chat/presence/${buyerId}`, {
          credentials: 'include',
        });
        if (presRes.ok) {
          const pres = await presRes.json();
          setOpponentPresence(pres);
        }
      } catch (err) {
        console.error('Failed to load conversation details:', err);
      } finally {
        setIsLoadingMessages(false);
        setIsLoadingOrders(false);
      }
    }

    loadConvDetails();
  }, [activeConvId]);

  // 3. Setup WebSocket connection
  const activeConvIdRef = useRef(activeConvId);
  const activeChatRef = useRef(activeChat);

  useEffect(() => {
    activeConvIdRef.current = activeConvId;
    activeChatRef.current = activeChat;
  }, [activeConvId, activeChat]);

  useEffect(() => {
    if (!currentOrg?.id) return;

    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WS: Seller Chat connected to gateway.');
      const currentActiveId = activeConvIdRef.current;
      if (currentActiveId) {
        socket.emit('chat:join', { conversationId: currentActiveId });
      }
    });

    // Receive chat message received event globally for organization
    socket.on('chat:message_received', (data: { message: Message; conversationId: string }) => {
      const currentActiveId = activeConvIdRef.current;

      // 1. Update messages array if this is the active conversation
      if (data.conversationId === currentActiveId) {
        setMessages(prev => {
          if (prev.some(m => m.id === data.message.id)) return prev;
          if (data.message.senderType === 'SELLER') {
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

        // Mark as read if from buyer
        if (data.message.senderType === 'BUYER') {
          fetch(`${API_URL}/chat/conversations/${currentActiveId}/read`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'SELLER' }),
            credentials: 'include',
          }).catch(err => console.error('Failed to read message on receive:', err));
        }
      }

      // 2. Update conversation list preview & move to top
      setConversations(prev => {
        const index = prev.findIndex(c => c.id === data.conversationId);
        if (index === -1) return prev;
        const updated = [...prev];
        const conv = { ...updated[index] };
        conv.messages = [data.message];
        conv.updatedAt = new Date().toISOString();
        
        updated.splice(index, 1);
        return [conv, ...updated];
      });
    });

    // Receive message tick updates
    socket.on('chat:status_update', (data: { conversationId: string; status: 'READ' }) => {
      const currentActiveId = activeConvIdRef.current;
      if (data.conversationId === currentActiveId) {
        setMessages(prev => prev.map(m => m.senderType === 'SELLER' ? { ...m, status: 'READ' } : m));
      }
    });

    // Receive typing state
    socket.on('chat:typing', (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      const currentActiveId = activeConvIdRef.current;
      const currentChat = activeChatRef.current;
      if (data.conversationId === currentActiveId && currentChat && data.userId === currentChat.buyerId) {
        setOpponentTyping(data.isTyping);
      }
    });

    // Receive presence updates
    socket.on('presence:status', (data: { userId: string; isOnline: boolean; lastSeen: string }) => {
      const currentChat = activeChatRef.current;
      if (currentChat && data.userId === currentChat.buyerId) {
        setOpponentPresence({ isOnline: data.isOnline, lastSeen: data.lastSeen });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [currentOrg?.id]);

  // Join/re-join room when activeConvId changes
  useEffect(() => {
    if (socketRef.current && socketRef.current.connected && activeConvId) {
      socketRef.current.emit('chat:join', { conversationId: activeConvId });
    }
  }, [activeConvId]);

  // Handle typing triggers
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);

    if (!socketRef.current || !activeConvId) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('chat:typing', { conversationId: activeConvId, isTyping: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('chat:typing', { conversationId: activeConvId, isTyping: false });
    }, 2000);
  };

  // Send message
  const handleSend = async () => {
    if (!inputText.trim() && !selectedFile) return;
    if (!activeConvId) return;

    const content = inputText.trim();
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      id: tempId,
      conversationId: activeConvId,
      senderId: currentOrg?.id || '',
      senderType: 'SELLER' as const,
      content: content || null,
      fileUrl: filePreview || (selectedFile ? URL.createObjectURL(selectedFile) : null),
      fileName: selectedFile?.name || null,
      fileType: selectedFile?.type || null,
      fileSize: selectedFile?.size || null,
      status: 'SENT' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Optimistically add message
    setMessages(prev => [...prev, optimisticMessage]);
    setTimeout(() => {
      scrollToBottom('smooth');
    }, 50);

    setInputText('');
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socketRef.current?.emit('chat:typing', { conversationId: activeConvId, isTyping: false });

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
          conversationId: activeConvId,
          content: content || null,
          fileUrl: uploadedUrl,
          fileName: selectedFile?.name || null,
          fileType: selectedFile?.type || null,
          fileSize: selectedFile?.size || null,
          role: 'SELLER',
          orgId: currentOrg?.id,
        }),
        credentials: 'include',
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? msg : m));
        setTimeout(() => {
          scrollToBottom('smooth');
        }, 50);
      } else {
        // Rollback optimistic message on error
        setMessages(prev => prev.filter(m => m.id !== tempId));
      }
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setIsUploading(false);
    }
  };

  // Attachment upload handler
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

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Quick action replies & Sophia AI Smart Draft
  const triggerAISmartReply = async (promptType: 'auto' | 'logistics' | 'apology' = 'auto') => {
    if (!activeChat || isGeneratingAI) return;

    try {
      setIsGeneratingAI(true);
      setInputText('');

      const recentMsgs = messages.slice(-8).map(m => 
        `[${m.senderType === 'SELLER' ? 'STORE' : 'CUSTOMER'}]: ${m.content || '[Attachment]'}`
      ).join('\n');

      const ordersSummary = buyerOrders.length > 0
        ? buyerOrders.map(o => `Order #${o.id.slice(-6).toUpperCase()} (Status: ${o.orderStatus}, Payment: ${o.paymentStatus}, Total: Kes ${Number(o.totalAmount).toLocaleString()})`).join('; ')
        : 'No previous orders found.';

      let promptInstruction = 'Draft a friendly, professional response addressing the customer\'s message.';
      if (promptType === 'logistics') {
        promptInstruction = 'Draft an update specifically explaining shipment logistics status, current tracking info, and expected delivery timeline.';
      } else if (promptType === 'apology') {
        promptInstruction = 'Draft an empathetic apology for order or shipment delay, offering to follow up directly.';
      }

      const prompt = `You are Sophia, an AI customer support assistant drafting a response for a store manager to send to a customer.

Customer Details:
- Name: ${activeChat.buyer.name}
- Email: ${activeChat.buyer.email}
- Total Orders Count: ${buyerOrders.length}
- Recent Orders: ${ordersSummary}

Recent Conversation History:
${recentMsgs || 'No recent messages'}

Task: ${promptInstruction}

Rules:
- Write directly as the storefront team replying to ${activeChat.buyer.name}.
- Keep it concise, helpful, clear, and reassuring.
- Do NOT include quotes, subject lines, markdown code blocks, or meta explanations. Return ONLY the drafted message text.`;

      const response = await fetch('/api/sophia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: currentOrg?.id,
          message: prompt
        })
      });

      if (!response.ok) {
        throw new Error('Failed to reach Sophia AI service');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No stream available');

      const decoder = new TextDecoder();
      let draftText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === 'content' && data.content) {
                draftText += data.content;
                setInputText(draftText);
              }
            } catch (e) {}
          }
        }
      }
    } catch (err: any) {
      console.error('Sophia AI reply generation failed:', err);
      setInputText(`Hi ${activeChat.buyer.name}, thanks for reaching out! How can we assist you today?`);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const toggleResolveChat = () => {
    if (!activeConvId || !activeChat) return;
    const isCurrentlyResolved = resolvedIds.includes(activeConvId);
    setResolvedIds(prev => 
      prev.includes(activeConvId) ? prev.filter(id => id !== activeConvId) : [...prev, activeConvId]
    );
    if (isCurrentlyResolved) {
      logActivity(`Reopened customer chat thread with ${activeChat.buyer.name}`, 'info', 'ph-chat-circle');
    } else {
      logActivity(`Resolved customer chat thread with ${activeChat.buyer.name}`, 'success', 'ph-check-circle');
    }
  };

  // Format Helpers
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatPresence = () => {
    if (!opponentPresence) return 'Offline';
    if (opponentPresence.isOnline) return 'Online';
    const date = new Date(opponentPresence.lastSeen);
    if (isNaN(date.getTime()) || date.getTime() === 0) return 'Offline';
    return `Last seen ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const getReferencedOrderSubject = (o?: Order) => {
    return o ? `ORD-${o.id.slice(-6).toUpperCase()} Inquiry` : 'General Inquiry';
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  // Filters
  const filteredConversations = conversations.filter(c => {
    const isResolved = resolvedIds.includes(c.id);
    const matchesFilter = 
      filter === 'all' ? !isResolved : 
      filter === 'unread' ? (!isResolved && c.messages?.some(m => m.senderType === 'BUYER' && m.status !== 'READ')) : 
      isResolved;
    
    const matchesSearch = 
      c.buyer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.messages?.some(m => m.content?.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const unreadCount = conversations.filter(c => 
    !resolvedIds.includes(c.id) && c.messages?.some(m => m.senderType === 'BUYER' && m.status !== 'READ')
  ).length;

  // Active Order Computed details
  const activeOrder = buyerOrders[0];
  const totalLtv = buyerOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  // Dynamic Timeline
  const getTimelineSteps = (o?: Order) => {
    if (!o) return [];
    if (o.orderStatus?.toLowerCase() === 'delayed') {
      return [
        { status: 'Dispatched', time: new Date(o.createdAt).toLocaleDateString(), details: 'Carrier picked up package', completed: true },
        { status: 'In Transit - Weather Delay', time: 'Hub Delay', details: 'Denver Hub, CO', completed: false },
        { status: 'Expected Delivery', time: 'Pending update', details: 'Will notify soon', completed: false }
      ];
    }
    if (o.orderStatus?.toLowerCase() === 'delivered' || o.orderStatus?.toLowerCase() === 'completed') {
      return [
        { status: 'Placed', time: new Date(o.createdAt).toLocaleDateString(), details: 'Order confirmed', completed: true },
        { status: 'Dispatched', time: new Date(o.createdAt).toLocaleDateString(), details: 'Shipped from warehouse', completed: true },
        { status: 'Delivered', time: new Date(o.createdAt).toLocaleDateString(), details: 'Delivered at doorstep', completed: true }
      ];
    }
    return [
      { status: 'Placed', time: new Date(o.createdAt).toLocaleDateString(), details: 'Order confirmed', completed: true },
      { status: 'Processing', time: 'In progress', details: 'Preparing item', completed: false }
    ];
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 transition-colors duration-300 font-sans antialiased text-[13px]">
      
      {/* CSS specific overrides */}
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .msg-bubble { position: relative; max-width: 85%; }
        .msg-out { background-color: #F2F4F1; color: #262422; border-bottom-right-radius: 2px; }
        .dark .msg-out { background-color: #2C3629; color: #F3F4F6; }
        .msg-in { background-color: #FFFFFF; color: #262422; border: 1px solid #E1E5DF; border-bottom-left-radius: 2px; }
        .dark .msg-in { background-color: #161917; color: #F3F4F6; border-color: #282D29; }
        
        .timeline-dot { position: relative; }
        .timeline-dot::before {
            content: ''; position: absolute; left: 5px; top: 14px; bottom: -20px; width: 1px; background-color: #E1E5DF;
        }
        .dark .timeline-dot::before { background-color: #282D29; }
        .timeline-dot:last-child::before { display: none; }
      `}} />

      {/* Left Pane: Conversation Queue */}
      <div className="w-full md:w-1/3 min-w-[280px] max-w-[360px] flex flex-col border-r border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card transition-colors duration-300">
        
        {/* Header and filters */}
        <div className="p-3 md:p-4 border-b border-gray-200 dark:border-dark-border shrink-0 text-left">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-bold text-ink-dark dark:text-gray-100 tracking-tight">Active Inquiries</h2>
            <button className="w-7 h-7 flex items-center justify-center rounded-xs text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-bg dark:hover:bg-dark-hover transition-colors cursor-pointer">
              <i className="ph ph-plus"></i>
            </button>
          </div>
          
          <div className="flex bg-surface-bg dark:bg-[#0F1110] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border/50 mb-3">
            <button 
              onClick={() => setFilter('all')}
              className={`flex-1 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer ${
                filter === 'all' 
                  ? 'bg-white dark:bg-[#282D29] shadow-sm border border-gray-200 dark:border-transparent text-ink-dark dark:text-gray-200' 
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark'
              }`}
            >
              All
            </button>
            <button 
              onClick={() => setFilter('unread')}
              className={`flex-1 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer relative ${
                filter === 'unread' 
                  ? 'bg-white dark:bg-[#282D29] shadow-sm border border-gray-200 dark:border-transparent text-ink-dark dark:text-gray-200' 
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark'
              }`}
            >
              Unread
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-red-500"></span>
              )}
            </button>
            <button 
              onClick={() => setFilter('resolved')}
              className={`flex-1 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer ${
                filter === 'resolved' 
                  ? 'bg-white dark:bg-[#282D29] shadow-sm border border-gray-200 dark:border-transparent text-ink-dark dark:text-gray-200' 
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark'
              }`}
            >
              Resolved
            </button>
          </div>

          <div className="relative">
            <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
            <input 
              type="text" 
              placeholder="Search messages, orders..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-[#7A8C74] transition-all placeholder:text-ink-muted"
            />
          </div>
        </div>

        {/* List items */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-[#1F2320]">
          {error ? (
            <div className="p-4 m-3 rounded bg-red-950/20 border border-red-900/50 text-red-400 text-[11px] text-left">
              <div className="flex gap-1.5 items-center font-bold mb-1">
                <i className="ph ph-warning-circle text-sm shrink-0"></i>
                <span>Error Loading Inquiries</span>
              </div>
              <p className="opacity-90">{error}</p>
            </div>
          ) : isLoadingConvs ? (
            <div className="p-8 text-center text-ink-muted dark:text-gray-500">
              <i className="ph ph-spinner animate-spin text-2xl mb-2 block mx-auto text-[#7A8C74]"></i>
              <span>Loading inquiries...</span>
            </div>
          ) : filteredConversations.map(c => {
            const isResolved = resolvedIds.includes(c.id);
            const lastMsg = c.messages?.[c.messages.length - 1];
            const hasUnread = c.messages?.some(m => m.senderType === 'BUYER' && m.status !== 'READ');
            
            return (
              <div 
                key={c.id}
                onClick={() => setActiveConvId(c.id)}
                className={`p-3 md:p-4 cursor-pointer relative transition-all border-l-2 text-left ${
                  activeConvId === c.id 
                    ? 'bg-[#FDFCFB] dark:bg-[#1D211E] border-l-[#7A8C74] shadow-sm' 
                    : 'border-l-transparent hover:bg-surface-bg dark:hover:bg-[#1A1D1B]'
                }`}
              >
                {hasUnread && !isResolved && (
                  <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-[#7A8C74] animate-pulse"></div>
                )}
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 rounded-full bg-[#7A8C74]/15 flex items-center justify-center text-[#7A8C74] font-bold text-[13px] shrink-0 border border-[#7A8C74]/20 uppercase">
                     {c.buyer.name.charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0 flex-1 pr-4">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100 truncate">{c.buyer.name}</span>
                      <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 shrink-0 ml-2">
                        {c.updatedAt ? formatSidebarDate(c.updatedAt) : ''}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-[#7A8C74] mb-1 flex items-center">
                      <i className="ph-fill ph-package mr-1"></i> {getReferencedOrderSubject(c.messages?.[0] as any)}
                    </span>
                    <p className={`text-[11px] truncate leading-relaxed ${hasUnread ? 'text-ink-dark dark:text-gray-200 font-semibold' : 'text-ink-muted dark:text-gray-500'}`}>
                      {lastMsg ? `${lastMsg.senderType === 'SELLER' ? 'You: ' : ''}${lastMsg.content || 'Shared an attachment'}` : 'No messages'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
          {!isLoadingConvs && !error && filteredConversations.length === 0 && (
            <div className="p-8 text-center text-ink-muted dark:text-gray-500">
              <i className="ph ph-chat-circle text-2xl mb-1.5 block"></i>
              <span>No active inquiries in this filter.</span>
            </div>
          )}
        </div>
      </div>

      {/* Middle Pane: Chat details area */}
      {activeChat ? (
        <>
          <div className="flex-1 flex flex-col bg-surface-bg dark:bg-[#0F1110] relative z-0 border-r border-gray-200 dark:border-dark-border transition-colors duration-300">
            
            {/* Header details */}
            <div className="h-16 border-b border-gray-200 dark:border-dark-border bg-white/80 dark:bg-[#161917]/80 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-10 text-left">
              <div className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${opponentPresence?.isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
                <div className="flex flex-col">
                  <span className="font-bold text-[14px] text-ink-dark dark:text-gray-100">{activeChat.buyer.name}</span>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500 font-mono flex items-center gap-1.5">
                    {activeChat.buyer.email} • {formatPresence()}
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={toggleResolveChat}
                  className={`w-8 h-8 rounded-sm flex items-center justify-center hover:bg-surface-bg dark:hover:bg-dark-hover transition-colors cursor-pointer ${
                    resolvedIds.includes(activeChat.id) ? 'text-emerald-500' : 'text-ink-muted hover:text-ink-dark'
                  }`} 
                  title={resolvedIds.includes(activeChat.id) ? "Reopen Inquiry" : "Resolve Inquiry"}
                >
                  <i className="ph ph-check-circle text-lg"></i>
                </button>
                <button className="w-8 h-8 rounded-sm flex items-center justify-center text-ink-muted hover:bg-surface-bg dark:hover:bg-dark-hover hover:text-ink-dark dark:hover:text-gray-200 transition-colors" title="More Options">
                  <i className="ph ph-dots-three-vertical text-lg"></i>
                </button>
              </div>
            </div>

            {/* Message history */}
            <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col text-left">
              {isLoadingMessages ? (
                <div className="my-auto text-center text-ink-muted dark:text-gray-500">
                  <i className="ph ph-spinner animate-spin text-2xl mb-1.5 block mx-auto text-[#7A8C74]"></i>
                  <span>Syncing conversation...</span>
                </div>
              ) : messages.map((m, idx) => {
                const isMe = m.senderType === 'SELLER';
                return (
                  <div key={m.id || idx} className={`flex items-end space-x-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {!isMe && (
                      <div className="w-7 h-7 rounded-full bg-[#7A8C74]/15 flex items-center justify-center text-[#7A8C74] font-bold text-[10px] shrink-0 border border-[#7A8C74]/20 uppercase">
                        {activeChat.buyer.name.charAt(0)}
                      </div>
                    )}
                    <div className={`flex flex-col space-y-1 ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className={`msg-bubble px-4 py-2.5 shadow-sm text-[13px] leading-relaxed ${isMe ? 'msg-out' : 'msg-in'}`}>
                        {m.content && <div>{m.content}</div>}

                        {m.fileUrl && (
                          m.fileType?.startsWith('image/') ? (
                            <div className="mt-2 mb-1 overflow-hidden rounded-md cursor-pointer hover:opacity-95 transition-opacity max-w-[320px] border border-transparent">
                              <img 
                                src={m.fileUrl} 
                                alt="Attachment" 
                                onClick={() => setLightboxImage(m.fileUrl)}
                                className="w-full h-auto max-h-[240px] object-cover" 
                              />
                            </div>
                          ) : (
                            <div className="mt-1.5 flex items-center gap-2.5 bg-black/5 dark:bg-black/25 p-2 rounded-xs border border-gray-200/50 dark:border-white/5">
                              <div className="w-8 h-8 rounded-sm bg-black/20 flex items-center justify-center text-sm shrink-0">
                                <i className="ph ph-file-text"></i>
                              </div>
                              <div className="min-w-0">
                                <a href={m.fileUrl} target="_blank" rel="noreferrer" className="block text-[11px] font-medium underline truncate hover:text-[#7A8C74]">
                                  {m.fileName}
                                </a>
                                {m.fileSize && (
                                  <span className="text-[9px] text-ink-muted dark:text-gray-500 block mt-0.5">
                                    {(m.fileSize / 1024).toFixed(1)} KB
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                      <span className="text-[9px] font-mono text-ink-muted dark:text-gray-600 px-1">
                        {formatTime(m.createdAt)}
                        {isMe && (
                          <span className="ml-1 align-middle">
                            {m.id?.startsWith('temp-') ? (
                              <i className="ph ph-spinner animate-spin text-[10px]"></i>
                            ) : m.status === 'READ' ? (
                              <i className="ph-fill ph-checks text-[#7A8C74]"></i>
                            ) : (
                              <i className="ph ph-checks"></i>
                            )}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}

              {opponentTyping && (
                <div className="flex justify-start items-center space-x-2">
                  <div className="w-7 h-7 rounded-full bg-[#7A8C74]/15 flex items-center justify-center text-[#7A8C74] font-bold text-[10px] shrink-0 border border-[#7A8C74]/20 uppercase">
                    {activeChat.buyer.name.charAt(0)}
                  </div>
                  <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border px-3 py-2.5 rounded-sm flex items-center gap-1 select-none">
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

            </div>

            {/* Message Composer */}
            <div className="bg-white dark:bg-[#161917] border-t border-gray-200 dark:border-dark-border p-4 shrink-0 z-10 text-left">
              
              {/* Quick action chips */}
              <div className="flex items-center space-x-2 mb-3 overflow-x-auto hide-scrollbar select-none">
                <button 
                  disabled={isGeneratingAI}
                  onClick={() => triggerAISmartReply('auto')}
                  className="shrink-0 text-[10px] font-bold text-white bg-gradient-to-r from-[#7A8C74] to-emerald-600 px-3 py-1 rounded-full hover:opacity-95 transition-all flex items-center cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isGeneratingAI ? (
                    <><i className="ph ph-spinner animate-spin mr-1"></i> Sophia Drafting...</>
                  ) : (
                    <><i className="ph-fill ph-sparkle mr-1"></i> Sophia AI Smart Reply</>
                  )}
                </button>
                <button 
                  disabled={isGeneratingAI}
                  onClick={() => triggerAISmartReply('logistics')}
                  className="shrink-0 text-[10px] font-semibold text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border bg-surface-bg dark:bg-[#1A1D1B] px-2.5 py-1 rounded-full hover:border-[#7A8C74] transition-colors flex items-center cursor-pointer disabled:opacity-50"
                >
                  <i className="ph ph-truck mr-1 text-[#7A8C74]"></i> Send Logistics Status
                </button>
                <button 
                  disabled={isGeneratingAI}
                  onClick={() => triggerAISmartReply('apology')}
                  className="shrink-0 text-[10px] font-semibold text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border bg-surface-bg dark:bg-[#1A1D1B] px-2.5 py-1 rounded-full hover:border-[#7A8C74] transition-colors flex items-center cursor-pointer disabled:opacity-50"
                >
                  <i className="ph ph-clock mr-1 text-ink-muted"></i> Apologize for Delay
                </button>
              </div>

              {/* Input wrapper */}
              <div className="bg-surface-bg dark:bg-[#0F1110] border border-gray-200 dark:border-dark-border rounded-sm shadow-inner flex flex-col focus-within:border-[#7A8C74] focus-within:ring-1 focus-within:ring-[#7A8C74] transition-all overflow-hidden">
                {/* Selected File Preview */}
                {selectedFile && (
                  <div className="px-3 py-2 border-b border-gray-200 dark:border-dark-border bg-gray-500/5 dark:bg-white/[0.02] flex items-center justify-between gap-3 animate-fadeIn duration-150">
                    <div className="flex items-center gap-3 min-w-0">
                      {filePreview ? (
                        <div className="w-10 h-10 rounded-sm border border-gray-200 dark:border-dark-border overflow-hidden bg-black/10 shrink-0">
                          <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-sm border border-gray-200 dark:border-dark-border bg-gray-100 dark:bg-dark-card flex items-center justify-center text-lg text-[#7A8C74] shrink-0">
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

                <textarea 
                  rows={3} 
                  placeholder={resolvedIds.includes(activeChat.id) ? "This inquiry is resolved. Reopen to reply..." : "Type your message..."}
                  disabled={resolvedIds.includes(activeChat.id)}
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyPress}
                  className="w-full bg-transparent text-[13px] text-ink-dark dark:text-gray-100 p-3 focus:outline-none resize-none placeholder:text-ink-muted leading-relaxed"
                />
                
                <div className="flex items-center justify-between p-2 border-t border-gray-200 dark:border-[#1F2320]">
                  <div className="flex items-center space-x-1">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      className="hidden" 
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="w-8 h-8 rounded-xs flex items-center justify-center text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1A1D1B] transition-colors cursor-pointer" 
                      title="Attach File"
                    >
                      {isUploading ? (
                        <i className="ph ph-spinner animate-spin text-base"></i>
                      ) : (
                        <i className="ph ph-paperclip text-base"></i>
                      )}
                    </button>
                    <button className="w-8 h-8 rounded-xs flex items-center justify-center text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1A1D1B] transition-colors" title="Saved Replies">
                      <i className="ph ph-file-text text-base"></i>
                    </button>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => triggerAISmartReply()}
                      disabled={resolvedIds.includes(activeChat.id)}
                      className="bg-gradient-to-r from-purple-500 to-[#7A8C74] text-white p-1.5 rounded-xs shadow-sm hover:shadow-md transition-all flex items-center justify-center btn-press cursor-pointer disabled:opacity-50" 
                      title="AI Smart Reply"
                    >
                      <i className="ph-fill ph-sparkle text-sm"></i>
                    </button>
                    <button 
                      onClick={handleSend}
                      disabled={resolvedIds.includes(activeChat.id) || (!inputText.trim() && !selectedFile)}
                      className="bg-[#7A8C74] hover:bg-[#62735C] text-white px-4 py-1.5 rounded-sm text-[12px] font-semibold shadow-sm transition-colors btn-press flex items-center cursor-pointer disabled:opacity-50"
                    >
                      Send <i className="ph-fill ph-paper-plane-tilt ml-1.5"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Pane: Context side panel */}
          <div className="hidden xl:flex w-72 flex-col bg-surface-bg dark:bg-[#0F1110] border-l border-gray-200 dark:border-dark-border z-10 transition-colors duration-300 text-left">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* Customer summary */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-4 shadow-sm">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-[#7A8C74]/15 flex items-center justify-center text-[#7A8C74] font-bold text-[13px] border border-[#7A8C74]/20 uppercase">
                    {activeChat.buyer.name.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100">{activeChat.buyer.name}</span>
                    <span className="text-[10px] text-ink-muted dark:text-gray-500 flex items-center font-mono">
                      <i className="ph-fill ph-map-pin mr-1 text-[#7A8C74]"></i> {activeOrder?.deliveryAddress || 'Default Address'}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 border-t border-gray-100 dark:border-[#1F2320] pt-3 font-mono">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Total Orders</span>
                    <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">{buyerOrders.length}</span>
                  </div>
                  <div className="flex flex-col border-l border-gray-100 dark:border-[#1F2320] pl-3">
                    <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">LTV</span>
                    <span className="text-[12px] font-semibold text-ink-dark dark:text-gray-200">Kes {totalLtv.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Order Context Details */}
              {activeOrder ? (
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm overflow-hidden flex flex-col">
                  <div className="p-3 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1A1D1B] flex items-center justify-between">
                    <span className="text-[10px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                      <i className="ph ph-package mr-1.5 text-[#7A8C74]"></i> Referenced Order
                    </span>
                    <span className="text-[10px] font-mono text-[#7A8C74] font-semibold">
                      #ORD-{activeOrder.id.slice(-6).toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="p-4">
                    {/* Product block */}
                    {activeOrder.items?.map(item => (
                      <div key={item.id} className="flex items-start space-x-3 mb-4 border-b border-gray-100 dark:border-[#1F2320] pb-4 last:border-b-0 last:pb-0">
                        <div className="w-12 h-12 rounded-xs border border-gray-200 dark:border-dark-border bg-[#F3F2EE] dark:bg-[#121413] overflow-hidden shrink-0 flex items-center justify-center">
                          {item.product.media?.[0] ? (
                            <img src={item.product.media[0]} className="w-full h-full object-cover" />
                          ) : (
                            <i className="ph ph-tag text-gray-500 text-lg"></i>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[11px] font-bold text-ink-dark dark:text-gray-100 truncate mb-0.5">
                            {item.product.title}
                          </span>
                          <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mb-1">
                            Qty: {item.quantity}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-ink-dark dark:text-gray-250">
                            Kes {Number(item.price).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Logistics Status */}
                    <div className="flex flex-col space-y-1 mt-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Logistics Status</span>
                        <span className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider border ${
                          activeOrder.orderStatus?.toLowerCase() === 'delayed' 
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400 border-amber-200 dark:border-amber-900/30'
                            : activeOrder.orderStatus?.toLowerCase() === 'completed' || activeOrder.orderStatus?.toLowerCase() === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-900/30'
                        }`}>
                          {activeOrder.orderStatus || 'Processing'}
                        </span>
                      </div>
                      
                      {/* Timeline */}
                      <div className="pl-1 mt-2">
                        {getTimelineSteps(activeOrder).map((step, sIdx) => (
                          <div key={sIdx} className="flex items-start timeline-dot">
                            <div className={`w-3 h-3 rounded-full flex items-center justify-center shrink-0 mt-0.5 z-10 border-2 border-white dark:border-[#0F1110] ${
                              step.completed 
                                ? 'bg-[#7A8C74] text-white' 
                                : activeOrder.orderStatus?.toLowerCase() === 'delayed' && sIdx === 1
                                ? 'bg-amber-500 animate-pulse'
                                : 'bg-gray-200 dark:bg-dark-border'
                            }`}>
                              {step.completed && <i className="ph-fill ph-check text-white text-[8px]"></i>}
                            </div>
                            <div className="ml-3 pb-3">
                              <p className={`text-[11px] font-semibold leading-none ${step.completed ? 'text-ink-dark dark:text-gray-200' : 'text-ink-muted'}`}>{step.status}</p>
                              <p className="text-[9px] font-mono text-ink-muted dark:text-gray-500 mt-0.5">{step.time} • {step.details}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#1F2320]">
                      <a href={`/orders/${activeOrder.id}`} className="flex items-center justify-center space-x-1.5 w-full text-[11px] font-semibold text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border bg-surface-bg dark:bg-[#121413] px-3 py-1.5 rounded-sm shadow-sm hover:border-[#7A8C74] transition-colors btn-press">
                        <i className="ph ph-arrow-square-out"></i> <span>Inspect Full Order</span>
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 border border-gray-200 dark:border-dark-border text-center text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card rounded-sm">
                  No order linked to this conversation.
                </div>
              )}

          </div>
        </div>
      </>
    ) : (
        <div className="p-8 text-center text-ink-muted dark:text-gray-500 flex-1 flex items-center justify-center bg-surface-bg dark:bg-[#0F1110]">
          <div>
            <i className="ph ph-chat-circle text-3xl mb-2 block"></i>
            <span>Select an active conversation to review details</span>
          </div>
        </div>
      )}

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

    </div>
  );
}
