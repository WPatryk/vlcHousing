"use client";

import React from "react";
import { PartnerSplitResult } from "@/lib/calculators/relocation_runway";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ArrowRightLeft, Users } from "lucide-react";

interface PartnerSettlementCardProps {
  split: PartnerSplitResult;
  showPlnValues: boolean;
}

export function PartnerSettlementCard({ split, showPlnValues }: PartnerSettlementCardProps) {
  const { t, language } = useLanguage();
  const isSettled = split.netSettlementBalanceEur === 0;

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-terracotta-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            {language === "pl"
              ? "Wielopartnerski podział kosztów relokacji i rozliczenie"
              : "Multi-Partner Relocation Expense Split & Settlement Balance"}
          </h3>
        </div>
        <span
          className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase ${
            isSettled
              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
              : "bg-amber-100 text-amber-900 border border-amber-300"
          }`}
        >
          {isSettled
            ? language === "pl"
              ? "✓ Idealny bilans"
              : "✓ Perfectly Balanced"
            : language === "pl"
            ? `Rozliczenie: €${Math.abs(split.netSettlementBalanceEur).toFixed(2)}`
            : `Rebalance: €${Math.abs(split.netSettlementBalanceEur).toFixed(2)}`}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        {/* Patryk Contribution */}
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-1">
          <div className="flex justify-between items-center text-sky-900 font-bold">
            <span>👤 {language === "pl" ? "Zapłacił Patryk" : "Patryk Paid"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.patrykPaidEur)}</span>
          </div>
          {showPlnValues && (
            <div className="text-[11px] text-sky-700 font-mono">
              ≈ {formatNumber(Math.round(split.patrykPaidEur * 4.3))} PLN
            </div>
          )}
          <p className="text-[10px] text-stone-500 pt-1">
            {language === "pl" ? "Wydatki z konta indywidualnego" : "Individual out-of-pocket payments"}
          </p>
        </div>

        {/* Marlena Contribution */}
        <div className="bg-pink-50/70 border border-pink-200 rounded-2xl p-4 space-y-1">
          <div className="flex justify-between items-center text-pink-900 font-bold">
            <span>👩 {language === "pl" ? "Zapłaciła Marlena" : "Marlena Paid"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.marlenaPaidEur)}</span>
          </div>
          {showPlnValues && (
            <div className="text-[11px] text-pink-700 font-mono">
              ≈ {formatNumber(Math.round(split.marlenaPaidEur * 4.3))} PLN
            </div>
          )}
          <p className="text-[10px] text-stone-500 pt-1">
            {language === "pl" ? "Wydatki z konta indywidualnego" : "Individual out-of-pocket payments"}
          </p>
        </div>

        {/* Joint Account */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-1">
          <div className="flex justify-between items-center text-amber-900 font-bold">
            <span>👥 {language === "pl" ? "Wspólne (Razem)" : "Joint (Both)"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.jointPaidEur)}</span>
          </div>
          {showPlnValues && (
            <div className="text-[11px] text-amber-700 font-mono">
              ≈ {formatNumber(Math.round(split.jointPaidEur * 4.3))} PLN
            </div>
          )}
          <p className="text-[10px] text-stone-500 pt-1">
            {language === "pl" ? "Wspólna pula wydatków gospodarstwa" : "Shared household pool payments"}
          </p>
        </div>
      </div>

      {/* Net Settlement Banner */}
      <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-stone-800">
          <ArrowRightLeft className="w-4 h-4 text-terracotta-600 flex-shrink-0" />
          <span className="leading-relaxed font-medium">
            {split.settlementSummaryText}
          </span>
        </div>
        {!isSettled && (
          <span className="bg-white border border-stone-300 px-3 py-1 rounded-full text-[11px] font-bold font-mono text-amber-900 self-start sm:self-auto shadow-2xs">
            {split.debtor} ➔ {split.creditor}: €{Math.abs(split.netSettlementBalanceEur).toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
}
