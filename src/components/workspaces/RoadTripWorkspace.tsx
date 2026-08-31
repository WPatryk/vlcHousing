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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Car className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">
              Warsaw ➔ Valencia Road Trip & DGT Legalization
            </h2>
            <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Route A: 2,650 km
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            Optimized via Germany (Autobahn 0€), France (Rhône Valley), and Spain (AP-7 Toll-Free).
          </p>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2.5 text-right shadow-2xs">
          <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">Transit Budget Runway</div>
          <div className="text-base font-serif font-bold text-amber-800 font-mono">
            €{transitCalculation.totalTransitCostEur.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Interactive Europe Corridor Map */}
      <RouteAMap />

      {/* 4-Day Itinerary Waypoints */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-terracotta-600" /> 4-Day / 3-Night Waypoint Schedule (Secure Parking Profile)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {transitCalculation.itinerary.map((leg) => (
            <div
              key={leg.day}
              className="bg-stone-50/80 border border-stone-200 rounded-2xl p-4 text-xs space-y-2.5 relative overflow-hidden shadow-2xs"
            >
              <div className="flex justify-between items-center text-stone-500 border-b border-stone-200 pb-2">
                <span className="font-bold text-amber-800 font-mono">Day {leg.day}</span>
                <span className="font-mono text-[11px] font-medium">{leg.distanceKm} km • {leg.driveTimeHours}</span>
              </div>
              <strong className="text-stone-900 block font-semibold leading-snug">
                {leg.segment}
              </strong>
              <div className="text-[11px] text-stone-600 bg-white p-2.5 rounded-xl border border-stone-200/80 space-y-1">
                <span className="font-semibold text-stone-500 block">🏨 Overnight Stop:</span>
                <span className="text-stone-900 font-bold">{leg.overnightCity}</span>
                <p className="text-[10px] text-stone-500 mt-1">🔒 {leg.parkingSecurity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transit Cost Calculator & Toll Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fuel & Toll Inputs */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 text-xs">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Fuel className="w-4 h-4 text-amber-600" /> Route A Fuel & Toll Calculator
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Fuel (L / 100km)</label>
              <input
                type="number"
                step="0.1"
                value={consumptionRate}
                onChange={(e) => setConsumptionRate(Number(e.target.value) || 7.5)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Avg Fuel Price (€/L)</label>
              <input
                type="number"
                step="0.01"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(Number(e.target.value) || 1.72)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Hotel / Night (€)</label>
              <input
                type="number"
                value={hotelCost}
                onChange={(e) => setHotelCost(Number(e.target.value) || 100)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
              />
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
            <div className="flex justify-between items-center text-stone-700">
              <span>⛽ Fuel ({transitCalculation.litersRequired} Litres):</span>
              <strong className="font-mono text-stone-900">€{transitCalculation.fuelCostEur.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between items-center text-stone-700">
              <span>🇵🇱 Polish A2 Highway Tolls:</span>
              <span className="font-mono text-stone-900">€{transitCalculation.polishTollsEur.toFixed(2)} (138 PLN)</span>
            </div>
            <div className="flex justify-between items-center text-stone-700">
              <span>🇩🇪 German Autobahns:</span>
              <span className="font-mono text-sage-700 font-semibold">€0.00 (Free)</span>
            </div>
            <div className="flex justify-between items-center text-stone-700">
              <span>🇫🇷 French Autoroutes (A36, A39, A7, A9):</span>
              <span className="font-mono text-stone-900">€{transitCalculation.frenchTollsEur.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-stone-700">
              <span>🇪🇸 Spanish AP-7 (La Jonquera ➔ Valencia):</span>
              <span className="font-mono text-sage-700 font-semibold">€0.00 (Toll-Free)</span>
            </div>
            <div className="flex justify-between items-center text-stone-700">
              <span>🏨 3 Hotel Nights (Secure Parking):</span>
              <span className="font-mono text-stone-900">€{transitCalculation.hotelCostEur.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-2.5 border-t border-stone-200 text-sm font-bold text-amber-900">
              <span>Grand Total Transit Runway:</span>
              <span className="font-mono">€{transitCalculation.totalTransitCostEur.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* DGT Modelo 06 Tax Exemption Master Guide */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5 text-xs">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
            <div className="flex items-center gap-2">
              <BadgePercent className="w-4 h-4 text-sage-600" />
              <h3 className="text-sm font-serif font-bold text-stone-900">
                DGT Modelo 06: 100% Matriculation Tax Exemption
              </h3>
            </div>
            <span className="bg-sage-100 text-sage-800 border border-sage-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
              Ley 38/1992 Art. 66.1.d
            </span>
          </div>

          <p className="text-stone-600 leading-relaxed">
            By declaring a change of residence (*traslado de residencia habitual*), you are <strong>100% exempt from paying the Spanish registration tax (IEDMT)</strong>, saving between €500 and €2,500+.
          </p>

          <div className="space-y-2 bg-stone-50 p-4 rounded-2xl border border-stone-200">
            <span className="font-serif font-bold text-stone-900 block text-[11px]">8-Step Matriculation Workflow:</span>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-stone-700 leading-relaxed">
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
