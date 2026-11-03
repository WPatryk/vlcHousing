"use client";

import React from "react";
import { formatDateEs, formatEuroEs, formatNumberEs } from "@/lib/export/spanish_format";
import {
  SolvencyDossierPackage,
} from "@/lib/calculators/solvency_dossier";
import {
  ShieldCheck,
  Building,
  CreditCard,
  UserCheck,
  FileCheck2,
  Euro,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";

interface SeguroDeImpagoDossierPrintViewProps {
  pkg: SolvencyDossierPackage;
}

export function SeguroDeImpagoDossierPrintView({
  pkg,
}: SeguroDeImpagoDossierPrintViewProps) {
  const { input, metrics, documentSummary } = pkg;
  const dateStr = input.generationDate || new Date().toISOString().split("T")[0];
  const refCode = `VLC-SOLV-${dateStr.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-5 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-4 print:text-black">
      {/* 1. Header & Formal Underwriting Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Dossier de Solvencia y Garantías de Arrendamiento
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Preparado por los solicitantes para el arrendador y la aseguradora de impago. Es una estimación, no una decisión de la aseguradora.
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Fecha: <strong className="text-slate-900">{formatDateEs(dateStr)}</strong></div>
          <div>Validez: <strong className="text-slate-900">30 días</strong></div>
        </div>
      </div>

      {/* 2. Top Solvency KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Renta Objetivo
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {formatEuroEs(metrics.targetMonthlyRentEur)}<span className="text-[10px] text-slate-500 font-normal">/mes</span>
          </div>
          <span className="text-[9px] text-slate-500 block truncate">
            {input.targetNeighborhood || "Valencia"}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Ingresos Netos Demostrables
          </span>
          <div className="text-base font-bold text-emerald-700 print:text-black font-mono mt-0.5">
            {formatEuroEs(metrics.totalEffectiveMonthlyIncomeEur)}<span className="text-[10px] text-slate-500 font-normal">/mes</span>
          </div>
          <span className="text-[9px] text-slate-500 block font-mono">
            {formatEuroEs(metrics.totalEffectiveAnnualIncomeEur)}/año neto
          </span>
        </div>

        <div className="p-2.5 bg-emerald-50/70 border border-emerald-300 rounded-lg text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-emerald-900 uppercase tracking-wider block font-bold">
            Tasa de Esfuerzo (DTI)
          </span>
          <div className="text-base font-black text-emerald-800 print:text-black font-mono mt-0.5">
            {formatNumberEs(metrics.dtiPercentage)}%
          </div>
          <span className="text-[9px] font-semibold text-emerald-700 print:text-black block">
            Límite Seguro: 35,0%
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Reservas Líquidas UE
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {formatEuroEs(metrics.liquidReservesEur)}
          </div>
          <span className="text-[9px] text-slate-600 block font-semibold">
            {formatNumberEs(metrics.reserveMonthsCoverage)} meses de renta
          </span>
        </div>
      </div>

      {/* 3. Section 1: Applicants Profile */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-slate-700" /> 1. Perfil Profesional de los Co-Titulares (Unidad de Convivencia)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">{input.patryk.name}</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                {input.patryk.roleEs}
              </span>
            </div>
            <p className="text-slate-600 text-[10px] leading-tight pt-0.5">
              <strong>Régimen:</strong> {input.patryk.employmentTypeEs} ({input.patryk.seniorityYears} años de experiencia).
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Residencia Fiscal / NIF:</strong> {input.patryk.taxResidence} ({input.patryk.taxId}).
            </p>
            <div className="pt-1 flex justify-between text-[11px] font-mono border-t border-slate-100">
              <span className="text-slate-500">Ingreso Neto:</span>
              <strong className="text-slate-900">{formatEuroEs(input.patryk.monthlyNetEur)}/mes ({formatEuroEs(input.patryk.annualNetEur)}/año)</strong>
            </div>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">{input.marlena.name}</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                {input.marlena.roleEs}
              </span>
            </div>
            <p className="text-slate-600 text-[10px] leading-tight pt-0.5">
              <strong>Régimen:</strong> {input.marlena.employmentTypeEs} ({input.marlena.seniorityYears} años de experiencia).
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Residencia Fiscal:</strong> {input.marlena.taxResidence} ({input.marlena.taxId}).
            </p>
            <div className="pt-1 flex justify-between text-[11px] font-mono border-t border-slate-100">
              <span className="text-slate-500">Ingreso Neto:</span>
              <strong className="text-slate-900">{formatEuroEs(input.marlena.monthlyNetEur)}/mes ({formatEuroEs(input.marlena.annualNetEur)}/año)</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Incomes Breakdown Table */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Euro className="w-3.5 h-3.5 text-slate-700" /> 2. Cuadro Económico y Flujos de Ingresos Computables
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1.5 text-left">Concepto / Fuente de Ingresos</th>
              <th className="border border-slate-300 p-1.5 text-left">Naturaleza / Justificante</th>
              <th className="border border-slate-300 p-1.5 text-right w-32">Mensual Neto</th>
              <th className="border border-slate-300 p-1.5 text-right w-32">Anual Neto</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">
                Ingresos Profesionales B2B — {input.patryk.name}
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-600">
                Facturas emitidas, contratos mercantiles y liquidaciones trimestrales
              </td>
              <td className="border border-slate-300 p-1.5 text-right font-mono font-bold">
                {formatEuroEs(input.patryk.monthlyNetEur)}
              </td>
              <td className="border border-slate-300 p-1.5 text-right font-mono text-slate-700">
                {formatEuroEs(input.patryk.annualNetEur)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">
                Ingresos Profesionales — {input.marlena.name}
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-600">
                Servicios en remoto y extractos bancarios periódicos
              </td>
              <td className="border border-slate-300 p-1.5 text-right font-mono font-bold">
                {formatEuroEs(input.marlena.monthlyNetEur)}
              </td>
              <td className="border border-slate-300 p-1.5 text-right font-mono text-slate-700">
                {formatEuroEs(input.marlena.annualNetEur)}
              </td>
            </tr>
            {input.includeWarsawYieldInSolvency && (
              <tr className="bg-amber-50/50 print:bg-white">
                <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">
                  Rendimiento Neto Arrendamiento Inmueble Varsovia
                </td>
                <td className="border border-slate-300 p-1.5 text-slate-600">
                  Título de propiedad, contrato de alquiler y tributación Ryczałt 8,5%
                </td>
                <td className="border border-slate-300 p-1.5 text-right font-mono font-bold text-emerald-700 print:text-black">
                  +{formatEuroEs(metrics.monthlyWarsawNetYieldEur)}
                </td>
                <td className="border border-slate-300 p-1.5 text-right font-mono text-emerald-700 print:text-black">
                  +{formatEuroEs(metrics.annualWarsawNetYieldEur)}
                </td>
              </tr>
            )}
            <tr className="bg-slate-100 font-bold">
              <td colSpan={2} className="border border-slate-300 p-2 text-slate-950 uppercase text-[10px]">
                TOTAL INGRESOS DEMOSTRABLES COMPUTABLES
              </td>
              <td className="border border-slate-300 p-2 text-right font-mono text-xs text-slate-950">
                {formatEuroEs(metrics.totalEffectiveMonthlyIncomeEur)}
              </td>
              <td className="border border-slate-300 p-2 text-right font-mono text-xs text-slate-950">
                {formatEuroEs(metrics.totalEffectiveAnnualIncomeEur)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 5. Section 3: Underwriting & Insurance Assessment */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-700" /> 3. Evaluación de Solvencia para Seguro de Impago (ARAG / Caser)
        </h2>
        <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg space-y-2 text-[11px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">Dictamen de Solvencia:</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-100 text-emerald-900 border border-emerald-300 print:border-slate-400 print:bg-slate-100 print:text-black">
                {metrics.ratingConfig.labelEs}
              </span>
            </div>
            <div className="font-mono text-slate-600 text-[10px]">
              Margen de Seguridad: <strong className="text-emerald-700 print:text-black">+{formatEuroEs(metrics.solvencyMargin35Eur)}/mes</strong>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            <div>
              <span className="text-slate-500 block">Renta Máxima Recomendada (30%):</span>
              <strong className="text-slate-900 font-mono text-[11px]">{formatEuroEs(metrics.maxRecommendedRent30Eur)}/mes</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Renta Máxima Asegurable (35%):</span>
              <strong className="text-slate-900 font-mono text-[11px]">{formatEuroEs(metrics.maxRecommendedRent35Eur)}/mes</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Ingresos Mínimos Requeridos (35%):</span>
              <strong className="text-slate-900 font-mono text-[11px]">{formatEuroEs(metrics.minRequiredMonthlyIncome35Eur)}/mes</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Section 4: Attached Verification Documents Checklist */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 4. Índice de Documentación Acreditativa Adjunta
          </span>
          <span className="text-[10px] font-mono text-slate-600">
            {documentSummary.attachedCount} de {documentSummary.totalDocuments} documentos verificados
          </span>
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1 text-center w-14">Estado</th>
              <th className="border border-slate-300 p-1 text-left w-24">Ref. Doc</th>
              <th className="border border-slate-300 p-1 text-left">Documento Acreditativo</th>
              <th className="border border-slate-300 p-1 text-left">Descripción y Relevancia</th>
            </tr>
          </thead>
          <tbody>
            {input.checklist.map((doc) => (
              <tr key={doc.id}>
                <td className="border border-slate-300 p-1 text-center font-bold">
                  {doc.isAttached ? (
                    <span className="text-emerald-700 print:text-black font-mono">✓ ADJUNTO</span>
                  ) : (
                    <span className="text-amber-700 print:text-slate-500 font-mono">PENDIENTE</span>
                  )}
                </td>
                <td className="border border-slate-300 p-1 font-mono text-slate-600">
                  {doc.referenceCode || "DOC-EU"}
                </td>
                <td className="border border-slate-300 p-1 font-semibold text-slate-900">
                  {doc.titleEs}
                </td>
                <td className="border border-slate-300 p-1 text-slate-600 leading-tight">
                  {doc.descriptionEs}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 7. Section 5: Legal Framework & Guarantees */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900">
          5. Marco Normativo y Garantías de Contratación
        </h2>
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] space-y-1 leading-relaxed text-slate-700">
          <p>
            • <strong>Fianza Legal y Garantías (LAU Art. 36.1 & 36.5):</strong> Disponibilidad para transferencia inmediata de 1 mes de fianza legal obligatoria ({formatEuroEs(metrics.statutoryDepositFianzaEur)}) más garantía adicional máxima legal (hasta {formatEuroEs(metrics.maxLegalAdditionalGuaranteeEur)}) en cuenta bancaria española/SEPA.
          </p>
          <p>
            • <strong>Honorarios Inmobiliarios (Ley 12/2023 Art. 20.1):</strong> Conforme a la legislación vigente de vivienda habitual, los gastos de gestión y formalización de contrato son a cargo del arrendador (0€ para el inquilino).
          </p>
          <p>
            • <strong>Autorización de Verificación:</strong> Los solicitantes autorizan expresamente a la compañía aseguradora de impago y al arrendador a contrastar la autenticidad de los certificados tributarios y bancarios aportados.
          </p>
        </div>
      </div>

      {/* 8. Section 6: Dual Formal Signature Blocks */}
      <div className="pt-4 grid grid-cols-2 gap-10 text-center text-[11px] print-avoid-break">
        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-8 mb-1 font-semibold text-slate-800">
            {input.patryk.name}
          </div>
          <span className="text-slate-500 text-[10px] block uppercase tracking-wider font-mono">
            CO-TITULAR / ARRENDATARIO
          </span>
          <span className="text-slate-400 text-[9px] block">
            DNI/Pasaporte: {input.patryk.taxId}
          </span>
        </div>

        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-8 mb-1 font-semibold text-slate-800">
            {input.marlena.name}
          </div>
          <span className="text-slate-500 text-[10px] block uppercase tracking-wider font-mono">
            CO-TITULAR / ARRENDATARIA
          </span>
          <span className="text-slate-400 text-[9px] block">
            DNI/Pasaporte: {input.marlena.taxId}
          </span>
        </div>
      </div>
    </div>
  );
}
