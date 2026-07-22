import React from 'react';
import s from '../sophia.module.css';

interface Props {
  isLoadingHistory: boolean;
  isPaidPlan: boolean;
  onNewChat: () => void;
  onOpenHistory: () => void;
  onUpgradeClick: () => void;
}

export default function SophiaHeader({
  isLoadingHistory,
  isPaidPlan,
  onNewChat,
  onOpenHistory,
  onUpgradeClick
}: Props) {
  return (
    <div className={s.header}>
      <div className={s.headerLeft}>
        <div className={s.headerIcon}>S</div>
        <div>
          <h1 className={s.headerTitle}>Sophia</h1>
          <p className={s.headerSub}>AI-powered store assistant</p>
        </div>
      </div>

      <div className={s.headerRight}>
        <button className={s.newChatHeaderBtn} onClick={onNewChat} title="Start fresh conversation session">
          <i className="ph ph-plus" style={{ fontSize: 13 }} />
          <span>New Chat</span>
        </button>

        <button className={s.historyHeaderBtn} onClick={onOpenHistory} title="View previous chat sessions">
          <i className="ph ph-clock-counter-clockwise" style={{ fontSize: 13 }} />
          <span>History</span>
        </button>
      </div>
    </div>
  );
}
