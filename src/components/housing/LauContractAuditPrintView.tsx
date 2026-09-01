"use client";

import React from "react";
import {
  LauAuditResult,
  LauContractClauseInput,
} from "@/lib/calculators/lau_contract_compliance";
import {
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Scale,
  Building,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface LauContractAuditPrintViewProps {
  auditResult: LauAuditResult;
  input: LauContractClauseInput;
  propertyAddress?: string;
  landlordName?: string;
}

export function LauContractAuditPrintView({
  auditResult,
  input,
  propertyAddress = "Calle de la Reina / Ruzafa, València",
  landlordName = "Arrendador / Inmobiliaria",
}: LauContractAuditPrintViewProps) {
  const dateStr = new Date().toISOString().split("T")[0];
  const refCode = `LAU-AUDIT-${dateStr.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-stone-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-stone-300 text-xs space-y-5 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-4 print:text-black">
      {/* 1. Header & Formal Legal Audit Metadata */}
      <div className="border-b-2 border-stone-900 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="w-6 h-6 text-amber-800 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-stone-950 font-serif">
              Dictamen Jurídico de Arrendamiento Urbano (LAU & Ley 12/2023)
            </h1>
          </div>
          <p className="text-[11px] text-stone-600 font-medium mt-0.5">
            Auditoría de Cláusulas Contractuales para Vivienda Habitual en València (Comunitat Valenciana)
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-stone-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-stone-900">{refCode}</strong></div>
          <div>Fecha: <strong className="text-stone-900">{dateStr}</strong></div>
          <div>Estado: <strong className={auditResult.isFullyCompliant ? "text-emerald-700" : "text-amber-800"}>
            {auditResult.overallScore}% Conformidad
          </strong></div>
        </div>
      </div>

      {/* 2. Top Summary Score Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Renta Mensual
          </span>
          <div className="text-base font-bold text-stone-950 font-mono mt-0.5">
            €{input.monthlyRentEur.toLocaleString()}<span className="text-[10px] text-stone-500 font-normal">/mes</span>
          </div>
        </div>

        <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Honorarios Agencia
          </span>
          <div className={`text-base font-bold font-mono mt-0.5 ${input.agencyFeeChargedToTenantEur > 0 ? "text-rose-700" : "text-emerald-700"}`}>
            €{input.agencyFeeChargedToTenantEur} {input.agencyFeeChargedToTenantEur === 0 ? "(0€ Ley 12/2023)" : "(Ilegal)"}
          </div>
        </div>

        <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-center">
          <span className="text-[10px] text-stone-500 uppercase tracking-wider block font-medium">
            Fianza + Garantía
          </span>
          <div className="text-base font-bold text-stone-950 font-mono mt-0.5">
            {input.fianzaMonths}m + {input.garantiaAdicionalMonths}m <span className="text-[10px] text-stone-500 font-normal">(Max 3m total)</span>
          </div>
        </div>

        <div className={`p-2.5 rounded-lg text-center border ${
          auditResult.isFullyCompliant
            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950"
            : "bg-amber-50/80 border-amber-300 text-amber-950"
        }`}>
          <span className="text-[10px] uppercase tracking-wider block font-medium">
            Puntuación Legal
          </span>
          <div className="text-base font-bold font-mono mt-0.5">
            {auditResult.overallScore} / 100
          </div>
        </div>
      </div>

      {/* 3. Property & Tenancy Metadata */}
      <div className="bg-stone-50/80 border border-stone-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 print-avoid-break">
        <div>
          <span className="text-[10px] text-stone-500 uppercase font-mono block">Inmueble / Arrendador:</span>
          <strong className="text-stone-900">{propertyAddress}</strong>
          <span className="block text-[10px] text-stone-600">Arrendador: {landlordName} ({input.landlordType === "natural_person" ? "Persona Física" : "Persona Jurídica"})</span>
        </div>
        <div>
          <span className="text-[10px] text-stone-500 uppercase font-mono block">Arrendatarios Evaluados:</span>
          <strong className="text-stone-900">Patryk & Marlena (Unión Convivencial)</strong>
          <span className="block text-[10px] text-stone-600">Destino: Vivienda Habitual y Permanente</span>
        </div>
      </div>

      {/* 4. Itemized Clause Evaluations Table */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 font-serif border-b border-stone-200 pb-1">
          Evaluación de Cláusulas Contractuales y Validez Jurídica
        </h2>

        <div className="space-y-2">
          {auditResult.clauses.map((c) => (
            <div
              key={c.clauseId}
              className={`p-3 rounded-lg border text-xs print-avoid-break ${
                c.severity === "valid"
                  ? "bg-white border-stone-200 text-stone-800"
                  : c.severity === "warning"
                  ? "bg-amber-50/50 border-amber-200 text-stone-900"
                  : "bg-rose-50/50 border-rose-200 text-stone-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {c.isCompliant ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <strong className="font-semibold text-stone-950">{c.titleEn}</strong>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200 shrink-0">
                  {c.legalArticle}
                </span>
              </div>

              <p className="mt-1 text-[11px] text-stone-700 leading-relaxed">
                {c.explanationEn}
              </p>

              {!c.isCompliant && (
                <div className="mt-2 bg-white/90 border border-amber-300 rounded p-2 text-[10px] text-amber-950">
                  <span className="font-bold block font-mono">Texto de Renegociación Sugerido (ES):</span>
                  <span className="italic">"{c.renegotiationTextEs}"</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. Statutory Legal Signature Footer */}
      <div className="pt-3 border-t border-stone-300 flex justify-between items-end text-[10px] text-stone-500 font-mono print-avoid-break">
        <div>
          <span>Relocation Command Center • València Housing Legal Audit</span>
        </div>
        <div className="text-right space-y-1">
          <div>Firma Arrendatarios: ____________________________</div>
          <div className="text-[9px] text-stone-400">Patryk & Marlena (Valencia Habitual Residence)</div>
        </div>
      </div>
    </div>
  );
}
