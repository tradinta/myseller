'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';

interface CarouselSlide {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  btnText: string;
  imageUrl: string;
  bannerType: string;
  campaignSlug?: string;
  categorySlug?: string;
}

const fetcher = (url: string) => fetch(url).then(res => res.json());

export default function HeroCarousel() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
  const cleanUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl.replace(/\/$/, '')}/api`;

  // SWR for Carousel Banners (10 Min Client Cache)
  const { data: rawCarousel, isLoading: isCarouselLoading } = useSWR(
    `${cleanUrl}/marketing/carousel`,
    fetcher,
    {
      dedupingInterval: 10 * 60 * 1000,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );

  // SWR for Global Campaigns fallback
  const { data: rawCampaigns } = useSWR(
    `${cleanUrl}/marketing/global-campaigns`,
    fetcher,
    {
      dedupingInterval: 10 * 60 * 1000,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );

  // Determine active slides from SWR data
  let slides: CarouselSlide[] = [];

  if (rawCarousel) {
    const slideItems = Array.isArray(rawCarousel) ? rawCarousel : (rawCarousel.slides || []);
    const activeSlides = slideItems.filter((s: any) => s.isActive !== false);
    if (activeSlides.length > 0) {
      slides = activeSlides;
    }
  }

  if (slides.length === 0 && Array.isArray(rawCampaigns) && rawCampaigns.length > 0) {
    slides = rawCampaigns.map((c: any, index: number) => {
      const bgImages = [
        'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600&q=80',
        'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600&q=80',
        'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1600&q=80'
      ];
      return {
        id: c.id || `camp-${index}`,
        title: c.name.replace("'", '&#39;'),
        subtitle: c.description || `${c.reqCondition} required from participating verified merchants.`,
        badgeText: c.status === 'live' ? 'Live Sale' : 'Featured Campaign',
        btnText: `Shop ${c.name}`,
        imageUrl: c.bannerUrl || bgImages[index % bgImages.length],
        bannerType: 'CAMPAIGN',
        campaignSlug: c.slug,
      };
    });
  }

  if (slides.length === 0 && !isCarouselLoading) {
    slides = [
      {
        id: 'fb-1',
        title: 'Black Friday <br/>Mega Sale 2026',
        subtitle: 'Massive merchant-funded discounts across verified stores. Limited time event.',
        imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600&q=80',
        badgeText: 'Black Friday',
        btnText: 'Shop Black Friday',
        bannerType: 'CAMPAIGN',
        campaignSlug: 'black-friday-2026',
      },
      {
        id: 'fb-2',
        title: 'Back to School <br/>Curated Essentials',
        subtitle: 'Laptops, notebooks, backpacks, and supplies from top-rated brand sellers.',
        imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600&q=80',
        badgeText: 'Seasonal Sale',
        btnText: 'Shop Laptops',
        bannerType: 'CATEGORY',
        categorySlug: 'laptops',
      },
    ];
  }

  const totalSlides = slides.length;

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % (totalSlides || 1));
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + (totalSlides || 1)) % (totalSlides || 1));

  useEffect(() => {
    if (totalSlides <= 1) return;
    const timer = setInterval(nextSlide, 8000);
    return () => clearInterval(timer);
  }, [totalSlides]);

  useEffect(() => {
    if (slides[currentSlide] && !slides[currentSlide].id.startsWith('fb-')) {
      const activeSlide = slides[currentSlide];
      fetch(`${cleanUrl}/marketing/carousel/${activeSlide.id}/track?action=impression`, { method: 'POST' }).catch(() => {});
    }
  }, [currentSlide, slides, cleanUrl]);

  const handleSlideClick = (slide: CarouselSlide) => {
    if (!slide.id.startsWith('fb-')) {
      fetch(`${cleanUrl}/marketing/carousel/${slide.id}/track?action=click`, { method: 'POST' }).catch(() => {});
    }

    if (slide.bannerType === 'CAMPAIGN' && slide.campaignSlug) {
      router.push(`/campaign/${slide.campaignSlug}`);
    } else if (slide.bannerType === 'CATEGORY' && slide.categorySlug) {
      router.push(`/category/${slide.categorySlug}`);
    } else {
      const element = document.getElementById('catalog-grid');
      if (element) element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isCarouselLoading || slides.length === 0) {
    return (
      <section className="max-w-[1600px] w-full mx-auto px-6 py-4">
        <div className="w-full h-[300px] md:h-[380px] rounded-sm bg-gray-100 dark:bg-dark-card animate-pulse"></div>
      </section>
    );
  }

  return (
    <section className="max-w-[1600px] w-full mx-auto px-6 py-4">
      <div className="relative w-full h-[300px] md:h-[380px] rounded-sm overflow-hidden border border-gray-200 dark:border-dark-border bg-surface-card dark:bg-dark-card group shadow-sm">
          
          {/* Slides Container */}
          <div className="relative w-full h-full">
              {slides.map((banner, index) => (
                <div 
                  key={banner.id || index}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${currentSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                    <img src={banner.imageUrl} alt={banner.title.replace('<br/>', ' ')} className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal" />
                    <div className="absolute inset-0 bg-gradient-to-r from-surface-bg/95 dark:from-[#0F1110]/95 via-surface-bg/70 dark:via-[#0F1110]/70 to-transparent"></div>
                    
                    <div className="absolute inset-y-0 left-0 p-8 md:p-12 flex flex-col justify-center max-w-2xl">
                        <div className="flex items-center space-x-2 mb-4">
                          {banner.badgeText && (
                            <span className="px-2 py-0.5 bg-brand-500 text-white text-[10px] font-bold tracking-widest uppercase rounded-xs border border-brand-600 shadow-sm">
                              {banner.badgeText}
                            </span>
                          )}
                        </div>
                        <h2 className="text-3xl md:text-5xl font-bold text-ink-dark dark:text-gray-100 tracking-tight mb-4 leading-tight" dangerouslySetInnerHTML={{ __html: banner.title }}></h2>
                        {banner.subtitle && (
                          <p className="text-[13px] text-ink-base dark:text-gray-400 mb-8 leading-relaxed max-w-md">{banner.subtitle}</p>
                        )}
                        <button 
                          onClick={() => handleSlideClick(banner)}
                          className="w-fit bg-ink-dark dark:bg-gray-100 text-white dark:text-ink-dark px-6 py-2.5 rounded-sm text-[12px] font-medium hover:bg-brand-500 dark:hover:bg-brand-400 transition-colors flex items-center shadow-dense cursor-pointer"
                        >
                            {banner.btnText} <i className="ph ph-arrow-right ml-2"></i>
                        </button>
                    </div>
                </div>
              ))}
          </div>

          {/* Navigation */}
          {totalSlides > 1 && (
            <div className="absolute bottom-6 left-8 md:left-12 right-8 md:right-12 flex items-end justify-between z-20">
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1">
                        <button onClick={prevSlide} className="w-8 h-8 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md border border-gray-200 dark:border-dark-border flex items-center justify-center text-ink-dark dark:text-gray-200 hover:text-brand-500 rounded-sm cursor-pointer transition-colors shadow-sm">
                            <i className="ph ph-arrow-left"></i>
                        </button>
                        <button onClick={nextSlide} className="w-8 h-8 bg-white/80 dark:bg-[#1A1D1B]/80 backdrop-blur-md border border-gray-200 dark:border-dark-border flex items-center justify-center text-ink-dark dark:text-gray-200 hover:text-brand-500 rounded-sm cursor-pointer transition-colors shadow-sm">
                            <i className="ph ph-arrow-right"></i>
                        </button>
                    </div>
                    <div className="h-px w-8 bg-gray-300 dark:bg-dark-border hidden sm:block"></div>
                    <div className="font-mono text-[11px] text-ink-dark dark:text-gray-200 tracking-widest hidden sm:block">
                        <span>0{currentSlide + 1}</span> <span className="text-ink-muted dark:text-gray-600">/ 0{totalSlides}</span>
                    </div>
                </div>
                
                {/* Progress Line */}
                <div className="w-1/3 max-w-[200px] h-1 bg-gray-200/50 dark:bg-dark-border/50 rounded-full overflow-hidden backdrop-blur-md">
                    <div className="h-full bg-brand-500 transition-all duration-1000 ease-out" style={{ width: `${((currentSlide + 1) / totalSlides) * 100}%` }}></div>
                </div>
            </div>
          )}
      </div>
    </section>
  );
}
