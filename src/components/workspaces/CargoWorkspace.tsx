"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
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
  DEFAULT_TRUNK_CAPACITY_KG,
  DEFAULT_ROOF_LOAD_LIMIT_KG,
  DEFAULT_ROOF_BARS_KG,
  DEFAULT_ROOF_BOX_EMPTY_KG,
} from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Package, Plus } from "lucide-react";
import { PayloadBudgetGauge } from "./cargo/PayloadBudgetGauge";
import { RoofBoxGauge } from "./cargo/RoofBoxGauge";
import { CourierDispatchSection } from "./cargo/CourierDispatchSection";
import { CargoChannelTabs } from "./cargo/CargoChannelTabs";
import { InspectBoxModal } from "./cargo/InspectBoxModal";
import { CargoBoxFormModal, CargoFormData } from "./cargo/CargoBoxFormModal";

export interface CargoWorkspaceProps {
  cargoBoxes: CargoBox[];
  selectedPartner: string;
  profile?: RelocationProfileData;
}

export function CargoWorkspace({
  cargoBoxes,
  selectedPartner,
  profile,
}: CargoWorkspaceProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBox, setEditingBox] = useState<CargoBox | null>(null);
  const [inspectingBox, setInspectingBox] = useState<CargoBox | null>(null);
  const [trunkCapacityKg, setTrunkCapacityKg] = useState<number>(
    profile?.vehicleMaxPayloadKg ?? DEFAULT_TRUNK_CAPACITY_KG
  );

  const filteredBoxes = cargoBoxes.filter((b) => {
    if (selectedPartner === "all") return true;
    const assigned = (b.assignedTo || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return assigned === target || assigned === "both";
  });

  const isRoofBoxFitted = profile?.roofBoxFitted ?? true;
  const roofLoadLimitKg = profile?.roofLoadLimitKg ?? DEFAULT_ROOF_LOAD_LIMIT_KG;
  const roofBarsKg = profile?.roofBarsKg ?? DEFAULT_ROOF_BARS_KG;
  const roofBoxEmptyKg = profile?.roofBoxEmptyKg ?? DEFAULT_ROOF_BOX_EMPTY_KG;

  const budgetSummary = calculateCargoBudget(filteredBoxes, {
    trunkCapacityKg,
    roofBox: { isFitted: isRoofBoxFitted, loadLimitKg: roofLoadLimitKg, barsKg: roofBarsKg, boxEmptyKg: roofBoxEmptyKg },
  });
  const { trunkPayload, channels, courierSummary } = budgetSummary;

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
      router.refresh();
    });

    showToast({
      message: `${boxLabel} marked as ${statusFormatted}`,
      type: "success",
      duration: 6000,
      action: {
        label: "Undo",
        onClick: async () => {
          startTransition(async () => {
            await updateCargoStatusAction(id, oldStatus);
            router.refresh();
          });
        },
      },
    });
  };

  const handleDeleteBox = (id: number, title: string) => {
    const targetBox = cargoBoxes.find((b) => b.id === id);
    if (!targetBox) return;

    startTransition(async () => {
      await deleteCargoBoxAction(id);
      router.refresh();
    });

    showToast({
      message: language === "pl" ? `Usunięto "${title}"` : `Deleted "${title}"`,
      type: "info",
      duration: 6000,
      action: {
        label: "Undo",
        onClick: async () => {
          startTransition(async () => {
            await addCargoBoxAction({
              boxNumber: targetBox.boxNumber,
              channel: targetBox.channel,
              title: targetBox.title,
              trackingCode: targetBox.trackingCode ?? undefined,
              trackingUrl: targetBox.trackingUrl ?? undefined,
              carrierName: targetBox.carrierName ?? undefined,
              weightKg: targetBox.weightKg ?? undefined,
              volumeM3: targetBox.volumeM3 ?? undefined,
              destinationRoom: targetBox.destinationRoom ?? undefined,
              assignedTo: targetBox.assignedTo ?? undefined,
              priority: targetBox.priority ?? undefined,
              notes: targetBox.notes ?? undefined,
              estimatedValueEur: targetBox.estimatedValueEur ?? undefined,
              placement: targetBox.placement,
            });
            router.refresh();
          });
        },
      },
    });
  };

  const handleFormSubmit = (data: CargoFormData, isEdit: boolean, boxId?: number) => {
    startTransition(async () => {
      const result =
        isEdit && boxId !== undefined
          ? await updateCargoBoxAction(boxId, data)
          : await addCargoBoxAction(data);
      if (!result.success) {
        showToast({ type: "error", message: result.error });
      }
      setEditingBox(null);
      setIsAddModalOpen(false);
    });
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

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Package className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">
              {t.cargo.workspaceTitle}
            </h2>
          </div>
          <p className="text-xs text-stone-600 mt-1 font-mono">
            {language === "pl" ? "Całość ładunku:" : "Total Inventory:"}{" "}
            {budgetSummary.totalVolumeM3.toFixed(1)} m³ •{" "}
            {budgetSummary.totalWeightKg.toFixed(0)} kg • {filteredBoxes.length}{" "}
            {language === "pl" ? "kartonów / pozycji" : "Items/Boxes"}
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
      <PayloadBudgetGauge
        trunkPayload={trunkPayload}
        trunkCapacityKg={trunkCapacityKg}
        onTrunkCapacityChange={setTrunkCapacityKg}
      />

      <RoofBoxGauge
        roof={trunkPayload.roof}
        warnings={trunkPayload.warnings}
        roofLoadLimitKg={roofLoadLimitKg}
        roofBarsKg={roofBarsKg}
        roofBoxEmptyKg={roofBoxEmptyKg}
      />

      {/* Courier Tracking Dispatch Hub */}
      <CourierDispatchSection
        freightBoxes={freightBoxes}
        courierSummary={courierSummary}
        onStatusChange={handleStatusChange}
        onInspect={setInspectingBox}
        onEdit={setEditingBox}
        onDelete={handleDeleteBox}
        isPending={isPending}
      />

      {/* 4 Multi-Channel Kanban Columns */}
      <CargoChannelTabs
        channels={channels}
        trunkBoxes={trunkBoxes}
        freightBoxes={freightBoxes}
        sellBoxes={sellBoxes}
        buyBoxes={buyBoxes}
        onStatusChange={handleStatusChange}
        onInspect={setInspectingBox}
        onEdit={setEditingBox}
        onDelete={handleDeleteBox}
        isPending={isPending}
      />

      {/* Inspect / Box Sealing Checklist Modal */}
      <InspectBoxModal
        box={inspectingBox}
        onClose={() => setInspectingBox(null)}
      />

      {/* Add / Edit Cargo Modal */}
      <CargoBoxFormModal
        isOpen={isAddModalOpen || editingBox !== null}
        editingBox={editingBox}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingBox(null);
        }}
        onSubmit={handleFormSubmit}
        isPending={isPending}
        isRoofBoxFitted={isRoofBoxFitted}
      />
    </div>
  );
}
