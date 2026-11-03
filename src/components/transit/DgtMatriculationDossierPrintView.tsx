"use client";

import React from "react";
import { formatDateEs, formatEuroEs, formatNumberEs } from "@/lib/export/spanish_format";
import {
  FullMatriculationPackage,
} from "@/lib/calculators/dgt_matriculation";
import {
  ShieldCheck,
  Car,
  FileCheck2,
  Euro,
  Building,
  BadgePercent,
  AlertTriangle,
  Clock,
} from "lucide-react";

const STEP_TEXT_ES: Record<number, { title: string; authority: string }> = {
  1: { title: "Obtener el Certificado de Conformidad (COC) o la Ficha Reducida", authority: "Fabricante / ingeniero colegiado en España" },
  2: { title: "Superar la inspección ITV de importación en Valencia", authority: "Estación ITV autorizada (ITV San Antonio / Campanar / Vara de Quart)" },
  3: { title: "Pagar el impuesto municipal de circulación (IVTM, modelo A601)", authority: "Ajuntament de València (sede.valencia.es)" },
  4: { title: "Presentar el Modelo 06 de exención (Agencia Tributaria)", authority: "Agencia Estatal de Administración Tributaria (AEAT)" },
  5: { title: "Solicitar la matriculación en la DGT", authority: "Jefatura Provincial de Tráfico de Valencia (Calle Mora de Rubielos 4)" },
  6: { title: "Fabricar y colocar las placas de matrícula acrílicas", authority: "Taller autorizado (Norauto / Feu Vert Valencia)" },
  7: { title: "Seguro del vehículo en España y distintivo ambiental de la DGT", authority: "Aseguradora española (Mapfre / Allianz / Línea Directa) y Correos" },
  8: { title: "Dar de baja el vehículo en Polonia (Wydział Komunikacji)", authority: "Ayuntamiento polaco (Wydział Komunikacji) y aseguradora (PZU / Warta)" },
};

const CVF_BRACKET_ES: Record<string, string> = {
  "Less than 8 CVF": "Menos de 8 CVF",
  "8 to 11.99 CVF": "De 8 a 11,99 CVF",
  "12 to 15.99 CVF": "De 12 a 15,99 CVF",
  "16 to 19.99 CVF": "De 16 a 19,99 CVF",
  "20 CVF and above": "20 CVF o más",
};

interface DgtMatriculationDossierPrintViewProps {
  pkg: FullMatriculationPackage;
  ownerName?: string;
  nieNumber?: string;
}

export function DgtMatriculationDossierPrintView({
  pkg,
  ownerName = "Patryk Wieczorek",
  nieNumber = "Pendiente (solicitud EX-18)",
}: DgtMatriculationDossierPrintViewProps) {
  const { vehicle, steps, taxExemption, ivtm, totalEstimatedLegalizationCostEur, totalExemptionSavingsEur } = pkg;
  const printDate = new Date().toISOString().split("T")[0];
  const refCode = `DGT-VLC-${vehicle.vin.slice(-6)}-${printDate.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Formal DGT Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Dossier de Matriculación de Vehículo Importado (UE)
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            DGT Jefatura Provincial de Tráfico de Valencia • Exención IEDMT Modelo 06 (Ley 38/1992 Art. 66.1.d) • IVTM Ajuntament de València
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Matrícula Actual: <strong className="text-slate-900">{vehicle.currentPlate} (PL)</strong></div>
          <div>Fecha: <strong className="text-slate-900">{formatDateEs(printDate)}</strong></div>
        </div>
      </div>

      {/* 2. Top Metric KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-emerald-50/70 border border-emerald-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-emerald-900 uppercase tracking-wider block font-bold">
            Ahorro Modelo 06
          </span>
          <div className="text-base font-bold text-emerald-800 print:text-black font-mono mt-0.5">
            {formatEuroEs(totalExemptionSavingsEur)}
          </div>
          <span className="text-[9px] font-semibold text-emerald-700 print:text-black block">
            100% Exento IEDMT ({formatNumberEs(taxExemption.taxBracketPercentage)}%)
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Tasa Oficial DGT (1.1)
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {formatEuroEs(pkg.officialDgtFeeEur)}
          </div>
          <span className="text-[9px] text-slate-500 block font-mono">
            Tasa DGT 2026
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            IVTM Valencia (A601)
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {formatEuroEs(ivtm.quarterlyProratedRateEur)}
          </div>
          <span className="text-[9px] text-slate-500 block">
            {CVF_BRACKET_ES[ivtm.cvfBracket] ?? ivtm.cvfBracket} (Prorrateado)
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Coste Total Trámite
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {formatEuroEs(totalEstimatedLegalizationCostEur)}
          </div>
          <span className="text-[9px] text-emerald-700 print:text-black block font-semibold">
            ITV + Placas + Tasas
          </span>
        </div>
      </div>

      {/* 3. Section 1: Vehicle & Owner Identification */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Car className="w-3.5 h-3.5 text-slate-700" /> 1. Datos Técnicos del Vehículo y Titular Solicitante
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">{vehicle.makeModel}</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                {vehicle.currentPlate}
              </span>
            </div>
            <p className="text-slate-600 text-[10px]">
              <strong>Número de Bastidor (VIN):</strong> {vehicle.vin}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Emisiones CO2 (WLTP):</strong> {formatNumberEs(vehicle.co2WltpGPerKm)} g/km (Tramo IEDMT: {formatNumberEs(taxExemption.taxBracketPercentage)}%)
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Potencia Fiscal (CVF):</strong> {formatNumberEs(vehicle.fiscalHorsepowerCvf)} CVF • Valor Fiscal Estimado: {formatEuroEs(vehicle.estimatedFiscalValueEur)}
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Titular Importador</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                Persona Física
              </span>
            </div>
            <p className="text-slate-600 text-[10px]">
              <strong>Nombre Completo:</strong> {ownerName}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>NIE / Pasaporte:</strong> {nieNumber}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Antigüedad de Titularidad en Origen:</strong> {vehicle.ownershipMonthsInPoland} meses (&ge; 6 meses requeridos)
            </p>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Modelo 06 Exemption Legal Proof */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <BadgePercent className="w-3.5 h-3.5 text-slate-700" /> 2. Justificación Legal de Exención 100% (Modelo 06 - Agencia Tributaria)
        </h2>
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] space-y-1 leading-relaxed text-slate-700">
          <p>
            Conforme al <strong>Artículo 66.1.d de la Ley 38/1992 de Impuestos Especiales</strong>, el solicitante cumple la totalidad de los requisitos estatutarios para la <strong>exención total (100%)</strong> del Impuesto Especial sobre Determinados Medios de Transporte (IEDMT):
          </p>
          <ul className="list-disc list-inside space-y-0.5 pl-1">
            <li><strong>Residencia Previa en el Extranjero:</strong> Residencia continuada en Polonia durante los últimos 12 meses anteriores al traslado.</li>
            <li><strong>Uso y Posesión Previa del Vehículo:</strong> Adquirido y matriculado en Polonia durante {vehicle.ownershipMonthsInPoland} meses (&ge; 6 meses requeridos).</li>
            <li><strong>Plazo Estatutario de Solicitud:</strong> Presentación formal dentro de los <strong>60 días naturales</strong> siguientes a la fecha del Empadronamiento en Valencia.</li>
            <li><strong>Compromiso de No Transmisión:</strong> Obligación de no transferir, ceder ni alquilar el vehículo durante los 12 meses posteriores a la matriculación en España.</li>
          </ul>
        </div>
      </div>

      {/* 5. Section 3: 8-Step Procedural Checklist */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 3. Cuadro de Tramitación y Justificantes Aportados
          </span>
          <span className="text-[10px] font-mono text-slate-600">8 Fases del Procedimiento DGT</span>
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1 text-center w-10">Paso</th>
              <th className="border border-slate-300 p-1 text-left">Trámite / Justificante</th>
              <th className="border border-slate-300 p-1 text-left w-48">Organismo / Autoridad</th>
              <th className="border border-slate-300 p-1 text-right w-24">Tasa / Coste</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.stepNumber}>
                <td className="border border-slate-300 p-1 text-center font-bold font-mono">
                  #{s.stepNumber}
                </td>
                <td className="border border-slate-300 p-1 font-semibold text-slate-900">
                  {(STEP_TEXT_ES[s.stepNumber] ?? s).title}
                </td>
                <td className="border border-slate-300 p-1 text-slate-600 text-[9.5px]">
                  {(STEP_TEXT_ES[s.stepNumber] ?? s).authority}
                </td>
                <td className="border border-slate-300 p-1 text-right font-mono font-bold text-slate-900">
                  {s.estimatedFeeEur === 0 ? "0,00 € (Exento)" : formatEuroEs(s.estimatedFeeEur)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 6. Section 4: Attached Verification Documents */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900">
          4. Índice de Documentación Original y Copias Adjuntas
        </h2>
        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
          <div>• Original Permiso de Circulación Polaco (*Dowód Rejestracyjny*)</div>
          <div>• Certificado de Conformidad Europeo (COC) / Ficha Reducida</div>
          <div>• Tarjeta de Inspección Técnica ITV emitida en Valencia</div>
          <div>• Justificante Telemático Exención AEAT Modelo 06 (NRC)</div>
          <div>• Justificante de Pago IVTM Modelo A601 (Ajuntament de València)</div>
          <div>• Certificado de Empadronamiento en Valencia (&lt; 3 meses)</div>
          <div>• Pasaporte Original en vigor y NIE / Certificado UE</div>
          <div>• Formulario Oficial Solicitud de Matriculación DGT</div>
        </div>
      </div>

      {/* 7. Formal Signature */}
      <div className="pt-3 grid grid-cols-2 gap-10 text-center text-[10.5px] print-avoid-break">
        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">
            {ownerName}
          </div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">
            TITULAR SOLICITANTE / IMPORTADOR
          </span>
        </div>

        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800 text-slate-400 italic">
            [Registro de Entrada DGT Valencia]
          </div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">
            JEFATURA PROVINCIAL DE TRÁFICO DE VALENCIA
          </span>
        </div>
      </div>
    </div>
  );
}
