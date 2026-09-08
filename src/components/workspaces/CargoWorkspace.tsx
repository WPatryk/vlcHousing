"use client";

import React, { useState, useEffect, useTransition } from "react";
import { CargoBox } from "@/db/schema";
import { showToast } from "@/lib/ui/toast_store";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import {
  addCargoBoxAction,
  updateCargoBoxAction,
  updateCargoStatusAction,
  deleteCargoBoxAction,
} from "@/app/actions";
import {
  calculateCargoBudget,
  generateDpdTrackingUrl,
  extractDpdTrackingNumber,
  evaluateBoxDispatchReadiness,
  DEFAULT_TRUNK_CAPACITY_KG,
  DPD_MAX_PARCEL_WEIGHT_KG,
  CargoBoxInput,
} from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Package,
  Plus,
  Car,
  Truck,
  Tag,
  ShoppingCart,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  Box,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckSquare,
  Copy,
  Check,
  Scale,
  Sparkles,
  X,
} from "lucide-react";

interface CargoWorkspaceProps {
  cargoBoxes: CargoBox[];
  selectedPartner: string;
  profile?: RelocationProfileData;
}

export function CargoWorkspace({ cargoBoxes, selectedPartner, profile }: CargoWorkspaceProps) {
  const { t, language } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBox, setEditingBox] = useState<CargoBox | null>(null);
  const [inspectingBox, setInspectingBox] = useState<CargoBox | null>(null);
  const [trunkCapacityKg, setTrunkCapacityKg] = useState<number>(profile?.vehicleMaxPayloadKg ?? DEFAULT_TRUNK_CAPACITY_KG);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Filter boxes based on active partner selection
  const filteredBoxes = cargoBoxes.filter((b) => {
    if (selectedPartner === "all") return true;
    const assigned = (b.assignedTo || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return assigned === target || assigned === "both";
  });

  const budgetSummary = calculateCargoBudget(filteredBoxes, { trunkCapacityKg });
  const { trunkPayload, channels, courierSummary, firstNightBoxes } = budgetSummary;

  const trunkBoxes = filteredBoxes.filter((b) => (b.channel || "").includes("Trunk"));
  const freightBoxes = filteredBoxes.filter((b) => {
    const ch = (b.channel || "").toLowerCase();
    return ch.includes("courier") || ch.includes("freight") || ch.includes("dpd");
  });
  const sellBoxes = filteredBoxes.filter((b) => (b.channel || "").includes("Sell"));
  const buyBoxes = filteredBoxes.filter((b) => (b.channel || "").includes("Buy"));

  const handleStatusChange = (id: number, newStatus: string) => {
    const targetBox = cargoBoxes.find((b) => b.id === id);
    const oldStatus = targetBox?.status || "planning";
    const boxLabel = targetBox?.boxNumber ? `Box #${targetBox.boxNumber}` : `Box #${id}`;
    const statusFormatted = newStatus.replace("_", " ");

    startTransition(async () => {
      await updateCargoStatusAction(id, newStatus);
    });

    showToast({
      message: `${boxLabel} marked as ${statusFormatted}`,
      type: "success",
      action: {
        label: "Undo",
        onClick: async () => {
          startTransition(async () => {
            await updateCargoStatusAction(id, oldStatus);
          });
        },
      },
    });
  };

  const handleDeleteBox = (id: number, title: string) => {
    const msg = language === "pl" ? `Czy na pewno chcesz usunąć "${title}"?` : `Are you sure you want to delete "${title}"?`;
    if (confirm(msg)) {
      startTransition(async () => {
        await deleteCargoBoxAction(id);
      });
    }
  };

  const handleCopyTrackingCode = (code: string) => {
    const clean = extractDpdTrackingNumber(code) || code;
    navigator.clipboard.writeText(clean);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
        setEditingBox(null);
        setInspectingBox(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getPartnerBadge = (assignedTo: string | null) => {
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

  const renderCard = (box: CargoBox) => {
    const isCourier = (box.channel || "").toLowerCase().includes("courier");
    const isOverweight = isCourier && (box.weightKg || 0) > DPD_MAX_PARCEL_WEIGHT_KG;
    const trackingUrl = generateDpdTrackingUrl(box.trackingCode, box.trackingUrl);

    return (
      <div
        key={box.id}
        className={`bg-stone-50/90 border rounded-2xl p-3.5 text-xs space-y-2.5 shadow-2xs transition-all group ${
          isOverweight ? "border-rose-300 bg-rose-50/30" : "border-stone-200 hover:border-amber-300"
        }`}
      >
        <div className="flex justify-between items-start gap-2">
          <strong className="text-stone-900 font-bold leading-tight">{box.title}</strong>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-[10px] font-mono font-bold text-stone-600 bg-white border border-stone-200 px-2 py-0.5 rounded-full shadow-2xs">
              {box.boxNumber}
            </span>
            <button
              onClick={() => setInspectingBox(box)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-amber-700 p-1.5 rounded-lg hover:bg-amber-100 transition-colors cursor-pointer"
              title={t.cargo.inspectBox}
            >
              <CheckSquare className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setEditingBox(box)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
              title={t.cargo.editBox}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleDeleteBox(box.id, box.title)}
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
            {language === "pl" ? "Waga:" : "Weight:"} <strong className={isOverweight ? "text-rose-700 font-bold" : "text-stone-700"}>{box.weightKg || 0} kg</strong>
            {isOverweight && (
              <span className="text-[9px] bg-rose-100 text-rose-800 border border-rose-200 px-1 rounded font-sans font-semibold">
                &gt;{DPD_MAX_PARCEL_WEIGHT_KG}kg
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
              {extractDpdTrackingNumber(box.trackingCode) || box.trackingCode}
            </span>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={() => handleCopyTrackingCode(box.trackingCode!)}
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
                  className="text-terracotta-600 hover:text-terracotta-800 flex items-center gap-0.5 font-semibold"
                >
                  {t.cargo.trackDpd} <ExternalLink className="w-2.5 h-2.5" />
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
            {getPartnerBadge(box.assignedTo)}
          </div>

          <select
            value={box.status || "planning"}
            onChange={(e) => handleStatusChange(box.id, e.target.value)}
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
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Package className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">{t.cargo.workspaceTitle}</h2>
          </div>
          <p className="text-xs text-stone-600 mt-1 font-mono">
            {language === "pl" ? "Całość ładunku:" : "Total Inventory:"} {budgetSummary.totalVolumeM3.toFixed(1)} m³ • {budgetSummary.totalWeightKg.toFixed(0)} kg • {filteredBoxes.length} {language === "pl" ? "kartonów / pozycji" : "Items/Boxes"}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" /> {t.cargo.addBoxBtn}
        </button>
      </div>

      {/* Vehicle Trunk Payload Warning & Capacity HUD */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-2xl ${
                trunkPayload.warningLevel === "danger"
                  ? "bg-rose-100 text-rose-700 animate-pulse"
                  : trunkPayload.warningLevel === "warning"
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
                    trunkPayload.warningLevel === "danger"
                      ? "bg-rose-600 text-white"
                      : trunkPayload.warningLevel === "warning"
                      ? "bg-amber-500 text-white"
                      : "bg-sage-600 text-white"
                  }`}
                >
                  {trunkPayload.warningLevel === "danger"
                    ? (language === "pl" ? "Przeciążenie" : "Overweight")
                    : trunkPayload.warningLevel === "warning"
                    ? (language === "pl" ? "Blisko limitu" : "Near Limit")
                    : (language === "pl" ? "Optymalnie" : "Optimal")}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">{trunkPayload.warningMessage}</p>
            </div>
          </div>

          {/* Trunk Capacity Preset Tuner */}
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl self-start md:self-auto border border-stone-200/80">
            <span className="text-[10px] font-bold text-stone-500 uppercase px-2 font-mono hidden sm:inline">
              {language === "pl" ? "Limit Bagażnika:" : "Trunk Limit:"}
            </span>
            {[150, 180, 220].map((cap) => (
              <button
                key={cap}
                onClick={() => setTrunkCapacityKg(cap)}
                className={`px-3 py-1 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer ${
                  trunkCapacityKg === cap
                    ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {cap} kg
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar and Weight Gauges */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-stone-600">
              {t.cargo.trunkWeight}: <strong className="text-stone-900">{trunkPayload.trunkWeightKg} kg</strong> / {trunkPayload.trunkCapacityKg} kg ({trunkPayload.trunkUtilizationPercent}%)
            </span>
            <span className={trunkPayload.excessWeightKg > 0 ? "text-rose-600 font-bold" : "text-stone-500"}>
              {trunkPayload.excessWeightKg > 0
                ? `🚨 +${trunkPayload.excessWeightKg} kg PRZECIĄŻENIE`
                : `${trunkPayload.remainingTrunkKg} kg ${t.cargo.headroom}`}
            </span>
          </div>

          <div className="w-full h-3.5 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                trunkPayload.warningLevel === "danger"
                  ? "bg-rose-600 animate-pulse"
                  : trunkPayload.warningLevel === "warning"
                  ? "bg-amber-500"
                  : "bg-sage-600"
              }`}
              style={{ width: `${Math.min(100, trunkPayload.trunkUtilizationPercent)}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-stone-500 pt-1 font-mono gap-1">
            <span>
              🚗 {language === "pl" ? "Masa Całkowita Pojazdu:" : "Total Vehicle Weight:"} <strong className="text-stone-700">{trunkPayload.totalVehicleWeightKg} kg</strong> ({language === "pl" ? "pasażerowie + koty + ładunek" : "passengers + pet + trunk cargo"})
            </span>
            <span>
              {language === "pl" ? "Maks. Dopuszczalna Ładowność:" : "Max Payload Capacity:"} <strong className="text-stone-700">{trunkPayload.vehicleMaxPayloadKg} kg</strong> ({trunkPayload.vehicleUtilizationPercent}% {language === "pl" ? "załadowane" : "loaded"})
            </span>
          </div>
        </div>
      </div>

      {/* DPD Courier Tracking Dispatch Hub */}
      {freightBoxes.length > 0 && (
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
      )}

      {/* 4 Multi-Channel Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Column 1: Car Trunk */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Car className="w-4 h-4 text-sage-600" /> {t.cargo.channelTrunk} ({channels.carTrunk.totalWeightKg} kg)
            </div>
            <span className="text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200 px-2.5 py-0.5 rounded-full font-mono">
              {trunkBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {trunkBoxes.map(renderCard)}
            {trunkBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">{t.cargo.emptyCargo}</p>
            )}
          </div>
        </div>

        {/* Column 2: Courier Freight */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Truck className="w-4 h-4 text-sky-600" /> {t.cargo.channelCourier} ({channels.courierFreight.totalWeightKg} kg)
            </div>
            <span className="text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-full font-mono">
              {freightBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {freightBoxes.map(renderCard)}
            {freightBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">{t.cargo.emptyCargo}</p>
            )}
          </div>
        </div>

        {/* Column 3: Sell / Donate in WAW */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Tag className="w-4 h-4 text-amber-600" /> {t.cargo.channelSell} ({channels.sellWaw.totalWeightKg} kg)
            </div>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
              {sellBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {sellBoxes.map(renderCard)}
            {sellBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">{t.cargo.emptyCargo}</p>
            )}
          </div>
        </div>

        {/* Column 4: Buy in Valencia */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <ShoppingCart className="w-4 h-4 text-terracotta-600" /> {t.cargo.channelBuy} ({channels.buyVlc.totalWeightKg} kg)
            </div>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
              {buyBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {buyBoxes.map(renderCard)}
            {buyBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">{t.cargo.emptyCargo}</p>
            )}
          </div>
        </div>
      </div>

      {/* Inspect / Box Sealing Checklist Modal */}
      {inspectingBox && (() => {
        const readiness = evaluateBoxDispatchReadiness(inspectingBox);
        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectingBox(null);
            }}
            className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
          >
            <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 space-y-4 my-8 shadow-2xl">
              <div className="flex justify-between items-center border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-serif font-bold text-stone-900">
                      {language === "pl" ? "Gotowość Kartonu do Zamknięcia i Wysyłki" : "Box Sealing & Dispatch Readiness"}
                    </h3>
                    <p className="text-[11px] font-mono text-stone-500">
                      {inspectingBox.boxNumber} • {inspectingBox.title}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectingBox(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                  aria-label={t.common.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Readiness Score Bar */}
              <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-stone-700">{language === "pl" ? "Wskaźnik Gotowości:" : "Readiness Score:"}</span>
                  <span className="font-mono text-stone-900 font-bold">{readiness.readinessScorePercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      readiness.readinessScorePercent === 100
                        ? "bg-sage-600"
                        : readiness.readinessScorePercent >= 60
                        ? "bg-amber-500"
                        : "bg-stone-400"
                    }`}
                    style={{ width: `${readiness.readinessScorePercent}%` }}
                  />
                </div>
              </div>

              {/* Warnings List */}
              {readiness.warnings.length > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl space-y-1">
                  {readiness.warnings.map((w, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-xs text-rose-700">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* 5-Step Checklist */}
              <div className="space-y-2 text-xs">
                {readiness.checks.map((check) => (
                  <div
                    key={check.id}
                    className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                      check.isCompleted
                        ? "bg-sage-50/50 border-sage-200 text-stone-800"
                        : "bg-white border-stone-200 text-stone-600"
                    }`}
                  >
                    <div className="mt-0.5">
                      {check.isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-sage-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-stone-300" />
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-stone-900">{check.label}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">{check.description}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-3 border-t border-stone-200">
                <button
                  onClick={() => setInspectingBox(null)}
                  className="px-5 py-2.5 rounded-xl bg-stone-900 text-white font-semibold text-xs cursor-pointer min-h-[44px] hover:bg-stone-800"
                >
                  {t.common.close}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add Cargo Modal */}
      {isAddModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Box className="w-4 h-4 text-terracotta-600" /> {t.cargo.addBoxBtn}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await addCargoBoxAction({
                    boxNumber: fd.get("boxNumber") as string,
                    channel: fd.get("channel") as string,
                    title: fd.get("title") as string,
                    carrierName: fd.get("carrierName") as string,
                    trackingCode: fd.get("trackingCode") as string,
                    trackingUrl: fd.get("trackingUrl") as string,
                    weightKg: Number(fd.get("weightKg") || 0),
                    destinationRoom: fd.get("destinationRoom") as string,
                    assignedTo: fd.get("assignedTo") as string,
                    priority: fd.get("priority") as string,
                    notes: fd.get("notes") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Numer Kartonu / ID *" : "Box / Item ID *"}
                  </label>
                  <input
                    name="boxNumber"
                    required
                    placeholder="e.g. Box #10"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.cargo.filterChannel} *
                  </label>
                  <select
                    name="channel"
                    defaultValue="Car Trunk"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="Car Trunk">{t.cargo.channelTrunk}</option>
                    <option value="Courier Freight">{t.cargo.channelCourier}</option>
                    <option value="Sell WAW">{t.cargo.channelSell}</option>
                    <option value="Buy VLC">{t.cargo.channelBuy}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Opis / Zawartość Kartonu *" : "Item Title / Description *"}
                </label>
                <input
                  name="title"
                  required
                  placeholder={language === "pl" ? "np. Zimowe kurtki i buty trekkingowe" : "e.g. Winter Coats & Snow Boots"}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Numer Przesyłki (DPD)" : "Tracking Code (DPD)"}
                  </label>
                  <input
                    name="trackingCode"
                    placeholder="e.g. 0192837205"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Przewoźnik" : "Carrier Name"}
                  </label>
                  <input
                    name="carrierName"
                    defaultValue="DPD"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Waga (kg)" : "Weight (kg)"}</label>
                  <input
                    name="weightKg"
                    type="number"
                    step="0.5"
                    defaultValue="15"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.common.assigned}</label>
                  <select
                    name="assignedTo"
                    defaultValue="Both"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="Both">👥 {t.common.jointBoth}</option>
                    <option value="Patryk">👤 Patryk</option>
                    <option value="Marlena">👩 Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Priorytet" : "Priority"}</label>
                  <select
                    name="priority"
                    defaultValue="medium"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="high">{language === "pl" ? "Pilne (Pierwsza Noc)" : "High (First Night)"}</option>
                    <option value="medium">{t.common.medium}</option>
                    <option value="low">{t.common.low}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Docelowy Pokój w Walencji" : "Target Room in Valencia"}
                </label>
                <input
                  name="destinationRoom"
                  placeholder="e.g. Master Bedroom, Office, Kitchen"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder={language === "pl" ? "Dokładny spis rzeczy w kartonie, uwagi..." : "Specific items inside box, fragile notes..."}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Cargo Modal */}
      {editingBox && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingBox(null);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({editingBox.title})
              </h3>
              <button
                onClick={() => setEditingBox(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await updateCargoBoxAction(editingBox.id, {
                    boxNumber: fd.get("boxNumber") as string,
                    channel: fd.get("channel") as string,
                    title: fd.get("title") as string,
                    carrierName: fd.get("carrierName") as string,
                    trackingCode: fd.get("trackingCode") as string,
                    trackingUrl: fd.get("trackingUrl") as string,
                    weightKg: Number(fd.get("weightKg") || 0),
                    destinationRoom: fd.get("destinationRoom") as string,
                    assignedTo: fd.get("assignedTo") as string,
                    priority: fd.get("priority") as string,
                    notes: fd.get("notes") as string,
                  });
                  setEditingBox(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Numer Kartonu / ID *" : "Box / Item ID *"}
                  </label>
                  <input
                    name="boxNumber"
                    required
                    defaultValue={editingBox.boxNumber}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.cargo.filterChannel} *
                  </label>
                  <select
                    name="channel"
                    defaultValue={editingBox.channel || "Car Trunk"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="Car Trunk">{t.cargo.channelTrunk}</option>
                    <option value="Courier Freight">{t.cargo.channelCourier}</option>
                    <option value="Sell WAW">{t.cargo.channelSell}</option>
                    <option value="Buy VLC">{t.cargo.channelBuy}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Opis / Zawartość Kartonu *" : "Item Title / Description *"}
                </label>
                <input
                  name="title"
                  required
                  defaultValue={editingBox.title}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Numer Przesyłki (DPD)" : "Tracking Code (DPD)"}
                  </label>
                  <input
                    name="trackingCode"
                    defaultValue={editingBox.trackingCode || ""}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {language === "pl" ? "Przewoźnik" : "Carrier Name"}
                  </label>
                  <input
                    name="carrierName"
                    defaultValue={editingBox.carrierName || "DPD"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Waga (kg)" : "Weight (kg)"}</label>
                  <input
                    name="weightKg"
                    type="number"
                    step="0.5"
                    defaultValue={editingBox.weightKg || 0}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.common.assigned}</label>
                  <select
                    name="assignedTo"
                    defaultValue={editingBox.assignedTo || "Both"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="Both">👥 {t.common.jointBoth}</option>
                    <option value="Patryk">👤 Patryk</option>
                    <option value="Marlena">👩 Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Priorytet" : "Priority"}</label>
                  <select
                    name="priority"
                    defaultValue={editingBox.priority || "medium"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
                  >
                    <option value="high">{language === "pl" ? "Pilne (Pierwsza Noc)" : "High (First Night)"}</option>
                    <option value="medium">{t.common.medium}</option>
                    <option value="low">{t.common.low}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Docelowy Pokój w Walencji" : "Target Room in Valencia"}
                </label>
                <input
                  name="destinationRoom"
                  defaultValue={editingBox.destinationRoom || ""}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingBox.notes || ""}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingBox(null)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
