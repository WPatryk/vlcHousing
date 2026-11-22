"use client";

import React from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className = "" }: BrandLogoProps) {
  const { t } = useLanguage();
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <Image src="/icons/icon.svg" alt="" width={40} height={40} unoptimized className="w-10 h-10 shrink-0" />

      {!collapsed && (
        <div className="flex flex-col">
          <span className="text-fs-md font-serif text-cobalt leading-none">Casita</span>
          <span className="text-fs-xs text-muted mt-1">{t.shared.brandSubtitle}</span>
        </div>
      )}
    </div>
  );
}
