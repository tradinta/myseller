'use client';

import React, { useState } from 'react';
import styles from './StoreVerificationTab.module.css';
import { logActivity } from '@/lib/audit-logger';

// Sub-components
import KycWizardStep1 from './kyc/KycWizardStep1';
import KycWizardStep2 from './kyc/KycWizardStep2';
import KycWizardStep3 from './kyc/KycWizardStep3';
import KycPendingView from './kyc/KycPendingView';
import KycVerifiedView from './kyc/KycVerifiedView';
import KycHistoryList from './kyc/KycHistoryList';

interface StoreVerificationTabProps {
  state: 'unverified' | 'wizard' | 'pending' | 'verified' | 'rejected';
  setState: (state: 'unverified' | 'wizard' | 'pending' | 'verified' | 'rejected') => void;
  rejectReason?: string | null;
  rejectNotes?: string | null;
  orgId: string;
  details?: any;
}

interface FileInfo {
  name: string;
  size: number;
  type: string;
}

type FieldErrors = Record<string, string>;

const MIN_FILE_SIZE = 5_000;     // 5 KB
const MAX_FILE_SIZE = 5_242_880; // 5 MB
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const ALLOWED_IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

export default function StoreVerificationTab({ state, setState, rejectReason, rejectNotes, orgId, details }: StoreVerificationTabProps) {
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [entityType, setEntityType] = useState<'individual' | 'company'>('individual');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Individual inputs
  const [legalName, setLegalName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [kraPin, setKraPin] = useState('');

  // Company owner inputs
  const [ownerName, setOwnerName] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');

  // Company registration inputs
  const [companyName, setCompanyName] = useState('');
  const [companyRegNo, setCompanyRegNo] = useState('');
  const [companyKraPin, setCompanyKraPin] = useState('');

  // Document states
  const [kraPinFile, setKraPinFile] = useState<FileInfo | null>(null);
  const [idFrontFile, setIdFrontFile] = useState<FileInfo | null>(null);
  const [idBackFile, setIdBackFile] = useState<FileInfo | null>(null);

  const [companyKraPinFile, setCompanyKraPinFile] = useState<FileInfo | null>(null);
  const [certIncorpFile, setCertIncorpFile] = useState<FileInfo | null>(null);
  const [cr12File, setCr12File] = useState<FileInfo | null>(null);

  // Raw file objects
  const [kraPinRawFile, setKraPinRawFile] = useState<File | null>(null);
  const [idFrontRawFile, setIdFrontRawFile] = useState<File | null>(null);
  const [idBackRawFile, setIdBackRawFile] = useState<File | null>(null);

  const [companyKraPinRawFile, setCompanyKraPinRawFile] = useState<File | null>(null);
  const [certIncorpRawFile, setCertIncorpRawFile] = useState<File | null>(null);
  const [cr12RawFile, setCr12RawFile] = useState<File | null>(null);

  // Parsing kycDetails for pending lock page display
  let kycDetails: any = null;
  if (details && details.metadata) {
    try {
      const meta = typeof details.metadata === 'string' ? JSON.parse(details.metadata) : details.metadata;
      kycDetails = meta.kycDetails;
    } catch {}
  }

  // Submission History Audit Trail
  interface HistoryItem {
    id: string;
    status: 'pending' | 'verified' | 'rejected';
    entityType: 'individual' | 'company';
    submittedAt: string;
    resolvedAt?: string | null;
    rejectReason?: string | null;
    rejectNotes?: string | null;
  }
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const fetchHistory = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const res = await fetch(`${API_URL}/organizations/details/${orgId}/kyc/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        if (data && data.length > 0 && state !== 'wizard') {
          const latestStatus = data[0].status;
          if (latestStatus === 'pending' && state !== 'pending') {
            setState('pending');
          } else if (latestStatus === 'verified' && state !== 'verified') {
            setState('verified');
          } else if (latestStatus === 'rejected' && state !== 'rejected') {
            setState('rejected');
          }
        }
      }
    } catch (e) {
      console.error('Failed to fetch KYC history:', e);
    }
  };

  React.useEffect(() => {
    if (orgId) {
      fetchHistory();
    }
  }, [orgId, state]);

  const [certified, setCertified] = useState(false);

  const clearError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateFile = (file: File, allowedTypes: string[]): string | null => {
    if (!allowedTypes.includes(file.type)) {
      const allowed = allowedTypes.map((t) => t.split('/')[1].toUpperCase()).join(', ');
      return `Invalid format (${file.type || 'unknown'}). Allowed: ${allowed}`;
    }
    if (file.size < MIN_FILE_SIZE) {
      return `File too small (${humanSize(file.size)}). Minimum ${humanSize(MIN_FILE_SIZE)}.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File too large (${humanSize(file.size)}). Maximum ${humanSize(MAX_FILE_SIZE)}.`;
    }
    return null;
  };

  const handleFileChange = (field: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const allowed = field === 'idFront' || field === 'idBack' ? ALLOWED_IMG_TYPES : ALLOWED_DOC_TYPES;
    const error = validateFile(file, allowed);

    if (error) {
      setFieldErrors((prev) => ({ ...prev, [field]: error }));
      e.target.value = '';
      return;
    }

    clearError(field);
    const info: FileInfo = { name: file.name, size: file.size, type: file.type };

    if (field === 'kraPin') {
      setKraPinFile(info);
      setKraPinRawFile(file);
    }
    if (field === 'idFront') {
      setIdFrontFile(info);
      setIdFrontRawFile(file);
    }
    if (field === 'idBack') {
      setIdBackFile(info);
      setIdBackRawFile(file);
    }
    if (field === 'companyKraPin') {
      setCompanyKraPinFile(info);
      setCompanyKraPinRawFile(file);
    }
    if (field === 'certIncorp') {
      setCertIncorpFile(info);
      setCertIncorpRawFile(file);
    }
    if (field === 'cr12') {
      setCr12File(info);
      setCr12RawFile(file);
    }
  };

  const handleApply = () => {
    setState('wizard');
    setWizardStep(1);
    setFieldErrors({});
  };

  // ──── Step-level validation ────

  const validateStep1 = (): boolean => {
    const errs: FieldErrors = {};

    if (entityType === 'individual') {
      if (!legalName.trim()) errs.legalName = 'Full legal name is required.';
      else if (legalName.trim().length < 3) errs.legalName = 'Must be at least 3 characters.';
      else if (!/^[a-zA-Z\s\-'.]+$/.test(legalName.trim())) errs.legalName = 'Name contains invalid characters.';

      if (!nationalId.trim()) errs.nationalId = 'National ID number is required.';
      else if (!/^\d{7,10}$/.test(nationalId.trim())) errs.nationalId = 'Must be 7–10 digits only.';

      if (!kraPin.trim()) errs.kraPin = 'KRA PIN is required.';
      else if (!/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(kraPin.trim())) errs.kraPin = 'Format: letter + 9 digits + letter (e.g. A001234567Z).';
    } else {
      if (!ownerName.trim()) errs.ownerName = 'Owner full legal name is required.';
      else if (ownerName.trim().length < 3) errs.ownerName = 'Must be at least 3 characters.';
      else if (!/^[a-zA-Z\s\-'.]+$/.test(ownerName.trim())) errs.ownerName = 'Name contains invalid characters.';

      if (!ownerId.trim()) errs.ownerId = 'Owner National ID is required.';
      else if (!/^\d{7,10}$/.test(ownerId.trim())) errs.ownerId = 'Must be 7–10 digits only.';

      if (!ownerPhone.trim()) errs.ownerPhone = 'Owner phone number is required.';
      else if (ownerPhone.replace(/[\s\-+()]/g, '').length < 9) errs.ownerPhone = 'Phone number must be at least 9 digits.';

      if (!ownerEmail.trim()) errs.ownerEmail = 'Owner email address is required.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) errs.ownerEmail = 'Please enter a valid email address.';

      if (!companyName.trim()) errs.companyName = 'Registered company name is required.';
      else if (companyName.trim().length < 3) errs.companyName = 'Must be at least 3 characters.';

      if (!companyRegNo.trim()) errs.companyRegNo = 'Registration number is required.';
      else if (companyRegNo.trim().length < 3) errs.companyRegNo = 'Must be at least 3 characters.';

      if (!companyKraPin.trim()) errs.companyKraPin = 'Company KRA PIN is required.';
      else if (!/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(companyKraPin.trim())) errs.companyKraPin = 'Format: letter + 9 digits + letter (e.g. P001234567Z).';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errs: FieldErrors = {};

    if (entityType === 'individual') {
      if (!kraPinFile) errs.kraPin = 'KRA PIN Certificate is required.';
      if (!idFrontFile) errs.idFront = 'Front side of your ID is required.';
      if (!idBackFile) errs.idBack = 'Back side of your ID is required.';

      const names = [kraPinFile?.name, idFrontFile?.name, idBackFile?.name].filter(Boolean) as string[];
      const unique = new Set(names);
      if (unique.size < names.length) {
        errs._docs = 'Two or more documents share the same filename. Each file must be unique.';
      }

      if (idFrontFile && idBackFile && idFrontFile.name === idBackFile.name && idFrontFile.size === idBackFile.size) {
        errs.idBack = 'This appears to be the same file as the front. Upload a different image.';
      }
    } else {
      if (!companyKraPinFile) errs.companyKraPin = 'Company KRA PIN Certificate is required.';
      if (!certIncorpFile) errs.certIncorp = 'Certificate of Incorporation is required.';
      if (!cr12File) errs.cr12 = 'CR12 document is required.';

      const names = [companyKraPinFile?.name, certIncorpFile?.name, cr12File?.name].filter(Boolean) as string[];
      const unique = new Set(names);
      if (unique.size < names.length) {
        errs._docs = 'Two or more documents share the same filename. Each file must be unique.';
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const goToStep = (target: 1 | 2 | 3) => {
    if (target < wizardStep) {
      setFieldErrors({});
      setWizardStep(target);
      return;
    }
    if (wizardStep === 1 && target >= 2) {
      if (!validateStep1()) return;
    }
    if (wizardStep === 2 && target >= 3) {
      if (!validateStep2()) return;
    }
    setFieldErrors({});
    setWizardStep(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};

    if (!certified) {
      errs.certified = 'You must certify that all information is accurate before submitting.';
    }

    // Re-run full validation as a safety net
    if (entityType === 'individual') {
      if (!legalName.trim() || legalName.trim().length < 3) errs.legalName = 'Legal name is missing or too short.';
      if (!nationalId.trim() || !/^\d{7,10}$/.test(nationalId.trim())) errs.nationalId = 'Invalid National ID.';
      if (!kraPin.trim() || !/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(kraPin.trim())) errs.kraPin = 'Invalid KRA PIN format.';
      if (!kraPinFile) errs.kraPin = 'KRA certificate file missing.';
      if (!idFrontFile) errs.idFront = 'ID front missing.';
      if (!idBackFile) errs.idBack = 'ID back missing.';
    } else {
      if (!ownerName.trim() || ownerName.trim().length < 3) errs.ownerName = 'Owner name missing.';
      if (!ownerId.trim() || !/^\d{7,10}$/.test(ownerId.trim())) errs.ownerId = 'Invalid Owner ID.';
      if (!ownerPhone.trim() || ownerPhone.replace(/[\s\-+()]/g, '').length < 9) errs.ownerPhone = 'Invalid phone.';
      if (!ownerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) errs.ownerEmail = 'Invalid email.';
      if (!companyName.trim() || companyName.trim().length < 3) errs.companyName = 'Company name missing.';
      if (!companyRegNo.trim() || companyRegNo.trim().length < 3) errs.companyRegNo = 'Registration no. missing.';
      if (!companyKraPin.trim() || !/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(companyKraPin.trim())) errs.companyKraPin = 'Invalid KRA PIN.';
      if (!companyKraPinFile) errs.companyKraPin = 'KRA certificate file missing.';
      if (!certIncorpFile) errs.certIncorp = 'Cert. of Incorporation missing.';
      if (!cr12File) errs.cr12 = 'CR12 document missing.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setSubmitError(null);
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

    const uploadFile = async (file: File): Promise<string> => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_URL}/upload?folder=kyc`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        throw new Error(`Failed to upload ${file.name} to R2 storage.`);
      }
      const resData = await res.json();
      return resData.url;
    };

    try {
      let finalKraPin = '';
      let finalIdFront = '';
      let finalIdBack = '';
      let finalCompanyKraPin = '';
      let finalCertIncorp = '';
      let finalCr12 = '';

      if (entityType === 'individual') {
        setUploadStatus('Uploading KRA PIN Certificate...');
        finalKraPin = await uploadFile(kraPinRawFile!);

        setUploadStatus('Uploading National ID Front...');
        finalIdFront = await uploadFile(idFrontRawFile!);

        setUploadStatus('Uploading National ID Back...');
        finalIdBack = await uploadFile(idBackRawFile!);
      } else {
        setUploadStatus('Uploading Company KRA PIN Certificate...');
        finalCompanyKraPin = await uploadFile(companyKraPinRawFile!);

        setUploadStatus('Uploading Certificate of Incorporation...');
        finalCertIncorp = await uploadFile(certIncorpRawFile!);

        setUploadStatus('Uploading CR12 Document...');
        finalCr12 = await uploadFile(cr12RawFile!);
      }

      setUploadStatus('Submitting compliance verification application...');
      const res = await fetch(`${API_URL}/organizations/details/${orgId}/kyc`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType,
          legalName: legalName.trim(),
          nationalId: nationalId.trim(),
          kraPin: kraPin.trim().toUpperCase(),
          ownerName: ownerName.trim(),
          ownerId: ownerId.trim(),
          ownerPhone: ownerPhone.trim(),
          ownerEmail: ownerEmail.trim().toLowerCase(),
          companyName: companyName.trim(),
          companyRegNo: companyRegNo.trim(),
          companyKraPin: companyKraPin.trim().toUpperCase(),
          kraPinFile: finalKraPin,
          idFrontFile: finalIdFront,
          idBackFile: finalIdBack,
          companyKraPinFile: finalCompanyKraPin,
          certIncorpFile: finalCertIncorp,
          cr12File: finalCr12,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to submit KYC data');
      }

      await logActivity(`Submitted compliance verification application (${entityType === 'individual' ? 'Individual / Sole Proprietorship' : 'Corporate / Company'})`, 'info', 'ph-shield-check');
      setState('pending');
    } catch (err: any) {
      setSubmitError(err.message || 'Error submitting KYC documents.');
    } finally {
      setIsSubmitting(false);
      setUploadStatus('');
    }
  };

  const FieldError = ({ field }: { field: string }) => {
    const msg = fieldErrors[field];
    if (!msg) return null;
    return (
      <span style={{
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        color: '#F87171',
        fontSize: '11px',
        fontWeight: 500,
        marginTop: '5px',
        lineHeight: '1.3',
      }}>
        <i className="ph-fill ph-warning-diamond" style={{ fontSize: '12px', flexShrink: 0 }}></i>
        {msg}
      </span>
    );
  };

  const renderIllustrationPanel = () => null;

  return (
    <div className={`${styles.verificationWrapper} animate-[fadeIn_0.3s_ease-out]`}>
      
      {/* Header & Controller */}
      <div className={styles.headerRow}>
        <div className={styles.headerTitleBlock}>
          <h1>Identity & Compliance</h1>
          <p>Complete standard KYC and tax verification to enable external payouts via M-Pesa or RTGS.</p>
        </div>
      </div>

      {/* Main split grid container used across all states */}
      <div className={styles.unverifiedSplit}>
        
        {/* Left Side: Consistent split-pane illustration column */}
        {renderIllustrationPanel()}
        
        {/* Right Side: Content Column */}
        <div className={styles.unverifiedLeftCol}>
          
          {/* STATE 1: UNVERIFIED */}
          {state === 'unverified' && (
            <div className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
              <div className={styles.unverifiedAlert}>
                <div className={styles.alertContent}>
                  <i className={`ph-fill ph-warning-circle ${styles.alertIcon}`}></i>
                  <div className={styles.alertText}>
                    <span className={styles.alertTitle}>Action Required: Complete KYC Verification</span>
                    <span className={styles.alertDesc}>
                      Your storefront is active and can receive orders, but payouts to your nominated bank or M-Pesa Paybill are currently frozen. Compliance with the Finance Act requires verified Kenyan identification.
                    </span>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={handleApply} 
                  className={styles.alertBtn}
                >
                  Apply for Verification
                </button>
              </div>

              <div className={styles.stepsGrid}>
                <div className={styles.stepCard}>
                  <i className={`ph ph-identification-card ${styles.stepIcon}`}></i>
                  <h3 className={styles.stepTitle}>1. Legal Identity</h3>
                  <p className={styles.stepDesc}>Provide your official name and Kenyan National ID or Alien Card number.</p>
                </div>
                <div className={styles.stepCard}>
                  <i className={`ph ph-file-text ${styles.stepIcon}`}></i>
                  <h3 className={styles.stepTitle}>2. Tax Compliance</h3>
                  <p className={styles.stepDesc}>Submit your valid KRA PIN number and upload the official certificate.</p>
                </div>
                <div className={styles.stepCard}>
                  <i className={`ph ph-shield-check ${styles.stepIcon}`}></i>
                  <h3 className={styles.stepTitle}>3. Manual Review</h3>
                  <p className={styles.stepDesc}>Our compliance team will verify your documents against public registries within 24h.</p>
                </div>
              </div>
            </div>
          )}

          {/* STATE 1.5: REJECTED BANNER WITH STEPS */}
          {state === 'rejected' && (
            <div className="space-y-4 animate-[fadeIn_0.3s_ease-out]">
              <div className={styles.unverifiedAlert} style={{ borderColor: 'rgba(239, 68, 68, 0.3)', backgroundColor: 'rgba(239, 68, 68, 0.05)' }}>
                <div className={styles.alertContent}>
                  <i className="ph-fill ph-x-circle text-red-500 text-2xl shrink-0"></i>
                  <div className={styles.alertText}>
                    <span className={styles.alertTitle} style={{ color: '#EF4444' }}>Verification Application Rejected</span>
                    <div className={styles.alertDesc} style={{ color: '#9CA3AF' }}>
                      Reason: <strong>{rejectReason ? rejectReason.toUpperCase() : 'Compliance check failed'}</strong>
                      {rejectNotes && (
                        <div className="mt-2 p-2.5 bg-black/25 border border-red-500/20 rounded-xs text-[11px] font-mono text-red-300">
                          {rejectNotes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={handleApply} 
                  className={styles.alertBtn}
                  style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}
                >
                  Modify & Re-apply
                </button>
              </div>

              <div className={styles.stepsGrid}>
                <div className={styles.stepCard}>
                  <i className="ph ph-warning-octagon text-red-500 text-xl"></i>
                  <h3 className={styles.stepTitle}>Verify Details</h3>
                  <p className={styles.stepDesc}>Ensure spelling matches official IDs and documents are not blurred or cropped.</p>
                </div>
                <div className={styles.stepCard}>
                  <i className="ph ph-file-pdf text-red-500 text-xl"></i>
                  <h3 className={styles.stepTitle}>Legible PDFs</h3>
                  <p className={styles.stepDesc}>Ensure all pages are scanned and legible. Do not upload encrypted or password-secured files.</p>
                </div>
                <div className={styles.stepCard}>
                  <i className="ph ph-calendar text-red-500 text-xl"></i>
                  <h3 className={styles.stepTitle}>Validity</h3>
                  <p className={styles.stepDesc}>Verify that documents are not expired and represent active corporate registrations.</p>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: WIZARD BOX */}
          {state === 'wizard' && (
            <div className={`${styles.wizardCard} animate-[fadeIn_0.3s_ease-out]`}>
              <div className={styles.wizardHeader}>
                <h2 className={styles.wizardHeaderTitle}>
                  <i className="ph ph-shield-plus mr-2 text-brand-500"></i> Verification Application
                </h2>
                <div className={styles.wizardStepsProgress}>
                  <span className={`${styles.wizProgressStep} ${wizardStep >= 1 ? styles.wizProgressStepActive : ''}`}>1. Details</span>
                  <span>—</span>
                  <span className={`${styles.wizProgressStep} ${wizardStep >= 2 ? styles.wizProgressStepActive : ''}`}>2. Documents</span>
                  <span>—</span>
                  <span className={`${styles.wizProgressStep} ${wizardStep >= 3 ? styles.wizProgressStepActive : ''}`}>3. Review</span>
                </div>
              </div>

              <div className={styles.wizardBody}>
                {submitError && (
                  <div className="p-3 mb-4 bg-red-950/20 border border-red-900/50 text-red-400 text-[12px] rounded-sm flex items-center space-x-2">
                    <i className="ph ph-warning-circle text-base"></i>
                    <span>{submitError}</span>
                  </div>
                )}
                
                {wizardStep === 1 && (
                  <KycWizardStep1
                    styles={styles}
                    entityType={entityType}
                    setEntityType={setEntityType}
                    legalName={legalName}
                    setLegalName={setLegalName}
                    nationalId={nationalId}
                    setNationalId={setNationalId}
                    kraPin={kraPin}
                    setKraPin={setKraPin}
                    ownerName={ownerName}
                    setOwnerName={setOwnerName}
                    ownerId={ownerId}
                    setOwnerId={setOwnerId}
                    ownerPhone={ownerPhone}
                    setOwnerPhone={setOwnerPhone}
                    ownerEmail={ownerEmail}
                    setOwnerEmail={setOwnerEmail}
                    companyName={companyName}
                    setCompanyName={setCompanyName}
                    companyRegNo={companyRegNo}
                    setCompanyRegNo={setCompanyRegNo}
                    companyKraPin={companyKraPin}
                    setCompanyKraPin={setCompanyKraPin}
                    fieldErrors={fieldErrors}
                    clearError={clearError}
                    FieldError={FieldError}
                    goToStep={goToStep}
                  />
                )}

                {wizardStep === 2 && (
                  <KycWizardStep2
                    styles={styles}
                    entityType={entityType}
                    kraPinFile={kraPinFile}
                    idFrontFile={idFrontFile}
                    idBackFile={idBackFile}
                    companyKraPinFile={companyKraPinFile}
                    certIncorpFile={certIncorpFile}
                    cr12File={cr12File}
                    fieldErrors={fieldErrors}
                    handleFileChange={handleFileChange}
                    humanSize={humanSize}
                    FieldError={FieldError}
                    goToStep={goToStep}
                  />
                )}

                {wizardStep === 3 && (
                  <KycWizardStep3
                    styles={styles}
                    entityType={entityType}
                    legalName={legalName}
                    nationalId={nationalId}
                    kraPin={kraPin}
                    kraPinFile={kraPinFile}
                    idFrontFile={idFrontFile}
                    idBackFile={idBackFile}
                    ownerName={ownerName}
                    ownerId={ownerId}
                    ownerPhone={ownerPhone}
                    ownerEmail={ownerEmail}
                    companyName={companyName}
                    companyRegNo={companyRegNo}
                    companyKraPin={companyKraPin}
                    companyKraPinFile={companyKraPinFile}
                    certIncorpFile={certIncorpFile}
                    cr12File={cr12File}
                    certified={certified}
                    setCertified={setCertified}
                    isSubmitting={isSubmitting}
                    uploadStatus={uploadStatus}
                    clearError={clearError}
                    FieldError={FieldError}
                    goToStep={goToStep}
                    handleSubmit={handleSubmit}
                  />
                )}
              </div>
            </div>
          )}

          {/* STATE 3: PENDING */}
          {state === 'pending' && (
            <KycPendingView
              styles={styles}
              entityType={entityType || kycDetails?.entityType || 'individual'}
              legalName={legalName || kycDetails?.legalName || ''}
              nationalId={nationalId || kycDetails?.nationalId || ''}
              kraPin={kraPin || kycDetails?.kraPin || ''}
              ownerName={ownerName || kycDetails?.ownerName || ''}
              ownerId={ownerId || kycDetails?.ownerId || ''}
              companyName={companyName || kycDetails?.companyName || ''}
              companyKraPin={companyKraPin || kycDetails?.companyKraPin || ''}
            />
          )}

          {/* STATE 4: VERIFIED */}
          {state === 'verified' && (
            <KycVerifiedView
              styles={styles}
              entityType={entityType}
              legalName={legalName}
              nationalId={nationalId}
              kraPin={kraPin}
              ownerName={ownerName}
              ownerId={ownerId}
              ownerPhone={ownerPhone}
              ownerEmail={ownerEmail}
              companyName={companyName}
              companyKraPin={companyKraPin}
            />
          )}

          {/* Submission History Audit Trail */}
          <KycHistoryList history={history} />

        </div>

      </div>

    </div>
  );
}
