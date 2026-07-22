import React from 'react';

interface KycWizardStep1Props {
  styles: any;
  entityType: 'individual' | 'company';
  setEntityType: (val: 'individual' | 'company') => void;
  legalName: string;
  setLegalName: (val: string) => void;
  nationalId: string;
  setNationalId: (val: string) => void;
  kraPin: string;
  setKraPin: (val: string) => void;
  
  ownerName: string;
  setOwnerName: (val: string) => void;
  ownerId: string;
  setOwnerId: (val: string) => void;
  ownerPhone: string;
  setOwnerPhone: (val: string) => void;
  ownerEmail: string;
  setOwnerEmail: (val: string) => void;
  
  companyName: string;
  setCompanyName: (val: string) => void;
  companyRegNo: string;
  setCompanyRegNo: (val: string) => void;
  companyKraPin: string;
  setCompanyKraPin: (val: string) => void;

  fieldErrors: Record<string, string>;
  clearError: (field: string) => void;
  FieldError: React.ComponentType<{ field: string }>;
  goToStep: (step: 1 | 2 | 3) => void;
}

export default function KycWizardStep1({
  styles,
  entityType,
  setEntityType,
  legalName,
  setLegalName,
  nationalId,
  setNationalId,
  kraPin,
  setKraPin,
  ownerName,
  setOwnerName,
  ownerId,
  setOwnerId,
  ownerPhone,
  setOwnerPhone,
  ownerEmail,
  setOwnerEmail,
  companyName,
  setCompanyName,
  companyRegNo,
  setCompanyRegNo,
  companyKraPin,
  setCompanyKraPin,
  fieldErrors,
  clearError,
  FieldError,
  goToStep
}: KycWizardStep1Props) {
  return (
    <div className="animate-[fadeIn_0.2s_ease-out]">
      <h3 className={styles.wizardStepTitle}>Entity Registration Details</h3>
      
      <div className={styles.formGroup} style={{ marginBottom: '1.5rem' }}>
        <label className={styles.label}>Legal Entity Type</label>
        <div className={styles.entityToggleGroup}>
          <button 
            type="button"
            onClick={() => setEntityType('individual')}
            className={`${styles.entityToggleBtn} ${entityType === 'individual' ? styles.entityToggleBtnActive : ''}`}
          >
            Individual / Sole Proprietor
          </button>
          <button 
            type="button"
            onClick={() => setEntityType('company')}
            className={`${styles.entityToggleBtn} ${entityType === 'company' ? styles.entityToggleBtnActive : ''}`}
          >
            Registered Company (LLC)
          </button>
        </div>
      </div>

      {/* INDIVIDUAL FIELDS */}
      {entityType === 'individual' && (
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Full Legal Name</label>
            <input 
              type="text" 
              placeholder="As it appears on ID"
              value={legalName}
              onChange={(e) => { setLegalName(e.target.value); clearError('legalName'); }}
              className={styles.input}
              style={fieldErrors.legalName ? { borderColor: '#F87171' } : {}}
            />
            <FieldError field="legalName" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>National ID / Alien Card</label>
            <input 
              type="text" 
              placeholder="e.g. 29384756"
              value={nationalId}
              onChange={(e) => { setNationalId(e.target.value); clearError('nationalId'); }}
              className={`${styles.input} ${styles.inputMono}`}
              style={fieldErrors.nationalId ? { borderColor: '#F87171' } : {}}
            />
            <FieldError field="nationalId" />
          </div>

          <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
            <label className={styles.label}>Personal KRA PIN</label>
            <input 
              type="text" 
              placeholder="e.g. A001234567Z"
              value={kraPin}
              onChange={(e) => { setKraPin(e.target.value); clearError('kraPin'); }}
              className={`${styles.input} ${styles.inputMono} ${styles.inputUppercase}`}
              style={fieldErrors.kraPin ? { borderColor: '#F87171' } : {}}
            />
            <FieldError field="kraPin" />
            {!fieldErrors.kraPin && <span className={styles.helperText}>Used for withholding tax processing as mandated by the Finance Act.</span>}
          </div>
        </div>
      )}

      {/* COMPANY FIELDS (WITH OWNER DETAILS FIRST) */}
      {entityType === 'company' && (
        <div className={styles.formGrid}>
          
          <div className={styles.sectionDivider}>
            <h4 className={styles.sectionHeader}>1. Company Owner Details</h4>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Owner Full Legal Name</label>
            <input type="text" placeholder="As it appears on ID" value={ownerName}
              onChange={(e) => { setOwnerName(e.target.value); clearError('ownerName'); }}
              className={styles.input} style={fieldErrors.ownerName ? { borderColor: '#F87171' } : {}} />
            <FieldError field="ownerName" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Owner National ID / Alien Card</label>
            <input type="text" placeholder="e.g. 31245678" value={ownerId}
              onChange={(e) => { setOwnerId(e.target.value); clearError('ownerId'); }}
              className={`${styles.input} ${styles.inputMono}`} style={fieldErrors.ownerId ? { borderColor: '#F87171' } : {}} />
            <FieldError field="ownerId" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Owner Contact Phone</label>
            <input type="tel" placeholder="e.g. +254 712 345678" value={ownerPhone}
              onChange={(e) => { setOwnerPhone(e.target.value); clearError('ownerPhone'); }}
              className={styles.input} style={fieldErrors.ownerPhone ? { borderColor: '#F87171' } : {}} />
            <FieldError field="ownerPhone" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Owner Personal Email</label>
            <input type="email" placeholder="e.g. name@domain.com" value={ownerEmail}
              onChange={(e) => { setOwnerEmail(e.target.value); clearError('ownerEmail'); }}
              className={styles.input} style={fieldErrors.ownerEmail ? { borderColor: '#F87171' } : {}} />
            <FieldError field="ownerEmail" />
          </div>

          <div className={styles.sectionDivider}>
            <h4 className={styles.sectionHeader}>2. Company Registration Details</h4>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Registered Company Name</label>
            <input type="text" placeholder="e.g. Kyoto Ceramics LTD" value={companyName}
              onChange={(e) => { setCompanyName(e.target.value); clearError('companyName'); }}
              className={styles.input} style={fieldErrors.companyName ? { borderColor: '#F87171' } : {}} />
            <FieldError field="companyName" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Registration Number (CR12)</label>
            <input type="text" placeholder="e.g. PVT-XYZ123" value={companyRegNo}
              onChange={(e) => { setCompanyRegNo(e.target.value); clearError('companyRegNo'); }}
              className={`${styles.input} ${styles.inputMono}`} style={fieldErrors.companyRegNo ? { borderColor: '#F87171' } : {}} />
            <FieldError field="companyRegNo" />
          </div>

          <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
            <label className={styles.label}>Company KRA PIN</label>
            <input type="text" placeholder="e.g. P001234567Z" value={companyKraPin}
              onChange={(e) => { setCompanyKraPin(e.target.value); clearError('companyKraPin'); }}
              className={`${styles.input} ${styles.inputMono} ${styles.inputUppercase}`}
              style={fieldErrors.companyKraPin ? { borderColor: '#F87171' } : {}} />
            <FieldError field="companyKraPin" />
            {!fieldErrors.companyKraPin && <span className={styles.helperText}>Corporate tax PIN linked to the registered business entity.</span>}
          </div>

        </div>
      )}
      
      <div className={styles.wizardFooter}>
        <div></div>
        <button 
          type="button"
          onClick={() => goToStep(2)} 
          className={styles.btnNext}
        >
          Next: Upload Documents
        </button>
      </div>
    </div>
  );
}
