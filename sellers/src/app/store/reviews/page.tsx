'use client';

import React, { useState, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';
import { OrderDrawer } from './OrderDrawer';
import { SnippetModal } from './SnippetModal';

interface ReviewNote {
  id: string;
  content: string;
  createdAt: string;
  authorName: string;
}

interface ReviewItem {
  id: string;
  author: string;
  email: string;
  timeAgo: string;
  rating: number;
  title: string;
  content: string;
  status: 'requires_reply' | 'replied' | 'flagged';
  flaggedReason?: string | null;
  ordersCount: number;
  ltv: number;
  customerStatus: string;
  productName: string;
  productSku: string;
  purchasedDate: string;
  orderNumber: string;
  orderId?: string | null;
  isRefunded?: boolean;
  image?: string;
  logoInitial: string;
  replyComment?: string | null;
  replyCreatedAt?: string | null;
  associatedOrder?: any;
  notes: ReviewNote[];
}

export default function ReviewsPage() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: session } = authClient.useSession();
  
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [snippets, setSnippets] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'requires_reply' | 'replied' | 'flagged'>('requires_reply');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [composerTab, setComposerTab] = useState<'public' | 'internal'>('public');
  const [replyText, setReplyText] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  
  // Modals & Drawer state
  const [isSnippetModalOpen, setIsSnippetModalOpen] = useState(false);
  const [isOrderDrawerOpen, setIsOrderDrawerOpen] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<any>(null);
  const [isLoadingOrderDetails, setIsLoadingOrderDetails] = useState(false);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [successNotification, setSuccessNotification] = useState<string | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  const fetchReviews = async () => {
    if (!activeOrg?.id) return;
    setIsLoadingReviews(true);
    try {
      const res = await fetch(`${API_URL}/organizations/details/${activeOrg.id}/reviews`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setReviews(data);
        if (data.length > 0 && !selectedReviewId) {
          setSelectedReviewId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  const fetchSnippets = async () => {
    if (!activeOrg?.id) return;
    try {
      const res = await fetch(`${API_URL}/products/organizations/${activeOrg.id}/snippets`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSnippets(data);
      }
    } catch (err) {
      console.error('Failed to load snippets:', err);
    }
  };

  useEffect(() => {
    if (activeOrg?.id) {
      fetchReviews();
      fetchSnippets();
    }
  }, [activeOrg?.id]);

  const handleSnippetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) return;
    const found = snippets.find(s => s.id === val);
    if (found) {
      let content = found.content;
      if (selectedReview) {
        content = content
          .replace(/\{\{name\}\}/g, selectedReview.author)
          .replace(/\{\{product\}\}/g, selectedReview.productName);
      }
      setReplyText(content);
    }
    e.target.value = '';
  };

  const handleCreateSnippetSubmit = async (title: string, content: string) => {
    if (!activeOrg?.id) return;
    try {
      const res = await fetch(`${API_URL}/products/organizations/${activeOrg.id}/snippets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
      });
      const data = await res.json();
      if (data.success) {
        setSnippets(prev => [data.snippet, ...prev]);
        setSuccessNotification(`Snippet "${title}" created successfully!`);
        setTimeout(() => setSuccessNotification(null), 3000);
      }
    } catch (err) {
      console.error('Failed to create snippet:', err);
    }
  };

  const handleInspectOrder = async (orderId: string) => {
    if (!orderId) return;
    setIsOrderDrawerOpen(true);
    setIsLoadingOrderDetails(true);
    try {
      const res = await fetch(`${API_URL}/orders/${orderId}`);
      const data = await res.json();
      setSelectedOrderDetails(data);
    } catch (err) {
      console.error('Failed to load order details:', err);
    } finally {
      setIsLoadingOrderDetails(false);
    }
  };

  const handleAIDraftReply = async () => {
    if (!selectedReview || isGeneratingAI) return;

    try {
      setIsGeneratingAI(true);
      setReplyText('');

      const orderInfo = selectedReview.associatedOrder
        ? `Order #${selectedReview.associatedOrder.id?.slice(-6).toUpperCase()} (Status: ${selectedReview.associatedOrder.orderStatus || selectedReview.associatedOrder.status}, Payment: ${selectedReview.associatedOrder.paymentStatus}, Total: Kes ${Number(selectedReview.associatedOrder.totalAmount || 0).toLocaleString()})`
        : 'Guest Purchase';

      const prompt = `You are Sophia, an AI customer support assistant drafting an official seller response to a customer's product review for our online storefront.

Review Details:
- Customer Name: ${selectedReview.author}
- Star Rating: ${selectedReview.rating} out of 5 stars
- Review Title: "${selectedReview.title}"
- Review Comment: "${selectedReview.content}"
- Product Title: ${selectedReview.productName}
- Order Status: ${orderInfo}
- Refunded Status: ${selectedReview.isRefunded ? 'Yes, order was refunded' : 'No'}

Task: Draft an official, polite, professional, and appreciative seller response to this customer review. If the review rating is low (1-3 stars), be empathetic, acknowledge their concern, and offer to assist further. If the rating is high (4-5 stars), express genuine gratitude for their support.

Rules:
- Write directly as the storefront team.
- Keep it concise (2-4 sentences max).
- Do NOT include quotes, subject lines, markdown code blocks, or meta explanations. Return ONLY the public reply text ready to publish.`;

      const response = await fetch('/api/sophia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: activeOrg?.id,
          userId: session?.user?.id,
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
                setReplyText(draftText);
              }
            } catch (e) {}
          }
        }
      }
    } catch (err: any) {
      console.error('Sophia AI review reply drafting failed:', err);
      setReplyText(`Thank you ${selectedReview.author} for sharing your feedback on ${selectedReview.productName}! We appreciate your review and look forward to serving you again.`);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handlePublish = async () => {
    if (!replyText.trim() || !selectedReview) return;

    try {
      if (composerTab === 'public') {
        const res = await fetch(`${API_URL}/products/reviews/${selectedReview.id}/reply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ replyComment: replyText })
        });
        const data = await res.json();
        if (data.success) {
          setReviews(prev => prev.map(r => {
            if (r.id === selectedReview.id) {
              return { ...r, status: 'replied', replyComment: replyText, replyCreatedAt: new Date().toISOString() };
            }
            return r;
          }));
          setSuccessNotification(`Official response published for ${selectedReview.author}!`);
          await logActivity(`Replied to buyer review from ${selectedReview.author} on product: ${selectedReview.productName}`, 'success', 'ph-chat-text');
          setReplyText('');
        }
      } else {
        const res = await fetch(`${API_URL}/products/reviews/${selectedReview.id}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: session?.user?.id || 'staff-admin', content: replyText })
        });
        const data = await res.json();
        if (data.success) {
          setReviews(prev => prev.map(r => {
            if (r.id === selectedReview.id) {
              return { ...r, notes: [...r.notes, data.note] };
            }
            return r;
          }));
          setSuccessNotification(`Internal note added.`);
          await logActivity(`Added internal team note to review from ${selectedReview.author}`, 'info', 'ph-note');
          setReplyText('');
        }
      }
      setTimeout(() => setSuccessNotification(null), 3000);
    } catch (err) {
      console.error('Failed to publish response/note:', err);
    }
  };

  const handleFlagReview = async () => {
    if (!selectedReview) return;
    const reason = prompt('Please enter a reason for flagging this review:');
    if (!reason || !reason.trim()) return;

    try {
      const res = await fetch(`${API_URL}/products/reviews/${selectedReview.id}/flag`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (data.success) {
        setReviews(prev => prev.map(r => {
          if (r.id === selectedReview.id) {
            return { ...r, status: 'flagged', flaggedReason: reason };
          }
          return r;
        }));
        setSuccessNotification(`Review flagged: "${reason}"`);
        await logActivity(`Flagged buyer review from ${selectedReview.author} on product: ${selectedReview.productName} (Reason: ${reason})`, 'warning', 'ph-flag');
        setTimeout(() => setSuccessNotification(null), 3000);
      }
    } catch (err) {
      console.error('Failed to flag review:', err);
    }
  };

  // Filter computations
  const filteredReviews = reviews.filter(r => {
    const matchesTab = r.status === activeTab;
    const matchesSearch = 
      r.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const selectedReview = reviews.find(r => r.id === selectedReviewId) || filteredReviews[0] || reviews[0];

  const requiresCount = reviews.filter(r => r.status === 'requires_reply').length;
  const repliedCount = reviews.filter(r => r.status === 'replied').length;
  const flaggedCount = reviews.filter(r => r.status === 'flagged').length;

  return (
    <div className="flex-1 flex overflow-hidden bg-surface-bg dark:bg-[#0c0d0c] text-ink-dark dark:text-gray-100 transition-colors duration-300">
      
      {/* Sidebar Resolution Queue */}
      <div className="w-1/3 min-w-[300px] max-w-[400px] flex flex-col border-r border-gray-200 dark:border-dark-border bg-white dark:bg-[#151716] transition-colors duration-300">
        <div className="p-4 border-b border-gray-200 dark:border-dark-border shrink-0">
          <h2 className="text-[14px] font-bold tracking-tight mb-3">Resolution Queue</h2>
          
          <div className="flex bg-surface-bg dark:bg-[#0F1110] p-0.5 rounded-sm border border-gray-200 dark:border-dark-border/50 mb-3">
            <button 
              onClick={() => setActiveTab('requires_reply')}
              className={`flex-1 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center space-x-1 ${
                activeTab === 'requires_reply'
                  ? 'bg-white dark:bg-[#282D29] text-ink-dark dark:text-gray-100 shadow-sm border border-gray-200 dark:border-transparent'
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
              }`}
            >
              <span>Unreplied</span>
              {requiresCount > 0 && (
                <span className="bg-[#7A8C74]/15 text-[#7A8C74] font-mono text-[9px] px-1 rounded-sm">{requiresCount}</span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('replied')}
              className={`flex-1 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center space-x-1 ${
                activeTab === 'replied'
                  ? 'bg-white dark:bg-[#282D29] text-ink-dark dark:text-gray-100 shadow-sm border border-gray-200 dark:border-transparent'
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
              }`}
            >
              <span>Replied</span>
              {repliedCount > 0 && (
                <span className="bg-gray-200 dark:bg-gray-800 text-gray-500 font-mono text-[9px] px-1 rounded-sm">{repliedCount}</span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('flagged')}
              className={`flex-1 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center space-x-1 ${
                activeTab === 'flagged'
                  ? 'bg-white dark:bg-[#282D29] text-ink-dark dark:text-gray-100 shadow-sm border border-gray-200 dark:border-transparent'
                  : 'text-ink-muted dark:text-gray-500 hover:text-ink-dark dark:hover:text-gray-200'
              }`}
            >
              <span>Flagged</span>
              {flaggedCount > 0 && (
                <span className="bg-red-500/10 text-red-500 font-mono text-[9px] px-1 rounded-sm">{flaggedCount}</span>
              )}
            </button>
          </div>

          <div className="relative">
            <i className="ph ph-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted text-xs"></i>
            <input 
              type="text" 
              placeholder="Search content, ID or name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-[#7A8C74] transition-all placeholder:text-ink-muted"
            />
          </div>
        </div>

        {/* List items */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-[#1F2320]">
          {isLoadingReviews ? (
            <div className="p-8 text-center text-ink-muted">
              <div className="w-5 h-5 border-2 border-[#7A8C74] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <span className="text-[11px]">Loading queue...</span>
            </div>
          ) : filteredReviews.map(r => (
            <div 
              key={r.id} 
              onClick={() => setSelectedReviewId(r.id)}
              className={`p-4 cursor-pointer transition-all border-l-2 ${
                selectedReviewId === r.id 
                  ? 'bg-[#FDFCFB] dark:bg-[#1D211E] border-l-[#7A8C74] shadow-sm' 
                  : 'border-l-transparent hover:bg-surface-bg dark:hover:bg-[#1A1D1B]'
              }`}
            >
              <div className="flex justify-between items-start mb-1.5">
                <span className="text-[11px] font-bold text-ink-dark dark:text-gray-200">{r.author}</span>
                <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">{r.timeAgo}</span>
              </div>
              <div className="flex text-amber-500 text-[9px] mb-1">
                {[...Array(5)].map((_, i) => (
                  <i key={i} className={`${i < r.rating ? 'ph-fill ph-star' : 'ph ph-star text-gray-300 dark:text-gray-700'}`}></i>
                ))}
              </div>
              <h4 className="text-[11px] font-bold text-ink-dark dark:text-gray-100 mb-0.5 truncate">{r.title}</h4>
              <p className="text-[11px] text-ink-muted dark:text-gray-500 line-clamp-2 leading-relaxed">
                {r.content}
              </p>
            </div>
          ))}
          {!isLoadingReviews && filteredReviews.length === 0 && (
            <div className="p-8 text-center text-ink-muted dark:text-gray-500">
              <i className="ph ph-list-checks text-2xl mb-1.5 block"></i>
              <span>Queue is completely clear!</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Resolution Desk Pane */}
      <div className="flex-1 flex flex-col bg-surface-bg dark:bg-[#0a0d0c] relative overflow-y-auto p-6 md:p-8">
        {selectedReview ? (
          <div className="max-w-3xl mx-auto space-y-6 w-full text-left">
            {successNotification && (
              <div className="bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 p-3 rounded-sm text-[11px] flex items-center space-x-2 animate-in fade-in slide-in-from-top-1">
                <i className="ph ph-check-circle text-base"></i>
                <span>{successNotification}</span>
              </div>
            )}

            {/* Top context blocks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Customer Intel */}
              <div className="bg-white dark:bg-[#151716] border border-gray-200 dark:border-dark-border rounded-sm p-4 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-[#7A8C74]/15 flex items-center justify-center text-[#7A8C74] font-bold text-[13px] border border-[#7A8C74]/20 uppercase">
                      {selectedReview.logoInitial}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-[13px] text-ink-dark dark:text-gray-100">{selectedReview.author}</span>
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 font-mono">{selectedReview.email}</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-gray-100 dark:border-[#1F2320] pt-3 mt-auto">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Orders</span>
                    <span className="font-mono text-[12px] font-semibold text-ink-dark dark:text-gray-200">{selectedReview.ordersCount}</span>
                  </div>
                  <div className="flex flex-col border-l border-gray-100 dark:border-[#1F2320] pl-3">
                    <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Value</span>
                    <span className="font-mono text-[12px] font-semibold text-ink-dark dark:text-gray-200">${Number(selectedReview.ltv).toFixed(2)}</span>
                  </div>
                  <div className="flex flex-col border-l border-gray-100 dark:border-[#1F2320] pl-3">
                    <span className="text-[9px] text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-0.5">Segment</span>
                    <span className="inline-flex items-center text-[10px] font-semibold text-emerald-500">
                      <i className="ph-fill ph-seal-check mr-1 text-[11px]"></i> {selectedReview.customerStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Product and Order Context */}
              <div className="bg-white dark:bg-[#151716] border border-gray-200 dark:border-dark-border rounded-sm p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-start space-x-3 mb-3">
                  <div className="w-12 h-12 rounded-xs border border-gray-200 dark:border-dark-border bg-gray-100 dark:bg-[#121413] overflow-hidden shrink-0 flex items-center justify-center">
                    <i className="ph ph-tag text-gray-500 text-lg"></i>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] font-bold text-ink-dark dark:text-gray-100 truncate mb-0.5">{selectedReview.productName}</span>
                    <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500 mb-0.5">SKU: {selectedReview.productSku}</span>
                    <span className="text-[10px] text-ink-muted dark:text-gray-500">Purchased: <span className="text-ink-dark dark:text-gray-300">{selectedReview.purchasedDate}</span></span>
                  </div>
                </div>
                <div className="border-t border-gray-100 dark:border-[#1F2320] pt-3 mt-auto flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[9px] font-medium bg-gray-100 dark:bg-[#1F2320] text-ink-dark dark:text-gray-300 border border-gray-200 dark:border-dark-border font-mono">
                      {selectedReview.orderNumber}
                    </span>
                    {selectedReview.isRefunded && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[9px] font-bold bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/25 font-mono">
                        <i className="ph ph-arrow-counter-clockwise mr-1"></i> REFUNDED
                      </span>
                    )}
                  </div>
                  {selectedReview.orderId ? (
                    <button 
                      onClick={() => handleInspectOrder(selectedReview.orderId!)}
                      className="text-[11px] text-ink-dark dark:text-gray-300 font-semibold hover:text-[#7A8C74] transition-colors flex items-center bg-gray-50 dark:bg-[#1A1D1B] px-2.5 py-1 rounded-xs border border-gray-200 dark:border-dark-border btn-press cursor-pointer"
                    >
                      Inspect Order <i className="ph ph-arrow-right ml-1"></i>
                    </button>
                  ) : (
                    <span className="text-[10px] text-ink-muted dark:text-gray-500">Guest Order</span>
                  )}
                </div>
              </div>
            </div>

            {/* Review Card */}
            <div className="bg-white dark:bg-[#151716] border border-gray-200 dark:border-dark-border rounded-sm p-6 shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center space-x-3">
                  <div className="flex text-amber-500 text-sm">
                    {[...Array(5)].map((_, i) => (
                      <i key={i} className={`${i < selectedReview.rating ? 'ph-fill ph-star' : 'ph ph-star text-gray-300 dark:text-gray-700'}`}></i>
                    ))}
                  </div>
                  {selectedReview.isRefunded && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[9px] font-semibold bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/20 uppercase tracking-wide">
                      <i className="ph ph-arrow-counter-clockwise mr-1"></i> Refunded Purchase
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">ID: {selectedReview.id}</span>
                  <button 
                    onClick={handleFlagReview}
                    className="text-ink-muted hover:text-red-500 transition-colors cursor-pointer"
                    title="Flag review"
                  >
                    <i className="ph ph-flag text-sm"></i>
                  </button>
                </div>
              </div>
              <h3 className="text-md font-bold text-ink-dark dark:text-gray-100 mb-1.5">{selectedReview.title}</h3>
              <p className="text-[13px] text-ink-base dark:text-gray-300 leading-relaxed mb-4">
                "{selectedReview.content}"
              </p>
              
              {selectedReview.image && (
                <div className="flex space-x-3 mt-4 pt-4 border-t border-[#1F2320]/20">
                  <div className="w-16 h-16 rounded-xs border border-gray-200 dark:border-dark-border overflow-hidden">
                    <img src={selectedReview.image} alt="Attachment" className="w-full h-full object-cover" />
                  </div>
                </div>
              )}
            </div>

            {/* Notes History */}
            {selectedReview.notes && selectedReview.notes.length > 0 && (
              <div className="bg-amber-500/5 border border-amber-500/25 rounded-sm p-4 space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-500 flex items-center">
                  <i className="ph ph-note-pencil mr-1"></i> Team Audit Notes ({selectedReview.notes.length})
                </span>
                <div className="space-y-2 max-h-[160px] overflow-y-auto">
                  {selectedReview.notes.map(note => (
                    <div key={note.id} className="text-[12px] bg-white dark:bg-[#121413] border border-gray-200 dark:border-dark-border/40 p-2.5 rounded-xs">
                      <div className="flex justify-between items-center mb-1 text-[10px] text-ink-muted dark:text-gray-500">
                        <span className="font-semibold text-amber-600 dark:text-amber-500">{note.authorName}</span>
                        <span>{new Date(note.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-ink-base dark:text-gray-300 font-mono leading-relaxed">{note.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Flagged Status Disclaimer */}
            {selectedReview.status === 'flagged' && (
              <div className="bg-red-500/5 border border-red-500/25 rounded-sm p-4 text-[12px] text-red-500 flex items-start space-x-2">
                <i className="ph ph-warning-circle text-lg shrink-0 mt-0.5"></i>
                <div>
                  <span className="font-bold block">Review Flagged for Audit</span>
                  <p className="text-[11px] text-red-400 mt-0.5">Reason: "{selectedReview.flaggedReason || 'Spam / Policy violation'}"</p>
                </div>
              </div>
            )}

            {/* Reply desk container */}
            {selectedReview.status === 'replied' ? (
              <div className="bg-[#7A8C74]/5 border border-[#7A8C74]/20 rounded-sm p-5 space-y-3">
                <div className="flex items-center space-x-2 text-ink-dark dark:text-gray-200">
                  <i className="ph ph-circle-wavy-check text-lg text-[#7A8C74]"></i>
                  <span className="text-[12px] font-bold">Storefront Reply Published</span>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#121413] border border-[#7A8C74]/15 rounded-xs text-[12.5px] italic text-ink-base dark:text-gray-300">
                  "{selectedReview.replyComment}"
                </div>
                <span className="block text-[10px] text-ink-muted dark:text-gray-500">
                  Replied on: {selectedReview.replyCreatedAt ? new Date(selectedReview.replyCreatedAt).toLocaleString() : 'N/A'}
                </span>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#151716] border border-gray-200 dark:border-dark-border rounded-sm shadow-sm flex flex-col overflow-hidden">
                
                {/* Tabs */}
                <div className="flex border-b border-gray-200 dark:border-dark-border bg-[#FAFAFA] dark:bg-[#1a1d1b] px-2">
                  <button 
                    type="button"
                    onClick={() => setComposerTab('public')}
                    className={`px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                      composerTab === 'public'
                        ? 'border-[#7A8C74] text-ink-dark dark:text-gray-100'
                        : 'border-transparent text-ink-muted hover:text-ink-dark dark:hover:text-gray-300'
                    }`}
                  >
                    Public Reply
                  </button>
                  <button 
                    type="button"
                    onClick={() => setComposerTab('internal')}
                    className={`px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                      composerTab === 'internal'
                        ? 'border-amber-500 text-amber-500'
                        : 'border-transparent text-ink-muted hover:text-ink-dark dark:hover:text-gray-300'
                    }`}
                  >
                    Internal Note
                  </button>
                </div>

                {/* Text area */}
                <div className="relative">
                  <textarea 
                    rows={5} 
                    placeholder={
                      composerTab === 'public'
                        ? `Write an official response to ${selectedReview.author} which will be publicly visible to all buyers...`
                        : "Add a private team audit note about this ticket (e.g. 'Replacement order processed')..."
                    }
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full p-4 bg-transparent text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted/70 focus:outline-none resize-y min-h-[140px] leading-relaxed"
                  />
                  
                  {composerTab === 'public' && (
                    <button 
                      type="button"
                      disabled={isGeneratingAI}
                      onClick={handleAIDraftReply}
                      className="absolute bottom-4 right-4 bg-gradient-to-r from-purple-500 to-[#7A8C74] text-white px-3 py-1.5 rounded-sm text-[10px] font-semibold shadow-sm hover:shadow-md transition-all flex items-center space-x-1.5 btn-press cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingAI ? (
                        <><i className="ph ph-spinner animate-spin text-xs"></i> <span>Sophia Drafting...</span></>
                      ) : (
                        <><i className="ph-fill ph-sparkle text-xs"></i> <span>Draft AI Reply</span></>
                      )}
                    </button>
                  )}
                </div>

                {/* Toolbar */}
                <div className="flex items-center justify-between p-3 border-t border-gray-100 dark:border-[#1F2320] bg-white dark:bg-[#151716]">
                  <div className="flex items-center space-x-2">
                    {composerTab === 'public' && (
                      <>
                        <select 
                          onChange={handleSnippetChange}
                          className="bg-transparent text-[10px] text-ink-dark dark:text-gray-300 font-semibold focus:outline-none border-none py-1 pl-2 pr-6 cursor-pointer"
                        >
                          <option value="" className="bg-[#121413] text-gray-400">Insert Snippet...</option>
                          {snippets.map(s => (
                            <option key={s.id} value={s.id} className="bg-[#121413] text-gray-200">{s.title}</option>
                          ))}
                        </select>
                        <button 
                          type="button"
                          onClick={() => setIsSnippetModalOpen(true)}
                          className="text-[10px] text-[#7A8C74] hover:text-[#62735C] transition-colors ml-1 font-semibold flex items-center"
                        >
                          <i className="ph ph-plus mr-0.5"></i> Add Snippet
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">{replyText.length} / 1000</span>
                    <button 
                      type="button"
                      onClick={handlePublish}
                      disabled={!replyText.trim()}
                      className="bg-[#7A8C74] hover:bg-[#62735C] text-white px-5 py-1.5 rounded-sm text-[12px] font-semibold shadow-sm transition-colors btn-press flex items-center cursor-pointer disabled:opacity-50"
                    >
                      <i className="ph ph-paper-plane-tilt mr-1.5"></i> 
                      <span>{composerTab === 'public' ? 'Publish Reply' : 'Save Note'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-ink-muted">
            <span>Select a review from the queue to start resolution.</span>
          </div>
        )}
      </div>

      {/* Snippet Modal */}
      <SnippetModal 
        isOpen={isSnippetModalOpen} 
        onClose={() => setIsSnippetModalOpen(false)} 
        onSave={handleCreateSnippetSubmit}
      />

      {/* Order drawer inspection */}
      <OrderDrawer
        isOpen={isOrderDrawerOpen}
        onClose={() => setIsOrderDrawerOpen(false)}
        orderNumber={selectedReview?.orderNumber || ''}
        orderDetails={selectedOrderDetails}
        isLoading={isLoadingOrderDetails}
      />

    </div>
  );
}
