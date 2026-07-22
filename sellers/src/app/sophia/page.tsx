'use client';

import React, { useState, useRef, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { logActivity } from '@/lib/audit-logger';
import s from './sophia.module.css';

import SophiaHeader from './components/SophiaHeader';
import ChatComposer from './components/ChatComposer';
import WidgetCards from './components/WidgetCards';
import UpgradeModal from './components/UpgradeModal';
import HistoryDrawer, { ChatSession } from './components/HistoryDrawer';
import { formatText } from './components/formatText';

interface Message {
  id?: string;
  sender: 'sophia' | 'user';
  text: string;
  timestamp: string;
  imageUrls?: string[];
  statusText?: string;
  widget?: {
    type: string;
    [key: string]: any;
  } | null;
}

const getGreetingMessage = (userName?: string | null, orgName?: string | null): Message => {
  const name = userName ? userName.trim().split(' ')[0] : 'there';
  const store = orgName ? orgName.trim() : 'your store';
  return {
    id: `greeting-${Date.now()}`,
    sender: 'sophia',
    text: `Hello **${name}**! Welcome to **${store}**. How can I assist you with your store today?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
};

export default function SophiaPage() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const { data: session } = authClient.useSession();

  const [activeSessionId, setActiveSessionId] = useState<string>(() => `sess_${Date.now()}`);
  const [messages, setMessages] = useState<Message[]>([]);
  const [savedSessions, setSavedSessions] = useState<ChatSession[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [poTransmitted, setPoTransmitted] = useState<string | null>(null);

  const [isPaidPlan, setIsPaidPlan] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Initialize greeting on mount or user/org load
  useEffect(() => {
    const greeting = getGreetingMessage(session?.user?.name, activeOrg?.name);
    setMessages([greeting]);
  }, [session?.user?.name, activeOrg?.name]);

  // Load saved sessions from localStorage on org load
  useEffect(() => {
    if (!activeOrg?.id) return;
    try {
      const stored = localStorage.getItem(`sophia_sessions_${activeOrg.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSavedSessions(parsed);
        }
      }
    } catch { /* ignore */ }
  }, [activeOrg?.id]);

  // Start fresh chat session
  const handleNewChat = () => {
    const newId = `sess_${Date.now()}`;
    setActiveSessionId(newId);
    setMessages([getGreetingMessage(session?.user?.name, activeOrg?.name)]);
  };

  // Select previous chat session
  const handleSelectSession = (sessId: string) => {
    const found = savedSessions.find(s => s.sessionId === sessId);
    if (found) {
      setActiveSessionId(found.sessionId);
      setMessages(found.messages);
    }
  };

  // Delete chat session
  const handleDeleteSession = (sessId: string) => {
    const updated = savedSessions.filter(s => s.sessionId !== sessId);
    setSavedSessions(updated);
    if (activeOrg?.id) {
      localStorage.setItem(`sophia_sessions_${activeOrg.id}`, JSON.stringify(updated));
    }
    if (activeSessionId === sessId) {
      handleNewChat();
    }
  };

  // Save active session into savedSessions list
  const persistSession = (currentMessages: Message[]) => {
    if (currentMessages.length <= 1) return;
    const firstUserMsg = currentMessages.find(m => m.sender === 'user');
    const title = firstUserMsg ? (firstUserMsg.text.length > 38 ? firstUserMsg.text.slice(0, 38) + '...' : firstUserMsg.text) : 'Store Inquiry';
    const timestamp = new Date().toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

    setSavedSessions(prev => {
      const existingIdx = prev.findIndex(s => s.sessionId === activeSessionId);
      const newSessItem: ChatSession = {
        sessionId: activeSessionId,
        title,
        timestamp,
        messages: currentMessages
      };
      let nextList: ChatSession[];
      if (existingIdx >= 0) {
        nextList = [...prev];
        nextList[existingIdx] = newSessItem;
      } else {
        nextList = [newSessItem, ...prev];
      }
      if (activeOrg?.id) {
        localStorage.setItem(`sophia_sessions_${activeOrg.id}`, JSON.stringify(nextList));
      }
      return nextList;
    });
  };

  // ─── Scroll to bottom on new messages ───
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isTyping, isStreaming]);

  // ─── Send message ───
  const handleSend = async (customMessage?: string, attachedImages?: string[]) => {
    const textToSend = customMessage || inputVal;
    const imagesToAttach = attachedImages || [];

    if ((!textToSend.trim() && imagesToAttach.length === 0) || isStreaming) return;

    let promptForBackend = textToSend.trim();
    if (imagesToAttach.length > 0) {
      const imgLinks = imagesToAttach.map(url => `Product Image URL: ${url}`).join('\n');
      promptForBackend = promptForBackend
        ? `${promptForBackend}\n\n[Uploaded Cloudflare Image Links]\n${imgLinks}`
        : `Uploaded product image:\n${imgLinks}`;
    }

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      imageUrls: imagesToAttach.length > 0 ? imagesToAttach : undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    persistSession(newMessages);

    if (!customMessage) setInputVal('');
    setIsTyping(true);
    setIsStreaming(true);

    try {
      const res = await fetch('/api/sophia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptForBackend,
          orgId: activeOrg?.id,
          userId: session?.user?.id,
          sessionId: activeSessionId,
          history: messages.map(m => ({ sender: m.sender, text: m.text })).slice(-10)
        })
      });

      setIsTyping(false);
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        const detailMsg = errJson?.error || "Failed to process conversation session";
        throw new Error(detailMsg);
      }

      let currentSophiaMsgId = `sophia-${Date.now()}`;
      setMessages(prev => [...prev, {
        id: currentSophiaMsgId,
        sender: 'sophia',
        text: '',
        statusText: 'Sophia is thinking...',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        widget: null
      }]);

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let activeWidget: any = null;

      while (reader) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.trim().startsWith('data: ')) {
            try {
              const parsed = JSON.parse(line.trim().slice(6));

              if (parsed.type === 'split') {
                currentSophiaMsgId = `sophia-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
                accumulatedText = '';
                setMessages(prev => [...prev, {
                  id: currentSophiaMsgId,
                  sender: 'sophia',
                  text: '',
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  widget: null
                }]);
              } else if (parsed.type === 'content') {
                accumulatedText += parsed.content;
                setMessages(prev => prev.map(m => m.id === currentSophiaMsgId ? { ...m, text: accumulatedText, statusText: undefined } : m));
              } else if (parsed.type === 'status') {
                setMessages(prev => prev.map(m => m.id === currentSophiaMsgId ? { ...m, statusText: parsed.status } : m));
              } else if (parsed.type === 'widget') {
                activeWidget = parsed.widget;
                setMessages(prev => prev.map(m => m.id === currentSophiaMsgId ? { ...m, widget: activeWidget } : m));
              }
            } catch { /* skip malformed */ }
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        sender: 'sophia',
        text: `I encountered an issue: **${err.message || 'Failed to process conversation session'}**. Please try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsStreaming(false);
    }
  };

  // ─── Transmit PO ───
  const transmitPO = async (poNumber: string, supplier: string, itemName: string, total: number) => {
    try {
      setPoTransmitted(poNumber);
      await logActivity(`Transmitted Purchase Order ${poNumber} to ${supplier} for ${itemName} (Total: Kes ${total.toLocaleString()})`, 'success', 'ph-paper-plane-tilt');
      setMessages(prev => [...prev, {
        id: `po-confirm-${Date.now()}`,
        sender: 'sophia',
        text: `Purchase Order **${poNumber}** has been transmitted to **${supplier}**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      console.error(err);
    }
  };

  // ─── Render ───
  return (
    <div className={s.container}>
      <SophiaHeader
        isLoadingHistory={isLoadingHistory}
        isPaidPlan={isPaidPlan}
        onNewChat={handleNewChat}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onUpgradeClick={() => setShowUpgradeModal(true)}
      />

      {/* Chat Feed */}
      <div ref={chatContainerRef} className={s.chatFeed}>
        <div className={s.chatInner}>
          <div className={s.dateBadge}>
            <span className={s.dateBadgeText}>Today</span>
          </div>

          {messages.map((m, idx) => (
            <div key={idx} className={m.sender === 'user' ? s.msgRowUser : s.msgRowSophia}>
              {m.sender === 'sophia' && (
                <div className={s.avatar}>
                  <i className="ph-fill ph-sparkle" />
                </div>
              )}

              <div className={m.sender === 'user' ? s.msgBodyUser : s.msgBodySophia}>
                {m.imageUrls && m.imageUrls.length > 0 && (
                  <div className={s.attachedGrid}>
                    {m.imageUrls.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" title="View image">
                        <img src={url} alt="Attached product image" className={s.attachedImg} />
                      </a>
                    ))}
                  </div>
                )}

                {m.text && (
                  <div className={m.sender === 'user' ? s.bubbleUser : s.bubbleSophia}>
                    {formatText(m.text)}
                  </div>
                )}

                {m.statusText && (
                  <div className={s.statusText}>{m.statusText}</div>
                )}

                <WidgetCards
                  widget={m.widget}
                  isStreaming={isStreaming}
                  poTransmitted={poTransmitted}
                  onSend={handleSend}
                  onTransmitPO={transmitPO}
                />

                <span className={s.timestamp}>{m.timestamp}</span>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className={s.typingRow}>
              <div className={s.avatar}>
                <i className="ph-fill ph-sparkle" />
              </div>
              <div className={s.typingBubble}>
                <span className={s.typingDot} />
                <span className={s.typingDot} />
                <span className={s.typingDot} />
              </div>
            </div>
          )}

          <div className={s.spacer} />
        </div>
      </div>

      <ChatComposer
        inputVal={inputVal}
        setInputVal={setInputVal}
        isStreaming={isStreaming}
        onSend={handleSend}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={savedSessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
      />

      <UpgradeModal
        show={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
      />
    </div>
  );
}
