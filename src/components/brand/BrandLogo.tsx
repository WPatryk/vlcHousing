"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className = "" }: BrandLogoProps) {
  const { t } = useLanguage();
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      {/* Warm Mediterranean Sun & Horizon Medallion */}
      <div className="relative w-10 h-10 shrink-0 rounded-2xl bg-stone-900 text-amber-50 flex items-center justify-center shadow-md shadow-stone-900/10 group">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 text-amber-400 group-hover:rotate-45 transition-transform duration-500"
        >
          {/* Sun Core */}
          <circle cx="12" cy="12" r="3.5" className="fill-amber-400" />
          {/* Sun Rays */}
          <path
            d="M12 2V4.5M12 19.5V22M2 12H4.5M19.5 12H22M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Terracotta Compass Needle */}
          <path
            d="M12 6L14 11L12 10L10 11L12 6Z"
            className="fill-terracotta-500"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-base font-serif font-bold tracking-tight text-stone-900">
              VALENCIA ATELIER
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100/80 text-amber-900 border border-amber-300/60 uppercase tracking-widest font-mono">
              Vol. 02
            </span>
          </div>
          <span className="text-[11px] text-stone-500 font-serif italic tracking-wide">
            {t.shared.brandSubtitle}
          </span>
        </div>
      )}
    </div>
  );
}

