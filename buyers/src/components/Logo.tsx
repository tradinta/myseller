import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function Logo({ className = '', showText = true, size = 'md' }: LogoProps) {
  const height = size === 'sm' ? 24 : size === 'lg' ? 36 : 28;

  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 group focus:outline-none ${className}`}>
      {/* Emblem SVG */}
      <svg width={height * 0.9} height={height} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 transition-transform duration-300 group-hover:scale-105">
        <defs>
          <linearGradient id="logo-top" x1="12" y1="4" x2="52" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C2D1B8" />
            <stop offset="100%" stopColor="#94A38F" />
          </linearGradient>
          <linearGradient id="logo-left" x1="12" y1="28" x2="32" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7A8C74" />
            <stop offset="100%" stopColor="#4F5D4B" />
          </linearGradient>
          <linearGradient id="logo-right" x1="32" y1="64" x2="52" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A38F" />
            <stop offset="100%" stopColor="#62735C" />
          </linearGradient>
        </defs>
        <g>
          {/* Isometric Grounded Box */}
          <path d="M32 6L56 18L32 30L8 18L32 6Z" fill="url(#logo-top)" />
          <path d="M8 18L32 30V62L8 50V18Z" fill="url(#logo-left)" />
          <path d="M32 30L56 18V50L32 62V30Z" fill="url(#logo-right)" />

          {/* True 'M' Ribbon */}
          <path d="M18 48V28L25 21V44L18 48Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M25 21L32 30L39 21V44L32 49L25 44V21Z" fill="#FFFFFF" />
          <path d="M39 21L46 28V48L39 44V21Z" fill="#FFFFFF" opacity="0.9" />
          
          {/* Growth Arrow */}
          <path d="M32 10L41 17L32 24L23 17L32 10Z" fill="#FFFFFF" opacity="0.95" />
        </g>
      </svg>

      {/* Typography with MySeller capitalization */}
      {showText && (
        <span className="font-sans font-bold tracking-tight text-ink-dark dark:text-gray-100 leading-none text-xl md:text-2xl flex items-center">
          My<span className="text-brand-600 dark:text-brand-400 font-extrabold ml-0.5">Seller</span>
        </span>
      )}
    </Link>
  );
}
