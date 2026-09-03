"use client";

import React, { useState, useEffect, useTransition } from "react";
import { WarsawApartmentItem } from "@/db/schema";
import {
  calculateInventorySummary,
  groupItemsByRoom,
  getConditionBadgeConfig,
  generateHandoverProtocolText,
  getDefaultHandoverMeters,
  getDefaultHandoverKeys,
  UtilityMeterItem,
  HandoverKeyItem,
  HandoverProtocolDetails,
  WARSAW_ROOMS,
  WARSAW_ITEM_CATEGORIES,
  WARSAW_ITEM_CONDITIONS,
  WarsawRoom,
  WarsawItemCondition,
} from "@/lib/calculators/warsaw_inventory";
import { ProtokolZdawczoOdbiorczyPrintView } from "@/components/handover/ProtokolZdawczoOdbiorczyPrintView";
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
  X,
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
  const [protocolType, setProtocolType] = useState<"handover_to_tenant" | "return_from_tenant">("handover_to_tenant");
  const [protocolTab, setProtocolTab] = useState<"preview" | "config">("preview");
  const [protocolAddress, setProtocolAddress] = useState(
    "ul. Mokotowska 45 m. 12, 00-542 Warszawa"
  );
  const [protocolDate, setProtocolDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [landlordName, setLandlordName] = useState("Patryk Wieczorek & Marlena");
  const [landlordId, setLandlordId] = useState("PESEL: 90010199999");
  const [landlordPhone, setLandlordPhone] = useState("+48 600 000 000");
  const [tenantName, setTenantName] = useState("Marek Nowicki");
  const [tenantId, setTenantId] = useState("PESEL: 93081512345 / DO: CBA 987654");
  const [tenantPhone, setTenantPhone] = useState("+48 500 111 222");

  const [meters, setMeters] = useState<UtilityMeterItem[]>(getDefaultHandoverMeters());
  const [keys, setKeys] = useState<HandoverKeyItem[]>(getDefaultHandoverKeys());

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

  const handleMeterChange = (id: string, field: keyof UtilityMeterItem, value: string) => {
    setMeters((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleKeyQuantityChange = (id: string, qty: number) => {
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, quantity: Math.max(0, qty) } : k))
    );
  };

  const protocolDetails: HandoverProtocolDetails = {
    protocolType,
    propertyAddress: protocolAddress,
    handoverDate: protocolDate,
    landlordName,
    landlordId,
    landlordPhone,
    tenantName,
    tenantId,
    tenantPhone,
    meters,
    keys,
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
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-terracotta-600" /> Add Warsaw Apartment Item
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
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
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> Edit Warsaw Apartment Item
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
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
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProtocolModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-7 shadow-2xl space-y-5 my-4 print:border-none print:shadow-none print:bg-white print:text-black print:p-0 print:m-0">
            {/* Modal Controls (Hidden in Print) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-terracotta-600" />
                <div>
                  <h3 className="text-sm font-serif font-bold text-stone-900">
                    Protokół Zdawczo-Odbiorczy Lokalu Mieszkalnego
                  </h3>
                  <p className="text-[11px] text-stone-500 font-mono">
                    Oficjalny polski protokół wydania / zwrotu lokalu z licznikami mediów i spisem wyposażenia
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Tab Switcher */}
                <div className="bg-stone-100 p-1 rounded-xl flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setProtocolTab("preview")}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all cursor-pointer ${
                      protocolTab === "preview"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    📄 Podgląd A4 / Drukuj
                  </button>
                  <button
                    type="button"
                    onClick={() => setProtocolTab("config")}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all cursor-pointer ${
                      protocolTab === "config"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    ⚙️ Edycja Danych i Liczników
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyProtocol}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                >
                  {copiedProtocol ? (
                    <Check className="w-3.5 h-3.5 text-sage-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedProtocol ? "Copied!" : "Kopiuj MD"}
                </button>

                <button
                  type="button"
                  onClick={handlePrintProtocol}
                  className="bg-terracotta-600 hover:bg-terracotta-700 text-white px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                >
                  <Printer className="w-4 h-4" /> Drukuj / PDF (Ctrl+P)
                </button>

                <button
                  type="button"
                  onClick={() => setIsProtocolModalOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                  aria-label="Close modal"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Protocol Configuration Tab (Hidden in Print) */}
            {protocolTab === "config" && (
              <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs print:hidden shadow-inner animate-in fade-in duration-150">
                <div className="flex justify-between items-center border-b border-stone-200 pb-2">
                  <span className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm">
                    <Edit2 className="w-4 h-4 text-terracotta-600" /> Parametry Protokołu i Stany Liczników
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="text-stone-600 font-semibold">Tryb protokołu:</label>
                    <select
                      value={protocolType}
                      onChange={(e) => setProtocolType(e.target.value as any)}
                      className="bg-white border border-stone-300 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-semibold"
                    >
                      <option value="handover_to_tenant">Wydanie lokalu Najemcy</option>
                      <option value="return_from_tenant">Zwrot / Odbiór od Najemcy</option>
                    </select>
                  </div>
                </div>

                {/* Parties & Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-stone-600 block mb-1 font-medium">Data sporządzenia</label>
                    <input
                      type="date"
                      value={protocolDate}
                      onChange={(e) => setProtocolDate(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 shadow-2xs font-mono min-h-[40px]"
                    />
                  </div>
                  <div>
                    <label className="text-stone-600 block mb-1 font-medium">Adres lokalu</label>
                    <input
                      type="text"
                      value={protocolAddress}
                      onChange={(e) => setProtocolAddress(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 shadow-2xs min-h-[40px]"
                    />
                  </div>
                  <div>
                    <label className="text-stone-600 block mb-1 font-medium">Najemca (Imię i nazwisko)</label>
                    <input
                      type="text"
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 shadow-2xs min-h-[40px]"
                    />
                  </div>
                  <div>
                    <label className="text-stone-600 block mb-1 font-medium">PESEL / Nr dowodu Najemcy</label>
                    <input
                      type="text"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-2 text-stone-900 shadow-2xs min-h-[40px]"
                    />
                  </div>
                </div>

                {/* Structured Utility Meters Editor */}
                <div className="space-y-2 pt-2 border-t border-stone-200">
                  <div className="font-bold text-stone-800 text-xs flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-600" /> Stany Liczników Mediów (Numery i Odczyty)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {meters.map((meter) => (
                      <div
                        key={meter.id}
                        className="p-3 bg-white rounded-xl border border-stone-200 space-y-2 shadow-2xs"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-stone-900">{meter.namePl}</span>
                          <span className="text-[11px] font-mono text-stone-500">{meter.unit}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-stone-500 block font-mono">Stan Licznika</label>
                            <input
                              type="text"
                              value={meter.initialReading}
                              onChange={(e) => handleMeterChange(meter.id, "initialReading", e.target.value)}
                              className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-stone-900"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-stone-500 block font-mono">Nr Licznika</label>
                            <input
                              type="text"
                              value={meter.meterNumber}
                              onChange={(e) => handleMeterChange(meter.id, "meterNumber", e.target.value)}
                              className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs font-mono text-stone-700"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Handed Over Keys Editor */}
                <div className="space-y-2 pt-2 border-t border-stone-200">
                  <div className="font-bold text-stone-800 text-xs flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-sky-600" /> Przekazywane Klucze i Piloty
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {keys.map((k) => (
                      <div key={k.id} className="p-2.5 bg-white rounded-xl border border-stone-200 text-center shadow-2xs">
                        <label className="text-[11px] font-semibold text-stone-800 block truncate mb-1">
                          {k.namePl}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={k.quantity}
                          onChange={(e) => handleKeyQuantityChange(k.id, parseInt(e.target.value) || 0)}
                          className="w-16 mx-auto text-center bg-stone-50 border border-stone-200 rounded-lg py-1 text-xs font-bold font-mono"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="pt-2 border-t border-stone-200">
                  <label className="text-stone-700 font-semibold block mb-1">
                    Uwagi dodatkowe do protokołu (Stan lokalu, ustalenia ze zdającym)
                  </label>
                  <textarea
                    rows={2}
                    value={protocolNotes}
                    onChange={(e) => setProtocolNotes(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                  />
                </div>
              </div>
            )}

            {/* High-Fidelity A4 Printable Document Sheet */}
            <div className={`${protocolTab === "config" ? "hidden print:block" : "block"}`}>
              <ProtokolZdawczoOdbiorczyPrintView
                details={protocolDetails}
                items={warsawItems}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
