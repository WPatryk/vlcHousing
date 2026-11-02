"use client";

import React from "react";
import { CurrencyMode } from "./types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Home, ShieldCheck, Scale, Bookmark, Zap, ArrowRightLeft } from "lucide-react";

interface HousingHeaderProps {
  currencyMode: CurrencyMode;
  onCurrencyModeChange: (mode: CurrencyMode) => void;
  fastUrlInput: string;
  onFastUrlInputChange: (val: string) => void;
  onFastIngest: () => void;
  onOpenAddModal: () => void;
  onOpenBookmarkletModal: () => void;
  onOpenSolvencyModal: () => void;
  onOpenLauModal: () => void;
}

export function HousingHeader({
  currencyMode,
  onCurrencyModeChange,
  fastUrlInput,
  onFastUrlInputChange,
  onFastIngest,
  onOpenAddModal,
  onOpenBookmarkletModal,
  onOpenSolvencyModal,
  onOpenLauModal,
}: HousingHeaderProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-terracotta-600" />
            <h2 className="text-base font-serif font-bold text-stone-900">{t.housing.workspaceTitle}</h2>
            <span className="bg-amber-100/80 text-amber-900 border border-amber-300/60 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              {t.housing.rentalsBadge}
            </span>
          </div>
          <p className="text-xs text-stone-500 font-serif italic mt-1">{t.housing.workspaceSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div role="group" aria-label={t.housing.currencyGroup} className="flex items-center bg-stone-100 border border-stone-200 rounded-full p-0.5 text-xs">
            {(["dual", "eur", "pln"] as CurrencyMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => onCurrencyModeChange(mode)}
                aria-pressed={currencyMode === mode}
                className={`min-h-[44px] px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                  currencyMode === mode ? "bg-stone-900 text-white shadow-xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {mode === "dual" && <ArrowRightLeft className="w-3 h-3 text-amber-400" />}
                {mode === "dual" ? t.housing.currencyDual : mode === "eur" ? t.housing.currencyEur : t.housing.currencyPln}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSolvencyModal}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <ShieldCheck className="w-4 h-4" /> {t.housing.solvencyDossier}
          </button>
          <button
            type="button"
            onClick={onOpenLauModal}
            className="bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Scale className="w-4 h-4" /> {t.housing.auditLau}
          </button>
          <button
            type="button"
            onClick={onOpenBookmarkletModal}
            className="bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs min-h-[44px]"
          >
            <Bookmark className="w-4 h-4 text-amber-600" /> {t.housing.bookmarkletButton}
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Zap className="w-4 h-4" /> {t.housing.addPropertyBtn}
          </button>
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="flex items-center gap-2 text-stone-900 font-serif font-bold text-xs whitespace-nowrap">
          <Zap className="w-4 h-4 text-amber-600" />
          <span>{t.housing.fastIngestTitle}:</span>
        </div>
        <div className="flex-1 w-full flex items-center gap-2">
          <input
            type="url"
            value={fastUrlInput}
            onChange={(e) => onFastUrlInputChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onFastIngest()}
            placeholder={t.housing.fastIngestPlaceholder}
            aria-label={t.housing.fastIngestTitle}
            className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:border-amber-500 shadow-inner"
          />
          <button
            type="button"
            onClick={onFastIngest}
            className="min-h-[44px] bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs whitespace-nowrap cursor-pointer transition-all"
          >
            {t.housing.fastIngestButton}
          </button>
        </div>
      </div>
    </div>
  );
}
