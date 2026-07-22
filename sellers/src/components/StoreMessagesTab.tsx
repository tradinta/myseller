'use client';

import React, { useEffect, useState, useRef } from 'react';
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

export default function StoreMessagesTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: userOrgs } = authClient.useListOrganizations();
  const currentOrg = activeOrg || (userOrgs && userOrgs.length > 0 ? userOrgs[0] : null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [opponentTyping, setOpponentTyping] = useState(false);
  const [opponentPresence, setOpponentPresence] = useState<{ isOnline: boolean; lastSeen: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isLoadingConvs, setIsLoadingConvs] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getApiUrl = () => {
    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
  };
  const API_URL = getApiUrl();

  const hasInitialScrolled = useRef(false);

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

  // Scroll to bottom only on initial load
  useEffect(() => {
    if (!isLoadingMessages && messages.length > 0 && !hasInitialScrolled.current) {
      scrollToBottom('auto');
      hasInitialScrolled.current = true;
    }
  }, [messages, isLoadingMessages]);

  // 1. Fetch conversations for active organization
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
          throw new Error(`Server responded with ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        setConversations(data);
        // Auto select first conversation if none selected
        if (data.length > 0 && !activeConv) {
          setActiveConv(data[0]);
        }
      } catch (err: any) {
        console.error('Failed to load conversations:', err);
        setError(err.message || 'Failed to connect to the messaging server.');
      } finally {
        setIsLoadingConvs(false);
      }
    }

    loadConversations();
  }, [currentOrg?.id]);

  // 2. Fetch messages & presence & orders for selected conversation
  useEffect(() => {
    if (!activeConv?.id) return;
    hasInitialScrolled.current = false;
    const convId = activeConv.id;
    const buyerId = activeConv.buyerId;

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
  }, [activeConv?.id]);

  // 3. Setup WebSocket connection
  const activeConvIdRef = useRef(activeConv?.id);
  const activeChatRef = useRef(activeConv);

  useEffect(() => {
    activeConvIdRef.current = activeConv?.id;
    activeChatRef.current = activeConv;
  }, [activeConv?.id, activeConv]);

  useEffect(() => {
    if (!currentOrg?.id) return;

    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WS: Seller Tab connected to gateway.');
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

    // Receive message status read tick updates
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

  // Join/re-join room when activeConv changes
  useEffect(() => {
    if (socketRef.current && socketRef.current.connected && activeConv?.id) {
      socketRef.current.emit('chat:join', { conversationId: activeConv.id });
    }
  }, [activeConv?.id]);

  // Handle typing triggers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);

    if (!socketRef.current || !activeConv?.id) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('chat:typing', { conversationId: activeConv.id, isTyping: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('chat:typing', { conversationId: activeConv.id, isTyping: false });
    }, 2000);
  };

  // 4. Send Message (combined text & attachment)
  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() && !selectedFile) return;
    if (!activeConv?.id) return;

    const content = inputText.trim();
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      id: tempId,
      conversationId: activeConv.id,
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
    socketRef.current?.emit('chat:typing', { conversationId: activeConv.id, isTyping: false });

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
          conversationId: activeConv.id,
          content: content || null,
          fileUrl: uploadedUrl,
          fileName: selectedFile?.name || null,
          fileType: selectedFile?.type || null,
          fileSize: selectedFile?.size || null,
          role: 'SELLER' as const,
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

  // 5. File share attachment uploader (stores file reference for preview)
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

  const formatPresence = () => {
    if (!opponentPresence) return 'Offline';
    if (opponentPresence.isOnline) return 'Online';
    const lastSeenDate = new Date(opponentPresence.lastSeen);
    return `Last seen ${lastSeenDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div className="flex border border-[#2D332F] rounded-sm bg-[#1A1D1B]/35 backdrop-blur-md h-[calc(100vh-280px)] min-h-[500px] overflow-hidden text-gray-200">
      
      {/* 1. Left Conversation List */}
      <div className="w-[320px] border-r border-[#2D332F] flex flex-col bg-[#111412]/50">
        <div className="px-4 py-3 border-b border-[#2D332F] bg-[#111412]/30 flex items-center justify-between">
          <span className="text-[12px] font-bold text-gray-200">Conversations</span>
          <span className="text-[10px] text-gray-500 font-mono">{conversations.length} Active</span>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#2D332F]/50">
          {error ? (
            <div className="p-4 m-3 rounded bg-red-950/20 border border-red-900/50 text-red-400 text-[11px]">
              <div className="flex gap-1.5 items-center font-bold mb-1">
                <i className="ph ph-warning-circle text-sm shrink-0"></i>
                <span>Error Loading Chats</span>
              </div>
              <p className="opacity-90">{error}</p>
            </div>
          ) : isLoadingConvs ? (
            <div className="p-8 text-center text-[12px] text-gray-500">Loading chats...</div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <i className="ph ph-chats text-3xl mb-2 text-gray-600 block"></i>
              <span className="text-[11px]">No active buyer conversations</span>
            </div>
          ) : (
            conversations.map(conv => {
              const isSelected = activeConv?.id === conv.id;
              const lastMsg = conv.messages?.[0];
              const previewText = lastMsg?.content || (lastMsg?.fileUrl ? 'Shared a file attachment' : 'No messages yet');
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  className={`w-full text-left px-4 py-3 flex gap-3 items-center hover:bg-[#202521]/45 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#252C27] border-l-2 border-emerald-500' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 w-full">
                    <div className="w-8 h-8 rounded-full bg-[#202521] border border-[#2D332F] flex items-center justify-center font-bold text-gray-300 shrink-0">
                      {conv.buyer.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-baseline mb-0.5 w-full">
                        <span className="text-[12px] font-bold text-gray-200 truncate">{conv.buyer.name}</span>
                        <span className="text-[9px] font-mono text-gray-500 shrink-0 ml-2">
                          {conv.updatedAt ? formatSidebarDate(conv.updatedAt) : ''}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 truncate mt-0.5">{previewText}</div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Middle Chat Stream */}
      <div className="flex-1 flex flex-col bg-[#111412]/20">
        {activeConv ? (
          <>
            {/* Active chat header */}
            <div className="px-5 py-3.5 border-b border-[#2D332F] bg-[#111412]/30 flex items-center justify-between">
              <div>
                <div className="font-bold text-[13px] text-gray-100">{activeConv.buyer.name}</div>
                <div className="text-[10px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    opponentPresence?.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-600'
                  }`}></span>
                  <span>{formatPresence()}</span>
                </div>
              </div>
            </div>

            {/* Message window */}
            <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-5 space-y-4">
              {isLoadingMessages ? (
                <div className="h-full flex items-center justify-center text-gray-500">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent mr-2"></div>
                  <span className="text-[11px]">Syncing thread...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-600">
                  <i className="ph ph-chat-text text-4xl mb-2 text-gray-700"></i>
                  <span className="text-[11px]">Chat initialized. Send a message to start dealing.</span>
                </div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.senderType === 'SELLER';
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] p-3 rounded-sm shadow-sm ${
                        isMine 
                          ? 'bg-emerald-600 text-white rounded-br-none'
                          : 'bg-[#202521] border border-[#2D332F] text-gray-200 rounded-bl-none'
                      }`}>
                        
                        {msg.content && (
                          <div className="text-[12px] leading-relaxed break-words whitespace-pre-wrap">{msg.content}</div>
                        )}

                        {/* Attachment view */}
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
                            <div className="mt-1 flex items-center gap-2.5 bg-black/20 p-2 rounded-xs border border-white/5">
                              <div className="w-8 h-8 rounded-sm bg-black/35 flex items-center justify-center text-base shrink-0">
                                <i className="ph ph-file-text"></i>
                              </div>
                              <div className="min-w-0">
                                <a href={msg.fileUrl} target="_blank" rel="noreferrer" className="block text-[11px] font-medium underline truncate hover:text-emerald-300">
                                  {msg.fileName}
                                </a>
                                <span className="text-[9px] text-white/50 block mt-0.5">
                                  {formatFileSize(msg.fileSize)}
                                </span>
                              </div>
                            </div>
                          )
                        )}

                        {/* Status details */}
                        <div className="flex items-center justify-end gap-1.5 mt-1 text-[9px] opacity-70">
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

              {/* Typing bounce */}
              {opponentTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#202521] border border-[#2D332F] p-2.5 rounded-sm rounded-bl-none flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

            </div>

            {/* Selected File Preview */}
            {selectedFile && (
              <div className="px-5 py-2.5 border-t border-[#2D332F] bg-[#111412]/50 flex items-center justify-between gap-3 animate-fadeIn duration-150">
                <div className="flex items-center gap-3 min-w-0">
                  {filePreview ? (
                    <div className="w-10 h-10 rounded-sm border border-[#2D332F] overflow-hidden bg-black/30 shrink-0">
                      <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-sm border border-[#2D332F] bg-[#1A1D1B] flex items-center justify-center text-lg text-gray-500 shrink-0">
                      <i className="ph ph-file-text"></i>
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-gray-200 truncate">{selectedFile.name}</div>
                    <div className="text-[9px] text-gray-500">{formatFileSize(selectedFile.size)}</div>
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

            {/* Footer Input Bar */}
            <form onSubmit={handleSend} className="px-5 py-4 border-t border-[#2D332F] bg-[#111412]/30 flex items-center gap-2">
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
                className="w-9 h-9 rounded-sm bg-[#1A1D1B] border border-[#2D332F] flex items-center justify-center text-gray-400 hover:text-emerald-400 transition-colors disabled:opacity-45 cursor-pointer shrink-0"
              >
                {isUploading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-emerald-500 border-t-transparent" />
                ) : (
                  <i className="ph ph-paperclip text-base"></i>
                )}
              </button>

              <input 
                type="text"
                value={inputText}
                onChange={handleInputChange}
                placeholder="Reply to customer..."
                className="flex-grow h-9 px-3 bg-[#1A1D1B] border border-[#2D332F] rounded-sm text-[12px] text-gray-200 placeholder-gray-600 focus:outline-none focus:border-emerald-500 transition-colors"
              />

              <button
                type="submit"
                disabled={!inputText.trim() && !selectedFile}
                className="w-9 h-9 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:hover:bg-emerald-600 cursor-pointer shrink-0"
              >
                <i className="ph ph-paper-plane-right text-base"></i>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-650">
            <i className="ph ph-chats text-5xl mb-2 text-gray-700"></i>
            <span className="text-[12px]">Select a conversation to start messaging</span>
          </div>
        )}
      </div>

      {/* 3. Right Sidebar Buyer Order History */}
      <div className="w-[320px] border-l border-[#2D332F] flex flex-col bg-[#111412]/50">
        <div className="px-4 py-3 border-b border-[#2D332F] bg-[#111412]/30">
          <span className="text-[12px] font-bold text-gray-200">Customer Order History</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoadingOrders ? (
            <div className="text-center text-[12px] text-gray-500 py-10">Fetching customer orders...</div>
          ) : !activeConv ? (
            <div className="text-center text-[11px] text-gray-600 py-10">No customer selected</div>
          ) : buyerOrders.length === 0 ? (
            <div className="text-center text-[11px] text-gray-600 py-10">
              No orders found for this buyer.
            </div>
          ) : (
            buyerOrders.map(order => (
              <div 
                key={order.id} 
                className="p-3 border border-[#2D332F] bg-[#1A1D1B]/40 rounded-sm space-y-2.5"
              >
                <div className="flex justify-between items-start">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-emerald-400 font-bold block truncate">
                      #{order.id.slice(-8).toUpperCase()}
                    </span>
                    <span className="text-[9px] text-gray-500 block mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded-xs text-[8px] font-bold border ${
                    order.paymentStatus === 'completed' || order.paymentStatus === 'paid'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {order.items.map(item => (
                    <div key={item.id} className="flex gap-2 items-center">
                      <div className="w-8 h-8 rounded-xs bg-[#202521] border border-[#2D332F] overflow-hidden shrink-0 flex items-center justify-center">
                        {item.product.media?.[0] ? (
                          <img src={item.product.media[0]} className="w-full h-full object-cover" />
                        ) : (
                          <i className="ph ph-package text-gray-500 text-sm"></i>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] text-gray-300 font-semibold truncate">
                          {item.product.title}
                        </div>
                        <div className="text-[9px] text-gray-550 mt-0.5">
                          {item.quantity} × Kes {Number(item.price).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#2D332F]/50 pt-2 flex justify-between items-center text-[10px]">
                  <span className="text-gray-500">Total Paid</span>
                  <span className="font-mono text-gray-200 font-bold">
                    Kes {Number(order.totalAmount).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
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
    </div>
  );
}
