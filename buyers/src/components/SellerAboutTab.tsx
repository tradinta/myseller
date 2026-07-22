import React from 'react';

interface SellerAboutTabProps {
  bio?: string;
  name?: string;
}

export default function SellerAboutTab({ bio, name }: SellerAboutTabProps) {
  const storeName = name || 'Kyoto Ceramics Lab';
  const storeBio = bio || 'Founded in 2018, Kyoto Ceramics Lab emerged from a desire to bridge traditional Japanese pottery techniques with modern, precise functional design. Our micro-batch facility focuses entirely on high-thermal-mass stoneware, specifically engineered for the daily rituals of brewing and dining. Every single piece is hand-thrown and fired at temperatures exceeding 1250°C, ensuring durability and a unique finish across every object. Our proprietary matte glazes are developed in-house over months of testing. We believe in making less, but making it perfectly.';

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-sm p-8 shadow-sm">
      <h2 className="text-xl font-bold mb-4 text-ink-dark dark:text-gray-100">About {storeName}</h2>
      <p className="text-[13px] text-ink-base dark:text-gray-400 leading-relaxed mb-4">
        {storeBio}
      </p>
    </div>
  );
}
