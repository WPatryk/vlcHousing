"use client";

import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";


import React, { useState } from "react";
import {
  calculatePetComfortIntervals,
  getDefaultTransitGearList,
  calculateTransitGearReadiness,
  TransitGearItem,
} from "@/lib/calculators/transit_checklist";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Droplets,
  Dog,
  Car,
  PackageCheck,
  Compass,
} from "lucide-react";

interface TransitPackingCardProps {
  totalKm?: number;
}

export function TransitPackingCard({ totalKm = DEFAULT_ROUTE_TOTAL_KM }: TransitPackingCardProps) {
  const { t, language } = useLanguage();
  const [gearItems, setGearItems] = useState<TransitGearItem[]>(getDefaultTransitGearList());

  const petIntervals = calculatePetComfortIntervals({
    totalDistanceKm: totalKm,
    avgSpeedKmh: 95,
    maxDriveIntervalHours: 3.5,
    dogWeightKg: 20,
  });

  const readiness = calculateTransitGearReadiness(gearItems);

  const toggleItem = (id: string) => {
    setGearItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isChecked: !item.isChecked } : item))
    );
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Pet Comfort Header & Metrics */}
      <div className="space-y-4 border-b border-stone-200/80 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Dog className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">
                {t.roadTransit.petComfortTitle}
              </h3>
              <p className="text-xs text-stone-500">{t.roadTransit.petComfortSub}</p>
            </div>
          </div>
          <span className="bg-stone-100 text-stone-700 text-xs font-mono font-semibold px-3 py-1 rounded-full border border-stone-200 self-start sm:self-auto">
            {t.roadTransit.comfortIntervals.replace("{count}", String(petIntervals.recommendedStops))}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-stone-500 font-mono flex items-center justify-center gap-1">
              <Clock className="w-3 h-3 text-amber-700" /> {t.roadTransit.recommendedStops}
            </div>
            <div className="text-lg font-serif font-bold text-stone-900 mt-1">
              {petIntervals.recommendedStops}
            </div>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-stone-500 font-mono flex items-center justify-center gap-1">
              <Compass className="w-3 h-3 text-amber-700" /> {t.roadTransit.stintDistance}
            </div>
            <div className="text-lg font-serif font-bold text-stone-900 mt-1">
              ~{formatNumber(petIntervals.intervalDistanceKm, 0, language)} {t.roadTransit.km}
            </div>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-stone-500 font-mono flex items-center justify-center gap-1">
              <Clock className="w-3 h-3 text-amber-700" /> {t.roadTransit.stopDuration}
            </div>
            <div className="text-lg font-serif font-bold text-stone-900 mt-1">
              {petIntervals.stopDurationMinutes} {t.roadTransit.minutes}
            </div>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-stone-500 font-mono flex items-center justify-center gap-1">
              <Droplets className="w-3 h-3 text-sky-600" /> {t.roadTransit.waterReserve}
            </div>
            <div className="text-lg font-serif font-bold text-sky-900 mt-1">
              {formatNumber(petIntervals.recommendedWaterLiters, Number.isInteger(petIntervals.recommendedWaterLiters) ? 0 : 1, language)} {t.roadTransit.liters}
            </div>
          </div>
        </div>
      </div>

      {/* Cross-border Transit Checklist */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-amber-800" />
              <h4 className="text-sm font-serif font-bold text-stone-900">
                {t.roadTransit.packingTitle}
              </h4>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">{t.roadTransit.packingSub}</p>
          </div>

          <div className="flex items-center gap-2">
            {readiness.isReadyForDeparture ? (
              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {t.roadTransit.readyForDeparture}
              </span>
            ) : (
              <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                {t.roadTransit.mandatoryMissing.replace(
                  "{count}",
                  String(readiness.missingMandatoryCount)
                )}
              </span>
            )}
            <span className="text-xs font-mono font-bold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full border border-stone-200">
              {readiness.checkedCount}/{readiness.totalCount} ({readiness.readinessPercent}%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {gearItems.map((item) => {
            const label = language === "pl" ? item.labelPl : item.labelEn;
            return (
              <label
                key={item.id}
                className={`relative min-h-[44px] flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer select-none focus-within:outline focus-within:outline-2 focus-within:outline-amber-700 ${
                  item.isChecked
                    ? "bg-stone-50/80 border-stone-200 text-stone-800"
                    : item.isMandatory
                    ? "bg-amber-50/40 border-amber-200/80 text-stone-900"
                    : "bg-white border-stone-200 text-stone-600"
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.isChecked}
                  onChange={() => toggleItem(item.id)}
                  className="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
                />
                <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-stone-300 bg-white text-[10px] leading-none text-white peer-checked:border-amber-800 peer-checked:bg-amber-800">
                  {item.isChecked ? "✓" : ""}
                </span>
                <div className="flex-1 text-xs">
                  <span className={`font-medium ${item.isChecked ? "line-through text-stone-400" : "text-stone-800"}`}>
                    {label}
                  </span>
                  {item.jurisdiction && (
                    <span className="block text-[10px] font-mono text-stone-500 mt-0.5">
                      {item.jurisdiction}
                    </span>
                  )}
                </div>

                {item.isMandatory && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 font-mono shrink-0">
                    {t.roadTransit.required}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
