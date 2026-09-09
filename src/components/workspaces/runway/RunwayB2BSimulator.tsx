"use client";

import React from "react";
import {
  convertEurToPln,
  formatNumber,
  calculatePolishB2BNetEarnings,
  calculateDualCurrencyRunway,
} from "@/lib/calculators/currency_converter";
import {
  calculateWarsawRentalYield,
  DEFAULT_RYCZALT_TAX_RATE,
} from "@/lib/calculators/warsaw_rental_yield";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Calculator, Building2, ShieldCheck } from "lucide-react";

export interface RunwayB2BSimulatorProps {
  exchangeRate: number;
  onExchangeRateChange: (rate: number) => void;
  grossPlnInvoice: number;
  onGrossPlnInvoiceChange: (amount: number) => void;
  ryczaltRate: number;
  onRyczaltRateChange: (rate: number) => void;
  valenciaBurnEur: number;
  onValenciaBurnEurChange?: (burn: number) => void;
  warsawGrossRentPln: number;
  onWarsawGrossRentPlnChange: (rent: number) => void;
  warsawCzynszPln: number;
  onWarsawCzynszPlnChange: (czynsz: number) => void;
  warsawTaxRate?: number;
  includeWarsawYield: boolean;
  onIncludeWarsawYieldChange: (include: boolean) => void;
  targetBudget?: number;
}

export function RunwayB2BSimulator({
  exchangeRate,
  onExchangeRateChange,
  grossPlnInvoice,
  onGrossPlnInvoiceChange,
  ryczaltRate,
  onRyczaltRateChange,
  valenciaBurnEur,
  warsawGrossRentPln,
  onWarsawGrossRentPlnChange,
  warsawCzynszPln,
  onWarsawCzynszPlnChange,
  warsawTaxRate = DEFAULT_RYCZALT_TAX_RATE,
  includeWarsawYield,
  onIncludeWarsawYieldChange,
  targetBudget = 9000,
}: RunwayB2BSimulatorProps) {
  const { t, language } = useLanguage();

  const b2bResult = calculatePolishB2BNetEarnings({
    grossMonthlyPln: grossPlnInvoice,
    ryczaltTaxRate: ryczaltRate,
    zusSocialPln: 1600,
    healthContributionPln: 700,
    exchangeRate,
  });

  const warsawYieldResult = calculateWarsawRentalYield({
    grossRentPln: warsawGrossRentPln,
    czynszAdminFeePln: warsawCzynszPln,
    ryczaltTaxRate: warsawTaxRate,
    maintenanceReservePln: 0,
    exchangeRate,
  });

  const activeWarsawYieldEur = includeWarsawYield ? warsawYieldResult.netMonthlySurplusEur : 0;
  const combinedNetMonthlyIncomeEur = Math.round((b2bResult.netMonthlyEur + activeWarsawYieldEur) * 100) / 100;

  const runwayCalculation = calculateDualCurrencyRunway({
    totalRunwayEur: targetBudget,
    netMonthlyIncomeEur: combinedNetMonthlyIncomeEur,
    valenciaMonthlyBurnEur: valenciaBurnEur,
    exchangeRate,
  });

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4" data-testid="runway-b2b-simulator">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-terracotta-600" />
          <h3 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider">
            🇵🇱 ➔ 🇪🇸 {t.runway.b2bSimulatorTitle}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-stone-500 font-medium font-mono">{t.runway.exchangeRate}:</span>
          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 px-3 py-1 rounded-full font-mono text-stone-900 font-bold shadow-2xs">
            1 EUR =
            <input
              aria-label="Exchange Rate EUR to PLN"
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => onExchangeRateChange(Number(e.target.value) || 4.30)}
              className="w-12 bg-transparent text-amber-900 text-xs font-mono font-bold focus:outline-none text-right"
            />
            PLN
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        {/* Box 1: B2B Invoicing */}
        <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
          <label className="text-stone-700 font-semibold block">
            {t.runway.monthlyGrossPln}
          </label>
          <input
            aria-label={t.runway.monthlyGrossPln}
            type="number"
            step="500"
            value={grossPlnInvoice}
            onChange={(e) => onGrossPlnInvoiceChange(Number(e.target.value) || 0)}
            className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono text-sm font-bold shadow-2xs"
          />
          <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1">
            <span>{t.runway.ryczaltRate}:</span>
            <select
              aria-label={t.runway.ryczaltRate}
              value={ryczaltRate}
              onChange={(e) => onRyczaltRateChange(Number(e.target.value))}
              className="bg-white border border-stone-200 text-stone-700 text-[10px] rounded-lg px-2 py-0.5 shadow-2xs cursor-pointer"
            >
              <option value={0.12}>12% Ryczałt (IT / Dev)</option>
              <option value={0.085}>8.5% Ryczałt (Services)</option>
              <option value={0.19}>19% Linear Tax</option>
            </select>
          </div>
          <div className="text-[10px] text-sky-800 font-mono mt-1 pt-1.5 border-t border-stone-200 font-medium">
            Net B2B: {formatNumber(b2bResult.netMonthlyPln)} PLN (≈ €{b2bResult.netMonthlyEur.toFixed(2)})
          </div>
        </div>

        {/* Box 2: Warsaw Apartment Passive Yield */}
        <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
          <div className="flex items-center justify-between">
            <label className="text-stone-700 font-semibold flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-sage-600" />
              {t.runway.warsawYieldTitle}
            </label>
            <label className="flex items-center gap-1 cursor-pointer text-[10px] text-sage-800 font-medium">
              <input
                type="checkbox"
                checked={includeWarsawYield}
                onChange={(e) => onIncludeWarsawYieldChange(e.target.checked)}
                className="accent-sage-600 rounded"
              />
              {language === "pl" ? "Uwzględnij" : "Include"}
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              aria-label="Warsaw Gross Rent PLN"
              type="number"
              step="100"
              value={warsawGrossRentPln}
              onChange={(e) => onWarsawGrossRentPlnChange(Number(e.target.value) || 0)}
              placeholder="Gross PLN"
              className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
            />
            <input
              aria-label="Warsaw Czynsz PLN"
              type="number"
              step="50"
              value={warsawCzynszPln}
              onChange={(e) => onWarsawCzynszPlnChange(Number(e.target.value) || 0)}
              placeholder="Czynsz PLN"
              className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-stone-500 font-mono">
            <span>Gross: {warsawGrossRentPln}</span>
            <span>Czynsz: -{warsawCzynszPln}</span>
          </div>
          <div className="text-[10px] text-sage-800 font-mono mt-1 pt-1.5 border-t border-stone-200 font-medium">
            Surplus: +{formatNumber(warsawYieldResult.netMonthlySurplusPln)} PLN (≈ +€{warsawYieldResult.netMonthlySurplusEur.toFixed(2)}/mo)
          </div>
        </div>

        {/* Box 3: Combined Monthly Take-Home */}
        <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
          <div className="text-[10px] text-stone-500 uppercase font-mono font-bold tracking-wider">
            {t.runway.combinedMonthlyIncome}
          </div>
          <div className="text-lg font-serif font-bold text-stone-900 font-mono">
            €{formatNumber(combinedNetMonthlyIncomeEur, 2)} <span className="text-xs text-stone-500 font-normal">/ mo</span>
          </div>
          <div className="text-xs font-bold text-sage-800 font-mono">
            ≈ {formatNumber(convertEurToPln(combinedNetMonthlyIncomeEur, exchangeRate))} PLN / mo
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">
            B2B (€{b2bResult.netMonthlyEur.toFixed(0)}) + Yield ({includeWarsawYield ? `+€${warsawYieldResult.netMonthlySurplusEur.toFixed(0)}` : "€0"})
          </div>
        </div>

        {/* Box 4: Valencia Living Cashflow & Surplus */}
        <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
          <div className="text-[10px] text-stone-500 uppercase font-mono font-bold tracking-wider">
            {language === "pl" ? "Miesięczna Nadwyżka w Walencji" : "Valencia Monthly Surplus"}
          </div>
          <div className="text-lg font-serif font-bold text-sage-700 font-mono">
            +€{formatNumber(runwayCalculation.monthlySavingsEur)} <span className="text-xs text-stone-500 font-normal">/ mo</span>
          </div>
          <div className="text-[11px] text-stone-600 font-mono">
            ≈ +{formatNumber(runwayCalculation.monthlySavingsPln)} PLN / mo
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">
            {language === "pl" ? `Po szacowanych kosztach życia €${valenciaBurnEur}/mies.` : `After €${valenciaBurnEur}/mo estimated Spain burn`}
          </div>
        </div>
      </div>

      {/* Reverse DTI Seguro de Impago Indicator */}
      <div className="bg-sage-50 border border-sage-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sage-700 flex-shrink-0" />
          <span className="text-stone-800 leading-relaxed">
            {language === "pl" ? (
              <>Dla <strong>czynszu €1 200/mies. w Walencji</strong> (maks. 35% DTI), łączny dochód netto wynosi <strong>€{formatNumber(combinedNetMonthlyIncomeEur)}/mies.</strong>, dając margines bezpieczeństwa <strong>+€{(combinedNetMonthlyIncomeEur * 0.35 - 1200).toFixed(2)}/mies.</strong> w hiszpańskim Seguro de Impago.</>
            ) : (
              <>For a <strong>€1,200/mo Valencia rental</strong> (35% DTI max), total household disposable is <strong>€{formatNumber(combinedNetMonthlyIncomeEur)}/mo</strong>, leaving a safety solvency margin of <strong>+€{(combinedNetMonthlyIncomeEur * 0.35 - 1200).toFixed(2)}/mo</strong> under Spanish Seguro de Impago.</>
            )}
          </span>
        </div>
        <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap self-start sm:self-auto font-mono">
          {language === "pl" ? "✓ Wypłacalność Zatwierdzona" : "✓ Solvency Approved"}
        </span>
      </div>
    </div>
  );
}
