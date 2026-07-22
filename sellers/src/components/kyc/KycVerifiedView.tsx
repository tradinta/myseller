import React from 'react';

interface KycVerifiedViewProps {
  styles: any;
  entityType: 'individual' | 'company';
  legalName: string;
  nationalId: string;
  kraPin: string;
  ownerName: string;
  ownerId: string;
  ownerPhone: string;
  ownerEmail: string;
  companyName: string;
  companyKraPin: string;
}

export default function KycVerifiedView({
  styles,
  entityType,
  legalName,
  nationalId,
  kraPin,
  ownerName,
  ownerId,
  ownerPhone,
  ownerEmail,
  companyName,
  companyKraPin
}: KycVerifiedViewProps) {
  return (
    <div className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
      <div className={styles.verifiedCard}>
        <div className={styles.verifiedLeft}>
          <div className={styles.verifiedCheckCircle}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 16.5L6 12.5L7.41 11.09L10 13.67L16.59 7.09L18 8.5L10 16.5Z" fill="currentColor" />
            </svg>
          </div>
          <div className={styles.verifiedTitleBlock}>
            <h2>Identity Fully Verified</h2>
            <p>All compliance requirements met. Payouts to M-Pesa and Bank are active.</p>
          </div>
        </div>
        
        <div className={styles.statusIndicatorBlock}>
          <i className="ph-fill ph-shield-check text-brand-500"></i>
          <span className={styles.statusIndicatorText}>Tier 1 Merchant Status</span>
        </div>
      </div>

      <div className={styles.wizardCard}>
        <div className={styles.wizardHeader}>
          <h2 className={styles.wizardHeaderTitle}>
            <i className="ph ph-identification-card mr-2 text-ink-muted"></i> Verified Entity Details
          </h2>
        </div>
        
        <div className={styles.wizardBody}>
          <div className={styles.detailsList}>
            {entityType === 'company' && (
              <>
                <div className={styles.detailsListItem}>
                  <dt className={styles.detailsListLabel}>Company Owner</dt>
                  <dd className={styles.reviewValue}>{ownerName}</dd>
                </div>
                <div className={styles.detailsListItem}>
                  <dt className={styles.detailsListLabel}>Owner Contact Phone</dt>
                  <dd className={styles.reviewValue}>{ownerPhone}</dd>
                </div>
                <div className={styles.detailsListItem}>
                  <dt className={styles.detailsListLabel}>Owner Email</dt>
                  <dd className={styles.reviewValue}>{ownerEmail}</dd>
                </div>
              </>
            )}

            <div className={styles.detailsListItem}>
              <dt className={styles.detailsListLabel}>{entityType === 'individual' ? 'Legal Name' : 'Company Name'}</dt>
              <dd className={styles.reviewValue}>{entityType === 'individual' ? legalName : companyName}</dd>
            </div>
            <div className={styles.detailsListItem}>
              <dt className={styles.detailsListLabel}>Entity Type</dt>
              <dd className={styles.reviewValue}>{entityType === 'individual' ? 'Individual / Sole Proprietor' : 'Registered Company (LLC)'}</dd>
            </div>
            <div className={styles.detailsListItem}>
              <dt className={styles.detailsListLabel}>
                <span>National ID / Alien Card</span>
                <i className="ph-fill ph-lock-key text-brand-500" style={{ fontSize: '10px' }}></i>
              </dt>
              <dd className={styles.reviewValue} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {entityType === 'individual' ? `${nationalId.substring(0, 4)}****` : `${ownerId.substring(0, 4)}****`}
              </dd>
            </div>
            <div className={styles.detailsListItem}>
              <dt className={styles.detailsListLabel}>
                <span>KRA PIN</span>
                <i className="ph-fill ph-lock-key text-brand-500" style={{ fontSize: '10px' }}></i>
              </dt>
              <dd className={styles.reviewValue} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {entityType === 'individual' 
                  ? `${kraPin.substring(0, 3)}****${kraPin.substring(7)}` 
                  : `${companyKraPin.substring(0, 3)}****${companyKraPin.substring(7)}`}
              </dd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
