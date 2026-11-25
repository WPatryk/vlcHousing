"use client";

import React from "react";
import { SipDossierData, generateSipReferenceCode } from "@/lib/calculators/sip_healthcare";
import {
  Building2,
  ShieldCheck,
  UserCheck,
  FileCheck2,
  Stethoscope,
  HeartPulse,
} from "lucide-react";
import { FillIn } from "./FillIn";

interface SipHealthcareDossierPrintViewProps {
  data: SipDossierData;
}

export function SipHealthcareDossierPrintView({ data }: SipHealthcareDossierPrintViewProps) {
  const printDate = new Date().toISOString().split("T")[0];
  const refCode = generateSipReferenceCode(printDate);

  const isAutonomo = data.coveragePathway === "alta_autonomo";

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Official GVA Sanitat Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <HeartPulse className="w-6 h-6 text-terracotta-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Sol·licitud d'Alta en el Sistema d'Informació Poblacional (SIP)
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Conselleria de Sanitat Universal i Salut Pública • Generalitat Valenciana • Asistencia Sanitaria Pública
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Trámite: <strong className="text-slate-900">GVA-SIP-01</strong></div>
          <div>Fecha: <strong className="text-slate-900">{printDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-amber-50/70 border border-amber-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-amber-950 uppercase tracking-wider block font-bold">
            Centro de Salud Asignado
          </span>
          <div className="text-xs font-bold text-amber-900 print:text-black font-mono mt-0.5 truncate">
            {data.assignedHealthCenter.name}
          </div>
          <span className="text-[9px] text-amber-800 print:text-black block">
            {data.assignedHealthCenter.neighborhood}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Modalidad Cobertura
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            {isAutonomo ? "RETA / INSS (Autónomo)" : "Formulario S1 (NFZ UE)"}
          </div>
          <span className="text-[9px] text-slate-500 block">
            {isAutonomo ? "Seguridad Social ES" : "Transferencia Polonia"}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Médico de Cabecera
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5 truncate">
            {data.assignedDoctor.fullName}
          </div>
          <span className="text-[9px] text-slate-500 block">
            {data.assignedDoctor.shift === "morning" ? "Turno Mañana" : "Turno Tarde"}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Tasa Emisión SIP
          </span>
          <div className="text-base font-bold text-emerald-800 print:text-black font-mono mt-0.5">
            0,00 € (Gratuito)
          </div>
          <span className="text-[9px] text-emerald-700 print:text-black block font-semibold">
            Cobertura Universal GVA
          </span>
        </div>
      </div>

      {/* 3. Section 1: Datos del Solicitante / Titular */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-slate-700" /> 1. Datos Identificativos del Solicitante
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Identidad Personal</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                {data.applicant.nationality}
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Nombre y Apellidos:</strong> <FillIn value={data.applicant.fullName} width="w-44" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Documento ({data.applicant.docType}):</strong> <FillIn value={data.applicant.docNumber} />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Fecha y Lugar de Nacimiento:</strong> <FillIn value={data.applicant.birthDate} width="w-20" /> · <FillIn value={data.applicant.birthPlace} />
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Domicilio en Valencia (Padrón)</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                Zona Básica
              </span>
            </div>
            <p className="text-slate-700 text-[10.5px]">
              <strong>Dirección Habitual:</strong> <FillIn value={data.applicant.addressValencia} width="w-44" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Código Postal / Barrio:</strong> <FillIn value={data.applicant.postalCode} width="w-12" /> • <FillIn value={data.applicant.neighborhood} width="w-24" />
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Contacto:</strong> <FillIn value={data.applicant.phone} width="w-24" /> • <FillIn value={data.applicant.email} width="w-32" />
            </p>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Modalidad de Acreditación Sanitaria */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-700" /> 2. Modalidad de Acreditación del Derecho a la Asistencia Sanitaria
          </span>
          <span className="text-[10px] font-mono text-slate-600">INSS / Reglamentos UE</span>
        </h2>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2 text-[10.5px]">
          {isAutonomo ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-slate-500 block text-[9.5px]">Régimen de Afiliación:</span>
                <strong className="text-slate-900">Régimen Especial de Trabajadores Autónomos (RETA)</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Nº Afiliación Seguridad Social (NAF):</span>
                <strong className="text-slate-900 font-mono"><FillIn value={data.socialSecurityNumber} /></strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Organismo Competente:</span>
                <span className="text-slate-800 font-medium">Instituto Nacional de la Seguridad Social (INSS)</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Acreditación del Derecho:</span>
                <span className="text-slate-800 font-medium">Certificado de Asistencia Sanitaria emitido por INSS</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-slate-500 block text-[9.5px]">Instrumento Comunitario:</span>
                <strong className="text-slate-900">Formulario S1 (Reglamentos CE 883/2004 y 987/2009)</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Nº Certificado S1 / Referencia NFZ:</span>
                <strong className="text-slate-900 font-mono"><FillIn value={data.s1FormCertificateNumber} /></strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Institución de Origen:</span>
                <span className="text-slate-800 font-medium">Narodowy Fundusz Zdrowia – NFZ (Polonia)</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9.5px]">Validación en España:</span>
                <span className="text-slate-800 font-medium">CAISS / INSS Valencia (Calle Bailén / Sant Vicent Màrtir)</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Section 3: Centro de Salud y Asignación Médica */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Stethoscope className="w-3.5 h-3.5 text-slate-700" /> 3. Centro de Salud y Equipo de Atención Primaria
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10.5px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <strong className="text-slate-950 text-xs block">{data.assignedHealthCenter.name}</strong>
            <p className="text-slate-700 text-[10px]">
              <strong>Dirección:</strong> {data.assignedHealthCenter.address}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Teléfono Atención / Citas:</strong> {data.assignedHealthCenter.phone} • {data.assignedHealthCenter.appointmentPhone}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Punto de Urgencias PAC:</strong> {data.assignedHealthCenter.emergencyPointPac.name} (Tlf: {data.assignedHealthCenter.emergencyPointPac.phone})
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Hospital de Referencia:</strong> {data.assignedHealthCenter.referenceHospital}
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <strong className="text-slate-950 text-xs block">Médico de Familia Asignado</strong>
            <p className="text-slate-700 text-[10px]">
              <strong>Facultativo:</strong> {data.assignedDoctor.fullName}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Nº Colegiado / Especialidad:</strong> {data.assignedDoctor.collegiateNumber} ({data.assignedDoctor.specialty})
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Horario / Turno:</strong> {data.assignedDoctor.shift === "morning" ? "Mañana (08:00 - 15:00)" : "Tarde (14:00 - 21:00)"}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Ubicación Consulta:</strong> {data.assignedDoctor.consultationRoom}
            </p>
          </div>
        </div>
      </div>

      {/* 6. Section 4: Documentación Aportada Checklist */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 4. Documentación Original Aportada
        </h2>
        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
          <div>☑ <strong>Pasaporte Original en Vigor</strong> (UE) + Fotocopia</div>
          <div>☑ <strong>Certificado de Empadronamiento</strong> en Valencia (&lt; 3 meses de antigüedad)</div>
          <div>
            ☑ <strong>{isAutonomo ? "Documento de Asistencia Sanitaria INSS / NAF" : "Formulario S1 Original NFZ"}</strong>
          </div>
          <div>☑ <strong>{isAutonomo ? "Resolución de Alta en TGSS (RETA)" : "Homologación CAISS / INSS Valencia"}</strong></div>
          <div>☑ <strong>Formulario Solicitud SIP</strong> cumplimentado y firmado</div>
          <div>☑ <strong>NIE Verde / Certificado de Registro UE</strong> (o resguardo EX-18)</div>
        </div>
      </div>

      {/* 7. Section 5: Declaración Responsable y Firmas */}
      <div className="space-y-1.5 print-avoid-break pt-1">
        <p className="text-[9.5px] text-slate-500 leading-relaxed italic">
          El solicitante declara bajo su responsabilidad que todos los datos consignados en la presente solicitud son veraces y que reúne los requisitos establecidos en la Ley 14/1986 General de Sanidad y la normativa de la Conselleria de Sanitat Universal i Salut Pública para el alta en el SIP.
        </p>
        <div className="grid grid-cols-2 gap-8 text-center text-[10.5px] pt-3">
          <div className="space-y-1">
            <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">
              {data.applicant.fullName}
            </div>
            <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
              FIRMA DEL SOLICITANTE{data.applicant.docNumber && ` (${data.applicant.docNumber})`}
            </span>
          </div>

          <div className="space-y-1">
            <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-400 italic">
              [Sello Registro de Entrada / Centro de Salud]
            </div>
            <span className="text-slate-500 text-[9px] block uppercase tracking-wider font-mono">
              CONSELLERIA DE SANITAT UNIVERSAL
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
