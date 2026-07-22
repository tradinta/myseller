'use client';

import React, { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import styles from './StoreSettingsTab.module.css';

interface StoreSettingsTabProps {
  currentOrg: {
    id: string;
    name: string;
    slug: string;
  };
  details: {
    id: string;
    name: string;
    slug: string;
    owner: {
      name: string;
      email: string;
    } | null;
  };
}

export default function StoreSettingsTab({ currentOrg, details }: StoreSettingsTabProps) {
  const [isActionPending, setIsActionPending] = useState(false);

  // Discovery engine & privacy controls state
  const [searchIndexing, setSearchIndexing] = useState(true);
  const [broadcastSales, setBroadcastSales] = useState(true);
  const [liveTraffic, setLiveTraffic] = useState(false);
  const [unverifiedRatings, setUnverifiedRatings] = useState(false);

  // Trust badges states
  const [madeInKenya, setMadeInKenya] = useState(true);
  const [rapidDispatch, setRapidDispatch] = useState(true);
  const [topRated, setTopRated] = useState(false);

  // Operational controls
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom Alert & Confirm modal state
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type?: 'info' | 'danger' | 'warning' | 'success';
    confirmLabel?: string;
    onConfirm?: () => void;
  }>({ isOpen: false, title: '', message: '' });

  // Transfer Modal state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferEmailInput, setTransferEmailInput] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Handle Discard state changes
  const handleDiscard = () => {
    setSearchIndexing(true);
    setBroadcastSales(true);
    setLiveTraffic(false);
    setUnverifiedRatings(false);
    setMadeInKenya(true);
    setRapidDispatch(true);
    setTopRated(false);
    setMaintenanceMode(false);
    showToast("Settings reset to defaults.");
  };

  // Handle Save State simulation
  const handleSaveState = () => {
    showToast("Storefront settings configuration saved successfully.");
  };

  // Trigger transfer ownership flow
  const handleTransfer = () => {
    setTransferEmailInput('');
    setIsTransferModalOpen(true);
  };

  const handleConfirmTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferEmailInput.trim()) return;
    setIsTransferModalOpen(false);
    showToast(`Transfer request sent to ${transferEmailInput.trim()}.`);
  };

  const handleLeaveStore = () => {
    setModalConfig({
      isOpen: true,
      title: "Leave Storefront",
      message: "Are you sure you want to leave this storefront? You will lose access to all store management tools.",
      type: "danger",
      confirmLabel: "Leave Storefront",
      onConfirm: async () => {
        try {
          setIsActionPending(true);
          await authClient.organization.leave({
            organizationId: currentOrg?.id || ''
          });
          window.location.href = '/';
        } catch (err: any) {
          console.error(err);
          showToast(err.message || "Failed to leave the storefront.");
        } finally {
          setIsActionPending(false);
        }
      }
    });
  };

  const handleDeleteStore = () => {
    setModalConfig({
      isOpen: true,
      title: "Deactivate Storefront",
      message: "Are you sure you want to permanently deactivate this storefront? This action cannot be undone and you will lose all catalog control.",
      type: "danger",
      confirmLabel: "Permanently Deactivate",
      onConfirm: async () => {
        try {
          setIsActionPending(true);
          await authClient.organization.delete({
            organizationId: currentOrg?.id || ''
          });
          window.location.href = '/';
        } catch (err: any) {
          console.error(err);
          showToast(err.message || "Failed to delete the storefront.");
        } finally {
          setIsActionPending(false);
        }
      }
    });
  };

  // Calculate unlocked badges count
  const unlockedCount = (madeInKenya ? 1 : 0) + (rapidDispatch ? 1 : 0) + (topRated ? 1 : 0) + 1; // plus 1 for Eco-verified status locked base placeholder count simulation matching 3 of 8 default

  return (
    <div className={`${styles.settingsWrapper} animate-[fadeIn_0.3s_ease-out]`}>
      
      {/* Title Header with Save controls */}
      <div className={styles.settingsHeader}>
        <div className={styles.settingsTitleBlock}>
          <h1>Storefront Settings</h1>
          <p>Configure privacy parameters, public badging, and operational lifecycle controls.</p>
        </div>
        <div className={styles.settingsActionHeader}>
          <button 
            type="button"
            onClick={handleDiscard}
            className={styles.btnDiscard}
          >
            Discard
          </button>
          <button 
            type="button"
            onClick={handleSaveState}
            className={styles.btnSaveState}
          >
            <i className="ph ph-floppy-disk mr-1.5 text-sm"></i> Save State
          </button>
        </div>
      </div>

      {/* Section 1: Privacy & Discovery Engine */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>
            <i className="ph ph-eye-slash mr-2 text-ink-muted"></i> Privacy & Discovery Engine
          </h2>
        </div>
        <div className={styles.cardBody}>
          
          {/* Toggle: Search Engine Indexing */}
          <div className={styles.toggleRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.toggleTitle}>
                Search Engine Indexing
                <span className={styles.recommendBadge}>Recommended</span>
              </span>
              <span className={styles.toggleSubtitle}>Allow Google, Bing, and other search engines to index your public storefront and products.</span>
            </div>
            <label className={styles.customToggle}>
              <input 
                type="checkbox" 
                checked={searchIndexing}
                onChange={(e) => setSearchIndexing(e.target.checked)}
                className={styles.toggleInput}
              />
              <div className={styles.toggleLabelBg}></div>
            </label>
          </div>

          {/* Toggle: Broadcast Sales */}
          <div className={styles.toggleRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.toggleTitle}>Broadcast Lifetime Sales Volume</span>
              <span className={styles.toggleSubtitle}>Display the total number of successful transactions on your public storefront to build buyer trust.</span>
            </div>
            <label className={styles.customToggle}>
              <input 
                type="checkbox" 
                checked={broadcastSales}
                onChange={(e) => setBroadcastSales(e.target.checked)}
                className={styles.toggleInput}
              />
              <div className={styles.toggleLabelBg}></div>
            </label>
          </div>

          {/* Toggle: Live Traffic */}
          <div className={styles.toggleRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.toggleTitle}>Live Traffic Counters</span>
              <span className={styles.toggleSubtitle}>Show realtime visitor metrics on product pages (e.g., "14 people are viewing this right now").</span>
            </div>
            <label className={styles.customToggle}>
              <input 
                type="checkbox" 
                checked={liveTraffic}
                onChange={(e) => setLiveTraffic(e.target.checked)}
                className={styles.toggleInput}
              />
              <div className={styles.toggleLabelBg}></div>
            </label>
          </div>

          {/* Toggle: Unverified Ratings */}
          <div className={styles.toggleRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.toggleTitle}>Accept Unverified Buyer Ratings</span>
              <span className={styles.toggleSubtitle}>Allow users who haven't completed a transaction through myseller to leave reviews. (Not recommended).</span>
            </div>
            <label className={styles.customToggle}>
              <input 
                type="checkbox" 
                checked={unverifiedRatings}
                onChange={(e) => setUnverifiedRatings(e.target.checked)}
                className={styles.toggleInput}
              />
              <div className={styles.toggleLabelBg}></div>
            </label>
          </div>

        </div>
      </div>

      {/* Section 2: Trust Badges (The Trophy Case) */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>
            <i className="ph ph-medal mr-2 text-ink-muted"></i> The Trophy Case
          </h2>
          <span className={styles.cardCounter}>{unlockedCount} of 8 Unlocked</span>
        </div>
        <div className={styles.cardBody} style={{ padding: '1.25rem' }}>
          <p className={styles.cardBodyText}>
            Badges are awarded automatically based on your operational performance, sales volume, and geographical verification. Toggle which active badges appear on your public storefront.
          </p>

          <div className={styles.trophyGrid}>
            
            {/* Trophy 1: Made in Kenya (Active) */}
            <div className={`${styles.trophyCard} ${madeInKenya ? styles.trophyCardActive : ''}`}>
              <div className={styles.trophyLeft}>
                <div className={`${styles.trophyIconContainer} ${madeInKenya ? styles.trophyIconContainerGreen : ''}`}>
                  <i className="ph-fill ph-map-pin text-2xl"></i>
                </div>
                <div className={styles.trophyDetails}>
                  <div className={styles.trophyTitleRow}>
                    <span className={styles.trophyTitle}>Made in Kenya</span>
                    {madeInKenya && <i className={`ph-fill ph-check-circle ${styles.trophyVerifyIcon}`} title="Verified"></i>}
                  </div>
                  <span className={styles.trophyDesc}>Verified local artisan or manufacturer operating within Kenyan borders.</span>
                </div>
              </div>
              <label className={styles.customToggle} style={{ marginTop: '0.125rem' }}>
                <input 
                  type="checkbox" 
                  checked={madeInKenya}
                  onChange={(e) => setMadeInKenya(e.target.checked)}
                  className={styles.toggleInput}
                />
                <div className={styles.toggleLabelBg} style={{ width: '1.75rem', height: '1rem' }} />
              </label>
            </div>

            {/* Trophy 2: Rapid Dispatch (Active) */}
            <div className={`${styles.trophyCard} ${rapidDispatch ? styles.trophyCardActive : ''}`}>
              <div className={styles.trophyLeft}>
                <div className={`${styles.trophyIconContainer} ${rapidDispatch ? styles.trophyIconContainerAmber : ''}`}>
                  <i className="ph-fill ph-lightning text-2xl"></i>
                </div>
                <div className={styles.trophyDetails}>
                  <div className={styles.trophyTitleRow}>
                    <span className={styles.trophyTitle}>Rapid Dispatch</span>
                    {rapidDispatch && <i className={`ph-fill ph-check-circle ${styles.trophyVerifyIcon}`} title="Earned"></i>}
                  </div>
                  <span className={styles.trophyDesc}>Maintains a 95%+ rate of shipping orders within 24 hours.</span>
                </div>
              </div>
              <label className={styles.customToggle} style={{ marginTop: '0.125rem' }}>
                <input 
                  type="checkbox" 
                  checked={rapidDispatch}
                  onChange={(e) => setRapidDispatch(e.target.checked)}
                  className={styles.toggleInput}
                />
                <div className={styles.toggleLabelBg} style={{ width: '1.75rem', height: '1rem' }} />
              </label>
            </div>

            {/* Trophy 3: Top Rated Studio */}
            <div className={`${styles.trophyCard} ${topRated ? styles.trophyCardActive : ''}`}>
              <div className={styles.trophyLeft} style={{ opacity: topRated ? 1 : 0.7 }}>
                <div className={`${styles.trophyIconContainer} ${topRated ? styles.trophyIconContainerPurple : ''}`}>
                  <i className="ph-fill ph-star text-2xl"></i>
                </div>
                <div className={styles.trophyDetails}>
                  <div className={styles.trophyTitleRow}>
                    <span className={styles.trophyTitle}>Top Rated Studio</span>
                    {topRated && <i className={`ph-fill ph-check-circle ${styles.trophyVerifyIcon}`} title="Earned"></i>}
                  </div>
                  <span className={styles.trophyDesc}>Maintains an average review score of 4.9 or higher.</span>
                </div>
              </div>
              <label className={styles.customToggle} style={{ marginTop: '0.125rem' }}>
                <input 
                  type="checkbox" 
                  checked={topRated}
                  onChange={(e) => setTopRated(e.target.checked)}
                  className={styles.toggleInput}
                />
                <div className={styles.toggleLabelBg} style={{ width: '1.75rem', height: '1rem' }} />
              </label>
            </div>

            {/* Trophy 4: Eco-Verified (Locked) */}
            <div className={`${styles.trophyCard} ${styles.trophyCardLocked}`}>
              <div className={styles.trophyLeft}>
                <div className={`${styles.trophyIconContainer} ${styles.trophyIconContainerGray}`}>
                  <i className="ph-fill ph-leaf text-2xl"></i>
                </div>
                <div className={styles.trophyDetails}>
                  <div className={styles.trophyTitleRow}>
                    <span className={styles.trophyTitle}>Eco-Verified</span>
                    <i className={`ph-fill ph-lock-key ${styles.trophyLockIcon}`} title="Locked"></i>
                  </div>
                  <span className={styles.trophyDesc}>Requires an approved external carbon audit to unlock.</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Section 3: Operational Lifecycle (Danger Zone) */}
      <div className={`${styles.card} ${styles.dangerCard}`}>
        <div className={styles.dangerHeader}>
          <h2>
            <i className="ph-fill ph-warning mr-2 text-lg"></i> Danger Zone
          </h2>
        </div>
        <div className={styles.dangerBody}>
          
          {/* Toggle: Maintenance Mode */}
          <div className={styles.dangerActionRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.dangerTitle}>Maintenance Mode (Offline)</span>
              <span className={styles.dangerSubtitle}>Temporarily hide your storefront from the public directory. Your data, inventory, and pending orders remain perfectly intact.</span>
            </div>
            <label className={styles.customToggle}>
              <input 
                type="checkbox" 
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className={styles.toggleInput}
              />
              <div className={styles.toggleLabelBg}></div>
            </label>
          </div>

          {/* Action: Transfer Workspace Ownership */}
          <div className={styles.dangerActionRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.dangerTitle}>Transfer Workspace Ownership</span>
              <span className={styles.dangerSubtitle}>Transfer full administrative and financial control of this storefront to another registered team member.</span>
            </div>
            <button 
              type="button"
              onClick={handleTransfer}
              disabled={isActionPending}
              className={styles.dangerBtn}
            >
              Transfer Ownership
            </button>
          </div>

          {/* Action: Relinquish Access */}
          <div className={styles.dangerActionRow}>
            <div className={styles.toggleLabelBlock}>
              <span className={styles.dangerTitle}>Relinquish Access</span>
              <span className={styles.dangerSubtitle}>Remove your account from this storefront workspace. If you are the sole owner, you must transfer ownership first.</span>
            </div>
            <button 
              type="button"
              onClick={handleLeaveStore}
              disabled={isActionPending}
              className={`${styles.dangerBtn} ${styles.dangerBtnOutlineRed}`}
            >
              Leave Workspace
            </button>
          </div>

          {/* Action: Destroy Storefront */}
          <div className={`${styles.dangerActionRow} ${styles.dangerActionRowDestructive}`}>
            <div className={styles.toggleLabelBlock}>
              <span className={`${styles.dangerTitle} ${styles.dangerTitleDestructive}`}>Destroy Storefront</span>
              <span className={`${styles.dangerSubtitle} ${styles.dangerSubtitleDestructive}`}>Permanently delete this shop, obliterating all associated inventory, reviews, and configurations. <strong style={{ fontWeight: 'bold' }}>This action is irreversible.</strong></span>
            </div>
            <button 
              type="button"
              onClick={handleDeleteStore}
              disabled={isActionPending}
              className={`${styles.dangerBtn} ${styles.dangerBtnRed}`}
            >
              <i className="ph ph-trash mr-1.5 text-sm"></i> Delete Store
            </button>
          </div>

        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#121413] border border-[#7A8C74] text-white px-4 py-3 rounded-sm text-[12px] flex items-center gap-2 shadow-lg animate-slideIn">
          <i className="ph ph-check-circle text-[#7A8C74]"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Transfer Ownership Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#121413] border border-gray-800 rounded-sm p-6 max-w-md w-full shadow-2xl animate-scaleIn">
            <h3 className="text-sm font-bold text-amber-500 mb-2 flex items-center gap-2">
              <i className="ph-fill ph-crown"></i> Transfer Storefront Ownership
            </h3>
            <p className="text-[12px] text-gray-400 leading-relaxed mb-4">
              Enter the registered email address of the team member you want to transfer full ownership to.
            </p>
            <form onSubmit={handleConfirmTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-300 uppercase tracking-wider mb-1">
                  Teammate Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="teammate@example.com"
                  value={transferEmailInput}
                  onChange={(e) => setTransferEmailInput(e.target.value)}
                  className="w-full bg-[#1A1D1B] border border-gray-800 rounded-sm px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-sm transition-colors cursor-pointer"
                >
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Action Confirm Modal */}
      {modalConfig.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#121413] border border-gray-800 rounded-sm p-6 max-w-md w-full shadow-2xl animate-scaleIn">
            <h3 className={`text-sm font-bold mb-2 flex items-center gap-2 ${
              modalConfig.type === 'danger' ? 'text-red-500' : 'text-white'
            }`}>
              <i className={`ph-fill ${modalConfig.type === 'danger' ? 'ph-warning' : 'ph-info'}`}></i>
              {modalConfig.title}
            </h3>
            <p className="text-[12px] text-gray-300 leading-relaxed mb-6">
              {modalConfig.message}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
                className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-sm transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = modalConfig.onConfirm;
                  setModalConfig(prev => ({ ...prev, isOpen: false }));
                  if (fn) fn();
                }}
                className={`px-4 py-1.5 text-white text-xs font-bold rounded-sm transition-colors cursor-pointer ${
                  modalConfig.type === 'danger' ? 'bg-red-600 hover:bg-red-500' : 'bg-[#7A8C74] hover:bg-[#8B9D85]'
                }`}
              >
                {modalConfig.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
