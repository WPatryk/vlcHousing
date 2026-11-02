"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatMoney } from "@/lib/i18n/trip_format";
import { BENCHMARK_RENT_EUR } from "./useHousingWorkspace";
import {
  HouseholdIncomeResult,
  CombinedSolvencyResult,
  WarsawRentalYieldResult,
} from "@/lib/calculators/warsaw_rental_yield";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { Calculator, Sparkles, CreditCard, Settings, ArrowUpRight } from "lucide-react";

export interface HousingSolvencyCardProps {
  patrykIncome: number;
  onPatrykIncomeChange: (val: number) => void;
  patrykCurrency: "EUR" | "PLN";
  onPatrykCurrencyChange: (val: "EUR" | "PLN") => void;
  marlenaIncome: number;
  onMarlenaIncomeChange: (val: number) => void;
  marlenaCurrency: "EUR" | "PLN";
  onMarlenaCurrencyChange: (val: "EUR" | "PLN") => void;
  simDebts: number;
  onSimDebtsChange: (val: number) => void;
  debtsCurrency: "EUR" | "PLN";
  onDebtsCurrencyChange: (val: "EUR" | "PLN") => void;
  includeWarsawInSolvency: boolean;
  onIncludeWarsawInSolvencyChange: (val: boolean) => void;
  warsawYieldResult: WarsawRentalYieldResult;
  householdIncomeResult: HouseholdIncomeResult;
  solvencyResult: CombinedSolvencyResult;
  baselineSolvency?: CombinedSolvencyResult;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function HousingSolvencyCard({
  patrykIncome,
  onPatrykIncomeChange,
  patrykCurrency,
  onPatrykCurrencyChange,
  marlenaIncome,
  onMarlenaIncomeChange,
  marlenaCurrency,
  onMarlenaCurrencyChange,
  simDebts,
  onSimDebtsChange,
  debtsCurrency,
  onDebtsCurrencyChange,
  includeWarsawInSolvency,
  onIncludeWarsawInSolvencyChange,
  warsawYieldResult,
  householdIncomeResult,
  solvencyResult,
  profile,
  onNavigateTab,
  onOpenSettings,
}: HousingSolvencyCardProps) {
  const { t, language } = useLanguage();
  const euros = (amount: number, fractionDigits?: number) => formatMoney(amount, language, { fractionDigits });
  const percent = (value: number) => value.toLocaleString(language === "pl" ? "pl-PL" : "en-GB");

  const handleNavigateRunway = () => {
    if (onNavigateTab) {
      onNavigateTab("runway");
    } else if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "runway");
      window.location.href = url.toString();
    }
  };

  return (
    <div className="bg-stone-900 text-white rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 border border-stone-800">
      {/* Top Header & Single Source of Truth Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
            <Calculator className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-serif font-bold text-white uppercase tracking-wider">
            {t.housing.solvencySimulatorTitle}
          </h3>
          <span
            data-testid="housing-solvency-sync-badge"
            className="inline-flex items-center gap-1 bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 text-[10px] font-semibold px-2 py-0.5 rounded-full"
          >
            <Sparkles className="w-3 h-3 text-emerald-400" />
            {t.housing.savedBadge}
          </span>
          <p className="w-full text-[11px] text-stone-300 leading-relaxed">{t.housing.solvencySimulatorSub}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleNavigateRunway}
            className="min-h-[44px] px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-amber-300 border border-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.nav.runway}</span>
            <ArrowUpRight className="w-3 h-3 opacity-70" />
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-stone-400" />
              <span>{t.housing.taxSettings}</span>
            </button>
          )}

          <label className="flex items-center gap-2 cursor-pointer bg-stone-800 border border-stone-700 px-3 py-1.5 rounded-xl text-xs hover:border-amber-500 transition-colors min-h-[44px]">
            <input
              type="checkbox"
              checked={includeWarsawInSolvency}
              onChange={(e) => onIncludeWarsawInSolvencyChange(e.target.checked)}
              className="accent-amber-500 rounded cursor-pointer min-h-[16px] min-w-[16px]"
            />
            <span className="text-amber-200 font-semibold">
              {t.housing.countWarsaw.replace("{amount}", euros(warsawYieldResult.netMonthlySurplusEur, 0))}
            </span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start text-xs">
        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label htmlFor="housing-patryk-income" className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400"></span> {t.housing.patrykNet}
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              id="housing-patryk-income"
              type="number"
              value={patrykIncome}
              onChange={(e) => onPatrykIncomeChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono min-h-[44px]"
            />
            <select
              value={patrykCurrency}
              onChange={(e) => onPatrykCurrencyChange(e.target.value as "EUR" | "PLN")}
              aria-label={t.housing.currencyFor.replace("{field}", t.housing.patrykNet)}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-sky-300 font-bold font-mono cursor-pointer min-h-[44px]"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label htmlFor="housing-marlena-income" className="text-[11px] font-bold text-pink-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-400"></span> {t.housing.marlenaNet}
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              id="housing-marlena-income"
              type="number"
              value={marlenaIncome}
              onChange={(e) => onMarlenaIncomeChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono min-h-[44px]"
            />
            <select
              value={marlenaCurrency}
              onChange={(e) => onMarlenaCurrencyChange(e.target.value as "EUR" | "PLN")}
              aria-label={t.housing.currencyFor.replace("{field}", t.housing.marlenaNet)}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-pink-300 font-bold font-mono cursor-pointer min-h-[44px]"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label htmlFor="housing-debts" className="text-[11px] font-bold text-stone-300">{t.housing.debts}</label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              id="housing-debts"
              type="number"
              value={simDebts}
              onChange={(e) => onSimDebtsChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono min-h-[44px]"
            />
            <select
              value={debtsCurrency}
              onChange={(e) => onDebtsCurrencyChange(e.target.value as "EUR" | "PLN")}
              aria-label={t.housing.currencyFor.replace("{field}", t.housing.debts)}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-stone-300 font-bold font-mono cursor-pointer min-h-[44px]"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="bg-stone-950 text-white rounded-2xl p-4 text-xs space-y-2 border border-stone-800">
          <div className="border-b border-stone-800 pb-1.5">
            <div className="text-[10px] text-stone-400 uppercase font-serif font-bold tracking-wider">{t.housing.householdNet}:</div>
            <div className="text-sm font-extrabold text-white font-mono mt-0.5">
              {euros(householdIncomeResult.totalHouseholdIncomeEur)}
            </div>
          </div>
          <div className="flex flex-wrap justify-between items-center gap-x-2 text-stone-300">
            <span className="text-[11px] font-medium">{t.housing.maxAffordableRent}:</span>
            <strong className="text-amber-400 font-mono text-sm font-bold">{t.housing.perMonth.replace("{amount}", euros(solvencyResult.maxAllowedRentEur, 0))}</strong>
          </div>
          <div className="text-amber-400 text-[10px] pt-1 border-t border-stone-800 font-bold">
            {t.housing.exampleRent.replace("{amount}", euros(BENCHMARK_RENT_EUR, 0)).replace("{percent}", percent(solvencyResult.dtiPercentage))}
          </div>
        </div>
      </div>
    </div>
  );
}