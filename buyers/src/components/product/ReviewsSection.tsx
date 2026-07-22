'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';

interface ReviewsSectionProps {
  reviews: any[];
  userId?: string;
  onOpenRatingWizard: () => void;
  onReviewsChange: (newReviews: any[]) => void;
  isStoreVerified?: boolean;
  isLoading?: boolean;
}

export default function ReviewsSection({
  reviews,
  userId,
  onOpenRatingWizard,
  onReviewsChange,
  isStoreVerified = false,
  isLoading = false
}: ReviewsSectionProps) {
  const [filterVerifiedOnly, setFilterVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('Highest Rated');

  // Aggregate and distribution statistics
  const stats = useMemo(() => {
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

  // Process and sort reviews list
  const processedReviews = useMemo(() => {
    let list = [...reviews];
    if (filterVerifiedOnly) {
      list = list.filter(r => r.isVerified);
    }
    if (sortBy === 'Most Recent') {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'Highest Rated') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'Lowest Rated') {
      list.sort((a, b) => a.rating - b.rating);
    }
    return list;
  }, [reviews, filterVerifiedOnly, sortBy]);

  // Handle review likes & dislikes reactions
  const handleReact = async (reviewId: string, type: 'LIKE' | 'DISLIKE') => {
    if (!userId) {
      alert('Please log in to like or dislike reviews.');
      return;
    }

    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const res = await fetch(`${API_URL}/products/reviews/${reviewId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, type }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = reviews.map(r =>
          r.id === reviewId
            ? { ...r, likes: data.likes, dislikes: data.dislikes, userReaction: data.userReaction }
            : r
        );
        onReviewsChange(updated);
      }
    } catch (err) {
      console.error('Failed to react to review:', err);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
      {/* Stats Column */}
      <div className="lg:col-span-4 flex flex-col">
        <h3 className="text-[12px] font-semibold text-ink-dark dark:text-gray-200 uppercase tracking-wider mb-6">Customer Reviews</h3>
        
        <div className="flex items-end space-x-4 mb-6">
          <span className="text-5xl font-bold text-ink-dark dark:text-gray-100 tracking-tighter leading-none">{stats.average}</span>
          <div className="flex flex-col pb-1">
            <div className="flex text-brand-500 dark:text-brand-400 text-sm mb-1">
              {Array.from({ length: 5 }).map((_, idx) => {
                const isFilled = idx < Math.round(stats.average);
                return <i key={idx} className={isFilled ? "ph-fill ph-star" : "ph ph-star text-gray-300 dark:text-dark-border"}></i>;
              })}
            </div>
            <span className="text-[11px] font-mono text-ink-muted dark:text-gray-500">Based on {stats.count} reviews</span>
          </div>
        </div>

        {/* Histogram */}
        <div className="space-y-2 mb-8">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = stats.distribution[stars as 1|2|3|4|5] || 0;
            const percentage = stats.count > 0 ? Math.round((count / stats.count) * 105) / 1.05 : 0; // round safely
            const roundedPct = percentage > 100 ? 100 : Math.round(percentage);
            return (
              <div key={stars} className="flex items-center text-[11px] font-mono">
                <span className="w-8 text-ink-muted">{stars} <i className="ph-fill ph-star text-[10px]"></i></span>
                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-dark-border rounded-full overflow-hidden mx-3">
                  <div className="h-full bg-brand-500" style={{ width: `${roundedPct}%` }}></div>
                </div>
                <span className="w-8 text-right text-ink-dark dark:text-gray-300">{roundedPct}%</span>
              </div>
            );
          })}
        </div>

        {!userId ? (
          <div className="bg-[#FAFAFA] dark:bg-[#121413] border border-gray-255 dark:border-dark-border p-5 rounded-sm text-center space-y-3">
            <p className="text-[12px] text-ink-muted">Only registered buyers can rate items and post reviews.</p>
            <Link 
              href="/login" 
              className="inline-flex items-center justify-center bg-brand-500 hover:bg-brand-600 text-white text-[11px] font-bold px-4 py-2 rounded-xs transition-colors w-full"
            >
              Sign In to Review
            </Link>
          </div>
        ) : (
          <button 
            onClick={onOpenRatingWizard} 
            className="w-full border border-gray-300 dark:border-dark-border bg-white dark:bg-transparent text-ink-dark dark:text-gray-200 text-[12px] font-medium py-2 rounded-sm hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors shadow-sm btn-press"
          >
            Submit Review
          </button>
        )}
      </div>

      {/* Reviews List */}
      <div className="lg:col-span-8 flex flex-col space-y-4">
        {/* Filter bar for reviews */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-dark-border pb-3 mb-2 gap-3">
          <span className="text-[12px] font-medium text-ink-dark dark:text-gray-200 font-mono">
            Displaying {processedReviews.length} of {reviews.length} reviews
          </span>
          <div className="flex items-center space-x-4 text-[11px]">
            {/* Verified filter */}
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input 
                type="checkbox" 
                checked={filterVerifiedOnly}
                onChange={(e) => setFilterVerifiedOnly(e.target.checked)}
                className="appearance-none w-3 h-3 border border-gray-300 dark:border-gray-600 rounded-xs checked:bg-brand-500 checked:border-brand-500 transition-colors"
              />
              <span className="text-ink-dark dark:text-gray-300 font-medium">Verified Only</span>
            </label>
            
            <div className="flex items-center space-x-1">
              <span className="text-ink-muted dark:text-gray-500">Sort by:</span>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none text-ink-dark dark:text-gray-200 font-semibold focus:outline-none cursor-pointer"
              >
                <option>Highest Rated</option>
                <option>Most Recent</option>
                <option>Lowest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {isLoading ? (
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
          <div className="py-12 text-center border border-dashed border-gray-200 dark:border-dark-border rounded-sm">
            <i className="ph ph-chat-centered-text text-3xl text-ink-muted dark:text-gray-600 mb-2"></i>
            <p className="text-[12px] text-ink-muted font-medium">No reviews match your filters. Be the first to review this product!</p>
          </div>
        ) : (
          processedReviews.map((rev) => {
            const initials = rev.userName ? rev.userName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
            const dateStr = new Date(rev.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
            
            return (
              <div key={rev.id} className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm shadow-sm flex flex-col sm:flex-row gap-5 animate-fade-in">
                <div className="w-full sm:w-48 shrink-0 flex flex-col">
                  <div className="flex items-center space-x-2 mb-1.5">
                    {rev.userImage ? (
                      <img src={rev.userImage} alt={rev.userName} className="w-6 h-6 rounded-xs object-cover border border-gray-200 dark:border-dark-border" />
                    ) : (
                      <div className="w-6 h-6 rounded-xs bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 flex items-center justify-center text-[10px] font-bold">{initials}</div>
                    )}
                    <span className="font-medium text-[12px] text-ink-dark dark:text-gray-200">{rev.userName}</span>
                  </div>
                  <div className="mb-2">
                    {rev.isVerified ? (
                      <div className="flex items-center space-x-1">
                        <span className="inline-flex items-center bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-brand-200 dark:border-brand-500/20">
                          <i className="ph-fill ph-seal-check mr-1 text-[10px]"></i> Verified
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1.5">
                        <span className="inline-flex items-center bg-amber-50 text-amber-705 dark:bg-amber-500/10 dark:text-amber-400 px-1.5 py-0.5 rounded-xs text-[9px] font-bold border border-amber-200 dark:border-amber-500/20">
                          <i className="ph-fill ph-warning mr-1 text-[10px]"></i> {rev.isVerified ? 'Unverified Purchase' : 'Guest Review'}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">{rev.purchaseDetails || 'Store Guest'}</span>
                  <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">Date: {dateStr}</span>
                </div>
                <div className="flex-1">
                  <div className="flex text-brand-500 dark:text-brand-400 text-xs mb-2">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <i key={idx} className={idx < rev.rating ? "ph-fill ph-star" : "ph ph-star text-gray-300 dark:text-dark-border"}></i>
                    ))}
                  </div>
                  <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed mb-3 whitespace-pre-line">
                    {rev.comment}
                  </p>
                  {rev.imageUrl && (
                    <div className="mt-2 mb-4 flex flex-wrap gap-2">
                      {rev.imageUrl.split(',').map((url: string, index: number) => {
                        const trimmedUrl = url.trim();
                        if (!trimmedUrl) return null;
                        return (
                          <a key={index} href={trimmedUrl} target="_blank" rel="noopener noreferrer">
                            <img src={trimmedUrl} className="w-24 h-24 object-cover rounded-xs border border-gray-250 dark:border-dark-border shadow-sm hover:scale-[1.02] transition-transform duration-200 cursor-pointer" alt={`Attached photo ${index + 1}`} />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {rev.replyComment && (
                    <div className="mt-4 p-4 bg-gray-50 dark:bg-[#121413] border-l-2 border-brand-500 dark:border-brand-400 rounded-r-xs space-y-1.5">
                      <div className="flex items-center space-x-1.5 text-[10px] font-bold text-ink-dark dark:text-gray-200">
                        {isStoreVerified ? (
                          <i className="ph-fill ph-seal-check text-brand-500 text-sm"></i>
                        ) : (
                          <i className="ph ph-chat-text text-ink-muted text-[13px]"></i>
                        )}
                        <span>Storefront Reply</span>
                        <span className="text-[9px] font-mono text-ink-muted dark:text-gray-500">
                          • {new Date(rev.replyCreatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.')}
                        </span>
                      </div>
                      <p className="text-[12px] text-ink-base dark:text-gray-400 leading-relaxed italic whitespace-pre-line">
                        "{rev.replyComment}"
                      </p>
                    </div>
                  )}
                  <div className="flex items-center space-x-4 text-[11px] text-ink-muted dark:text-gray-500 mt-2">
                    <button 
                      onClick={() => handleReact(rev.id, 'LIKE')}
                      className={`flex items-center space-x-1 transition-colors ${rev.userReaction === 'LIKE' ? 'text-brand-600 dark:text-brand-400 font-semibold' : 'hover:text-brand-500'}`}
                    >
                      <i className={rev.userReaction === 'LIKE' ? 'ph-fill ph-thumbs-up' : 'ph ph-thumbs-up'}></i>
                      <span>Helpful ({rev.likes || 0})</span>
                    </button>
                    <button 
                      onClick={() => handleReact(rev.id, 'DISLIKE')}
                      className={`flex items-center space-x-1 transition-colors ${rev.userReaction === 'DISLIKE' ? 'text-red-500 dark:text-red-400 font-semibold' : 'hover:text-red-500'}`}
                    >
                      <i className={rev.userReaction === 'DISLIKE' ? 'ph-fill ph-thumbs-down' : 'ph ph-thumbs-down'}></i>
                      <span>Unhelpful ({rev.dislikes || 0})</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
