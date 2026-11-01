"use client";
import { handoverLabel } from "@/lib/i18n/handover_labels";


import React, { useState } from "react";
import { UtilityMeterItem } from "@/lib/calculators/warsaw_inventory";
import { validateMeterReading } from "@/lib/validation/form_validators";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Zap,
  Droplets,
  Flame,
  Gauge,
  Camera,
  CheckCircle2,
  TrendingUp,
  Image as ImageIcon,
  HelpCircle,
  AlertTriangle,
} from "lucide-react";

export interface HandoverMeterSectionProps {
  meters: UtilityMeterItem[];
  onChangeMeters: (meters: UtilityMeterItem[]) => void;
  onAttachPhoto?: (meterId: string) => void;
}

function getMeterIcon(id: string) {
  switch (id) {
    case "electricity":
      return <Zap className="w-4 h-4 text-amber-600" />;
    case "cold_water":
      return <Droplets className="w-4 h-4 text-sky-600" />;
    case "hot_water":
      return <Flame className="w-4 h-4 text-rose-500" />;
    case "heating":
      return <Gauge className="w-4 h-4 text-orange-600" />;
    default:
      return <Gauge className="w-4 h-4 text-stone-600" />;
  }
}

export function computeMeterDiff(
  initialStr?: string,
  finalStr?: string
): { diff: number; formatted: string; isPositive: boolean } | null {
  if (!initialStr || !finalStr || !finalStr.trim()) return null;
  const init = parseFloat(initialStr.replace(",", "."));
  const fin = parseFloat(finalStr.replace(",", "."));
  if (isNaN(init) || isNaN(fin)) return null;
  const diff = Math.round((fin - init) * 100) / 100;
  return {
    diff,
    formatted: diff >= 0 ? `+${diff}` : `${diff}`,
    isPositive: diff >= 0,
  };
}

export function HandoverMeterSection({
  meters,
  onChangeMeters,
  onAttachPhoto,
}: HandoverMeterSectionProps) {
  const { t, language } = useLanguage();
  const [photoUploaded, setPhotoUploaded] = useState<Record<string, boolean>>({});

  const handleReadingChange = (id: string, field: "initialReading" | "finalReading" | "meterNumber" | "tariffOrNotes", value: string) => {
    const updated = meters.map((m) => {
      if (m.id === id) {
        return { ...m, [field]: value };
      }
      return m;
    });
    onChangeMeters(updated);
  };

  const handlePhotoClick = (meterId: string) => {
    if (onAttachPhoto) {
      onAttachPhoto(meterId);
    } else {
      setPhotoUploaded((prev) => ({ ...prev, [meterId]: !prev[meterId] }));
    }
  };

  const configuredCount = meters.filter(
    (m) => m.initialReading && m.initialReading.trim() !== ""
  ).length;

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
            <Gauge className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {t.handoverUI.meters}
            </h3>
            <p className="text-[11px] text-stone-500">
              {t.handoverUI.meterHelp}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 text-stone-700">
            {configuredCount}/{meters.length} {t.handoverUI.logged}
          </span>
          {configuredCount === meters.length && (
            <span className="flex items-center gap-1 text-[11px] text-sage-700 font-semibold bg-sage-50 border border-sage-200 px-2 py-0.5 rounded-full font-mono">
              <CheckCircle2 className="w-3 h-3" /> {t.handoverUI.complete}
            </span>
          )}
        </div>
      </div>

      {/* Meter Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {meters.map((meter) => {
          const diffResult = computeMeterDiff(meter.initialReading, meter.finalReading);
          const meterValidation = validateMeterReading(meter.initialReading, meter.finalReading);
          const hasPhoto = photoUploaded[meter.id];

          return (
            <div
              key={meter.id}
              className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-4 space-y-3 hover:border-amber-300/80 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-white rounded-lg border border-stone-200 shadow-2xs">
                    {getMeterIcon(meter.id)}
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-xs text-stone-900">
                      {handoverLabel(meter.namePl, t)}
                    </h4>
                    <span className="text-[10px] text-stone-500 font-mono">
                      {handoverLabel(meter.location, t)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePhotoClick(meter.id)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                    hasPhoto
                      ? "bg-sage-100 border-sage-300 text-sage-800 font-semibold"
                      : "bg-white border-stone-200 text-stone-700 hover:bg-amber-50"
                  }`}
                  title={t.handoverUI.photoHelp}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="text-[11px]">
                    {hasPhoto
                      ? t.handoverUI.photoMarked
                      : t.handoverUI.photo}
                  </span>
                </button>
              </div>

              {/* Meter Index Inputs */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    {t.handoverUI.initial} ({meter.unit === "jedn." ? t.handoverUI.units : meter.unit})
                  </label>
                  <input
                    type="text"
                    aria-label={`${handoverLabel(meter.namePl, t)}: ${t.handoverUI.initial}`}
                    aria-invalid={!!meterValidation.errors.initialReading}
                    value={meter.initialReading}
                    onChange={(e) =>
                      handleReadingChange(meter.id, "initialReading", e.target.value)
                    }
                    placeholder={language === "pl" ? "0,00" : "0.00"}
                    className="min-h-[44px] w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono font-bold focus:outline-none focus:border-amber-500 shadow-2xs"
                  />
                  {meterValidation.errors.initialReading && <p className="text-rose-600 text-[10px] mt-0.5 font-medium">{t.handoverUI.initialError}</p>}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    {t.handoverUI.final}
                  </label>
                  <input
                    type="text"
                    aria-label={`${handoverLabel(meter.namePl, t)}: ${t.handoverUI.final}`}
                    aria-invalid={!!meterValidation.errors.finalReading}
                    value={meter.finalReading || ""}
                    onChange={(e) =>
                      handleReadingChange(meter.id, "finalReading", e.target.value)
                    }
                    placeholder={language === "pl" ? "np. 320,5" : "e.g. 320.5"}
                    className="min-h-[44px] w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-mono focus:outline-none focus:border-amber-500 shadow-2xs"
                  />
                  {meterValidation.errors.finalReading && <p className="text-rose-600 text-[10px] mt-0.5 font-medium">{t.handoverUI.finalError}</p>}
                </div>
              </div>
              {meterValidation.warning && (
                <div className="flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-300">
                  <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                  <span>{t.handoverUI.readingWarning}</span>
                </div>
              )}

              {/* Diff Calculation & Serial / Tariff Details */}
              <div className="flex items-center justify-between pt-1 text-[11px] border-t border-stone-200/60">
                <div className="text-stone-500 font-mono">
                  {t.handoverUI.number} <span className="font-semibold text-stone-700">{meter.meterNumber || "—"}</span>
                  {meter.tariffOrNotes && (
                    <span className="ml-2 text-stone-400">({handoverLabel(meter.tariffOrNotes, t)})</span>
                  )}
                </div>

                {diffResult && (
                  <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md border border-amber-200">
                    <TrendingUp className="w-3 h-3" />
                    <span>
                      {t.handoverUI.difference} {new Intl.NumberFormat(language === "pl" ? "pl-PL" : "en-GB", { signDisplay: "exceptZero", maximumFractionDigits: 2 }).format(diffResult.diff)} {meter.unit === "jedn." ? t.handoverUI.units : meter.unit}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
