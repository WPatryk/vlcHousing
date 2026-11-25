"use client";

import React from "react";
import { RiviaDossierData } from "@/lib/calculators/rivia_registry";
import { Dog, ShieldCheck, Heart, Stethoscope, User, MapPin } from "lucide-react";

interface RiviaTransferRequestPrintViewProps {
  data: RiviaDossierData;
}

export function RiviaTransferRequestPrintView({
  data,
}: RiviaTransferRequestPrintViewProps) {
  const { pet, owner, selectedClinic, referenceCode, generatedDate, arrivalDate } = data;
  const orBlank = (value: string) => value || "__________";
  const neutered = pet.neutered === undefined ? "" : pet.neutered ? "(Esterilizado)" : "(Sin esterilizar)";
  const isChipBeforeVaccine = Boolean(pet.microchipImplantDate && pet.rabiesVaccinationDate) && pet.microchipImplantDate <= pet.rabiesVaccinationDate;
  const isBoosterValidOnArrival = pet.isBooster && Boolean(pet.rabiesVaccinationDate && arrivalDate && pet.rabiesValidUntilDate)
    && pet.rabiesVaccinationDate <= arrivalDate && arrivalDate <= pet.rabiesValidUntilDate;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3 print:text-black">
      {/* 1. Official Heading & Metadata */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <Dog className="w-6 h-6 text-emerald-800 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Solicitud de Alta y Transferencia de Microchip en RIVIA
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Consell Valencià de Col·legis Veterinaris (CVCV) • Registro Supramunicipal de Identificación de Animales de Compañía • Ley 2/2023
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{referenceCode}</strong></div>
          <div>Modelo: <strong className="text-slate-900">RIVIA-MOD-TR01</strong></div>
          <div>Fecha: <strong className="text-slate-900">{generatedDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-emerald-50/70 border border-emerald-300 rounded text-center print:bg-slate-50 print:border-slate-300">
          <span className="text-[10px] text-emerald-950 uppercase tracking-wider block font-bold">
            Animal Registrado
          </span>
          <div className="text-xs font-bold text-emerald-900 print:text-black font-mono mt-0.5">
            {orBlank(pet.name)}{pet.breed && ` (${pet.breed})`}
          </div>
          <span className="text-[9px] text-emerald-800 print:text-black block">
            Especie {pet.species}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Microchip ISO 11784/85
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            {orBlank(pet.microchipNumber)}
          </div>
          <span className="text-[9px] text-slate-500 block">
            15 Dígitos FDX-B
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Pasaporte Comunitario
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            {orBlank(pet.passportNumber)}
          </div>
          <span className="text-[9px] text-slate-500 block">
            EU Pet Passport (PL)
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Plazo Ley 2/2023
          </span>
          <div className="text-xs font-bold text-slate-950 font-mono mt-0.5">
            30 Días Naturales
          </div>
          <span className="text-[9px] text-slate-500 block">
            Desde Llegada Física
          </span>
          <span className="text-[9px] text-slate-700 block font-mono">Llegada: {orBlank(arrivalDate)}</span>
        </div>
      </div>

      {/* 3. Section 1: Identificación del Animal */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Dog className="w-3.5 h-3.5 text-slate-700" /> 1. Datos de Identificación del Animal de Compañía
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600">Nombre del Animal:</span>
              <strong className="text-slate-950">{orBlank(pet.name)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Especie y Sexo:</span>
              <span className="text-slate-900 font-medium">{pet.species} • {orBlank(pet.sex)} {neutered}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Raza y Capa:</span>
              <span className="text-slate-900 font-medium">{orBlank(pet.breed)} • {orBlank(pet.color)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Fecha de Nacimiento:</span>
              <span className="text-slate-900 font-mono">{orBlank(pet.dateOfBirth)}</span>
            </div>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600">Código de Microchip:</span>
              <strong className="text-slate-950 font-mono">{orBlank(pet.microchipNumber)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Fecha de Implantación:</span>
              <span className="text-slate-900 font-mono">{orBlank(pet.microchipImplantDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Ubicación del Transpondedor:</span>
              <span className="text-slate-900">{orBlank(pet.microchipLocation)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Pasaporte UE:</span>
              <strong className="text-slate-950 font-mono">{orBlank(pet.passportNumber)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Section 2: Datos de la Persona Titular */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-slate-700" /> 2. Datos de la Persona Titular (Responsable Legal)
        </h2>
        <div className="p-3 bg-white border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div>
            <div className="text-slate-600">Nombre Completo:</div>
            <div className="font-bold text-slate-950 text-xs mt-0.5">{orBlank(owner.fullName)}</div>
            <div className="text-slate-600 mt-1">Documento de Identidad ({owner.docType}):</div>
            <div className="font-mono font-bold text-slate-900">{orBlank(owner.docNumber)} ({orBlank(owner.nationality)})</div>
          </div>
          <div>
            <div className="text-slate-600">Domicilio en Valencia:</div>
            <div className="font-medium text-slate-950 mt-0.5">{orBlank(owner.addressValencia)}</div>
            <div className="text-slate-600 text-[10px]">{orBlank(owner.postalCode)} València ({orBlank(owner.neighborhood)} - {orBlank(owner.district)})</div>
            <div className="text-slate-600 mt-1">Teléfono de Contacto (Red Alerta RIVIA):</div>
            <div className="font-mono font-bold text-slate-900">{orBlank(owner.phone)} • {orBlank(owner.email)}</div>
          </div>
        </div>
      </div>

      {/* 5. Section 3: Historial Sanitario & Vacuna Antirrábica */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-slate-700" /> 3. Registro Sanitario y Vacuna Antirrábica Oficial
        </h2>
        <div className="p-3 bg-white border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          <div>
            <div className="text-slate-600">Vacuna Inoculada:</div>
            <div className="font-bold text-slate-900">{orBlank(pet.rabiesVaccineName)}</div>
            <div className="text-[10px] text-slate-500">Vacuna Inactivada Autorizada UE</div>
          </div>
          <div>
            <div className="text-slate-600">Fecha de Vacunación:</div>
            <div className="font-mono font-semibold text-slate-900">{orBlank(pet.rabiesVaccinationDate)}</div>
            {isChipBeforeVaccine && <div className="text-[10px] text-slate-500">Posterior a Microchip (Conforme)</div>}
          </div>
          <div>
            <div className="text-slate-600">Inmunidad Válida Hasta:</div>
            <div className="font-mono font-bold text-emerald-800 print:text-black">{orBlank(pet.rabiesValidUntilDate)}</div>
            {isBoosterValidOnArrival && <div className="text-[10px] text-emerald-700 print:text-black font-medium">Booster Activo en Vigor</div>}
          </div>
        </div>
      </div>

      {/* 6. Section 4: Centro Veterinario Colaborador */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Stethoscope className="w-3.5 h-3.5 text-slate-700" /> 4. Centro Veterinario Colaborador del RIVIA Designado
        </h2>
        <div className="p-3 bg-white border border-slate-200 rounded grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div>
            <div className="font-bold text-slate-950 text-xs">{selectedClinic.name}</div>
            <div className="text-slate-600 text-[10px] mt-0.5">{selectedClinic.address} • {selectedClinic.district}</div>
            <div className="text-slate-600 text-[10px]">Tel: {selectedClinic.phone} • {selectedClinic.schedule}</div>
          </div>
          <div className="border-t sm:border-t-0 sm:border-l border-slate-200 sm:pl-3 pt-2 sm:pt-0 space-y-1 text-[10px]">
            <div className="flex items-center gap-1.5 text-slate-800">
              <span className="font-mono font-bold">[X]</span> Lectura física electrónica de transpondedor ISO conforme.
            </div>
            <div className="flex items-center gap-1.5 text-slate-800">
              <span className="font-mono font-bold">[X]</span> Cotejo de Pasaporte Europeo y titularidad legal.
            </div>
            <div className="flex items-center gap-1.5 text-slate-800">
              <span className="font-mono font-bold">[X]</span> Grabación telemática en plataforma RIVIA en plazo &le; 2 días hábiles.
            </div>
          </div>
        </div>
      </div>

      {/* 7. Section 5: Declaración Responsable & Firmas */}
      <div className="space-y-2 print-avoid-break pt-1">
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-700 leading-relaxed">
          <strong>Declaración Responsable (Ley 2/2023 de la Generalitat Valenciana):</strong> La persona titular declara bajo su responsabilidad que los datos reflejados en esta solicitud son veraces y corresponden fielmente al animal presentado, solicitando su inscripción reglamentaria en el Registro Supramunicipal de Identificación de Animales de Compañía de la Comunitat Valenciana (RIVIA).
        </div>

        <div className="grid grid-cols-2 gap-4 pt-1">
          <div className="border border-slate-300 rounded p-3 text-center space-y-8 min-h-[85px] bg-white">
            <span className="text-[10px] font-bold text-slate-700 uppercase block border-b border-slate-200 pb-1">
              Firma de la Persona Titular
            </span>
            <div className="text-[9px] text-slate-400 italic">
              Fdo.: {orBlank(owner.fullName)}
            </div>
          </div>

          <div className="border border-slate-300 rounded p-3 text-center space-y-8 min-h-[85px] bg-white">
            <span className="text-[10px] font-bold text-slate-700 uppercase block border-b border-slate-200 pb-1">
              Firma y Sello del/de la Veterinario/a Colaborador/a
            </span>
            <div className="text-[9px] text-slate-400 italic">
              N.º Colegiado/a ICOVV: ___________________
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
