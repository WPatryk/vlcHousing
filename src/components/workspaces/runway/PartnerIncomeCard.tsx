"use client";

import React, { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { User, Settings2, ChevronDown, ChevronUp } from "lucide-react";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import {
  PartnerEarningsResult,
  IncomeRegime,
  formatNumber,
} from "@/lib/calculators/currency_converter";

export interface PartnerIncomeCardProps {
  partner: "Patryk" | "Marlena";
  regime: IncomeRegime;
  onRegimeChange: (regime: IncomeRegime) => void;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  amount: number;
  onAmountChange: (amount: number) => void;
  ryczaltRate: number;
  onRyczaltRateChange: (rate: number) => void;
  zusSocialPln: number;
  onZusSocialPlnChange: (zus: number) => void;
  healthPln: number;
  onHealthPlnChange: (health: number) => void;
  earnings: PartnerEarningsResult;
  exchangeRate: number;
}

export function PartnerIncomeCard({
  partner,
  regime,
  onRegimeChange,
  currency,
  onCurrencyChange,
  amount,
  onAmountChange,
  ryczaltRate,
  onRyczaltRateChange,
  zusSocialPln,
  onZusSocialPlnChange,
  healthPln,
  onHealthPlnChange,
  earnings,
  exchangeRate,
}: PartnerIncomeCardProps) {
  const { t, language } = useLanguage();
  const [isTaxDrawerOpen, setIsTaxDrawerOpen] = useState(false);
  const isPatryk = partner === "Patryk";

  return (
    <div
      className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
      data-testid={`partner-income-card-${partner.toLowerCase()}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
              isPatryk ? "bg-amber-100 text-amber-900 border border-amber-200" : "bg-emerald-100 text-emerald-900 border border-emerald-200"
            }`}
          >
            <User className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
              {partner}&apos;s Income
              <span className="text-[10px] font-mono font-normal text-stone-500">
                ({regime === "b2b_ryczalt" ? "B2B Ryczałt" : "Flat Net"})
              </span>
            </h3>
          </div>
        </div>

        {/* Regime Toggle */}
        <div className="flex items-center bg-stone-100 p-1 rounded-2xl border border-stone-200 shadow-inner min-h-[40px]">
          <button
            type="button"
            onClick={() => onRegimeChange("b2b_ryczalt")}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${
              regime === "b2b_ryczalt"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            {language === "pl" ? "B2B Ryczałt" : "B2B Ryczałt"}
          </button>
          <button
            type="button"
            onClick={() => onRegimeChange("flat_net")}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${
              regime === "flat_net"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            {language === "pl" ? "Pensja Netto" : "Flat Net"}
          </button>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        <DualCurrencyInput
          label={regime === "b2b_ryczalt" ? t.runway.grossInvoicing : t.runway.netTakeHome}
          value={amount}
          currency={currency}
          exchangeRate={exchangeRate}
          onValueChange={onAmountChange}
          onCurrencyChange={onCurrencyChange}
          required
        />

        {/* Net Take-Home Hero Box */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-3.5 space-y-1">
          <div className="flex justify-between items-center text-[10px] font-mono text-stone-500 uppercase tracking-wider">
            <span>{t.runway.netTakeHome}</span>
            {regime === "b2b_ryczalt" && (
              <span className="text-amber-800 font-bold">
                Tax: {earnings.effectiveTaxRatePercentage.toFixed(1)}%
              </span>
            )}
          </div>
          <div className="text-lg font-serif font-bold text-stone-900 font-mono">
            €{formatNumber(earnings.netMonthlyEur, 2)}{" "}
            <span className="text-xs font-normal text-stone-500 font-mono">
              / mo (≈ {formatNumber(earnings.netMonthlyPln)} zł)
            </span>
          </div>
        </div>

        {/* Optional Collapsible Tax Drawer for B2B */}
        {regime === "b2b_ryczalt" && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsTaxDrawerOpen(!isTaxDrawerOpen)}
              className="w-full flex items-center justify-between text-stone-600 hover:text-stone-900 font-medium text-xs bg-stone-50 hover:bg-stone-100 border border-stone-200 px-3 py-2 rounded-xl cursor-pointer transition-colors min-h-[40px]"
            >
              <span className="flex items-center gap-1.5 font-mono text-[11px]">
                <Settings2 className="w-3.5 h-3.5 text-stone-500" />
                {t.runway.configTaxDrawer}
              </span>
              {isTaxDrawerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {isTaxDrawerOpen && (
              <div className="mt-2.5 p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-3 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-stone-700 font-semibold mb-1">
                      {t.runway.ryczaltRate}
                    </label>
                    <select
                      value={ryczaltRate}
                      onChange={(e) => onRyczaltRateChange(Number(e.target.value))}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]"
                    >
                      <option value={0.12}>12% (IT / Software)</option>
                      <option value={0.085}>8.5% (Services)</option>
                      <option value={0.15}>15% (Standard)</option>
                      <option value={0.19}>19% (Linear Tax)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-stone-700 font-semibold mb-1">
                      {t.runway.zusSocial}
                    </label>
                    <input
                      type="number"
                      value={zusSocialPln}
                      onChange={(e) => onZusSocialPlnChange(Number(e.target.value) || 0)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-stone-700 font-semibold mb-1">
                      {t.runway.healthContribution}
                    </label>
                    <input
                      type="number"
                      value={healthPln}
                      onChange={(e) => onHealthPlnChange(Number(e.target.value) || 0)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono shadow-2xs min-h-[38px]"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-stone-200 flex justify-between text-[10px] font-mono text-stone-600">
                  <span>Deductions: -{formatNumber(earnings.totalDeductionsPln)} PLN</span>
                  <span>Income Tax: {formatNumber(earnings.incomeTaxPln)} PLN</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
