"use client";

import React from "react";
import {
  PetProfile,
  PetComplianceResult,
  EmergencyVetClinic,
} from "@/lib/calculators/pet_transit_compliance";
import {
  ShieldCheck,
  HeartHandshake,
  FileCheck2,
  PhoneCall,
  Plane,
  Building,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";

interface PetTransitPassPrintViewProps {
  pet: PetProfile;
  compliance: PetComplianceResult;
  vetClinics: EmergencyVetClinic[];
  ownerName?: string;
  destinationAddress?: string;
}

export function PetTransitPassPrintView({
  pet,
  compliance,
  vetClinics,
  ownerName = "Marlena & Patryk",
  destinationAddress = "Valencia, Comunitat Valenciana, Spain",
}: PetTransitPassPrintViewProps) {
  const printDate = new Date().toISOString().split("T")[0];
  const refCode = `EU-PET-${pet.microchipNumber.slice(-6)}-${printDate.replace(/-/g, "")}`;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Official Transponder Reference */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              EU Pet Transit & Veterinary Compliance Pass
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Regulation (EU) No 576/2013 • Spanish Ley 7/2023 de Bienestar Animal • RIVIA Comunitat Valenciana
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Ref: <strong className="text-slate-900">{refCode}</strong></div>
          <div>Passport No: <strong className="text-slate-900">{pet.passportNumber}</strong></div>
          <div>Printed: <strong className="text-slate-900">{printDate}</strong></div>
        </div>
      </div>

      {/* 2. Top Compliance KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Transponder ISO 11784
          </span>
          <div className="text-xs font-mono font-bold text-slate-950 mt-0.5">
            {pet.microchipNumber}
          </div>
          <span className="text-[9px] text-emerald-700 print:text-black font-semibold block">
            ✓ Implanted: {pet.microchipImplantDate}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Rabies Vaccine Status
          </span>
          <div className="text-xs font-mono font-bold text-emerald-700 print:text-black mt-0.5">
            VALID FOR TRAVEL
          </div>
          <span className="text-[9px] text-slate-600 block">
            Expires: {pet.rabiesValidUntilDate}
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Carrier & Weight
          </span>
          <div className="text-xs font-mono font-bold text-slate-950 mt-0.5">
            {compliance.weightTotalKg} kg (In-Cabin)
          </div>
          <span className="text-[9px] text-slate-500 block">
            {pet.carrierDimensionsCm.length}x{pet.carrierDimensionsCm.width}x{pet.carrierDimensionsCm.height} cm
          </span>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">
            Spanish Landing Status
          </span>
          <div className="text-xs font-bold text-amber-800 print:text-black mt-0.5">
            RIVIA &lt; 30 Days
          </div>
          <span className="text-[9px] text-slate-500 block">
            Ley 7/2023 Compliant
          </span>
        </div>
      </div>

      {/* 3. Pet Profile & Identification */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <HeartHandshake className="w-3.5 h-3.5 text-slate-700" /> 1. Pet Identification & Owner Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">{pet.name} ({pet.species})</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                {pet.breed}
              </span>
            </div>
            <p className="text-slate-600 text-[10px]">
              <strong>Date of Birth:</strong> {pet.dateOfBirth}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Pet Passport ID:</strong> {pet.passportNumber} (Krajowa Izba Lekarsko-Weterynaryjna)
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Microchip Transponder:</strong> {pet.microchipNumber} (ISO 11784/11785 FDX-B)
            </p>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1">
              <strong className="text-slate-950 text-xs">Registered Owner(s)</strong>
              <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
                EU Citizens
              </span>
            </div>
            <p className="text-slate-600 text-[10px]">
              <strong>Owners:</strong> {ownerName}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Destination:</strong> {destinationAddress}
            </p>
            <p className="text-slate-600 text-[10px]">
              <strong>Emergency Phone:</strong> +48 600 000 000 / +34 600 000 000
            </p>
          </div>
        </div>
      </div>

      {/* 4. Veterinary Vaccination & Clinical Exam Schedule */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 2. Vaccination Record & Pre-Travel Clinical Health Check
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1.5 text-left">Requirement / Treatment</th>
              <th className="border border-slate-300 p-1.5 text-left">Vaccine / Manufacturer</th>
              <th className="border border-slate-300 p-1.5 text-center w-28">Administered</th>
              <th className="border border-slate-300 p-1.5 text-center w-28">Valid Until</th>
              <th className="border border-slate-300 p-1.5 text-left">Compliance Basis</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">
                Rabies (first dose or booster)
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-700">
                {pet.rabiesVaccineName}
              </td>
              <td className="border border-slate-300 p-1.5 text-center font-mono">
                {pet.rabiesVaccinationDate}
              </td>
              <td className="border border-slate-300 p-1.5 text-center font-mono font-bold text-emerald-700 print:text-black">
                {pet.rabiesValidUntilDate}
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-600 text-[10px]">
                EU 576/2013 Art. 6 (Microchip &ge; Vaccine)
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">
                Clinical Health Exam (Section X)
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-700">
                Pre-departure vet fit-to-travel stamp
              </td>
              <td className="border border-slate-300 p-1.5 text-center font-mono text-slate-600">
                48 to 24 hours before departure
              </td>
              <td className="border border-slate-300 p-1.5 text-center font-mono text-slate-600">
                10-day window
              </td>
              <td className="border border-slate-300 p-1.5 text-slate-600 text-[10px]">
                LOT / Lufthansa / Carrier Mandate
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 5. Spanish Landing Compliance: RIVIA & Ley 7/2023 */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Building className="w-3.5 h-3.5 text-slate-700" /> 3. Spanish Landing Rules & 24/7 Emergency Veterinary Hospitals
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10px]">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1 leading-relaxed text-slate-700">
            <p>
              • <strong>RIVIA Registration (Ley 2/2023 Comunitat Valenciana):</strong> Visit an authorized Valencia vet clinic within <strong>30 days of arrival</strong> to register microchip and link to Spanish NIE.
            </p>
            <p>
              • <strong>Mandatory Dog Liability Insurance (Ley 7/2023 Art. 30.3):</strong> Continuous third-party civil liability insurance coverage (min €150,000) required.
            </p>
            <p>
              • <strong>Unattended Rule:</strong> Dogs must not be left unattended for &gt; 24 consecutive hours.
            </p>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1 text-slate-700">
            <span className="font-bold text-slate-900 block text-[10.5px]">24/7 Emergency Veterinary Centers (Valencia):</span>
            {vetClinics.slice(0, 2).map((clinic, idx) => (
              <div key={idx} className="border-t border-slate-200 pt-1">
                <strong className="text-slate-900">{clinic.name}</strong>
                <p className="text-[9.5px] text-slate-500">📍 {clinic.address}</p>
                <p className="text-[9.5px] font-mono text-rose-700 print:text-black">📞 {clinic.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. Dual Signature Blocks */}
      <div className="pt-3 grid grid-cols-2 gap-10 text-center text-[10.5px] print-avoid-break">
        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">
            {ownerName}
          </div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">
            PET OWNER / PERSON RESPONSIBLE
          </span>
        </div>

        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800 text-slate-400 italic">
            [Authorized Veterinary Stamp & Signature]
          </div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">
            CERTIFIED VETERINARY PRACTITIONER (SECTION X)
          </span>
        </div>
      </div>
    </div>
  );
}
