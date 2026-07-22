import React, { useState } from 'react';
import s from '../sophia.module.css';

export interface ChatSession {
  sessionId: string;
  title: string;
  timestamp: string;
  messages: any[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onDeleteSession?: (sessionId: string) => void;
}

export default function HistoryDrawer({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession
}: Props) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filteredSessions = sessions.filter(sess =>
    sess.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={s.drawerOverlay} onClick={onClose}>
      <div className={s.drawerContent} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={s.drawerHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-clock-counter-clockwise" style={{ color: 'var(--brand-500)', fontSize: 18 }} />
            <h2 className={s.drawerTitle}>Chat History</h2>
          </div>
          <button onClick={onClose} className={s.drawerCloseBtn}>
            <i className="ph ph-x" />
          </button>
        </div>

        {/* New Chat Quick Button */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)' }}>
          <button onClick={() => { onNewChat(); onClose(); }} className={s.btnNewChatFull}>
            <i className="ph ph-plus" />
            <span>Start New Chat</span>
          </button>
        </div>

        {/* Search Input */}
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-color)' }}>
          <div className={s.searchWrap}>
            <i className="ph ph-magnifying-glass" style={{ color: 'var(--text-muted)', fontSize: 13 }} />
            <input
              type="text"
              placeholder="Search previous chats..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className={s.searchInput}
            />
          </div>
        </div>

        {/* Sessions List */}
        <div className={s.drawerList}>
          {filteredSessions.length === 0 ? (
            <div className={s.emptyHistory}>
              <i className="ph ph-chat-teardrop-text" style={{ fontSize: 24, color: 'var(--text-muted)' }} />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '6px 0 0 0' }}>No chat sessions found</p>
            </div>
          ) : (
            filteredSessions.map(sess => {
              const isActive = sess.sessionId === activeSessionId;
              return (
                <div
                  key={sess.sessionId}
                  onClick={() => { onSelectSession(sess.sessionId); onClose(); }}
                  className={`${s.sessionCard} ${isActive ? s.sessionCardActive : ''}`}
                >
                  <div className={s.sessionMain}>
                    <div className={s.sessionTitle}>{sess.title}</div>
                    <div className={s.sessionMeta}>
                      <span>{sess.timestamp}</span>
                      <span>•</span>
                      <span>{sess.messages.length} messages</span>
                    </div>
                  </div>
                  {onDeleteSession && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        onDeleteSession(sess.sessionId);
                      }}
                      className={s.deleteSessBtn}
                      title="Delete chat session"
                    >
                      <i className="ph ph-trash" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
