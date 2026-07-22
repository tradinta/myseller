'use client';

import React from 'react';

interface StoreProfileMockupProps {
  storeName: string;
  storeSlug: string;
  storeBio: string;
  websiteUrl: string;
  supportEmail: string;
  supportPhone: string;
  county: string;
  bannerPreviewUrl: string;
  logoPreviewUrl: string | null;
  socialLinks: { platform: string; username: string }[];
  shippingPolicy: string;
}

export default function StoreProfileMockup({
  storeName,
  storeSlug,
  storeBio,
  websiteUrl,
  supportEmail,
  supportPhone,
  county,
  bannerPreviewUrl,
  logoPreviewUrl,
  socialLinks,
  shippingPolicy,
}: StoreProfileMockupProps) {
  return (
    <div className="border border-gray-200 dark:border-[#282D29] bg-[#0F1110] rounded-sm overflow-hidden text-left shadow-lg flex flex-col">
      {/* Banner backdrop */}
      <div className="relative h-28 bg-[#1F2320] overflow-hidden">
        <img 
          src={bannerPreviewUrl} 
          alt="Store Cover Preview" 
          className="w-full h-full object-cover opacity-75"
        />
        <div className="absolute top-2.5 right-2.5 bg-[#0F1110]/80 px-2 py-0.5 rounded-xs border border-white/10 flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-[8px] font-mono text-gray-300 uppercase tracking-wider">Active</span>
        </div>
      </div>

      {/* Avatar and name block */}
      <div className="px-4 pb-4 -mt-6 relative z-10 flex items-end space-x-3">
        {logoPreviewUrl ? (
          <img 
            src={logoPreviewUrl} 
            className="w-14 h-14 rounded-sm object-cover border-2 border-[#0F1110] bg-[#121413] shadow-md" 
            alt="Mockup logo"
          />
        ) : (
          <div className="w-14 h-14 rounded-sm bg-[#1A1D1B] border-2 border-[#0F1110] text-[#7A8C74] flex items-center justify-center shadow-md">
            <span className="font-mono text-lg font-bold uppercase">{storeName.substring(0, 2) || 'RS'}</span>
          </div>
        )}
        <div className="space-y-0.5 pb-0.5">
          <div className="flex items-center space-x-1">
            <h4 className="text-[13px] font-bold text-gray-100 tracking-tight truncate max-w-[150px]">
              {storeName || 'Store Name'}
            </h4>
            <span className="text-emerald-500 text-[10px]" title="Verified Seller">
              <i className="ph-fill ph-seal-check"></i>
            </span>
          </div>
          <span className="text-[9.5px] text-[#7A8C74] font-mono block">
            /seller/{storeSlug || 'slug'}
          </span>
        </div>
      </div>

      {/* Store Stats Grid */}
      <div className="px-4 py-2.5 bg-[#121413] border-y border-[#282D29]/60 grid grid-cols-4 gap-1 text-center">
        <div className="flex flex-col">
          <span className="text-[7.5px] text-gray-500 uppercase tracking-wider">Rating</span>
          <span className="text-[10px] font-bold font-mono text-gray-300">4.98 ★</span>
        </div>
        <div className="flex flex-col border-l border-[#282D29]/50">
          <span className="text-[7.5px] text-gray-500 uppercase tracking-wider">Sales</span>
          <span className="text-[10px] font-bold font-mono text-gray-300">1.4K</span>
        </div>
        <div className="flex flex-col border-l border-[#282D29]/50">
          <span className="text-[7.5px] text-gray-500 uppercase tracking-wider">Ships In</span>
          <span className="text-[10px] font-bold font-mono text-gray-300">1-2d</span>
        </div>
        <div className="flex flex-col border-l border-[#282D29]/50">
          <span className="text-[7.5px] text-gray-500 uppercase tracking-wider">Location</span>
          <span className="text-[10.5px] font-bold font-mono text-gray-300 truncate px-0.5" title={`${county}, KE`}>
            {county}
          </span>
        </div>
      </div>

      {/* Micro Tabs switcher */}
      <div className="flex border-b border-[#282D29]/60 px-2 text-[10px] text-gray-500 bg-[#0F1110]">
        <span className="px-2.5 py-1.5 border-b border-transparent font-medium opacity-50 select-none">
          Items
        </span>
        <span className="px-2.5 py-1.5 border-b-2 border-[#7A8C74] font-medium text-gray-200 select-none">
          About Us
        </span>
        <span className="px-2.5 py-1.5 border-b border-transparent font-medium opacity-50 select-none">
          Policies
        </span>
      </div>

      {/* Tab content panel */}
      <div className="p-4 bg-[#0F1110] min-h-[110px] flex flex-col justify-between">
        <div className="space-y-3">
          <p className="text-[11px] text-gray-400 leading-relaxed italic">
            "{storeBio || 'Tell buyers about your shop, philosophy and crafts...'}"
          </p>
          
          {/* Socials & Website list */}
          {(websiteUrl || socialLinks.filter(s => s.username).length > 0) && (
            <div className="pt-2 flex flex-col space-y-1.5 border-t border-[#282D29]/40 text-[9.5px]">
              {websiteUrl && (
                <div className="flex items-center text-gray-400 font-mono">
                  <i className="ph ph-globe mr-1.5 text-[#7A8C74]"></i>
                  <span className="truncate">{websiteUrl.replace(/^https?:\/\//i, '')}</span>
                </div>
              )}
              {socialLinks.filter(s => s.username).map((s, idx) => (
                <div key={idx} className="flex items-center text-gray-400 font-mono">
                  <i className="ph ph-instagram-logo mr-1.5 text-[#7A8C74]"></i>
                  <span>@{s.username}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer contacts */}
        <div className="mt-4 pt-2.5 border-t border-[#282D29]/40 flex items-center justify-between text-[8.5px] text-gray-500 font-mono">
          <span className="truncate max-w-[130px]" title={supportEmail}><i className="ph ph-envelope mr-1 text-[#7A8C74]"></i> {supportEmail || 'support'}</span>
          <span><i className="ph ph-phone mr-1 text-[#7A8C74]"></i> {supportPhone || 'call'}</span>
        </div>
      </div>

      {/* Policies Preview Drawer */}
      <div className="px-4 pb-4 pt-2 border-t border-[#282D29]/30 bg-[#121413]/60 space-y-2">
        <div className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider flex items-center">
          <i className="ph ph-package mr-1 text-[#7A8C74]"></i> Shipping Details:
        </div>
        <p className="text-[9.5px] text-gray-500 leading-snug line-clamp-2">
          {shippingPolicy || 'No policy set.'}
        </p>
      </div>
    </div>
  );
}
