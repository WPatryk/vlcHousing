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
import { useLanguage } from "@/lib/i18n/LanguageContext";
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
  const { t, language } = useLanguage();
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
    const msg = language === "pl" ? `Czy na pewno chcesz usunąć ${selectedItemIds.length} wybranych pozycji z inwentarza w Warszawie?` : `Are you sure you want to delete ${selectedItemIds.length} selected items from Warsaw inventory?`;
    if (confirm(msg)) {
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
    const msg = language === "pl" ? `Czy na pewno chcesz usunąć "${name}" ze spisu wyposażenia?` : `Are you sure you want to remove "${name}" from Warsaw inventory?`;
    if (confirm(msg)) {
      startTransition(async () => {
        await deleteWarsawInventoryItemAction(id);
        setSelectedItemIds((prev) => prev.filter((i) => i !== id));
      });
    }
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
              {t.warsawHandover.workspaceTitle}
            </h2>
            <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Tenant Handover Protocol
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            {t.warsawHandover.workspaceSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsProtocolModalOpen(true)}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-sage-700" /> {t.warsawHandover.generateProtocolBtn}
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> {t.warsawHandover.addItemBtn}
          </button>
        </div>
      </div>

      {/* Top KPI Metrics (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Items */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              {t.warsawHandover.summaryTitle}
            </span>
            <Boxes className="w-4 h-4 text-stone-400" />
          </div>
          <div className="text-2xl font-serif font-bold text-stone-900 mt-2 mb-1">
            {summary.totalItems} {language === "pl" ? "pozycji" : "Items"}
          </div>
          <div className="text-xs text-stone-600">
            {summary.essentialCount} {language === "pl" ? "kluczowych" : "Essential Fixtures"} • {summary.nonEssentialCount} {language === "pl" ? "ruchomości" : "Furnishings"}
          </div>
        </div>

        {/* Card 2: Essential Fixtures */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              {language === "pl" ? "Kluczowe Elementy Protokołu" : "Essential Handover Fixtures"}
            </span>
            <ShieldCheck className="w-4 h-4 text-sage-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-sage-700 mt-2 mb-1">
            {summary.essentialCount} {language === "pl" ? "urządzeń/stałych" : "Fixtures"}
          </div>
          <div className="text-xs text-stone-500">
            {language === "pl" ? "Sprzęt AGD i zabudowa" : "Key appliances & built-in fixtures"}
          </div>
        </div>

        {/* Card 3: Condition Health */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              {language === "pl" ? "Stan Techniczny i Zużycie" : "Asset Condition Status"}
            </span>
            <CheckSquare className="w-4 h-4 text-sky-600" />
          </div>
          <div className="flex items-center gap-1.5 mt-2 mb-1 flex-wrap">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sage-100 text-sage-800 border border-sage-200">
              {summary.conditions.brand_new} Nowe
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              {summary.conditions.good} Dobre
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
              {summary.conditions.fair} Średnie
            </span>
            {summary.conditions.needs_repair > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                {summary.conditions.needs_repair} Naprawa
              </span>
            )}
          </div>
          <div className="text-[11px] text-stone-500 mt-1 font-mono">
            {language === "pl" ? "Wskaźnik Gotowości:" : "Health Index:"} {summary.totalItems > 0 ? Math.round(((summary.conditions.brand_new + summary.conditions.good) / summary.totalItems) * 100) : 100}%
          </div>
        </div>

        {/* Card 4: Handover Readiness */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              {language === "pl" ? "Status Protokołu" : "Handover Protocol Status"}
            </span>
            <Key className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-amber-700 mt-2 mb-1">
            {language === "pl" ? "Gotowy do Podpisu" : "Ready to Sign"}
          </div>
          <div className="text-xs text-stone-600">
            {language === "pl" ? "Liczniki i klucze skonfigurowane" : "Meters & Key counts documented"}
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
                {group.items.length} {language === "pl" ? "szt." : "items"}
              </div>
              <div className={`text-[10px] mt-0.5 ${isSelected ? "text-stone-400" : "text-stone-500"}`}>
                {group.essentialCount} {language === "pl" ? "kluczowych" : "essential"}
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
              <option value="all">{t.warsawHandover.allRooms} ({warsawItems.length})</option>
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
            <option value="all">{t.warsawHandover.allConditions}</option>
            <option value="brand_new">{t.warsawHandover.conditionNew}</option>
            <option value="good">{t.warsawHandover.conditionGood}</option>
            <option value="fair">{t.warsawHandover.conditionUsed}</option>
            <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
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
              {language === "pl" ? "Wyczyść Filtry" : "Reset Filters"}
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
            placeholder={t.warsawHandover.searchPlaceholder}
            className="w-full bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Main Inventory Items Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-terracotta-600" />
            {language === "pl" ? `Spis Wyposażenia Mieszkania (${filteredItems.length} pozycji)` : `Warsaw Apartment Inventory Checklist (${filteredItems.length} items)`}
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-stone-500 font-mono">
              {language === "pl" ? "Widok" : "Showing"} <strong className="text-stone-900">{filteredItems.length}</strong> {language === "pl" ? "z" : "of"}{" "}
              <strong className="text-stone-700">{warsawItems.length}</strong> {language === "pl" ? "pozycji" : "total items"}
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
              <span>{language === "pl" ? "zaznaczonych pozycji" : "items selected for bulk action"}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedItemIds([])}
                className="text-xs text-stone-600 hover:text-stone-900 px-3 py-1 rounded-full bg-white border border-stone-200 cursor-pointer shadow-2xs"
              >
                {language === "pl" ? "Odznacz Wszystko" : "Clear Selection"}
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={isPending}
                className="text-xs font-semibold text-red-800 px-3 py-1 rounded-full bg-red-100 hover:bg-red-200 border border-red-200 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" /> {t.warsawHandover.deleteSelected.replace("{count}", selectedItemIds.length.toString())}
              </button>
            </div>
          </div>
        )}

        {filteredItems.length === 0 ? (
          <div className="text-center py-12 text-stone-500 text-xs">
            {t.warsawHandover.emptyInventory}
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
                      title={isAllFilteredSelected ? (language === "pl" ? "Odznacz wszystko" : "Deselect all") : (language === "pl" ? "Zaznacz wszystko" : "Select all")}
                    />
                  </th>
                  <th className="py-2.5 px-3">{t.warsawHandover.itemName}</th>
                  <th className="py-2.5 px-3">{t.warsawHandover.room}</th>
                  <th className="py-2.5 px-3">{t.warsawHandover.category}</th>
                  <th className="py-2.5 px-3 text-center">{t.warsawHandover.quantity}</th>
                  <th className="py-2.5 px-3">{t.warsawHandover.condition}</th>
                  <th className="py-2.5 px-3">{t.warsawHandover.serialNumber}</th>
                  <th className="py-2.5 px-3 text-right">{t.common.actions}</th>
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
                              title={language === "pl" ? "Kluczowy element protokołu" : "Essential item for handover"}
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
                          <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                          <option value="good">{t.warsawHandover.conditionGood}</option>
                          <option value="fair">{t.warsawHandover.conditionUsed}</option>
                          <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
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
                            title={t.common.edit}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id, item.itemName)}
                            disabled={isPending}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 p-2 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
                            title={t.common.delete}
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
                <Building2 className="w-4 h-4 text-terracotta-600" /> {t.warsawHandover.addItemBtn}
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
                  {t.warsawHandover.itemName} *
                </label>
                <input
                  name="itemName"
                  required
                  placeholder={language === "pl" ? "np. Zmywarka BOSCH SilencePlus 60cm" : "e.g. BOSCH Dishwasher SilencePlus 60cm"}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.room} *</label>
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
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.category}</label>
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
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.quantity}</label>
                  <input
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.condition}</label>
                  <select
                    name="condition"
                    defaultValue="good"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                    <option value="good">{t.warsawHandover.conditionGood}</option>
                    <option value="fair">{t.warsawHandover.conditionUsed}</option>
                    <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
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
                  <span>{language === "pl" ? "Element kluczowy protokołu zdawczo-odbiorczego" : "Essential Item for Handover Protocol (*Element kluczowy protokołu*)"}</span>
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {t.warsawHandover.serialNumber} / {t.common.notes}
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder={language === "pl" ? "np. SN: BOSCH-2023-8812, karta gwarancyjna w szufladzie..." : "e.g. SN: BOSCH-2023-8812, warranty card in kitchen drawer..."}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs"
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
                <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({editingItem.itemName})
              </h3>
              <button
                onClick={() => setEditingItem(null)}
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
                  {t.warsawHandover.itemName} *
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
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.room} *</label>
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
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.category}</label>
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
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.quantity}</label>
                  <input
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={editingItem.quantity || 1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.warsawHandover.condition}</label>
                  <select
                    name="condition"
                    defaultValue={editingItem.condition || "good"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                    <option value="good">{t.warsawHandover.conditionGood}</option>
                    <option value="fair">{t.warsawHandover.conditionUsed}</option>
                    <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-stone-700 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isEssential"
                    defaultChecked={editingItem.isEssential ?? false}
                    className="rounded border-stone-300 accent-terracotta-600"
                  />
                  <span>{language === "pl" ? "Element kluczowy protokołu zdawczo-odbiorczego" : "Essential Item for Handover Protocol (*Element kluczowy protokołu*)"}</span>
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {t.warsawHandover.serialNumber} / {t.common.notes}
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingItem.notes || ""}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs"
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

      {/* Handover Protocol Modal (*Protokół zdawczo-odbiorczy*) */}
      {isProtocolModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProtocolModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150 print:p-0 print:bg-white print:static"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-7 shadow-2xl space-y-4 my-4 max-h-[92vh] overflow-y-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-h-none">
            {/* Modal Top Bar (Hidden on Print) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-bold text-stone-900">
                    {t.warsawHandover.protocolModalTitle}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {t.warsawHandover.protocolModalSub}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-stone-100 p-1 rounded-xl flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setProtocolTab("preview")}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                      protocolTab === "preview"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t.warsawHandover.tabPreview}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProtocolTab("config")}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                      protocolTab === "config"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t.warsawHandover.tabConfig}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyProtocol}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                >
                  {copiedProtocol ? <Check className="w-3.5 h-3.5 text-sage-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedProtocol ? t.common.copied : t.warsawHandover.copyProtocolText}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-amber-800 hover:bg-amber-900 text-white px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                >
                  <Printer className="w-4 h-4" /> {t.warsawHandover.printProtocol}
                </button>

                <button
                  type="button"
                  onClick={() => setIsProtocolModalOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                  aria-label={t.common.close}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Tab 1: Configuration Form (Hidden in Print) */}
            {protocolTab === "config" && (
              <div className="space-y-4 bg-stone-50 p-5 rounded-2xl border border-stone-200 text-xs print:hidden shadow-inner animate-in fade-in duration-150">
                <div className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm border-b border-stone-200 pb-2">
                  <Edit2 className="w-4 h-4 text-amber-800" /> {language === "pl" ? "Konfiguracja Stron Umowy, Liczników i Kluczy" : "Parties & Handover Data Configuration"}
                </div>

                {/* Handover Type & Property Address */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-stone-700 font-semibold mb-1">
                      {language === "pl" ? "Typ Protokołu" : "Protocol Type"}
                    </label>
                    <select
                      value={protocolType}
                      onChange={(e) => setProtocolType(e.target.value as any)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs font-medium"
                    >
                      <option value="handover_to_tenant">
                        {language === "pl" ? "Przekazanie Najemcy (Start najmu)" : "Handover to Tenant (Start of Lease)"}
                      </option>
                      <option value="return_from_tenant">
                        {language === "pl" ? "Odbiór od Najemcy (Koniec najmu)" : "Return from Tenant (End of Lease)"}
                      </option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-stone-700 font-semibold mb-1">
                      {language === "pl" ? "Adres Lokalu w Warszawie" : "Property Address (Warsaw)"}
                    </label>
                    <input
                      type="text"
                      value={protocolAddress}
                      onChange={(e) => setProtocolAddress(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs"
                    />
                  </div>
                </div>

                {/* Parties Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
                  {/* Landlord */}
                  <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-2 shadow-2xs">
                    <div className="font-bold text-stone-900">{t.warsawHandover.landlordDetails}</div>
                    <div>
                      <label className="text-[11px] text-stone-600 block mb-0.5">{language === "pl" ? "Imię i Nazwisko" : "Name"}</label>
                      <input
                        type="text"
                        value={landlordName}
                        onChange={(e) => setLandlordName(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-stone-600 block mb-0.5">PESEL / DO</label>
                        <input
                          type="text"
                          value={landlordId}
                          onChange={(e) => setLandlordId(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-stone-600 block mb-0.5">{language === "pl" ? "Telefon" : "Phone"}</label>
                        <input
                          type="text"
                          value={landlordPhone}
                          onChange={(e) => setLandlordPhone(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tenant */}
                  <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-2 shadow-2xs">
                    <div className="font-bold text-stone-900">{t.warsawHandover.tenantDetails}</div>
                    <div>
                      <label className="text-[11px] text-stone-600 block mb-0.5">{language === "pl" ? "Imię i Nazwisko Najemcy" : "Tenant Name"}</label>
                      <input
                        type="text"
                        value={tenantName}
                        onChange={(e) => setTenantName(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-stone-600 block mb-0.5">PESEL / Nr Dowodu</label>
                        <input
                          type="text"
                          value={tenantId}
                          onChange={(e) => setTenantId(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-stone-600 block mb-0.5">{language === "pl" ? "Telefon" : "Phone"}</label>
                        <input
                          type="text"
                          value={tenantPhone}
                          onChange={(e) => setTenantPhone(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: High-Fidelity Printable Document Sheet */}
            <div className={`${protocolTab !== "preview" ? "hidden print:block" : "block"}`}>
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
