import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import QuickAuthModal from '@/components/profile/QuickAuthModal';

interface SellerReviewsTabProps {
  sellerId: string;
  openInfoModal: (type: 'verified' | 'direct' | 'unverified-shop') => void;
  isStoreVerified?: boolean;
}

export default function SellerReviewsTab({ sellerId, openInfoModal, isStoreVerified = false }: SellerReviewsTabProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterVerifiedOnly, setFilterVerifiedOnly] = useState(false);
  const [filterWithImages, setFilterWithImages] = useState(false);
  const [sortBy, setSortBy] = useState('Highest Rated');
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterRating, setFilterRating] = useState('All Ratings');
  const [page, setPage] = useState(1);
  const reviewsPerPage = 5;

  const { data: session } = authClient.useSession();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleHelpfulClick = (reviewId: string) => {
    if (!session) {
      setIsAuthModalOpen(true);
    } else {
      setReviews(prev => prev.map(r => {
        if (r.id === reviewId) {
          const isHelpful = r.isHelpfulByUser;
          return {
            ...r,
            isHelpfulByUser: !isHelpful,
            helpfulCount: (r.helpfulCount || 0) + (isHelpful ? -1 : 1)
          };
        }
        return r;
      }));
    }
  };

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [filterVerifiedOnly, filterWithImages, sortBy, filterProduct, filterRating]);
  useEffect(() => {
    async function loadReviews() {
      try {
        setLoading(true);
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        if (baseUrl.endsWith('/')) {
          baseUrl = baseUrl.slice(0, -1);
        }
        const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
        const res = await fetch(`${API_URL}/organizations/details/${sellerId}/reviews`);
        if (res.ok) {
          const data = await res.json();
          setReviews(data);
        }
      } catch (err) {
        console.error('Failed to load reviews:', err);
      } finally {
        setLoading(false);
      }
    }
    if (sellerId) {
      loadReviews();
    }
  }, [sellerId]);

  // Unique products list from reviews to populate the filter dropdown
  const productLines = React.useMemo(() => {
    const names = new Set<string>();
    reviews.forEach(r => {
      if (r.product?.title) {
        names.add(r.product.title);
      }
    });
    return Array.from(names);
  }, [reviews]);

  const countWithImages = React.useMemo(() => {
    return reviews.filter(r => r.imageUrl || r.image).length;
  }, [reviews]);

  // Process filters & sorting
  const processedReviews = React.useMemo(() => {
    let list = [...reviews];
    
    // Verified Only
    if (filterVerifiedOnly) {
      list = list.filter(r => r.isVerified);
    }

    // With Images
    if (filterWithImages) {
      list = list.filter(r => r.imageUrl || r.image);
    }
    
    // Product Line Filter
    if (filterProduct !== 'All Products') {
      list = list.filter(r => r.product?.title === filterProduct);
    }

    // Rating Filter
    if (filterRating !== 'All Ratings') {
      if (filterRating === '5 Stars Only') {
        list = list.filter(r => r.rating === 5);
      } else if (filterRating === '4 Stars & Up') {
        list = list.filter(r => r.rating >= 4);
      } else if (filterRating === 'Critical Reviews') {
        list = list.filter(r => r.rating <= 2);
      }
    }

    // Sorting
    if (sortBy === 'Most Recent') {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'Highest Rated') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'Lowest Rated') {
      list.sort((a, b) => a.rating - b.rating);
    }

    return list;
  }, [reviews, filterVerifiedOnly, filterWithImages, filterProduct, filterRating, sortBy]);

  const totalPages = Math.ceil(processedReviews.length / reviewsPerPage);
  const paginatedReviews = React.useMemo(() => {
    const start = (page - 1) * reviewsPerPage;
    return processedReviews.slice(start, start + reviewsPerPage);
  }, [processedReviews, page, reviewsPerPage]);

  // Compute stats based on ALL reviews
  const stats = React.useMemo(() => {
    const count = reviews.length;
    if (count === 0) {
      return { average: 5.0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const average = parseFloat((sum / count).toFixed(1));
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
      const rate = r.rating as 1 | 2 | 3 | 4 | 5;
      if (distribution[rate] !== undefined) {
        distribution[rate]++;
      }
    });
    return { average, count, distribution };
  }, [reviews]);

  return (
    <div className="animate-in fade-in duration-300 flex-1 flex flex-col min-w-0">
        
        {/* Dense Ratings Aggregate & Filters */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm p-4 mb-6 flex flex-col xl:flex-row gap-6">
            
            {/* Left: Aggregate Data */}
            <div className="w-full xl:w-1/3 flex flex-col xl:border-r border-gray-100 dark:border-dark-border xl:pr-6">
                <div className="flex items-end space-x-3 mb-4">
                    <span className="text-4xl font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none">{stats.average}</span>
                    <div className="flex flex-col pb-0.5">
                        <div className="flex text-brand-500 dark:text-brand-400 text-sm mb-0.5">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <i key={idx} className={idx < Math.round(stats.average) ? "ph-fill ph-star" : "ph ph-star text-gray-300 dark:text-dark-border"}></i>
                            ))}
                        </div>
                        <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">Based on {stats.count} reviews</span>
                    </div>
                </div>

                {/* Distribution Bars */}
                <div className="flex flex-col space-y-1.5 mb-4">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = stats.distribution[stars as 1|2|3|4|5] || 0;
                      const percentage = stats.count > 0 ? Math.round((count / stats.count) * 100) : 0;
                      return (
                        <div key={stars} className="flex items-center text-[10px] font-mono text-ink-muted dark:text-gray-500">
                            <span className="w-3">{stars}</span> <i className="ph-fill ph-star text-[8px] text-gray-300 dark:text-gray-650 mx-1.5"></i>
                            <div className="flex-1 h-1.5 bg-surface-bg dark:bg-[#121413] rounded-full overflow-hidden mx-2">
                              <div className="h-full bg-brand-500" style={{width: `${percentage}%`}}></div>
                            </div>
                            <span className="w-6 text-right text-ink-dark dark:text-gray-300">{count}</span>
                        </div>
                      );
                    })}
                </div>
            </div>

            {/* Right: Detailed Filters */}
            <div className="flex-1 flex flex-col justify-between">
                <div className="flex items-center space-x-2 text-[11px] text-ink-muted dark:text-gray-500 font-medium uppercase tracking-wider mb-3">
                    <i className="ph ph-faders"></i> Filter Reviews
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono">Product Line</label>
                        <select 
                          value={filterProduct}
                          onChange={(e) => setFilterProduct(e.target.value)}
                          className="bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[11px] text-ink-dark dark:text-gray-200 py-1.5 px-2 focus:outline-none focus:border-brand-500 cursor-pointer w-full"
                        >
                            <option>All Products</option>
                            {productLines.map(name => (
                              <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono">Rating</label>
                        <select 
                          value={filterRating}
                          onChange={(e) => setFilterRating(e.target.value)}
                          className="bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[11px] text-ink-dark dark:text-gray-200 py-1.5 px-2 focus:outline-none focus:border-brand-500 cursor-pointer w-full"
                        >
                            <option>All Ratings</option>
                            <option>5 Stars Only</option>
                            <option>4 Stars & Up</option>
                            <option>Critical Reviews</option>
                        </select>
                    </div>
                    <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono">Sort By</label>
                        <select 
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-sm text-[11px] text-ink-dark dark:text-gray-200 py-1.5 px-2 focus:outline-none focus:border-brand-500 cursor-pointer w-full"
                        >
                            <option>Highest Rated</option>
                            <option>Most Recent</option>
                            <option>Lowest Rated</option>
                        </select>
                    </div>
                </div>
                
                 <div className="flex items-center space-x-6 mt-4 pt-3 border-t border-gray-100 dark:border-dark-border">
                    <label className="flex items-center space-x-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={filterVerifiedOnly}
                          onChange={(e) => setFilterVerifiedOnly(e.target.checked)}
                          className="appearance-none w-3.5 h-3.5 border border-gray-300 dark:border-gray-600 rounded-sm checked:bg-brand-500 checked:border-brand-500 transition-colors cursor-pointer" 
                        />
                        <span className="text-[11px] text-ink-dark dark:text-gray-300 font-medium">Verified Buyers Only</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={filterWithImages}
                          onChange={(e) => setFilterWithImages(e.target.checked)}
                          className="appearance-none w-3.5 h-3.5 border border-gray-300 dark:border-gray-600 rounded-sm checked:bg-brand-500 checked:border-brand-500 transition-colors cursor-pointer" 
                        />
                        <span className="text-[11px] text-ink-dark dark:text-gray-300 font-medium">With Images ({countWithImages})</span>
                    </label>
                </div>
            </div>
        </div>

        {/* Review Feed */}
        <div className="flex flex-col space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm flex flex-col sm:flex-row gap-5 animate-pulse">
                    <div className="w-full sm:w-48 shrink-0 flex flex-col space-y-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-xs bg-gray-200 dark:bg-zinc-800" />
                        <div className="w-24 h-4 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                      </div>
                      <div className="w-20 h-5 bg-gray-250 dark:bg-zinc-800 rounded-md" />
                      <div className="w-28 h-3.5 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                      <div className="w-24 h-3.5 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex space-x-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <div key={s} className="w-3.5 h-3.5 bg-gray-200 dark:bg-zinc-800 rounded-full" />
                        ))}
                      </div>
                      <div className="w-full h-4 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                      <div className="w-5/6 h-4 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                      <div className="w-2/3 h-4 bg-gray-200 dark:bg-zinc-800 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            ) : processedReviews.length === 0 ? (
              <div className="py-12 text-center bg-white dark:bg-dark-card border border-dashed border-gray-200 dark:border-dark-border rounded-sm">
                <i className="ph ph-chat-centered-text text-3xl text-ink-muted dark:text-gray-650 mb-2"></i>
                <p className="text-[12px] text-ink-muted font-medium">No reviews match your filters.</p>
              </div>
            ) : (
              paginatedReviews.map((rev) => {
                const authorName = rev.userName || rev.author || 'Anonymous User';
                const initials = authorName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'U';
                const dateVal = rev.createdAt ? new Date(rev.createdAt) : null;
                const dateStr = (dateVal && !isNaN(dateVal.getTime())) 
                  ? dateVal.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.')
                  : (rev.timeAgo || 'Recently');
                
                return (
                  <div key={rev.id} className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm p-4 flex flex-col md:flex-row gap-4 md:gap-6 animate-fade-in">
                      {/* User Column */}
                      <div className="w-full md:w-48 flex flex-col shrink-0">
                          <div className="flex items-center space-x-2 mb-2">
                              <div className="w-7 h-7 bg-brand-50 dark:bg-brand-900/30 rounded-full flex items-center justify-center text-brand-700 dark:text-brand-400 font-medium text-[11px]">
                                  {initials}
                              </div>
                              <div className="flex flex-col">
                                  <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200 leading-tight">{authorName}</span>
                                  <span className="text-[10px] text-ink-muted dark:text-gray-500 font-mono">{dateStr}</span>
                              </div>
                          </div>
                          <div>
                              {rev.isVerified ? (
                                <span className="inline-flex items-center w-fit bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-brand-200 dark:border-brand-500/20 uppercase tracking-wider">
                                    <i className="ph-fill ph-seal-check mr-1 text-[10px]"></i> Verified Buyer
                                </span>
                              ) : (
                                <div className="flex items-center space-x-1.5">
                                  <span className="inline-flex items-center w-fit bg-amber-50 text-amber-705 dark:bg-amber-500/10 dark:text-amber-450 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-amber-200 dark:border-amber-500/20 uppercase tracking-wider">
                                      <i className="ph-fill ph-warning mr-1 text-[10px]"></i> Direct Deal
                                  </span>
                                  <button 
                                    onClick={() => openInfoModal('direct')}
                                    className="text-[9px] text-brand-600 dark:text-brand-400 hover:text-brand-700 underline font-medium cursor-pointer"
                                  >
                                    Learn More
                                  </button>
                                </div>
                              )}
                          </div>
                      </div>
                      
                      {/* Content Column */}
                      <div className="flex-1 flex flex-col">
                          <div className="flex text-brand-500 dark:text-brand-400 text-xs mb-2">
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <i key={idx} className={idx < rev.rating ? "ph-fill ph-star" : "ph ph-star text-gray-300 dark:text-dark-border"}></i>
                              ))}
                          </div>
                          <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed mb-4 whitespace-pre-line">
                              {rev.comment || rev.content}
                          </p>

                          {rev.replyComment && (
                             <div className="mb-4 p-4 bg-gray-55 dark:bg-[#121413] border-l-2 border-brand-500 dark:border-brand-400 rounded-r-xs space-y-1.5">
                               <div className="flex items-center space-x-1.5 text-[10px] font-bold text-ink-dark dark:text-gray-200">
                                 {isStoreVerified ? (
                                   <i className="ph-fill ph-seal-check text-brand-500 text-sm"></i>
                                 ) : (
                                   <i className="ph ph-chat-text text-ink-muted text-[13px]"></i>
                                 )}
                                 <span>Storefront Reply</span>
                                 <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">
                                   • {rev.replyCreatedAt ? new Date(rev.replyCreatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.') : 'Recently'}
                                 </span>
                               </div>
                               <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed italic whitespace-pre-line">
                                 "{rev.replyComment}"
                               </p>
                             </div>
                          )}
                          <div className="flex items-center space-x-4 mt-auto border-t border-gray-100 dark:border-dark-border pt-3">
                              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-mono">Helpful?</span>
                              <button 
                                onClick={() => handleHelpfulClick(rev.id)}
                                className={`flex items-center space-x-1.5 text-[11px] hover:text-ink-dark dark:hover:text-gray-200 transition-colors ${
                                  rev.isHelpfulByUser 
                                    ? 'text-brand-600 dark:text-brand-400 font-semibold' 
                                    : 'text-ink-base dark:text-gray-400'
                                }`}
                              >
                                  <i className={`ph ${rev.isHelpfulByUser ? 'ph-thumbs-up-fill text-brand-600 dark:text-brand-400' : 'ph-thumbs-up'}`}></i>
                                  <span>Helpful {rev.helpfulCount > 0 ? `(${rev.helpfulCount})` : ''}</span>
                              </button>
                          </div>
                      </div>

                      {/* Detailed Product Card Sidebar */}
                      {rev.product && (
                        <div className="w-full md:w-64 bg-surface-bg dark:bg-[#121413] rounded-sm p-3.5 border border-gray-200 dark:border-[#1F2320] flex flex-col justify-between space-y-4 shrink-0 shadow-xs">
                            <Link href={`/product/${rev.product.id}`} className="flex items-start space-x-2.5 hover:opacity-85 transition-opacity">
                                <div className="w-11 h-11 bg-gray-100 dark:bg-zinc-800 rounded-xs flex items-center justify-center shrink-0 border border-gray-200 dark:border-[#1F2320] overflow-hidden">
                                  {rev.product.media && rev.product.media.length > 0 ? (
                                    <img 
                                      src={rev.product.media[0]} 
                                      alt={rev.product.title} 
                                      className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal"
                                    />
                                  ) : (
                                    <span className="text-[9px] text-ink-muted uppercase font-mono font-bold leading-none">
                                      {rev.product.category ? rev.product.category.substring(0, 4) : 'Item'}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="text-[11px] font-bold text-ink-dark dark:text-gray-250 leading-tight truncate">{rev.product.title}</span>
                                    <span className="text-[9px] text-ink-muted dark:text-gray-500 font-mono mt-1">Variant: {rev.purchaseDetails || 'Standard'}</span>
                                </div>
                            </Link>
                            <div className="h-px w-full bg-gray-200 dark:bg-[#1F2320]"></div>
                            <div className="flex flex-col space-y-2 text-[10px] font-mono">
                                <div className="flex justify-between items-center">
                                    <span className="text-ink-muted dark:text-gray-500">Dispatch Time</span>
                                    <span className="text-ink-dark dark:text-gray-300 font-medium">N/A</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-ink-muted dark:text-gray-500">Transit</span>
                                    <span className="text-ink-dark dark:text-gray-300 font-medium">N/A</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-ink-muted dark:text-gray-500">Condition</span>
                                    <span className="text-emerald-600 dark:text-emerald-450 font-semibold flex items-center">
                                        <i className="ph-fill ph-seal-check mr-1 text-[11px]"></i> Pristine
                                    </span>
                                </div>
                            </div>
                        </div>
                      )}
                  </div>
                );
              })
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-6 pt-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between">
                  <p className="text-[11px] text-ink-muted dark:text-gray-500 font-mono">
                      Showing <span className="font-medium text-ink-dark dark:text-gray-200">{(page - 1) * reviewsPerPage + 1}-{Math.min(page * reviewsPerPage, processedReviews.length)}</span> of <span className="font-medium text-ink-dark dark:text-gray-200">{processedReviews.length}</span> Reviews
                  </p>
                  <div className="flex items-center space-x-1">
                      <button 
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-muted dark:text-gray-500 rounded-xs disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors"
                      >
                          <i className="ph ph-caret-left text-xs"></i>
                      </button>
                      {Array.from({ length: totalPages }).map((_, idx) => {
                        const pNum = idx + 1;
                        const isCurrent = pNum === page;
                        return (
                          <button 
                            key={pNum}
                            onClick={() => setPage(pNum)}
                            className={`w-7 h-7 flex items-center justify-center border rounded-xs font-mono text-[11px] transition-colors ${
                              isCurrent 
                                ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 font-medium" 
                                : "border-transparent hover:border-gray-200 dark:hover:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200"
                            }`}
                          >
                            {pNum}
                          </button>
                        );
                      })}
                      <button 
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 dark:border-dark-border text-ink-base dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-dark-hover rounded-xs transition-colors disabled:opacity-50"
                      >
                          <i className="ph ph-caret-right text-xs"></i>
                      </button>
                  </div>
              </div>
            )}
        </div>
        <QuickAuthModal 
          isOpen={isAuthModalOpen} 
          onClose={() => setIsAuthModalOpen(false)} 
          onSuccess={() => setIsAuthModalOpen(false)} 
        />
    </div>
  );
}
