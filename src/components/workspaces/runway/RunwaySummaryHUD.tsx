"use client";

import React from "react";
import { formatNumber, convertEurToPln } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export interface RunwaySummaryHUDProps {
  totalSpent: number;
  targetBudget: number;
  paidTotal: number;
  remainingBudget: number;
  showPlnValues: boolean;
  exchangeRate: number;
}

export function RunwaySummaryHUD({
  totalSpent,
  targetBudget,
  paidTotal,
  remainingBudget,
  showPlnValues,
  exchangeRate,
}: RunwaySummaryHUDProps) {
  const { t, language } = useLanguage();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" data-testid="runway-summary-hud">
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.totalCommitted}
        </div>
        <div className="text-2xl font-serif font-bold text-amber-800 font-mono mt-1">
          €{formatNumber(totalSpent)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {formatNumber(convertEurToPln(totalSpent, exchangeRate))} PLN
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {t.runway.targetBudget}: €{formatNumber(targetBudget)} ({formatNumber(convertEurToPln(targetBudget, exchangeRate))} PLN)
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.actualPaid}
        </div>
        <div className="text-2xl font-serif font-bold text-sky-800 font-mono mt-1">
          €{formatNumber(paidTotal)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {formatNumber(convertEurToPln(paidTotal, exchangeRate))} PLN
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {language === "pl" ? "Rozliczono przelewem / kartą" : "Settled via bank / cards"}
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.budgetRemaining}
        </div>
        <div className="text-2xl font-serif font-bold text-terracotta-700 font-mono mt-1">
          €{formatNumber(remainingBudget)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {formatNumber(convertEurToPln(remainingBudget, exchangeRate))} PLN
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {language === "pl" ? "Rezerwa bezpieczeństwa" : "Contingency safety runway"}
        </div>
      </div>
    </div>
  );
}
