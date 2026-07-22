import React from 'react';

interface KycPendingViewProps {
  styles: any;
  entityType: 'individual' | 'company';
  legalName: string;
  nationalId: string;
  kraPin: string;
  ownerName: string;
  ownerId: string;
  companyName: string;
  companyKraPin: string;
}

export default function KycPendingView({
  styles,
  entityType,
  legalName,
  nationalId,
  kraPin,
  ownerName,
  ownerId,
  companyName,
  companyKraPin
}: KycPendingViewProps) {
  return (
    <div className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
      <div className={styles.pendingAlert}>
        <div style={{ marginBottom: '1.5rem' }}>
          <svg width="80" height="80" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="45" fill="#3B82F6" fillOpacity="0.08" />
            <circle cx="50" cy="50" r="35" stroke="#3B82F6" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <path d="M50 25C51.5 25 53 26.5 53 28L53 30C55.5 30.5 58 31.5 60 33L61.5 31.5C62.5 30.5 64.5 30.5 65.5 31.5L68.5 34.5C69.5 35.5 69.5 37.5 68.5 38.5L67 40C68.5 42 69.5 44.5 70 47L72 47C73.5 47 75 48.5 75 50C75 51.5 73.5 53 72 53L70 53C69.5 55.5 68.5 58 67 60L68.5 61.5C69.5 62.5 69.5 64.5 68.5 65.5L65.5 68.5C64.5 69.5 62.5 69.5 61.5 68.5L60 67C58 68.5 55.5 69.5 53 70L53 72C53 73.5 51.5 75 50 75C48.5 75 47 73.5 47 72L47 70C44.5 69.5 42 68.5 40 67L38.5 68.5C37.5 69.5 35.5 69.5 34.5 68.5L31.5 65.5C30.5 64.5 30.5 62.5 31.5 61.5L33 60C31.5 58 30.5 55.5 30 53L28 53C26.5 53 25 51.5 25 50C25 48.5 26.5 47 28 47L30 47C30.5 44.5 31.5 42 33 40L31.5 38.5C30.5 37.5 30.5 35.5 31.5 34.5L34.5 31.5C35.5 30.5 37.5 30.5 38.5 31.5L40 33C42 31.5 44.5 30.5 47 30L47 28C47 26.5 48.5 25 50 25Z" stroke="#3B82F6" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
            <path d="M38 32H62M38 68H62M42 32C42 45 46 50 50 50C54 50 58 45 58 32M42 68C42 55 46 50 50 50C54 50 58 55 58 68" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M46 36H54M46 64H54" stroke="#3B82F6" strokeWidth="1.5" strokeOpacity="0.7" />
            <circle cx="50" cy="42" r="1.5" fill="#3B82F6" />
            <circle cx="50" cy="48" r="1" fill="#3B82F6" />
            <circle cx="50" cy="56" r="1.5" fill="#3B82F6" />
            <circle cx="50" cy="62" r="2" fill="#3B82F6" />
            <path d="M46 64C48 64 48 66 50 66C52 66 52 64 54 64" fill="#3B82F6" />
          </svg>
        </div>
        
        <h2 className={styles.pendingTitle}>Application Under Review</h2>
        <p className={styles.pendingDesc}>
          Your KYC documents have been securely transmitted to our compliance team. Verification typically takes <strong>1-2 business days</strong>. You will receive an email notification once complete.
        </p>
      </div>

      {/* Read-only locked fields */}
      <div className={styles.lockedCard}>
        <div className={styles.lockedHeader}>
          <h3 className={styles.lockedTitle}>
            <i className="ph ph-lock-key mr-2 text-ink-muted"></i> Locked Data
          </h3>
          <span className={styles.lockedTime}>Submitted just now</span>
        </div>
        
        <div className={styles.reviewGrid}>
          {entityType === 'company' && (
            <>
              <div>
                <span className={styles.reviewLabel}>Company Owner</span>
                <span className={styles.reviewValue} style={{ display: 'block', marginTop: '0.25rem' }}>{ownerName}</span>
              </div>
              <div>
                <span className={styles.reviewLabel}>Owner National ID</span>
                <span className={styles.reviewValue} style={{ display: 'block', marginTop: '0.25rem' }}>{ownerId}</span>
              </div>
            </>
          )}
          
          <div>
            <span className={styles.reviewLabel}>{entityType === 'individual' ? 'Legal Name' : 'Company Name'}</span>
            <span className={styles.reviewValue} style={{ display: 'block', marginTop: '0.25rem' }}>
              {entityType === 'individual' ? legalName : companyName}
            </span>
          </div>
          
          <div>
            <span className={styles.reviewLabel}>KRA PIN</span>
            <span className={styles.reviewValue} style={{ display: 'block', marginTop: '0.25rem', fontFamily: 'JetBrains Mono, monospace' }}>
              {entityType === 'individual' ? kraPin : companyKraPin}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
