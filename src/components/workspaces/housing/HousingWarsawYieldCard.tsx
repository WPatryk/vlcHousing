"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatMoney } from "@/lib/i18n/trip_format";
import { WarsawRentalYieldResult } from "@/lib/calculators/warsaw_rental_yield";
import { Building2 } from "lucide-react";

interface HousingWarsawYieldCardProps {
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
}

export function HousingWarsawYieldCard({
  warsawGrossPln,
  onWarsawGrossPlnChange,
  warsawCzynszPln,
  onWarsawCzynszPlnChange,
  warsawTaxRate,
  onWarsawTaxRateChange,
  warsawReservePln,
  onWarsawReservePlnChange,
  exchangeRate,
  onExchangeRateChange,
  warsawYieldResult,
}: HousingWarsawYieldCardProps) {
  const { t, language } = useLanguage();
  const zloty = (amount: number) => formatMoney(amount, language, { currency: "PLN", fractionDigits: 0 });

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-amber-600" />
          <h3 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
            {t.housing.warsawTitle}
            <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-2 py-0.5 rounded-full normal-case font-sans">
              🇵🇱 {t.housing.warsawBadge}
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-stone-500 font-medium">{t.housing.exchangeRate}:</span>
          <div className="min-h-[44px] flex items-center gap-1 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-xl font-mono text-terracotta-700 font-bold shadow-inner">
            1 EUR =
            <input
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => onExchangeRateChange(Number(e.target.value) || 4.28)}
              aria-label={t.housing.exchangeRateLabel}
              className="w-14 min-h-[44px] bg-transparent text-terracotta-700 text-xs font-mono font-bold focus:outline-none text-right"
            />
            PLN
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <label htmlFor="housing-warsaw-rent" className="text-stone-700 font-semibold block">{t.housing.warsawRent}</label>
          <input
            id="housing-warsaw-rent"
            type="number"
            step="100"
            value={warsawGrossPln}
            onChange={(e) => onWarsawGrossPlnChange(Number(e.target.value) || 0)}
            className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono text-sm font-bold shadow-2xs"
          />
          <div className="text-[10px] text-stone-500 mt-1">{t.housing.warsawRentHelp}</div>
        </div>

        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <span className="text-stone-700 font-semibold block">{t.housing.warsawCosts}</span>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              step="50"
              value={warsawCzynszPln}
              onChange={(e) => onWarsawCzynszPlnChange(Number(e.target.value) || 0)}
              placeholder={t.housing.buildingFee}
              aria-label={t.housing.buildingFee}
              className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold"
            />
            <input
              type="number"
              step="50"
              value={warsawReservePln}
              onChange={(e) => onWarsawReservePlnChange(Number(e.target.value) || 0)}
              placeholder={t.housing.repairReserve}
              aria-label={t.housing.repairReserve}
              className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold"
            />
          </div>
          <div className="flex flex-wrap justify-between items-center gap-x-2 text-[10px] text-stone-500 mt-1">
            <span>{t.housing.buildingFeeAmount.replace("{amount}", zloty(warsawCzynszPln))}</span>
            <span>{t.housing.reserveAmount.replace("{amount}", zloty(warsawReservePln))}</span>
          </div>
        </div>

        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <label htmlFor="housing-warsaw-tax" className="text-stone-700 font-semibold block">{t.housing.rentalTax}</label>
          <select
            id="housing-warsaw-tax"
            value={warsawTaxRate}
            onChange={(e) => onWarsawTaxRateChange(Number(e.target.value))}
            className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-semibold text-xs shadow-2xs"
          >
            <option value={0.085}>{t.housing.tax85}</option>
            <option value={0.125}>{t.housing.tax125}</option>
            <option value={0.0}>{t.housing.tax0}</option>
          </select>
          <div className="text-[10px] text-stone-500 mt-1">
            <strong className="text-rose-600 font-mono">{t.housing.taxAmount.replace("{amount}", formatMoney(-warsawYieldResult.taxPln || 0, language, { currency: "PLN" }))}</strong>
          </div>
        </div>

        <div className="space-y-1 bg-stone-900 text-white p-3.5 rounded-2xl border border-stone-800">
          <div className="text-[10px] text-amber-300 uppercase font-serif font-bold tracking-wider flex items-center justify-between">
            <span>{t.housing.netForSpain}</span>
          </div>
          <div className="text-xl font-serif font-bold text-white font-mono">
            {formatMoney(warsawYieldResult.netMonthlySurplusEur, language, { isSigned: true })}
          </div>
          <div className="text-xs font-bold text-amber-300 font-mono">
            {formatMoney(warsawYieldResult.netMonthlySurplusPln, language, { currency: "PLN", isSigned: true, fractionDigits: 0 })}
          </div>
        </div>
      </div>
    </div>
  );
}
