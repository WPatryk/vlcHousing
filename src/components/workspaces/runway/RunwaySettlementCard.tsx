"use client";

import React, { useState } from "react";
import { PartnerSplitResult, calculateIncomeProportionalSplit } from "@/lib/calculators/relocation_runway";
import { formatNumber, convertEurToPln, DEFAULT_EUR_PLN_RATE } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ArrowRightLeft, Users, Sparkles } from "lucide-react";

export interface RunwaySettlementCardProps {
  split: PartnerSplitResult;
  showPlnValues: boolean;
  exchangeRate?: number;
  splitRatio?: number;
  onSplitRatioChange?: (ratio: number) => void;
  patrykNetIncomeEur?: number;
  marlenaNetIncomeEur?: number;
}

export function RunwaySettlementCard({
  split,
  showPlnValues,
  exchangeRate = DEFAULT_EUR_PLN_RATE,
  splitRatio,
  onSplitRatioChange,
  patrykNetIncomeEur = 0,
  marlenaNetIncomeEur = 0,
}: RunwaySettlementCardProps) {
  const { t, language } = useLanguage();
  const [internalRatio, setInternalRatio] = useState(split.splitRatioPatrykPercent ?? 50);

  const currentRatio = splitRatio !== undefined ? splitRatio : internalRatio;
  const marlenaRatio = Math.round((100 - currentRatio) * 10) / 10;
  const isSettled = split.netSettlementBalanceEur === 0;
  const absBalance = Math.abs(split.netSettlementBalanceEur);

  const handleRatio = (val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val * 10) / 10));
    setInternalRatio(clamped);
    onSplitRatioChange?.(clamped);
  };

  const incomePatryk = calculateIncomeProportionalSplit(patrykNetIncomeEur, marlenaNetIncomeEur);
  const incomeMarlena = Math.round((100 - incomePatryk) * 10) / 10;
  const ratioLabel = `${currentRatio % 1 === 0 ? currentRatio : currentRatio.toFixed(1)} / ${marlenaRatio % 1 === 0 ? marlenaRatio : marlenaRatio.toFixed(1)}`;

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5" data-testid="runway-settlement-card">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-terracotta-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">{t.runway.settlementTitle || "Multi-Partner Expense Split & Rebalance"}</h3>
        </div>
        <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase ${isSettled ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-amber-100 text-amber-900 border border-amber-300"}`}>
          {isSettled ? (language === "pl" ? "✓ Idealny bilans" : "✓ Perfectly Balanced") : (language === "pl" ? `Rozliczenie: €${absBalance.toFixed(2)}` : `Rebalance: €${absBalance.toFixed(2)}`)}
        </span>
      </div>

      {/* Interactive Slider & Rebalancing Controls */}
      <div className="bg-stone-50/90 border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className="text-xs font-bold font-mono text-stone-800 uppercase tracking-wider">{t.runway.splitSliderLabel || "Cost-Sharing Split Ratio"}</span>
            <p className="text-[11px] text-stone-500">{language === "pl" ? "Dostosuj udział w kosztach relokacji lub dopasuj do dochodów" : "Adjust relocation cost allocation or match to partner earnings"}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-sky-100 text-sky-900 border border-sky-300 text-xs font-mono font-bold px-2.5 py-1 rounded-lg">👤 Patryk: {currentRatio}%</span>
            <span className="text-stone-400 font-bold">:</span>
            <span className="bg-pink-100 text-pink-900 border border-pink-300 text-xs font-mono font-bold px-2.5 py-1 rounded-lg">👩 Marlena: {marlenaRatio}%</span>
          </div>
        </div>

        {/* Range Slider */}
        <div className="space-y-1 pt-1">
          <input type="range" min={0} max={100} step={1} value={currentRatio} onChange={(e) => handleRatio(parseFloat(e.target.value))} className="w-full h-2.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-terracotta-600 focus:outline-none focus:ring-2 focus:ring-terracotta-500 min-h-[44px]" aria-label="Partner Expense Split Ratio Slider" />
          <div className="flex justify-between text-[10px] font-mono text-stone-500">
            <span>0% (100% Marlena)</span>
            <span className="font-bold text-stone-700">50 / 50</span>
            <span>100% (100% Patryk)</span>
          </div>
        </div>

        {/* Quick Presets & 1-Click Income Match */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-stone-200/70">
          <span className="text-[10px] font-mono font-bold text-stone-500 uppercase mr-1">Presets:</span>
          {[50, 60, 70].map((preset) => (
            <button key={preset} type="button" onClick={() => handleRatio(preset)} className={`text-xs font-mono px-3 py-1.5 rounded-full border transition-all cursor-pointer min-h-[32px] ${currentRatio === preset ? "bg-stone-900 text-white border-stone-900 shadow-2xs font-bold" : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"}`}>
              {preset} / {100 - preset}
            </button>
          ))}
          <button type="button" onClick={() => handleRatio(incomePatryk)} className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ml-auto min-h-[32px] ${currentRatio === incomePatryk ? "bg-terracotta-600 text-white border-terracotta-600 shadow-sm" : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"}`}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === "pl" ? "Dopasuj do dochodów" : "Match Net Income Ratio"} ({incomePatryk}/{incomeMarlena})</span>
          </button>
        </div>
      </div>

      {/* 3-Card Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex justify-between items-center text-sky-900 font-bold">
            <span>👤 {language === "pl" ? "Zapłacił Patryk" : "Patryk Paid"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.patrykPaidEur)}</span>
          </div>
          {showPlnValues && <div className="text-[11px] text-sky-700 font-mono">≈ {formatNumber(convertEurToPln(split.patrykPaidEur, exchangeRate))} PLN</div>}
          <div className="pt-1 border-t border-sky-200/60 text-[11px] text-sky-800 flex justify-between font-mono">
            <span>{t.runway.targetShare || "Target Share"}:</span>
            <span className="font-bold">€{formatNumber(split.patrykTargetShareEur)} ({currentRatio}%)</span>
          </div>
        </div>

        <div className="bg-pink-50/70 border border-pink-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex justify-between items-center text-pink-900 font-bold">
            <span>👩 {language === "pl" ? "Zapłaciła Marlena" : "Marlena Paid"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.marlenaPaidEur)}</span>
          </div>
          {showPlnValues && <div className="text-[11px] text-pink-700 font-mono">≈ {formatNumber(convertEurToPln(split.marlenaPaidEur, exchangeRate))} PLN</div>}
          <div className="pt-1 border-t border-pink-200/60 text-[11px] text-pink-800 flex justify-between font-mono">
            <span>{t.runway.targetShare || "Target Share"}:</span>
            <span className="font-bold">€{formatNumber(split.marlenaTargetShareEur)} ({marlenaRatio}%)</span>
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex justify-between items-center text-amber-900 font-bold">
            <span>👥 {language === "pl" ? "Wspólne (Razem)" : "Joint (Both)"}</span>
            <span className="font-mono text-sm">€{formatNumber(split.jointPaidEur)}</span>
          </div>
          {showPlnValues && <div className="text-[11px] text-amber-700 font-mono">≈ {formatNumber(convertEurToPln(split.jointPaidEur, exchangeRate))} PLN</div>}
          <p className="text-[10px] text-stone-500 pt-1">{language === "pl" ? "Wspólna pula wydatków gospodarstwa" : "Shared household pool payments"}</p>
        </div>
      </div>

      {/* Net Settlement Banner */}
      <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-stone-800">
          <ArrowRightLeft className="w-4 h-4 text-terracotta-600 flex-shrink-0" />
          <span className="leading-relaxed font-medium">
            {language === "pl" ? (
              split.debtor === "Marlena" ? (
                <>Marlena zwraca Patrykowi <strong>€{formatNumber(absBalance)}</strong> (≈ {formatNumber(convertEurToPln(absBalance, exchangeRate))} PLN) dla proporcji {ratioLabel}.</>
              ) : split.debtor === "Patryk" ? (
                <>Patryk zwraca Marlenie <strong>€{formatNumber(absBalance)}</strong> (≈ {formatNumber(convertEurToPln(absBalance, exchangeRate))} PLN) dla proporcji {ratioLabel}.</>
              ) : (
                <>Wszystkie indywidualne wydatki partnerskie są w pełni zbilansowane ({ratioLabel}).</>
              )
            ) : split.debtor === "Marlena" ? (
              <>Marlena transfers to Patryk <strong>€{formatNumber(absBalance)}</strong> (≈ {formatNumber(convertEurToPln(absBalance, exchangeRate))} PLN) for {ratioLabel} ratio balance.</>
            ) : split.debtor === "Patryk" ? (
              <>Patryk transfers to Marlena <strong>€{formatNumber(absBalance)}</strong> (≈ {formatNumber(convertEurToPln(absBalance, exchangeRate))} PLN) for {ratioLabel} ratio balance.</>
            ) : (
              <>All partner expenses are currently balanced ({ratioLabel}).</>
            )}
          </span>
        </div>
        <span className="bg-white border border-stone-200 text-stone-700 text-[10px] font-mono font-bold px-3 py-1 rounded-full whitespace-nowrap self-start sm:self-auto shadow-2xs">
          {language === "pl" ? `Reguła ${ratioLabel}` : `${ratioLabel} Split Rule`}
        </span>
      </div>
    </div>
  );
}
