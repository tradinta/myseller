'use client';

import React, { useState, useEffect } from 'react';

interface RatingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  userId?: string;
  onReviewSubmitted: (newReview: any) => void;
}

export default function RatingWizardModal({
  isOpen,
  onClose,
  productId,
  userId,
  onReviewSubmitted
}: RatingWizardModalProps) {
  const [wizardStep, setWizardStep] = useState(1);
  const [isCheckingPurchase, setIsCheckingPurchase] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState<string | null>(null);
  const [alreadyRated, setAlreadyRated] = useState(false);

  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Auto-reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setWizardStep(1);
      setNewRating(5);
      setNewComment('');
      setAttachedImages([]);
      setAlreadyRated(false);
      checkPurchaseStatus();
    }
  }, [isOpen, productId, userId]);

  const checkPurchaseStatus = async () => {
    if (!userId) return;
    setIsCheckingPurchase(true);
    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
      const res = await fetch(`${API_URL}/products/${productId}/purchase-status?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setHasPurchased(data.purchased);
        setPurchaseDate(data.purchaseDate);
        setAlreadyRated(data.alreadyRated || false);
      }
    } catch (err) {
      console.error('Failed to verify purchase status:', err);
      setHasPurchased(false);
      setPurchaseDate(null);
      setAlreadyRated(false);
    } finally {
      setIsCheckingPurchase(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxImages = hasPurchased ? 3 : 1;
    if (attachedImages.length >= maxImages) {
      alert(`You can only attach up to ${maxImages} images.`);
      return;
    }

    setIsUploadingImage(true);
    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_URL}/upload?folder=reviews`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Image upload failed');
      }

      const data = await res.json();
      setAttachedImages((prev) => [...prev, data.url]);
    } catch (err: any) {
      console.error(err);
      alert('Failed to upload image. Please try again.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      alert('Please log in to post a review.');
      return;
    }
    if (!newComment.trim()) {
      alert('Please enter your review comment.');
      return;
    }
    setSubmittingReview(true);
    try {
      let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
      }
      const API_URL = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
      const res = await fetch(`${API_URL}/products/${productId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          rating: newRating,
          comment: newComment,
          imageUrl: attachedImages.length > 0 ? attachedImages.join(',') : undefined
        })
      });
      if (res.ok) {
        const payload = await res.json();
        onReviewSubmitted(payload.review);
        setWizardStep(3);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to submit review.');
      }
    } catch (err: any) {
      console.error('Failed to submit review:', err);
      alert('Failed to submit review: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-ink-dark/60 backdrop-blur-sm transition-opacity duration-300" 
        onClick={onClose} 
      />
      
      {/* Modal Box */}
      <div className="relative w-full max-w-[420px] bg-white dark:bg-dark-bg rounded-xl shadow-2xl p-6 overflow-hidden border border-gray-200 dark:border-dark-border animate-pop-in text-ink-dark dark:text-gray-100">
        {wizardStep !== 3 && (
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-ink-muted hover:bg-gray-100 dark:hover:bg-dark-hover transition-colors"
          >
            <i className="ph-bold ph-x text-sm"></i>
          </button>
        )}

        {/* Step Indicators */}
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100 dark:border-dark-border">
          <span className="text-[10px] font-mono tracking-wider text-ink-muted dark:text-gray-500 uppercase">
            {wizardStep === 1 ? 'Step 1: Verify Purchase' : wizardStep === 2 ? 'Step 2: Submit Rating' : 'Step 3: Completed'}
          </span>
          <div className="flex space-x-1">
            <div className={`w-4 h-1 rounded-full transition-colors ${wizardStep >= 1 ? 'bg-brand-500' : 'bg-gray-200 dark:bg-zinc-800'}`}></div>
            <div className={`w-4 h-1 rounded-full transition-colors ${wizardStep >= 2 ? 'bg-brand-500' : 'bg-gray-200 dark:bg-zinc-800'}`}></div>
            <div className={`w-4 h-1 rounded-full transition-colors ${wizardStep >= 3 ? 'bg-brand-500' : 'bg-gray-200 dark:bg-zinc-800'}`}></div>
          </div>
        </div>

        {/* Step 1: Verification */}
        {wizardStep === 1 && (
          <div>
            {isCheckingPurchase ? (
              <div className="py-8 flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-[12px] text-ink-muted font-mono animate-pulse">Checking shop records...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {alreadyRated ? (
                  <div>
                    <div className="w-12 h-12 border rounded-xl flex items-center justify-center mb-5 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-250 dark:border-amber-500/20">
                      <i className="text-2xl ph-bold ph-warning"></i>
                    </div>
                    <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-2">Already Rated</h2>
                    <p className="text-ink-base dark:text-gray-400 text-[12px] leading-relaxed mb-6">
                      You have already rated this product. We only allow one rating per customer per product.
                    </p>
                    <button 
                      onClick={onClose}
                      className="w-full h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center"
                    >
                      Close
                    </button>
                  </div>
                ) : hasPurchased ? (
                  <div>
                    <div className="w-12 h-12 border rounded-xl flex items-center justify-center mb-5 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20">
                      <i className="text-2xl ph-fill ph-seal-check"></i>
                    </div>
                    <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-2">Verified Purchase</h2>
                    <p className="text-ink-base dark:text-gray-400 text-[12px] leading-relaxed">
                      You purchased this item on <strong className="font-semibold">{purchaseDate ? new Date(purchaseDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '...'}</strong>. Let everyone know what you think about it!
                    </p>
                    <button 
                      onClick={() => setWizardStep(2)}
                      className="w-full h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center mt-6"
                    >
                      Continue
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="w-12 h-12 border rounded-xl flex items-center justify-center mb-5 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-250 dark:border-amber-500/20">
                      <i className="text-2xl ph-bold ph-warning"></i>
                    </div>
                    <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-2">Direct Deal</h2>
                    <p className="text-ink-base dark:text-gray-400 text-[12px] leading-relaxed">
                      We couldn't verify your purchase for this item in our record ledger, but you can still rate it and share your feedback.
                    </p>
                    <button 
                      onClick={() => setWizardStep(2)}
                      className="w-full h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center mt-6"
                    >
                      Continue
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Rating Form */}
        {wizardStep === 2 && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <div className="w-12 h-12 border rounded-xl flex items-center justify-center mb-4 text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-200 dark:border-brand-500/20">
                <i className="text-2xl ph-bold ph-pencil-simple"></i>
              </div>
              <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-1">Rate this item</h2>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-[10px] uppercase font-mono text-ink-muted dark:text-gray-500 font-semibold">Rating</label>
              <div className="flex space-x-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button 
                    type="button" 
                    key={star} 
                    onClick={() => setNewRating(star)} 
                    className="text-2xl text-brand-500 hover:scale-110 transition-transform"
                  >
                    <i className={star <= newRating ? "ph-fill ph-star" : "ph ph-star text-gray-300 dark:text-zinc-700"}></i>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-[10px] uppercase font-mono text-ink-muted dark:text-gray-500 font-semibold">
                Attach Photos ({hasPurchased ? 'Max 3' : 'Max 1'}, Optional)
              </label>
              <div className="flex flex-col space-y-2">
                <div className="flex items-center space-x-3">
                  {attachedImages.length < (hasPurchased ? 3 : 1) && (
                    <label className="cursor-pointer bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border px-3 py-1.5 rounded-lg text-[11px] font-medium text-ink-base hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors">
                      <span>{isUploadingImage ? 'Uploading...' : 'Choose File'}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                        disabled={isUploadingImage}
                        className="hidden" 
                      />
                    </label>
                  )}
                  {attachedImages.length > 0 && (
                    <span className="text-[11px] text-ink-muted dark:text-gray-400">
                      {attachedImages.length}/{hasPurchased ? 3 : 1} photo{hasPurchased ? 's' : ''} added
                    </span>
                  )}
                </div>
                {attachedImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {attachedImages.map((img, idx) => (
                      <div key={idx} className="relative group w-16 h-16 rounded-lg border border-gray-200 dark:border-dark-border overflow-hidden">
                        <img src={img} className="w-full h-full object-cover" alt="Attachment" />
                        <button 
                          type="button" 
                          onClick={() => setAttachedImages(attachedImages.filter((_, i) => i !== idx))} 
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity duration-200"
                        >
                          <i className="ph ph-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-[10px] uppercase font-mono text-ink-muted dark:text-gray-500 font-semibold">Your Review</label>
              <textarea 
                required 
                rows={4}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share details of your experience..."
                className="w-full p-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-lg text-[12px] outline-none focus:border-brand-500 resize-none text-ink-dark dark:text-gray-100"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <button 
                type="button"
                onClick={() => setWizardStep(1)}
                className="w-1/3 h-10 border border-gray-300 dark:border-dark-border text-ink-base dark:text-gray-200 rounded-lg font-bold text-[12px] hover:bg-gray-50 dark:hover:bg-dark-hover transition-colors flex items-center justify-center"
              >
                Back
              </button>
              <button 
                type="submit" 
                disabled={submittingReview || isUploadingImage}
                className="flex-1 h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Success Screen */}
        {wizardStep === 3 && (
          <div className="space-y-6 text-center py-2">
            <div className="w-12 h-12 border rounded-xl flex items-center justify-center mb-5 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20 mx-auto">
              <i className="text-2xl ph ph-check-circle"></i>
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-ink-dark dark:text-gray-100 mb-2">Review Submitted</h2>
              <p className="text-ink-base dark:text-gray-400 text-[12px] leading-relaxed">
                Thank you! Your feedback helps the community build trust and make better shopping decisions.
              </p>
            </div>

            <button 
              onClick={onClose}
              className="w-full h-10 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-[12px] transition-all shadow-sm btn-press flex items-center justify-center"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
