'use client';

import React, { useState, useEffect, useRef } from 'react';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';
import styles from './StoreBillingTab.module.css';

const loadStripeScript = (): Promise<any> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    if ((window as any).Stripe) {
      resolve((window as any).Stripe);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.onload = () => {
      resolve((window as any).Stripe);
    };
    script.onerror = () => {
      reject(new Error('Failed to load Stripe.js SDK'));
    };
    document.body.appendChild(script);
  });
};

export default function StoreBillingTab() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [membersCount, setMembersCount] = useState(1);
  const [invitesCount, setInvitesCount] = useState(0);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);

  // Upgrade Modal states
  const [activeUpgradePlan, setActiveUpgradePlan] = useState<'growth' | 'scale' | null>(null);
  const [modalStep, setModalStep] = useState<'features' | 'payment' | 'success'>('features');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [isInitializingStripe, setIsInitializingStripe] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [showDevHelper, setShowDevHelper] = useState(false);

  const stripeRef = useRef<any>(null);
  const elementsRef = useRef<any>(null);
  const cardNumberRef = useRef<any>(null);
  const cardExpiryRef = useRef<any>(null);
  const cardCvcRef = useRef<any>(null);
  const mountTimeoutRef = useRef<any>(null);

  const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

  // Load counts
  useEffect(() => {
    if (!activeOrg?.id) return;
    const fetchCounts = async () => {
      try {
        const { data: mData } = await authClient.organization.listMembers({
          query: { organizationId: activeOrg.id }
        });
        if (mData) {
          const list = Array.isArray(mData) ? mData : ((mData as any).members || []);
          setMembersCount(list.length);
        }
        const { data: iData } = await authClient.organization.listInvitations({
          query: { organizationId: activeOrg.id }
        });
        if (iData) {
          const list = Array.isArray(iData) ? iData : ((iData as any).invitations || iData);
          const activeInvites = list.filter((i: any) => i.status === 'pending');
          setInvitesCount(activeInvites.length);
        }
      } catch (err) {
        console.error('Error fetching member counts:', err);
      }
    };
    fetchCounts();
  }, [activeOrg?.id]);

  // Read current plan from metadata
  const planMeta = activeOrg?.metadata ? (() => {
    try {
      return JSON.parse(activeOrg.metadata);
    } catch {
      return {};
    }
  })() : {};
  const currentPlan = (planMeta.plan || 'starter').toLowerCase();

  const getPlanLimit = (p: string) => {
    if (p === 'growth') return 5;
    if (p === 'scale') return 15;
    return 1;
  };

  const totalMembers = membersCount + invitesCount;
  const currentLimit = getPlanLimit(currentPlan);
  const memberProgressPercent = Math.min((totalMembers / currentLimit) * 100, 100);

  const plans = {
    starter: {
      name: 'Launch',
      price: 0,
      products: 'Up to 10 products',
      limit: 'KES 100,000 monthly sales volume limit',
      members: '1 team member limit',
      fee: '5%',
    },
    growth: {
      name: 'Growth',
      price: billingCycle === 'monthly' ? 900 : 720,
      products: 'Unlimited products',
      limit: 'KES 1,000,000 monthly sales volume limit',
      members: 'Up to 5 team members',
      fee: '2%',
    },
    scale: {
      name: 'Scale',
      price: billingCycle === 'monthly' ? 2995 : 2396,
      products: 'Unlimited products',
      limit: 'No sales volume limits',
      members: 'Up to 15 team members',
      fee: '0.5%',
    }
  };

  // Downgrade directly (free Starter plan)
  const handleDowngradeToStarter = async () => {
    if (!activeOrg?.id) return;
    if (!confirm('Are you sure you want to downgrade to the Launch (Free Starter) plan?')) {
      return;
    }

    try {
      setIsUpdatingPlan(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/organizations/details/${activeOrg.id}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: 'starter' })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to update plan.');
      }

      await logActivity('Downgraded subscription to Launch (Free Starter) Plan', 'warning', 'ph-trend-down');
      alert('Successfully switched to the LAUNCH plan!');
      window.location.reload();
    } catch (err: any) {
      alert(err.message || 'An error occurred while updating the plan.');
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  // Open upgrade modal flow
  const initiateUpgradeFlow = (plan: 'growth' | 'scale') => {
    setActiveUpgradePlan(plan);
    setModalStep('features');
    setPaymentError(null);
    setClientSecret(null);
    setPaymentIntentId(null);
  };

  // Fetch client secret for Stripe checkout step
  const handleProceedToPayment = async () => {
    if (!activeOrg?.id || !activeUpgradePlan) return;
    setPaymentError(null);
    setIsInitializingStripe(true);
    setModalStep('payment');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/organizations/details/${activeOrg.id}/plan-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: activeUpgradePlan, billingCycle })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to initialize payment intent.');
      }

      const { clientSecret: secret, paymentIntentId: intentId } = await res.json();
      setClientSecret(secret);
      setPaymentIntentId(intentId);
    } catch (err: any) {
      console.error('Proceed to payment error:', err);
      setPaymentError(err.message || 'Failed to connect to checkout endpoint. Please try again.');
      setIsInitializingStripe(false);
    }
  };

  // Phase 1: Load Stripe SDK and create elements when payment step becomes active
  useEffect(() => {
    if (modalStep !== 'payment' || !clientSecret || !activeUpgradePlan) return;

    let cancelled = false;

    const loadStripe = async () => {
      try {
        const StripeSDK = await loadStripeScript();
        if (!StripeSDK || cancelled) return;

        const stripe = StripeSDK(stripeKey);
        stripeRef.current = stripe;

        const isDark = document.documentElement.classList.contains('dark');
        const style = {
          base: {
            color: isDark ? '#F3F4F6' : '#121413',
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px',
            '::placeholder': {
              color: isDark ? '#4B5563' : '#9CA3AF',
            },
          },
          invalid: {
            color: '#EF4444',
            iconColor: '#EF4444',
          },
        };

        const elements = stripe.elements();
        elementsRef.current = elements;

        cardNumberRef.current = elements.create('cardNumber', { style });
        cardExpiryRef.current = elements.create('cardExpiry', { style });
        cardCvcRef.current = elements.create('cardCvc', { style });

        // Hide spinner → render the form DOM so mount targets exist
        if (!cancelled) setIsInitializingStripe(false);

      } catch (err: any) {
        console.error('Stripe SDK load error:', err);
        setPaymentError('Could not initialize payment input elements. Please retry.');
        setIsInitializingStripe(false);
      }
    };

    loadStripe();

    return () => {
      cancelled = true;
    };
  }, [clientSecret, modalStep, activeUpgradePlan, stripeKey]);

  // Phase 2: Mount elements AFTER the form DOM has rendered (isInitializingStripe is false)
  useEffect(() => {
    if (modalStep !== 'payment' || isInitializingStripe) return;
    if (!cardNumberRef.current || !cardExpiryRef.current || !cardCvcRef.current) return;

    // Use a brief delay to ensure React has committed the DOM
    mountTimeoutRef.current = setTimeout(() => {
      try {
        const numEl = document.getElementById('modal-card-number');
        const expEl = document.getElementById('modal-card-expiry');
        const cvcEl = document.getElementById('modal-card-cvc');

        if (numEl && expEl && cvcEl) {
          cardNumberRef.current.mount('#modal-card-number');
          cardExpiryRef.current.mount('#modal-card-expiry');
          cardCvcRef.current.mount('#modal-card-cvc');
        }
      } catch (err) {
        console.warn('Stripe element mount warning:', err);
      }
    }, 50);

    return () => {
      if (mountTimeoutRef.current) clearTimeout(mountTimeoutRef.current);
      try {
        if (cardNumberRef.current) cardNumberRef.current.destroy();
        if (cardExpiryRef.current) cardExpiryRef.current.destroy();
        if (cardCvcRef.current) cardCvcRef.current.destroy();
      } catch (e) {
        console.warn('Elements cleanup warning:', e);
      }
      cardNumberRef.current = null;
      cardExpiryRef.current = null;
      cardCvcRef.current = null;
      elementsRef.current = null;
    };
  }, [modalStep, isInitializingStripe]);


  // Execute payment confirmation
  const handleUpgradePayment = async (paymentSource: any) => {
    if (!stripeRef.current || !clientSecret || !activeUpgradePlan || !activeOrg?.id) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      const stripe = stripeRef.current;
      const paymentMethodData = typeof paymentSource === 'string'
        ? paymentSource
        : { card: paymentSource };

      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethodData,
      });

      if (error) {
        setPaymentError(error.message || 'Stripe card validation failed.');
        setIsPaying(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
        const verifyRes = await fetch(`${API_URL}/organizations/details/${activeOrg.id}/confirm-plan-payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            plan: activeUpgradePlan,
            billingCycle
          })
        });

        if (!verifyRes.ok) {
          throw new Error('Upgrade paid successfully, but store account synchronization failed. Please contact support.');
        }

        await logActivity(`Upgraded subscription to ${activeUpgradePlan.toUpperCase()} Plan (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})`, 'success', 'ph-trend-up');
        setModalStep('success');
      } else {
        throw new Error(`Payment intent returned unexpected state: ${paymentIntent?.status}`);
      }
    } catch (err: any) {
      console.error('Upgrade verification error:', err);
      setPaymentError(err.message || 'An error occurred while confirming your upgrade payment.');
    } finally {
      setIsPaying(false);
    }
  };

  const capPlan = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

  return (
    <div className="animate-[fadeIn_0.3s_ease-out] text-left">
      
      {/* Tab Subheader */}
      <div className={styles.plansHeader}>
        <div className={styles.titleText}>
          <h1>Storefront Subscriptions</h1>
          <p>Deploy premium affiliate campaigns, expand collaborator features, and configure seat metrics.</p>
        </div>

        {/* Billing cycle toggle */}
        <div className={styles.toggleWrapper}>
          <button 
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`${styles.toggleBtn} ${billingCycle === 'monthly' ? styles.toggleBtnActive : ''}`}
          >
            Monthly
          </button>
          <button 
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`${styles.toggleBtn} ${billingCycle === 'annual' ? styles.toggleBtnActive : ''}`}
          >
            Annually <span className={styles.discountBadge}>-20%</span>
          </button>
        </div>
      </div>

      {/* Usage telemetry card */}
      <div className={styles.telemetryCard}>
        <div className={styles.telemetryMain}>
          <div className={styles.planTitleRow}>
            <span className={styles.planTitle}>{capPlan(currentPlan === 'starter' ? 'Launch' : currentPlan)} Plan Seat Telemetry</span>
            <span className={styles.activeBadge}>Active Plan</span>
          </div>
          <p className={styles.cycleResetText}>Active seats are synchronized dynamically with team list records.</p>

          <div className={styles.progressBarContainer}>
            <div className={styles.progressLabels}>
              <span className={styles.progressLabelText}>Team Member Allocation</span>
              <span className={styles.progressValueText}>{totalMembers} of {currentLimit} members allocated</span>
            </div>
            <div className={styles.progressBarOuter}>
              <div 
                className={styles.progressBarInner}
                style={{ width: `${memberProgressPercent}%`, backgroundColor: memberProgressPercent >= 100 ? '#f59e0b' : 'var(--brand-500)' }}
              ></div>
            </div>
          </div>
        </div>

        <div className={styles.telemetryActionBlock}>
          <div className={styles.priceTitle}>
            {currentPlan === 'starter' ? 'KES 0' : `KES ${currentPlan === 'growth' ? plans.growth.price.toLocaleString('en-KE') : plans.scale.price.toLocaleString('en-KE')}`}
            <span className={styles.pricePeriod}>/{billingCycle === 'monthly' ? 'mo' : 'mo equivalent'}</span>
          </div>
          <div className={styles.cycleResetText} style={{ textAlign: 'right', margin: 0 }}>
            {currentPlan === 'starter' ? 'Always Free' : `Billed ${billingCycle}`}
          </div>
        </div>
      </div>

      {/* Pricing Tiers Grid */}
      <div className={styles.pricingGrid}>
        
        {/* Starter Plan (Launch) */}
        <div className={`${styles.pricingCard} ${currentPlan === 'starter' ? styles.pricingCardFeatured : ''}`}>
          {currentPlan === 'starter' && (
            <div className={styles.featuredRibbon}>
              Active
            </div>
          )}
          <div style={currentPlan === 'starter' ? { marginTop: '0.5rem' } : {}}>
            <h3 className={styles.tierName}>Launch</h3>
            <div className={styles.tierPriceRow}>
              <span className={styles.tierPrice}>KES 0<span className={styles.tierPeriod}>/mo</span></span>
              <p className={styles.tierTxFee}>+ {plans.starter.fee} transaction commission</p>
            </div>
            <div className={styles.divider}></div>
            <ul className={styles.featuresList}>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.starter.products}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.starter.limit}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureHighlight}>{plans.starter.members}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-x-circle" style={{ color: '#ef4444', fontSize: '14px', flexShrink: 0 }}></i>
                <span className={styles.featureCrossed}>Marketing Campaigns</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-x-circle" style={{ color: '#ef4444', fontSize: '14px', flexShrink: 0 }}></i>
                <span className={styles.featureCrossed}>Influencer Engine</span>
              </li>
            </ul>
          </div>
          {currentPlan === 'starter' ? (
            <div className={`${styles.actionBtn} ${styles.actionBtnActive}`}>
              Active Plan
            </div>
          ) : (
            <button 
              type="button" 
              className={styles.btnDowngrade}
              onClick={handleDowngradeToStarter}
              disabled={isUpdatingPlan}
            >
              Downgrade to Launch
            </button>
          )}
        </div>

        {/* Growth Plan */}
        <div className={`${styles.pricingCard} ${currentPlan === 'growth' ? styles.pricingCardFeatured : ''}`}>
          {currentPlan === 'growth' && (
            <div className={styles.featuredRibbon}>
              Active
            </div>
          )}
          <div style={currentPlan === 'growth' ? { marginTop: '0.5rem' } : {}}>
            <h3 className={`${styles.tierName} ${currentPlan === 'growth' ? styles.tierNameFeatured : ''}`}>Growth</h3>
            <div className={styles.tierPriceRow}>
              <span className={styles.tierPrice}>
                KES {plans.growth.price.toLocaleString('en-KE')}
                <span className={styles.tierPeriod}>/mo</span>
              </span>
              <p className={styles.tierTxFee}>+ {plans.growth.fee} transaction commission</p>
            </div>
            <div className={styles.divider}></div>
            <ul className={styles.featuresList}>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.growth.products}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.growth.limit}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureHighlight}>{plans.growth.members}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureEnabled}>Global Campaigns</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureEnabled}>Influencer Affiliate Engine</span>
              </li>
            </ul>
          </div>
          {currentPlan === 'growth' ? (
            <div className={`${styles.actionBtn} ${styles.actionBtnActive}`}>
              Active Plan
            </div>
          ) : (
            <button 
              type="button" 
              className={styles.btnBrand}
              onClick={() => initiateUpgradeFlow('growth')}
            >
              Select Growth
            </button>
          )}
        </div>

        {/* Scale Plan */}
        <div className={`${styles.pricingCard} ${currentPlan === 'scale' ? styles.pricingCardFeatured : ''}`}>
          {currentPlan === 'scale' && (
            <div className={styles.featuredRibbon}>
              Active
            </div>
          )}
          <div style={currentPlan === 'scale' ? { marginTop: '0.5rem' } : {}}>
            <h3 className={styles.tierName}>Scale</h3>
            <div className={styles.tierPriceRow}>
              <span className={styles.tierPrice}>
                KES {plans.scale.price.toLocaleString('en-KE')}
                <span className={styles.tierPeriod}>/mo</span>
              </span>
              <p className={styles.tierTxFee}>+ {plans.scale.fee} transaction commission</p>
            </div>
            <div className={styles.divider}></div>
            <ul className={styles.featuresList}>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.scale.products}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span>{plans.scale.limit}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureHighlight}>{plans.scale.members}</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureHighlight}>Dedicated Support Node</span>
              </li>
              <li className={styles.featureItem}>
                <i className="ph-fill ph-check-circle" style={{ color: '#7A8C74', fontSize: '14px' }}></i>
                <span className={styles.featureEnabled}>Custom API & Webhooks</span>
              </li>
            </ul>
          </div>
          {currentPlan === 'scale' ? (
            <div className={`${styles.actionBtn} ${styles.actionBtnActive}`}>
              Active Plan
            </div>
          ) : (
            <button 
              type="button" 
              className={styles.btnDark}
              onClick={() => initiateUpgradeFlow('scale')}
            >
              Select Scale
            </button>
          )}
        </div>

      </div>

      {/* Upgrade & Stripe Checkout Popup Modal */}
      {activeUpgradePlan && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            
            {/* Modal Header */}
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalHeaderTitle}>
                  Upgrade Store subscription
                </h3>
                <p className={styles.modalHeaderSub}>
                  Unlocking {activeUpgradePlan.toUpperCase()} Plan features
                </p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  if (isPaying) return;
                  setActiveUpgradePlan(null);
                }}
                className={styles.modalCloseBtn}
              >
                <i className="ph ph-x"></i>
              </button>
            </div>

            {/* STEP 1: Feature value proposition */}
            {modalStep === 'features' && (
              <div className={styles.modalBody}>
                <div className={styles.planSummaryBox}>
                  <div>
                    <span className={styles.planSummaryName}>{activeUpgradePlan === 'growth' ? 'Growth Plan' : 'Scale Plan'}</span>
                    <p className={styles.planSummaryNote}>
                      {billingCycle === 'annual' ? 'Billed annually at KES ' + ((activeUpgradePlan === 'growth' ? plans.growth.price : plans.scale.price) * 12).toLocaleString('en-KE') + '/year' : 'Billed monthly, cancel anytime.'}
                    </p>
                  </div>
                  <div>
                    <span className={styles.planSummaryPrice}>
                      KES {(activeUpgradePlan === 'growth' ? plans.growth.price : plans.scale.price).toLocaleString('en-KE')}
                    </span>
                    <span className={styles.planSummaryPeriod}>/{billingCycle === 'monthly' ? 'mo' : 'mo'}</span>
                  </div>
                </div>

                <div>
                  <h4 className={styles.featureUnlockTitle}>Features Unlocked:</h4>
                  
                  {activeUpgradePlan === 'growth' ? (
                    <ul className={styles.featureUnlockList}>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-users"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>5-Member Seats</p>
                          <p className={styles.featureUnlockDesc}>Collaborate with up to 5 teammates using role restrictions.</p>
                        </div>
                      </li>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-ticket"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>Campaigns Engine</p>
                          <p className={styles.featureUnlockDesc}>Deploy custom promotions, checkout discount codes, and deductions.</p>
                        </div>
                      </li>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-users-three"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>Influencer Affiliate Engine</p>
                          <p className={styles.featureUnlockDesc}>Onboard creators with unique sales splits and track payouts.</p>
                        </div>
                      </li>
                    </ul>
                  ) : (
                    <ul className={styles.featureUnlockList}>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-users"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>15-Member Seats</p>
                          <p className={styles.featureUnlockDesc}>Onboard up to 15 team members to run operations, support, and marketing.</p>
                        </div>
                      </li>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-code"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>Developer APIs & Webhooks</p>
                          <p className={styles.featureUnlockDesc}>Configure webhooks and write integrations with raw product APIs.</p>
                        </div>
                      </li>
                      <li className={styles.featureUnlockItem}>
                        <div className={styles.featureUnlockIcon}><i className="ph ph-infinity"></i></div>
                        <div>
                          <p className={styles.featureUnlockLabel}>No Caps or Limitations</p>
                          <p className={styles.featureUnlockDesc}>Unlimited storefront sales volumes and infinite products catalog.</p>
                        </div>
                      </li>
                    </ul>
                  )}
                </div>

                <div className={styles.modalFooter}>
                  <button type="button" onClick={() => setActiveUpgradePlan(null)} className={styles.modalBtnSecondary}>
                    Cancel
                  </button>
                  <button type="button" onClick={handleProceedToPayment} className={styles.modalBtnPrimary}>
                    Continue to Payment
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Stripe checkout Elements form */}
            {modalStep === 'payment' && (
              <div className={styles.modalBody}>
                {isInitializingStripe ? (
                  <div className={styles.loadingBlock}>
                    <i className={`ph ph-circle-notch ${styles.spinnerIcon}`}></i>
                    <span className={styles.loadingText}>Syncing Stripe payment intent...</span>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (isPaying) return;
                      handleUpgradePayment(cardNumberRef.current);
                    }} 
                  >
                    {/* Test Cards Panel */}
                    {stripeKey.startsWith('pk_test_') && (
                      <div style={{ marginBottom: '1rem' }}>
                        <button type="button" onClick={() => setShowDevHelper(!showDevHelper)} className={styles.devHelperToggle}>
                          <span><i className="ph-bold ph-wrench"></i> Dev Helper: Test Cards</span>
                          <i className={`ph ph-caret-${showDevHelper ? 'up' : 'down'}`}></i>
                        </button>
                        
                        {showDevHelper && (
                          <div className={styles.devHelperPanel}>
                            <div className={styles.devCardRow}>
                              <div>
                                <span className={styles.devCardLabel}>Standard Card (Success)</span>
                                <span className={styles.devCardNumber} style={{ display: 'block' }}>4242 •••• •••• 4242</span>
                              </div>
                              <button type="button" disabled={isPaying} onClick={() => handleUpgradePayment('pm_card_visa')} className={styles.devAutoBtn}>
                                ⚡ Autofill & Pay
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Card Input Fields */}
                    <div className={styles.cardFieldGroup}>
                      <div>
                        <label className={styles.cardFieldLabel}>Card Number</label>
                        <div className={styles.cardFieldInput}>
                          <div id="modal-card-number" />
                        </div>
                      </div>

                      <div className={styles.cardFieldRow}>
                        <div>
                          <label className={styles.cardFieldLabel}>Expiration</label>
                          <div className={styles.cardFieldInput}>
                            <div id="modal-card-expiry" />
                          </div>
                        </div>
                        <div>
                          <label className={styles.cardFieldLabel}>CVC / CVV</label>
                          <div className={styles.cardFieldInput}>
                            <div id="modal-card-cvc" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Error callout */}
                    {paymentError && (
                      <div className={styles.errorCallout} style={{ marginTop: '1rem' }}>
                        <i className="ph ph-warning-circle" style={{ fontSize: '16px', flexShrink: 0 }}></i>
                        <span>{paymentError}</span>
                      </div>
                    )}

                    {/* Footer buttons */}
                    <div className={styles.modalFooter} style={{ marginTop: '1.25rem' }}>
                      <button 
                        type="button"
                        onClick={() => { setModalStep('features'); setPaymentError(null); }}
                        disabled={isPaying}
                        className={styles.modalBtnSecondary}
                      >
                        Back
                      </button>
                      <button type="submit" disabled={isPaying} className={styles.modalBtnPrimary}>
                        {isPaying ? (
                          <i className={`ph ph-circle-notch ${styles.spinnerIcon}`} style={{ fontSize: '18px' }}></i>
                        ) : (
                          <span>
                            <i className="ph-fill ph-lock-key" style={{ marginRight: '0.375rem' }}></i>
                            Pay KES {((activeUpgradePlan === 'growth' ? plans.growth.price : plans.scale.price) * (billingCycle === 'annual' ? 12 : 1)).toLocaleString('en-KE')}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Secure TLS Note */}
                    <div className={styles.securityNote}>
                      <i className="ph-fill ph-shield-check" style={{ color: 'var(--brand-500)', fontSize: '13px' }}></i>
                      <span>TLS Encrypted card session. Powered by Stripe.</span>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* STEP 3: Success Screen */}
            {modalStep === 'success' && (
              <div className={styles.successScreen}>
                <div className={styles.successCircle}>
                  <i className="ph-bold ph-check"></i>
                </div>
                <div>
                  <h3 className={styles.successTitle}>Subscription Upgraded!</h3>
                  <p className={styles.successDesc}>
                    Your storefront is now on the {activeUpgradePlan?.toUpperCase()} tier. Collaborator seats and marketing integrations are active.
                  </p>
                </div>
                <button 
                  type="button"
                  onClick={() => { setActiveUpgradePlan(null); window.location.reload(); }}
                  className={styles.successBtn}
                >
                  Get Started
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

