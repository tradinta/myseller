import React, { useRef, useState } from 'react';
import s from '../sophia.module.css';

interface Props {
  inputVal: string;
  setInputVal: (v: string) => void;
  isStreaming: boolean;
  onSend: (customMessage?: string, attachedImages?: string[]) => void;
}

export default function ChatComposer({ inputVal, setInputVal, isStreaming, onSend }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (apiUrl.endsWith('/')) apiUrl = apiUrl.slice(0, -1);
    const uploadEndpoint = `${apiUrl.endsWith('/api') ? apiUrl : apiUrl + '/api'}/upload?folder=products`;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch(uploadEndpoint, {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.url) {
            setAttachedImages(prev => [...prev, data.url]);
          }
        } else {
          console.error('Cloudflare R2 image upload failed:', res.statusText);
        }
      }
    } catch (err) {
      console.error('File upload error:', err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setAttachedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = () => {
    if ((!inputVal.trim() && attachedImages.length === 0) || isStreaming || isUploading) return;
    onSend(inputVal, attachedImages);
    setAttachedImages([]);
    setInputVal('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  return (
    <div className={s.composerWrap}>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className={s.composerInner}>
        {/* Quick Actions */}
        <div className={s.quickActions}>
          <button
            disabled={isStreaming || isUploading}
            onClick={() => onSend("Draft replies to resolve customer shipping complaints.")}
            className={s.quickBtnAccent}
          >
            <i className="ph-fill ph-ticket" /> Draft Support Replies
          </button>
          <button
            disabled={isStreaming || isUploading}
            onClick={() => onSend("Show weekly revenue.")}
            className={s.quickBtn}
          >
            <i className="ph-fill ph-chart-line-up" /> Show Weekly Revenue
          </button>
          <button
            disabled={isStreaming || isUploading}
            onClick={() => onSend("Help me draft a promo discount campaign.")}
            className={s.quickBtn}
          >
            <i className="ph-fill ph-megaphone" /> Create Promo Code
          </button>
        </div>

        {/* Input Container */}
        <div className={s.inputBoxContainer}>
          {/* Image Preview Bar */}
          {(attachedImages.length > 0 || isUploading) && (
            <div className={s.attachedBar}>
              {attachedImages.map((url, idx) => (
                <div key={idx} className={s.attachedChip}>
                  <img src={url} alt="Attached product preview" className={s.attachedChipImg} />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className={s.removeChipBtn}
                    title="Remove image"
                  >
                    &times;
                  </button>
                </div>
              ))}
              {isUploading && (
                <div className={s.attachedChip}>
                  <div className={s.uploadingSpinner}>
                    <i className="ph-bold ph-spinner spinner-anim" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Main Text Input Box */}
          <div className={s.inputBox}>
            <button
              type="button"
              disabled={isStreaming || isUploading}
              onClick={() => fileInputRef.current?.click()}
              className={s.inputSideBtn}
              title="Attach product image (Cloudflare R2 Upload)"
            >
              <i className="ph ph-plus-circle" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={inputVal}
              disabled={isStreaming || isUploading}
              onChange={(e) => {
                setInputVal(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              onKeyDown={handleKeyPress}
              placeholder={isStreaming ? "Sophia is responding..." : "Ask Sophia to manage inventory, upload product images, draft emails..."}
              className={s.textarea}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, padding: 4 }}>
              <button disabled={isStreaming} className={s.inputSideBtn} title="Voice">
                <i className="ph ph-microphone" />
              </button>
              <button
                type="button"
                disabled={isStreaming || isUploading || (!inputVal.trim() && attachedImages.length === 0)}
                onClick={handleSend}
                className={s.sendBtn}
              >
                <i className="ph-bold ph-arrow-up" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
