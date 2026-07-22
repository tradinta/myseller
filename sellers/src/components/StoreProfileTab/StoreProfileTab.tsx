'use client';

import React, { useState, useRef, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';
import StoreProfileMockup from './StoreProfileMockup';
import StoreProfileBrandCard from './StoreProfileBrandCard';
import StoreProfileContactCard from './StoreProfileContactCard';
import StoreProfilePoliciesCard from './StoreProfilePoliciesCard';
import styles from './StoreProfileTab.module.css';

interface StoreProfileTabProps {
  currentOrg: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
  details: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
    createdAt: string;
    metadata?: string | null;
    owner: {
      name: string;
      email: string;
    } | null;
  };
  setDetails: React.Dispatch<React.SetStateAction<any>>;
  checklist: any[];
  setChecklist: React.Dispatch<React.SetStateAction<any>>;
}

interface SocialLink {
  platform: string;
  username: string;
}

export default function StoreProfileTab({
  currentOrg,
  details,
  setDetails,
  checklist,
  setChecklist,
}: StoreProfileTabProps) {
  // Profile Form States
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [storeBio, setStoreBio] = useState('Handcrafted authentic items curated with care.');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('+254 700 000000');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [county, setCounty] = useState('Nairobi');
  const [shippingPolicy, setShippingPolicy] = useState('All orders are processed within 1-2 business days. We offer global shipping via premium courier partners. All packages are carbon-neutral and utilize fully biodegradable protective materials.');
  const [returnPolicy, setReturnPolicy] = useState('Given the nature of bespoke items, we accept returns only for damaged items within 14 days of receipt. Please contact our support line with photographic evidence to initiate a replacement immediately.');
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState('https://placehold.co/1600x400/D5D3CC/524F4B?text=Store+Banner');
  
  // Dynamic Socials list state
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([
    { platform: 'Instagram', username: '' }
  ]);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Logo uploader state
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Edit Mode states (Card-level edit blocks)
  const [editingSections, setEditingSections] = useState<Set<string>>(new Set());

  // Modal open state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const toggleSectionEdit = (section: string) => {
    setEditingSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const cancelSectionEdit = (section: string) => {
    setEditingSections(prev => {
      const next = new Set(prev);
      next.delete(section);
      return next;
    });
  };

  // Seed state values from details prop
  useEffect(() => {
    if (!details) return;

    setStoreName(details.name || '');
    setStoreSlug(details.slug || '');
    setSupportEmail(details.owner?.email || '');
    if (details.logo) {
      setLogoPreviewUrl(details.logo);
    }

    let parsedMetadata: any = {};
    try {
      if (typeof details.metadata === 'string') {
        parsedMetadata = JSON.parse(details.metadata);
      } else if (details.metadata) {
        parsedMetadata = details.metadata;
      }
    } catch (e) {
      console.error('Failed to parse metadata:', e);
    }

    if (parsedMetadata.bio) setStoreBio(parsedMetadata.bio);
    if (parsedMetadata.websiteUrl) setWebsiteUrl(parsedMetadata.websiteUrl);
    if (parsedMetadata.instagramHandle) setInstagramHandle(parsedMetadata.instagramHandle);
    if (parsedMetadata.county) setCounty(parsedMetadata.county);
    if (parsedMetadata.shippingPolicy) setShippingPolicy(parsedMetadata.shippingPolicy);
    if (parsedMetadata.returnPolicy) setReturnPolicy(parsedMetadata.returnPolicy);
    if (parsedMetadata.supportPhone) setSupportPhone(parsedMetadata.supportPhone);
    if (parsedMetadata.bannerUrl) setBannerPreviewUrl(parsedMetadata.bannerUrl);

    if (parsedMetadata.socialLinks && Array.isArray(parsedMetadata.socialLinks)) {
      setSocialLinks(parsedMetadata.socialLinks);
    } else {
      setSocialLinks([
        { platform: 'Instagram', username: parsedMetadata.instagramHandle || '' }
      ]);
    }
  }, [details]);

  // Hook to detect unsaved profile input changes compared to database details
  useEffect(() => {
    if (!details) {
      setHasUnsavedChanges(false);
      return;
    }

    let parsedMetadata: any = {};
    try {
      if (typeof details.metadata === 'string') {
        parsedMetadata = JSON.parse(details.metadata);
      } else if (details.metadata) {
        parsedMetadata = details.metadata;
      }
    } catch (e) {}

    const origName = details.name || '';
    const origSlug = details.slug || '';
    const origBio = parsedMetadata.bio || 'Handcrafted authentic items curated with care.';
    const origPhone = parsedMetadata.supportPhone || '+254 700 000000';
    const origWebsite = parsedMetadata.websiteUrl || '';
    const origCounty = parsedMetadata.county || 'Nairobi';
    const origShipping = parsedMetadata.shippingPolicy || 'All orders are processed within 1-2 business days. We offer global shipping via premium courier partners. All packages are carbon-neutral and utilize fully biodegradable protective materials.';
    const origReturn = parsedMetadata.returnPolicy || 'Given the nature of bespoke items, we accept returns only for damaged items within 14 days of receipt. Please contact our support line with photographic evidence to initiate a replacement immediately.';
    const origSocials = parsedMetadata.socialLinks || [
      { platform: 'Instagram', username: parsedMetadata.instagramHandle || '' }
    ];

    const isNameDiff = storeName !== origName;
    const isSlugDiff = storeSlug !== origSlug;
    const isBioDiff = storeBio !== origBio;
    const isPhoneDiff = supportPhone !== origPhone;
    const isWebsiteDiff = websiteUrl !== origWebsite;
    const isCountyDiff = county !== origCounty;
    const isShippingDiff = shippingPolicy !== origShipping;
    const isReturnDiff = returnPolicy !== origReturn;
    const isSocialsDiff = JSON.stringify(socialLinks) !== JSON.stringify(origSocials);

    const changed = isNameDiff || isSlugDiff || isBioDiff || isPhoneDiff || isWebsiteDiff || isCountyDiff || isShippingDiff || isReturnDiff || isSocialsDiff;
    setHasUnsavedChanges(changed);
  }, [
    details, storeName, storeSlug, storeBio, supportPhone, websiteUrl, county, shippingPolicy, returnPolicy, socialLinks
  ]);

  // Hook to display browser alert warning when user tries to reload/exit during active uploads or edits
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const isUploading = isUploadingLogo || isUploadingBanner;
      if (hasUnsavedChanges || isUploading) {
        const warningMsg = 'You have unsaved changes or active file uploads. Are you sure you want to leave?';
        e.preventDefault();
        e.returnValue = warningMsg;
        return warningMsg;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, isUploadingLogo, isUploadingBanner]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !currentOrg) return;
    const file = e.target.files[0];
    
    if (file.size > 2 * 1024 * 1024) {
      setProfileErrorMsg('Logo file must be under 2MB.');
      return;
    }

    setLogoPreviewUrl(URL.createObjectURL(file));

    try {
      setIsUploadingLogo(true);
      setProfileErrorMsg(null);
      
      const formData = new FormData();
      formData.append('file', file);

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const uploadRes = await fetch(`${API_URL}/upload?folder=logos`, {
        method: 'POST',
        body: formData
      });

      if (!uploadRes.ok) throw new Error('Failed to upload logo.');
      
      const uploadData = await uploadRes.json();
      
      const { error: updateErr } = await authClient.organization.update({
        organizationId: currentOrg.id,
        data: {
          logo: uploadData.url
        }
      });

      if (updateErr) throw new Error(updateErr.message || 'Failed to update organization logo.');
      
      setProfileSuccessMsg('Logo updated successfully.');
      setChecklist((prev: any) => prev.map((item: any) => item.id === '3' ? { ...item, completed: true } : item));
      await logActivity('Updated storefront logo image', 'success', 'ph-image');
      setDetails((prev: any) => prev ? { ...prev, logo: uploadData.url } : null);
    } catch (err: any) {
      console.error(err);
      setProfileErrorMsg(err.message || 'Logo upload failed.');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !currentOrg) return;
    const file = e.target.files[0];
    
    if (file.size > 2 * 1024 * 1024) {
      setProfileErrorMsg('Banner cover file must be under 2MB.');
      return;
    }

    setBannerPreviewUrl(URL.createObjectURL(file));

    try {
      setIsUploadingBanner(true);
      setProfileErrorMsg(null);
      
      const formData = new FormData();
      formData.append('file', file);

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const uploadRes = await fetch(`${API_URL}/upload?folder=banners`, {
        method: 'POST',
        body: formData
      });

      if (!uploadRes.ok) throw new Error('Failed to upload banner cover.');
      
      const uploadData = await uploadRes.json();
      
      const metadataObj = {
        bio: storeBio,
        websiteUrl: websiteUrl,
        instagramHandle: instagramHandle,
        county: county,
        shippingPolicy: shippingPolicy,
        returnPolicy: returnPolicy,
        supportPhone: supportPhone,
        bannerUrl: uploadData.url,
        socialLinks: socialLinks
      };

      const { error: updateErr } = await authClient.organization.update({
        organizationId: currentOrg.id,
        data: {
          metadata: metadataObj
        }
      });

      if (updateErr) throw new Error(updateErr.message || 'Failed to update organization cover.');
      
      setProfileSuccessMsg('Banner cover updated successfully.');
      setBannerPreviewUrl(uploadData.url);
      await logActivity('Updated storefront banner cover image', 'success', 'ph-image');
      setDetails((prev: any) => prev ? { ...prev, metadata: JSON.stringify(metadataObj) } : null);
    } catch (err: any) {
      console.error(err);
      setProfileErrorMsg(err.message || 'Banner upload failed.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  // Discard profile configurations back to database values
  const handleDiscardChanges = () => {
    if (!details) return;
    setStoreName(details.name || '');
    setStoreSlug(details.slug || '');
    setLogoPreviewUrl(details.logo);

    let parsedMetadata: any = {};
    try {
      if (typeof details.metadata === 'string') {
        parsedMetadata = JSON.parse(details.metadata);
      } else if (details.metadata) {
        parsedMetadata = details.metadata;
      }
    } catch (e) {}

    setStoreBio(parsedMetadata.bio || 'Handcrafted authentic items curated with care.');
    setWebsiteUrl(parsedMetadata.websiteUrl || '');
    setInstagramHandle(parsedMetadata.instagramHandle || '');
    setCounty(parsedMetadata.county || 'Nairobi');
    setShippingPolicy(parsedMetadata.shippingPolicy || '');
    setReturnPolicy(parsedMetadata.returnPolicy || '');
    setSupportPhone(parsedMetadata.supportPhone || '');
    setBannerPreviewUrl(parsedMetadata.bannerUrl || 'https://placehold.co/1600x400/D5D3CC/524F4B?text=Store+Banner');
    setSocialLinks(parsedMetadata.socialLinks || [
      { platform: 'Instagram', username: parsedMetadata.instagramHandle || '' }
    ]);

    setEditingSections(new Set());
  };

  // Unified save to live store database
  const handleSaveAllProfile = async () => {
    if (!currentOrg) return;

    try {
      setIsSavingProfile(true);
      setProfileSuccessMsg(null);
      setProfileErrorMsg(null);

      const instaLink = socialLinks.find(s => s.platform.toLowerCase() === 'instagram');
      const instaHandle = instaLink ? instaLink.username : instagramHandle;

      const metadataObj = {
        bio: storeBio,
        websiteUrl: websiteUrl,
        instagramHandle: instaHandle,
        county: county,
        shippingPolicy: shippingPolicy,
        returnPolicy: returnPolicy,
        supportPhone: supportPhone,
        bannerUrl: bannerPreviewUrl,
        socialLinks: socialLinks
      };

      const { error: updateErr } = await authClient.organization.update({
        organizationId: currentOrg.id,
        data: {
          name: storeName,
          slug: storeSlug,
          metadata: metadataObj
        }
      });

      if (updateErr) throw new Error(updateErr.message || 'Failed to save organization profile details.');

      setProfileSuccessMsg('Storefront configurations saved to Live Store!');
      setChecklist((prev: any) => prev.map((item: any) => item.id === '2' ? { ...item, completed: true } : item));
      setEditingSections(new Set());
      await logActivity(`Updated storefront profile and configurations (name: ${storeName})`, 'success', 'ph-storefront');
      setDetails((prev: any) => prev ? {
        ...prev,
        name: storeName,
        slug: storeSlug,
        metadata: JSON.stringify(metadataObj)
      } : null);
    } catch (err: any) {
      console.error(err);
      setProfileErrorMsg(err.message || 'Could not update profile configurations.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const copyStoreLink = () => {
    const link = `${window.location.protocol}//${window.location.hostname}${window.location.port ? ':' + window.location.port : ''}/seller/${storeSlug}`;
    navigator.clipboard.writeText(link);
    alert('Public storefront link copied to clipboard!');
  };

  return (
    <div className={styles.splitLayout}>
      <div className={styles.leftColumn}>
        {profileSuccessMsg && (
          <div className="bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 p-3 rounded-sm text-[12px] flex items-center space-x-2 animate-in fade-in slide-in-from-top-1">
            <i className="ph ph-check-circle text-base"></i>
            <span>{profileSuccessMsg}</span>
          </div>
        )}
        {profileErrorMsg && (
          <div className="bg-red-950/20 border border-red-900/50 text-red-400 p-3 rounded-sm text-[12px] flex items-center space-x-2 animate-in fade-in slide-in-from-top-1">
            <i className="ph ph-warning-circle text-base"></i>
            <span>{profileErrorMsg}</span>
          </div>
        )}

        <StoreProfileBrandCard 
          storeName={storeName}
          setStoreName={setStoreName}
          storeSlug={storeSlug}
          setStoreSlug={setStoreSlug}
          storeBio={storeBio}
          setStoreBio={setStoreBio}
          county={county}
          setCounty={setCounty}
          logoPreviewUrl={logoPreviewUrl}
          bannerPreviewUrl={bannerPreviewUrl}
          isEditing={editingSections.has('brand')}
          onToggleEdit={() => toggleSectionEdit('brand')}
          onDoneEditing={() => cancelSectionEdit('brand')}
          onLogoUpload={handleLogoUpload}
          onBannerUpload={handleBannerUpload}
          isUploadingLogo={isUploadingLogo}
          isUploadingBanner={isUploadingBanner}
          fileInputRef={fileInputRef}
          bannerInputRef={bannerInputRef}
          copyStoreLink={copyStoreLink}
          onOpenPreview={() => setIsPreviewOpen(true)}
        />

        <StoreProfileContactCard 
          supportEmail={supportEmail}
          setSupportEmail={setSupportEmail}
          supportPhone={supportPhone}
          setSupportPhone={setSupportPhone}
          websiteUrl={websiteUrl}
          setWebsiteUrl={setWebsiteUrl}
          socialLinks={socialLinks}
          setSocialLinks={setSocialLinks}
          isEditing={editingSections.has('contact')}
          onToggleEdit={() => toggleSectionEdit('contact')}
          onDoneEditing={() => cancelSectionEdit('contact')}
        />

        <StoreProfilePoliciesCard 
          shippingPolicy={shippingPolicy}
          setShippingPolicy={setShippingPolicy}
          returnPolicy={returnPolicy}
          setReturnPolicy={setReturnPolicy}
          isEditing={editingSections.has('policies')}
          onToggleEdit={() => toggleSectionEdit('policies')}
          onDoneEditing={() => cancelSectionEdit('policies')}
        />
      </div>

      <div className={styles.rightColumn}>
        <div className={styles.stickySidebar}>
          {/* Card 1: Interactive Real-time Preview */}
          <div className={styles.sidebarSection}>
            <div className={styles.sidebarHeader}>
              <i className="ph ph-eye text-brand-500"></i>
              <span>Live Storefront Preview</span>
            </div>
            <div className="p-3 bg-gray-50/50 dark:bg-black/10">
              <StoreProfileMockup 
                storeName={storeName}
                storeSlug={storeSlug}
                storeBio={storeBio}
                websiteUrl={websiteUrl}
                supportEmail={supportEmail}
                supportPhone={supportPhone}
                county={county}
                bannerPreviewUrl={bannerPreviewUrl}
                logoPreviewUrl={logoPreviewUrl}
                socialLinks={socialLinks}
                shippingPolicy={shippingPolicy}
              />
            </div>
          </div>

          {/* Card 2: Interactive Checklist progress */}
          {checklist && checklist.length > 0 && (
            <div className={styles.sidebarSection}>
              <div className={styles.sidebarHeader}>
                <i className="ph ph-list-checks text-brand-500"></i>
                <span>Store Setup Progress</span>
              </div>
              <div className={styles.checklistCard}>
                <div className={styles.progressRow}>
                  <div className={styles.progressBarBg}>
                    <div 
                      className={styles.progressBarFill} 
                      style={{ width: `${(checklist.filter(c => c.completed).length / checklist.length) * 100}%` }}
                    ></div>
                  </div>
                  <span className={styles.progressPct}>
                    {Math.round((checklist.filter(c => c.completed).length / checklist.length) * 100)}%
                  </span>
                </div>
                <div className={styles.checklistItems}>
                  {checklist.map((item) => (
                    <div key={item.id} className={styles.checkItem}>
                      <i className={`ph-fill ${
                        item.completed ? 'ph-check-circle text-emerald-500' : 'ph-circle text-gray-400'
                      } text-base`}></i>
                      <span className={item.completed ? styles.checkItemCompleted : styles.checkItemPending}>
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Floating Action Bar */}
      <div 
        className={`${styles.stickyActionBar} ${
          hasUnsavedChanges ? '' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className={styles.unsavedWarning}>
          <div className={styles.unsavedDot}></div>
          <span>Unsaved configurations</span>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            type="button" 
            onClick={handleDiscardChanges} 
            className={styles.btnSecondary}
          >
            Discard Changes
          </button>
          <button 
            type="button" 
            disabled={isSavingProfile}
            onClick={handleSaveAllProfile} 
            className={styles.btnPrimary}
          >
            <i className="ph ph-floppy-disk text-sm"></i> {isSavingProfile ? 'Saving...' : 'Save to Live Store'}
          </button>
        </div>
      </div>

      {/* Interactive Store Preview Modal (Retained fallback for toggle preview button) */}
      {isPreviewOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsPreviewOpen(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Storefront Live Preview</h3>
              <button className={styles.modalCloseBtn} onClick={() => setIsPreviewOpen(false)}>
                <i className="ph ph-x"></i>
              </button>
            </div>
            <div className={styles.modalBody}>
              <StoreProfileMockup 
                storeName={storeName}
                storeSlug={storeSlug}
                storeBio={storeBio}
                websiteUrl={websiteUrl}
                supportEmail={supportEmail}
                supportPhone={supportPhone}
                county={county}
                bannerPreviewUrl={bannerPreviewUrl}
                logoPreviewUrl={logoPreviewUrl}
                socialLinks={socialLinks}
                shippingPolicy={shippingPolicy}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
