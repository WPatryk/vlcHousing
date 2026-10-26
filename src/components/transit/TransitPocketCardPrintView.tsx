"use client";

import type { TripDocuments } from "@/lib/export/trip_documents";
import { useLanguage } from "@/lib/i18n/LanguageContext";


import React from "react";
import {
  ShieldAlert,
  PhoneCall,
  Car,
  Dog,
  Building,
  Scissors,
  QrCode,
  ShieldCheck,
  CreditCard,
  HeartPulse,
} from "lucide-react";

export function TransitPocketCardPrintView({ trip }: { trip: TripDocuments }) {
  const cardData = trip.pocket;
  const { t } = useLanguage();
  const copy = t.tripDocument;

  return (
    <div className="bg-white text-stone-900 font-sans p-4 sm:p-6 rounded-2xl shadow-sm border border-stone-300 text-[11px] space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-2 print:text-black">
      {/* Print Instructions Header (hidden in actual print if desired or minimal) */}
      <div className="border-b border-stone-300 pb-2 flex flex-col sm:flex-row print:flex-col items-start justify-between gap-2 print:border-stone-400">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-800 print:text-black" />
          <div>
            <h1 className="text-sm sm:text-base font-serif font-bold uppercase tracking-wider text-stone-950">
              Warsaw ➔ Valencia • Foldable Transit Pocket Card
            </h1>
            <p className="text-[10px] text-stone-600">
              {trip.route.id} · {trip.route.entryLeg} · {Math.round(trip.plan.totals.km)} km · {trip.countries.join(" → ")}
            </p>
          </div>
        </div>
        <div className="text-right text-[10px] font-mono text-stone-500">
          <div>{copy.departure}: {trip.departureAt}</div><div>{copy.targetArrival}: {trip.targetArrivalAt}</div><div>{copy.scheduledArrival}: {trip.scheduledArrivalAt}</div><div>Ref: <strong className="text-stone-900">{cardData.serialCode}</strong></div>
          <div>Travelers: <strong className="text-stone-900">{cardData.travelers}</strong></div>
        </div>
      </div>

      {/* 2x2 4-Panel Grid with Dotted Fold Lines */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print:grid-cols-2 print:gap-3">
        {/* PANEL 1: Emergency & Assistance */}
        <div className="border-2 border-dashed border-stone-300 print:border-stone-400 rounded-xl p-3 bg-stone-50/60 print:bg-white flex flex-col justify-between space-y-2 relative">
          <span className="absolute top-2 right-2 text-[9px] font-mono bg-stone-200 print:bg-stone-100 px-1.5 py-0.5 rounded font-bold">
            PANEL 1
          </span>
          <div>
            <h2 className="font-serif font-bold text-xs text-amber-950 print:text-black flex items-center gap-1.5 border-b border-stone-200 pb-1">
              <PhoneCall className="w-3.5 h-3.5 text-red-700" /> Emergency Hotlines
            </h2>
            <div className="divide-y divide-stone-200/80 mt-1.5 space-y-1">
              {cardData.panel1_emergency.contacts.map((c, idx) => (
                <div key={idx} className="pt-1 flex justify-between items-start text-[10px]">
                  <div>
                    <strong className="text-stone-900 block">{c.country} • {c.label}</strong>
                    <span className="text-stone-500">{c.notes}</span>
                  </div>
                  <strong className="font-mono text-stone-950 text-right ml-2 shrink-0">{c.phone}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-stone-200 pt-1.5 text-[9px] text-stone-600">
            {copy.snapshot}
          </div>
        </div>

        {/* PANEL 2: Vehicle & Toll Credentials */}
        <div className="border-2 border-dashed border-stone-300 print:border-stone-400 rounded-xl p-3 bg-stone-50/60 print:bg-white flex flex-col justify-between space-y-2 relative">
          <span className="absolute top-2 right-2 text-[9px] font-mono bg-stone-200 print:bg-stone-100 px-1.5 py-0.5 rounded font-bold">
            PANEL 2
          </span>
          <div>
            <h2 className="font-serif font-bold text-xs text-stone-900 print:text-black flex items-center gap-1.5 border-b border-stone-200 pb-1">
              <Car className="w-3.5 h-3.5 text-stone-700" /> {copy.equipment}
            </h2>
            <div className="space-y-1.5 mt-1.5 text-[10px]">
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Vehicle:</span>
                <strong className="text-stone-900">{cardData.panel2_vehicle.model}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Plate & VIN:</span>
                <strong className="font-mono text-stone-900">{cardData.panel2_vehicle.licensePlate} • {cardData.panel2_vehicle.vin.slice(-8) || copy.unknown}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Insurance & Policy:</span>
                <strong className="font-mono text-stone-900">{cardData.panel2_vehicle.insurancePolicyNumber}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Green Card #:</span>
                <strong className="font-mono text-stone-900">{cardData.panel2_vehicle.greenCardNumber}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Toll Transponders:</span>
                <strong className="text-stone-900">{cardData.panel2_vehicle.tollBadges.join(", ") || copy.unknown}</strong>
              </div>
            </div>
          </div>
          <div className="border-t border-stone-200 pt-1.5 text-[9px] text-emerald-800 font-medium">
            {trip.notes.map(note => <p key={note}>{note}</p>)}
          </div>
        </div>

        {/* PANEL 3: Pet Health & 24h Vet */}
        <div className="border-2 border-dashed border-stone-300 print:border-stone-400 rounded-xl p-3 bg-stone-50/60 print:bg-white flex flex-col justify-between space-y-2 relative">
          <span className="absolute top-2 right-2 text-[9px] font-mono bg-stone-200 print:bg-stone-100 px-1.5 py-0.5 rounded font-bold">
            PANEL 3
          </span>
          <div>
            <h2 className="font-serif font-bold text-xs text-amber-950 print:text-black flex items-center gap-1.5 border-b border-stone-200 pb-1">
              <Dog className="w-3.5 h-3.5 text-amber-700" /> Pet Health & Vet Pass
            </h2>
            <div className="space-y-1.5 mt-1.5 text-[10px]">
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Dog Name & Breed:</span>
                <strong className="text-stone-900">{cardData.panel3_pet.dogName} ({cardData.panel3_pet.breed})</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Microchip ISO #:</span>
                <strong className="font-mono text-amber-900 font-bold">{cardData.panel3_pet.microchipNumber}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">EU Pet Passport:</span>
                <strong className="font-mono text-stone-900">{cardData.panel3_pet.passportNumber}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-0.5">
                <span className="text-stone-500">Rabies Clearance:</span>
                <strong className="font-mono text-stone-900">Valid to {cardData.panel3_pet.rabiesValidUntil}</strong>
              </div>
            </div>
          </div>
          <div className="border-t border-stone-200 pt-1.5 text-[9px] text-stone-700 flex justify-between items-center">
            <span>24h Vet: {cardData.panel3_pet.emergencyVetClinicName.slice(0, 25)}...</span>
            <strong className="font-mono text-red-800">{cardData.panel3_pet.emergencyVet24hPhone}</strong>
          </div>
        </div>

        {/* PANEL 4: 3 Overnight Hotels */}
        <div className="border-2 border-dashed border-stone-300 print:border-stone-400 rounded-xl p-3 bg-stone-50/60 print:bg-white flex flex-col justify-between space-y-2 relative">
          <span className="absolute top-2 right-2 text-[9px] font-mono bg-stone-200 print:bg-stone-100 px-1.5 py-0.5 rounded font-bold">
            PANEL 4
          </span>
          <div>
            <h2 className="font-serif font-bold text-xs text-stone-900 print:text-black flex items-center gap-1.5 border-b border-stone-200 pb-1">
              <Building className="w-3.5 h-3.5 text-stone-700" /> {copy.bookings}
            </h2>
            <div className="space-y-1.5 mt-1.5 text-[10px]">
              {cardData.panel4_hotels.stops.length === 0 && <p>{copy.noBookings}</p>}
              {cardData.panel4_hotels.stops.map((s) => (
                <div key={s.night} className="border-b border-stone-200/60 pb-1">
                  <div className="flex justify-between">
                    <strong className="text-stone-900">N{s.night}: {s.city}</strong>
                    
                  </div>
                  <div className="flex justify-between text-[9px] text-stone-500">
                    <span>{s.hotelName}</span>
                    <span className="font-mono">{s.phone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-stone-200 pt-1.5 text-[9px] text-stone-500 italic">
            ✂️ Fold along dashed lines into 4 compact panels. Keep in vehicle glovebox or passport wallet.
          </div>
        </div>
      </div>
    </div>
  );
}
