"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TrendingUp, ShieldCheck, PieChart, Coins } from "lucide-react";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import { HouseholdBudgetResult } from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";

export interface HouseholdCommandCardProps {
  budget: HouseholdBudgetResult;
  valenciaBurnAmount: number;
  onValenciaBurnAmountChange: (val: number) => void;
  valenciaBurnCurrency: CurrencyCode;
  onValenciaBurnCurrencyChange: (cur: CurrencyCode) => void;
  exchangeRate: number;
  onExchangeRateChange: (rate: number) => void;
}

export function HouseholdCommandCard({
  budget,
  valenciaBurnAmount,
  onValenciaBurnAmountChange,
  valenciaBurnCurrency,
  onValenciaBurnCurrencyChange,
  exchangeRate,
  onExchangeRateChange,
}: HouseholdCommandCardProps) {
  const { t, language } = useLanguage();
  const euros = (amount: number, options: { fractionDigits?: number; isSigned?: boolean } = {}) => formatMoney(amount, language, options);
  const zloty = (amount: number, isSigned = false) => formatMoney(amount, language, { currency: "PLN", fractionDigits: 0, isSigned });
  const percent = (value: number) => value.toLocaleString(language === "pl" ? "pl-PL" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const isWithinLimit = budget.isSolvencyApproved;

  return (
    <div
      className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5"
      data-testid="household-command-card"
    >
      {/* Top Header & Live FX editor */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-900 border border-amber-200 font-bold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {t.runway.householdHudTitle}
            </h3>
            <p className="text-[10px] text-stone-500 font-mono">
              {t.runway.householdHudSub}
            </p>
          </div>
        </div>

        {/* Live FX Editor */}
        <div className="flex items-center gap-1.5 bg-stone-50 border border-stone-200 px-3 py-1 rounded-2xl font-mono text-stone-900 font-bold shadow-2xs min-h-[44px] text-xs">
          <Coins className="w-3.5 h-3.5 text-amber-600" />
          <span>1 EUR =</span>
          <input
            aria-label={t.runway.exchangeRateLabel}
            type="number"
            step="0.01"
            value={exchangeRate}
            onChange={(e) => onExchangeRateChange(Number(e.target.value) || 4.30)}
            className="w-14 min-h-[44px] bg-white border border-stone-200 rounded-lg px-1.5 py-0.5 text-amber-900 font-mono font-bold focus:outline-hidden text-right shadow-2xs"
          />
          <span>PLN</span>
        </div>
      </div>

      {/* Top 3 KPI Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Pillar 1: Combined Net Inflow */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-500">
            {t.runway.combinedInflow}
          </div>
          <div className="text-xl font-serif font-bold text-stone-900 font-mono">
            {euros(budget.combinedNetMonthlyEur)}
          </div>
          <div className="text-xs font-bold text-stone-700 font-mono">
            ≈ {zloty(budget.combinedNetMonthlyPln)}
          </div>
        </div>

        {/* Pillar 2: Valencia Living Burn */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-2">
          <DualCurrencyInput
            label={t.runway.valenciaBurn}
            value={valenciaBurnAmount}
            currency={valenciaBurnCurrency}
            exchangeRate={exchangeRate}
            onValueChange={onValenciaBurnAmountChange}
            onCurrencyChange={onValenciaBurnCurrencyChange}
            required
          />
        </div>

        {/* Pillar 3: Net Monthly Savings / Surplus */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-500">
            {t.runway.netSurplusMonthly}
          </div>
          <div
            className={`text-xl font-serif font-bold font-mono ${
              budget.isCashflowPositive ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {euros(budget.netMonthlySurplusEur, { isSigned: true })}
          </div>
          <div className="text-xs font-bold text-stone-700 font-mono">
            ≈ {zloty(budget.netMonthlySurplusPln, true)}
          </div>
        </div>
      </div>

      {/* Partner Contribution Ratio Bar */}
      <div className="space-y-2 bg-stone-50/80 border border-stone-200/70 rounded-2xl p-4 text-xs">
        <div className="flex flex-wrap gap-2 items-center justify-between font-mono text-[11px]">
          <span className="flex items-center gap-1.5 text-stone-700 font-semibold">
            <PieChart className="w-3.5 h-3.5 text-amber-700" />
            {t.runway.partnerContribution}
          </span>
          <span className="font-bold text-stone-900">
            Patryk {percent(budget.patrykContributionPercent)}% / Marlena {percent(budget.marlenaContributionPercent)}%
          </span>
        </div>
        <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden flex shadow-inner">
          <div
            style={{ width: `${budget.patrykContributionPercent}%` }}
            className="h-full bg-amber-500 transition-all duration-300"
            title={`Patryk: ${percent(budget.patrykContributionPercent)}%`}
          />
          <div
            style={{ width: `${budget.marlenaContributionPercent}%` }}
            className="h-full bg-emerald-500 transition-all duration-300"
            title={`Marlena: ${percent(budget.marlenaContributionPercent)}%`}
          />
        </div>
      </div>

      {/* Spanish Seguro de Impago Solvency Indicator */}
      <div className={`${isWithinLimit ? "bg-sage-50 border-sage-200" : "bg-rose-50 border-rose-200"} border rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sage-700 flex-shrink-0" />
          <span className="text-stone-800 leading-relaxed">
            {t.runway.solvencyLine
              .replace("{rent}", euros(budget.benchmarkRentEur, { fractionDigits: 0 }))
              .replace("{percent}", percent(budget.solvencyDtiPercent))
              .replace("{income}", euros(budget.combinedNetMonthlyEur, { fractionDigits: 0 }))}{" "}
            {(isWithinLimit ? t.runway.solvencyRoom : t.runway.solvencyOverBy).replace("{amount}", euros(Math.abs(budget.solvencySafetyMarginEur), { fractionDigits: 0 }))}{" "}
            {t.runway.solvencyEstimate}
          </span>
        </div>
        <span className={`${isWithinLimit ? "bg-sage-100 text-sage-800 border-sage-200" : "bg-rose-100 text-rose-800 border-rose-200"} border text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap self-start sm:self-auto font-mono`}>
          {isWithinLimit ? t.runway.solvencyQualifiedNotice : t.runway.solvencyOverNotice}
        </span>
      </div>
    </div>
  );
}
