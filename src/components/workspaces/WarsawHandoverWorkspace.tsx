"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useRouter } from "next/navigation";
import { WarsawApartmentItem } from "@/db/schema";
import {
  calculateInventorySummary,
  groupItemsByRoom,
  getDefaultHandoverMeters,
  getDefaultHandoverKeys,
  UtilityMeterItem,
  HandoverKeyItem,
  HandoverProtocolDetails,
} from "@/lib/calculators/warsaw_inventory";
import {
  addWarsawInventoryItemAction,
  updateWarsawInventoryItemAction,
  updateWarsawItemConditionAction,
  deleteWarsawInventoryItemAction,
  deleteWarsawInventoryItemsBulkAction,
} from "@/app/actions";
import {
  HandoverSummaryHUD,
  HandoverMeterSection,
  HandoverKeySection,
  HandoverRoomInventory,
  HandoverItemModal,
  HandoverProtocolModal,
} from "./handover";

export interface WarsawHandoverWorkspaceProps {
  warsawItems?: WarsawApartmentItem[];
  inventoryItems?: WarsawApartmentItem[];
  meterReadings?: UtilityMeterItem[];
  selectedPartner: string;
}

export function WarsawHandoverWorkspace({
  warsawItems,
  inventoryItems,
  meterReadings,
  selectedPartner,
}: WarsawHandoverWorkspaceProps) {
  const { t } = useLanguage();
  const [hasSaveError, setHasSaveError] = useState(false);
  const items = warsawItems || inventoryItems || [];
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  

  // Modals & Selection State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WarsawApartmentItem | null>(null);
  const [isProtocolModalOpen, setIsProtocolModalOpen] = useState(false);
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>("all");

  // Meter & Key states
  const [meters, setMeters] = useState<UtilityMeterItem[]>(
    meterReadings && meterReadings.length > 0
      ? meterReadings
      : getDefaultHandoverMeters()
  );
  const [keys, setKeys] = useState<HandoverKeyItem[]>(getDefaultHandoverKeys());

  // Handover Protocol Document State
  const [protocolDetails, setProtocolDetails] = useState<HandoverProtocolDetails>({
    protocolType: "handover_to_tenant",
    propertyAddress: "ul. Mokotowska 45 m. 12, 00-542 Warszawa",
    handoverDate: new Date().toISOString().split("T")[0],
    landlordName: selectedPartner === "Marlena" ? "Marlena" : "Patryk Wieczorek & Marlena",
    landlordId: "PESEL: 90010199999",
    landlordPhone: "+48 600 000 000",
    tenantName: "Marek Nowicki",
    tenantId: "PESEL: 93081512345 / DO: CBA 987654",
    tenantPhone: "+48 500 111 222",
    generalNotes:
      "Lokal przekazany w stanie czystym, ściany odmalowane. Wszystkie sprzęty AGD (zmywarka, lodówka, pralko-suszarka) sprawne technicznie. Brak widocznych uszkodzeń mebli poza naturalnym zużyciem.",
  });

  // Calculate inventory metrics & room grouping
  const summary = calculateInventorySummary(items, 4.30);
  const roomGroups = groupItemsByRoom(items);

  // Sync latest meters and keys into protocol details
  const fullProtocolDetails: HandoverProtocolDetails = {
    ...protocolDetails,
    meters,
    keys,
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
        setEditingItem(null);
        setIsProtocolModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSaveItem = async (data: Parameters<typeof addWarsawInventoryItemAction>[0]) => {
    if (editingItem) {
      await updateWarsawInventoryItemAction(editingItem.id, data);
    } else {
      await addWarsawInventoryItemAction(data);
    }
    router.refresh();
  };

  const handleConditionChange = (id: number, condition: string) => {
    startTransition(async () => {
      setHasSaveError(false);
      try {
        await updateWarsawItemConditionAction(id, condition);
        router.refresh();
      } catch { setHasSaveError(true); }
    });
  };

  const handleDeleteItem = (id: number) => {
    startTransition(async () => {
      setHasSaveError(false);
      try {
        await deleteWarsawInventoryItemAction(id);
        router.refresh();
      } catch { setHasSaveError(true); }
    });
  };

  const handleBulkDelete = (ids: number[]) => {
    startTransition(async () => {
      setHasSaveError(false);
      try {
        await deleteWarsawInventoryItemsBulkAction(ids);
        router.refresh();
      } catch { setHasSaveError(true); }
    });
  };

  return (
    <div data-testid="handover-workspace" className="space-y-6">
      {hasSaveError && <p role="alert" className="text-rose-700">{t.handoverUI.failed}</p>}
      <HandoverSummaryHUD
        summary={summary}
        roomGroups={roomGroups}
        selectedRoomFilter={selectedRoomFilter}
        onSelectRoomFilter={setSelectedRoomFilter}
        onOpenProtocolModal={() => setIsProtocolModalOpen(true)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        configuredMeterCount={meters.filter((m) => m.initialReading?.trim()).length}
        totalMeterCount={meters.length}
        totalKeyCount={keys.reduce((sum, k) => sum + k.quantity, 0)}
      />

      <HandoverMeterSection
        meters={meters}
        onChangeMeters={setMeters}
      />

      <HandoverKeySection
        keys={keys}
        onChangeKeys={setKeys}
      />

      <HandoverRoomInventory
        items={items}
        selectedRoomFilter={selectedRoomFilter}
        onSelectRoomFilter={setSelectedRoomFilter}
        onEditItem={setEditingItem}
        onDeleteItem={handleDeleteItem}
        onBulkDelete={handleBulkDelete}
        onConditionChange={handleConditionChange}
        isPending={isPending}
      />

      <HandoverItemModal
        isOpen={isAddModalOpen || editingItem !== null}
        editingItem={editingItem}
        defaultRoom={selectedRoomFilter !== "all" ? selectedRoomFilter : "Kitchen"}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        isPending={isPending}
      />

      <HandoverProtocolModal
        isOpen={isProtocolModalOpen}
        onClose={() => setIsProtocolModalOpen(false)}
        details={fullProtocolDetails}
        onChangeDetails={setProtocolDetails}
        items={items}
      />
    </div>
  );
}
