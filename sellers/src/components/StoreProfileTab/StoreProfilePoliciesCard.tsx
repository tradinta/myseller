'use client';

import React from 'react';
import styles from './StoreProfileTab.module.css';

interface StoreProfilePoliciesCardProps {
  shippingPolicy: string;
  setShippingPolicy: (val: string) => void;
  returnPolicy: string;
  setReturnPolicy: (val: string) => void;
  isEditing: boolean;
  onToggleEdit: () => void;
  onDoneEditing: () => void;
}

export default function StoreProfilePoliciesCard({
  shippingPolicy,
  setShippingPolicy,
  returnPolicy,
  setReturnPolicy,
  isEditing,
  onToggleEdit,
  onDoneEditing,
}: StoreProfilePoliciesCardProps) {
  return (
    <section 
      id="card-policies" 
      className={styles.glassCard}
    >
      <div className={styles.cardHeader}>
        <h2 className={styles.cardHeaderTitle}>
          <i className="ph ph-shield-check mr-2 text-gray-500"></i> Storefront Policies
        </h2>
        <button 
          type="button" 
          onClick={onToggleEdit} 
          className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs transition-colors btn-press cursor-pointer flex items-center ${
            isEditing
              ? 'bg-brand-500 text-white'
              : 'bg-[#7A8C74]/15 border border-[#7A8C74]/35 text-[#7A8C74] hover:bg-[#7A8C74]/25'
          }`}
        >
          <i className="ph ph-pencil-simple mr-1"></i> {isEditing ? 'Editing...' : 'Edit Mode'}
        </button>
      </div>

      {/* POLICIES: READ-ONLY VIEW */}
      {!isEditing ? (
        <div className="p-5 space-y-6 block">
          <div className="flex flex-col">
            <h3 className={styles.fieldLabel} style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
              <i className="ph ph-truck mr-1.5 text-gray-400 text-sm"></i> Shipping Details Policy
            </h3>
            <p className={styles.italicQuote} style={{ fontStyle: 'normal', color: 'var(--text-primary)' }}>
              {shippingPolicy || 'No shipping policy defined yet.'}
            </p>
          </div>
          <div className="flex flex-col">
            <h3 className={styles.fieldLabel} style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
              <i className="ph ph-arrow-u-up-left mr-1.5 text-gray-400 text-sm"></i> Returns & Exchanges Policy
            </h3>
            <p className={styles.italicQuote} style={{ fontStyle: 'normal', color: 'var(--text-primary)' }}>
              {returnPolicy || 'No returns policy defined yet.'}
            </p>
          </div>
        </div>
      ) : (
        /* POLICIES: EDIT MODE */
        <div className="p-5 space-y-5 animate-[fadeIn_0.2s_ease-out]">
          <div className="flex flex-col space-y-1.5">
            <label className={styles.fieldLabel}>Shipping Details Policy</label>
            <textarea 
              rows={3} 
              value={shippingPolicy} 
              onChange={(e) => setShippingPolicy(e.target.value)}
              className={styles.inputField}
            />
          </div>

          <div className="flex flex-col space-y-1.5">
            <label className={styles.fieldLabel}>Returns & Exchanges Policy</label>
            <textarea 
              rows={3} 
              value={returnPolicy} 
              onChange={(e) => setReturnPolicy(e.target.value)}
              className={styles.inputField}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button 
              type="button" 
              onClick={onDoneEditing} 
              className={styles.btnSecondary}
            >
              Done Editing
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
