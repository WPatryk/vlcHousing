"use client";

import React from "react";
import { convertEurToPln } from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";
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
  const euros = (amount: number) => formatMoney(amount, language, { fractionDigits: 0 });
  const zloty = (amount: number) => formatMoney(convertEurToPln(amount, exchangeRate), language, { currency: "PLN", fractionDigits: 0 });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" data-testid="runway-summary-hud">
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.totalCommitted}
        </div>
        <div className="text-2xl font-serif font-bold text-amber-800 font-mono mt-1">
          {euros(totalSpent)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {zloty(totalSpent)}
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {t.runway.targetBudgetLine.replace("{eur}", euros(targetBudget)).replace("{pln}", zloty(targetBudget))}
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.actualPaid}
        </div>
        <div className="text-2xl font-serif font-bold text-sky-800 font-mono mt-1">
          {euros(paidTotal)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {zloty(paidTotal)}
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {t.runway.paidHelp}
        </div>
      </div>

      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
        <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
          {t.runway.budgetRemaining}
        </div>
        <div className="text-2xl font-serif font-bold text-terracotta-700 font-mono mt-1">
          {euros(remainingBudget)}
        </div>
        {showPlnValues && (
          <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
            ≈ {zloty(remainingBudget)}
          </div>
        )}
        <div className="text-xs text-stone-500 mt-1">
          {t.runway.remainingHelp}
        </div>
      </div>
    </div>
  );
}
