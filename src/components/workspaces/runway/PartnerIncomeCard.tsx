"use client";

import React, { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { User, Settings2, ChevronDown, ChevronUp } from "lucide-react";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import {
  PartnerEarningsResult,
  IncomeRegime,
  PolishTaxForm,
  ZusOption,
  STATUTORY_ZUS_RATES,
} from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";

export interface PartnerIncomeCardProps {
  partner: "Patryk" | "Marlena";
  regime: IncomeRegime;
  onRegimeChange: (regime: IncomeRegime) => void;
  taxForm?: PolishTaxForm;
  onTaxFormChange?: (taxForm: PolishTaxForm) => void;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  amount: number;
  onAmountChange: (amount: number) => void;
  ryczaltRate: number;
  onRyczaltRateChange: (rate: number) => void;
  deductibleCostsPln?: number;
  onDeductibleCostsPlnChange?: (costs: number) => void;
  zusType?: ZusOption;
  onZusTypeChange?: (type: ZusOption) => void;
  zusSocialPln: number;
  onZusSocialPlnChange: (zus: number) => void;
  healthPln?: number;
  onHealthPlnChange?: (health: number) => void;
  earnings: PartnerEarningsResult;
  exchangeRate: number;
}

const RYCZALT_OPTIONS = [
  { rate: 0.12, labelKey: "ryczaltRate12" },
  { rate: 0.085, labelKey: "ryczaltRate85" },
  { rate: 0.14, labelKey: "ryczaltRate14" },
  { rate: 0.15, labelKey: "ryczaltRate15" },
  { rate: 0.17, labelKey: "ryczaltRate17" },
] as const;

const ZUS_OPTIONS = [
  { id: "standard", labelKey: "zusStandard", amountPln: STATUTORY_ZUS_RATES.standard },
  { id: "maly_zus", labelKey: "zusMalyZus", amountPln: STATUTORY_ZUS_RATES.maly_zus },
  { id: "ulga_na_start", labelKey: "zusUlgaNaStart", amountPln: STATUTORY_ZUS_RATES.ulga_na_start },
  { id: "custom", labelKey: "zusCustom", amountPln: null },
] as const;

export function PartnerIncomeCard({
  partner,
  regime,
  onRegimeChange,
  taxForm = "ryczalt",
  onTaxFormChange,
  currency,
  onCurrencyChange,
  amount,
  onAmountChange,
  ryczaltRate,
  onRyczaltRateChange,
  deductibleCostsPln = 0,
  onDeductibleCostsPlnChange,
  zusType = "standard",
  onZusTypeChange,
  zusSocialPln,
  onZusSocialPlnChange,
  earnings,
  exchangeRate,
}: PartnerIncomeCardProps) {
  const { t, language } = useLanguage();
  const [isTaxDrawerOpen, setIsTaxDrawerOpen] = useState(false);
  const isPatryk = partner === "Patryk";
  const isB2B = regime !== "flat_net";
  const zloty = (amount: number) => formatMoney(amount || 0, language, { currency: "PLN", fractionDigits: 0 });
  const taxFormLabels = { ryczalt: t.runway.taxFormRyczalt, linear: t.runway.taxFormLinear, scale: t.runway.taxFormScale };

  const handleTaxFormSelect = (newForm: PolishTaxForm) => {
    onTaxFormChange?.(newForm);
    onRegimeChange(`b2b_${newForm}` as IncomeRegime);
  };

  const handleZusOptionSelect = (opt: ZusOption) => {
    onZusTypeChange?.(opt);
    if (opt === "standard") onZusSocialPlnChange(STATUTORY_ZUS_RATES.standard);
    else if (opt === "maly_zus") onZusSocialPlnChange(STATUTORY_ZUS_RATES.maly_zus);
    else if (opt === "ulga_na_start") onZusSocialPlnChange(STATUTORY_ZUS_RATES.ulga_na_start);
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4" data-testid={`partner-income-card-${partner.toLowerCase()}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${isPatryk ? "bg-amber-100 text-amber-900 border border-amber-200" : "bg-emerald-100 text-emerald-900 border border-emerald-200"}`}>
            <User className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            {t.runway.incomeTitle.replace("{name}", partner)}
            <span className="text-[10px] font-normal text-stone-500">({isB2B ? `${t.runway.regimeB2b}: ${taxFormLabels[taxForm]}` : t.runway.flatNetRegimeLabel})</span>
          </h3>
        </div>

        {/* 2-Pill Segmented Regime Toggle */}
        <div role="group" aria-label={t.runway.toggleRegime} className="flex items-center bg-stone-100 p-1 rounded-2xl border border-stone-200 shadow-inner">
          <button type="button" aria-pressed={isB2B} onClick={() => onRegimeChange(`b2b_${taxForm}` as IncomeRegime)} className={`min-h-[44px] px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${isB2B ? "bg-white text-stone-900 shadow-sm border border-stone-200" : "text-stone-700 hover:text-stone-900"}`}>{t.runway.regimeB2b}</button>
          <button type="button" aria-pressed={!isB2B} onClick={() => onRegimeChange("flat_net")} className={`min-h-[44px] px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${!isB2B ? "bg-white text-stone-900 shadow-sm border border-stone-200" : "text-stone-700 hover:text-stone-900"}`}>{t.runway.flatNetRegimeLabel}</button>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        <DualCurrencyInput label={isB2B ? t.runway.grossInvoicing : t.runway.netTakeHome} value={amount} currency={currency} exchangeRate={exchangeRate} onValueChange={onAmountChange} onCurrencyChange={onCurrencyChange} required />

        {/* Net Take-Home Hero Box */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="flex justify-between items-center text-[10px] font-mono text-stone-500 uppercase tracking-wider">
            <span>{t.runway.netTakeHome}</span>
            {isB2B && <span className="text-amber-800 font-bold">{t.runway.taxShare.replace("{percent}", earnings.effectiveTaxRatePercentage.toLocaleString(language === "pl" ? "pl-PL" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}</span>}
          </div>
          <div className="text-lg font-serif font-bold text-stone-900 font-mono">
            {formatMoney(earnings.netMonthlyEur, language)}{" "}
            <span className="text-xs font-normal text-stone-500 font-mono">(≈ {zloty(earnings.netMonthlyPln)})</span>
          </div>
        </div>

        {/* Expandable Tax & Deductions Drawer for B2B */}
        {isB2B && (
          <div className="pt-1">
            <button type="button" onClick={() => setIsTaxDrawerOpen(!isTaxDrawerOpen)} aria-expanded={isTaxDrawerOpen} className="w-full flex items-center justify-between text-stone-600 hover:text-stone-900 font-medium text-xs bg-stone-50 hover:bg-stone-100 border border-stone-200 px-3 py-2 rounded-xl cursor-pointer transition-colors min-h-[44px]">
              <span className="flex items-center gap-1.5 font-mono text-[11px]"><Settings2 className="w-3.5 h-3.5 text-stone-500" />{t.runway.configTaxDrawer}</span>
              {isTaxDrawerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {isTaxDrawerOpen && (
              <div className="mt-2.5 p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-3 animate-in fade-in duration-150">
                <div>
                  <label htmlFor={`${partner}-tax-form`} className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.taxFormLabel}</label>
                  <select id={`${partner}-tax-form`} value={taxForm} onChange={(e) => handleTaxFormSelect(e.target.value as PolishTaxForm)} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[44px]">
                    <option value="ryczalt">{t.runway.taxFormRyczalt}</option>
                    <option value="linear">{t.runway.taxFormLinear}</option>
                    <option value="scale">{t.runway.taxFormScale}</option>
                  </select>
                </div>

                {taxForm === "ryczalt" ? (
                  <div>
                    <label htmlFor={`${partner}-ryczalt`} className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.ryczaltRate}</label>
                    <select id={`${partner}-ryczalt`} value={ryczaltRate} onChange={(e) => onRyczaltRateChange(Number(e.target.value))} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[44px]">
                      {RYCZALT_OPTIONS.map((opt) => (<option key={opt.rate} value={opt.rate}>{t.runway[opt.labelKey]}</option>))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label htmlFor={`${partner}-costs`} className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.deductibleCostsLabel}</label>
                    <input id={`${partner}-costs`} type="number" min="0" value={deductibleCostsPln} onChange={(e) => onDeductibleCostsPlnChange?.(Math.max(0, Number(e.target.value) || 0))} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[44px]" />
                  </div>
                )}

                <div>
                  <span className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.zusTypeLabel}</span>
                  <div role="group" aria-label={t.runway.zusTypeLabel} className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-1.5">
                    {ZUS_OPTIONS.map((opt) => (
                      <button key={opt.id} type="button" aria-pressed={zusType === opt.id} onClick={() => handleZusOptionSelect(opt.id)} className={`min-h-[44px] px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer font-mono text-center ${zusType === opt.id ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"}`}>
                        {opt.amountPln === null ? t.runway[opt.labelKey] : t.runway[opt.labelKey].replace("{amount}", zloty(opt.amountPln))}
                      </button>
                    ))}
                  </div>
                  {zusType === "custom" && (
                    <input type="number" min="0" value={zusSocialPln} onChange={(e) => onZusSocialPlnChange(Math.max(0, Number(e.target.value) || 0))} placeholder={t.runway.customZusPln} aria-label={t.runway.customZusPln} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[44px] mt-1" />
                  )}
                </div>

                <div className="pt-2 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono text-stone-600 bg-white/60 p-2 rounded-xl">
                  <div><span className="text-stone-400 block">{t.runway.taxableBase}</span><span className="font-bold text-stone-800">{zloty(earnings.taxableBasePln)}</span></div>
                  <div><span className="text-stone-400 block">{t.runway.incomeTax}</span><span className="font-bold text-amber-700">{zloty(-earnings.incomeTaxPln)}</span></div>
                  <div><span className="text-stone-400 block">ZUS</span><span className="font-bold text-stone-700">{zloty(-earnings.zusSocialPln)}</span></div>
                  <div><span className="text-stone-400 block">{t.runway.healthContributionCalculated}</span><span className="font-bold text-stone-700">{zloty(-earnings.healthContributionPln)}</span></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
