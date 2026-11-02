"use client";

import React from "react";
import { Property } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatMoney } from "@/lib/i18n/trip_format";
import { calculateRentalCosts } from "@/lib/calculators/valencia_rental_costs";
import {
  WarsawRentalYieldResult,
  HouseholdIncomeResult,
  CombinedSolvencyResult,
} from "@/lib/calculators/warsaw_rental_yield";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { HousingWarsawYieldCard } from "./HousingWarsawYieldCard";
import { HousingSolvencyCard } from "./HousingSolvencyCard";
import { Coins, ShieldCheck, Home, TrendingUp } from "lucide-react";

export interface HousingStatsHUDProps {
  properties: Property[];
  warsawGrossPln: number;
  onWarsawGrossPlnChange: (val: number) => void;
  warsawCzynszPln: number;
  onWarsawCzynszPlnChange: (val: number) => void;
  warsawTaxRate: number;
  onWarsawTaxRateChange: (val: number) => void;
  warsawReservePln: number;
  onWarsawReservePlnChange: (val: number) => void;
  exchangeRate: number;
  onExchangeRateChange: (val: number) => void;
  warsawYieldResult: WarsawRentalYieldResult;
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
  householdIncomeResult: HouseholdIncomeResult;
  solvencyResult: CombinedSolvencyResult;
  baselineSolvency: CombinedSolvencyResult;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function HousingStatsHUD(props: HousingStatsHUDProps) {
  const { t, language } = useLanguage();
  const euros = (amount: number) => formatMoney(amount, language, { fractionDigits: 0 });
  const zloty = (amount: number) => formatMoney(amount, language, { currency: "PLN", fractionDigits: 0 });

  const totalProps = props.properties.length;
  const avgPrice = totalProps > 0 ? props.properties.reduce((sum, p) => sum + (p.price || 0), 0) / totalProps : 0;
  const avgDeposit = totalProps > 0
    ? props.properties.reduce(
        (sum, p) =>
          sum +
          calculateRentalCosts({
            monthlyRent: p.price,
            contractType: "habitual",
            requestedGuaranteeMonths: p.additionalGuaranteeMonths || 0,
          }).totalDeposit,
        0
      ) / totalProps
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
            <span>{t.housing.statHomes}</span>
            <Home className="w-4 h-4 text-terracotta-600" />
          </div>
          <div className="text-xl font-bold font-mono text-stone-900">{totalProps}</div>
          <div className="text-[10px] text-stone-400 font-mono">
            {t.housing.statAccepted.replace("{count}", String(props.properties.filter((p) => p.status === "accepted" || p.status === "approved").length))}
          </div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
            <span>{t.housing.statAvgRent}</span>
            <Coins className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold font-mono text-stone-900">{euros(Math.round(avgPrice))}</div>
          <div className="text-[10px] text-stone-400 font-mono">{t.housing.approxPerMonth.replace("{amount}", zloty(Math.round(avgPrice * props.exchangeRate)))}</div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
            <span>{t.housing.statAvgDeposit}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold font-mono text-stone-900">{euros(Math.round(avgDeposit))}</div>
          <div className="text-[10px] text-stone-400 font-mono">{t.housing.statDepositHelp}</div>
        </div>

        <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-sm space-y-1 border border-stone-800">
          <div className="flex items-center justify-between text-[11px] text-amber-300 font-semibold">
            <span>{t.housing.statWarsaw}</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-300">{formatMoney(props.warsawYieldResult.netMonthlySurplusEur, language, { isSigned: true })}</div>
          <div className="text-[10px] text-stone-400 font-mono">{t.housing.perMonth.replace("{amount}", formatMoney(props.warsawYieldResult.netMonthlySurplusPln, language, { currency: "PLN", isSigned: true, fractionDigits: 0 }))}</div>
        </div>
      </div>

      <HousingWarsawYieldCard
        warsawGrossPln={props.warsawGrossPln}
        onWarsawGrossPlnChange={props.onWarsawGrossPlnChange}
        warsawCzynszPln={props.warsawCzynszPln}
        onWarsawCzynszPlnChange={props.onWarsawCzynszPlnChange}
        warsawTaxRate={props.warsawTaxRate}
        onWarsawTaxRateChange={props.onWarsawTaxRateChange}
        warsawReservePln={props.warsawReservePln}
        onWarsawReservePlnChange={props.onWarsawReservePlnChange}
        exchangeRate={props.exchangeRate}
        onExchangeRateChange={props.onExchangeRateChange}
        warsawYieldResult={props.warsawYieldResult}
      />

      <HousingSolvencyCard
        patrykIncome={props.patrykIncome}
        onPatrykIncomeChange={props.onPatrykIncomeChange}
        patrykCurrency={props.patrykCurrency}
        onPatrykCurrencyChange={props.onPatrykCurrencyChange}
        marlenaIncome={props.marlenaIncome}
        onMarlenaIncomeChange={props.onMarlenaIncomeChange}
        marlenaCurrency={props.marlenaCurrency}
        onMarlenaCurrencyChange={props.onMarlenaCurrencyChange}
        simDebts={props.simDebts}
        onSimDebtsChange={props.onSimDebtsChange}
        debtsCurrency={props.debtsCurrency}
        onDebtsCurrencyChange={props.onDebtsCurrencyChange}
        includeWarsawInSolvency={props.includeWarsawInSolvency}
        onIncludeWarsawInSolvencyChange={props.onIncludeWarsawInSolvencyChange}
        warsawYieldResult={props.warsawYieldResult}
        householdIncomeResult={props.householdIncomeResult}
        solvencyResult={props.solvencyResult}
        baselineSolvency={props.baselineSolvency}
        profile={props.profile}
        onNavigateTab={props.onNavigateTab}
        onOpenSettings={props.onOpenSettings}
      />
    </div>
  );
}