"use client";

import React from "react";
import {
  TaxSimulationResult,
  SpanishTaxSimulatorInput,
} from "@/lib/calculators/spanish_tax_simulator";
import {
  BadgePercent,
  Landmark,
  ShieldCheck,
  Building,
  Euro,
  Scale,
  Calendar,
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
  const dateStr = new Date().toISOString().split("T")[0];
  const refCode = `ES-TAX-${dateStr.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-stone-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-stone-300 text-xs space-y-5 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-4 print:text-black">
      {/* 1. Header & Formal Tax Planning Metadata */}
      <div className="border-b-2 border-stone-900 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-6 h-6 text-terracotta-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-stone-950 font-serif">
              Informe de Planificación Fiscal y Régimen Autónomo en España
            </h1>
          </div>
          <p className="text-[11px] text-stone-600 font-medium mt-0.5">
            Análisis Comparativo: Autónomo (RETA + IRPF Valenciano) vs Ryczałt PL vs Ley Beckham (Art. 93 LIRPF)
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-stone-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-stone-900">{refCode}</strong></div>
          <div>Fecha: <strong className="text-stone-900">{dateStr}</strong></div>
          <div>Jurisdicción: <strong className="text-stone-900">Comunitat Valenciana</strong></div>
        </div>
      </div>

      {/* 2. Top Summary KPI Ribbon */}
      <div className="grid grid-cols-3 gap-3 print-avoid-break">
        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Facturación Mensual
          </span>
          <div className="text-base font-bold text-stone-950 font-mono mt-0.5">
            €{input.monthlyGrossRevenueEur.toLocaleString()}/mes
          </div>
        </div>

        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Neto Autónomo (Tarifa Plana)
          </span>
          <div className="text-base font-bold text-emerald-800 font-mono mt-0.5">
            €{simulation.spanishAutonomo.monthlyNetTakeHomeEur.toLocaleString()}/mes
          </div>
          <span className="text-[9px] text-stone-500 font-mono">
            Tipo efectivo: {simulation.spanishAutonomo.effectiveTaxRatePercent}%
          </span>
        </div>

        <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Neto Ryczałt PL
          </span>
          <div className="text-base font-bold text-stone-900 font-mono mt-0.5">
            €{simulation.polishRyczalt.monthlyNetTakeHomeEur.toLocaleString()}/mes
          </div>
          <span className="text-[9px] text-stone-500 font-mono">
            Tipo efectivo: {simulation.polishRyczalt.effectiveTaxRatePercent}%
          </span>
        </div>
      </div>

      {/* 3. Detailed Side-by-Side Regime Comparison */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 font-serif border-b border-stone-200 pb-1">
          Desglose Mensual por Régimen Fiscal
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print-avoid-break">
          {/* Polish Ryczałt */}
          <div className="p-3 bg-stone-50/80 border border-stone-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-stone-200 pb-1">
              🇵🇱 {simulation.polishRyczalt.titleEn}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>Ingreso Bruto:</span>
                <strong className="font-mono">€{simulation.polishRyczalt.monthlyGrossEur.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span>ZUS Social + NFZ:</span>
                <span className="font-mono text-rose-700">-€{simulation.polishRyczalt.monthlySocialSecurityEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Impuesto Ryczałt:</span>
                <span className="font-mono text-rose-700">-€{simulation.polishRyczalt.monthlyIncomeTaxEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-stone-200 font-bold text-stone-950">
                <span>Neto Mensual:</span>
                <span className="font-mono text-emerald-800">€{simulation.polishRyczalt.monthlyNetTakeHomeEur.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Spanish Autónomo */}
          <div className="p-3 bg-amber-50/40 border border-amber-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-amber-200 pb-1">
              🇪🇸 {simulation.spanishAutonomo.titleEn}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>Ingreso Bruto:</span>
                <strong className="font-mono">€{simulation.spanishAutonomo.monthlyGrossEur.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Cuota RETA:</span>
                <span className="font-mono text-rose-700">-€{simulation.spanishAutonomo.monthlySocialSecurityEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>IRPF Valenciano:</span>
                <span className="font-mono text-rose-700">-€{simulation.spanishAutonomo.monthlyIncomeTaxEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-amber-200 font-bold text-stone-950">
                <span>Neto Mensual:</span>
                <span className="font-mono text-emerald-800">€{simulation.spanishAutonomo.monthlyNetTakeHomeEur.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Beckham Law */}
          <div className="p-3 bg-stone-50/80 border border-stone-200 rounded-lg space-y-2">
            <strong className="text-xs font-serif font-bold text-stone-900 block border-b border-stone-200 pb-1">
              🇪🇸 {simulation.beckhamLaw.titleEn}
            </strong>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="flex justify-between">
                <span>Ingreso Bruto:</span>
                <strong className="font-mono">€{simulation.beckhamLaw.monthlyGrossEur.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Seguridad Social:</span>
                <span className="font-mono text-rose-700">-€{simulation.beckhamLaw.monthlySocialSecurityEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tipo Fijo 24%:</span>
                <span className="font-mono text-rose-700">-€{simulation.beckhamLaw.monthlyIncomeTaxEur.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-stone-200 font-bold text-stone-950">
                <span>Neto Mensual:</span>
                <span className="font-mono text-emerald-800">€{simulation.beckhamLaw.monthlyNetTakeHomeEur.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Statutory Tax Residency & Double Tax Treaty (DTT) Alert */}
      <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-[11px] text-amber-950 space-y-1 print-avoid-break">
        <div className="flex items-center gap-1.5 font-bold">
          <Info className="w-4 h-4 text-amber-800" />
          <span>Regla de los 183 Días y Convenio de Doble Imposición España-Polonia (CDI / UPO)</span>
        </div>
        <p className="leading-relaxed">
          {simulation.taxResidency183DaysAlertEn}
        </p>
      </div>

      {/* 5. Statutory Signatures */}
      <div className="pt-3 border-t border-stone-300 flex justify-between items-end text-[10px] text-stone-500 font-mono print-avoid-break">
        <div>
          <span>Relocation Command Center • Spanish Tax Briefing</span>
        </div>
        <div className="text-right space-y-1">
          <div>Firma Contribuyente: ____________________________</div>
          <div className="text-[9px] text-stone-400">Patryk / Marlena (Valencia Tax Residency)</div>
        </div>
      </div>
    </div>
  );
}
