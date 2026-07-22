'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface KycDetail {
  id: string;
  name: string;
  type: 'company' | 'individual';
  docs: string[];
  submitted: string;
  status: 'pending' | 'verified' | 'rejected';
  rejectReason?: string | null;
  rejectNotes?: string | null;
  metadata: {
    entityType: string;
    companyName?: string;
    legalName?: string;
    registrationNumber?: string;
    nationalId?: string;
    kraPin: string;
    ownerName?: string;
    ownerPhone?: string;
    ownerEmail?: string;
    files: string[];
  };
}

export default function KycDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [data, setData] = useState<KycDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Decision state
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [flagAccount, setFlagAccount] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchDetail = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(`http://localhost:3001/api/moderator/kyc/${id}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Application not found.');
        }
        const detail = await res.json();
        setData(detail);
      } catch (err: any) {
        setError(err.message || 'Failed to load application.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitSuccess(null);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/kyc/${data.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          rejectReason: decision === 'reject' ? rejectReason : undefined,
          rejectNotes: decision === 'reject' ? rejectNotes : undefined,
          flagAccount: decision === 'reject' ? flagAccount : undefined,
        }),
      });

      if (!res.ok) throw new Error('Failed to submit decision.');

      const result = await res.json();
      setData((prev) => prev ? { ...prev, status: result.status } : prev);
      setSubmitSuccess(decision === 'approve' ? 'Application approved.' : 'Application rejected.');

      window.dispatchEvent(new Event('refresh-reports'));
      window.dispatchEvent(new Event('refresh-reports-count'));
    } catch (err: any) {
      setError(err.message || 'Error submitting decision.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    if (!data || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/moderator/kyc/${data.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'reject',
          rejectReason: 'revoked',
          rejectNotes: 'Verification manually revoked by Compliance Admin.',
          flagAccount: true,
        }),
      });
      if (!res.ok) throw new Error('Failed to revoke.');
      setData((prev) => prev ? { ...prev, status: 'rejected' } : prev);
      setSubmitSuccess('Verification revoked.');
      window.dispatchEvent(new Event('refresh-reports'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <i className="ph ph-circle-notch animate-spin text-3xl text-brand-500"></i>
          <span className="text-[12px] font-semibold text-ink-muted dark:text-gray-500">Loading application...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 max-w-md text-center">
          <i className="ph-fill ph-warning-circle text-3xl text-red-500"></i>
          <span className="text-[13px] font-semibold text-red-500">{error}</span>
          <Link href="/kyc" className="mt-2 px-4 py-1.5 bg-brand-500 hover:bg-brand-600 text-white text-[11px] font-bold rounded-sm transition-colors">
            Back to Applications
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const isPending = data.status === 'pending';
  const isVerified = data.status === 'verified';
  const isRejected = data.status === 'rejected';

  const statusColor = isPending
    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20'
    : isVerified
    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
    : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20';

  return (
    <div className="flex-1 flex flex-col min-h-0 animate-[fadeIn_0.2s_ease-out]" style={{ animation: 'fadeIn 0.2s ease-out' }}>

      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-gray-100 dark:border-[#1C2738] flex items-center justify-between bg-white dark:bg-[#131C2A] shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href="/kyc"
            className="w-8 h-8 flex items-center justify-center rounded-sm text-ink-muted hover:text-ink-dark dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1C2738] transition-colors cursor-pointer"
          >
            <i className="ph ph-arrow-left text-lg"></i>
          </Link>
          <div>
            <h1 className="text-[15px] font-bold text-ink-dark dark:text-gray-100 tracking-tight leading-none mb-1">
              {data.name}
            </h1>
            <p className="text-[10px] text-ink-muted dark:text-gray-500 font-mono uppercase tracking-widest">
              {data.metadata.entityType} · Submitted {data.submitted}
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-sm text-[10px] font-bold uppercase tracking-wider border ${statusColor}`}>
          {isPending && <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse"></div>}
          {isVerified && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></div>}
          {data.status}
        </span>
      </div>

      {/* Success banner */}
      {submitSuccess && (
        <div className="mx-6 mt-4 px-4 py-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 rounded-sm flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-[12px] font-semibold">
          <i className="ph-fill ph-check-circle text-base"></i>
          {submitSuccess}
        </div>
      )}

      {/* Content */}
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">

        {/* Left: Submitted Data & Documents */}
        <div className="md:w-[60%] border-r border-gray-100 dark:border-[#1C2738] p-6 overflow-y-auto bg-white dark:bg-[#131C2A]">

          <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-4 border-b border-gray-100 dark:border-[#1C2738] pb-1">Submitted Data</h4>

          <div className="grid grid-cols-2 gap-y-4 gap-x-6 mb-6">
            <div className="flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Entity Type</span>
              <span className="font-semibold text-[13px] text-ink-dark dark:text-gray-200 capitalize">{data.metadata.entityType}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Name</span>
              <span className="font-semibold text-[13px] text-ink-dark dark:text-gray-200">{data.name}</span>
            </div>
            {data.metadata.nationalId && (
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">National ID</span>
                <span className="font-mono text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.nationalId}</span>
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">KRA PIN</span>
              <span className="font-mono text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.kraPin}</span>
            </div>
            {data.metadata.registrationNumber && (
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Registration No.</span>
                <span className="font-mono text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.registrationNumber}</span>
              </div>
            )}
            {data.metadata.ownerName && (
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Owner</span>
                <span className="font-semibold text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.ownerName}</span>
              </div>
            )}
            {data.metadata.ownerPhone && (
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Owner Phone</span>
                <span className="text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.ownerPhone}</span>
              </div>
            )}
            {data.metadata.ownerEmail && (
              <div className="flex flex-col">
                <span className="text-[10px] text-ink-muted dark:text-gray-500 uppercase tracking-widest font-semibold mb-1">Owner Email</span>
                <span className="text-[13px] text-ink-dark dark:text-gray-200">{data.metadata.ownerEmail}</span>
              </div>
            )}
          </div>

          {/* Checklist */}
          <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-4 border-b border-gray-100 dark:border-[#1C2738] pb-1">Verification Checklist</h4>
          <div className="space-y-2 mb-6 bg-slate-50 dark:bg-[#0B0F19] p-4 rounded-sm border border-gray-200 dark:border-[#1C2738]">
            <label className="flex items-center space-x-3 text-[12px] cursor-pointer">
              <input type="checkbox" className="rounded-sm border-gray-300 text-brand-600 focus:ring-brand-500 h-4 w-4 bg-white dark:bg-[#131C2A]" />
              <span className="text-ink-dark dark:text-gray-300">National ID records match legal name</span>
            </label>
            <label className="flex items-center space-x-3 text-[12px] cursor-pointer">
              <input type="checkbox" className="rounded-sm border-gray-300 text-brand-600 focus:ring-brand-500 h-4 w-4 bg-white dark:bg-[#131C2A]" />
              <span className="text-ink-dark dark:text-gray-300">KRA PIN certificate is valid and active</span>
            </label>
            {data.type === 'company' && (
              <label className="flex items-center space-x-3 text-[12px] cursor-pointer">
                <input type="checkbox" className="rounded-sm border-gray-300 text-brand-600 focus:ring-brand-500 h-4 w-4 bg-white dark:bg-[#131C2A]" />
                <span className="text-ink-dark dark:text-gray-300">CR12 registrations match listed directors</span>
              </label>
            )}
          </div>

          {/* Documents */}
          <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-4 border-b border-gray-100 dark:border-[#1C2738] pb-1">Submitted Documents</h4>

          {data.metadata.files.length === 0 ? (
            <p className="text-[12px] text-ink-muted dark:text-gray-500 italic">No documents attached.</p>
          ) : (
            <div className="space-y-6">
              {data.metadata.files.map((file, idx) => {
                const isImage = /\.(jpg|jpeg|png|webp)$/i.test(file);
                const isPdf = /\.pdf$/i.test(file);
                const isUrl = file.startsWith('http://') || file.startsWith('https://');
                const fileUrl = isUrl ? file : `http://localhost:3001/uploads/${file}`;

                return (
                  <div key={idx} className="border border-gray-200 dark:border-[#1C2738] rounded-sm overflow-hidden bg-slate-50 dark:bg-[#0B0F19] shadow-sm">
                    <div className="px-3 py-2 border-b border-gray-200 dark:border-[#1C2738] flex items-center justify-between bg-white dark:bg-[#131C2A]">
                      <div className="flex items-center gap-2">
                        <i className={`ph-fill text-sm ${isPdf ? 'ph-file-pdf text-red-500' : 'ph-image text-brand-500'}`}></i>
                        <span className="text-[11px] font-semibold text-ink-dark dark:text-gray-200 truncate max-w-[200px] sm:max-w-xs">{file.split('/').pop()}</span>
                      </div>
                      <a href={fileUrl} target="_blank" rel="noreferrer" className="text-[10px] text-brand-500 hover:underline font-bold flex items-center gap-1">
                        <i className="ph ph-arrow-square-out"></i> External Link
                      </a>
                    </div>
                    <div className="flex items-center justify-center p-3 bg-[#f8fafc] dark:bg-[#0c111d] min-h-[150px]">
                      {isImage ? (
                        <div className="w-full flex flex-col items-center p-2">
                          <img 
                            src={fileUrl} 
                            alt={`Document ${idx + 1}`} 
                            className="max-h-[380px] max-w-full object-contain border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-black/20 hover:scale-[1.01] transition-transform duration-200 cursor-zoom-in"
                            onClick={() => window.open(fileUrl, '_blank')}
                          />
                        </div>
                      ) : isPdf ? (
                        <div className="w-full flex flex-col items-center">
                          <iframe 
                            src={fileUrl} 
                            title={`PDF Document ${idx + 1}`} 
                            className="w-full h-[450px] border border-gray-200 dark:border-dark-border rounded-sm bg-white dark:bg-black/20"
                          />
                        </div>
                      ) : (
                        <div className="w-full text-center p-4">
                          <a href={fileUrl} target="_blank" rel="noreferrer" className="text-[12px] text-brand-500 hover:underline font-bold flex items-center justify-center gap-1.5">
                            <i className="ph ph-download"></i> Download Document
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Decision Panel */}
        <div className="md:w-[40%] bg-gray-50 dark:bg-[#0B0F19] p-6 flex flex-col justify-between overflow-y-auto">

          {isPending ? (
            <form onSubmit={handleSubmitDecision} className="space-y-4 flex-1 flex flex-col">
              <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest">Decision</h4>

              <div className="flex flex-col space-y-3">
                {/* Approve */}
                <label className="relative cursor-pointer block">
                  <input type="radio" name="decision" value="approve" checked={decision === 'approve'} onChange={() => setDecision('approve')} className="sr-only peer" />
                  <div className="flex items-start p-3 border border-gray-200 dark:border-[#1C2738] rounded-sm peer-checked:border-green-500 peer-checked:bg-green-50/30 dark:peer-checked:bg-green-950/10 transition-all bg-white dark:bg-[#131C2A]">
                    <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 mr-3 mt-0.5">
                      <div className={`w-2 h-2 rounded-full bg-green-500 transition-opacity ${decision === 'approve' ? 'opacity-100' : 'opacity-0'}`}></div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-bold text-green-700 dark:text-green-400 mb-0.5">Approve</span>
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">Grant verified status and unlock payouts.</span>
                    </div>
                  </div>
                </label>

                {/* Reject */}
                <label className="relative cursor-pointer block">
                  <input type="radio" name="decision" value="reject" checked={decision === 'reject'} onChange={() => setDecision('reject')} className="sr-only peer" />
                  <div className="flex items-start p-3 border border-gray-200 dark:border-[#1C2738] rounded-sm peer-checked:border-red-500 peer-checked:bg-red-50/30 dark:peer-checked:bg-red-950/10 transition-all bg-white dark:bg-[#131C2A]">
                    <div className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center shrink-0 mr-3 mt-0.5">
                      <div className={`w-2 h-2 rounded-full bg-red-500 transition-opacity ${decision === 'reject' ? 'opacity-100' : 'opacity-0'}`}></div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-bold text-red-600 dark:text-red-400 mb-0.5">Reject</span>
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">Deny and request resubmission.</span>
                    </div>
                  </div>
                </label>
              </div>

              {decision === 'reject' && (
                <div className="space-y-4 pt-2">
                  <div className="flex flex-col space-y-1.5">
                    <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300">Reason</label>
                    <select required value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-[#1C2738] rounded-sm text-[11px] font-semibold text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 shadow-sm cursor-pointer">
                      <option value="" disabled>Select reason...</option>
                      <option value="blurry">Illegible or Blurry Documents</option>
                      <option value="mismatch">Name/Details Mismatch</option>
                      <option value="expired">Expired Document</option>
                      <option value="invalid_pin">Invalid or Unverified KRA PIN</option>
                      <option value="fraud">Suspected Fraudulent Document</option>
                    </select>
                  </div>

                  <div className="flex flex-col space-y-1.5">
                    <label className="text-[11px] font-bold text-ink-dark dark:text-gray-300">Notes (sent to seller)</label>
                    <textarea rows={3} required value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)}
                      placeholder="Explain what they need to fix..."
                      className="w-full p-2 bg-white dark:bg-[#131C2A] border border-gray-200 dark:border-[#1C2738] rounded-sm text-[11px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-brand-500 transition-all resize-none placeholder:text-ink-muted" />
                  </div>

                  <label className="flex items-start space-x-2.5 cursor-pointer pt-1">
                    <input type="checkbox" checked={flagAccount} onChange={(e) => setFlagAccount(e.target.checked)} className="mt-1 rounded-sm border-gray-300 text-red-500 focus:ring-red-500 h-4 w-4" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-bold text-red-600 dark:text-red-400">Flag for Trust & Safety</span>
                      <span className="text-[10px] text-ink-muted dark:text-gray-500 leading-tight">If you suspect intentional fraud.</span>
                    </div>
                  </label>
                </div>
              )}

              {error && (
                <div className="px-3 py-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 rounded-sm text-red-600 dark:text-red-400 text-[11px] font-semibold flex items-center gap-1.5">
                  <i className="ph-fill ph-warning-circle text-sm"></i> {error}
                </div>
              )}

              <div className="pt-4 mt-auto">
                <button type="submit" disabled={isSubmitting}
                  className={`w-full px-4 py-2.5 text-white text-[12px] font-bold rounded-sm shadow-sm transition-all flex items-center justify-center cursor-pointer ${
                    decision === 'reject' ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-500 hover:bg-brand-600'
                  }`}>
                  {isSubmitting ? (
                    <><i className="ph ph-circle-notch animate-spin text-lg mr-1.5"></i> Submitting...</>
                  ) : (
                    <span>Submit Decision</span>
                  )}
                </button>
              </div>
            </form>
          ) : isVerified ? (
            <div className="flex flex-col flex-1 justify-between">
              <div>
                <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-4">Status</h4>
                <div className="bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-200 dark:border-emerald-800/30 rounded-sm p-4 flex items-center space-x-3 mb-6">
                  <i className="ph-fill ph-check-circle text-emerald-600 dark:text-emerald-400 text-2xl shrink-0"></i>
                  <div className="flex flex-col">
                    <span className="text-[13px] font-bold text-emerald-800 dark:text-emerald-400">Verified</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-500/80 mt-0.5">Compliance records approved and on file.</span>
                  </div>
                </div>
              </div>
              <div className="pt-6 border-t border-gray-200 dark:border-[#1C2738]">
                <h4 className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-widest mb-3">Danger Zone</h4>
                <p className="text-[11px] text-ink-muted dark:text-gray-500 mb-4 leading-relaxed">
                  Revoking will freeze this seller&apos;s ability to withdraw funds.
                </p>
                <button type="button" onClick={handleRevoke} disabled={isSubmitting}
                  className="w-full px-4 py-2.5 bg-white dark:bg-[#131C2A] border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-[12px] font-bold rounded-sm shadow-sm hover:bg-red-50 dark:hover:bg-red-900/10 transition-all flex items-center justify-center cursor-pointer">
                  <i className="ph ph-warning-circle mr-1.5 text-lg"></i>
                  Revoke Verification
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h4 className="text-[10px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-widest mb-4">Status</h4>
              <div className="bg-red-50 dark:bg-red-950/10 border border-red-200 dark:border-red-800/30 rounded-sm p-4 flex items-start space-x-3">
                <i className="ph-fill ph-x-circle text-red-600 dark:text-red-400 text-2xl shrink-0"></i>
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-red-800 dark:text-red-400">Rejected</span>
                  {data.rejectReason && (
                    <span className="text-[11px] text-red-600 dark:text-red-500/80 mt-1 capitalize">Reason: {data.rejectReason}</span>
                  )}
                  {data.rejectNotes && (
                    <span className="text-[11px] text-ink-muted dark:text-gray-500 mt-1 leading-relaxed">{data.rejectNotes}</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
