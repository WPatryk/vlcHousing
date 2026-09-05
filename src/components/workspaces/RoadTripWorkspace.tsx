"use client";

import React, { useState } from "react";
import {
  calculateRouteACosts,
  checkModelo06ExemptionEligibility,
} from "@/lib/calculators/driving_transit_costs";
import {
  getDefaultCheckpoints,
  calculateTripProgress,
  updateCheckpointStatus,
  calculateFuelVariance,
  TransitCheckpoint,
  FuelLog,
} from "@/lib/calculators/transit_execution";
import { RouteAMap } from "@/components/maps/RouteAMap";
import { CheckpointLegCard } from "@/components/transit/CheckpointLegCard";
import { EmergencyQuickDial } from "@/components/transit/EmergencyQuickDial";
import { TransitPackingCard } from "@/components/transit/TransitPackingCard";
import { TransitExpenseLogCard } from "@/components/transit/TransitExpenseLogCard";
import { TransitHotelVaultCard } from "@/components/transit/TransitHotelVaultCard";
import { RoadsideBreakdownProtocolsCard } from "@/components/transit/RoadsideBreakdownProtocolsCard";
import { TransitPocketCardModal } from "@/components/transit/TransitPocketCardModal";
import { RoadTripEmergencyModal } from "@/components/transit/RoadTripEmergencyModal";
import { DgtMatriculationModal } from "@/components/transit/DgtMatriculationModal";
import {
  TransitLog,
  TransitReceipt,
} from "@/db/schema";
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
  Printer,
  Sparkles,
  Radio,
} from "lucide-react";

interface RoadTripWorkspaceProps {
  selectedPartner: string;
  transitLogs?: TransitLog[];
  transitReceipts?: TransitReceipt[];
}

export function RoadTripWorkspace({
  selectedPartner,
  transitLogs = [],
  transitReceipts = [],
}: RoadTripWorkspaceProps) {
  // Calculator inputs
  const [consumptionRate, setConsumptionRate] = useState<number>(7.5);
  const [fuelPrice, setFuelPrice] = useState<number>(1.72);
  const [hotelCost, setHotelCost] = useState<number>(100);

  // Live execution states
  const [checkpoints, setCheckpoints] = useState<TransitCheckpoint[]>(getDefaultCheckpoints());
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isPocketCardModalOpen, setIsPocketCardModalOpen] = useState(false);
  const [isDgtModalOpen, setIsDgtModalOpen] = useState(false);

  const transitCalculation = calculateRouteACosts({
    fuelConsumptionLPer100Km: consumptionRate,
    fuelPricePerLiter: fuelPrice,
    hotelNights: 3,
    avgHotelNightCost: hotelCost,
  });

  const tripProgress = calculateTripProgress(checkpoints);

  const handleToggleCheckpoint = (id: string) => {
    setCheckpoints((prev) => {
      const current = prev.find((c) => c.id === id);
      if (!current) return prev;
      const nextStatus = current.status === "checked_in" ? "pending" : "checked_in";
      const arrivalTime = nextStatus === "checked_in" ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : undefined;
      return updateCheckpointStatus(prev, id, nextStatus, arrivalTime);
    });
  };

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
              Warsaw ➔ Valencia Road Trip & Live Transit Hub
            </h2>
            <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Route A: 2,650 km
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            Optimized via Germany (Autobahn 0€), France (Rhône Valley), and Spain (AP-7 Toll-Free).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2 text-right shadow-2xs">
            <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">
              Trip Progress ({tripProgress.progressPercent}%)
            </div>
            <div className="text-base font-serif font-bold text-amber-800 font-mono">
              {tripProgress.totalKmCompleted} / 2,650 km
            </div>
          </div>

          <button
            onClick={() => setIsPocketCardModalOpen(true)}
            className="min-h-[44px] bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold px-3.5 py-2 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-800" /> Pocket Card (A4)
          </button>

          <button
            onClick={() => setIsEmergencyModalOpen(true)}
            className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Emergency Dossier
          </button>
        </div>
      </div>

      {/* Interactive Europe Corridor Map */}
      <RouteAMap />

      {/* Live Checkpoints Grid */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/80 pb-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-terracotta-600 animate-pulse" />
            <h3 className="text-sm font-serif font-bold text-stone-900">
              Live Checkpoint Tracker & Gated Overnight Hotel Stops
            </h3>
          </div>
          <span className="text-xs font-mono text-stone-500">
            {tripProgress.completedCount} of {tripProgress.totalCheckpoints} checkpoints logged
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {checkpoints.map((chk) => (
            <CheckpointLegCard
              key={chk.id}
              checkpoint={chk}
              onToggleStatus={handleToggleCheckpoint}
            />
          ))}
        </div>
      </div>

      {/* Emergency Quick Dial Card */}
      <EmergencyQuickDial />

      {/* Cross-border Transit Checklist & Pet Comfort Intervals */}
      <TransitPackingCard totalKm={2650} />

      {/* Live Route A Telemetry, Fuel Log & Expense Variance Tracker */}
      <TransitExpenseLogCard
        selectedPartner={selectedPartner}
        transitLogs={transitLogs}
        transitReceipts={transitReceipts}
      />

      {/* Overnight Pet-Friendly Transit Hotel Vault & Check-in Pass */}
      <TransitHotelVaultCard selectedPartner={selectedPartner} />

      {/* European Corridor Emergency & Breakdown Protocols Engine */}
      <RoadsideBreakdownProtocolsCard selectedPartner={selectedPartner} />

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
            <button
              onClick={() => setIsDgtModalOpen(true)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <FileText className="w-3 h-3" /> Export DGT Dossier
            </button>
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

      {/* Emergency Modal */}
      <RoadTripEmergencyModal
        checkpoints={checkpoints}
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
      />

      {/* Transit Pocket Card Modal */}
      <TransitPocketCardModal
        isOpen={isPocketCardModalOpen}
        onClose={() => setIsPocketCardModalOpen(false)}
      />

      {/* DGT Matriculation Modal */}
      <DgtMatriculationModal
        isOpen={isDgtModalOpen}
        onClose={() => setIsDgtModalOpen(false)}
      />
    </div>
  );
}
