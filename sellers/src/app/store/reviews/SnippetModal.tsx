'use client';

import React, { useState } from 'react';

interface SnippetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string, content: string) => Promise<void>;
}

export function SnippetModal({ isOpen, onClose, onSave }: SnippetModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setIsSaving(true);
    try {
      await onSave(title, content);
      setTitle('');
      setContent('');
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151716] border border-gray-200 dark:border-dark-border rounded-sm w-full max-w-md p-6 shadow-xl text-left">
        <h3 className="text-sm font-bold text-ink-dark dark:text-gray-100 mb-4 flex items-center">
          <i className="ph ph-plus-circle mr-2 text-[#7A8C74]"></i> Create New Quick Reply Snippet
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1">Snippet Title (e.g. "Damage Refund")</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-[#7A8C74]"
              placeholder="Write a clear title..."
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1">Snippet Content</label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={e => setContent(e.target.value)}
              className="w-full px-3 py-2 bg-surface-bg dark:bg-[#121413] border border-gray-200 dark:border-dark-border rounded-xs text-[12px] text-ink-dark dark:text-gray-200 focus:outline-none focus:border-[#7A8C74] resize-none"
              placeholder="Write content here. Tip: Use {{name}} for buyer name."
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xs text-[11px] font-semibold border border-gray-200 dark:border-dark-border text-ink-dark dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-1.5 rounded-xs text-[11px] font-semibold bg-[#7A8C74] hover:bg-[#62735C] text-white transition-colors disabled:opacity-55"
            >
              {isSaving ? 'Saving...' : 'Save Snippet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
