"use client";

import React, { useState, useTransition } from "react";
import { CargoBox } from "@/db/schema";
import {
  addCargoBoxAction,
  updateCargoBoxAction,
  updateCargoBoxStatusAction,
  deleteCargoBoxAction,
} from "@/app/actions";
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
} from "lucide-react";

interface CargoWorkspaceProps {
  cargoBoxes: CargoBox[];
  selectedPartner: string;
}

export function CargoWorkspace({ cargoBoxes, selectedPartner }: CargoWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBox, setEditingBox] = useState<CargoBox | null>(null);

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

  const handleDeleteBox = (id: number, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"?`)) {
      startTransition(async () => {
        await deleteCargoBoxAction(id);
      });
    }
  };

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
        👥 Both
      </span>
    );
  };

  const renderCard = (box: CargoBox) => (
    <div
      key={box.id}
      className="bg-stone-50/90 border border-stone-200 rounded-2xl p-3.5 text-xs space-y-2.5 shadow-2xs hover:border-amber-300 transition-all group"
    >
      <div className="flex justify-between items-start gap-2">
        <strong className="text-stone-900 font-bold leading-tight">{box.title}</strong>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className="text-[10px] font-mono font-bold text-stone-600 bg-white border border-stone-200 px-2 py-0.5 rounded-full shadow-2xs">
            {box.boxNumber}
          </span>
          <button
            onClick={() => setEditingBox(box)}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
            title="Edit box"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDeleteBox(box.id, box.title)}
            disabled={isPending}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            title="Delete box"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-stone-500 font-mono">
        <span>Weight: <strong className="text-stone-700">{box.weightKg || 0} kg</strong></span>
        {box.destinationRoom && <span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">{box.destinationRoom}</span>}
      </div>

      {box.trackingCode && (
        <div className="flex items-center justify-between text-[11px] text-stone-600 bg-white border border-stone-200/80 px-2.5 py-1 rounded-xl font-mono">
          <span>{box.trackingCode}</span>
          {box.trackingUrl && (
            <a
              href={box.trackingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-terracotta-600 hover:text-terracotta-800 flex items-center gap-1 font-semibold min-h-[36px] flex items-center"
            >
              Track ➔
            </a>
          )}
        </div>
      )}

      {box.notes && (
        <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">{box.notes}</p>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-stone-200/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          {box.priority === "high" && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 font-mono">
              High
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Package className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">Cargo & Packing Multi-Channel Hub</h2>
          </div>
          <p className="text-xs text-stone-600 mt-1 font-mono">
            Total Inventory: {totalVolume.toFixed(1)} m³ Total Volume • {totalWeight.toFixed(0)} kg Weight • {filteredBoxes.length} Items/Boxes
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Cargo Box
        </button>
      </div>

      {/* 4 Multi-Channel Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Column 1: Car Trunk */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Car className="w-4 h-4 text-sage-600" /> 🚗 Car Trunk (Loaded)
            </div>
            <span className="text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200 px-2.5 py-0.5 rounded-full font-mono">
              {trunkBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {trunkBoxes.map(renderCard)}
            {trunkBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">No items assigned.</p>
            )}
          </div>
        </div>

        {/* Column 2: Courier Freight */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Truck className="w-4 h-4 text-sky-600" /> 🚚 Courier Freight (DPD)
            </div>
            <span className="text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-full font-mono">
              {freightBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {freightBoxes.map(renderCard)}
            {freightBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">No boxes in transit.</p>
            )}
          </div>
        </div>

        {/* Column 3: Sell / Donate in WAW */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <Tag className="w-4 h-4 text-amber-600" /> 🏷️ Sell / Donate in WAW
            </div>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
              {sellBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {sellBoxes.map(renderCard)}
            {sellBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">No items listed.</p>
            )}
          </div>
        </div>

        {/* Column 4: Buy in Valencia */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
              <ShoppingCart className="w-4 h-4 text-terracotta-600" /> 🛒 Buy in VLC (IKEA)
            </div>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
              {buyBoxes.length}
            </span>
          </div>
          <div className="space-y-3">
            {buyBoxes.map(renderCard)}
            {buyBoxes.length === 0 && (
              <p className="text-xs text-stone-400 text-center py-6">No items planned.</p>
            )}
          </div>
        </div>
      </div>

      {/* Add Cargo Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Box className="w-4 h-4 text-terracotta-600" /> Add Cargo Box / Item
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-stone-400 hover:text-stone-800 text-xs cursor-pointer p-1 rounded-full hover:bg-stone-100"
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
                  <label className="block text-stone-700 font-semibold mb-1">Box / Item ID *</label>
                  <input
                    name="boxNumber"
                    required
                    placeholder="e.g. Box #10"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Packing Channel *</label>
                  <select
                    name="channel"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Car Trunk">🚗 Car Trunk</option>
                    <option value="Courier Freight">🚚 Courier Freight (DPD)</option>
                    <option value="Sell WAW">🏷️ Sell / Donate in WAW</option>
                    <option value="Buy VLC">🛒 Buy in Valencia (IKEA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Item Title / Description *</label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Audio Gear, Cables & Studio Mics"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Tracking Code</label>
                  <input
                    name="trackingCode"
                    placeholder="e.g. DPD #0192837205"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Carrier Name</label>
                  <input
                    name="carrierName"
                    defaultValue="DPD"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Weight (kg)</label>
                  <input
                    name="weightKg"
                    type="number"
                    defaultValue={15}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">Both</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Priority</label>
                  <select
                    name="priority"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Notes / Item Details</label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Specific items inside box, fragility instructions..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  Save Cargo Box
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Cargo Modal */}
      {editingBox && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> Edit Cargo Box ({editingBox.boxNumber})
              </h3>
              <button
                onClick={() => setEditingBox(null)}
                className="text-stone-400 hover:text-stone-800 text-xs cursor-pointer p-1 rounded-full hover:bg-stone-100"
              >
                ✕ Close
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
                    status: fd.get("status") as string,
                    notes: fd.get("notes") as string,
                  });
                  setEditingBox(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Box / Item ID *</label>
                  <input
                    name="boxNumber"
                    required
                    defaultValue={editingBox.boxNumber}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Packing Channel *</label>
                  <select
                    name="channel"
                    defaultValue={editingBox.channel}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Car Trunk">🚗 Car Trunk</option>
                    <option value="Courier Freight">🚚 Courier Freight (DPD)</option>
                    <option value="Sell WAW">🏷️ Sell / Donate in WAW</option>
                    <option value="Buy VLC">🛒 Buy in Valencia (IKEA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Item Title / Description *</label>
                <input
                  name="title"
                  required
                  defaultValue={editingBox.title}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Tracking Code</label>
                  <input
                    name="trackingCode"
                    defaultValue={editingBox.trackingCode || ""}
                    placeholder="e.g. DPD #0192837205"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Carrier Name</label>
                  <input
                    name="carrierName"
                    defaultValue={editingBox.carrierName || "DPD"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Weight (kg)</label>
                  <input
                    name="weightKg"
                    type="number"
                    defaultValue={editingBox.weightKg || 0}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    defaultValue={editingBox.assignedTo || "Both"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">Both</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Status</label>
                  <select
                    name="status"
                    defaultValue={editingBox.status || "planning"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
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

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Notes / Item Details</label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingBox.notes || ""}
                  placeholder="Specific items inside box, fragility instructions..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingBox(null)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
