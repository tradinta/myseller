import React from 'react';
import Link from 'next/link';
import s from '../sophia.module.css';

interface Props {
  show: boolean;
  onClose: () => void;
}

export default function UpgradeModal({ show, onClose }: Props) {
  if (!show) return null;

  return (
    <div className={s.modalOverlay}>
      <div className={s.modalCard}>
        <div className={s.modalHeader}>
          <div className={s.modalHeaderLeft}>
            <div className={s.modalIcon}>
              <i className="ph-fill ph-clock-counter-clockwise" />
            </div>
            <div>
              <h3 className={s.modalTitle}>Chat History</h3>
              <span className={s.modalSubtitle}>Paid plans only</span>
            </div>
          </div>
          <button className={s.modalCloseBtn} onClick={onClose}>
            <i className="ph-bold ph-x" />
          </button>
        </div>

        <p className={s.modalDesc}>
          Enable persistent context memory for Sophia. When active, Sophia preserves
          previous conversation context across all sessions for each team member independently.
        </p>

        <div className={s.modalFeatures}>
          <div className={s.modalFeatureRow}>
            <i className="ph-bold ph-check" />
            <span><strong>Persistent Chat History</strong> — Each team member gets their own isolated workspace.</span>
          </div>
          <div className={s.modalFeatureRow}>
            <i className="ph-bold ph-check" />
            <span><strong>Context Recall</strong> — References past orders, messages, reviews, and logs.</span>
          </div>
          <div className={s.modalFeatureRow}>
            <i className="ph-bold ph-check" />
            <span><strong>Extended Context</strong> — Larger conversation windows for complex operations.</span>
          </div>
        </div>

        <div className={s.modalActions}>
          <button className={s.modalCancelBtn} onClick={onClose}>
            Close
          </button>
          <Link href="/store/billing" className={s.modalActionBtn} onClick={onClose}>
            View Store Plans
          </Link>
        </div>
      </div>
    </div>
  );
}
