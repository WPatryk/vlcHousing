"use client";

import React, { useState } from "react";
import { CargoBox } from "@/db/schema";
import {
  generateCarrierTrackingUrl,
  extractCarrierTrackingCode,
  resolveCarrier,
} from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  CheckSquare,
  Pencil,
  Trash2,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { CargoCardActionHandlers } from "./types";

export interface CargoBoxCardProps extends CargoCardActionHandlers {
  box: CargoBox;
}

export function CargoBoxCard({
  box,
  onStatusChange,
  onInspect,
  onEdit,
  onDelete,
  isPending = false,
}: CargoBoxCardProps) {
  const { t, language } = useLanguage();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isCourier = (box.channel || "").toLowerCase().includes("courier") || (box.channel || "").toLowerCase().includes("freight");
  const isCarBorne = (box.channel || "").toLowerCase().includes("trunk");
  const carrier = resolveCarrier(box.carrierName, box.trackingCode);
  const isOverweight = isCourier && (box.weightKg || 0) > carrier.maxWeightKg;
  const trackingUrl = generateCarrierTrackingUrl(box.carrierName, box.trackingCode, box.trackingUrl);

  const handleCopyTrackingCode = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    const clean = extractCarrierTrackingCode(code) || code;
    navigator.clipboard.writeText(clean);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onEdit(box);
    }
  };

  const renderPartnerBadge = (assignedTo: string | null) => {
    const partner = assignedTo || "Both";
    if (partner === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200 font-mono">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-pink-100 text-pink-800 border border-pink-200 font-mono">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 font-mono">
        👥 {t.common.jointBoth}
      </span>
    );
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEdit(box)}
      onKeyDown={handleCardKeyDown}
      className={`bg-stone-50/90 border rounded-2xl p-3.5 text-xs space-y-2.5 shadow-2xs transition-all group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
        isOverweight ? "border-rose-300 bg-rose-50/30 hover:border-rose-400" : "border-stone-200 hover:border-amber-300 hover:shadow-xs"
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <div>
          <h4 className="text-stone-900 font-bold leading-tight group-hover:text-amber-900 transition-colors block">
            {box.title}
          </h4>
          {isCourier && (
            <span className="text-[10px] text-stone-500 font-mono">
              {carrier.name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className="text-[10px] font-mono font-bold text-stone-600 bg-white border border-stone-200 px-2 py-0.5 rounded-full shadow-2xs">
            {box.boxNumber}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(box);
            }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-amber-700 p-1.5 rounded-lg hover:bg-amber-100 transition-colors cursor-pointer"
            title={t.cargo.inspectBox}
          >
            <CheckSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(box);
            }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
            title={t.cargo.editBox}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(box.id, box.title);
            }}
            disabled={isPending}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            title={t.cargo.deleteBox}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-stone-500 font-mono">
        <span className="flex items-center gap-1">
          {language === "pl" ? "Waga:" : "Weight:"}{" "}
          <strong className={isOverweight ? "text-rose-700 font-bold" : "text-stone-700"}>
            {box.weightKg || 0} kg
          </strong>
          {isOverweight && (
            <span className="text-[9px] bg-rose-100 text-rose-800 border border-rose-200 px-1 rounded font-sans font-semibold">
              &gt;{carrier.maxWeightKg}kg ({carrier.name})
            </span>
          )}
        </span>
        {box.destinationRoom && (
          <span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">
            {box.destinationRoom}
          </span>
        )}
      </div>

      {box.trackingCode && (
        <div className="flex items-center justify-between text-[11px] text-stone-600 bg-white border border-stone-200/80 px-2.5 py-1 rounded-xl font-mono">
          <span className="truncate max-w-[130px]" title={box.trackingCode}>
            {extractCarrierTrackingCode(box.trackingCode) || box.trackingCode}
          </span>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={(e) => handleCopyTrackingCode(e, box.trackingCode!)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer p-0.5"
              title={t.cargo.copyTracking}
            >
              {copiedCode === box.trackingCode ? (
                <Check className="w-3 h-3 text-sage-600" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
            {trackingUrl && (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-terracotta-600 hover:text-terracotta-800 flex items-center gap-0.5 font-semibold"
              >
                {carrier.name} <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {box.notes && (
        <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">{box.notes}</p>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-stone-200/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          {box.priority === "high" && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 font-mono">
              {t.common.high}
            </span>
          )}
          {renderPartnerBadge(box.assignedTo)}
          {isCarBorne && box.placement !== "trunk" && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200 font-mono">
              {box.placement === "roof_box" ? t.cargo.placementRoofBox : t.cargo.placementCabin}
            </span>
          )}
        </div>

        <select
          value={box.status || "planning"}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            onStatusChange(box.id, e.target.value);
          }}
          disabled={isPending}
          className="bg-white border border-stone-200 text-stone-700 text-[11px] rounded-xl px-2.5 py-1 min-h-[36px] focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
        >
          <option value="planning">{language === "pl" ? "Planowanie" : "Planning"}</option>
          <option value="packing">{t.cargo.statusPacking}</option>
          <option value="packed">{language === "pl" ? "Spakowany" : "Packed"}</option>
          <option value="in_transit">{t.cargo.statusDispatched}</option>
          <option value="delivered">{t.cargo.statusDelivered}</option>
          <option value="listed">{language === "pl" ? "Wystawione" : "Listed"}</option>
          <option value="sold">{language === "pl" ? "Sprzedane" : "Sold"}</option>
        </select>
      </div>
    </div>
  );
}
