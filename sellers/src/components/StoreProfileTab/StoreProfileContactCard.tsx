'use client';

import React from 'react';
import styles from './StoreProfileTab.module.css';

interface SocialLink {
  platform: string;
  username: string;
}

interface StoreProfileContactCardProps {
  supportEmail: string;
  setSupportEmail: (val: string) => void;
  supportPhone: string;
  setSupportPhone: (val: string) => void;
  websiteUrl: string;
  setWebsiteUrl: (val: string) => void;
  socialLinks: SocialLink[];
  setSocialLinks: React.Dispatch<React.SetStateAction<SocialLink[]>>;
  isEditing: boolean;
  onToggleEdit: () => void;
  onDoneEditing: () => void;
}

export default function StoreProfileContactCard({
  supportEmail,
  setSupportEmail,
  supportPhone,
  setSupportPhone,
  websiteUrl,
  setWebsiteUrl,
  socialLinks,
  setSocialLinks,
  isEditing,
  onToggleEdit,
  onDoneEditing,
}: StoreProfileContactCardProps) {
  
  const addSocialLink = () => {
    setSocialLinks(prev => [...prev, { platform: 'Instagram', username: '' }]);
  };

  const removeSocialLink = (index: number) => {
    setSocialLinks(prev => prev.filter((_, i) => i !== index));
  };

  const updateSocialLink = (index: number, field: 'platform' | 'username', value: string) => {
    setSocialLinks(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  return (
    <section 
      id="card-contact" 
      className={styles.glassCard}
    >
      <div className={styles.cardHeader}>
        <h2 className={styles.cardHeaderTitle}>
          <i className="ph ph-address-book mr-2 text-gray-500"></i> Public Contact & Links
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

      {/* CONTACT: READ-ONLY VIEW */}
      {!isEditing ? (
        <div className="p-5 block">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Direct Contact details */}
            <div>
              <span className={styles.fieldLabel} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>Direct Lines</span>
              <div className="flex flex-col space-y-3 mt-3">
                <div className="flex items-center space-x-3 text-[13px] group">
                  <div className="w-6 h-6 rounded-xs bg-brand-50 dark:bg-[#121413] border border-gray-200 dark:border-[#282D29] flex items-center justify-center text-gray-500">
                    <i className="ph ph-envelope-simple"></i>
                  </div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{supportEmail || 'No support email set.'}</span>
                </div>
                <div className="flex items-center space-x-3 text-[13px] group">
                  <div className="w-6 h-6 rounded-xs bg-brand-50 dark:bg-[#121413] border border-gray-200 dark:border-[#282D29] flex items-center justify-center text-gray-500">
                    <i className="ph ph-phone"></i>
                  </div>
                  <span className="font-mono text-gray-700 dark:text-gray-300">{supportPhone || 'No support phone set.'}</span>
                </div>
                {websiteUrl && (
                  <div className="flex items-center space-x-3 text-[13px] group">
                    <div className="w-6 h-6 rounded-xs bg-brand-50 dark:bg-[#121413] border border-gray-200 dark:border-[#282D29] flex items-center justify-center text-gray-500">
                      <i className="ph ph-globe"></i>
                    </div>
                    <a 
                      href={websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-medium text-[#7A8C74] hover:underline"
                    >
                      {websiteUrl.replace(/^https?:\/\//i, '')}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Socials connections */}
            <div>
              <span className={styles.fieldLabel} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem' }}>Social Presence</span>
              <div className="flex flex-wrap gap-2 mt-3">
                {socialLinks.filter(s => s.username).map((s, idx) => {
                  const platform = s.platform.toLowerCase();
                  let iconClass = "ph-fill ph-instagram-logo text-pink-500";
                  if (platform === 'tiktok') iconClass = "ph-fill ph-tiktok-logo text-gray-500 dark:text-gray-300";
                  else if (platform === 'x') iconClass = "ph ph-twitter-logo text-blue-400";
                  else if (platform === 'youtube') iconClass = "ph-fill ph-youtube-logo text-red-500";

                  return (
                    <div 
                      key={idx} 
                      className="flex items-center space-x-1.5 bg-brand-50 dark:bg-[#121413] border border-gray-200 dark:border-[#282D29] px-2.5 py-1.5 rounded-sm"
                    >
                      <i className={`${iconClass} text-sm`}></i>
                      <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">@{s.username}</span>
                    </div>
                  );
                })}
                {socialLinks.filter(s => s.username).length === 0 && (
                  <span className="text-[12px] text-gray-400 italic">No social links connected yet.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* CONTACT: EDIT MODE */
        <div className="p-5 space-y-6 animate-[fadeIn_0.2s_ease-out]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            
            <div className="flex flex-col space-y-1.5 md:col-span-2">
              <label className={styles.fieldLabel}>External Website</label>
              <div className="relative w-full md:w-1/2">
                <i className="ph ph-globe absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-base"></i>
                <input 
                  type="url" 
                  placeholder="https://yourstore.com"
                  value={websiteUrl} 
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className={`${styles.inputField} pl-10`}
                />
              </div>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className={styles.fieldLabel}>Support Email</label>
              <div className="relative">
                <i className="ph ph-envelope-simple absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-base"></i>
                <input 
                  type="email" 
                  value={supportEmail} 
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className={`${styles.inputField} pl-10`}
                />
              </div>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className={styles.fieldLabel}>Support Phone</label>
              <div className="relative">
                <i className="ph ph-phone absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-base"></i>
                <input 
                  type="text" 
                  value={supportPhone} 
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className={`${styles.inputField} pl-10 font-mono`}
                />
              </div>
            </div>

            {/* Social connections list builder */}
            <div className="md:col-span-2 pt-2 border-t border-gray-200 dark:border-[#282D29]/50">
              <label className={styles.fieldLabel} style={{ marginBottom: '0.75rem' }}>Social Connections</label>
              <div className="flex flex-col space-y-3 mb-3">
                {socialLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <div className="relative w-1/3 md:w-1/4 shrink-0">
                      <select 
                        value={link.platform}
                        onChange={(e) => updateSocialLink(idx, 'platform', e.target.value)}
                        className={`${styles.inputField} pl-8 pr-6 cursor-pointer appearance-none font-semibold uppercase tracking-wider text-[10px]`}
                      >
                        <option value="Instagram" className="bg-white dark:bg-[#0F1110]">Instagram</option>
                        <option value="TikTok" className="bg-white dark:bg-[#0F1110]">TikTok</option>
                        <option value="X" className="bg-white dark:bg-[#0F1110]">X / Twitter</option>
                        <option value="YouTube" className="bg-white dark:bg-[#0F1110]">YouTube</option>
                      </select>
                      {link.platform === 'Instagram' && <i className="ph-fill ph-instagram-logo absolute left-2.5 top-1/2 -translate-y-1/2 text-pink-500"></i>}
                      {link.platform === 'TikTok' && <i className="ph-fill ph-tiktok-logo absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300"></i>}
                      {link.platform === 'X' && <i className="ph ph-twitter-logo absolute left-2.5 top-1/2 -translate-y-1/2 text-blue-400"></i>}
                      {link.platform === 'YouTube' && <i className="ph-fill ph-youtube-logo absolute left-2.5 top-1/2 -translate-y-1/2 text-red-500"></i>}
                      <i className="ph ph-caret-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none text-xs"></i>
                    </div>
                    <div className={`${styles.slugInputWrapper} flex-1`}>
                      <span className={styles.slugInputPrefix}>
                        @
                      </span>
                      <input 
                        type="text" 
                        value={link.username} 
                        onChange={(e) => updateSocialLink(idx, 'username', e.target.value.replace(/[^a-zA-Z0-9_.]/g, ''))}
                        className={`${styles.inputField} ${styles.slugInput}`}
                        placeholder="username"
                      />
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removeSocialLink(idx)}
                      className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors shrink-0"
                    >
                      <i className="ph ph-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
              <button 
                type="button" 
                onClick={addSocialLink} 
                className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center hover:text-[#7A8C74] transition-colors btn-press cursor-pointer"
              >
                <i className="ph ph-plus mr-1"></i> Add Connection
              </button>
            </div>

          </div>

          <div className="flex justify-end pt-4 mt-4 border-t border-gray-200 dark:border-[#282D29]">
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
