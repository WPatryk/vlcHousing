"use client";

import React from "react";
import { CargoBox } from "@/db/schema";
import { DPD_MAX_PARCEL_WEIGHT_KG } from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatKg } from "@/lib/i18n/trip_format";
import { Truck, AlertTriangle } from "lucide-react";
import { CargoBoxCard } from "./CargoBoxCard";
import { CargoCardActionHandlers } from "./types";

export interface CourierDispatchSectionProps extends CargoCardActionHandlers {
  freightBoxes: CargoBox[];
  courierSummary: {
    totalCourierParcels: number;
    totalCourierWeightKg: number;
    activeShipmentsCount: number;
    heavyParcelsCount: number;
  };
}

export function CourierDispatchSection({
  freightBoxes,
  courierSummary,
  onStatusChange,
  onInspect,
  onEdit,
  onDelete,
  isPending = false,
}: CourierDispatchSectionProps) {
  const { t, language } = useLanguage();

  if (freightBoxes.length === 0) {
    return null;
  }

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {t.cargo.courierSummaryTitle}
            </h3>
            <p className="text-xs text-stone-500 font-mono">
              {language === "pl" ? "Paczki" : "Parcels"}: {courierSummary.totalCourierParcels} • {formatKg(courierSummary.totalCourierWeightKg, language)} • {language === "pl" ? "W drodze" : "On the way"}: {courierSummary.activeShipmentsCount}
            </p>
          </div>
        </div>

        {courierSummary.heavyParcelsCount > 0 && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 font-mono">
            <AlertTriangle className="w-3.5 h-3.5" />
            {language === "pl" ? "Za ciężkie paczki" : "Parcels over the weight limit"}: {courierSummary.heavyParcelsCount}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {freightBoxes.map((box) => (
          <CargoBoxCard
            key={box.id}
            box={box}
            onStatusChange={onStatusChange}
            onInspect={onInspect}
            onEdit={onEdit}
            onDelete={onDelete}
            isPending={isPending}
          />
        ))}
      </div>
    </div>
  );
}

// Backward compatibility export
export const DpdDispatchSection = CourierDispatchSection;
