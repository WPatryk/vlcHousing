"use client";

import React from "react";
import { BrandLogo } from "../brand/BrandLogo";
import { User, Users, Settings } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface HeaderHUDProps {
  selectedPartner: string;
  onSelectPartner: (partner: string) => void;
  currency?: "EUR" | "PLN";
  onCurrencyChange?: (curr: "EUR" | "PLN") => void;
  onOpenSettings: () => void;
}

export function HeaderHUD({
  selectedPartner,
  onSelectPartner,
  currency = "EUR",
  onCurrencyChange,
  onOpenSettings,
}: HeaderHUDProps) {
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 border-b border-stone-200/80 backdrop-blur-md px-3 sm:px-8 py-3.5 shadow-xs">
      <div className="max-w-[1680px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
        {/* Brand Logo & Editorial Title */}
        <div><BrandLogo /></div>

        {/* Global HUD Controls, Partner Filter & Currency */}
        <div className="flex flex-wrap items-center justify-between w-full md:w-auto gap-2 sm:gap-3.5">
          {/* Partner Selector */}
          <div
            role="group"
            aria-label={t.shared.partnerFilter}
            className="flex items-center min-h-[42px] bg-stone-200/70 border border-stone-300/60 rounded-full p-1 shadow-inner"
          >
            <span className="text-[10px] font-bold text-stone-500 uppercase px-2 font-mono hidden sm:inline-block">
              {t.common.view}
            </span>
            <button
              onClick={() => onSelectPartner("all")}
              aria-pressed={selectedPartner === "all"}
              className={`inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedPartner === "all"
                  ? "bg-stone-900 text-white shadow-xs font-semibold"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {t.common.all}
            </button>
            <button
              onClick={() => onSelectPartner("Patryk")}
              aria-pressed={selectedPartner === "Patryk"}
              className={`inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Patryk"
                  ? "bg-sky-700 text-white shadow-xs font-semibold"
                  : "text-stone-600 hover:text-sky-800"
              }`}
            >
              <User className="w-3.5 h-3.5" /> {t.common.patryk}
            </button>
            <button
              onClick={() => onSelectPartner("Marlena")}
              aria-pressed={selectedPartner === "Marlena"}
              className={`inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Marlena"
                  ? "bg-pink-700 text-white shadow-xs font-semibold"
                  : "text-stone-600 hover:text-pink-800"
              }`}
            >
              <User className="w-3.5 h-3.5" /> {t.common.marlena}
            </button>
            <button
              onClick={() => onSelectPartner("Both")}
              aria-pressed={selectedPartner === "Both"}
              className={`inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Both"
                  ? "bg-terracotta-600 text-white shadow-xs font-semibold"
                  : "text-stone-600 hover:text-terracotta-800"
              }`}
            >
              <Users className="w-3.5 h-3.5" /> {t.common.both}
            </button>
          </div>

          {/* Currency Toggle */}
          {onCurrencyChange && (
            <div
              role="group"
              aria-label={t.shared.currency}
              className="flex items-center min-h-[42px] bg-stone-200/70 border border-stone-300/60 rounded-full p-1 shadow-inner"
            >
              <button
                onClick={() => onCurrencyChange("EUR")}
                aria-pressed={currency === "EUR"}
                className={`inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-full text-xs font-mono font-bold transition-all cursor-pointer ${
                  currency === "EUR"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                € EUR
              </button>
              <button
                onClick={() => onCurrencyChange("PLN")}
                aria-pressed={currency === "PLN"}
                className={`inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-full text-xs font-mono font-bold transition-all cursor-pointer ${
                  currency === "PLN"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                zł PLN
              </button>
            </div>
          )}

          <div className="hidden lg:flex items-center gap-1.5 border-l border-stone-200 pl-3">
            <button
              onClick={onOpenSettings}
              title={t.settings.modalTitle}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-full text-xs font-medium bg-white border border-stone-200 text-stone-700 hover:text-stone-900 hover:border-amber-400 shadow-xs transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-stone-700" />
              <span>{t.settings.openSettings}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
