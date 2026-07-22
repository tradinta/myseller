'use client';

import React, { useRef } from 'react';

interface MediaItem {
  id: string;
  src: string;
  isMain: boolean;
  isUploading?: boolean;
}

interface MediaStepProps {
  mediaList: MediaItem[];
  onMediaListChange: (list: MediaItem[]) => void;
  direction: 'forward' | 'backward';
}

export default function MediaStep({
  mediaList,
  onMediaListChange,
  direction
}: MediaStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const filesArray = Array.from(files);
      
      // We will upload files sequentially/concurrently and update the mediaList
      let currentList = [...mediaList];
      
      for (const file of filesArray) {
        const tempId = `temp-${Date.now()}-${Math.random()}`;
        
        // Add temporary loading item
        const tempItem = {
          id: tempId,
          src: URL.createObjectURL(file), // client preview
          isMain: currentList.length === 0,
          isUploading: true
        };
        
        currentList = [...currentList, tempItem];
        onMediaListChange(currentList);

        try {
          const formData = new FormData();
          formData.append('file', file);

          const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
          const res = await fetch(`${API_URL}/upload?folder=products`, {
            method: 'POST',
            body: formData,
          });

          if (!res.ok) {
            throw new Error('Upload failed');
          }

          const data = await res.json();
          
          // Replace the preview URL with R2 public url
          currentList = currentList.map(item => 
            item.id === tempId 
              ? { ...item, src: data.url, isUploading: false }
              : item
          );
          onMediaListChange(currentList);
        } catch (err) {
          console.error('Failed to upload image:', err);
          currentList = currentList.filter(item => item.id !== tempId);
          onMediaListChange(currentList);
          alert(`Failed to upload image "${file.name}".`);
        }
      }
    }
  };

  const removeMedia = (id: string) => {
    const updated = mediaList.filter(m => m.id !== id);
    if (mediaList.find(m => m.id === id)?.isMain && updated.length > 0) {
      updated[0].isMain = true;
    }
    onMediaListChange(updated);
  };

  const setMainMedia = (id: string) => {
    onMediaListChange(mediaList.map(m => ({
      ...m,
      isMain: m.id === id
    })));
  };

  return (
    <div className={`animate-${direction === 'forward' ? 'slide-in-right' : 'slide-in-left'} space-y-6`}>
      <div className="mb-2">
        <h2 className="text-xl font-bold text-ink-dark dark:text-gray-100 tracking-tight">Product Media</h2>
        <p className="text-[13px] text-ink-muted dark:text-gray-400 mt-1">Upload high quality photos representing the catalog item.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Dropzone */}
        <div className="lg:col-span-6 bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs">
          <div 
            className="border-2 border-dashed border-gray-300 dark:border-gray-800 rounded-lg p-12 flex flex-col items-center justify-center bg-gray-50/50 dark:bg-[#141715] hover:bg-gray-55 dark:hover:bg-[#191E1A] cursor-pointer transition-all relative overflow-hidden group"
            onClick={triggerFileSelect}
          >
            <input 
              type="file" 
              ref={fileInputRef}
              className="hidden" 
              multiple 
              accept="image/*" 
              onChange={handleFileChange}
            />
            <div className="w-14 h-14 rounded-full bg-white dark:bg-[#121513] shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 border border-gray-100 dark:border-dark-border">
              <i className="ph ph-upload-simple text-2xl text-ink-muted dark:text-gray-400 group-hover:text-brand-500 transition-colors"></i>
            </div>
            <p className="text-[13.5px] font-bold text-ink-dark dark:text-gray-200 text-center">
              <span className="text-brand-600 dark:text-brand-400 hover:underline">Click to upload</span> or drag and drop
            </p>
            <p className="text-[11px] text-ink-muted dark:text-gray-500 mt-1.5">PNG, JPG, or WEBP (Max 5MB each)</p>
          </div>
        </div>

        {/* Right Column: Previews list */}
        <div className="lg:col-span-6 bg-white dark:bg-[#121513] p-6 rounded-lg border border-gray-250 dark:border-dark-border shadow-xs space-y-4">
          <h4 className="text-[11.5px] font-bold text-ink-muted dark:text-gray-500 uppercase tracking-wider border-b border-gray-150 dark:border-dark-border pb-2">
            Uploaded Files ({mediaList.length})
          </h4>
          
          {mediaList.length === 0 ? (
            <div className="py-8 text-center text-[12px] text-ink-muted dark:text-gray-500 font-medium">
              No media uploaded yet. Drag or select files on the left to start.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {mediaList.map((media) => (
                <div key={media.id} className="aspect-square rounded border border-gray-200 dark:border-dark-border relative group overflow-hidden bg-gray-50 shadow-xs">
                  {media.isMain && (
                    <div className="absolute top-1.5 left-1.5 bg-brand-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-xs z-10">MAIN</div>
                  )}
                  <img src={media.src} alt="Preview" className={`w-full h-full object-cover ${media.isUploading ? 'opacity-40' : ''}`} />
                  {media.isUploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/10 dark:bg-black/30">
                      <i className="ph ph-spinner-gap animate-spin text-brand-500 text-lg font-bold"></i>
                    </div>
                  )}
                  {!media.isUploading && (
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2 backdrop-blur-xs">
                      {!media.isMain && (
                        <button type="button" onClick={() => setMainMedia(media.id)} className="w-7 h-7 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/40" title="Set Main">
                          <i className="ph ph-check text-xs"></i>
                        </button>
                      )}
                      <button type="button" onClick={() => removeMedia(media.id)} className="w-7 h-7 rounded-full bg-red-500/80 text-white flex items-center justify-center hover:bg-red-500" title="Remove">
                        <i className="ph ph-trash text-xs"></i>
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <div 
                className="aspect-square rounded border border-dashed border-gray-300 dark:border-gray-800 flex flex-col items-center justify-center bg-gray-50/50 dark:bg-[#141715] cursor-pointer hover:bg-gray-100 dark:hover:bg-dark-hover"
                onClick={triggerFileSelect}
              >
                <i className="ph ph-plus text-gray-400 dark:text-gray-600 text-lg"></i>
                <span className="text-[9px] text-ink-muted dark:text-gray-500 mt-1 font-bold">ADD MORE</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
