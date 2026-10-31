"use client";

import React from "react";
import { CargoWarning, PayloadWarningLevel, RoofBoxOptions, RoofBoxSummary, ROOF_HEAVY_ITEM_KG } from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatKg } from "@/lib/i18n/trip_format";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { AlertTriangle, Package } from "lucide-react";

export interface RoofBoxGaugeProps {
  roof: RoofBoxSummary;
  warnings: CargoWarning[];
  roofBox: Required<RoofBoxOptions>;
}

const BAR_COLOR: Record<PayloadWarningLevel, string> = {
  safe: "bg-sage-600",
  warning: "bg-amber-500",
  danger: "bg-rose-600",
};

const ROOF_WARNING_CODES: CargoWarning["code"][] = ["roof_over_capacity", "roof_heavy_item", "roof_box_not_fitted"];

export function RoofBoxGauge({ roof, warnings, roofBox }: RoofBoxGaugeProps) {
  const { t, language } = useLanguage();
  const roofWarnings = warnings.filter((w) => ROOF_WARNING_CODES.includes(w.code));

  if (!roof.isFitted && roofWarnings.length === 0) return null;

  const messageFor = (warning: CargoWarning) => {
    if (warning.code === "roof_over_capacity") {
      return t.cargo.roofBoxOverCapacity
        .replace("{excess}", String(roof.excessKg))
        .replace("{capacity}", String(roof.capacityKg));
    }
    if (warning.code === "roof_heavy_item") {
      return t.cargo.roofBoxHeavyItem
        .replace("{titles}", (warning.titles ?? []).join(", "))
        .replace("{limit}", String(ROOF_HEAVY_ITEM_KG));
    }
    return t.cargo.roofBoxNotFitted;
  };

  return (
    <div data-testid="roof-box-gauge" className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3 shadow-sm">
      {roof.isFitted && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-stone-100 text-stone-700">
              <Package className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-serif font-bold text-stone-900">{t.cargo.roofBoxTitle}</h3>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs font-mono">
            <span className="text-stone-600">
              {t.cargo.roofBoxContents}: <strong className="text-stone-900">{formatKg(roof.contentsWeightKg, language)}</strong> / {formatKg(roof.capacityKg, language)} ({formatNumber(roof.utilizationPercent, 1, language)}%)
            </span>
            <span className={roof.excessKg > 0 ? "text-rose-600 font-bold" : "text-stone-500"}>
              {roof.excessKg > 0 ? `+${formatKg(roof.excessKg, language)}` : t.cargo.headroom.replace("{kg}", formatKg(roof.remainingKg, language))}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={t.cargo.roofBoxTitle}
            aria-valuemin={0}
            aria-valuemax={roof.capacityKg}
            aria-valuenow={roof.contentsWeightKg}
            className="w-full h-3.5 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${BAR_COLOR[roof.warningLevel]}`}
              style={{ width: `${Math.min(100, roof.utilizationPercent)}%` }}
            />
          </div>
          <p className="text-[11px] text-stone-500 font-mono">
            {t.cargo.roofBoxCapacityHint
              .replace("{limit}", String(roofBox.loadLimitKg))
              .replace("{bars}", String(roofBox.barsKg))
              .replace("{box}", String(roofBox.boxEmptyKg))}
          </p>
        </div>
      )}

      {roofWarnings.length > 0 && (
        <ul className="space-y-1.5" aria-live="polite">
          {roofWarnings.map((warning) => (
            <li
              key={warning.code}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                warning.level === "danger"
                  ? "bg-rose-50 border-rose-200 text-rose-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-px" />
              <span>{messageFor(warning)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
