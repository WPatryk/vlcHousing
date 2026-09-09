"use client";

import React from "react";
import { CargoBox } from "@/db/schema";
import {
  generateDpdTrackingUrl,
  DPD_MAX_PARCEL_WEIGHT_KG,
} from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Truck, AlertTriangle, ExternalLink } from "lucide-react";

export interface DpdDispatchSectionProps {
  freightBoxes: CargoBox[];
  courierSummary: {
    totalCourierParcels: number;
    totalCourierWeightKg: number;
    activeShipmentsCount: number;
    heavyParcelsCount: number;
  };
}

export function DpdDispatchSection({
  freightBoxes,
  courierSummary,
}: DpdDispatchSectionProps) {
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
            <p className="text-xs text-stone-500">
              {courierSummary.totalCourierParcels} {language === "pl" ? "paczek" : "Parcels"} • {courierSummary.totalCourierWeightKg} kg • {courierSummary.activeShipmentsCount} {language === "pl" ? "w drodze" : "In Transit"}
            </p>
          </div>
        </div>

        {courierSummary.heavyParcelsCount > 0 && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 font-mono">
            <AlertTriangle className="w-3.5 h-3.5" />
            {courierSummary.heavyParcelsCount} {language === "pl" ? "paczek > 31.5kg" : `parcel(s) > ${DPD_MAX_PARCEL_WEIGHT_KG}kg`}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {freightBoxes.map((box) => {
          const trackingUrl = generateDpdTrackingUrl(box.trackingCode, box.trackingUrl);
          const isOverweight = (box.weightKg || 0) > DPD_MAX_PARCEL_WEIGHT_KG;

          return (
            <div
              key={box.id}
              className="bg-stone-50/80 border border-stone-200 rounded-2xl p-3.5 space-y-2.5 text-xs shadow-2xs"
            >
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono font-bold text-stone-500 bg-white border border-stone-200 px-2 py-0.5 rounded-full">
                    {box.boxNumber}
                  </span>
                  <h4 className="font-bold text-stone-900 mt-1">{box.title}</h4>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                    box.status === "in_transit"
                      ? "bg-sky-100 text-sky-800 border border-sky-200"
                      : box.status === "delivered"
                      ? "bg-sage-100 text-sage-800 border border-sage-200"
                      : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {box.status || "planning"}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={isOverweight ? "text-rose-700 font-bold" : "text-stone-600"}>
                  {language === "pl" ? "Waga:" : "Weight:"} {box.weightKg || 0} kg
                </span>
                {isOverweight && (
                  <span className="text-[10px] text-rose-600 font-bold">
                    ⚠️ {language === "pl" ? "Przekracza DPD 31.5kg" : "Exceeds DPD 31.5kg"}
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between">
                <span className="font-mono text-[10px] text-stone-500 truncate max-w-[120px]">
                  {box.trackingCode || (language === "pl" ? "Brak numeru paczki" : "No tracking code")}
                </span>
                {trackingUrl && (
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-xl transition-colors min-h-[36px]"
                  >
                    {t.cargo.trackDpd} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
