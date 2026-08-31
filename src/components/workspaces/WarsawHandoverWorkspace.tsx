"use client";

import React, { useState, useTransition } from "react";
import { WarsawApartmentItem } from "@/db/schema";
import {
  calculateInventorySummary,
  groupItemsByRoom,
  getConditionBadgeConfig,
  generateHandoverProtocolText,
  WARSAW_ROOMS,
  WARSAW_ITEM_CATEGORIES,
  WARSAW_ITEM_CONDITIONS,
  WarsawRoom,
  WarsawItemCondition,
} from "@/lib/calculators/warsaw_inventory";
import {
  addWarsawInventoryItemAction,
  updateWarsawInventoryItemAction,
  updateWarsawItemConditionAction,
  deleteWarsawInventoryItemAction,
  deleteWarsawInventoryItemsBulkAction,
} from "@/app/actions";
import {
  Building2,
  Key,
  Plus,
  Printer,
  Search,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Wrench,
  ShieldCheck,
  Zap,
  Droplets,
  Flame,
  FileText,
  Filter,
  Copy,
  Check,
  Edit2,
  DollarSign,
  Boxes,
  CheckSquare,
  Pencil,
} from "lucide-react";

interface WarsawHandoverWorkspaceProps {
  warsawItems: WarsawApartmentItem[];
  selectedPartner: string;
}

function matchesSearch(item: WarsawApartmentItem, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  return (
    item.itemName.toLowerCase().includes(q) ||
    (item.notes || "").toLowerCase().includes(q) ||
    (item.category || "").toLowerCase().includes(q)
  );
}

export function WarsawHandoverWorkspace({
  warsawItems,
  selectedPartner,
}: WarsawHandoverWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WarsawApartmentItem | null>(null);
  const [isProtocolModalOpen, setIsProtocolModalOpen] = useState(false);
  const [copiedProtocol, setCopiedProtocol] = useState(false);

  // Multi-item selection for bulk actions
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);

  // Filters & Search
  const [roomFilter, setRoomFilter] = useState<string>("all");
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Protocol Customizer State
  const [protocolAddress, setProtocolAddress] = useState(
    "ul. Mokotowska 45 m. 12, 00-542 Warszawa"
  );
  const [protocolDate, setProtocolDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [landlordName, setLandlordName] = useState("Patryk Wieczorek & Marlena");
  const [landlordId, setLandlordId] = useState("PESEL: 90010199999");
  const [tenantName, setTenantName] = useState("Marek Nowicki");
  const [tenantId, setTenantId] = useState("PESEL: 93081512345 / DO: CBA 987654");
  const [electricityReading, setElectricityReading] = useState(
    "15,482.3 kWh (Licznik nr 774821)"
  );
  const [coldWaterReading, setColdWaterReading] = useState("418.50 m³ (Główny CW)");
  const [hotWaterReading, setHotWaterReading] = useState("294.20 m³ (Główny ZW)");
  const [heatingReading, setHeatingReading] = useState("19.85 GJ (Logitron C.O.)");
  const [keyCountGerda, setKeyCountGerda] = useState("2");
  const [keyCountMailbox, setKeyCountMailbox] = useState("1");
  const [keyCountFob, setKeyCountFob] = useState("2");
  const [keyCountRemote, setKeyCountRemote] = useState("1");
  const [protocolNotes, setProtocolNotes] = useState(
    "Lokal przekazany w stanie czystym, ściany odmalowane. Wszystkie sprzęty AGD (zmywarka, lodówka, pralko-suszarka) sprawne technicznie. Brak widocznych uszkodzeń mebli poza naturalnym zużyciem."
  );

  // Inventory Summary
  const summary = calculateInventorySummary(warsawItems, 4.30);
  const roomGroups = groupItemsByRoom(warsawItems);

  // Filtering items
  const filteredItems = warsawItems.filter((item) => {
    if (roomFilter !== "all" && item.room !== roomFilter) return false;
    if (conditionFilter !== "all" && item.condition !== conditionFilter) return false;
    return matchesSearch(item, searchQuery);
  });

  const handleToggleSelect = (id: number) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const isAllFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedItemIds.includes(item.id));

  const handleToggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIds = new Set(filteredItems.map((i) => i.id));
      setSelectedItemIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const allFilteredIds = filteredItems.map((i) => i.id);
      setSelectedItemIds((prev) => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  const handleBulkDelete = () => {
    if (selectedItemIds.length === 0) return;
    if (
      confirm(
        `Are you sure you want to delete ${selectedItemIds.length} selected items from Warsaw inventory?`
      )
    ) {
      startTransition(async () => {
        await deleteWarsawInventoryItemsBulkAction(selectedItemIds);
        setSelectedItemIds([]);
      });
    }
  };

  const handleConditionChange = (id: number, newCondition: string) => {
    startTransition(async () => {
      await updateWarsawItemConditionAction(id, newCondition);
    });
  };

  const handleDeleteItem = (id: number, name: string) => {
    if (confirm(`Are you sure you want to remove "${name}" from Warsaw inventory?`)) {
      startTransition(async () => {
        await deleteWarsawInventoryItemAction(id);
        setSelectedItemIds((prev) => prev.filter((i) => i !== id));
      });
    }
  };

  const handlePrintProtocol = () => {
    window.print();
  };

  const protocolDetails = {
    propertyAddress: protocolAddress,
    handoverDate: protocolDate,
    landlordName,
    landlordId,
    tenantName,
    tenantId,
    electricityMeterReading: electricityReading,
    coldWaterMeterReading: coldWaterReading,
    hotWaterMeterReading: hotWaterReading,
    heatingMeterReading: heatingReading,
    keysHandedOver: [
      `${keyCountGerda}x Klucze do drzwi wejściowych (Gerda)`,
      `${keyCountMailbox}x Klucz do skrzynki pocztowej`,
      `${keyCountFob}x Pastylka / Chip do domofonu i klatki schodowej`,
      `${keyCountRemote}x Pilot do bramy garażowej i wjazdowej`,
    ],
    generalNotes: protocolNotes,
  };

  const protocolText = generateHandoverProtocolText(protocolDetails, warsawItems);

  const handleCopyProtocol = () => {
    navigator.clipboard.writeText(protocolText);
    setCopiedProtocol(true);
    setTimeout(() => setCopiedProtocol(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Building2 className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">
              Warsaw Apartment Handover & Inventory
            </h2>
            <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Tenant Handover Protocol
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            Official landlord inventory & handover protocol (*Protokół zdawczo-odbiorczy*) for renting out the Warsaw flat during Valencia relocation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsProtocolModalOpen(true)}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-sage-700" /> Protokół Zdawczo-Odbiorczy
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Handover Item
          </button>
        </div>
      </div>

      {/* Top KPI Metrics (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Items */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              Total Retained Inventory
            </span>
            <Boxes className="w-4 h-4 text-stone-400" />
          </div>
          <div className="text-2xl font-serif font-bold text-stone-900 mt-2 mb-1">
            {summary.totalItems} Items
          </div>
          <div className="text-xs text-stone-600">
            {summary.essentialCount} Essential Fixtures • {summary.nonEssentialCount} Furnishings
          </div>
        </div>

        {/* Card 2: Essential Fixtures */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              Essential Handover Fixtures
            </span>
            <ShieldCheck className="w-4 h-4 text-sage-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-sage-700 mt-2 mb-1">
            {summary.essentialCount} Fixtures
          </div>
          <div className="text-xs text-stone-500">
            Key appliances & built-in fixtures
          </div>
        </div>

        {/* Card 3: Condition Health */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              Asset Condition Status
            </span>
            <CheckSquare className="w-4 h-4 text-sky-600" />
          </div>
          <div className="flex items-center gap-1.5 mt-2 mb-1 flex-wrap">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sage-100 text-sage-800 border border-sage-200">
              {summary.conditions.brand_new} New
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              {summary.conditions.good} Good
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
              {summary.conditions.fair} Fair
            </span>
            {summary.conditions.needs_repair > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                {summary.conditions.needs_repair} Repair
              </span>
            )}
          </div>
          <div className="text-[11px] text-stone-500 mt-1 font-mono">
            Health Index: {summary.totalItems > 0 ? Math.round(((summary.conditions.brand_new + summary.conditions.good) / summary.totalItems) * 100) : 100}% Ready
          </div>
        </div>

        {/* Card 4: Handover Readiness */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              Handover Protocol Status
            </span>
            <Key className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-amber-700 mt-2 mb-1">
            Ready to Sign
          </div>
          <div className="text-xs text-stone-600">
            Meters & Key counts documented
          </div>
        </div>
      </div>

      {/* Room Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {roomGroups.map((group) => {
          const isSelected = roomFilter === group.room;
          return (
            <button
              key={group.room}
              onClick={() => setRoomFilter(isSelected ? "all" : group.room)}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? "bg-stone-900 text-white border-stone-900 shadow-md"
                  : "bg-white border-stone-200/80 hover:bg-amber-50/50 text-stone-800 shadow-2xs"
              }`}
            >
              <div className={`text-[11px] font-bold truncate ${isSelected ? "text-stone-300" : "text-stone-600"}`}>
                {group.room}
              </div>
              <div className={`text-base font-serif font-bold mt-1 ${isSelected ? "text-white" : "text-stone-900"}`}>
                {group.items.length} items
              </div>
              <div className={`text-[10px] mt-0.5 ${isSelected ? "text-stone-400" : "text-stone-500"}`}>
                {group.essentialCount} essential
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters & Search Control Bar */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Room Filter */}
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <select
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
            >
              <option value="all">All Rooms ({warsawItems.length})</option>
              {WARSAW_ROOMS.map((r) => (
                <option key={r} value={r}>
                  {r} ({warsawItems.filter((i) => i.room === r).length})
                </option>
              ))}
            </select>
          </div>

          {/* Condition Filter */}
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
          >
            <option value="all">All Conditions</option>
            <option value="brand_new">Brand New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="needs_repair">Needs Repair</option>
          </select>

          {(roomFilter !== "all" || conditionFilter !== "all" || searchQuery) && (
            <button
              onClick={() => {
                setRoomFilter("all");
                setConditionFilter("all");
                setSearchQuery("");
              }}
              className="text-[11px] text-terracotta-700 hover:text-terracotta-900 underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search item, SN, note..."
            className="w-full bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Main Inventory Items Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-terracotta-600" />
            Warsaw Apartment Inventory Checklist ({filteredItems.length} items)
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-stone-500 font-mono">
              Showing <strong className="text-stone-900">{filteredItems.length}</strong> of{" "}
              <strong className="text-stone-700">{warsawItems.length}</strong> total items
            </span>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedItemIds.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <span className="bg-amber-600 text-white font-bold px-2 py-0.5 rounded-full text-[11px] font-mono">
                {selectedItemIds.length}
              </span>
              <span>items selected for bulk action</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedItemIds([])}
                className="text-xs text-stone-600 hover:text-stone-900 px-3 py-1 rounded-full bg-white border border-stone-200 cursor-pointer shadow-2xs"
              >
                Clear Selection
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={isPending}
                className="text-xs font-semibold text-red-800 px-3 py-1 rounded-full bg-red-100 hover:bg-red-200 border border-red-200 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" /> Delete Selected ({selectedItemIds.length})
              </button>
            </div>
          </div>
        )}

        {filteredItems.length === 0 ? (
          <div className="text-center py-12 text-stone-500 text-xs">
            No items matching selected criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={isAllFilteredSelected}
                      onChange={handleToggleSelectAll}
                      className="rounded border-stone-300 accent-terracotta-600 cursor-pointer"
                      title={isAllFilteredSelected ? "Deselect all" : "Select all"}
                    />
                  </th>
                  <th className="py-2.5 px-3">Item / Fixture</th>
                  <th className="py-2.5 px-3">Room</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3">Condition Status</th>
                  <th className="py-2.5 px-3">Notes / Serial No.</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredItems.map((item) => {
                  const badge = getConditionBadgeConfig(item.condition);
                  const isSelected = selectedItemIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-amber-50/60 hover:bg-amber-50/80"
                          : "hover:bg-amber-50/30"
                      }`}
                    >
                      <td className="py-3 px-3 w-8">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.id)}
                          className="rounded border-stone-300 accent-terracotta-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-stone-900 flex items-center gap-1.5">
                          {item.itemName}
                          {item.isEssential && (
                            <span
                              title="Essential item for handover"
                              className="text-amber-600 text-xs cursor-help"
                            >
                              ★
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-stone-700">
                        <span className="px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[11px] font-medium">
                          {item.room}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-stone-500">
                        {item.category || "Other"}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-center font-mono font-bold text-stone-900">
                        {item.quantity || 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          value={item.condition || "good"}
                          onChange={(e) =>
                            handleConditionChange(item.id, e.target.value)
                          }
                          disabled={isPending}
                          className={`text-[11px] font-semibold rounded-full px-2.5 py-1 min-h-[36px] border cursor-pointer ${badge.badgeColor}`}
                        >
                          <option value="brand_new">Brand New</option>
                          <option value="good">Good</option>
                          <option value="fair">Fair</option>
                          <option value="needs_repair">Needs Repair</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-stone-500 text-[11px] max-w-xs truncate">
                        {item.notes || "—"}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setEditingItem(item)}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-800 p-2 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                            title="Edit item"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id, item.itemName)}
                            disabled={isPending}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 p-2 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-terracotta-600" /> Add Warsaw Apartment Item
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
                  await addWarsawInventoryItemAction({
                    itemName: fd.get("itemName") as string,
                    room: fd.get("room") as string,
                    category: fd.get("category") as string,
                    quantity: Number(fd.get("quantity") || 1),
                    condition: fd.get("condition") as string,
                    estimatedValuePln: Number(fd.get("estimatedValuePln") || 0),
                    isEssential: fd.get("isEssential") === "on",
                    notes: fd.get("notes") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Item / Fixture Name *
                </label>
                <input
                  name="itemName"
                  required
                  placeholder="e.g. BOSCH Dishwasher SilencePlus 60cm"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Room *</label>
                  <select
                    name="room"
                    required
                    defaultValue={roomFilter !== "all" ? roomFilter : "Kitchen"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    {WARSAW_ROOMS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Category</label>
                  <select
                    name="category"
                    defaultValue="Furniture"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    {WARSAW_ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Quantity</label>
                  <input
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Condition</label>
                  <select
                    name="condition"
                    defaultValue="good"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="brand_new">Brand New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="needs_repair">Needs Repair</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-stone-700 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isEssential"
                    defaultChecked
                    className="rounded border-stone-300 accent-terracotta-600"
                  />
                  <span>Essential Item for Handover Protocol (*Element kluczowy protokołu*)</span>
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Serial Numbers / Technical Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="e.g. SN: BOSCH-2023-8812, warranty card in kitchen drawer..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  Save Handover Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> Edit Warsaw Apartment Item
              </h3>
              <button
                onClick={() => setEditingItem(null)}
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
                  await updateWarsawInventoryItemAction(editingItem.id, {
                    itemName: fd.get("itemName") as string,
                    room: fd.get("room") as string,
                    category: fd.get("category") as string,
                    quantity: Number(fd.get("quantity") || 1),
                    condition: fd.get("condition") as string,
                    estimatedValuePln: Number(fd.get("estimatedValuePln") || 0),
                    isEssential: fd.get("isEssential") === "on",
                    notes: fd.get("notes") as string,
                  });
                  setEditingItem(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Item / Fixture Name *
                </label>
                <input
                  name="itemName"
                  required
                  defaultValue={editingItem.itemName}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Room *</label>
                  <select
                    name="room"
                    required
                    defaultValue={editingItem.room}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    {WARSAW_ROOMS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Category</label>
                  <select
                    name="category"
                    defaultValue={editingItem.category || "Furniture"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    {WARSAW_ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Quantity</label>
                  <input
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={editingItem.quantity || 1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Condition</label>
                  <select
                    name="condition"
                    defaultValue={editingItem.condition || "good"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="brand_new">Brand New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="needs_repair">Needs Repair</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-stone-700 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isEssential"
                    defaultChecked={editingItem.isEssential ?? true}
                    className="rounded border-stone-300 accent-terracotta-600"
                  />
                  <span>Essential Item for Handover Protocol (*Element kluczowy protokołu*)</span>
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Serial Numbers / Technical Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingItem.notes || ""}
                  placeholder="e.g. SN: BOSCH-2023-8812, warranty card in kitchen drawer..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs"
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

      {/* Printable Tenant Handover Protocol Modal (*Protokół zdawczo-odbiorczy*) */}
      {isProtocolModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-7 shadow-2xl space-y-6 my-4 print:border-none print:shadow-none print:bg-white print:text-black print:p-0 print:m-0">
            {/* Modal Controls (Hidden in Print) */}
            <div className="flex justify-between items-center border-b border-stone-200 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-terracotta-600" />
                <h3 className="text-sm font-serif font-bold text-stone-900">
                  Protokół Zdawczo-Odbiorczy Lokalu Mieszkalnego
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyProtocol}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                >
                  {copiedProtocol ? (
                    <Check className="w-3.5 h-3.5 text-sage-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedProtocol ? "Copied Markdown!" : "Copy Markdown"}
                </button>
                <button
                  onClick={handlePrintProtocol}
                  className="bg-terracotta-600 hover:bg-terracotta-700 text-white px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
                </button>
                <button
                  onClick={() => setIsProtocolModalOpen(false)}
                  className="text-stone-400 hover:text-stone-800 text-xs px-2 py-1 rounded-full hover:bg-stone-100 cursor-pointer"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {/* Protocol Customizer Inputs (Hidden in Print) */}
            <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-3 text-xs print:hidden shadow-inner">
              <div className="font-serif font-bold text-stone-900 flex items-center gap-1.5">
                <Edit2 className="w-3.5 h-3.5 text-terracotta-600" /> Live Protocol Parameters & Meter Readings
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-stone-600 block mb-1 font-medium">Data przekazania</label>
                  <input
                    type="date"
                    value={protocolDate}
                    onChange={(e) => setProtocolDate(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-medium">Adres lokalu</label>
                  <input
                    type="text"
                    value={protocolAddress}
                    onChange={(e) => setProtocolAddress(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-medium">Najemca (Imię i nazwisko)</label>
                  <input
                    type="text"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-medium">PESEL / Nr dowodu Najemcy</label>
                  <input
                    type="text"
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 shadow-2xs"
                  />
                </div>
              </div>

              {/* Utility Meters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-stone-200">
                <div>
                  <label className="text-stone-600 flex items-center gap-1 mb-1 font-medium">
                    <Zap className="w-3 h-3 text-amber-600" /> Prąd (kWh)
                  </label>
                  <input
                    type="text"
                    value={electricityReading}
                    onChange={(e) => setElectricityReading(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 flex items-center gap-1 mb-1 font-medium">
                    <Droplets className="w-3 h-3 text-sky-600" /> Woda zimna (m³)
                  </label>
                  <input
                    type="text"
                    value={coldWaterReading}
                    onChange={(e) => setColdWaterReading(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 flex items-center gap-1 mb-1 font-medium">
                    <Droplets className="w-3 h-3 text-rose-600" /> Woda ciepła (m³)
                  </label>
                  <input
                    type="text"
                    value={hotWaterReading}
                    onChange={(e) => setHotWaterReading(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
                  />
                </div>
                <div>
                  <label className="text-stone-600 flex items-center gap-1 mb-1 font-medium">
                    <Flame className="w-3 h-3 text-orange-600" /> Ogrzewanie (GJ)
                  </label>
                  <input
                    type="text"
                    value={heatingReading}
                    onChange={(e) => setHeatingReading(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* Printable Document Sheet (Formatted for Print & Screen) */}
            <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-lg shadow border border-slate-300 font-sans text-xs space-y-6 print:border-none print:shadow-none print:p-0">
              {/* Document Title Header */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h1 className="text-lg sm:text-xl font-bold uppercase tracking-wide">
                  Protokół Zdawczo-Odbiorczy Lokalu Mieszkalnego
                </h1>
                <p className="text-slate-600 mt-1 text-[11px]">
                  Załącznik do Umowy Najmu Lokalu Mieszkalnego z dnia {protocolDate} r.
                </p>
              </div>

              {/* Section 1: Parties */}
              <div className="space-y-2">
                <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200">
                  1. Dane Stron i Przedmiotu Najmu
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                  <div>
                    <strong className="block text-slate-700">Wynajmujący (Zdający):</strong>
                    <p className="font-semibold">{landlordName}</p>
                    <p className="text-slate-600">{landlordId}</p>
                  </div>
                  <div>
                    <strong className="block text-slate-700">Najemca (Odbierający):</strong>
                    <p className="font-semibold">{tenantName}</p>
                    <p className="text-slate-600">{tenantId}</p>
                  </div>
                </div>
                <div className="pt-1 text-[11px]">
                  <strong className="text-slate-700">Adres przekazywanego lokalu:</strong>{" "}
                  <span className="font-semibold">{protocolAddress}</span>
                </div>
              </div>

              {/* Section 2: Meter Readings */}
              <div className="space-y-2">
                <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200">
                  2. Stany Liczników Mediów na Dzień Przekazania ({protocolDate})
                </h2>
                <table className="w-full border-collapse border border-slate-300 text-[11px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="border border-slate-300 p-2 text-left">Medium</th>
                      <th className="border border-slate-300 p-2 text-left">Stan licznika / Wskazanie</th>
                      <th className="border border-slate-300 p-2 text-left">Uwagi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 p-2 font-medium">Energia elektryczna</td>
                      <td className="border border-slate-300 p-2 font-mono font-bold">{electricityReading}</td>
                      <td className="border border-slate-300 p-2 text-slate-500">Taryfa G11</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 font-medium">Woda zimna</td>
                      <td className="border border-slate-300 p-2 font-mono font-bold">{coldWaterReading}</td>
                      <td className="border border-slate-300 p-2 text-slate-500">Licznik w szachcie łazienki</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 font-medium">Woda ciepła</td>
                      <td className="border border-slate-300 p-2 font-mono font-bold">{hotWaterReading}</td>
                      <td className="border border-slate-300 p-2 text-slate-500">Licznik w szachcie łazienki</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 font-medium">Centralne ogrzewanie (C.O.)</td>
                      <td className="border border-slate-300 p-2 font-mono font-bold">{heatingReading}</td>
                      <td className="border border-slate-300 p-2 text-slate-500">Ciepłomierz na korytarzu</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Section 3: Keys */}
              <div className="space-y-2">
                <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200">
                  3. Przekazane Klucze i Dostępy
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Klucze wejściowe:</span>
                    <strong className="text-slate-900">{keyCountGerda} komplety</strong>
                  </div>
                  <div className="p-2 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Skrzynka pocztowa:</span>
                    <strong className="text-slate-900">{keyCountMailbox} szt.</strong>
                  </div>
                  <div className="p-2 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Pastylki do klatki:</span>
                    <strong className="text-slate-900">{keyCountFob} szt.</strong>
                  </div>
                  <div className="p-2 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Pilot do garażu:</span>
                    <strong className="text-slate-900">{keyCountRemote} szt.</strong>
                  </div>
                </div>
              </div>

              {/* Section 4: Itemized Inventory List */}
              <div className="space-y-2">
                <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200">
                  4. Spis Wyposażenia, Mebli i Sprzętu AGD / RTV ({warsawItems.length} pozycji)
                </h2>
                <table className="w-full border-collapse border border-slate-300 text-[10px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="border border-slate-300 p-1.5 text-center w-8">Lp.</th>
                      <th className="border border-slate-300 p-1.5 text-left">Pomieszczenie</th>
                      <th className="border border-slate-300 p-1.5 text-left">Nazwa wyposażenia / Model</th>
                      <th className="border border-slate-300 p-1.5 text-center w-12">Ilość</th>
                      <th className="border border-slate-300 p-1.5 text-left w-24">Stan techniczny</th>
                      <th className="border border-slate-300 p-1.5 text-left">Uwagi / Numery seryjne</th>
                    </tr>
                  </thead>
                  <tbody>
                    {warsawItems.map((item, idx) => {
                      const conditionLabel = getConditionBadgeConfig(item.condition).label;
                      return (
                        <tr key={item.id || idx}>
                          <td className="border border-slate-300 p-1.5 text-center font-mono">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 p-1.5 font-semibold text-slate-700">
                            {item.room}
                          </td>
                          <td className="border border-slate-300 p-1.5 font-medium text-slate-900">
                            {item.itemName}
                          </td>
                          <td className="border border-slate-300 p-1.5 text-center font-mono">
                            {item.quantity || 1}
                          </td>
                          <td className="border border-slate-300 p-1.5 font-semibold">
                            {conditionLabel}
                          </td>
                          <td className="border border-slate-300 p-1.5 text-slate-600">
                            {item.notes || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Section 5: Declarations & Notes */}
              <div className="space-y-2">
                <h2 className="font-bold uppercase text-[11px] bg-slate-100 p-1.5 rounded border border-slate-200">
                  5. Oświadczenia i Uwagi Końcowe
                </h2>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  {protocolNotes}
                </p>
                <p className="text-[10px] text-slate-500 italic mt-1">
                  Protokół sporządzono w dwóch jednobrzmiących egzemplarzach, po jednym dla każdej ze Stron.
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-8 grid grid-cols-2 gap-12 text-center text-[11px]">
                <div>
                  <div className="border-b border-slate-400 pb-1 mb-1 font-semibold text-slate-700">
                    {landlordName}
                  </div>
                  <span className="text-slate-500 text-[10px]">WYNAJMUJĄCY (Zdający)</span>
                </div>
                <div>
                  <div className="border-b border-slate-400 pb-1 mb-1 font-semibold text-slate-700">
                    {tenantName}
                  </div>
                  <span className="text-slate-500 text-[10px]">NAJEMCA (Odbierający)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
