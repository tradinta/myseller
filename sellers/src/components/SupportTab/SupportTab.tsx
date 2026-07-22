'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import styles from './SupportTab.module.css';

interface Message {
  id?: string;
  sender: 'user' | 'agent';
  name: string;
  avatar: string;
  time: string;
  content: string;
}

interface Ticket {
  id: string;
  title: string;
  topic: string;
  status: 'Action Needed' | 'In Progress' | 'Resolved';
  updatedAt: string;
  messages: Message[];
}

export default function SupportTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: session } = authClient.useSession();

  const [activeSection, setActiveSection] = useState<'tickets' | 'guide'>('tickets');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  
  // Modals & Inline Form States
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('Verification & Store Profile');
  const [newDescription, setNewDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Live Concierge Chat Modal State (Realtime chat with Platform Moderator)
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ id: string; sender: 'moderator' | 'user'; text: string; time: string }[]>([]);
  const [typedChat, setTypedChat] = useState('');
  const [activeChatTicketId, setActiveChatTicketId] = useState<string | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  // Listen to Topbar "Submit Ticket" button click event
  useEffect(() => {
    const handleOpenModal = () => {
      setIsNewTicketModalOpen(true);
      setSubmitError(null);
      setSubmitSuccess(false);
    };
    window.addEventListener('open-new-ticket-modal', handleOpenModal);
    return () => {
      window.removeEventListener('open-new-ticket-modal', handleOpenModal);
    };
  }, []);

  // Fetch real tickets submitted to Platform Moderator
  const fetchSellerTickets = async () => {
    if (!activeOrg?.id) return;
    try {
      setIsLoadingTickets(true);
      const res = await fetch(`${API_URL}/moderator/seller-tickets/${activeOrg.id}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
        if (data.length > 0 && !activeChatTicketId) {
          setActiveChatTicketId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load seller tickets:', err);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  useEffect(() => {
    fetchSellerTickets();
  }, [activeOrg?.id]);

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('color-theme', isDark ? 'dark' : 'light');
  };

  // Submit New Ticket to Platform Moderator
  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);

    if (!newDescription.trim()) {
      setSubmitError('Please describe what you need help with.');
      return;
    }

    if (!activeOrg?.id) {
      setSubmitError('Active storefront organization is required. Please select or create an organization first.');
      return;
    }

    setIsSubmitting(true);
    const topicLabel = newTopic || 'General Store Assistance';
    const ticketTitle = newTitle.trim() ? newTitle.trim() : `${topicLabel} Ticket`;

    try {
      const res = await fetch(`${API_URL}/moderator/create-ticket`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: activeOrg.id,
          userId: session?.user?.id,
          title: ticketTitle,
          topic: topicLabel,
          description: newDescription
        })
      });

      if (res.ok) {
        const data = await res.json();
        setTickets(prev => [data.ticket, ...prev]);
        setNewTitle('');
        setNewDescription('');
        setSubmitSuccess(true);
        fetchSellerTickets();
        
        setTimeout(() => {
          setIsNewTicketModalOpen(false);
          setSubmitSuccess(false);
        }, 1500);
      } else {
        const errData = await res.json().catch(() => ({}));
        setSubmitError(errData.message || 'Failed to submit ticket to platform moderator.');
      }
    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred while connecting to the moderator server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Send Reply in Ticket Thread to Platform Moderator
  const [replyText, setReplyText] = useState('');
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;

    const targetId = selectedTicket.id;
    const msgText = replyText;
    setReplyText('');

    try {
      const res = await fetch(`${API_URL}/moderator/tickets/${targetId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: msgText,
          senderId: session?.user?.id || 'seller_user',
          senderType: 'SELLER'
        })
      });

      if (res.ok) {
        const data = await res.json();
        const newMsg: Message = {
          id: data.message.id,
          sender: 'user',
          name: session?.user?.name || 'Owner',
          avatar: session?.user?.image || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&h=100&q=80',
          time: 'Just now',
          content: msgText
        };

        const updatedTicket = {
          ...selectedTicket,
          updatedAt: 'Just now',
          messages: [...selectedTicket.messages, newMsg]
        };

        setSelectedTicket(updatedTicket);
        setTickets(prev => prev.map(t => t.id === targetId ? updatedTicket : t));
      }
    } catch (err) {
      console.error('Failed to send reply:', err);
    }
  };

  // Realtime Live Chat Submission with Platform Moderator
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedChat.trim() || !activeOrg?.id) return;

    const textMsg = typedChat;
    setTypedChat('');

    try {
      let targetConvId = activeChatTicketId;
      if (!targetConvId) {
        const createRes = await fetch(`${API_URL}/moderator/create-ticket`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orgId: activeOrg.id,
            userId: session?.user?.id,
            title: 'Live Chat Session',
            topic: 'Platform Support',
            description: textMsg
          })
        });
        if (createRes.ok) {
          const cData = await createRes.json();
          targetConvId = cData.ticket.id;
          setActiveChatTicketId(targetConvId);
        }
      } else {
        await fetch(`${API_URL}/moderator/tickets/${targetConvId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: textMsg,
            senderId: session?.user?.id || 'seller_user',
            senderType: 'SELLER'
          })
        });
      }

      setChatMessages(prev => [...prev, {
        id: `chat-${Date.now()}`,
        sender: 'user',
        text: textMsg,
        time: 'Just now'
      }]);

      fetchSellerTickets();
    } catch (err) {
      console.error('Failed to send chat:', err);
    }
  };

  // Filtered Tickets
  const filteredTickets = tickets.filter(t => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q) || (t.topic && t.topic.toLowerCase().includes(q));
  });

  return (
    <div className={styles.container}>

      {/* Sub-Header Section Switcher */}
      <div className={styles.headerRow}>
        <div className={styles.breadcrumb}>
          <span>Workspace</span>
          <span className="text-[#7A8C74]/50 font-mono">//</span>
          <span>Intelligence</span>
          <span className="text-[#7A8C74]/50 font-mono">//</span>
          <span className="text-[#62735C] dark:text-brand-400 font-bold">Help & Support</span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-3">
          <div className={styles.sectionSwitcher}>
            <button
              onClick={() => setActiveSection('tickets')}
              className={`${styles.switchBtn} ${activeSection === 'tickets' ? styles.switchBtnActive : ''}`}
            >
              <i className="ph-bold ph-headset text-sm"></i>
              <span>Support & Platform Moderator</span>
            </button>

            <button
              onClick={() => setActiveSection('guide')}
              className={`${styles.switchBtn} ${activeSection === 'guide' ? styles.switchBtnActive : ''}`}
            >
              <i className="ph-bold ph-book-open-text text-sm"></i>
              <span>Dashboard User Guide</span>
            </button>
          </div>

          <button 
            onClick={toggleDarkMode}
            className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border rounded hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors shadow-sm bg-white dark:bg-dark-card cursor-pointer"
            title="Toggle color theme"
          >
            <i className="ph ph-sun-dim text-base text-amber-500 dark:hidden"></i>
            <i className="ph ph-moon text-base text-brand-400 hidden dark:block"></i>
          </button>
        </div>
      </div>

      {/* SECTION 1: Support & Resolution Desk */}
      {activeSection === 'tickets' && (
        <div className="w-full space-y-6">
          
          {/* Banner Section */}
          <div className={styles.bannerCard}>
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#7A8C74]/5 dark:bg-brand-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
            
            <h1 className={styles.bannerTitle}>Connect with Platform Support & Moderators</h1>
            <p className={styles.bannerDesc}>Submit tickets directly to platform moderators, track live resolution threads, or initiate a live chat session.</p>
            
            <div className={styles.searchInputWrapper}>
              <i className="ph ph-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-[#8A8681] dark:text-gray-500 text-lg"></i>
              <input 
                type="text" 
                placeholder="Search ticket ID, topic, or keyword..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          {/* Telemetry and Concierge Cards */}
          <div className={styles.gridTwoCol}>
            
            {/* Telemetry Panel */}
            <div className={styles.cardPanel}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardHeaderTitle}>
                  <i className="ph ph-activity text-[#8A8681]"></i> Platform Status & Telemetry
                </h2>
                <div className="flex items-center space-x-1.5 text-[10px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <span className="text-[#262422] dark:text-gray-300">All Moderator Systems Operational</span>
                </div>
              </div>
              
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                <div className="flex flex-col p-3 border border-gray-100 dark:border-[#282D29] rounded bg-[#F9F8F6] dark:bg-[#121413]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold text-[#8A8681] dark:text-gray-500 uppercase tracking-widest flex items-center">
                      <i className="ph-fill ph-shield-check mr-1.5"></i> Platform Moderator Queue
                    </span>
                    <span className="text-[10px] font-mono text-green-600 dark:text-green-500 bg-green-50 dark:bg-green-500/10 px-1.5 py-0.5 rounded border border-green-200 dark:border-green-500/20">Active</span>
                  </div>
                  <div className="flex items-end space-x-2">
                    <span className="text-xl font-bold text-[#262422] dark:text-gray-100 font-mono tracking-tight">Synced</span>
                    <span className="text-[10px] text-[#8A8681] dark:text-gray-500 font-mono pb-1">http://localhost:3004/tickets</span>
                  </div>
                </div>

                <div className="flex flex-col p-3 border border-gray-100 dark:border-[#282D29] rounded bg-[#F9F8F6] dark:bg-[#121413]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold text-[#8A8681] dark:text-gray-500 uppercase tracking-widest flex items-center">
                      <i className="ph-fill ph-lightning mr-1.5"></i> Response Time
                    </span>
                    <span className="text-[10px] font-mono text-green-600 dark:text-green-500 bg-green-50 dark:bg-green-500/10 px-1.5 py-0.5 rounded border border-green-200 dark:border-green-500/20">Fast</span>
                  </div>
                  <div className="flex items-end space-x-2">
                    <span className="text-xl font-bold text-[#262422] dark:text-gray-100 font-mono tracking-tight">&lt; 15 mins</span>
                    <span className="text-[10px] text-[#8A8681] dark:text-gray-500 font-mono pb-1">Avg Moderator Reply</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Concierge Panel */}
            <div className="bg-gradient-to-b from-[#2C3629] to-black text-white rounded-lg p-5 flex flex-col justify-between border border-brand-800 shadow-md">
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <i className="ph-fill ph-shield-star text-amber-400 text-lg"></i>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-brand-100">Moderator Desk</span>
                </div>
                <h3 className="font-bold text-[15px] mb-1">Direct Platform Moderator Connect</h3>
                <p className="text-[12px] text-brand-100/80 leading-relaxed mb-4">
                  Need help with verification, store disputes, or API limits? Connect directly with a platform moderator.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => setIsChatOpen(true)}
                  className="w-full bg-white text-[#262422] px-4 py-2 rounded text-[12px] font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center cursor-pointer shadow-sm"
                >
                  <i className="ph-fill ph-chat-circle mr-2 text-[#7A8C74]"></i> Open Live Moderator Chat
                </button>
                <button 
                  onClick={() => setIsNewTicketModalOpen(true)}
                  className="w-full bg-[#7A8C74] text-white px-4 py-2 rounded text-[12px] font-medium hover:bg-brand-600 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <i className="ph ph-plus mr-2"></i> Submit Moderator Ticket
                </button>
              </div>
            </div>

          </div>

          {/* Tickets Section */}
          <div className={styles.cardPanel}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardHeaderTitle}>
                <i className="ph ph-list-numbers text-[#8A8681]"></i> Seller Tickets & Resolution Threads
              </h2>
              <button 
                onClick={() => setIsNewTicketModalOpen(true)}
                className="px-3 py-1.5 bg-[#7A8C74] text-white text-[11px] font-medium rounded hover:bg-brand-600 transition-colors shadow-sm cursor-pointer flex items-center"
              >
                <i className="ph ph-plus mr-1"></i> Submit Ticket
              </button>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead className="bg-[#F9F8F6] dark:bg-[#121413] border-b border-gray-200 dark:border-dark-border">
                  <tr>
                    <th className="py-2.5 px-4 font-mono text-[10px] text-[#8A8681] dark:text-gray-500 uppercase tracking-widest font-medium w-32">Ticket ID</th>
                    <th className="py-2.5 px-4 font-mono text-[10px] text-[#8A8681] dark:text-gray-500 uppercase tracking-widest font-medium">Subject / Topic</th>
                    <th className="py-2.5 px-4 font-mono text-[10px] text-[#8A8681] dark:text-gray-500 uppercase tracking-widest font-medium">Status</th>
                    <th className="py-2.5 px-4 font-mono text-[10px] text-[#8A8681] dark:text-gray-500 uppercase tracking-widest font-medium">Last Updated</th>
                    <th className="py-2.5 px-4 font-mono text-[10px] text-[#8A8681] dark:text-gray-500 uppercase tracking-widest font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-[12px]">
                  {isLoadingTickets ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">Loading seller support tickets...</td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">No active tickets found. Click "Submit Ticket" in the topbar to contact a platform moderator.</td>
                    </tr>
                  ) : (
                    filteredTickets.map(t => (
                      <tr 
                        key={t.id} 
                        className={`hover:bg-[#FDFCFB] dark:hover:bg-[#1D211E] cursor-pointer border-l-2 ${t.status === 'Action Needed' ? 'border-amber-500' : 'border-transparent'}`}
                        onClick={() => setSelectedTicket(t)}
                      >
                        <td className="py-3 px-4 font-mono font-medium text-[#262422] dark:text-gray-200">
                          #{t.id.slice(-6).toUpperCase()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#262422] dark:text-gray-200">{t.title}</span>
                            <span className="text-[11px] text-[#8A8681] dark:text-gray-500 truncate mt-0.5">
                              {t.messages && t.messages[0]?.content}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${
                            t.status === 'Action Needed' 
                              ? 'text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20' 
                              : 'text-[#8A8681] dark:text-gray-500 bg-gray-100 dark:bg-[#1A1D1B] border-gray-200 dark:border-[#282D29]'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#8A8681] dark:text-gray-500 font-mono text-[11px]">
                          {t.updatedAt}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSelectedTicket(t); }}
                            className="text-[11px] font-medium text-[#262422] dark:text-gray-200 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-border px-3 py-1.5 rounded transition-colors shadow-sm bg-white dark:bg-[#1A1D1B] cursor-pointer"
                          >
                            Open Thread
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* SECTION 2: Dashboard User Guide (Arranged Tab-by-Tab) */}
      {activeSection === 'guide' && (
        <div className="w-full space-y-6">
          <div className={styles.guideCard}>
            <div className={styles.guideHeader}>
              <div className="w-9 h-9 rounded-full bg-[#7A8C74]/15 text-[#7A8C74] flex items-center justify-center">
                <i className="ph-fill ph-book-bookmark text-lg"></i>
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#262422] dark:text-gray-100 tracking-tight">Seller Dashboard Documentation & Tab Guide</h1>
                <p className="text-[12px] text-gray-500 dark:text-gray-400">Comprehensive reference guide arranged tab by tab across your seller portal.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6 w-full">
            
            {/* 1. Sophia AI Assistant (FULL DETAILED GUIDE) */}
            <div className={styles.guideCard}>
              <div className={styles.guideHeader}>
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-[#7A8C74] text-white flex items-center justify-center shadow-sm">
                  <i className="ph-fill ph-sparkle text-lg"></i>
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    1. Sophia AI Assistant (`/sophia`)
                    <span className={styles.guideBadge}>Detailed Guide Available</span>
                  </h2>
                  <p className="text-[12px] text-gray-500 dark:text-gray-400 mt-0.5">Your autonomous AI operator for managing catalog, promo codes, orders, team invites, and support inbox.</p>
                </div>
              </div>

              <div className="space-y-5 text-[12.5px] text-gray-700 dark:text-gray-300 leading-relaxed">
                
                {/* How to Access & Interact */}
                <div className="bg-gray-50 dark:bg-[#121413] p-4 rounded-md border border-gray-200 dark:border-dark-border">
                  <h3 className="font-bold text-[13px] text-gray-900 dark:text-gray-100 mb-2 flex items-center">
                    <i className="ph-fill ph-[#7A8C74] ph-chats-circle mr-2 text-[#7A8C74]"></i> How to Interact with Sophia AI
                  </h3>
                  <ul className="list-disc list-inside space-y-1.5 text-gray-600 dark:text-gray-400 pl-1">
                    <li><strong>Dedicated AI Tab (`/sophia`)</strong>: Access the full conversation history, stream real-time answers, and view interactive tool widgets.</li>
                    <li><strong>Smart AI Spark Buttons</strong>: Click the small purple/green AI sparkle button inside customer messages (`/store/messages`) or product reviews (`/store/reviews`) to have Sophia automatically draft professional replies based on open context and buyer details.</li>
                    <li><strong>Cloudflare R2 Image Uploads</strong>: Click the attachment icon in Sophia's composer to upload product photos directly to Cloudflare R2 storage CDN links (`https://pub-...r2.dev/products/...`). Sophia automatically detects these links and binds them as product images when asked to create or edit products.</li>
                  </ul>
                </div>

                {/* Sophia Tool Capabilities Grid */}
                <h3 className="font-bold text-[14px] text-gray-900 dark:text-gray-100 pt-2 border-b border-gray-100 dark:border-gray-800 pb-2">
                  Sophia AI Capabilities & Executable Tools Breakdown
                </h3>

                <div className={styles.toolGrid}>
                  
                  {/* Catalog & Inventory */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-package text-brand-500"></i>
                      <span>Catalog & Inventory Tools</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">list_products</code>: View all store products with inventory stock levels.</li>
                      <li><code className="text-[#7A8C74]">create_product</code>: Create new product listings with titles, prices, compare prices, cost margins, custom SKUs, and image URLs.</li>
                      <li><code className="text-[#7A8C74]">edit_product</code>: Update existing product titles, pricing, stock levels, or images.</li>
                      <li><code className="text-[#7A8C74]">archive_product</code>: Perform soft-deletion on catalog items.</li>
                      <li><code className="text-[#7A8C74]">list_categories</code>: List valid product categories & subcategory specifications.</li>
                    </ul>
                  </div>

                  {/* Promo Codes & Marketing */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-tag text-purple-500"></i>
                      <span>Promo Codes & Marketing</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">create_discount_code</code>: Create unassigned storefront discount codes starting immediately.</li>
                      <li><code className="text-[#7A8C74]">create_promo_code</code> / <code className="text-[#7A8C74]">edit_promo_code</code>: Configure influencer codes with percentage/flat discounts, payout rates, product scope, max usage caps, and expiration dates.</li>
                      <li><code className="text-[#7A8C74]">get_promo_code_stats</code>: Review total redemptions, revenue generated, and influencer payout fees.</li>
                      <li><code className="text-[#7A8C74]">manage_promo_code_status</code>: Pause, resume, or void promo codes.</li>
                    </ul>
                  </div>

                  {/* Orders & Fulfillment */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-shopping-cart text-blue-500"></i>
                      <span>Orders & Fulfillment</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">get_order_details</code>: Lookup single order details without pulling full list. Supports full UUIDs (`ord-1784...`) and 6-character short codes (`#6NOGZ2`), customer name, email, or phone.</li>
                      <li><code className="text-[#7A8C74]">update_order_status</code>: Update order status to Processing, Shipped, Delivered, or Cancelled.</li>
                      <li><code className="text-[#7A8C74]">refund_order</code>: Process full or partial refunds with customer refund notifications.</li>
                    </ul>
                  </div>

                  {/* Support Inbox & Customer Chat */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-chats text-emerald-500"></i>
                      <span>Customer Support Inbox</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">list_conversations</code>: Browse customer chat tickets in the store inbox.</li>
                      <li><code className="text-[#7A8C74]">get_customer_history</code>: Fetch last 10 chat messages, attached images, online presence, and buyer order history.</li>
                      <li><code className="text-[#7A8C74]">reply_to_customer</code>: Send direct chat replies (supports text and image attachments).</li>
                      <li><code className="text-[#7A8C74]">mark_conversation_resolved</code>: Resolve or reopen customer support tickets.</li>
                    </ul>
                  </div>

                  {/* Reviews & Ratings */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-star text-amber-500"></i>
                      <span>Reviews & Ratings</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">list_product_reviews</code>: View per-product rating breakdowns and buyer comments.</li>
                      <li><code className="text-[#7A8C74]">reply_to_review</code>: Post official public replies to customer product reviews.</li>
                      <li><code className="text-[#7A8C74]">get_reviewer_details</code>: Inspect reviewer profile, past store purchases, and review history.</li>
                      <li><code className="text-[#7A8C74]">start_chat_with_reviewer</code>: Open a direct private chat thread with a reviewer.</li>
                    </ul>
                  </div>

                  {/* Team Membership & Audit Logs */}
                  <div className={styles.toolBox}>
                    <div className={styles.toolBoxTitle}>
                      <i className="ph-fill ph-users text-rose-500"></i>
                      <span>Team Invites & Audit Logs</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400 list-disc list-inside">
                      <li><code className="text-[#7A8C74]">create_team_invite</code>: Generate team invitations with role levels (`Admin`, `Operations`, `Support`, `Analyst`, `Member`) and return copyable invite links (`/store?accept-invite=...`).</li>
                      <li><code className="text-[#7A8C74]">list_team_invites</code>: Track invite status (pending, accepted, expired).</li>
                      <li><code className="text-[#7A8C74]">revoke_team_invite</code>: Revoke pending team invitations.</li>
                      <li><code className="text-[#7A8C74]">view_audit_logs</code>: Inspect workspace security activity logs.</li>
                    </ul>
                  </div>

                </div>
              </div>
            </div>

            {/* Other Dashboard Tabs (HEADINGS ONLY) */}
            <div className="space-y-3 pt-2">
              <h2 className="text-[14px] font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wider mb-2">Other Dashboard Sections (Overview Headings)</h2>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>2</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Store Public Profile (`/store/profile`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Public branding, contact info, logo upload & store policies</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>3</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Orders & Fulfillment (`/orders`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Order processing, status updates, shipment tracking & buyer details</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>4</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Inventory Management (`/inventory`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Product listings, SKU stock levels, price & margin configuration</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>5</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Customer Messages & Support Inbox (`/store/messages`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Buyer chat threads, AI Smart Reply assistance & support ticket closing</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>6</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Product Reviews & Ratings (`/store/reviews`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Customer star ratings, public replies, reviewer chat initiation & buyer purchase history</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>7</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Promotions, Discounts & Influencers (`/promotions` & `/collabs`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Storewide promo codes, influencer affiliate commissions & redemption telemetry</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>8</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Team Members & Access Roles (`/members` & `/roles`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Team invites, role permissions (`Admin`, `Operations`, `Support`, `Analyst`, `Member`) & security audit logs</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>9</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Billing & Subscription Plans (`/store/plans`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Merchant subscription tiers, member seats allocation & billing credentials</span>
              </div>

              <div className={styles.tabOverviewItem}>
                <div className="flex items-center space-x-3">
                  <div className={styles.tabNumber}>10</div>
                  <h3 className="font-bold text-[13.5px] text-gray-900 dark:text-gray-100">Statements & Financial Ledger (`/statements` & `/wallet`)</h3>
                </div>
                <span className="text-[11px] text-gray-400">Gross sales revenue telemetry, bank payout settlements & financial account statements</span>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* POPUP MODAL 1: View Thread */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedTicket(null)}>
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded shadow-xl max-w-xl w-full max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-gray-200 dark:border-dark-border flex justify-between items-center">
              <div>
                <h3 className="font-bold text-[14px] text-[#262422] dark:text-gray-100">{selectedTicket.title}</h3>
                <span className="text-[11px] text-[#8A8681] dark:text-gray-500 font-mono">{selectedTicket.id} &bull; {selectedTicket.topic}</span>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer">
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {selectedTicket.messages && selectedTicket.messages.map((msg, i) => (
                <div key={i} className={`flex space-x-3 ${msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  <img src={msg.avatar} alt={msg.name} className="w-8 h-8 rounded-full border border-gray-200 dark:border-dark-border object-cover" />
                  <div className={`max-w-[75%] p-3 rounded ${msg.sender === 'user' ? 'bg-[#7A8C74] text-white' : 'bg-gray-100 dark:bg-[#121413] text-[#262422] dark:text-gray-200'}`}>
                    <div className="flex items-center justify-between gap-4 mb-1 text-[10px] opacity-80">
                      <span className="font-bold">{msg.name}</span>
                      <span>{msg.time}</span>
                    </div>
                    <p className="text-xs leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Reply Form */}
            <form onSubmit={handleSendReply} className="p-4 border-t border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-[#121413] flex gap-2">
              <input 
                type="text"
                placeholder="Type reply message to Platform Moderator..."
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                className="flex-1 px-3 py-2 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded text-xs text-[#262422] dark:text-gray-100 focus:outline-none focus:border-[#7A8C74]"
              />
              <button 
                type="submit"
                className="bg-[#7A8C74] hover:bg-brand-600 text-white px-4 py-2 rounded text-xs font-semibold cursor-pointer"
              >
                Send Reply
              </button>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL 2: Submit Ticket Modal */}
      {isNewTicketModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setIsNewTicketModalOpen(false)}>
          <div className="bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-lg shadow-2xl max-w-md w-full overflow-hidden" onClick={e => e.stopPropagation()}>
            
            <div className="p-4 border-b border-gray-200 dark:border-dark-border flex justify-between items-center bg-[#FAFAFA] dark:bg-[#121413]">
              <div className="flex items-center space-x-2">
                <i className="ph-fill ph-ticket text-[#7A8C74] text-lg"></i>
                <h3 className="font-bold text-[14px] text-[#262422] dark:text-gray-100">Submit Ticket to Platform Moderator</h3>
              </div>
              <button onClick={() => setIsNewTicketModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer">
                <i className="ph ph-x text-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSubmitTicket} className="p-5 space-y-4">
              
              {/* Inline Error Alert */}
              {submitError && (
                <div className="p-3 rounded bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium flex items-start space-x-2">
                  <i className="ph ph-warning-circle text-base shrink-0 mt-0.5"></i>
                  <span>{submitError}</span>
                </div>
              )}

              {/* Inline Success Alert */}
              {submitSuccess && (
                <div className="p-3 rounded bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 text-green-600 dark:text-green-400 text-xs font-medium flex items-center space-x-2">
                  <i className="ph ph-check-circle text-base shrink-0"></i>
                  <span>Ticket submitted successfully! Redirecting...</span>
                </div>
              )}

              {/* Dropdown: What do you need help with? */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#8A8681] dark:text-gray-400">
                  What do you need help with? *
                </label>
                <select 
                  value={newTopic}
                  onChange={e => setNewTopic(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded text-xs text-[#262422] dark:text-gray-100 focus:outline-none focus:border-[#7A8C74] font-medium cursor-pointer"
                >
                  <option value="Verification & Store Profile">Verification & Store Profile</option>
                  <option value="Payouts, Escrow & Payments">Payouts, Escrow & Payments</option>
                  <option value="Orders & Shipping Disputes">Orders & Shipping Disputes</option>
                  <option value="Inventory, Catalog & SKUs">Inventory, Catalog & SKUs</option>
                  <option value="Influencers & Promo Codes">Influencers & Promo Codes</option>
                  <option value="Developer APIs & Webhooks">Developer APIs & Webhooks</option>
                  <option value="General Store Assistance">General Store Assistance</option>
                </select>
              </div>

              {/* Optional Subject Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#8A8681] dark:text-gray-400">
                  Subject / Summary (Optional)
                </label>
                <input 
                  type="text"
                  placeholder="e.g. KYC document re-verification request"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded text-xs text-[#262422] dark:text-gray-100 focus:outline-none focus:border-[#7A8C74]"
                />
              </div>

              {/* Message Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#8A8681] dark:text-gray-400">
                  Describe what you need help with *
                </label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Provide details about your issue or question for the platform moderator..."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded text-xs text-[#262422] dark:text-gray-100 focus:outline-none focus:border-[#7A8C74] resize-none leading-relaxed"
                />
              </div>

              <div className="pt-3 flex justify-end items-center gap-2 border-t border-gray-150 dark:border-dark-border">
                <button 
                  type="button"
                  onClick={() => setIsNewTicketModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-dark-border hover:bg-gray-100 dark:hover:bg-[#121413] rounded text-xs font-medium text-[#262422] dark:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#7A8C74] hover:bg-brand-600 text-white px-5 py-2 rounded text-xs font-semibold cursor-pointer shadow-sm flex items-center space-x-1.5 active:scale-97 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Sending...</span>
                  ) : (
                    <>
                      <i className="ph-bold ph-paper-plane-right"></i>
                      <span>Send Ticket</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Feature: Dedicated Live Moderator Chat Overlay */}
      {isChatOpen && (
        <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded-lg shadow-2xl w-80 h-96 flex flex-col overflow-hidden">
          <div className="bg-[#7A8C74] text-white p-3 flex justify-between items-center shrink-0">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              <span className="font-bold text-xs">Live Chat with Platform Moderator</span>
            </div>
            <button onClick={() => setIsChatOpen(false)} className="hover:text-gray-200 cursor-pointer">
              <i className="ph ph-x text-sm"></i>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {chatMessages.length === 0 ? (
              <div className="text-center text-xs text-gray-400 py-8">
                Send a message to start live chat with a platform moderator.
              </div>
            ) : (
              chatMessages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`p-2 rounded text-xs max-w-[80%] ${m.sender === 'user' ? 'bg-[#7A8C74] text-white' : 'bg-gray-100 dark:bg-[#121413] text-[#262422] dark:text-gray-200'}`}>
                    <p>{m.text}</p>
                    <span className="text-[9px] opacity-70 block text-right mt-1">{m.time}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-2 border-t border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-[#121413] flex gap-1.5">
            <input 
              type="text"
              placeholder="Type message to moderator..."
              value={typedChat}
              onChange={e => setTypedChat(e.target.value)}
              className="flex-1 px-2.5 py-1.5 bg-white dark:bg-[#161917] border border-gray-200 dark:border-dark-border rounded text-xs focus:outline-none"
            />
            <button type="submit" className="bg-[#7A8C74] text-white px-3 rounded text-xs font-semibold cursor-pointer">
              <i className="ph ph-paper-plane-right"></i>
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
