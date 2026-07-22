import React from 'react';

interface FileInfo {
  name: string;
  size: number;
  type: string;
}

interface KycWizardStep3Props {
  styles: any;
  entityType: 'individual' | 'company';
  legalName: string;
  nationalId: string;
  kraPin: string;
  kraPinFile: FileInfo | null;
  idFrontFile: FileInfo | null;
  idBackFile: FileInfo | null;
  
  ownerName: string;
  ownerId: string;
  ownerPhone: string;
  ownerEmail: string;
  companyName: string;
  companyRegNo: string;
  companyKraPin: string;
  companyKraPinFile: FileInfo | null;
  certIncorpFile: FileInfo | null;
  cr12File: FileInfo | null;

  certified: boolean;
  setCertified: (val: boolean) => void;
  isSubmitting: boolean;
  uploadStatus: string;
  clearError: (field: string) => void;
  FieldError: React.ComponentType<{ field: string }>;
  goToStep: (step: 1 | 2 | 3) => void;
  handleSubmit: (e: React.FormEvent) => void;
}

export default function KycWizardStep3({
  styles,
  entityType,
  legalName,
  nationalId,
  kraPin,
  kraPinFile,
  idFrontFile,
  idBackFile,
  ownerName,
  ownerId,
  ownerPhone,
  ownerEmail,
  companyName,
  companyRegNo,
  companyKraPin,
  companyKraPinFile,
  certIncorpFile,
  cr12File,
  certified,
  setCertified,
  isSubmitting,
  uploadStatus,
  clearError,
  FieldError,
  goToStep,
  handleSubmit
}: KycWizardStep3Props) {
  return (
    <form onSubmit={handleSubmit} className="animate-[fadeIn_0.2s_ease-out]">
      <h3 className={styles.wizardStepTitle}>Review & Submit</h3>
      
      <div className={styles.reviewBox}>
        
        {/* REVIEW: INDIVIDUAL */}
        {entityType === 'individual' && (
          <div className={styles.reviewGrid}>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Entity Type</span>
              <span className={styles.reviewValue}>Individual / Sole Proprietor</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Legal Name</span>
              <span className={styles.reviewValue}>{legalName}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>National ID</span>
              <span className={styles.reviewValue}>{nationalId}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>KRA PIN</span>
              <span className={styles.reviewValue}>{kraPin}</span>
            </div>
            <div className={`${styles.reviewGroup} ${styles.reviewGroupFull}`}>
              <span className={styles.reviewLabel}>Attached Documents</span>
              <div className={styles.reviewFilesList}>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {kraPinFile?.name}
                </span>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {idFrontFile?.name}
                </span>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {idBackFile?.name}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* REVIEW: COMPANY */}
        {entityType === 'company' && (
          <div className={styles.reviewGrid}>
            
            {/* Company Owner Section */}
            <div className={styles.reviewGroupFull} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.25rem' }}>
              <span className={styles.sectionHeader}>1. Company Owner</span>
            </div>
            
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Owner Legal Name</span>
              <span className={styles.reviewValue}>{ownerName}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Owner National ID</span>
              <span className={styles.reviewValue}>{ownerId}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Owner Phone</span>
              <span className={styles.reviewValue}>{ownerPhone}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Owner Email</span>
              <span className={styles.reviewValue}>{ownerEmail}</span>
            </div>

            {/* Company Registration Section */}
            <div className={styles.reviewGroupFull} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginTop: '0.5rem', marginBottom: '0.25rem' }}>
              <span className={styles.sectionHeader}>2. Company Registration</span>
            </div>

            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Entity Type</span>
              <span className={styles.reviewValue}>Registered Company (LLC)</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Company Name</span>
              <span className={styles.reviewValue}>{companyName}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Registration (CR12)</span>
              <span className={styles.reviewValue}>{companyRegNo}</span>
            </div>
            <div className={styles.reviewGroup}>
              <span className={styles.reviewLabel}>Company KRA PIN</span>
              <span className={styles.reviewValue}>{companyKraPin}</span>
            </div>
            
            <div className={`${styles.reviewGroup} ${styles.reviewGroupFull}`}>
              <span className={styles.reviewLabel}>Attached Documents</span>
              <div className={styles.reviewFilesList}>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {companyKraPinFile?.name}
                </span>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {certIncorpFile?.name}
                </span>
                <span className={styles.reviewFileItem}>
                  <i className={`ph-fill ph-check-circle ${styles.reviewCheckIcon}`}></i> {cr12File?.name}
                </span>
              </div>
            </div>
          </div>
        )}

      </div>

      <label className={styles.consentCheckLabel}>
        <input 
          type="checkbox" 
          checked={certified}
          onChange={(e) => { setCertified(e.target.checked); clearError('certified'); }}
          className={styles.checkboxInput} 
        />
        <span className={styles.consentText}>
          I certify that the information provided is accurate and corresponds to the legal entity operating this storefront. I understand that submitting false documents may result in account termination.
        </span>
      </label>
      <FieldError field="certified" />

      {uploadStatus && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 rounded-sm text-[11px] font-semibold flex items-center gap-2 mt-4 animate-pulse">
          <i className="ph ph-circle-notch animate-spin text-base"></i>
          <span>{uploadStatus}</span>
        </div>
      )}

      <div className={styles.wizardFooter}>
        <button 
          type="button"
          onClick={() => goToStep(2)} 
          className={styles.btnBack}
        >
          Back
        </button>
        <button 
          type="submit" 
          className={styles.btnSubmit}
          disabled={isSubmitting}
        >
          <i className={isSubmitting ? "ph ph-spinner animate-spin mr-2" : "ph ph-paper-plane-tilt mr-2"}></i>
          {isSubmitting ? "Submitting..." : "Submit Application"}
        </button>
      </div>
    </form>
  );
}
