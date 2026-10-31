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
  resolveRoofBoxOptions,
  INVALID_PLACEMENT_ERROR,
  ROOF_BOX_NOT_FITTED_ERROR,
} from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Package, Plus } from "lucide-react";
import { PayloadBudgetGauge } from "./cargo/PayloadBudgetGauge";
import { RoofBoxGauge } from "./cargo/RoofBoxGauge";
import { CourierDispatchSection } from "./cargo/CourierDispatchSection";
import { CargoChannelTabs } from "./cargo/CargoChannelTabs";
import { InspectBoxModal } from "./cargo/InspectBoxModal";
import { CargoBoxFormModal, CargoFormData } from "./cargo/CargoBoxFormModal";
import { CARGO_STATUS_COPY } from "./cargo/CargoBoxCard";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { fillTemplate } from "@/lib/i18n/trip_format";

const UNDO_TOAST_MS = 6000;
const CARGO_REFUSAL_COPY: Record<string, "roofBoxRefused" | "placementRefused"> = { [ROOF_BOX_NOT_FITTED_ERROR]: "roofBoxRefused", [INVALID_PLACEMENT_ERROR]: "placementRefused" };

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
    profile?.trunkCapacityKg ?? DEFAULT_TRUNK_CAPACITY_KG
  );

  const filteredBoxes = cargoBoxes.filter((b) => {
    if (selectedPartner === "all") return true;
    const assigned = (b.assignedTo || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return assigned === target || assigned === "both";
  });

  const roofBox = resolveRoofBoxOptions(profile);
  const budgetSummary = calculateCargoBudget(filteredBoxes, { trunkCapacityKg, roofBox });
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
    const boxLabel = targetBox?.boxNumber || t.cargo.boxNumber.replace("{number}", String(id));
    const statusKey = CARGO_STATUS_COPY[newStatus as keyof typeof CARGO_STATUS_COPY];

    startTransition(async () => {
      await updateCargoStatusAction(id, newStatus);
      router.refresh();
    });

    showToast({
      message: fillTemplate(t.cargo.statusChanged, { box: boxLabel, status: statusKey ? t.cargo[statusKey] : newStatus }),
      type: "success",
      duration: UNDO_TOAST_MS,
      action: {
        label: t.cargo.undo,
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
      message: fillTemplate(t.cargo.boxDeleted, { title }),
      type: "info",
      duration: UNDO_TOAST_MS,
      action: {
        label: t.cargo.undo,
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
        showToast({ type: "error", message: t.cargo[CARGO_REFUSAL_COPY[result.error] ?? "saveFailed"] });
      } else {
        showToast({ type: "success", message: isEdit ? fillTemplate(t.cargo.boxUpdated, { title: data.title }) : fillTemplate(t.cargo.boxAdded, { box: data.boxNumber }) });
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
            {fillTemplate(t.cargo.totalInventory, { volume: formatNumber(budgetSummary.totalVolumeM3, 1, language), weight: formatNumber(budgetSummary.totalWeightKg, 0, language), count: filteredBoxes.length })}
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
        roofBox={roofBox}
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
        isRoofBoxFitted={roofBox.isFitted}
      />
    </div>
  );
}
