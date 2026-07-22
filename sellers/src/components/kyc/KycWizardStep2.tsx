import React from 'react';

interface FileInfo {
  name: string;
  size: number;
  type: string;
}

interface KycWizardStep2Props {
  styles: any;
  entityType: 'individual' | 'company';
  kraPinFile: FileInfo | null;
  idFrontFile: FileInfo | null;
  idBackFile: FileInfo | null;
  companyKraPinFile: FileInfo | null;
  certIncorpFile: FileInfo | null;
  cr12File: FileInfo | null;
  fieldErrors: Record<string, string>;
  handleFileChange: (field: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  humanSize: (size: number) => string;
  FieldError: React.ComponentType<{ field: string }>;
  goToStep: (step: 1 | 2 | 3) => void;
}

export default function KycWizardStep2({
  styles,
  entityType,
  kraPinFile,
  idFrontFile,
  idBackFile,
  companyKraPinFile,
  certIncorpFile,
  cr12File,
  fieldErrors,
  handleFileChange,
  humanSize,
  FieldError,
  goToStep
}: KycWizardStep2Props) {
  return (
    <div className="animate-[fadeIn_0.2s_ease-out]">
      <h3 className={styles.wizardStepTitle} style={{ marginBottom: '0.25rem' }}>Regulatory Documents</h3>
      <p className={styles.helperText} style={{ marginBottom: '1.5rem', fontSize: '12px' }}>
        Upload clear, legible photos or PDFs. Max 5MB per file.
      </p>
      
      {fieldErrors._docs && (
        <div style={{ padding: '8px 12px', marginBottom: '12px', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '6px', color: '#F87171', fontSize: '11px', fontWeight: 500 }}>
          <i className="ph-fill ph-warning-diamond" style={{ fontSize: '13px' }}></i>
          {fieldErrors._docs}
        </div>
      )}

      {/* DOCS: INDIVIDUAL */}
      {entityType === 'individual' && (
        <div className={styles.formGrid}>
          <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
            <label className={styles.label}>Personal KRA PIN Certificate</label>
            <label className={styles.uploadSlot} style={fieldErrors.kraPin ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-file-pdf ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {kraPinFile ? <span className={styles.uploadFilename}>{kraPinFile.name} <span style={{opacity:0.5}}>({humanSize(kraPinFile.size)})</span></span> : 'Select KRA Certificate'}
              </span>
              <span className={styles.uploadSubtext}>PDF or JPEG</span>
              <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleFileChange('kraPin', e)} />
            </label>
            <FieldError field="kraPin" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>National ID (Front)</label>
            <label className={styles.uploadSlot} style={fieldErrors.idFront ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-identification-card ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {idFrontFile ? <span className={styles.uploadFilename}>{idFrontFile.name} <span style={{opacity:0.5}}>({humanSize(idFrontFile.size)})</span></span> : 'Upload Front'}
              </span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange('idFront', e)} />
            </label>
            <FieldError field="idFront" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>National ID (Back)</label>
            <label className={styles.uploadSlot} style={fieldErrors.idBack ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-identification-card ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {idBackFile ? <span className={styles.uploadFilename}>{idBackFile.name} <span style={{opacity:0.5}}>({humanSize(idBackFile.size)})</span></span> : 'Upload Back'}
              </span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange('idBack', e)} />
            </label>
            <FieldError field="idBack" />
          </div>
        </div>
      )}

      {/* DOCS: COMPANY */}
      {entityType === 'company' && (
        <div className={styles.formGrid}>
          <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
            <label className={styles.label}>Company KRA PIN Certificate</label>
            <label className={styles.uploadSlot} style={fieldErrors.companyKraPin ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-file-pdf ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {companyKraPinFile ? <span className={styles.uploadFilename}>{companyKraPinFile.name} <span style={{opacity:0.5}}>({humanSize(companyKraPinFile.size)})</span></span> : 'Select Company KRA Certificate'}
              </span>
              <span className={styles.uploadSubtext}>PDF or JPEG</span>
              <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleFileChange('companyKraPin', e)} />
            </label>
            <FieldError field="companyKraPin" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Certificate of Incorporation</label>
            <label className={styles.uploadSlot} style={fieldErrors.certIncorp ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-certificate ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {certIncorpFile ? <span className={styles.uploadFilename}>{certIncorpFile.name} <span style={{opacity:0.5}}>({humanSize(certIncorpFile.size)})</span></span> : 'Upload Document'}
              </span>
              <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => handleFileChange('certIncorp', e)} />
            </label>
            <FieldError field="certIncorp" />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>CR12 Document</label>
            <label className={styles.uploadSlot} style={fieldErrors.cr12 ? { borderColor: '#F87171' } : {}}>
              <i className={`ph ph-users ${styles.uploadIcon}`}></i>
              <span className={styles.uploadText}>
                {cr12File ? <span className={styles.uploadFilename}>{cr12File.name} <span style={{opacity:0.5}}>({humanSize(cr12File.size)})</span></span> : 'Upload CR12'}
              </span>
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => handleFileChange('cr12', e)} />
            </label>
            <FieldError field="cr12" />
          </div>
        </div>
      )}
      
      <div className={styles.wizardFooter}>
        <button type="button" onClick={() => goToStep(1)} className={styles.btnBack}>Back</button>
        <button type="button" onClick={() => goToStep(3)} className={styles.btnNext}>Next: Review</button>
      </div>
    </div>
  );
}
