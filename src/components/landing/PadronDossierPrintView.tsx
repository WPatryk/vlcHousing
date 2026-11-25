"use client";

import React from "react";
import { PadronDossierData } from "@/lib/calculators/cita_previa_dossier";
import { Building, ShieldCheck, FileCheck2, UserCheck, Home, Calendar } from "lucide-react";
import { FillIn } from "./FillIn";

interface PadronDossierPrintViewProps {
  data: PadronDossierData;
}

export function PadronDossierPrintView({ data }: PadronDossierPrintViewProps) {
  const printDate = new Date().toISOString().split("T")[0];
  const refCode = `VLC-PADRON-${printDate.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Official Ajuntament Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Building className="w-6 h-6 text-amber-800 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Sol·licitud d'Inscripció en el Padró Municipal d'Habitants
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Ajuntament de València • Oficina d'Atenció Ciutadana (OAC) • Alta por Traslado de Residencia (UE)
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Trámite: <strong className="text-slate-900">EX.PD.05</strong></div>
          <div>Fecha: <strong className="text-slate-900">{printDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-amber-50/70 border border-amber-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-amber-950 uppercase tracking-wider block font-bold">
            Distrito / Barrio
          </span>
          <div className="text-xs font-bold text-amber-900 print:text-black font-mono mt-0.5">
            <FillIn value={data.neighborhood} width="w-24" />
          </div>
          <span className="text-[9px] text-amber-800 print:text-black block">
            <FillIn value={data.district} width="w-24" />
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Solicitantes
          </span>
          <div className="text-base font-bold text-slate-950 font-mono mt-0.5">
            {data.applicants.length} Personas
          </div>
          <span className="text-[9px] text-slate-500 block">
            Unidad de Convivencia
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Régimen de Tenencia
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            Arrendamiento Habitual
          </div>
          <span className="text-[9px] text-slate-500 block">
            Duración: <FillIn value={data.leaseDurationMonths} width="w-8" /> Meses
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Tasa Municipal
          </span>
          <div className="text-base font-bold text-emerald-800 print:text-black font-mono mt-0.5">
            0,00 € (Gratuito)
          </div>
          <span className="text-[9px] text-emerald-700 print:text-black block font-semibold">
            Sin Tasa Administrativa
          </span>
        </div>
      </div>

      {/* 3. Section 1: Vivienda y Título de Ocupación */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Home className="w-3.5 h-3.5 text-slate-700" /> 1. Datos de la Vivienda y Título de Ocupación
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Dirección del Domicilio</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                Valencia
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Calle / Número:</strong> <FillIn value={data.dwellingAddress} width="w-48" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Referencia Catastral:</strong> <FillIn value={data.cadastralReference} width="w-40" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Fecha Inicio Contrato:</strong> <FillIn value={data.leaseStartDate} width="w-24" /> (<FillIn value={data.leaseDurationMonths} width="w-8" /> meses)
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Arrendador / Propietario</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                Titular Inmueble
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Nombre / Razón Social:</strong> <FillIn value={data.landlordName} width="w-44" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>DNI / NIE Propietario:</strong> <FillIn value={data.landlordDocNumber} width="w-32" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Teléfono Contacto:</strong> <FillIn value={data.landlordPhone} width="w-32" />
            </p>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Relación de Personas a Empadronar */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-slate-700" /> 2. Relación de Personas a Inscribir en la Hoja Padronal
          </span>
          <span className="text-[10px] font-mono text-slate-600">Ciudadanos Unión Europea</span>
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1.5 text-left w-6">#</th>
              <th className="border border-slate-300 p-1.5 text-left">Nombre Completo y Apellidos</th>
              <th className="border border-slate-300 p-1.5 text-left w-28">Nº Pasaporte (UE)</th>
              <th className="border border-slate-300 p-1.5 text-left w-24">Fecha Nacimiento</th>
              <th className="border border-slate-300 p-1.5 text-left w-28">Lugar y País</th>
              <th className="border border-slate-300 p-1.5 text-left w-24">Nacionalidad</th>
            </tr>
          </thead>
          <tbody>
            {data.applicants.map((app, idx) => (
              <tr key={app.id} className="h-12">
                <td className="border border-slate-300 p-1.5 text-center font-bold font-mono">
                  {idx + 1}
                </td>
                <td className="border border-slate-300 p-1.5 font-semibold text-slate-950">
                  <FillIn value={app.fullName} width="w-40" />
                  <span className="text-[9px] text-slate-500 block font-normal font-mono">Email: <FillIn value={app.email} width="w-24" /> • Tel: <FillIn value={app.phone} width="w-20" /></span>
                </td>
                <td className="border border-slate-300 p-1.5 font-mono font-bold text-slate-900">
                  {app.docNumber}
                </td>
                <td className="border border-slate-300 p-1.5 text-slate-700">
                  {app.birthDate}
                </td>
                <td className="border border-slate-300 p-1.5 text-slate-700">
                  {app.birthPlace}
                </td>
                <td className="border border-slate-300 p-1.5 text-slate-800 font-medium">
                  {app.nationality}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 5. Section 3: Documentación Aportada Checklist */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 3. Documentación Original y Justificantes Aportados
        </h2>
        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
          <div>☑ <strong>Pasaportes Originales en Vigor</strong> de todos los solicitantes (UE)</div>
          <div>☑ <strong>Contrato de Arrendamiento Original</strong> (vivienda habitual, mín. 6 meses)</div>
          <div>☑ <strong>Último Recibo de IBI</strong> o recibo de suministros (Luz / Agua) a nombre del arrendador</div>
          <div>☑ <strong>Fotocopia DNI / NIE del Propietario</strong> arrendador</div>
          <div>☑ <strong>Hoja Padronal Cumplimentada</strong> con datos de la unidad de convivencia</div>
          <div>☑ <strong>Declaración de Baja Consular / Traslado</strong> desde Varsovia, Polonia</div>
        </div>
      </div>

      {/* 6. Section 4: Declaración Responsable y Firmas */}
      <div className="space-y-1.5 print-avoid-break pt-1">
        <p className="text-[9.5px] text-slate-500 leading-relaxed italic">
          Los abajo firmantes declaran bajo su responsabilidad que todos los datos contenidos en la presente solicitud son ciertos y que fijan su residencia habitual en el domicilio indicado, autorizando al Ajuntament de València a realizar las comprobaciones oportunas.
        </p>
        <div className="grid grid-cols-3 gap-6 text-center text-[10.5px] pt-2">
          {data.applicants.map((app) => (
            <div key={app.id} className="space-y-1">
              <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">
                {app.fullName}
              </div>
              <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
                FIRMA SOLICITANTE{app.docNumber && ` (${app.docNumber})`}
              </span>
            </div>
          ))}

          <div className="space-y-1">
            <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-400 italic">
              [Registro de Entrada OAC]
            </div>
            <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
              AJUNTAMENT DE VALÈNCIA
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
