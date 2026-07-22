'use client';

import React from 'react';

interface DetailsStepProps {
  title: string;
  onTitleChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  brand: string;
  onBrandChange: (val: string) => void;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  newTagInput: string;
  onNewTagInputChange: (val: string) => void;
  showError: boolean;
  onShowErrorChange: (val: boolean) => void;
  direction: 'forward' | 'backward';
  styles: any;
}

export default function DetailsStep({
  title,
  onTitleChange,
  description,
  onDescriptionChange,
  brand,
  onBrandChange,
  tags,
  onTagsChange,
  newTagInput,
  onNewTagInputChange,
  showError,
  onShowErrorChange,
  direction,
  styles
}: DetailsStepProps) {

  const formatText = (style: 'bold' | 'italic' | 'bullet' | 'link') => {
    let formatted = '';
    if (style === 'bold') formatted = `**bold text**`;
    else if (style === 'italic') formatted = `*italic text*`;
    else if (style === 'bullet') formatted = `\n- list item`;
    else if (style === 'link') formatted = `[link description](https://)`;
    onDescriptionChange(description + formatted);
  };

  const addTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = newTagInput.trim();
      if (val && !tags.includes(val)) {
        onTagsChange([...tags, val]);
      }
      onNewTagInputChange('');
    }
  };

  const removeTag = (index: number) => {
    onTagsChange(tags.filter((_, i) => i !== index));
  };

  const getSlug = () => {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || '...';
  };

  return (
    <div className={`animate-${direction === 'forward' ? 'slide-in-right' : 'slide-in-left'} space-y-6`}>
      <div className="mb-2">
        <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Basic Details</h2>
        <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">Provide core identifiers for indexation.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Title & Description */}
        <div className="lg:col-span-7 space-y-5 bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs">
          <div>
            <label className={`${styles.inputLabel} text-[12px] font-semibold text-ink-dark dark:text-gray-200 mb-1.5`}>Product Title *</label>
            <input 
              type="text" 
              placeholder="e.g. Minimalist Cotton T-Shirt" 
              value={title}
              onChange={(e) => {
                onTitleChange(e.target.value);
                if (e.target.value.trim() !== '') onShowErrorChange(false);
              }}
              className={`w-full px-3.5 py-2.5 bg-surface-bg dark:bg-dark-bg border rounded text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted dark:placeholder:text-gray-600 outline-none transition-all font-medium ${
                showError ? 'border-red-500 focus:ring-2 focus:ring-red-500/15' : 'border-gray-200 dark:border-dark-border focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15'
              }`}
            />
            {showError && (
              <p className="text-red-500 text-[11px] font-semibold mt-2 flex items-center">
                <i className="ph-fill ph-warning-circle mr-1 text-sm"></i> Product title is required to continue.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[12px] font-semibold text-ink-dark dark:text-gray-200">Description</label>
              <div className="flex items-center space-x-2">
                <div className="relative w-5 h-5">
                  <svg className="w-full h-full transform -rotate-90">
                     <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" fill="transparent" className="text-gray-100 dark:text-gray-800" />
                     <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" fill="transparent" strokeDasharray="50" strokeDashoffset={50 - (Math.min(description.length / 1000, 1) * 50)} className={`transition-all ${description.length >= 1000 ? 'text-red-500' : 'text-brand-500'}`} />
                  </svg>
                </div>
                <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">{description.length} / 1000</span>
              </div>
            </div>
            
            <div className="border border-gray-200 dark:border-dark-border rounded overflow-hidden flex flex-col focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15 transition-all">
              <div className="bg-[#FAFAFA] dark:bg-[#161917] border-b border-gray-200/80 dark:border-dark-border px-3 py-2 flex space-x-1 shrink-0">
                <button type="button" onClick={() => formatText('bold')} className="p-1.5 hover:bg-gray-200/85 dark:hover:bg-[#202521] rounded text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 transition-colors" title="Bold"><i className="ph-bold ph-text-b"></i></button>
                <button type="button" onClick={() => formatText('italic')} className="p-1.5 hover:bg-gray-200/85 dark:hover:bg-[#202521] rounded text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 transition-colors" title="Italic"><i className="ph-bold ph-text-italic"></i></button>
                <div className="w-px h-4 bg-gray-200 dark:bg-gray-700 mx-1.5 self-center"></div>
                <button type="button" onClick={() => formatText('bullet')} className="p-1.5 hover:bg-gray-200/85 dark:hover:bg-[#202521] rounded text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 transition-colors" title="Bullet List"><i className="ph-bold ph-list-bullets"></i></button>
                <button type="button" onClick={() => formatText('link')} className="p-1.5 hover:bg-gray-200/85 dark:hover:bg-[#202521] rounded text-ink-muted dark:text-gray-400 hover:text-ink-dark dark:hover:text-gray-200 transition-colors" title="Link"><i className="ph-bold ph-link"></i></button>
              </div>
              <textarea 
                rows={6} 
                placeholder="Describe your product specs and benefits..." 
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value.slice(0, 1000))}
                className="w-full px-3.5 py-3 bg-white dark:bg-[#121513] text-[13px] text-ink-dark dark:text-gray-100 placeholder:text-ink-muted dark:placeholder:text-gray-600 resize-none outline-none font-medium"
              ></textarea>
            </div>
          </div>
        </div>

        {/* Right Column: Brand, Tag Builder & SEO */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs space-y-4">
            <div>
              <label className={`${styles.inputLabel} text-[12px] font-semibold text-ink-dark dark:text-gray-200 mb-1.5`}>Brand / Manufacturer</label>
              <input 
                type="text" 
                placeholder="e.g. Nike, Samsung, Generic" 
                value={brand}
                onChange={(e) => onBrandChange(e.target.value)}
                className={`${styles.textInput}`}
              />
            </div>

            <div>
              <label className={`${styles.inputLabel} text-[12px] font-semibold text-ink-dark dark:text-gray-200 mb-1.5`}>Discovery Tags</label>
              <div className="w-full px-2.5 py-2 bg-surface-bg dark:bg-dark-bg border border-gray-250 dark:border-dark-border rounded flex flex-wrap items-center gap-1.5">
                {tags.map((tag, idx) => (
                  <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-gray-200 dark:bg-[#222823] text-ink-dark dark:text-gray-200">
                    {tag}
                    <i className="ph ph-x ml-1 cursor-pointer hover:text-red-500" onClick={() => removeTag(idx)}></i>
                  </span>
                ))}
                <input 
                  type="text" 
                  placeholder={tags.length === 0 ? "Type tag + Enter" : "+ add tag"} 
                  value={newTagInput}
                  onChange={(e) => onNewTagInputChange(e.target.value)}
                  onKeyDown={addTag}
                  className="bg-transparent text-[12px] text-ink-dark dark:text-gray-100 outline-none flex-1 ml-1 min-w-[100px] font-medium"
                />
              </div>
            </div>
          </div>

          <div className="bg-brand-500/5 dark:bg-brand-500/10 p-5 rounded-lg border border-brand-200/40 dark:border-brand-500/20 shadow-xs">
            <h4 className="text-[11.5px] font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider mb-2">Kenya SEO Integration</h4>
            <p className="text-[11px] text-ink-muted dark:text-gray-400 leading-relaxed mb-3">Your catalog page will be optimized for local search engines by default.</p>
            <div className="text-[11px] text-ink-muted dark:text-gray-400">
              Public URL: <span className="text-brand-600 dark:text-brand-450 font-bold break-all">myseller.co.ke/p/{getSlug()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
