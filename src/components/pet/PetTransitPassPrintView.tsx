"use client";

import React from "react";
import type { Pet } from "@/db/schema";
import { addDays, rabiesStatus, type EmergencyVetClinic, type RabiesStatus } from "@/lib/calculators/pet_transit_compliance";
import { RIVIA_STATUTORY_WINDOW_DAYS } from "@/lib/calculators/rivia_registry";
import { ShieldCheck, HeartHandshake, FileCheck2, Building } from "lucide-react";

interface PetTransitPassPrintViewProps {
  pet: Pet;
  flightOn: string;
  vetClinics: EmergencyVetClinic[];
}

const NOT_ENTERED = "Not entered";
const OWNERS = "Marlena & Patryk";
const DESTINATION = "Valencia, Comunitat Valenciana, Spain";

/** The pass is always printed in English for vets and airline staff. */
function rabiesStatusEnglish(status: RabiesStatus) {
  switch (status.code) {
    case "valid": return "VALID FOR TRAVEL";
    case "noData": return "NO DATA";
    case "chipAfterVaccine": return "NOT VALID: MICROCHIP AFTER VACCINE";
    case "vaccineAfterFlight": return "NOT VALID: VACCINE AFTER FLIGHT";
    case "expiresBeforeFlight": return "NOT VALID: EXPIRES BEFORE FLIGHT";
    case "tooSoon": return `NOT VALID UNTIL ${status.validFrom}`;
  }
}

export function PetTransitPassPrintView({
  pet,
  flightOn,
  vetClinics,
}: PetTransitPassPrintViewProps) {
  const printDate = new Date().toISOString().split("T")[0];
  const status = rabiesStatus(pet, flightOn);
  const shown = (value: string | null) => value || NOT_ENTERED;

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              EU Pet Transit & Veterinary Compliance Pass
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Regulation (EU) No 576/2013 • RIVIA Comunitat Valenciana
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Flight: <strong className="text-slate-900">{flightOn}</strong></div>
          <div>Printed: <strong className="text-slate-900">{printDate}</strong></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 print-avoid-break">
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">Transponder ISO 11784</span>
          <div className="text-xs font-mono font-bold text-slate-950 mt-0.5">{shown(pet.chipNumber)}</div>
          <span className="text-[9px] text-slate-600 block">Implanted: {shown(pet.chipOn)}</span>
        </div>
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">Rabies Vaccine Status on {flightOn}</span>
          <div className={`text-xs font-mono font-bold mt-0.5 print:text-black ${status.code === "valid" ? "text-emerald-700" : "text-rose-700"}`}>
            {rabiesStatusEnglish(status)}
          </div>
          <span className="text-[9px] text-slate-600 block">Expires: {shown(pet.rabiesValidUntil)}</span>
        </div>
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-center">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-medium">Spanish Landing Status</span>
          <div className="text-xs font-bold text-amber-800 print:text-black mt-0.5">RIVIA by {addDays(flightOn, RIVIA_STATUTORY_WINDOW_DAYS)}</div>
          <span className="text-[9px] text-slate-500 block">Within {RIVIA_STATUTORY_WINDOW_DAYS} days of arrival</span>
        </div>
      </div>

      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <HeartHandshake className="w-3.5 h-3.5 text-slate-700" /> 1. Pet Identification & Owner Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <strong className="text-slate-950 text-xs block border-b border-slate-100 pb-1">{pet.name}</strong>
            <p className="text-slate-600 text-[10px]"><strong>Microchip Transponder:</strong> {shown(pet.chipNumber)} (ISO 11784/11785)</p>
            <p className="text-slate-600 text-[10px]"><strong>Microchip Implanted:</strong> {shown(pet.chipOn)}</p>
          </div>
          <div className="p-3 bg-white border border-slate-200 rounded space-y-1">
            <strong className="text-slate-950 text-xs block border-b border-slate-100 pb-1">Registered Owner(s)</strong>
            <p className="text-slate-600 text-[10px]"><strong>Owners:</strong> {OWNERS}</p>
            <p className="text-slate-600 text-[10px]"><strong>Destination:</strong> {DESTINATION}</p>
          </div>
        </div>
      </div>

      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-slate-700" /> 2. Vaccination Record & Pre-Travel Clinical Health Check
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1.5 text-left">Requirement / Treatment</th>
              <th className="border border-slate-300 p-1.5 text-center w-28">Administered</th>
              <th className="border border-slate-300 p-1.5 text-center w-28">Valid Until</th>
              <th className="border border-slate-300 p-1.5 text-left">Compliance Basis</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">Rabies {pet.isRabiesBooster ? "Booster" : "Primary"}</td>
              <td className="border border-slate-300 p-1.5 text-center font-mono">{shown(pet.rabiesOn)}</td>
              <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">{shown(pet.rabiesValidUntil)}</td>
              <td className="border border-slate-300 p-1.5 text-slate-600 text-[10px]">EU 576/2013 Art. 6 (Microchip &le; Vaccine, 21 days after a primary vaccine)</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-1.5 font-semibold text-slate-900">Clinical Health Exam (pre-departure vet fit-to-travel stamp)</td>
              <td className="border border-slate-300 p-1.5 text-center font-mono text-slate-600">{addDays(flightOn, -2)} to {addDays(flightOn, -1)}</td>
              <td className="border border-slate-300 p-1.5 text-center font-mono text-slate-600">{flightOn}</td>
              <td className="border border-slate-300 p-1.5 text-slate-600 text-[10px]">Airline requirement</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Building className="w-3.5 h-3.5 text-slate-700" /> 3. Spanish Landing Rules & 24/7 Emergency Veterinary Hospitals
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10px]">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1 leading-relaxed text-slate-700">
            <p>
              • <strong>RIVIA Registration (Ley 2/2023 Comunitat Valenciana):</strong> Visit an authorized Valencia vet clinic within <strong>{RIVIA_STATUTORY_WINDOW_DAYS} days of arrival</strong> to register the microchip and link it to the Spanish NIE.
            </p>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1 text-slate-700">
            <span className="font-bold text-slate-900 block text-[10.5px]">24/7 Emergency Veterinary Centers (Valencia):</span>
            {vetClinics.slice(0, 2).map((clinic) => (
              <div key={clinic.name} className="border-t border-slate-200 pt-1">
                <strong className="text-slate-900">{clinic.name}</strong>
                <p className="text-[9.5px] text-slate-500">📍 {clinic.address}</p>
                <p className="text-[9.5px] font-mono text-rose-700 print:text-black">📞 {clinic.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-3 grid grid-cols-2 gap-10 text-center text-[10.5px] print-avoid-break">
        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-800">{OWNERS}</div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">PET OWNER / PERSON RESPONSIBLE</span>
        </div>
        <div className="space-y-1">
          <div className="border-b border-slate-400 pb-7 mb-1 font-semibold text-slate-400 italic">[Authorized Veterinary Stamp & Signature]</div>
          <span className="text-slate-500 text-[9.5px] block uppercase tracking-wider font-mono">CERTIFIED VETERINARY PRACTITIONER</span>
        </div>
      </div>
    </div>
  );
}
