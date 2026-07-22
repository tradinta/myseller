'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './PromoWizard.module.css';
import { logActivity } from '@/lib/audit-logger';

interface PromoWizardProps {
  type: 'Code' | 'Auto' | 'BOGO';
  orgId: string;
  catalogProducts: any[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function PromoWizard({ type, orgId, catalogProducts, onClose, onSuccess }: PromoWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  // Step 1: Campaign Identity
  const [promoCode, setPromoCode] = useState('');
  const [strategy, setStrategy] = useState<'general' | 'affiliate'>('general');
  const [influencerSearchQuery, setInfluencerSearchQuery] = useState('');
  const [influencerResults, setInfluencerResults] = useState<any[]>([]);
  const [selectedInfluencer, setSelectedInfluencer] = useState<any | null>(null);
  const [isSearchingInfluencers, setIsSearchingInfluencers] = useState(false);

  // Step 2: Economic Protocol
  const [buyerType, setBuyerType] = useState<'pct' | 'flat' | 'ship'>('pct');
  const [buyerVal, setBuyerVal] = useState('15');
  const [partnerType, setPartnerType] = useState<'pct' | 'flat'>('pct');
  const [partnerVal, setPartnerVal] = useState('5');

  // Step 3: Catalog Scope
  const [scope, setScope] = useState<'all' | 'collection' | 'specific'>('all');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isCatalogBrowseOpen, setIsCatalogBrowseOpen] = useState(false);

  // Step 4: Constraints & Lifecycle
  const [minReqType, setMinReqType] = useState<'none' | 'amt' | 'qty'>('none');
  const [minReqVal, setMinReqVal] = useState('0');
  const [isCapEnabled, setIsCapEnabled] = useState(false);
  const [capValue, setCapValue] = useState('100');
  const [isOnePerCustomer, setIsOnePerCustomer] = useState(false);
  
  // Set default starting date/time (now)
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [isExpiryEnabled, setIsExpiryEnabled] = useState(false);
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Generate random code function
  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPromoCode(result);
  };

  // Autocomplete influencer search query
  useEffect(() => {
    if (strategy !== 'affiliate' || influencerSearchQuery.trim().length < 2) {
      setInfluencerResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingInfluencers(true);
      try {
        const res = await fetch(`http://localhost:3001/api/marketing/influencers/search?q=${encodeURIComponent(influencerSearchQuery)}`, {
          credentials: 'include'
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setInfluencerResults(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearchingInfluencers(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [influencerSearchQuery, strategy]);

  // Submit Handler
  const handleLaunch = async () => {
    if (!promoCode) {
      alert('Access Code is required.');
      return;
    }
    if (strategy === 'affiliate' && !selectedInfluencer) {
      alert('Please search and select a partner influencer to bind.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const isInfluencerCode = strategy === 'affiliate';
      const url = isInfluencerCode 
        ? 'http://localhost:3001/api/marketing/invites' 
        : 'http://localhost:3001/api/marketing/promotions';

      const discountType = buyerType === 'pct' ? 'PERCENTAGE' : 'FLAT';
      const discountValue = buyerType === 'ship' ? 0.00 : parseFloat(buyerVal);

      const body: any = isInfluencerCode ? {
        organizationId: orgId,
        influencerUsername: selectedInfluencer.username,
        codeName: promoCode.toUpperCase(),
        discountType,
        discountValue,
        payoutType: partnerType === 'pct' ? 'PERCENTAGE' : 'FLAT',
        payoutValue: parseFloat(partnerVal),
        scope: scope === 'all' ? 'ALL' : 'SPECIFIC',
        scopeProductIds: selectedProductIds,
      } : {
        organizationId: orgId,
        code: promoCode.toUpperCase(),
        type: type === 'Code' ? 'CODE' : type === 'Auto' ? 'AUTO' : 'BOGO',
        discountType,
        discountValue,
        scope: scope === 'all' ? 'ALL' : 'SPECIFIC',
        scopeProductIds: selectedProductIds,
        maxUses: isCapEnabled ? parseInt(capValue) : 0,
        startDate: startDate,
        endDate: isExpiryEnabled && endDate ? endDate : null,
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'include',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to publish campaign.');
      }

      await logActivity(`Launched promotion campaign code: ${promoCode.toUpperCase()} (${strategy === 'affiliate' ? 'Influencer Partnership' : 'Standard Discount'})`, 'success', 'ph-megaphone');
      onSuccess();
    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.wizardOverlay}>
      <div className={styles.bgMesh}></div>

      {/* Header Segment */}
      <header className={styles.wizardHeader}>
        <div className={styles.headerLeft}>
          <button type="button" onClick={onClose} className={styles.backBtn} aria-label="Close Wizard">
            <i className="ph ph-x"></i>
          </button>
          <div className={styles.titleContainer}>
            <span className={styles.headerTitle}>Discount Protocol</span>
            <span className={styles.stepLabel}>Step {currentStep} of {totalSteps}</span>
          </div>
        </div>

        {/* Progress Fill */}
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${(currentStep / totalSteps) * 100}%` }}></div>
        </div>

        <div style={{ width: 32 }}></div>
      </header>

      {/* Body Segment */}
      <main className={styles.wizardMain}>
        {submitError && (
          <div style={{ padding: '1rem', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#ef4444', borderRadius: '4px', marginBottom: '1.5rem' }}>
            {submitError}
          </div>
        )}

        {/* STEP 1: CAMPAIGN IDENTITY & STRATEGY */}
        {currentStep === 1 && (
          <div className={`${styles.stepContainer} ${styles.stepContainerActive}`}>
            <div className={styles.stepTitleBlock}>
              <h1 className={styles.stepTitle}>Campaign Identity</h1>
              <p className={styles.stepDesc}>Configure the access code and determine if this is a general storefront promotion or a tracked influencer partnership.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className={styles.identityBox}>
                <label className={styles.inputLabel}>Access Code</label>
                <div className={styles.codeRow}>
                  <div className={styles.codeFieldWrapper}>
                    <i className={`ph ph-ticket ${styles.codeFieldIcon}`}></i>
                    <input
                      type="text"
                      className={styles.codeField}
                      placeholder="e.g. SUMMER26"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    />
                  </div>
                  <button type="button" onClick={generateCode} className={styles.generateBtn}>
                    <i className="ph ph-arrows-clockwise mr-2 text-brand-500 text-lg"></i> Generate
                  </button>
                </div>
              </div>

              <div>
                <label className={styles.inputLabel}>Strategy Profile</label>
                <div className={styles.strategyGrid}>
                  {/* General Radio */}
                  <div 
                    onClick={() => { setStrategy('general'); setSelectedInfluencer(null); }}
                    className={`${styles.strategyCard} ${strategy === 'general' ? styles.strategySelected : ''}`}
                  >
                    <div className={styles.cardHeaderRow}>
                      <div className={styles.cardIconBox}>
                        <i className="ph ph-megaphone text-xl"></i>
                      </div>
                      <div className={styles.radioIndicator}>
                        <div className={styles.radioDot}></div>
                      </div>
                    </div>
                    <span className={styles.strategyTitle}>Standard Discount</span>
                    <span className={styles.strategyDesc}>A public code for banners, emails, or holiday sales.</span>
                  </div>

                  {/* Partner Radio */}
                  <div 
                    onClick={() => setStrategy('affiliate')}
                    className={`${styles.strategyCard} ${strategy === 'affiliate' ? styles.strategySelected : ''}`}
                  >
                    <span className={styles.badgePremium}>Advanced</span>
                    <div className={styles.cardHeaderRow}>
                      <div className={styles.cardIconBox}>
                        <i className="ph ph-handshake text-xl"></i>
                      </div>
                      <div className={styles.radioIndicator}>
                        <div className={styles.radioDot}></div>
                      </div>
                    </div>
                    <span className={styles.strategyTitle}>Partner / Influencer</span>
                    <span className={styles.strategyDesc}>Tracks redemptions to automatically route commission payouts.</span>
                  </div>
                </div>
              </div>

              {/* Influencer Panel */}
              <div className={`${styles.expandable} ${strategy === 'affiliate' ? styles.expandableOpen : ''}`}>
                <div className={styles.partnerSearchBox}>
                  <label className={styles.inputLabel} style={{ color: 'var(--brand-600)', display: 'flex', alignItems: 'center' }}>
                    <i className="ph ph-identification-card mr-1.5 text-base"></i> Partner Link
                  </label>
                  
                  {selectedInfluencer ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'between', backgroundColor: 'var(--card-bg)', border: '1px solid var(--brand-500)', padding: '0.75rem', borderRadius: '4px', marginTop: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '2rem', height: '2rem', borderRadius: '50%', backgroundColor: 'var(--brand-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--brand-600)' }}>
                          {selectedInfluencer.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>@{selectedInfluencer.username}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{selectedInfluencer.bio || 'No biography details provided'}</div>
                        </div>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setSelectedInfluencer(null)}
                        style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px' }}
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className={styles.partnerSearchWrapper}>
                      <i className={`ph ph-magnifying-glass ${styles.partnerSearchIcon}`}></i>
                      <input
                        type="text"
                        placeholder="Search by name or @handle..."
                        className={styles.partnerSearchInput}
                        value={influencerSearchQuery}
                        onChange={(e) => setInfluencerSearchQuery(e.target.value)}
                      />

                      {/* Dropdown Results */}
                      {influencerResults.length > 0 && (
                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', zIndex: 100, maxHeight: '200px', overflowY: 'auto', marginTop: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                          {influencerResults.map((inf) => (
                            <div
                              key={inf.id}
                              onClick={() => {
                                setSelectedInfluencer(inf);
                                setInfluencerResults([]);
                                setInfluencerSearchQuery('');
                              }}
                              style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', borderBottom: '1px solid var(--border-color)' }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--hover-bg)')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                            >
                              <span style={{ fontWeight: 600 }}>@{inf.username}</span>
                              <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>({inf.bio || 'no bio'})</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {influencerSearchQuery.trim().length >= 2 && !isSearchingInfluencers && influencerResults.length === 0 && (
                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '0.75rem', color: 'var(--text-muted)', zIndex: 100, marginTop: '4px' }}>
                          No partners found.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: ECONOMIC PROTOCOL */}
        {currentStep === 2 && (
          <div className={`${styles.stepContainer} ${styles.stepContainerActive}`}>
            <div className={styles.stepTitleBlock}>
              <h1 className={styles.stepTitle}>Value Configuration</h1>
              <p className={styles.stepDesc}>Define the incentive offered to the customer, and the commission split for the partner.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Customer Incentive */}
              <div className={styles.cardBlock}>
                <div className={styles.cardBlockHeader}>
                  <div className={styles.cardHeaderIcon}><i className="ph-bold ph-user"></i></div>
                  <h3 className={styles.cardHeaderTitle}>Customer Incentive</h3>
                </div>
                <div className={styles.cardBlockBody}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label className={styles.inputLabel}>Discount Method</label>
                    <div style={{ position: 'relative' }}>
                      <select 
                        className={styles.dropdownSelect}
                        value={buyerType}
                        onChange={(e) => setBuyerType(e.target.value as any)}
                      >
                        <option value="pct">Percentage Deduction (%)</option>
                        <option value="flat">Flat Amount Deduction ($)</option>
                        <option value="ship">Free Shipping</option>
                      </select>
                      <i className="ph ph-caret-down" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}></i>
                    </div>
                  </div>

                  {buyerType !== 'ship' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label className={styles.inputLabel}>Value</label>
                      <div className={styles.valueInputWrapper}>
                        <span className={styles.valueInputPrefix}>
                          {buyerType === 'pct' ? '%' : '$'}
                        </span>
                        <input
                          type="number"
                          className={styles.valueInputField}
                          placeholder="0"
                          value={buyerVal}
                          onChange={(e) => setBuyerVal(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Commission panel (if affiliate selected) */}
              <div className={`${styles.expandable} ${strategy === 'affiliate' ? styles.expandableOpen : ''}`}>
                <div className={styles.commissionWrapper}>
                  <div className={styles.commHeaderBox}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className={styles.cardHeaderIcon} style={{ backgroundColor: 'var(--brand-500)', color: '#fff' }}><i className="ph-bold ph-handshake"></i></div>
                      <h3 className={styles.cardHeaderTitle} style={{ color: 'var(--brand-900)' }}>Partner Commission</h3>
                    </div>
                    <span className={styles.commBadgeActive}>Active</span>
                  </div>
                  <div className={styles.cardBlockBody} style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label className={styles.inputLabel}>Payout Method</label>
                      <div style={{ position: 'relative' }}>
                        <select 
                          className={styles.dropdownSelect}
                          value={partnerType}
                          onChange={(e) => setPartnerType(e.target.value as any)}
                          style={{ backgroundColor: '#fff' }}
                        >
                          <option value="pct">Percentage of Sale (%)</option>
                          <option value="flat">Flat Bounty per Order ($)</option>
                        </select>
                        <i className="ph ph-caret-down" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--brand-500)', pointerEvents: 'none' }}></i>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label className={styles.inputLabel}>Value</label>
                      <div className={styles.valueInputWrapper}>
                        <span className={styles.valueInputPrefix} style={{ color: 'var(--brand-500)' }}>
                          {partnerType === 'pct' ? '%' : '$'}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          className={styles.valueInputField}
                          style={{ backgroundColor: '#fff', color: 'var(--brand-600)' }}
                          placeholder="0"
                          value={partnerVal}
                          onChange={(e) => setPartnerVal(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: CATALOG SCOPE */}
        {currentStep === 3 && (
          <div className={`${styles.stepContainer} ${styles.stepContainerActive}`}>
            <div className={styles.stepTitleBlock}>
              <h1 className={styles.stepTitle}>Catalog Scope</h1>
              <p className={styles.stepDesc}>Determine which inventory objects are eligible for this promotional discount.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className={styles.scopeList}>
                {/* Storewide option */}
                <div onClick={() => setScope('all')} className={styles.scopeItem}>
                  <div className={styles.radioIndicator} style={{ marginRight: '1rem' }}>
                    <div className={styles.radioDot} style={{ opacity: scope === 'all' ? 1 : 0, transform: scope === 'all' ? 'scale(1)' : 'scale(0.5)' }}></div>
                  </div>
                  <div className={styles.scopeIcon}>
                    <i className="ph ph-globe text-lg"></i>
                  </div>
                  <span className={styles.scopeTitle}>Storewide (All Objects)</span>
                </div>

                <div className={styles.dividerLine}></div>

                {/* Specific Collections option */}
                <div onClick={() => setScope('collection')} className={styles.scopeItem}>
                  <div className={styles.radioIndicator} style={{ marginRight: '1rem' }}>
                    <div className={styles.radioDot} style={{ opacity: scope === 'collection' ? 1 : 0, transform: scope === 'collection' ? 'scale(1)' : 'scale(0.5)' }}></div>
                  </div>
                  <div className={styles.scopeIcon}>
                    <i className="ph ph-folders text-lg"></i>
                  </div>
                  <span className={styles.scopeTitle}>Specific Collections</span>
                </div>

                <div className={styles.dividerLine}></div>

                {/* Specific SKUs option */}
                <div onClick={() => setScope('specific')} className={styles.scopeItem}>
                  <div className={styles.radioIndicator} style={{ marginRight: '1rem' }}>
                    <div className={styles.radioDot} style={{ opacity: scope === 'specific' ? 1 : 0, transform: scope === 'specific' ? 'scale(1)' : 'scale(0.5)' }}></div>
                  </div>
                  <div className={styles.scopeIcon}>
                    <i className="ph ph-cube text-lg"></i>
                  </div>
                  <span className={styles.scopeTitle}>Specific Objects (SKUs)</span>
                </div>
              </div>

              {/* Target Panel */}
              <div className={`${styles.expandable} ${scope !== 'all' ? styles.expandableOpen : ''}`}>
                <div className={styles.targetSelectorBox}>
                  <div className={styles.targetSelectorHeader}>
                    <span className={styles.inputLabel} style={{ margin: 0 }}>
                      {scope === 'collection' ? 'Collections List' : 'Select SKUs'}
                    </span>
                    <button 
                      type="button" 
                      onClick={() => setIsCatalogBrowseOpen(!isCatalogBrowseOpen)} 
                      className={styles.browseBtn}
                    >
                      <i className="ph ph-magnifying-glass mr-1.5"></i> {isCatalogBrowseOpen ? 'Hide Catalog' : 'Browse Catalog'}
                    </button>
                  </div>

                  {isCatalogBrowseOpen ? (
                    <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {catalogProducts.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px', textAlign: 'center', padding: '1rem' }}>No catalog products found.</div>
                      ) : (
                        catalogProducts.map(p => (
                          <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '12px', padding: '4px 8px', borderRadius: '2px' }} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--hover-bg)')} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}>
                            <input
                              type="checkbox"
                              checked={selectedProductIds.includes(p.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedProductIds([...selectedProductIds, p.id]);
                                } else {
                                  setSelectedProductIds(selectedProductIds.filter(id => id !== p.id));
                                }
                              }}
                              style={{ accentColor: 'var(--brand-500)' }}
                            />
                            <span>{p.name || p.title} - ${Number(p.price).toFixed(2)}</span>
                          </label>
                        ))
                      )}
                    </div>
                  ) : selectedProductIds.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '0.5rem' }}>
                      {selectedProductIds.map(id => {
                        const prod = catalogProducts.find(p => p.id === id);
                        return (
                          <span key={id} style={{ backgroundColor: 'var(--brand-50)', color: 'var(--brand-600)', border: '1px solid var(--brand-100)', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            {prod ? (prod.name || prod.title) : id}
                            <i className="ph ph-x" style={{ cursor: 'pointer' }} onClick={() => setSelectedProductIds(selectedProductIds.filter(x => x !== id))}></i>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.emptyState}>
                      <i className={`ph ph-list-magnifying-glass ${styles.emptyIcon}`}></i>
                      <span style={{ fontWeight: 600 }}>No targets specified</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>Browse and select items to constrain this promotion.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: CONSTRAINTS & LIFECYCLE */}
        {currentStep === 4 && (
          <div className={`${styles.stepContainer} ${styles.stepContainerActive}`}>
            <div className={styles.stepTitleBlock}>
              <h1 className={styles.stepTitle}>Constraints</h1>
              <p className={styles.stepDesc}>Set operational limits to protect your margins and schedule the promotional window.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Minimum Requirements */}
              <div className={styles.cardBlock} style={{ marginBottom: 0 }}>
                <div style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label className={styles.inputLabel}>Minimum Requirements</label>
                    <div style={{ position: 'relative' }}>
                      <select 
                        className={styles.dropdownSelect}
                        value={minReqType}
                        onChange={(e) => setMinReqType(e.target.value as any)}
                      >
                        <option value="none">None (Applies to all carts)</option>
                        <option value="amt">Minimum Cart Value ($)</option>
                        <option value="qty">Minimum Item Quantity</option>
                      </select>
                      <i className="ph ph-caret-down" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}></i>
                    </div>
                  </div>

                  <div className={`${styles.expandable} ${minReqType !== 'none' ? styles.expandableOpen : ''}`}>
                    <input
                      type="number"
                      className={styles.valueInputField}
                      style={{ paddingLeft: '1rem', marginTop: '0.5rem' }}
                      placeholder={minReqType === 'amt' ? 'e.g. 50' : 'e.g. 2'}
                      value={minReqVal}
                      onChange={(e) => setMinReqVal(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Limit boxes row */}
              <div className={styles.limitsGrid}>
                {/* Global usage cap */}
                <div className={styles.limitBox}>
                  <div style={{ marginBottom: '1rem' }}>
                    <div className={styles.limitIcon}><i className="ph ph-users-three"></i></div>
                    <span className={styles.limitTitle}>Global Usage Cap</span>
                    <p className={styles.limitDesc}>Limit the total number of times this code can be used globally.</p>
                  </div>
                  <div className={styles.toggleRow}>
                    <span style={{ fontWeight: 500 }}>Enable Cap</span>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="checkbox" 
                        id="toggle-cap" 
                        className={styles.switchInput}
                        checked={isCapEnabled}
                        onChange={(e) => setIsCapEnabled(e.target.checked)}
                      />
                      <label htmlFor="toggle-cap" className={styles.switchLabel}>
                        <div className={styles.switchHandle}></div>
                      </label>
                    </div>
                  </div>
                  {isCapEnabled && (
                    <input
                      type="number"
                      placeholder="e.g. 100"
                      className={styles.valueInputField}
                      style={{ paddingLeft: '1rem', marginTop: '0.75rem', fontSize: '12px', padding: '6px 12px' }}
                      value={capValue}
                      onChange={(e) => setCapValue(e.target.value)}
                    />
                  )}
                </div>

                {/* One per customer */}
                <div className={styles.limitBox}>
                  <div style={{ marginBottom: '1rem' }}>
                    <div className={styles.limitIcon}><i className="ph ph-user"></i></div>
                    <span className={styles.limitTitle}>One Per Customer</span>
                    <p className={styles.limitDesc}>Restrict usage to a single redemption per unique buyer account/email.</p>
                  </div>
                  <div className={styles.toggleRow}>
                    <span style={{ fontWeight: 500 }}>Enable Restriction</span>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="checkbox" 
                        id="toggle-one" 
                        className={styles.switchInput}
                        checked={isOnePerCustomer}
                        onChange={(e) => setIsOnePerCustomer(e.target.checked)}
                      />
                      <label htmlFor="toggle-one" className={styles.switchLabel}>
                        <div className={styles.switchHandle}></div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Window */}
              <div className={styles.cardBlock}>
                <div style={{ padding: '1.25rem' }}>
                  <h3 className={styles.inputLabel} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Active Window</h3>
                  <div className={styles.cardBlockBody} style={{ padding: 0 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <label className={styles.inputLabel} style={{ color: 'var(--text-muted)' }}>Start Date</label>
                      <input
                        type="datetime-local"
                        className={styles.valueInputField}
                        style={{ paddingLeft: '1rem' }}
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
                        <label className={styles.inputLabel} style={{ color: 'var(--text-muted)', margin: 0 }}>End Date</label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '10px' }}>
                          <input
                            type="checkbox"
                            checked={isExpiryEnabled}
                            onChange={(e) => setIsExpiryEnabled(e.target.checked)}
                            style={{ width: '11px', height: '11px' }}
                          />
                          <span>Set Expiry</span>
                        </label>
                      </div>
                      <input
                        type="datetime-local"
                        className={styles.valueInputField}
                        style={{ paddingLeft: '1rem', opacity: isExpiryEnabled ? 1 : 0.5 }}
                        disabled={!isExpiryEnabled}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Actions */}
      <div className={styles.wizardFooter}>
        <div className={styles.footerContainer}>
          {currentStep > 1 && (
            <button 
              type="button" 
              onClick={() => setCurrentStep(currentStep - 1)} 
              className={styles.footerBackBtn}
            >
              <i className="ph ph-arrow-left mr-2"></i> Back
            </button>
          )}

          {currentStep < totalSteps ? (
            <button 
              type="button" 
              onClick={() => setCurrentStep(currentStep + 1)} 
              className={styles.footerContinueBtn}
            >
              <span>Continue</span> <i className="ph ph-arrow-right ml-2"></i>
            </button>
          ) : (
            <button 
              type="button" 
              onClick={handleLaunch} 
              disabled={isSubmitting}
              className={styles.footerLaunchBtn}
            >
              {isSubmitting ? (
                <>
                  <i className="ph ph-circle-notch animate-spin mr-2"></i>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <i className="ph-fill ph-rocket-launch mr-2 text-lg"></i>
                  <span>Launch Protocol</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
