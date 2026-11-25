"use client";

import React from "react";
import { SepaMandateData } from "@/lib/calculators/sepa_migration";
import { Landmark, CreditCard, ShieldCheck, FileCheck2, User, Building, MapPin } from "lucide-react";
import { FillIn } from "./FillIn";

interface SepaDirectDebitPrintViewProps {
  mandate: SepaMandateData;
}

export function SepaDirectDebitPrintView({ mandate }: SepaDirectDebitPrintViewProps) {
  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Official Header & EPC Mandate Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-6 h-6 text-amber-800 print:text-black" />
            <div>
              <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
                Orden de Domiciliación de Adeudo Directo SEPA
              </h1>
              <p className="text-[10px] text-slate-600 font-medium font-mono uppercase tracking-wider">
                SEPA Direct Debit Mandate • Esquema {mandate.schemeType === "B2B" ? "B2B (Empresas)" : "Básico / CORE (Consumidores)"}
              </p>
            </div>
          </div>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref. Mandato: <strong className="text-slate-900 font-bold">{mandate.mandateReference}</strong></div>
          <div>Tipo: <strong className="text-slate-900">{mandate.paymentType === "RCUR" ? "Pago Recurrente (RCUR)" : "Pago Único (OOFF)"}</strong></div>
          <div>Fecha: <strong className="text-slate-900">{mandate.signDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Scheme Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-amber-50/70 border border-amber-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[9.5px] text-amber-950 uppercase tracking-wider block font-bold">
            Esquema SEPA
          </span>
          <div className="text-xs font-bold text-amber-900 print:text-black font-mono mt-0.5">
            {mandate.schemeType === "B2B" ? "SEPA B2B" : "SEPA CORE"}
          </div>
          <span className="text-[8.5px] text-amber-800 print:text-black block">
            {mandate.schemeType === "B2B" ? "Sin derecho a devolución" : "Derecho a devolución 8 sem."}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[9.5px] text-slate-500 uppercase tracking-wider block font-medium">
            Tipo de Pago
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            {mandate.paymentType === "RCUR" ? "Recurrente" : "Pago Único"}
          </div>
          <span className="text-[8.5px] text-slate-500 block">
            {mandate.paymentType === "RCUR" ? "Facturación Mensual" : "Liquidación Puntual"}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[9.5px] text-slate-500 uppercase tracking-wider block font-medium">
            Entidad Bancaria
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5 truncate">
            <FillIn value={mandate.bankName} width="w-32" />
          </div>
          <span className="text-[8.5px] text-slate-500 block font-mono">
            BIC: <FillIn value={mandate.bic} width="w-20" />
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[9.5px] text-slate-500 uppercase tracking-wider block font-medium">
            Jurisdicción
          </span>
          <div className="text-xs font-bold text-emerald-800 print:text-black font-mono mt-0.5">
            España (ES)
          </div>
          <span className="text-[8.5px] text-emerald-700 print:text-black block font-semibold">
            Normativa EPC / SEPA
          </span>
        </div>
      </div>

      {/* 3. Section A: Datos del Acreedor (Creditor) */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Building className="w-3.5 h-3.5 text-slate-700" /> A. Datos del Acreedor / Emisor (Creditor)
        </h2>
        <div className="p-3 bg-white border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
          <div>
            <span className="text-slate-500 block text-[9.5px]">Nombre o Razón Social del Acreedor:</span>
            <strong className="text-slate-950 text-xs">{mandate.creditorName}</strong>
          </div>
          <div>
            <span className="text-slate-500 block text-[9.5px]">Identificador del Acreedor (CID):</span>
            <strong className="text-slate-950 font-mono text-xs">{mandate.creditorId}</strong>
          </div>
          <div className="sm:col-span-2">
            <span className="text-slate-500 block text-[9.5px]">Dirección y Población:</span>
            <span className="text-slate-800">{mandate.creditorAddress}</span>
          </div>
        </div>
      </div>

      {/* 4. Section B: Datos del Deudor / Titular (Debtor) */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-slate-700" /> B. Datos del Deudor / Titular de la Cuenta (Debtor)
        </h2>
        <div className="p-3 bg-white border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
          <div>
            <span className="text-slate-500 block text-[9.5px]">Nombre y Apellidos del Deudor:</span>
            <strong className="text-slate-950 text-xs"><FillIn value={mandate.debtorName} width="w-40" /></strong>
          </div>
          <div>
            <span className="text-slate-500 block text-[9.5px]">NIF / NIE / Nº Pasaporte:</span>
            <strong className="text-slate-950 font-mono text-xs"><FillIn value={mandate.debtorDocNumber} /></strong>
          </div>
          <div className="sm:col-span-2">
            <span className="text-slate-500 block text-[9.5px]">Dirección de Residencia en España:</span>
            <span className="text-slate-800"><FillIn value={mandate.debtorAddress} width="w-56" /></span>
          </div>
        </div>
      </div>

      {/* 5. Section C: Datos de la Cuenta de Pago (IBAN / BIC) */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5 text-slate-700" /> C. Cuenta de Cargo (Payment Account)
        </h2>
        <div className="p-3 bg-amber-50/40 border border-amber-200 rounded space-y-2 print:bg-white print:border-slate-300">
          <div>
            <span className="text-slate-600 block text-[9.5px] uppercase font-bold tracking-wider">
              Número de Cuenta Internacional (IBAN):
            </span>
            <div className="text-sm sm:text-base font-mono font-bold text-slate-950 tracking-wider mt-0.5 bg-white p-2 rounded border border-slate-300 text-center">
              <FillIn value={mandate.formattedIban} width="w-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10.5px]">
            <div>
              <span className="text-slate-500 block text-[9.5px]">Código SWIFT / BIC:</span>
              <strong className="text-slate-900 font-mono"><FillIn value={mandate.bic} width="w-20" /></strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[9.5px]">Entidad Bancaria:</span>
              <strong className="text-slate-900"><FillIn value={mandate.bankName} width="w-32" /></strong>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Section D: Cláusula Legal de Autorización SEPA */}
      <div className="space-y-1.5 print-avoid-break pt-1">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-700" /> D. Autorización Legal de Domiciliación y Derechos
        </h2>
        <p className="text-[9.5px] text-slate-600 leading-relaxed text-justify bg-slate-50 p-2.5 rounded border border-slate-200">
          {mandate.legalDisclaimerEs}
        </p>
      </div>

      {/* 7. Section E: Lugar, Fecha y Firma */}
      <div className="space-y-1.5 print-avoid-break pt-2">
        <div className="grid grid-cols-2 gap-6 text-[10.5px]">
          <div className="space-y-1">
            <span className="text-slate-500 text-[9.5px] block">Lugar y Fecha de Emisión:</span>
            <div className="font-medium text-slate-900 border-b border-slate-300 pb-1">
              En {mandate.signCity}, a {mandate.signDateFormatted}
            </div>
          </div>

          <div className="space-y-1 text-center">
            <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">
              Firma del Titular / Deudor
            </span>
            <div className="border border-dashed border-slate-400 h-16 rounded bg-slate-50/50 flex flex-col justify-end p-1.5">
              <span className="text-[8.5px] text-slate-400 italic">
                [Firma manuscrita o digital del deudor{mandate.debtorName ? `: ${mandate.debtorName}` : ""}]
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
