"use client";

import React, { useState } from "react";
import {
  calculateRouteACosts,
  checkModelo06ExemptionEligibility,
} from "@/lib/calculators/driving_transit_costs";
import { RouteAMap } from "@/components/maps/RouteAMap";
import {
  Car,
  Fuel,
  CreditCard,
  ShieldCheck,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  BadgePercent,
} from "lucide-react";

interface RoadTripWorkspaceProps {
  selectedPartner: string;
}

export function RoadTripWorkspace({ selectedPartner }: RoadTripWorkspaceProps) {
  // Calculator inputs
  const [consumptionRate, setConsumptionRate] = useState<number>(7.5);
  const [fuelPrice, setFuelPrice] = useState<number>(1.72);
  const [hotelCost, setHotelCost] = useState<number>(100);

  const transitCalculation = calculateRouteACosts({
    fuelConsumptionLPer100Km: consumptionRate,
    fuelPricePerLiter: fuelPrice,
    hotelNights: 3,
    avgHotelNightCost: hotelCost,
  });

  const exemptionCheck = checkModelo06ExemptionEligibility({
    priorForeignResidenceMonths: 24,
    vehicleOwnershipMonths: 12,
    daysSinceEmpadronamiento: 10,
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">
              Warsaw ➔ Valencia Road Trip & DGT Legalization
            </h2>
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              Route A: 2,650 km
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Optimized via Germany (Autobahn 0€), France (Rhône Valley), and Spain (AP-7 Toll-Free).
          </p>
        </div>

        <div className="bg-slate-900/80 border border-emerald-800/40 rounded-lg px-4 py-2 text-right">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Transit Budget Runway</div>
          <div className="text-base font-extrabold text-emerald-400 font-mono">
            €{transitCalculation.totalTransitCostEur.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Interactive Europe Corridor Map */}
      <RouteAMap />

      {/* 4-Day Itinerary Waypoints */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" /> 4-Day / 3-Night Waypoint Schedule (Secure Parking Profile)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {transitCalculation.itinerary.map((leg) => (
            <div
              key={leg.day}
              className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3.5 text-xs space-y-2 relative overflow-hidden"
            >
              <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-1.5">
                <span className="font-bold text-emerald-400">Day {leg.day}</span>
                <span className="font-mono text-[11px]">{leg.distanceKm} km • {leg.driveTimeHours}</span>
              </div>
              <strong className="text-white block font-semibold leading-snug">
                {leg.segment}
              </strong>
              <div className="text-[11px] text-slate-300 bg-slate-950/60 p-2 rounded border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-400 block">🏨 Overnight Stop:</span>
                <span className="text-sky-300">{leg.overnightCity}</span>
                <p className="text-[10px] text-slate-400 mt-1">🔒 {leg.parkingSecurity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transit Cost Calculator & Toll Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fuel & Toll Inputs */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Fuel className="w-4 h-4 text-sky-400" /> Route A Fuel & Toll Calculator
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Fuel (L / 100km)</label>
              <input
                type="number"
                step="0.1"
                value={consumptionRate}
                onChange={(e) => setConsumptionRate(Number(e.target.value) || 7.5)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Avg Fuel Price (€/L)</label>
              <input
                type="number"
                step="0.01"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(Number(e.target.value) || 1.72)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Hotel / Night (€)</label>
              <input
                type="number"
                value={hotelCost}
                onChange={(e) => setHotelCost(Number(e.target.value) || 100)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
              />
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center text-slate-300">
              <span>⛽ Fuel ({transitCalculation.litersRequired} Litres):</span>
              <strong className="font-mono text-white">€{transitCalculation.fuelCostEur.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>🇵🇱 Polish A2 Highway Tolls:</span>
              <span className="font-mono text-white">€{transitCalculation.polishTollsEur.toFixed(2)} (138 PLN)</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>🇩🇪 German Autobahns:</span>
              <span className="font-mono text-emerald-400 font-semibold">€0.00 (Free)</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>🇫🇷 French Autoroutes (A36, A39, A7, A9):</span>
              <span className="font-mono text-white">€{transitCalculation.frenchTollsEur.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>🇪🇸 Spanish AP-7 (La Jonquera ➔ Valencia):</span>
              <span className="font-mono text-emerald-400 font-semibold">€0.00 (Toll-Free)</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>🏨 3 Hotel Nights (Secure Parking):</span>
              <span className="font-mono text-white">€{transitCalculation.hotelCostEur.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-sm font-bold text-emerald-400">
              <span>Grand Total Transit Runway:</span>
              <span className="font-mono">€{transitCalculation.totalTransitCostEur.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* DGT Modelo 06 Tax Exemption Master Guide */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <div className="flex items-center gap-2">
              <BadgePercent className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                DGT Modelo 06: 100% Matriculation Tax Exemption
              </h3>
            </div>
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
              Ley 38/1992 Art. 66.1.d
            </span>
          </div>

          <p className="text-slate-300 leading-relaxed">
            By declaring a change of residence (*traslado de residencia habitual*), you are <strong>100% exempt from paying the Spanish registration tax (IEDMT)</strong>, saving between €500 and €2,500+.
          </p>

          <div className="space-y-1.5 bg-slate-900/80 p-3 rounded-xl border border-slate-700/60">
            <span className="font-bold text-slate-200 block text-[11px]">8-Step Matriculation Workflow:</span>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300">
              <li>Obtain European Certificate of Conformity (COC) or Ficha Reducida</li>
              <li>Pass Import ITV Inspection at a Valencia ITV station (~€120)</li>
              <li>Pay Municipal Road Tax (IVTM Modelo A601) at Ajuntament de València</li>
              <li>File <strong>Modelo 06 Tax Exemption</strong> at Agencia Tributaria (within 60 days)</li>
              <li>Submit DGT Application at Jefatura Provincial de Tráfico Valencia (€99.77 Tasa 1.1)</li>
              <li>Manufacture and affix physical acrylic plates (~€30)</li>
              <li>Contract Spanish Auto Insurance & buy Correos DGT Eco-Sticker (€5)</li>
              <li>Deregister vehicle in Poland (*Wydział Komunikacji*) & claim OC refund</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
