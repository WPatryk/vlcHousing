"use client";

import React, { useState, useTransition } from "react";
import { CargoBox } from "@/db/schema";
import { addCargoBoxAction, updateCargoBoxStatusAction } from "@/app/actions";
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
} from "lucide-react";

interface CargoWorkspaceProps {
  cargoBoxes: CargoBox[];
  selectedPartner: string;
}

export function CargoWorkspace({ cargoBoxes, selectedPartner }: CargoWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Filter boxes
  const filteredBoxes = cargoBoxes.filter((b) => {
    if (selectedPartner === "all") return true;
    const assigned = (b.assignedTo || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return assigned === target || assigned === "both";
  });

  const trunkBoxes = filteredBoxes.filter((b) => b.channel === "Car Trunk");
  const freightBoxes = filteredBoxes.filter((b) => b.channel === "Courier Freight");
  const sellBoxes = filteredBoxes.filter((b) => b.channel === "Sell WAW");
  const buyBoxes = filteredBoxes.filter((b) => b.channel === "Buy VLC");

  const totalWeight = filteredBoxes.reduce((acc, b) => acc + (b.weightKg || 0), 0);
  const totalVolume = filteredBoxes.reduce((acc, b) => acc + (b.volumeM3 || 0), 0);

  const handleStatusChange = (id: number, newStatus: string) => {
    startTransition(async () => {
      await updateCargoBoxStatusAction(id, newStatus);
    });
  };

  const getPartnerBadge = (assignedTo: string | null) => {
    const partner = assignedTo || "Both";
    if (partner === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-950/80 text-sky-300 border border-sky-800/60">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-950/80 text-pink-300 border border-pink-800/60">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-950/80 text-purple-300 border border-purple-800/60">
        👥 Both
      </span>
    );
  };

  const renderCard = (box: CargoBox) => (
    <div
      key={box.id}
      className="bg-slate-900/90 border border-slate-700/80 rounded-lg p-3 text-xs space-y-2 shadow-sm hover:border-slate-600 transition-all"
    >
      <div className="flex justify-between items-start">
        <strong className="text-slate-100 font-bold leading-tight">{box.title}</strong>
        <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
          {box.boxNumber}
        </span>
      </div>

      {box.trackingCode && (
        <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-950/60 px-2 py-1 rounded">
          <span>{box.trackingCode}</span>
          {box.trackingUrl && (
            <a
              href={box.trackingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
            >
              Track ➔
            </a>
          )}
        </div>
      )}

      {box.notes && (
        <p className="text-[11px] text-slate-400 line-clamp-2">{box.notes}</p>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-slate-800">
        <div className="flex items-center gap-1.5">
          {box.priority === "high" && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-950/80 text-amber-300 border border-amber-800/60">
              High
            </span>
          )}
          {getPartnerBadge(box.assignedTo)}
        </div>

        <select
          value={box.status || "planning"}
          onChange={(e) => handleStatusChange(box.id, e.target.value)}
          disabled={isPending}
          className="bg-slate-950 border border-slate-700 text-slate-300 text-[11px] rounded px-1.5 py-0.5"
        >
          <option value="planning">Planning</option>
          <option value="packing">Packing</option>
          <option value="packed">Packed</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="listed">Listed</option>
          <option value="sold">Sold</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-400" />
            <h2 className="text-base font-bold text-white">Cargo & Packing Multi-Channel Hub</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Total Inventory: {totalVolume.toFixed(1)} m³ Total Volume • {totalWeight.toFixed(0)} kg Weight • {filteredBoxes.length} Items/Boxes
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Cargo Box
        </button>
      </div>

      {/* 4 Multi-Channel Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Column 1: Car Trunk */}
        <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Car className="w-4 h-4 text-emerald-400" /> 🚗 Car Trunk (Loaded)
            </div>
            <span className="text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
              {trunkBoxes.length}
            </span>
          </div>
          <div className="space-y-2.5">
            {trunkBoxes.map(renderCard)}
            {trunkBoxes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No items assigned.</p>
            )}
          </div>
        </div>

        {/* Column 2: Courier Freight */}
        <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Truck className="w-4 h-4 text-sky-400" /> 🚚 Courier Freight (DPD)
            </div>
            <span className="text-[11px] font-semibold bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded-full">
              {freightBoxes.length}
            </span>
          </div>
          <div className="space-y-2.5">
            {freightBoxes.map(renderCard)}
            {freightBoxes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No boxes in transit.</p>
            )}
          </div>
        </div>

        {/* Column 3: Sell / Donate in WAW */}
        <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Tag className="w-4 h-4 text-amber-400" /> 🏷️ Sell / Donate in WAW
            </div>
            <span className="text-[11px] font-semibold bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full">
              {sellBoxes.length}
            </span>
          </div>
          <div className="space-y-2.5">
            {sellBoxes.map(renderCard)}
            {sellBoxes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No items listed.</p>
            )}
          </div>
        </div>

        {/* Column 4: Buy in Valencia */}
        <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <ShoppingCart className="w-4 h-4 text-purple-400" /> 🛒 Buy in VLC (IKEA)
            </div>
            <span className="text-[11px] font-semibold bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-full">
              {buyBoxes.length}
            </span>
          </div>
          <div className="space-y-2.5">
            {buyBoxes.map(renderCard)}
            {buyBoxes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No items planned.</p>
            )}
          </div>
        </div>
      </div>

      {/* Add Cargo Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Box className="w-4 h-4 text-orange-400" /> Add Cargo Box / Item
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕ Close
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
                  <label className="block text-slate-300 font-semibold mb-1">Box / Item ID *</label>
                  <input
                    name="boxNumber"
                    required
                    placeholder="e.g. Box #10"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Packing Channel *</label>
                  <select
                    name="channel"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Car Trunk">🚗 Car Trunk</option>
                    <option value="Courier Freight">🚚 Courier Freight (DPD)</option>
                    <option value="Sell WAW">🏷️ Sell / Donate in WAW</option>
                    <option value="Buy VLC">🛒 Buy in Valencia (IKEA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Item Title / Description *</label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Audio Gear, Cables & Studio Mics"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tracking Code</label>
                  <input
                    name="trackingCode"
                    placeholder="e.g. DPD #0192837205"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Carrier Name</label>
                  <input
                    name="carrierName"
                    defaultValue="DPD"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Weight (kg)</label>
                  <input
                    name="weightKg"
                    type="number"
                    defaultValue={15}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Both">Both</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Priority</label>
                  <select
                    name="priority"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Notes / Item Details</label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Specific items inside box, fragility instructions..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer"
                >
                  Save Cargo Box
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
