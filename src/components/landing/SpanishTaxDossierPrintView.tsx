"use client";

import React from "react";
import {
  TaxSimulationResult,
  SpanishTaxSimulatorInput,
} from "@/lib/calculators/spanish_tax_simulator";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMoney, formatTripDate } from "@/lib/i18n/trip_format";
import {
  Landmark,
  Info,
} from "lucide-react";

interface SpanishTaxDossierPrintViewProps {
  simulation: TaxSimulationResult;
  input: SpanishTaxSimulatorInput;
}

export function SpanishTaxDossierPrintView({
  simulation,
  input,
}: SpanishTaxDossierPrintViewProps) {
  const { t, language } = useLanguage();
  const copy = t.spanishTax;
  const dateStr = new Date().toISOString().split("T")[0];
  const refCode = `ES-TAX-${dateStr.replace(/-/g, "")}`;
  const money = (amount: number) => formatMoney(amount, language);
  const perMonth = (amount: number) => fillTemplate(copy.perMonth, { amount: formatMoney(amount, language, { fractionDigits: 0 }) });
  const rate = (value: number) => value.toLocaleString(language === "pl" ? "pl-PL" : "en-GB");
  const title = (regime: { titleEn: string; titlePl: string }) => language === "pl" ? regime.titlePl : regime.titleEn;

  return (
    <div className="bg-white text-stone-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-stone-300 text-xs space-y-5 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-4 print:text-black">
      {/* 1. Header & Formal Tax Planning Metadata */}
      <div className="border-b-2 border-stone-900 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-6 h-6 text-terracotta-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-stone-950 font-serif">
              {copy.sheetTitle}
            </h1>
          </div>
          <p className="text-[11px] text-stone-600 font-medium mt-0.5">
            {copy.cardSubtitle}
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-stone-500 space-y-0.5 self-end">
          <div>{t.masterDossier.reference}: <strong className="text-stone-900">{refCode}</strong></div>
          <div>{fillTemplate(t.masterDossier.printedOn, { date: formatTripDate(dateStr, language, { isWithYear: true }) })}</div>
          <div>{copy.region}: <strong className="text-stone-900">Comunitat Valenciana</strong></div>
        </div>
      </div>

      {/* 2. Top Summary KPI Ribbon */}
      <div className="grid grid-cols-3 gap-3 print-avoid-break">
        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            {copy.monthlyRevenue}
          </span>
          <div className="text-base font-bold text-stone-950 font-mono mt-0.5">
            {perMonth(input.monthlyGrossRevenueEur)}
          </div>
        </div>

        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            {copy.netAutonomo}
          </span>
          <div className="text-base font-bold text-emerald-800 font-mono mt-0.5">
            {perMonth(simulation.spanishAutonomo.monthlyNetTakeHomeEur)}
          </div>
          <span className="text-[9px] text-stone-500 font-mono">
            {fillTemplate(copy.effectiveRate, { rate: rate(simulation.spanishAutonomo.effectiveTaxRatePercent) })}
          </span>
        </div>

        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            {copy.netRyczalt}
          </span>
          <div className="text-base font-bold text-stone-900 font-mono mt-0.5">
            {perMonth(simulation.polishRyczalt.monthlyNetTakeHomeEur)}
          </div>
          <span className="text-[9px] text-stone-500 font-mono">
            {fillTemplate(copy.effectiveRate, { rate: rate(simulation.polishRyczalt.effectiveTaxRatePercent) })}
          </span>
        </div>
      </div>

      {/* 3. Detailed Side-by-Side Regime Comparison */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 font-serif border-b border-stone-200 pb-1">
          {copy.breakdownHeading}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print-avoid-break">
          {/* Polish Ryczałt */}
          <div className="p-3 bg-stone-50/80 border border-stone-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-stone-200 pb-1">
              🇵🇱 {title(simulation.polishRyczalt)}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>{copy.gross}:</span>
                <strong className="font-mono">{money(simulation.polishRyczalt.monthlyGrossEur)}</strong>
              </div>
              <div className="flex justify-between">
                <span>{copy.zusNfz}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.polishRyczalt.monthlySocialSecurityEur)}</span>
              </div>
              <div className="flex justify-between">
                <span>{copy.taxAmount}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.polishRyczalt.monthlyIncomeTaxEur)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-stone-200 font-bold text-stone-950">
                <span>{copy.netTakeHome}:</span>
                <span className="font-mono text-emerald-800">{money(simulation.polishRyczalt.monthlyNetTakeHomeEur)}</span>
              </div>
            </div>
          </div>

          {/* Spanish Autónomo */}
          <div className="p-3 bg-amber-50/40 border border-amber-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-amber-200 pb-1">
              🇪🇸 {title(simulation.spanishAutonomo)}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>{copy.gross}:</span>
                <strong className="font-mono">{money(simulation.spanishAutonomo.monthlyGrossEur)}</strong>
              </div>
              <div className="flex justify-between">
                <span>{copy.cuotaReta}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.spanishAutonomo.monthlySocialSecurityEur)}</span>
              </div>
              <div className="flex justify-between">
                <span>{copy.irpf}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.spanishAutonomo.monthlyIncomeTaxEur)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-amber-200 font-bold text-stone-950">
                <span>{copy.netTakeHome}:</span>
                <span className="font-mono text-emerald-800">{money(simulation.spanishAutonomo.monthlyNetTakeHomeEur)}</span>
              </div>
            </div>
          </div>

          {/* Beckham Law */}
          <div className="p-3 bg-stone-50/80 border border-stone-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-stone-200 pb-1">
              🇪🇸 {title(simulation.beckhamLaw)}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>{copy.gross}:</span>
                <strong className="font-mono">{money(simulation.beckhamLaw.monthlyGrossEur)}</strong>
              </div>
              <div className="flex justify-between">
                <span>{copy.seguridadSocial}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.beckhamLaw.monthlySocialSecurityEur)}</span>
              </div>
              <div className="flex justify-between">
                <span>{copy.flatTax}:</span>
                <span className="font-mono text-rose-700">{money(-simulation.beckhamLaw.monthlyIncomeTaxEur)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-stone-200 font-bold text-stone-950">
                <span>{copy.netTakeHome}:</span>
                <span className="font-mono text-emerald-800">{money(simulation.beckhamLaw.monthlyNetTakeHomeEur)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Statutory Tax Residency & Double Tax Treaty (DTT) Alert */}
      <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-[11px] text-amber-950 space-y-1 print-avoid-break">
        <div className="flex items-center gap-1.5 font-bold">
          <Info className="w-4 h-4 text-amber-800" />
          <span>{copy.residencyHeading}</span>
        </div>
        <p className="leading-relaxed">
          {language === "pl" ? simulation.taxResidency183DaysAlertPl : simulation.taxResidency183DaysAlertEn}
        </p>
      </div>

      {/* 5. Statutory Signatures */}
      <div className="pt-3 border-t border-stone-300 flex justify-between items-end text-[10px] text-stone-500 font-mono print-avoid-break">
        <div>
          <span>Relocation Command Center • {copy.sheetTitle}</span>
        </div>
        <div className="text-right space-y-1">
          <div>{copy.signature}: ____________________________</div>
          <div className="text-[9px] text-stone-400">Patryk / Marlena</div>
        </div>
      </div>
    </div>
  );
}
