'use client';

import React, { useEffect, useState, useRef } from 'react';
import styles from './tickets.module.css';

interface Ticket {
  id: string;
  user: string;
  shop: string;
  subject: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

interface Message {
  id: string;
  sender: string;
  text: string;
  date: string;
}

// Live Chat Session Mock Structure
interface ChatSession {
  id: string;
  name: string;
  isVip: boolean;
  status: 'Active' | 'Wait';
  waitTime?: string;
  lastMessage: string;
  country: string;
  countryCode: string;
  device: string;
  browserIcon: string;
  telemetry: {
    currentUrl: string;
    timeOnSite: string;
  };
  cart: {
    title: string;
    price: string;
    qty: number;
    color: string;
    image: string;
  } | null;
  profile: {
    authStatus: string;
    pastOrders: number;
    ipAddress: string;
  };
  messages: Array<{
    id: string;
    sender: 'bot' | 'user' | 'agent';
    senderName: string;
    text: string;
    date: string;
  }>;
}

export default function TicketsPage() {
  const [activeMainTab, setActiveMainTab] = useState<'tickets' | 'chat'>('tickets');

  // =========================================================================
  // STATE: TICKET MANAGEMENT
  // =========================================================================
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketQueueFilter, setTicketQueueFilter] = useState<'Unassigned' | 'Mine' | 'Pending'>('Unassigned');

  // Composer states
  const [composerMode, setComposerMode] = useState<'public' | 'internal'>('public');
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  // =========================================================================
  // STATE: LIVE CHAT CONSOLE
  // =========================================================================
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([
    {
      id: 'chat-1',
      name: 'Guest_4492',
      isVip: false,
      status: 'Wait',
      waitTime: '2m',
      lastMessage: 'Hi, does the Kyoto Mug ship to London?',
      country: 'UK',
      countryCode: 'gb',
      device: 'Mac',
      browserIcon: 'ph ph-desktop',
      telemetry: {
        currentUrl: '/products/kyoto-mug',
        timeOnSite: '14m 22s',
      },
      cart: {
        title: 'Kyoto Ceramic Mug',
        price: 'KES 3,200',
        qty: 1,
        color: 'Cloud White',
        image: 'https://placehold.co/100x100/E8E6E1/8A9A86?text=Mug',
      },
      profile: {
        authStatus: 'Unauthenticated',
        pastOrders: 0,
        ipAddress: '185.12.33.91',
      },
      messages: [
        {
          id: 'm1',
          sender: 'bot',
          senderName: 'AI Assistant',
          text: 'Hello! How can we help you today?',
          date: '11:20 AM',
        },
        {
          id: 'm2',
          sender: 'user',
          senderName: 'Guest_4492',
          text: 'Hi, does the Kyoto Mug ship to London? And how long does it take?',
          date: '11:21 AM',
        },
      ],
    },
    {
      id: 'chat-2',
      name: 'Emma Watson',
      isVip: true,
      status: 'Active',
      lastMessage: 'Agent: I\'ve applied the discount.',
      country: 'USA',
      countryCode: 'us',
      device: 'iOS',
      browserIcon: 'ph ph-device-mobile',
      telemetry: {
        currentUrl: '/checkout',
        timeOnSite: '32m 45s',
      },
      cart: {
        title: 'Linen Summer Dress',
        price: 'KES 8,500',
        qty: 2,
        color: 'Oatmeal',
        image: 'https://placehold.co/100x100/F4EBE1/B19F82?text=Dress',
      },
      profile: {
        authStatus: 'Authenticated (ID: USR-8821)',
        pastOrders: 4,
        ipAddress: '64.233.160.21',
      },
      messages: [
        {
          id: 'm3',
          sender: 'bot',
          senderName: 'AI Assistant',
          text: 'Hello Emma! How can I assist you with your checkout today?',
          date: '10:45 AM',
        },
        {
          id: 'm4',
          sender: 'user',
          senderName: 'Emma Watson',
          text: 'Hi, my discount code from the influencer invite is not updating on checkout.',
          date: '10:47 AM',
        },
        {
          id: 'm5',
          sender: 'agent',
          senderName: 'Sarah Jones',
          text: 'I have manually verified the influencer invite discount and applied KES 1,700 off to your checkout.',
          date: '10:50 AM',
        },
      ],
    },
  ]);
  const [selectedChatId, setSelectedChatId] = useState<string>('chat-1');
  const [chatInputText, setChatInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Auto-scroll references
  const ticketThreadEndRef = useRef<HTMLDivElement>(null);
  const chatThreadEndRef = useRef<HTMLDivElement>(null);

  // =========================================================================
  // API ACTIONS: TICKETS
  // =========================================================================
  const loadTickets = async () => {
    setIsLoadingTickets(true);
    setTicketsError(null);
    try {
      const res = await fetch('http://localhost:3001/api/moderator/tickets');
      if (!res.ok) {
        throw new Error('Failed to retrieve ticket threads.');
      }
      const data: Ticket[] = await res.json();
      setTickets(data);
      if (data.length > 0 && !selectedTicketId) {
        setSelectedTicketId(data[0].id);
      }
    } catch (err: any) {
      setTicketsError(err.message || 'Error loading tickets inbox.');
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const loadMessages = async (ticketId: string) => {
    setIsLoadingMessages(true);
    setMessagesError(null);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/tickets/${ticketId}/messages`);
      if (!res.ok) {
        throw new Error('Failed to load message registry for this conversation.');
      }
      const data: Message[] = await res.json();
      setMessages(data);
    } catch (err: any) {
      setMessagesError(err.message || 'Error loading messages.');
    } finally {
      setIsLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadTickets();
    
    // Listen to reload header event
    const handleReload = () => {
      loadTickets();
    };
    window.addEventListener('refresh-tickets', handleReload);
    return () => {
      window.removeEventListener('refresh-tickets', handleReload);
    };
  }, []);

  useEffect(() => {
    if (selectedTicketId) {
      loadMessages(selectedTicketId);
    }
  }, [selectedTicketId]);

  // Scroll to bottom on message updates
  useEffect(() => {
    ticketThreadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    chatThreadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatSessions, isTyping]);

  const activeTicket = tickets.find((t) => t.id === selectedTicketId) || null;

  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicketId || isSending) return;

    setIsSending(true);
    try {
      // If internal mode, prefix message content
      const payloadText = composerMode === 'internal' ? `[INTERNAL] ${replyText}` : replyText;

      const res = await fetch(`http://localhost:3001/api/moderator/tickets/${selectedTicketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: payloadText }),
      });
      if (!res.ok) {
        throw new Error('Failed to send reply to user.');
      }
      const result = await res.json();
      setMessages((prev) => [...prev, result.message]);
      setReplyText('');
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    } finally {
      setIsSending(false);
    }
  };

  const handleResolveTicket = async (id: string) => {
    if (isResolving) return;
    setIsResolving(true);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/tickets/${id}/resolve`, {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Failed to resolve support ticket.');
      }
      const result = await res.json();
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: result.status } : t))
      );
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    } finally {
      setIsResolving(false);
    }
  };

  // Keyboard shortcut Ctrl + Enter inside ticket textarea
  const handleTicketKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      handleSendTicketReply(e as any);
    }
  };

  // =========================================================================
  // ACTIONS: LIVE CHAT SIMULATION
  // =========================================================================
  const activeChat = chatSessions.find((s) => s.id === selectedChatId) || null;

  const handleSendChatMessage = () => {
    if (!chatInputText.trim() || !selectedChatId) return;

    const typedText = chatInputText;
    const newMessage = {
      id: Math.random().toString(),
      sender: 'agent' as const,
      senderName: 'Sarah Jones',
      text: typedText,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Update active chat messages
    setChatSessions((prev) =>
      prev.map((s) => {
        if (s.id === selectedChatId) {
          return {
            ...s,
            status: 'Active',
            lastMessage: `Agent (You): ${typedText}`,
            messages: [...s.messages, newMessage],
          };
        }
        return s;
      })
    );
    setChatInputText('');

    // Trigger user reply simulation
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      
      let replyTextMock = "Thanks for the details! I am reviewing it now.";
      if (selectedChatId === 'chat-1') {
        if (typedText.toLowerCase().includes('ship') || typedText.toLowerCase().includes('intl')) {
          replyTextMock = "Perfect! That sounds reasonable. Let me add it to my cart.";
        } else {
          replyTextMock = "Okay, got it. Thank you for answering my questions!";
        }
      } else if (selectedChatId === 'chat-2') {
        replyTextMock = "Excellent! The code applied correctly and I just completed my checkout. You're a lifesaver.";
      }

      const userReply = {
        id: Math.random().toString(),
        sender: 'user' as const,
        senderName: activeChat?.name || 'Guest',
        text: replyTextMock,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatSessions((prev) =>
        prev.map((s) => {
          if (s.id === selectedChatId) {
            return {
              ...s,
              lastMessage: `${s.name}: ${replyTextMock}`,
              messages: [...s.messages, userReply],
            };
          }
          return s;
        })
      );
    }, 1500);
  };

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendChatMessage();
    }
  };

  const handleApplyMacro = (text: string) => {
    if (activeMainTab === 'chat') {
      setChatInputText(text);
    } else {
      setReplyText(text);
    }
  };

  // Filter tickets list based on Search and Tabs
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.user.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      t.subject.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      t.id.toLowerCase().includes(ticketSearch.toLowerCase());

    let matchesTab = true;
    if (ticketQueueFilter === 'Unassigned') {
      matchesTab = t.status === 'open'; // Open queues
    } else if (ticketQueueFilter === 'Mine') {
      matchesTab = t.status === 'open'; // Filter to assigned
    } else if (ticketQueueFilter === 'Pending') {
      matchesTab = t.status === 'resolved'; // Resolved tickets
    }

    return matchesSearch && matchesTab;
  });

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col overflow-hidden bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased">
      
      {/* Sub-Header Tab Navigation */}
      <div className="flex items-center px-6 space-x-6 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19] shrink-0 z-10">
        <button
          onClick={() => setActiveMainTab('tickets')}
          className={`py-3 text-[13px] font-semibold border-b-2 flex items-center cursor-pointer transition-colors ${
            activeMainTab === 'tickets'
              ? 'border-brand-500 text-ink-dark dark:text-gray-100'
              : 'border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
          }`}
        >
          <i className="ph-fill ph-ticket mr-1.5 text-brand-500"></i> Ticket Management
        </button>
        <button
          onClick={() => setActiveMainTab('chat')}
          className={`py-3 text-[13px] font-semibold border-b-2 flex items-center cursor-pointer transition-colors ${
            activeMainTab === 'chat'
              ? 'border-brand-500 text-ink-dark dark:text-gray-100'
              : 'border-transparent text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
          }`}
        >
          <i className="ph-fill ph-chat-circle-dots mr-1.5"></i> Live Chat Console
          <span className="ml-1.5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">
            {chatSessions.filter(s => s.status === 'Wait').length}
          </span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* VIEW 1: TICKET MANAGEMENT */}
      {/* ===================================================================== */}
      <div className={`${styles.viewContent} ${activeMainTab === 'tickets' ? styles.viewContentActive : ''}`}>
        
        {/* Left Pane: Ticket Queue */}
        <div className="w-1/3 min-w-[320px] max-w-[400px] flex flex-col border-r border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card shrink-0">
          
          {/* Queue Filter Panel */}
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19] space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-ink-dark dark:text-gray-100 tracking-tight">Support Tickets</h2>
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={loadTickets}
                  className={`w-7 h-7 flex items-center justify-center rounded-sm text-ink-muted border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card hover:text-ink-dark dark:hover:text-gray-200 hover:bg-surface-bg transition-colors shadow-sm cursor-pointer ${styles.btnPress}`}
                  title="Reload Queue"
                >
                  <i className="ph ph-arrows-clockwise"></i>
                </button>
              </div>
            </div>

            {/* Custom Tab Selectors */}
            <div className="flex bg-gray-150 dark:bg-[#0B0F19] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border gap-0.5 shrink-0 shadow-inner">
              {([
                { key: 'Unassigned', label: 'Unassigned', count: tickets.filter(t => t.status === 'open').length, activeColor: 'text-amber-600 dark:text-amber-400', badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400' },
                { key: 'Mine', label: 'Mine', count: tickets.filter(t => t.status === 'open').length, activeColor: 'text-brand-600 dark:text-brand-400', badgeColor: 'bg-brand-100 text-brand-800 dark:bg-brand-500/10 dark:text-brand-400' },
                { key: 'Pending', label: 'Solved', count: tickets.filter(t => t.status === 'resolved').length, activeColor: 'text-emerald-600 dark:text-emerald-400', badgeColor: 'bg-emerald-100 text-emerald-808 dark:bg-emerald-500/10 dark:text-emerald-400' }
              ] as const).map((tab) => {
                const isActive = ticketQueueFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTicketQueueFilter(tab.key)}
                    className={`flex-1 flex items-center justify-center space-x-1.5 px-2 py-1 text-[11px] font-bold rounded-xs transition-all duration-200 cursor-pointer ${
                      isActive
                        ? `bg-white dark:bg-[#1E293B] ${tab.activeColor} shadow-md`
                        : 'text-ink-muted dark:text-gray-450 hover:text-ink-dark dark:hover:text-gray-100 hover:bg-white/50 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-full font-semibold ${tab.badgeColor}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative">
              <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
              <input
                type="text"
                placeholder="Search ticket ID, email, subject..."
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                className="w-full pl-7 pr-3 py-1.5 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-sm text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all shadow-sm placeholder:text-ink-muted"
              />
            </div>
          </div>

          {/* Ticket Queue List */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-150 dark:divide-[#1C2738]">
            {isLoadingTickets ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="p-4 space-y-2.5 animate-pulse">
                  <div className="flex justify-between">
                    <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-1/3"></div>
                    <div className="h-3 bg-gray-250 dark:bg-dark-border rounded w-10"></div>
                  </div>
                  <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-3/4"></div>
                  <div className="h-3.5 bg-gray-250 dark:bg-dark-border rounded w-full"></div>
                </div>
              ))
            ) : filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-ink-muted dark:text-gray-500">
                No tickets in this queue folder.
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected = ticket.id === selectedTicketId;
                return (
                  <div
                    key={ticket.id}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`${styles.queueItem} ${isSelected ? styles.queueItemActive : ''} p-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-[#1C2738]/50`}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100 leading-tight">
                        {ticket.user}
                      </span>
                      <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">
                        {ticket.createdAt}
                      </span>
                    </div>
                    <h4 className="text-[13px] font-semibold text-ink-dark dark:text-gray-200 truncate mb-1">
                      {ticket.subject}
                    </h4>
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex space-x-1.5">
                        <span className={`px-1.5 py-0.5 rounded-xs text-[8px] font-bold uppercase tracking-wider border ${
                          ticket.status === 'open'
                            ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200'
                            : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200'
                        }`}>
                          {ticket.status}
                        </span>
                        <span className="bg-gray-100 text-ink-muted dark:bg-[#1C2738] dark:text-gray-400 px-1.5 py-0.5 rounded-xs text-[8px] font-bold uppercase tracking-widest border border-gray-200 dark:border-dark-border">
                          Shop: {ticket.shop}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">
                        #{ticket.id.slice(-6).toUpperCase()}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Ticket Detail & Composer */}
        <div className="flex-1 flex flex-col overflow-hidden bg-surface-bg dark:bg-dark-bg">
          {activeTicket ? (
            <>
              {/* Ticket Header & Assignment Controls */}
              <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card flex items-center justify-between shrink-0 shadow-sm z-10">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center text-brand-700 dark:text-brand-400 font-bold text-[13px] border border-brand-200 dark:border-brand-500/30">
                    {activeTicket.user
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <h2 className="text-[15px] font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none mb-1">
                      {activeTicket.subject}
                    </h2>
                    <div className="flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-500">
                      <span>Opened by {activeTicket.user}</span>
                      <span>•</span>
                      <span className="font-mono">#{activeTicket.id}</span>
                    </div>
                  </div>
                </div>

                {/* Assignment Tools */}
                <div className="flex items-center space-x-3">
                  <div className="flex flex-col space-y-0.5">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest text-right">Assignee</span>
                    <select className="pl-2 pr-6 py-0.5 bg-surface-bg dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] font-medium text-ink-dark dark:text-gray-200 focus:outline-none cursor-pointer">
                      <option>Sarah Jones (You)</option>
                      <option>Unassigned</option>
                      <option>Finance Team</option>
                    </select>
                  </div>
                  <div className="flex flex-col space-y-0.5">
                    <span className="text-[8px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest text-right">Status</span>
                    <select
                      value={activeTicket.status === 'resolved' ? 'Solved' : 'Open'}
                      onChange={() => handleResolveTicket(activeTicket.id)}
                      className={`pl-2 pr-6 py-0.5 border rounded-xs text-[11px] font-bold focus:outline-none cursor-pointer ${
                        activeTicket.status === 'resolved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-250 text-emerald-700 dark:text-emerald-400'
                          : 'bg-red-50 dark:bg-red-950/20 border-red-250 text-red-700 dark:text-red-400'
                      }`}
                    >
                      <option value="Open">Open</option>
                      <option value="Solved">Solved</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Chat Thread */}
              <div className="flex-1 overflow-y-auto p-6 bg-[#FAFAFA] dark:bg-[#0B0F19]/30 space-y-6">
                
                {/* Messages Loop */}
                {isLoadingMessages ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    <i className="ph ph-circle-notch animate-spin text-2xl text-brand-500"></i>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-ink-muted dark:text-gray-500 py-12">
                    No message history.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isModerator = msg.sender === 'Platform Moderator';
                    // Parse custom internal note marker
                    const isInternal = msg.text.startsWith('[INTERNAL]');
                    const parsedText = isInternal ? msg.text.replace('[INTERNAL]', '').trim() : msg.text;

                    return (
                      <div key={msg.id} className={`flex flex-col ${isModerator ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center space-x-2 mb-1.5 text-[10px] text-ink-muted dark:text-gray-500 font-mono">
                          <span className="font-bold">{isInternal ? `${msg.sender} (Internal)` : msg.sender}</span>
                          <span>•</span>
                          <span>{msg.date}</span>
                        </div>
                        <div className={`${styles.msgBubble} ${
                          isInternal
                            ? styles.msgInternal
                            : isModerator
                            ? styles.msgOut
                            : styles.msgIn
                        }`}>
                          {isInternal && <strong className="block text-[10px] text-amber-700 dark:text-amber-400 uppercase mb-1">Internal Note</strong>}
                          <p className="whitespace-pre-wrap">{parsedText}</p>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* AI System Event Indicator */}
                <div className="flex items-center justify-center my-4">
                  <div className="bg-gray-200 dark:bg-dark-border h-px flex-1 mx-4"></div>
                  <span className="flex items-center text-[9px] font-mono text-ink-muted dark:text-gray-500 bg-white dark:bg-[#131C2A] px-2 py-0.5 rounded-sm border border-gray-200 dark:border-dark-border shadow-sm">
                    <i className="ph-fill ph-robot mr-1.5 text-brand-500"></i> AI Tagged: "Finance", "M-Pesa", "Refund"
                  </span>
                  <div className="bg-gray-200 dark:bg-dark-border h-px flex-1 mx-4"></div>
                </div>

                <div ref={ticketThreadEndRef} />
              </div>

              {/* Rich Text Composer */}
              <div className="bg-white dark:bg-dark-card border-t border-gray-200 dark:border-dark-border shrink-0 flex flex-col shadow-dense">
                
                {/* Composer Tabs */}
                <div className="flex border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19] px-4 shrink-0">
                  <button
                    onClick={() => setComposerMode('public')}
                    className={`${styles.composerTab} ${composerMode === 'public' ? styles.composerTabActive : 'text-ink-muted dark:text-gray-500'} px-4 py-2.5 text-[11px] uppercase tracking-wider font-semibold cursor-pointer`}
                  >
                    Public Reply
                  </button>
                  <button
                    onClick={() => setComposerMode('internal')}
                    className={`${styles.composerTab} ${composerMode === 'internal' ? styles.composerTabInternalActive : 'text-ink-muted dark:text-gray-500'} px-4 py-2.5 text-[11px] uppercase tracking-wider font-semibold cursor-pointer`}
                  >
                    Internal Note
                  </button>
                </div>

                {/* Composer Toolbar */}
                <div className="flex items-center space-x-1 px-4 py-1.5 border-b border-gray-150 dark:border-dark-border shrink-0">
                  <button
                    onClick={() => handleApplyMacro("Hello! Thanks for reaching out. How can I help you today?")}
                    className="px-2 py-1 bg-slate-50 dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 rounded-sm text-[10px] font-semibold cursor-pointer flex items-center hover:bg-slate-100 transition-colors"
                  >
                    /greeting
                  </button>
                  <button
                    onClick={() => handleApplyMacro("Yes, we ship internationally! Shipping to the UK takes 3-5 business days via Courier.")}
                    className="px-2 py-1 bg-slate-50 dark:bg-[#1C2738] border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-300 rounded-sm text-[10px] font-semibold cursor-pointer flex items-center hover:bg-slate-100 transition-colors"
                  >
                    /shipping_intl
                  </button>
                  <div className="w-px h-4 bg-gray-250 dark:bg-dark-border mx-2"></div>
                  <span className="text-[10px] text-ink-muted dark:text-gray-500">Macros</span>
                </div>

                {/* Text Area Input */}
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={handleTicketKeyDown}
                  placeholder={
                    composerMode === 'public'
                      ? "Type your response to the user... (Ctrl+Enter to send)"
                      : "Write an internal staff note... (Internal only)"
                  }
                  className={`w-full p-4 bg-transparent text-[13px] text-ink-dark dark:text-gray-100 focus:outline-none resize-none leading-relaxed ${
                    composerMode === 'internal' ? 'bg-amber-500/5 dark:bg-amber-950/15' : ''
                  }`}
                  disabled={isSending}
                />

                {/* Composer Footer Actions */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAFAFA] dark:bg-[#0B0F19] border-t border-gray-150 dark:border-dark-border shrink-0">
                  <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">
                    Ctrl + Enter to send
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handleSendTicketReply}
                      disabled={isSending || !replyText.trim()}
                      className={`px-4 py-1.5 text-white font-bold rounded-sm text-[12px] cursor-pointer shadow-sm ${
                        composerMode === 'internal'
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-brand-500 hover:bg-brand-600'
                      }`}
                    >
                      {isSending ? 'Sending...' : composerMode === 'internal' ? 'Add Note' : 'Send Reply'}
                    </button>
                  </div>
                </div>

              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center space-y-3 bg-gray-50 dark:bg-[#0F1110]/50 text-ink-muted dark:text-gray-500">
              <i className="ph ph-ticket text-4xl text-gray-300 dark:text-gray-700 animate-pulse"></i>
              <span className="font-semibold text-[13px]">Select a support ticket to start review.</span>
            </div>
          )}
        </div>

      </div>

      {/* ===================================================================== */}
      {/* VIEW 2: LIVE CHAT CONSOLE */}
      {/* ===================================================================== */}
      <div className={`${styles.viewContent} ${activeMainTab === 'chat' ? styles.viewContentActive : ''}`}>
        
        {/* Left Pane: Active Chat Sessions */}
        <div className="w-1/4 min-w-[280px] max-w-[320px] flex flex-col border-r border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card shrink-0">
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#0B0F19] flex justify-between items-center shrink-0">
            <h2 className="text-[12px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider">Live Queue</h2>
            <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-bold flex items-center border border-emerald-200 dark:border-emerald-500/20">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1"></div> Receiving
            </span>
          </div>

          {/* Active Chats Loop */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-150 dark:divide-[#1C2738]">
            {chatSessions.map((session) => {
              const isSelected = session.id === selectedChatId;
              return (
                <div
                  key={session.id}
                  onClick={() => setSelectedChatId(session.id)}
                  className={`${styles.queueItem} ${isSelected ? styles.queueItemActive : ''} p-3 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-[#1C2738]/50`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100 truncate max-w-[120px]">
                        {session.name}
                      </span>
                      {session.isVip && (
                        <i className="ph-fill ph-star text-amber-500 text-[10px]" title="VIP Customer"></i>
                      )}
                    </div>
                    {session.status === 'Wait' ? (
                      <span className="text-[9px] font-mono text-red-600 dark:text-red-400 font-bold bg-red-50 dark:bg-red-500/10 px-1 py-0.2 rounded-xs border border-red-200/20">
                        Wait: {session.waitTime}
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">Active</span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted dark:text-gray-500 truncate mt-1">
                    {session.lastMessage}
                  </p>
                  
                  {/* Telemetry metadata tags */}
                  <div className="flex items-center space-x-1.5 text-[9px] text-ink-muted dark:text-gray-500 font-mono bg-surface-bg dark:bg-[#131C2A] px-1.5 py-0.5 w-fit rounded-xs border border-gray-150 dark:border-dark-border mt-2.5">
                    <i className="ph-fill ph-map-pin"></i> <span>{session.country}</span>
                    <span className="mx-0.5">•</span>
                    <i className={session.browserIcon}></i> <span>{session.device}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Middle Pane: Chat Interface */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#FAFAFA] dark:bg-dark-bg border-r border-gray-200 dark:border-dark-border">
          {activeChat ? (
            <>
              {/* Chat Session Header */}
              <div className="h-14 border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card flex items-center justify-between px-4 shrink-0 shadow-sm z-10">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-[#1C2738] flex items-center justify-center text-brand-700 dark:text-gray-400 font-bold text-[11px]">
                    {activeChat.name[0]}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100 leading-tight">
                      {activeChat.name}
                    </span>
                    <span className="text-[10px] text-ink-muted dark:text-gray-500 flex items-center mt-0.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></div> Online
                    </span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => alert("Transferring session to Tier-2 Queue...")}
                    className="px-3 py-1.5 bg-surface-bg dark:bg-[#131C2A] border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-200 text-[11px] font-bold rounded-sm shadow-sm hover:bg-gray-50 dark:hover:bg-dark-hover cursor-pointer"
                  >
                    Transfer
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("End live session and close chat?")) {
                        alert("Session finalized.");
                      }
                    }}
                    className="px-3 py-1.5 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400 text-[11px] font-bold rounded-sm shadow-sm hover:bg-red-100 dark:hover:bg-red-900/20 cursor-pointer"
                  >
                    End Chat
                  </button>
                </div>
              </div>

              {/* Chat Stream messages list */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col bg-[#FAFAFA] dark:bg-[#0B0F19]/20">
                <div className="flex items-center justify-center my-1.5">
                  <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500 bg-white dark:bg-dark-card px-2 py-0.5 rounded-sm border border-gray-150 dark:border-dark-border shadow-sm">
                    Chat initiated • Connected to agent Sarah Jones
                  </span>
                </div>

                {activeChat.messages.map((m) => {
                  const isAgent = m.sender === 'agent' || m.sender === 'bot';
                  return (
                    <div
                      key={m.id}
                      className={`flex items-end space-x-2 ${isAgent ? 'justify-start' : 'justify-start'}`}
                    >
                      <div className="w-6 h-6 rounded-full bg-brand-50 dark:bg-[#1C2738] flex items-center justify-center text-[10px] shrink-0 border border-brand-100 dark:border-dark-border">
                        {m.sender === 'bot' ? (
                          <i className="ph-fill ph-robot text-brand-600"></i>
                        ) : (
                          m.senderName[0]
                        )}
                      </div>
                      <div className={`${styles.msgBubble} ${isAgent ? styles.msgOut : styles.msgIn}`}>
                        <span className="block text-[9px] text-ink-muted dark:text-gray-400 font-mono mb-0.5">
                          {m.senderName} • {m.date}
                        </span>
                        <p>{m.text}</p>
                      </div>
                    </div>
                  );
                })}

                {/* Real-time Simulated Typing indicator bubble */}
                {isTyping && (
                  <div className="flex items-end space-x-2 opacity-60">
                    <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center text-[10px] shrink-0">
                      {activeChat.name[0]}
                    </div>
                    <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border px-3 py-2 rounded-full flex items-center space-x-1 shadow-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                )}

                <div ref={chatThreadEndRef} />
              </div>

              {/* Fast Composer & Quick Macros */}
              <div className="bg-white dark:bg-dark-card border-t border-gray-200 dark:border-dark-border p-3 shrink-0">
                <div className="flex items-center space-x-2 mb-2 overflow-x-auto hide-scrollbar">
                  <button
                    onClick={() => handleApplyMacro("Yes, we ship internationally! Shipping to the UK takes 3-5 business days via Courier.")}
                    className="shrink-0 text-[10px] font-semibold text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/30 px-2.5 py-1 rounded-full hover:bg-brand-100 cursor-pointer"
                  >
                    /shipping_intl
                  </button>
                  <button
                    onClick={() => handleApplyMacro("Hello! Thanks for reaching out. How can I help you today?")}
                    className="shrink-0 text-[10px] font-semibold text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/30 px-2.5 py-1 rounded-full hover:bg-brand-100 cursor-pointer"
                  >
                    /greeting
                  </button>
                </div>

                {/* Input Controls */}
                <div className="flex items-end space-x-2">
                  <div className="flex-1 bg-surface-bg dark:bg-[#0B0F19] border border-gray-200 dark:border-dark-border rounded-sm flex items-center focus-within:border-brand-500 transition-colors shadow-inner">
                    <textarea
                      rows={1}
                      value={chatInputText}
                      onChange={(e) => setChatInputText(e.target.value)}
                      onKeyDown={handleChatKeyDown}
                      placeholder="Type a response to live customer..."
                      className="w-full bg-transparent text-[13px] text-ink-dark dark:text-gray-100 px-3 py-2 focus:outline-none resize-none placeholder:text-ink-muted max-h-[80px]"
                    />
                  </div>
                  <button
                    onClick={handleSendChatMessage}
                    className="w-10 h-9 bg-brand-500 text-white rounded-sm flex items-center justify-center hover:bg-brand-600 transition-colors shadow-sm shrink-0 cursor-pointer"
                  >
                    <i className="ph-fill ph-paper-plane-tilt text-sm"></i>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-ink-muted">
              Select a conversation from the live queue.
            </div>
          )}
        </div>

        {/* Right Pane: Customer Live Context */}
        <div className="w-1/4 min-w-[280px] max-w-[320px] flex flex-col bg-surface-bg dark:bg-[#0B0F19] shrink-0 overflow-y-auto">
          {activeChat && (
            <div className="p-4 space-y-4">
              
              {/* Telemetry Tracking */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-3 shadow-dense">
                <h3 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-2 flex items-center">
                  <i className="ph-fill ph-broadcast text-brand-500 mr-1.5 animate-pulse"></i> Live Telemetry
                </h3>
                <div className="flex flex-col space-y-2 text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="text-ink-muted dark:text-gray-500">Current URL</span>
                    <span className="font-mono text-brand-600 dark:text-brand-400 truncate w-32 text-right">
                      {activeChat.telemetry.currentUrl}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-muted dark:text-gray-500">Time on Site</span>
                    <span className="font-mono text-ink-dark dark:text-gray-200">
                      {activeChat.telemetry.timeOnSite}
                    </span>
                  </div>
                </div>
              </div>

              {/* Active Cart */}
              {activeChat.cart && (
                <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense overflow-hidden">
                  <div className="bg-[#FAFAFA] dark:bg-[#131C2A] p-2.5 border-b border-gray-150 dark:border-dark-border flex justify-between items-center">
                    <h3 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest flex items-center">
                      <i className="ph-fill ph-shopping-cart mr-1.5"></i> Active Cart
                    </h3>
                    <span className="font-mono text-[11px] font-bold text-ink-dark dark:text-gray-100">
                      {activeChat.cart.price}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="flex items-start space-x-3">
                      <img
                        src={activeChat.cart.image}
                        alt="Cart item"
                        className="w-10 h-10 rounded-xs border border-gray-200 dark:border-dark-border mix-blend-multiply dark:mix-blend-normal shrink-0"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-medium text-ink-dark dark:text-gray-200 leading-tight truncate">
                          {activeChat.cart.title}
                        </span>
                        <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500 mt-1">
                          Qty: {activeChat.cart.qty} • {activeChat.cart.color}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Visitor profile and geo context */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-dense p-4">
                <h3 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-3">
                  Visitor Profile
                </h3>
                <div className="grid grid-cols-2 gap-3.5 text-[11px]">
                  <div className="flex flex-col">
                    <span className="text-ink-muted dark:text-gray-500 mb-0.5">Status</span>
                    <span className="font-medium text-ink-dark dark:text-gray-200 truncate">
                      {activeChat.profile.authStatus}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-ink-muted dark:text-gray-500 mb-0.5">Past Orders</span>
                    <span className="font-mono text-ink-dark dark:text-gray-200">
                      {activeChat.profile.pastOrders}
                    </span>
                  </div>
                  <div className="flex flex-col col-span-2">
                    <span className="text-ink-muted dark:text-gray-500 mb-0.5">IP Address</span>
                    <span className="font-mono text-ink-dark dark:text-gray-200 flex items-center">
                      {activeChat.profile.ipAddress}
                      <img
                        src={`https://flagcdn.com/w20/${activeChat.countryCode}.png`}
                        alt={activeChat.country}
                        className="w-3.5 h-auto ml-1.5 opacity-80 border border-gray-150"
                      />
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>

      </div>

    </div>
  );
}
