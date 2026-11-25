"use client";

import React from "react";
import { Ex18DossierData } from "@/lib/calculators/cita_previa_dossier";
import { ShieldCheck, UserCheck, Euro, FileCheck2, Building2, BadgePercent } from "lucide-react";
import { FillIn } from "./FillIn";

interface Ex18NieVerdeDossierPrintViewProps {
  data: Ex18DossierData;
}

export function Ex18NieVerdeDossierPrintView({ data }: Ex18NieVerdeDossierPrintViewProps) {
  const { applicant, tasa790FeeEur, tasa790Status, tasa790Nrc, padronIssuedDate, submissionOffice } = data;
  const printDate = new Date().toISOString().split("T")[0];
  const refCode = `VLC-EX18-${applicant.partnerKey.toUpperCase()}-${printDate.replace(/-/g, "")}`;

  const getEconomicTitle = () => {
    switch (applicant.economicActivity) {
      case "remote_b2b":
        return "Trabajador Autónomo / B2B Remoto (UE) con Recursos Propios";
      case "employee":
        return "Trabajador por Cuenta Ajena (UE)";
      case "student":
        return "Estudiante de la Unión Europea con Seguro";
      default:
        return "No Activo con Medios Económicos Suficientes";
    }
  };

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Official Extranjería Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-800 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Certificado de Registro de Ciudadano de la Unión (NIE Verde)
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Ministerio del Interior • Dirección General de la Policía • Comisaría de Valencia (Real Decreto 240/2007)
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Formulario: <strong className="text-slate-900">Modelo EX-18</strong></div>
          <div>Fecha: <strong className="text-slate-900">{printDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-emerald-50/70 border border-emerald-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-emerald-950 uppercase tracking-wider block font-bold">
            Tasa 790 Código 012
          </span>
          <div className="text-base font-bold text-emerald-900 print:text-black font-mono mt-0.5">
            €{tasa790FeeEur.toFixed(2)}
          </div>
          <span className="text-[9px] font-semibold text-emerald-700 print:text-black block">
            {tasa790Status === "paid_at_bank" ? "Abonada en Sucursal (NRC)" : "Pendiente de Abono"}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Padrón Vinculado
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            Ajuntament de València
          </div>
          <span className="text-[9px] text-slate-500 block">
            Fecha: <FillIn value={padronIssuedDate} width="w-20" />
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Solvencia Declarada
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            € <FillIn value={applicant.liquidFundsEur?.toLocaleString()} width="w-20" />
          </div>
          <span className="text-[9px] text-emerald-700 print:text-black block font-semibold">
            &ge; €7.200 Mínimo Legal
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Cobertura Sanitaria
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            {applicant.healthInsuranceType === "ekuz_s1" ? "Formulario S1 (NFZ)" : "Seguro Privado"}
          </div>
          <span className="text-[9px] text-slate-500 block">
            Sin Copagos / Completa
          </span>
        </div>
      </div>

      {/* 3. Section 1: Datos del Solicitante Extranjero */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-slate-700" /> 1. Datos Personales del Ciudadano de la Unión Solicitante
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Nombre y Apellidos: <FillIn value={applicant.fullName} width="w-40" /></strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                {applicant.nationality}
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Documento de Viaje:</strong> Pasaporte Nº <FillIn value={applicant.docNumber} />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Fecha y Lugar de Nacimiento:</strong> <FillIn value={applicant.birthDate} width="w-20" /> · <FillIn value={applicant.birthPlace} />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Estado de Residencia:</strong> Ciudadano de Estado Miembro de la Unión Europea
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Domicilio en Valencia</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                CP <FillIn value={applicant.postalCode} width="w-12" />
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Dirección:</strong> <FillIn value={applicant.addressValencia} width="w-48" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Teléfono Móvil:</strong> <FillIn value={applicant.phone} />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Correo Electrónico:</strong> <FillIn value={applicant.email} width="w-40" />
            </p>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Supuesto de Residencia y Medios Económicos */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <BadgePercent className="w-3.5 h-3.5 text-slate-700" /> 2. Supuesto de Residencia Estatutaria (Art. 7 RD 240/2007)
        </h2>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded text-[10.5px] space-y-1.5 text-slate-700 leading-relaxed">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1">
            <strong>Supuesto Legal Aplicable:</strong>
            <span className="font-mono font-bold text-slate-900">{getEconomicTitle()}</span>
          </div>
          <p>
            El solicitante declara disponer de <strong>recursos económicos suficientes</strong> (€ <FillIn value={applicant.liquidFundsEur?.toLocaleString()} width="w-20" /> en cuenta bancaria y facturación B2B transfronteriza) para sí y los miembros de su familia, de modo que no constituyen una carga para la asistencia social en España durante su período de residencia.
          </p>
          <p>
            Asimismo, acredita la disposición de <strong>cobertura sanitaria integral</strong> mediante {applicant.healthInsuranceProvider || "Formulario S1 / Tarjeta Sanitaria Europea EKUZ"}, que proporciona cobertura equivalente a la del Sistema Nacional de Salud español.
          </p>
        </div>
      </div>

      {/* 5. Section 3: Tasa 790 Código 012 & Acreditación de Pago */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Euro className="w-3.5 h-3.5 text-slate-700" /> 3. Justificante de Abono de Tasa 790 Código 012
          </span>
          <span className="text-[10px] font-mono text-slate-600">Importe: €12,00</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 text-[10.5px]">
          <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1">
            <div><strong>Código de Tasa:</strong> 790 - Código 012</div>
            <div><strong>Trámite:</strong> Certificado de registro de residente comunitario</div>
            <div><strong>Importe Estatutario:</strong> €{tasa790FeeEur.toFixed(2)}</div>
            <div><strong>Referencia NRC / Resguardo:</strong> <span className="font-mono font-bold"><FillIn value={tasa790Nrc} /></span></div>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-300 rounded border-dashed flex flex-col justify-center items-center text-center text-slate-500">
            <span className="text-[9px] uppercase font-mono tracking-wider font-bold">
              [Sello de Caja / Validación Mecánica Bancaria]
            </span>
            <span className="text-[8.5px] mt-1 text-slate-400">
              Banco Colaborador (BBVA / CaixaBank / Santander / Sabadell)
            </span>
          </div>
        </div>
      </div>

      {/* 6. Section 4: Documentos Adjuntos Checklist */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 4. Documentación Original y Fotocopias que se Acompañan
        </h2>
        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
          <div>☑ <strong>Formulario Modelo EX-18 Cumplimentado</strong> (por duplicado y firmado)</div>
          <div>☑ <strong>Pasaporte Polaco Original en Vigor</strong> y fotocopia completa</div>
          <div>☑ <strong>Certificado de Empadronamiento en Valencia</strong> (&lt; 3 meses)</div>
          <div>☑ <strong>Certificado de Saldo Bancario / Extracto</strong> (&gt; €7.200)</div>
          <div>☑ <strong>Acreditación de Cobertura Sanitaria</strong> (Formulario S1 / Seguro Privado)</div>
          <div>☑ <strong>Ejemplar para la Administración de la Tasa 790-012</strong> abonada (€12.00)</div>
        </div>
      </div>

      {/* 7. Formal Signature & Presentation Office */}
      <div className="space-y-1.5 print-avoid-break pt-1">
        <p className="text-[9.5px] text-slate-500 leading-relaxed italic">
          El solicitante solicita la expedición del Certificado de Registro de Ciudadano de la Unión Europea y asignación formal de Número de Identidad de Extranjero (NIE).
        </p>
        <div className="grid grid-cols-2 gap-10 text-center text-[10.5px] pt-2">
          <div className="space-y-1">
            <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">
              {applicant.fullName}
            </div>
            <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
              FIRMA DEL SOLICITANTE{applicant.docNumber && ` (${applicant.docNumber})`}
            </span>
          </div>

          <div className="space-y-1">
            <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-400 italic">
              [Registro de Entrada Comisaría de Valencia]
            </div>
            <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
              OFICINA DE EXTRANJERÍA / POLICÍA NACIONAL
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
