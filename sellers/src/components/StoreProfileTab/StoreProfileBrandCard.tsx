'use client';

import React from 'react';
import styles from './StoreProfileTab.module.css';

const KENYAN_COUNTIES = [
  'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu', 'Garissa', 'Homa Bay',
  'Isiolo', 'Kajiado', 'Kakamega', 'Kericho', 'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii',
  'Kisumu', 'Kitui', 'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
  'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a', 'Nairobi', 'Nakuru', 'Nandi',
  'Nyamira', 'Nyandarua', 'Nyeri', 'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River',
  'Tharaka-Nithi', 'Trans-Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'
];

interface StoreProfileBrandCardProps {
  storeName: string;
  setStoreName: (val: string) => void;
  storeSlug: string;
  setStoreSlug: (val: string) => void;
  storeBio: string;
  setStoreBio: (val: string) => void;
  county: string;
  setCounty: (val: string) => void;
  logoPreviewUrl: string | null;
  bannerPreviewUrl: string;
  isEditing: boolean;
  onToggleEdit: () => void;
  onDoneEditing: () => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBannerUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploadingLogo: boolean;
  isUploadingBanner: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  bannerInputRef: React.RefObject<HTMLInputElement | null>;
  copyStoreLink: () => void;
  onOpenPreview: () => void;
}

export default function StoreProfileBrandCard({
  storeName,
  setStoreName,
  storeSlug,
  setStoreSlug,
  storeBio,
  setStoreBio,
  county,
  setCounty,
  logoPreviewUrl,
  bannerPreviewUrl,
  isEditing,
  onToggleEdit,
  onDoneEditing,
  onLogoUpload,
  onBannerUpload,
  isUploadingLogo,
  isUploadingBanner,
  fileInputRef,
  bannerInputRef,
  copyStoreLink,
  onOpenPreview
}: StoreProfileBrandCardProps) {
  return (
    <section 
      id="card-brand" 
      className={styles.glassCard}
    >
      <div className={styles.cardHeader}>
        <h2 className={styles.cardHeaderTitle}>
          <i className="ph ph-paint-brush mr-2 text-gray-500"></i> Brand & Identity
        </h2>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenPreview}
            className="text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-xs transition-colors btn-press cursor-pointer flex items-center bg-[#7A8C74]/15 border border-[#7A8C74]/35 text-[#7A8C74] hover:bg-[#7A8C74]/25"
          >
            <i className="ph ph-eye mr-1"></i> Preview Store
          </button>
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
      </div>

      {/* BRAND: READ-ONLY VIEW */}
      {!isEditing ? (
        <div className="block">
          {/* Visual Banner backdrop */}
          <div className={styles.bannerBackdrop}>
            <img src={bannerPreviewUrl} alt="Cover Preview" className="w-full h-full object-cover opacity-60" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {!bannerPreviewUrl && <i className="ph ph-image text-gray-600 text-2xl opacity-50"></i>}
            </div>
          </div>
          
          <div className="p-5 flex flex-col md:flex-row gap-6 relative">
            {/* Floating Logo */}
            <div className={styles.floatingLogo}>
              {logoPreviewUrl ? (
                <img src={logoPreviewUrl} alt={storeName} className="w-full h-full object-cover rounded-xs" />
              ) : (
                <div className="w-full h-full bg-[#1A1D1B] rounded-xs flex items-center justify-center text-white font-bold text-lg tracking-tighter uppercase">
                  {storeName.substring(0, 2) || 'ST'}
                </div>
              )}
            </div>
            
            <div className="flex-1 mt-6 md:mt-0 grid grid-cols-1 md:grid-cols-2 gap-y-5 gap-x-8">
              <div className="flex flex-col">
                <span className={styles.fieldLabel}>Store Name</span>
                <span className={styles.fieldValue}>{storeName || 'Rseem electronics'}</span>
              </div>
              <div className="flex flex-col">
                <span className={styles.fieldLabel}>County / Region</span>
                <span className={`${styles.fieldValue} flex items-center`}>
                  <i className="ph ph-map-pin mr-1.5 text-gray-500"></i> {county} County, KE
                </span>
              </div>
              <div className="flex flex-col">
                <span className={styles.fieldLabel}>Web Link Slug</span>
                <span className={styles.slugBadge}>
                  myseller.com/seller/{storeSlug || 'valid'}
                </span>
              </div>
              <div className="flex flex-col col-span-1 md:col-span-2">
                <span className={styles.fieldLabel}>Shop Bio / Headline</span>
                <span className={styles.italicQuote}>
                  "{storeBio || 'Handcrafted authentic items curated with care.'}"
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* BRAND: EDIT MODE */
        <div className="p-5 space-y-6 animate-[fadeIn_0.2s_ease-out]">
          {/* Visual assets selector */}
          <div className={styles.uploadGrid}>
            {/* Logo upload */}
            <div className="flex flex-col space-y-2">
              <label className={styles.fieldLabel}>Brand Logo Asset</label>
              <div 
                onClick={() => !isUploadingLogo && fileInputRef.current?.click()}
                className={`${styles.uploadZone} ${isUploadingLogo ? 'pointer-events-none opacity-60' : ''}`}
              >
                {isUploadingLogo ? (
                  <div className="w-12 h-12 bg-[#1A1D1B] rounded-xs flex items-center justify-center border border-[#282D29] shrink-0">
                    <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : logoPreviewUrl ? (
                  <img src={logoPreviewUrl} alt="Preview" className="w-12 h-12 rounded-xs object-cover border border-[#282D29] shrink-0" />
                ) : (
                  <div className="w-12 h-12 bg-[#1A1D1B] text-white rounded-xs flex items-center justify-center font-bold text-lg shadow-sm border border-[#282D29] shrink-0 uppercase">
                    {storeName.substring(0,2) || 'RS'}
                  </div>
                )}
                <div className="flex flex-col">
                  <span className={styles.uploadTextTitle}>
                    {isUploadingLogo ? (
                      <span className="flex items-center text-brand-600 dark:text-brand-400 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-ping mr-1.5"></span>
                        Uploading logo...
                      </span>
                    ) : (
                      <>
                        <i className="ph ph-upload-simple mr-1"></i> Replace Logo
                      </>
                    )}
                  </span>
                  <span className={styles.uploadTextSub}>
                    {isUploadingLogo ? 'Writing assets, please wait...' : 'Max 2MB. PNG/JPEG. Ratio (1:1).'}
                  </span>
                </div>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/png, image/jpeg" 
                onChange={onLogoUpload}
                disabled={isUploadingLogo}
              />
            </div>

            {/* Banner upload */}
            <div className="flex flex-col space-y-2">
              <label className={styles.fieldLabel}>Cover Banner</label>
              <div 
                onClick={() => !isUploadingBanner && bannerInputRef.current?.click()}
                className={`${styles.uploadZone} ${isUploadingBanner ? 'pointer-events-none opacity-60' : ''}`}
              >
                {isUploadingBanner ? (
                  <div className="w-16 h-12 bg-[#1A1D1B] rounded-xs flex items-center justify-center border border-[#282D29] shrink-0">
                    <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : bannerPreviewUrl ? (
                  <img src={bannerPreviewUrl} alt="Preview" className="w-16 h-12 rounded-xs object-cover border border-[#282D29] shrink-0" />
                ) : (
                  <div className="w-16 h-12 bg-[#1A1D1B] rounded-xs flex items-center justify-center text-gray-500 border border-[#282D29] shrink-0">
                    <i className="ph ph-image text-xl"></i>
                  </div>
                )}
                <div className="flex flex-col">
                  <span className={styles.uploadTextTitle}>
                    {isUploadingBanner ? (
                      <span className="flex items-center text-brand-600 dark:text-brand-400 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-ping mr-1.5"></span>
                        Uploading banner...
                      </span>
                    ) : (
                      <>
                        <i className="ph ph-upload-simple mr-1"></i> Upload Banner
                      </>
                    )}
                  </span>
                  <span className={styles.uploadTextSub}>
                    {isUploadingBanner ? 'Writing assets, please wait...' : 'Max 2MB. Landscape image (16:9).'}
                  </span>
                </div>
              </div>
              <input 
                type="file" 
                ref={bannerInputRef} 
                className="hidden" 
                accept="image/png, image/jpeg" 
                onChange={onBannerUpload}
                disabled={isUploadingBanner}
              />
            </div>
          </div>

          <div className="h-px bg-gray-200 dark:bg-[#282D29] w-full"></div>

          {/* Basic configurations inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col space-y-1.5">
              <label className={styles.fieldLabel}>Store Name</label>
              <input 
                type="text" 
                value={storeName} 
                onChange={(e) => setStoreName(e.target.value)}
                className={styles.inputField}
              />
            </div>
            <div className="flex flex-col space-y-1.5">
              <label className={styles.fieldLabel}>County / Region</label>
              <select 
                value={county} 
                onChange={(e) => setCounty(e.target.value)}
                className={`${styles.inputField} cursor-pointer appearance-none`}
              >
                {KENYAN_COUNTIES.map(c => (
                  <option key={c} value={c} className="bg-white dark:bg-[#0F1110]">{c} County</option>
                ))}
              </select>
            </div>
          </div>

          {/* Web slug link */}
          <div className="flex flex-col space-y-1.5">
            <label className={styles.fieldLabel}>
              <span>Unique Web Link Slug</span>
              <button 
                type="button" 
                onClick={copyStoreLink}
                className="text-[#7A8C74] hover:text-[#62735C] font-semibold text-[11px] cursor-pointer flex items-center"
              >
                <i className="ph ph-copy mr-1"></i> Copy Link
              </button>
            </label>
            <div className={styles.slugInputWrapper}>
              <span className={styles.slugInputPrefix}>
                myseller.com/seller/
              </span>
              <input 
                type="text" 
                value={storeSlug} 
                onChange={(e) => setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                className={`${styles.inputField} ${styles.slugInput}`}
              />
            </div>
          </div>

          {/* Bio details */}
          <div className="flex flex-col space-y-1.5">
            <label className={styles.fieldLabel}>
              <span>Shop Bio / Headline</span>
              <span className="text-[9px] text-gray-500 font-mono normal-case">{storeBio.length} / 160</span>
            </label>
            <textarea 
              rows={2} 
              value={storeBio} 
              onChange={(e) => setStoreBio(e.target.value.substring(0, 160))}
              className={`${styles.inputField} resize-none leading-relaxed`}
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
