"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatNumber } from "@/lib/calculators/currency_converter";
import {
  HouseholdIncomeResult,
  CombinedSolvencyResult,
  WarsawRentalYieldResult,
} from "@/lib/calculators/warsaw_rental_yield";
import { Calculator } from "lucide-react";

interface HousingSolvencyCardProps {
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
  baselineSolvency: CombinedSolvencyResult;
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
}: HousingSolvencyCardProps) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";

  return (
    <div className="bg-stone-900 text-white rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-serif font-bold text-white uppercase tracking-wider">
            {t.housing.solvencySimulatorTitle}
          </h3>
        </div>

        <label className="flex items-center gap-2 cursor-pointer bg-stone-800 border border-stone-700 px-3 py-1.5 rounded-xl text-xs hover:border-amber-500 transition-colors">
          <input
            type="checkbox"
            checked={includeWarsawInSolvency}
            onChange={(e) => onIncludeWarsawInSolvencyChange(e.target.checked)}
            className="accent-amber-500 rounded cursor-pointer"
          />
          <span className="text-amber-200 font-semibold">
            {t.housing.includeWarsawToggle} (+€{warsawYieldResult.netMonthlySurplusEur.toFixed(0)}/mo)
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start text-xs">
        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400"></span> Patryk: Dochód Netto
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={patrykIncome}
              onChange={(e) => onPatrykIncomeChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono"
            />
            <select
              value={patrykCurrency}
              onChange={(e) => onPatrykCurrencyChange(e.target.value as "EUR" | "PLN")}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-sky-300 font-bold font-mono cursor-pointer"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-pink-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-400"></span> Marlena: Dochód Netto
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={marlenaIncome}
              onChange={(e) => onMarlenaIncomeChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono"
            />
            <select
              value={marlenaCurrency}
              onChange={(e) => onMarlenaCurrencyChange(e.target.value as "EUR" | "PLN")}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-pink-300 font-bold font-mono cursor-pointer"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 bg-stone-800 p-3.5 rounded-2xl border border-stone-700">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-stone-300">{isPl ? "Zobowiązania / Kredyty" : "Existing Debts"}</label>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={simDebts}
              onChange={(e) => onSimDebtsChange(Number(e.target.value) || 0)}
              className="w-full bg-stone-900 border border-stone-700 rounded-xl px-2.5 py-1.5 text-sm text-white font-mono"
            />
            <select
              value={debtsCurrency}
              onChange={(e) => onDebtsCurrencyChange(e.target.value as "EUR" | "PLN")}
              className="bg-stone-900 border border-stone-700 rounded-xl px-2 py-1.5 text-xs text-stone-300 font-bold font-mono cursor-pointer"
            >
              <option value="EUR">EUR (€)</option>
              <option value="PLN">PLN (zł)</option>
            </select>
          </div>
        </div>

        <div className="bg-stone-950 text-white rounded-2xl p-4 text-xs space-y-2 border border-stone-800">
          <div className="border-b border-stone-800 pb-1.5">
            <div className="text-[10px] text-stone-400 uppercase font-serif font-bold tracking-wider">{isPl ? "Łączna Baza Netto:" : "Total Household Net:"}</div>
            <div className="text-sm font-extrabold text-white font-mono mt-0.5">
              €{formatNumber(householdIncomeResult.totalHouseholdIncomeEur, 2)}
            </div>
          </div>
          <div className="flex justify-between items-center text-stone-300">
            <span className="text-[11px] font-medium">{t.housing.maxAffordableRent}:</span>
            <strong className="text-amber-400 font-mono text-sm font-bold">€{formatNumber(solvencyResult.maxAllowedRentEur)}/mo</strong>
          </div>
          <div className="flex justify-between items-center text-stone-400 text-[10px] pt-1 border-t border-stone-800">
            <span>Benchmark (€1 200):</span>
            <span className="text-amber-400 font-bold font-mono">{solvencyResult.dtiPercentage}% DTI</span>
          </div>
        </div>
      </div>
    </div>
  );
}
