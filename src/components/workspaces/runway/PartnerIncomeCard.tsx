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
  formatNumber,
} from "@/lib/calculators/currency_converter";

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
  { rate: 0.12, label: "12% (IT / Software)" },
  { rate: 0.085, label: "8.5% (Services)" },
  { rate: 0.14, label: "14% (Health / Eng)" },
  { rate: 0.15, label: "15% (Standard)" },
  { rate: 0.17, label: "17% (Professions)" },
];

const ZUS_OPTIONS: { id: ZusOption; pl: string; en: string }[] = [
  { id: "standard", pl: "Pełny (1600)", en: "Full (1.6k)" },
  { id: "maly_zus", pl: "Mały (430)", en: "Small (430)" },
  { id: "ulga_na_start", pl: "Ulga (0 zł)", en: "Start (0 zł)" },
  { id: "custom", pl: "Własna", en: "Custom" },
];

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
            {partner}&apos;s Income
            <span className="text-[10px] font-mono font-normal text-stone-500">({isB2B ? `B2B ${taxForm.toUpperCase()}` : "Flat Net"})</span>
          </h3>
        </div>

        {/* 2-Pill Segmented Regime Toggle */}
        <div className="flex items-center bg-stone-100 p-1 rounded-2xl border border-stone-200 shadow-inner min-h-[40px]">
          <button type="button" onClick={() => onRegimeChange(`b2b_${taxForm}` as IncomeRegime)} className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${isB2B ? "bg-white text-stone-900 shadow-sm border border-stone-200" : "text-stone-700 hover:text-stone-900"}`}>B2B</button>
          <button type="button" onClick={() => onRegimeChange("flat_net")} className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${!isB2B ? "bg-white text-stone-900 shadow-sm border border-stone-200" : "text-stone-700 hover:text-stone-900"}`}>{language === "pl" ? "Pensja Netto" : "Flat Net"}</button>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        <DualCurrencyInput label={isB2B ? t.runway.grossInvoicing : t.runway.netTakeHome} value={amount} currency={currency} exchangeRate={exchangeRate} onValueChange={onAmountChange} onCurrencyChange={onCurrencyChange} required />

        {/* Net Take-Home Hero Box */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="flex justify-between items-center text-[10px] font-mono text-stone-500 uppercase tracking-wider">
            <span>{t.runway.netTakeHome}</span>
            {isB2B && <span className="text-amber-800 font-bold">Tax: {earnings.effectiveTaxRatePercentage.toFixed(1)}%</span>}
          </div>
          <div className="text-lg font-serif font-bold text-stone-900 font-mono">
            €{formatNumber(earnings.netMonthlyEur, 2)}{" "}
            <span className="text-xs font-normal text-stone-500 font-mono">/ mo (≈ {formatNumber(earnings.netMonthlyPln)} zł)</span>
          </div>
        </div>

        {/* Expandable Tax & Deductions Drawer for B2B */}
        {isB2B && (
          <div className="pt-1">
            <button type="button" onClick={() => setIsTaxDrawerOpen(!isTaxDrawerOpen)} className="w-full flex items-center justify-between text-stone-600 hover:text-stone-900 font-medium text-xs bg-stone-50 hover:bg-stone-100 border border-stone-200 px-3 py-2 rounded-xl cursor-pointer transition-colors min-h-[40px]">
              <span className="flex items-center gap-1.5 font-mono text-[11px]"><Settings2 className="w-3.5 h-3.5 text-stone-500" />{t.runway.configTaxDrawer}</span>
              {isTaxDrawerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {isTaxDrawerOpen && (
              <div className="mt-2.5 p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-3 animate-in fade-in duration-150">
                <div>
                  <label className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.taxFormLabel}</label>
                  <select value={taxForm} onChange={(e) => handleTaxFormSelect(e.target.value as PolishTaxForm)} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]">
                    <option value="ryczalt">{t.runway.taxFormRyczalt}</option>
                    <option value="linear">{t.runway.taxFormLinear}</option>
                    <option value="scale">{t.runway.taxFormScale}</option>
                  </select>
                </div>

                {taxForm === "ryczalt" ? (
                  <div>
                    <label className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.ryczaltRate}</label>
                    <select value={ryczaltRate} onChange={(e) => onRyczaltRateChange(Number(e.target.value))} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]">
                      {RYCZALT_OPTIONS.map((opt) => (<option key={opt.rate} value={opt.rate}>{opt.label}</option>))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.deductibleCostsLabel}</label>
                    <input type="number" min="0" value={deductibleCostsPln} onChange={(e) => onDeductibleCostsPlnChange?.(Math.max(0, Number(e.target.value) || 0))} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]" />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-stone-700 font-semibold mb-1">{t.runway.zusTypeLabel}</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-1.5">
                    {ZUS_OPTIONS.map((opt) => (
                      <button key={opt.id} type="button" onClick={() => handleZusOptionSelect(opt.id)} className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer font-mono text-center ${zusType === opt.id ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"}`}>
                        {language === "pl" ? opt.pl : opt.en}
                      </button>
                    ))}
                  </div>
                  {zusType === "custom" && (
                    <input type="number" min="0" value={zusSocialPln} onChange={(e) => onZusSocialPlnChange(Math.max(0, Number(e.target.value) || 0))} placeholder={t.runway.customZusPln} className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px] mt-1" />
                  )}
                </div>

                <div className="pt-2 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono text-stone-600 bg-white/60 p-2 rounded-xl">
                  <div><span className="text-stone-400 block uppercase">Base</span><span className="font-bold text-stone-800">{formatNumber(earnings.taxableBasePln)} zł</span></div>
                  <div><span className="text-stone-400 block uppercase">Tax</span><span className="font-bold text-amber-700">-{formatNumber(earnings.incomeTaxPln)} zł</span></div>
                  <div><span className="text-stone-400 block uppercase">ZUS</span><span className="font-bold text-stone-700">-{formatNumber(earnings.zusSocialPln)} zł</span></div>
                  <div><span className="text-stone-400 block uppercase">Health</span><span className="font-bold text-stone-700">-{formatNumber(earnings.healthContributionPln)} zł</span></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
