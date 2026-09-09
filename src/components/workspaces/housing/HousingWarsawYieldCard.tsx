"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatNumber } from "@/lib/calculators/currency_converter";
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
  const { language } = useLanguage();
  const isPl = language === "pl";

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-amber-600" />
          <h3 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
            {isPl ? "Zysk z Najmu Mieszkania w Warszawie i Kompensacja w Walencji" : "Warsaw Apartment Passive Net Rental Yield & Spain Offset"}
            <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-2 py-0.5 rounded-full normal-case font-sans">
              🇵🇱 {isPl ? "Najem prywatny (8,5% Ryczałt)" : "Polish najem prywatny (8.5% Ryczałt)"}
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-stone-500 font-medium">FX Rate:</span>
          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-xl font-mono text-terracotta-700 font-bold shadow-inner">
            1 EUR =
            <input
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => onExchangeRateChange(Number(e.target.value) || 4.28)}
              className="w-12 bg-transparent text-terracotta-700 text-xs font-mono font-bold focus:outline-none text-right"
            />
            PLN
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <label className="text-stone-700 font-semibold block">{isPl ? "Czynsz Najmu w Warszawie (PLN)" : "Warsaw Gross Rent (PLN)"}</label>
          <input
            type="number"
            step="100"
            value={warsawGrossPln}
            onChange={(e) => onWarsawGrossPlnChange(Number(e.target.value) || 0)}
            className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono text-sm font-bold shadow-2xs"
          />
          <div className="text-[10px] text-stone-500 mt-1">{isPl ? "Płatność od najemcy" : "Tenant gross payment"}</div>
        </div>

        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <label className="text-stone-700 font-semibold block">{isPl ? "Czynsz Admin i Rezerwa (PLN)" : "Admin Czynsz & Reserve (PLN)"}</label>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              step="50"
              value={warsawCzynszPln}
              onChange={(e) => onWarsawCzynszPlnChange(Number(e.target.value) || 0)}
              placeholder="Czynsz"
              className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold"
            />
            <input
              type="number"
              step="50"
              value={warsawReservePln}
              onChange={(e) => onWarsawReservePlnChange(Number(e.target.value) || 0)}
              placeholder="Rezerwa"
              className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold"
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1">
            <span>Czynsz: {warsawCzynszPln} PLN</span>
            <span>Rezerwa: {warsawReservePln} PLN</span>
          </div>
        </div>

        <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
          <label className="text-stone-700 font-semibold block">{isPl ? "Podatek (Ryczałt)" : "Rental Tax (Ryczałt)"}</label>
          <select
            value={warsawTaxRate}
            onChange={(e) => onWarsawTaxRateChange(Number(e.target.value))}
            className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-semibold text-xs shadow-2xs"
          >
            <option value={0.085}>8.5% Ryczałt (do 100k PLN/rok)</option>
            <option value={0.125}>12.5% Ryczałt (ponad 100k PLN/rok)</option>
            <option value={0.0}>0.0% Zwolnienie</option>
          </select>
          <div className="text-[10px] text-stone-500 mt-1">
            Podatek: <strong className="text-rose-600 font-mono">-{warsawYieldResult.taxPln} PLN/mies.</strong>
          </div>
        </div>

        <div className="space-y-1 bg-stone-900 text-white p-3.5 rounded-2xl border border-stone-800">
          <div className="text-[10px] text-amber-300 uppercase font-serif font-bold tracking-wider flex items-center justify-between">
            <span>{isPl ? "Czysty Zysk do Hiszpanii" : "Net Inflow to Spain"}</span>
            <span className="text-[10px] text-stone-400">/ mies.</span>
          </div>
          <div className="text-xl font-serif font-bold text-white font-mono">
            +€{formatNumber(warsawYieldResult.netMonthlySurplusEur, 2)}
          </div>
          <div className="text-xs font-bold text-amber-300 font-mono">
            +{formatNumber(warsawYieldResult.netMonthlySurplusPln)} PLN / mies.
          </div>
        </div>
      </div>
    </div>
  );
}
