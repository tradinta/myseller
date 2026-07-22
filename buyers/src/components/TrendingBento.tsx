import React from 'react';
import Link from 'next/link';

interface TrendingBentoProps {
    onSelectCategory?: (category: string) => void;
}

export default function TrendingBento({ onSelectCategory }: TrendingBentoProps) {
    const handleCategoryClick = (categoryName: string, e: React.MouseEvent) => {
        if (onSelectCategory) {
            e.preventDefault();
            onSelectCategory(categoryName);
        }
    };

    return (
        <section className="max-w-[1600px] w-full mx-auto px-6 py-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-[12px] font-bold text-ink-dark dark:text-gray-200 uppercase tracking-wider flex items-center">
                    <i className="ph ph-trend-up mr-2 text-brand-500"></i> Trending Categories
                </h3>
                <span className="text-[10px] font-mono text-ink-muted dark:text-gray-500">Live updates</span>
            </div>
            
            <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto pb-3 scrollbar-none select-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                
                {/* Sector: Mobile */}
                <Link 
                    href="/category/phones" 
                    onClick={(e) => handleCategoryClick('Phones', e)}
                    className="group min-w-[240px] md:min-w-0 flex-1 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs p-3.5 hover:border-brand-500 dark:hover:border-brand-400 transition-all flex items-center justify-between overflow-hidden shrink-0 h-[88px] shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover"
                >
                    <div className="flex flex-col justify-between h-full relative z-10 py-1">
                        <h4 className="font-bold text-[13px] text-ink-dark dark:text-gray-100 tracking-tight leading-tight">Mobile Phones</h4>
                        <span className="text-[10px] text-brand-500 dark:text-brand-400 font-semibold flex items-center">
                            Explore <i className="ph ph-arrow-right ml-1 transition-transform group-hover:translate-x-1"></i>
                        </span>
                    </div>
                    <div className="relative w-16 h-16 shrink-0 select-none pointer-events-none -mr-2">
                        <img 
                            src="/categories/mobile.png" 
                            alt="Mobile Phones" 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                    </div>
                </Link>

                {/* Sector: Displays */}
                <Link 
                    href="/category/tvs" 
                    onClick={(e) => handleCategoryClick('TVs', e)}
                    className="group min-w-[240px] md:min-w-0 flex-1 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs p-3.5 hover:border-brand-500 dark:hover:border-brand-400 transition-all flex items-center justify-between overflow-hidden shrink-0 h-[88px] shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover"
                >
                    <div className="flex flex-col justify-between h-full relative z-10 py-1">
                        <h4 className="font-bold text-[13px] text-ink-dark dark:text-gray-100 tracking-tight leading-tight">TVs & Displays</h4>
                        <span className="text-[10px] text-brand-500 dark:text-brand-400 font-semibold flex items-center">
                            Explore <i className="ph ph-arrow-right ml-1 transition-transform group-hover:translate-x-1"></i>
                        </span>
                    </div>
                    <div className="relative w-16 h-16 shrink-0 select-none pointer-events-none -mr-2">
                        <img 
                            src="/categories/tv.png" 
                            alt="TVs & Displays" 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                    </div>
                </Link>

                {/* Sector: Audio */}
                <Link 
                    href="/category/sound_systems" 
                    onClick={(e) => handleCategoryClick('Sound Systems', e)}
                    className="group min-w-[240px] md:min-w-0 flex-1 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs p-3.5 hover:border-brand-500 dark:hover:border-brand-400 transition-all flex items-center justify-between overflow-hidden shrink-0 h-[88px] shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover"
                >
                    <div className="flex flex-col justify-between h-full relative z-10 py-1">
                        <h4 className="font-bold text-[13px] text-ink-dark dark:text-gray-100 tracking-tight leading-tight">Audio Systems</h4>
                        <span className="text-[10px] text-brand-500 dark:text-brand-400 font-semibold flex items-center">
                            Explore <i className="ph ph-arrow-right ml-1 transition-transform group-hover:translate-x-1"></i>
                        </span>
                    </div>
                    <div className="relative w-16 h-16 shrink-0 select-none pointer-events-none -mr-2">
                        <img 
                            src="/categories/audio.png" 
                            alt="Audio Systems" 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                    </div>
                </Link>

                {/* Sector: Laptops */}
                <Link 
                    href="/category/laptops" 
                    onClick={(e) => handleCategoryClick('Laptops', e)}
                    className="group min-w-[240px] md:min-w-0 flex-1 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xs p-3.5 hover:border-brand-500 dark:hover:border-brand-400 transition-all flex items-center justify-between overflow-hidden shrink-0 h-[88px] shadow-dense hover:shadow-dense-hover dark:shadow-dense-dark dark:hover:shadow-dense-dark-hover"
                >
                    <div className="flex flex-col justify-between h-full relative z-10 py-1">
                        <h4 className="font-bold text-[13px] text-ink-dark dark:text-gray-100 tracking-tight leading-tight">Laptops</h4>
                        <span className="text-[10px] text-brand-500 dark:text-brand-400 font-semibold flex items-center">
                            Explore <i className="ph ph-arrow-right ml-1 transition-transform group-hover:translate-x-1"></i>
                        </span>
                    </div>
                    <div className="relative w-16 h-16 shrink-0 select-none pointer-events-none -mr-2">
                        <img 
                            src="/categories/laptop.png" 
                            alt="Laptops" 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                    </div>
                </Link>

            </div>
        </section>
    );
}
