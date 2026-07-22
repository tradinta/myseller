'use client';

import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { authClient } from '@/lib/auth-client';
import Link from 'next/link';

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

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
  sellerName: string;
}

export default function ChatModal({
  isOpen,
  onClose,
  organizationId,
  sellerName,
}: ChatModalProps) {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  const [conversation, setConversation] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [sellerPresence, setSellerPresence] = useState<{ isOnline: boolean; lastSeen: string } | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [opponentTyping, setOpponentTyping] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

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

  const scrollToBottom = (behavior: 'smooth' | 'auto' = 'smooth') => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  const fetchSellerPresence = async () => {
    if (!organizationId) return;
    try {
      const res = await fetch(`${API_URL}/chat/presence/org/${organizationId}`, {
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

  // 1. Fetch or create conversation and historical messages
  useEffect(() => {
    if (!isOpen || !userId || !organizationId) return;

    async function initChat() {
      setIsLoading(true);
      try {
        // Fetch seller presence
        await fetchSellerPresence();

        // Get or create conversation
        const convRes = await fetch(`${API_URL}/chat/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ organizationId }),
          credentials: 'include',
        });
        if (!convRes.ok) throw new Error('Failed to load/create conversation');
        const conv = await convRes.json();
        setConversation(conv);

        // Fetch messages
        const msgRes = await fetch(`${API_URL}/chat/conversations/${conv.id}/messages`, {
          credentials: 'include',
        });
        if (msgRes.ok) {
          const msgs = await msgRes.json();
          setMessages(msgs);
        }

        // Mark as read on entry
        await fetch(`${API_URL}/chat/conversations/${conv.id}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'BUYER' }),
          credentials: 'include',
        });
      } catch (err) {
        console.error('Chat init error:', err);
      } finally {
        setIsLoading(false);
        setTimeout(scrollToBottom, 100);
      }
    }

    initChat();
  }, [isOpen, userId, organizationId]);

  // 2. Connect to Socket.io for Realtime
  useEffect(() => {
    if (!isOpen || !userId || !conversation?.id) return;

    const socketUrl = API_URL.replace('/api', '');
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WS: Chat connected.');
      socket.emit('chat:join', { conversationId: conversation.id });
    });

    const handleIncomingMessage = (data: { message: Message; conversationId: string }) => {
      if (data.conversationId === conversation.id) {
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

        // If the message is from the seller, mark as read
        if (data.message.senderType === 'SELLER') {
          fetch(`${API_URL}/chat/conversations/${conversation.id}/read`, {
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

    // Receive status updates (Read tick changes)
    socket.on('chat:status_update', (data: { conversationId: string; status: 'READ' }) => {
      if (data.conversationId === conversation.id) {
        setMessages(prev => prev.map(m => m.senderType === 'BUYER' ? { ...m, status: 'READ' } : m));
      }
    });

    // Receive typing state
    socket.on('chat:typing', (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (data.conversationId === conversation.id && data.userId !== userId) {
        setOpponentTyping(data.isTyping);
        setTimeout(scrollToBottom, 50);
      }
    });

    // Update presence on broadcast
    socket.on('presence:status', () => {
      fetchSellerPresence();
    });

    return () => {
      socket.disconnect();
    };
  }, [isOpen, userId, conversation?.id]);

  // Handle typing throttling
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);

    if (!socketRef.current || !conversation?.id) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('chat:typing', { conversationId: conversation.id, isTyping: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('chat:typing', { conversationId: conversation.id, isTyping: false });
    }, 2000);
  };

  // 3. File selection handler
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

  // 4. Send message (text and/or attachment combined)
  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() && !selectedFile) return;
    if (!conversation?.id || !userId) return;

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

    // Optimistically add message and scroll to bottom
    setMessages(prev => [...prev, optimisticMessage]);
    setTimeout(scrollToBottom, 50);

    setInputText('');
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socketRef.current?.emit('chat:typing', { conversationId: conversation.id, isTyping: false });

    try {
      let uploadedUrl = null;
      if (selectedFile) {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', selectedFile);

        const res = await fetch(`${API_URL}/upload?folder=chat`, {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });
        if (!res.ok) throw new Error('File upload failed');
        const uploadData = await res.json();
        uploadedUrl = uploadData.url;
        setIsUploading(false);
      }

      const res = await fetch(`${API_URL}/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversation.id,
          content: content || null,
          fileUrl: uploadedUrl,
          fileName: selectedFile?.name || null,
          fileType: selectedFile?.type || null,
          fileSize: selectedFile?.size || null,
          role: 'BUYER' as const,
        }),
        credentials: 'include',
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? msg : m));
        setTimeout(scrollToBottom, 50);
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-ink-dark/60 backdrop-blur-sm transition-opacity duration-300" 
        onClick={onClose} 
      />

      {/* Modal Box styled like RatingWizardModal */}
      <div className="relative w-full max-w-[420px] bg-white dark:bg-dark-bg rounded-xl shadow-2xl h-[550px] flex flex-col border border-gray-200 dark:border-dark-border animate-pop-in text-ink-dark dark:text-gray-100 overflow-hidden">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between bg-surface-bg dark:bg-[#121413]/40 pr-12">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 flex items-center justify-center font-bold text-brand-600 dark:text-brand-400">
              {sellerName.charAt(0)}
            </div>
            <div>
              <div className="font-bold text-ink-dark dark:text-gray-250 text-xs">{sellerName}</div>
              <div className="text-[10px] text-ink-muted dark:text-gray-500 flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${
                  sellerPresence?.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                }`}></span>
                <span>{formatSellerPresence()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Absolute Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors cursor-pointer"
        >
          <i className="ph-bold ph-x text-sm"></i>
        </button>

        {/* Auth protection check */}
        {!userId ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-dark-bg">
            <i className="ph ph-lock text-4xl text-ink-muted/50 mb-3"></i>
            <h3 className="font-bold text-ink-dark dark:text-gray-200 mb-1 text-sm">Authentication Required</h3>
            <p className="text-[12px] text-ink-muted dark:text-gray-400 mb-6 max-w-xs leading-relaxed">
              You need to sign in to start a secure conversation with the seller of this product.
            </p>
            <Link 
              href={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
              className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-[12px] rounded-lg transition-colors btn-press text-center inline-block"
            >
              Sign In to Message Seller
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex-1 flex items-center justify-center text-ink-muted">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-brand-500 border-t-transparent mr-2"></div>
            <span className="text-[12px]">Connecting with seller...</span>
          </div>
        ) : (
          <>
            {/* Messages Body */}
            <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-white/[0.01] dark:bg-dark-bg/[0.01]">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-ink-muted dark:text-gray-500">
                  <i className="ph ph-chats text-4xl mb-2 text-ink-muted/30 block"></i>
                  <span className="text-[11px]">Send a message to start dealing with {sellerName}.</span>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderType === 'BUYER';
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-xl p-3 shadow-xs ${
                        isMine 
                          ? 'bg-brand-500 text-white rounded-br-none' 
                          : 'bg-[#F3F2EE] dark:bg-[#1C201D] text-ink-dark dark:text-gray-200 rounded-bl-none border border-gray-200/50 dark:border-dark-border/40'
                      }`}>
                        
                        {/* Text Content */}
                        {msg.content && (
                          <div className="text-[12px] leading-relaxed break-words whitespace-pre-wrap">{msg.content}</div>
                        )}

                        {/* File Attachment */}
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

                        {/* Timestamp & status */}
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

              {/* Counterpart Typing indicator */}
              {opponentTyping && (
                <div className="flex justify-start items-center gap-2">
                  <div className="bg-[#F3F2EE] dark:bg-[#1C201D] border border-gray-200/50 dark:border-dark-border/40 p-2.5 rounded-xl rounded-bl-none flex items-center gap-1 select-none">
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Selected File Preview */}
            {selectedFile && (
              <div className="px-5 py-2.5 border-t border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-white/[0.02] flex items-center justify-between gap-3 animate-fadeIn duration-150">
                <div className="flex items-center gap-3 min-w-0">
                  {filePreview ? (
                    <div className="w-10 h-10 rounded-sm border border-gray-200 dark:border-dark-border overflow-hidden bg-black/10 shrink-0">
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

            {/* Input Bar */}
            <form onSubmit={handleSend} className="px-5 py-4 border-t border-gray-200 dark:border-dark-border bg-surface-bg dark:bg-[#121413]/30 flex items-center gap-2">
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
                className="w-9 h-9 rounded-lg bg-white dark:bg-dark-card border border-gray-250 dark:border-dark-border flex items-center justify-center text-ink-muted hover:text-brand-500 dark:hover:text-brand-400 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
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
                className="flex-grow h-9 px-3 bg-white dark:bg-dark-card border border-gray-250 dark:border-dark-border rounded-lg text-[12px] text-ink-dark dark:text-gray-100 placeholder-ink-muted/65 focus:outline-none focus:border-brand-500 transition-colors"
              />

              <button 
                type="submit" 
                disabled={!inputText.trim() && !selectedFile}
                className="w-9 h-9 rounded-lg bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:hover:bg-brand-500 cursor-pointer shrink-0"
              >
                <i className="ph ph-paper-plane-right text-base"></i>
              </button>
            </form>
          </>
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
    </div>
  );
}
