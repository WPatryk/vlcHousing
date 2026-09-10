"use client";

import React, { useState, useEffect, useTransition } from "react";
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

  const handleSaveItem = (data: any) => {
    startTransition(async () => {
      if (editingItem) {
        await updateWarsawInventoryItemAction(editingItem.id, data);
        setEditingItem(null);
      } else {
        await addWarsawInventoryItemAction(data);
        setIsAddModalOpen(false);
      }
    });
  };

  const handleConditionChange = (id: number, condition: string) => {
    startTransition(async () => {
      await updateWarsawItemConditionAction(id, condition);
      router.refresh();
    });
  };

  const handleDeleteItem = (id: number) => {
    startTransition(async () => {
      await deleteWarsawInventoryItemAction(id);
      router.refresh();
    });
  };

  const handleBulkDelete = (ids: number[]) => {
    startTransition(async () => {
      await deleteWarsawInventoryItemsBulkAction(ids);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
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
