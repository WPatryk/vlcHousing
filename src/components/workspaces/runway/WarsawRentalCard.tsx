"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Building2 } from "lucide-react";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import { formatMoney } from "@/lib/i18n/trip_format";

export interface WarsawRentalCardProps {
  grossRent: number;
  onGrossRentChange: (val: number) => void;
  grossRentCurrency: CurrencyCode;
  onGrossRentCurrencyChange: (cur: CurrencyCode) => void;
  czynszFee: number;
  onCzynszFeeChange: (val: number) => void;
  czynszCurrency: CurrencyCode;
  onCzynszCurrencyChange: (cur: CurrencyCode) => void;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
  includeInSolvency: boolean;
  onIncludeInSolvencyChange: (include: boolean) => void;
  netSurplusEur: number;
  netSurplusPln: number;
  exchangeRate: number;
}

export function WarsawRentalCard({
  grossRent,
  onGrossRentChange,
  grossRentCurrency,
  onGrossRentCurrencyChange,
  czynszFee,
  onCzynszFeeChange,
  czynszCurrency,
  onCzynszCurrencyChange,
  taxRate,
  onTaxRateChange,
  includeInSolvency,
  onIncludeInSolvencyChange,
  netSurplusEur,
  netSurplusPln,
  exchangeRate,
}: WarsawRentalCardProps) {
  const { t, language } = useLanguage();

  return (
    <div
      className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
      data-testid="warsaw-rental-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-sage-100 flex items-center justify-center text-sage-800 border border-sage-200 font-bold">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {t.runway.warsawRentalTitle}
            </h3>
            <p className="text-[10px] text-stone-500 font-mono">
              {t.runway.warsawRentalSubtitle}
            </p>
          </div>
        </div>

        {/* Include in Solvency Toggle */}
        <label className="flex items-center gap-2 cursor-pointer bg-stone-50 hover:bg-stone-100 border border-stone-200 px-3 py-1.5 rounded-2xl min-h-[44px] select-none">
          <input
            type="checkbox"
            checked={includeInSolvency}
            onChange={(e) => onIncludeInSolvencyChange(e.target.checked)}
            className="w-4 h-4 accent-sage-600 rounded cursor-pointer"
          />
          <span className="text-xs font-semibold text-stone-800">
            {t.runway.includeInSolvency}
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        <DualCurrencyInput
          label={t.runway.grossRentPln}
          value={grossRent}
          currency={grossRentCurrency}
          exchangeRate={exchangeRate}
          onValueChange={onGrossRentChange}
          onCurrencyChange={onGrossRentCurrencyChange}
          required
        />

        <DualCurrencyInput
          label={t.runway.czynszFeePln}
          value={czynszFee}
          currency={czynszCurrency}
          exchangeRate={exchangeRate}
          onValueChange={onCzynszFeeChange}
          onCurrencyChange={onCzynszCurrencyChange}
          required
        />
      </div>

      {/* Tax Rate & Net Surplus Box */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
          <span className="text-stone-600 font-medium font-mono text-[11px]">
            {t.runway.ryczaltRate}:
          </span>
          <select
            aria-label={t.runway.warsawTaxRateLabel}
            value={taxRate}
            onChange={(e) => onTaxRateChange(Number(e.target.value))}
            className="w-full sm:w-auto max-w-full bg-white border border-stone-200 text-stone-900 text-xs rounded-xl px-2.5 py-1 font-mono shadow-2xs cursor-pointer min-h-[44px]"
          >
            <option value={0.085}>{t.runway.tax85}</option>
            <option value={0.125}>{t.runway.tax125}</option>
          </select>
        </div>

        <div className="text-right">
          <div className="text-[10px] uppercase font-mono font-bold text-stone-500">
            {t.runway.netSurplus}
          </div>
          <div className="text-lg font-serif font-bold text-sage-800 font-mono">
            {formatMoney(netSurplusEur, language, { isSigned: true })}{" "}
            <span className="text-xs text-stone-500 font-normal font-mono">
              (≈ {formatMoney(netSurplusPln, language, { currency: "PLN", fractionDigits: 0, isSigned: true })})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
