"use client";

import React from "react";
import { TrunkPayloadSummary } from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatKg } from "@/lib/i18n/trip_format";
import { formatNumber } from "@/lib/calculators/currency_converter";

const TRUNK_MESSAGE = { safe: "trunkSafe", warning: "trunkNear", danger: "trunkOver" } as const;

function trunkMessageKg(payload: { warningLevel: string; trunkWeightKg: number; trunkCapacityKg: number; remainingTrunkKg: number }) {
  return payload.warningLevel === "danger" ? payload.trunkWeightKg - payload.trunkCapacityKg : payload.remainingTrunkKg;
}
import { Car } from "lucide-react";

export interface PayloadBudgetGaugeProps {
  trunkPayload: TrunkPayloadSummary;
  trunkCapacityKg: number;
  onTrunkCapacityChange: (cap: number) => void;
  presetOptions?: number[];
}

export function PayloadBudgetGauge({
  trunkPayload,
  trunkCapacityKg,
  onTrunkCapacityChange,
  presetOptions = [150, 180, 220],
}: PayloadBudgetGaugeProps) {
  const { t, language } = useLanguage();

  const isDanger = trunkPayload.warningLevel === "danger";
  const isWarning = trunkPayload.warningLevel === "warning";

  const getStatusLabel = () => {
    if (isDanger) return language === "pl" ? "Za ciężko" : "Too heavy";
    if (isWarning) return language === "pl" ? "Blisko limitu" : "Near the limit";
    return language === "pl" ? "W normie" : "Within the limit";
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-4 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-2xl ${
              isDanger
                ? "bg-rose-100 text-rose-700 animate-pulse"
                : isWarning
                ? "bg-amber-100 text-amber-800"
                : "bg-sage-100 text-sage-800"
            }`}
          >
            <Car className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-serif font-bold text-stone-900">
                {t.cargo.trunkPayloadTitle}
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono uppercase ${
                  isDanger
                    ? "bg-rose-600 text-white"
                    : isWarning
                    ? "bg-amber-500 text-white"
                    : "bg-sage-600 text-white"
                }`}
              >
                {getStatusLabel()}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">{t.cargo[TRUNK_MESSAGE[trunkPayload.warningLevel]].replace("{kg}", formatKg(trunkMessageKg(trunkPayload), language))}</p>
          </div>
        </div>

        {/* Trunk Capacity Preset Tuner */}
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl self-start md:self-auto border border-stone-200/80">
          <span className="text-[10px] font-bold text-stone-500 uppercase px-2 font-mono hidden sm:inline">
            {language === "pl" ? "Limit bagażnika:" : "Boot limit:"}
          </span>
          {presetOptions.map((cap) => (
            <button
              key={cap}
              onClick={() => onTrunkCapacityChange(cap)}
              className={`min-h-[44px] px-3 py-1 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer ${
                trunkCapacityKg === cap
                  ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {formatKg(cap, language)}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar and Weight Gauges */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-mono">
          <span className="text-stone-600">
            {t.cargo.trunkWeight}: <strong className="text-stone-900">{formatKg(trunkPayload.trunkWeightKg, language)}</strong> / {formatKg(trunkPayload.trunkCapacityKg, language)} ({formatNumber(trunkPayload.trunkUtilizationPercent, 1, language)}%)
          </span>
          <span className={trunkPayload.excessWeightKg > 0 ? "text-rose-600 font-bold" : "text-stone-500"}>
            {trunkPayload.excessWeightKg > 0
              ? `🚨 +${formatKg(trunkPayload.excessWeightKg, language)} PRZECIĄŻENIE`
              : t.cargo.headroom.replace("{kg}", formatKg(trunkPayload.remainingTrunkKg, language))}
          </span>
        </div>

        <div className="w-full h-3.5 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isDanger
                ? "bg-rose-600 animate-pulse"
                : isWarning
                ? "bg-amber-500"
                : "bg-sage-600"
            }`}
            style={{ width: `${Math.min(100, trunkPayload.trunkUtilizationPercent)}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-stone-500 pt-1 font-mono gap-1">
          <span>
            🚗 {language === "pl" ? "Łączna waga w aucie:" : "Total weight in the car:"} <strong className="text-stone-700">{formatKg(trunkPayload.totalVehicleWeightKg, language)}</strong> ({language === "pl" ? "pasażerowie + zwierzęta + ładunek" : "passengers + pets + luggage"})
          </span>
          <span>
            {language === "pl" ? "Maksymalny ładunek:" : "Maximum load:"} <strong className="text-stone-700">{formatKg(trunkPayload.vehicleMaxPayloadKg, language)}</strong> ({formatNumber(trunkPayload.vehicleUtilizationPercent, 1, language)}% {language === "pl" ? "wykorzystane" : "used"})
          </span>
        </div>
        {trunkPayload.cabinWeightKg > 0 && (
          <p className="text-[11px] text-stone-500 font-mono">
            {t.cargo.cabinWeight}: <strong className="text-stone-700">{formatKg(trunkPayload.cabinWeightKg, language)}</strong>
          </p>
        )}
        {trunkPayload.isVehicleOverloaded && (
          <p className="text-xs font-medium text-rose-700">
            {t.cargo.vehicleOverloaded.replace("{max}", String(trunkPayload.vehicleMaxPayloadKg))}
          </p>
        )}
      </div>
    </div>
  );
}
