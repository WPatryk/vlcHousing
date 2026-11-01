"use client";

import { handoverLabel } from "@/lib/i18n/handover_labels";
import React, { useState } from "react";
import { WarsawApartmentItem } from "@/db/schema";
import { WARSAW_ROOMS, getConditionBadgeConfig } from "@/lib/calculators/warsaw_inventory";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Building2, Filter, Search, Trash2, Pencil } from "lucide-react";

export interface HandoverRoomInventoryProps {
  items: WarsawApartmentItem[];
  selectedRoomFilter: string;
  onSelectRoomFilter: (room: string) => void;
  onEditItem: (item: WarsawApartmentItem) => void;
  onDeleteItem: (id: number, name: string) => void;
  onBulkDelete: (ids: number[]) => void;
  onConditionChange: (id: number, condition: string) => void;
  isPending?: boolean;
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

export function HandoverRoomInventory({
  items,
  selectedRoomFilter,
  onSelectRoomFilter,
  onEditItem,
  onDeleteItem,
  onBulkDelete,
  onConditionChange,
  isPending = false,
}: HandoverRoomInventoryProps) {
  const { t, language } = useLanguage();
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);

  const filteredItems = items.filter((item) => {
    if (selectedRoomFilter !== "all" && item.room !== selectedRoomFilter) return false;
    if (conditionFilter !== "all" && item.condition !== conditionFilter) return false;
    return matchesSearch(item, searchQuery);
  });

  const handleToggleSelect = (id: number) => {
    setSelectedItemIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const isAllSelected = filteredItems.length > 0 && filteredItems.every((item) => selectedItemIds.includes(item.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const ids = new Set(filteredItems.map((i) => i.id));
      setSelectedItemIds((prev) => prev.filter((id) => !ids.has(id)));
    } else {
      setSelectedItemIds(Array.from(new Set([...selectedItemIds, ...filteredItems.map((i) => i.id)])));
    }
  };

  const handleBulkDelete = () => {
    if (selectedItemIds.length === 0) return;
    const msg = t.handoverUI.bulkConfirm.replace("{count}", selectedItemIds.length.toLocaleString(language));
    if (confirm(msg)) {
      onBulkDelete(selectedItemIds);
      setSelectedItemIds([]);
    }
  };

  const handleDeleteItem = (id: number, name: string) => {
    const msg = language === "pl" ? `Usunąć "${name}" ze spisu?` : `Remove "${name}" from inventory?`;
    if (confirm(msg)) {
      onDeleteItem(id, name);
      setSelectedItemIds((prev) => prev.filter((i) => i !== id));
    }
  };

  const hasActiveFilters = selectedRoomFilter !== "all" || conditionFilter !== "all" || searchQuery !== "";

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <select
              aria-label={t.warsawHandover.filterRoom}
              value={selectedRoomFilter}
              onChange={(e) => onSelectRoomFilter(e.target.value)}
              className="min-h-[44px] bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
            >
              <option value="all">{t.warsawHandover.allRooms} ({items.length})</option>
              {WARSAW_ROOMS.map((r) => (
                <option key={r} value={r}>{handoverLabel(r, t)} ({items.filter((i) => i.room === r).length})</option>
              ))}
            </select>
          </div>

          <select
            aria-label={t.warsawHandover.filterCondition}
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="min-h-[44px] bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer shadow-2xs"
          >
            <option value="all">{t.warsawHandover.allConditions}</option>
            <option value="brand_new">{t.warsawHandover.conditionNew}</option>
            <option value="good">{t.warsawHandover.conditionGood}</option>
            <option value="fair">{t.warsawHandover.conditionUsed}</option>
            <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={() => { onSelectRoomFilter("all"); setConditionFilter("all"); setSearchQuery(""); }}
              className="min-h-[44px] text-[11px] text-terracotta-700 hover:text-terracotta-900 underline cursor-pointer"
            >
              {t.handoverUI.reset}
            </button>
          )}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t.warsawHandover.searchPlaceholder}
            placeholder={t.warsawHandover.searchPlaceholder}
            className="min-h-[44px] w-full bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-terracotta-600" />
            {t.handoverUI.inventory} ({filteredItems.length.toLocaleString(language)})
          </h3>
          <span className="text-xs text-stone-500 font-mono">
            {t.handoverUI.shown} <strong className="text-stone-900">{filteredItems.length}</strong> / <strong className="text-stone-700">{items.length}</strong>
          </span>
        </div>

        {selectedItemIds.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <span className="bg-amber-600 text-white font-bold px-2 py-0.5 rounded-full text-[11px] font-mono">{selectedItemIds.length}</span>
              <span>{t.handoverUI.selected}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setSelectedItemIds([])} className="min-h-[44px] text-xs text-stone-600 hover:text-stone-900 px-3 py-1 rounded-full bg-white border border-stone-200 cursor-pointer shadow-2xs">
                {t.handoverUI.clear}
              </button>
              <button onClick={handleBulkDelete} disabled={isPending} className="text-xs font-semibold text-red-800 px-3 py-1 rounded-full bg-red-100 hover:bg-red-200 border border-red-200 flex items-center gap-1.5 shadow-2xs cursor-pointer min-h-[44px]">
                <Trash2 className="w-3.5 h-3.5 text-red-600" /> {t.warsawHandover.deleteSelected.replace("{count}", selectedItemIds.length.toString())}
              </button>
            </div>
          </div>
        )}

        {filteredItems.length === 0 ? (
          <div className="text-center py-12 text-stone-500 text-xs">{t.warsawHandover.emptyInventory}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3 w-8">
                    <input type="checkbox" aria-label={t.handoverUI.selectAll} checked={isAllSelected} onChange={handleToggleSelectAll} className="w-[44px] h-[44px] rounded border-stone-300 accent-terracotta-600 cursor-pointer" />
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
                    <tr key={item.id} className={`transition-colors ${isSelected ? "bg-amber-50/60" : "hover:bg-amber-50/30"}`}>
                      <td className="py-3 px-3 w-8">
                        <input type="checkbox" aria-label={t.handoverUI.selectItem.replace("{name}", () => item.itemName)} checked={isSelected} onChange={() => handleToggleSelect(item.id)} className="w-[44px] h-[44px] rounded border-stone-300 accent-terracotta-600 cursor-pointer" />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-stone-900 flex items-center gap-1.5">
                          {item.itemName}
                          {item.isEssential && <span title={t.handoverUI.essential} className="text-amber-600 text-xs">★</span>}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[11px] font-medium">{handoverLabel(item.room, t)}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-stone-500">{handoverLabel(item.category || "Other", t)}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-center font-mono font-bold text-stone-900">{(item.quantity || 1).toLocaleString(language)}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`${t.warsawHandover.condition}: ${item.itemName}`}
                          value={item.condition || "good"}
                          onChange={(e) => onConditionChange(item.id, e.target.value)}
                          disabled={isPending}
                          className={`text-[11px] font-semibold rounded-full px-2.5 py-1 min-h-[44px] border cursor-pointer ${badge.badgeColor}`}
                        >
                          <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                          <option value="good">{t.warsawHandover.conditionGood}</option>
                          <option value="fair">{t.warsawHandover.conditionUsed}</option>
                          <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-stone-500 text-[11px] max-w-xs truncate">{item.notes || "—"}</td>
                      <td className="py-2 px-2 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => onEditItem(item)} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-800 p-2 rounded-xl hover:bg-stone-100 cursor-pointer" title={t.common.edit}>
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteItem(item.id, item.itemName)} disabled={isPending} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 p-2 rounded-xl hover:bg-red-50 cursor-pointer" title={t.common.delete}>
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
    </div>
  );
}
