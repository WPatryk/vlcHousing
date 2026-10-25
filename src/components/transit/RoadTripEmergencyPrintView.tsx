"use client";

import { DEFAULT_ROUTE_DISTANCE_LABEL } from "@/lib/routes/route_catalog";


import React from "react";
import {
  TransitCheckpoint,
  EmergencyContact,
  TollTransponderGuide,
} from "@/lib/calculators/transit_execution";
import {
  ShieldAlert,
  PhoneCall,
  MapPin,
  Car,
  AlertTriangle,
  Hotel,
  CheckCircle2,
} from "lucide-react";

import { useTripAnchors } from "@/lib/TripAnchorContext";
import { getTripDeparture, getTripArrival } from "@/lib/calculators/trip_settings";

interface RoadTripEmergencyPrintViewProps {
  checkpoints: TransitCheckpoint[];
  emergencyContacts: EmergencyContact[];
  transponderGuide: TollTransponderGuide;
  travelDate?: string;
}

export function RoadTripEmergencyPrintView({
  checkpoints,
  emergencyContacts,
  transponderGuide,
  travelDate,
}: RoadTripEmergencyPrintViewProps) {
  const anchors = useTripAnchors();
  const dates = travelDate ?? `${getTripDeparture(anchors).slice(0, 10)} → ${getTripArrival(anchors).slice(0, 10)}`;
  const printDate = new Date().toISOString().split("T")[0];

  return (
    <div className="bg-white text-slate-900 font-sans p-6 sm:p-8 rounded-xl shadow border border-slate-300 text-xs space-y-4 print:border-none print:shadow-none print:p-0 print:m-0 print:space-y-3.5 print:text-black">
      {/* 1. Header & Emergency Banner */}
      <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end gap-2 print-avoid-break">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-amber-700 print:text-black" />
            <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-950 font-serif">
              Warsaw ➔ Valencia Road Trip Emergency Dossier
            </h1>
          </div>
          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
            Route A ({DEFAULT_ROUTE_DISTANCE_LABEL} Corridor) • Vehicle Transit, Hotel Garages & Highway Emergency Quick-Dial Sheet
          </p>
        </div>
        <div className="text-right text-[10px] font-mono text-slate-500 space-y-0.5 self-end">
          <div>Dates: <strong className="text-slate-900">{dates}</strong></div>
          <div>Printed: <strong className="text-slate-900">{printDate}</strong></div>
          <div className="text-amber-800 font-bold">KEEP IN GLOVEBOX</div>
        </div>
      </div>

      {/* 2. Priority Emergency Quick-Dial Matrix */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <PhoneCall className="w-3.5 h-3.5 text-rose-700" /> 1. Highway Emergency & Roadside Breakdown Registry
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="border border-slate-300 p-1 text-left w-24">Country</th>
              <th className="border border-slate-300 p-1 text-left">Service Provider</th>
              <th className="border border-slate-300 p-1 text-left w-36">Emergency Phone</th>
              <th className="border border-slate-300 p-1 text-left">Coverage & Instructions</th>
            </tr>
          </thead>
          <tbody>
            {emergencyContacts.map((contact, idx) => (
              <tr key={idx} className={contact.isHighPriority ? "bg-amber-50/40 print:bg-white font-medium" : ""}>
                <td className="border border-slate-300 p-1 font-bold text-slate-900">
                  {contact.countryName}
                </td>
                <td className="border border-slate-300 p-1 text-slate-900">
                  {contact.service}
                </td>
                <td className="border border-slate-300 p-1 font-mono font-bold text-rose-700 print:text-black">
                  {contact.phone}
                </td>
                <td className="border border-slate-300 p-1 text-slate-600 text-[10px]">
                  {contact.notes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3. 4-Day Route Itinerary & Gated Hotel Addresses */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Hotel className="w-3.5 h-3.5 text-slate-700" /> 2. 4-Day Itinerary & Monitored Overnight Hotel Parking
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10.5px]">
          {checkpoints.filter(c => c.hotelName).map((chk) => (
            <div key={chk.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1">
              <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                <span className="font-bold text-slate-950 font-mono">Day {chk.day}: {chk.location}</span>
                <span className="text-[10px] text-slate-500 font-mono">{chk.distanceKm} km</span>
              </div>
              <p className="font-semibold text-slate-900 text-[11px]">{chk.hotelName}</p>
              <p className="text-slate-600 text-[10px]">📍 {chk.hotelAddress}</p>
              <p className="text-emerald-800 print:text-black text-[9.5px] font-medium">🔒 {chk.parkingNotes}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Critical Highway Anti-Scam Protocol (A9 & AP-7) */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-amber-100 p-1.5 rounded border border-amber-300 text-amber-950 flex items-center gap-1.5 print:bg-slate-100 print:border-slate-300">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-800" /> 3. High-Risk Security Rules: Motorway Anti-Theft Protocol
        </h2>
        <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded text-[10px] space-y-1 leading-relaxed text-amber-900 print:text-slate-800 print:bg-white print:border-slate-200">
          <p>
            • <strong>"Punctured Tyre" / Good Samaritan Scam (*Pincharruedas*):</strong> If an unmarked car gestures frantically that you have smoke or flat tyres, <strong>DO NOT STOP ON THE HARD SHOULDER</strong>. Maintain speed, verify TPMS on dash, and proceed to a populated service station.
          </p>
          <p>
            • <strong>Service Areas (*Áreas de Servicio*):</strong> Never leave the vehicle unattended. One person must remain with the car during fuel stops or restroom breaks. Keep trunk cargo covered with blankets.
          </p>
          <p>
            • <strong>Overnight Valuables Rule:</strong> Always carry essential passports, NIE documents, Polish vehicle registration cards (*Dowód Rejestracyjny*), laptops, and pet dossier into the hotel room.
          </p>
        </div>
      </div>

      {/* 5. Toll Transponder & Driving Guidelines */}
      <div className="space-y-1.5 print-avoid-break">
        <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200 text-slate-900 flex items-center gap-1.5">
          <Car className="w-3.5 h-3.5 text-slate-700" /> 4. Toll Transponder (Bip&Go / Fulli) & Speed Lane Rules
        </h2>
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] space-y-0.5 text-slate-700 leading-normal">
          <p>• <strong>Transponder Badge:</strong> Mounted on dotted RF-transparent zone behind rearview mirror.</p>
          <p>• <strong>France (A36, A39, A7, A9):</strong> Enter orange &ldquo;t&rdquo; reserved lanes at max <strong>30 km/h</strong> without stopping.</p>
          <p>• <strong>Spain (AP-7):</strong> 100% toll-free from La Jonquera border to Valencia. No payment required.</p>
          <p>• <strong>Germany:</strong> Autobahns are 100% free. Keep headlights on in heavy rain/speed restriction zones.</p>
        </div>
      </div>

      {/* 6. Driver Emergency Signatures & Contacts */}
      <div className="pt-2 grid grid-cols-2 gap-8 text-center text-[10.5px] print-avoid-break">
        <div className="border-t border-slate-300 pt-1.5">
          <span className="font-semibold text-slate-900 block">Lead Driver: Patryk</span>
          <span className="text-[9.5px] text-slate-500 font-mono block">Mobile: +48 500 000 000</span>
        </div>
        <div className="border-t border-slate-300 pt-1.5">
          <span className="font-semibold text-slate-900 block">Co-Driver: Marlena</span>
          <span className="text-[9.5px] text-slate-500 font-mono block">Mobile: +48 600 000 000</span>
        </div>
      </div>
    </div>
  );
}
