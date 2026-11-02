"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ViewMode, HousingFiltersState } from "./types";
import { PROPERTY_STATUSES, propertyStatusLabel } from "./housing_copy";
import {
  Search,
  X,
  Filter,
  LayoutGrid,
  Columns3,
  Table as TableIcon,
  RotateCcw,
} from "lucide-react";

interface HousingFiltersProps {
  filters: HousingFiltersState;
  onFilterChange: <K extends keyof HousingFiltersState>(key: K, value: HousingFiltersState[K]) => void;
  onResetFilters: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  totalCount: number;
  filteredCount: number;
  statusCounts?: Record<string, number>;
}

export function HousingFilters({
  filters,
  onFilterChange,
  onResetFilters,
  viewMode,
  onViewModeChange,
  totalCount,
  filteredCount,
  statusCounts = {},
}: HousingFiltersProps) {
  const { t } = useLanguage();

  const statuses = [
    { key: "all", label: t.housing.statusAll, count: totalCount },
    ...PROPERTY_STATUSES.map((key) => ({ key, label: propertyStatusLabel(key, t.housing), count: statusCounts[key] ?? 0 })),
  ];

  const views: { mode: ViewMode; label: string; icon: typeof Columns3 }[] = [
    { mode: "kanban", label: t.housing.viewBoard, icon: Columns3 },
    { mode: "grid", label: t.housing.viewCards, icon: LayoutGrid },
    { mode: "table", label: t.housing.viewTable, icon: TableIcon },
  ];

  const partners = [
    { key: "all", label: t.housing.everyone },
    { key: "Patryk", label: "👤 Patryk" },
    { key: "Marlena", label: "👩 Marlena" },
    { key: "Both", label: `👥 ${t.common.jointBoth}` },
  ];

  const hasActiveFilters =
    Boolean(filters.searchQuery) ||
    filters.status !== "all" ||
    filters.partner !== "all" ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.minBedrooms !== undefined ||
    filters.minSqm !== undefined ||
    Boolean(filters.selectedNeighborhood);

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onFilterChange("searchQuery", e.target.value)}
            placeholder={t.housing.searchPlaceholder}
            aria-label={t.housing.searchLabel}
            className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-2xl pl-10 pr-9 py-2 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500 shadow-inner"
          />
          {filters.searchQuery && (
            <button
              onClick={() => onFilterChange("searchQuery", "")}
              className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-600 cursor-pointer"
              title={t.housing.clearSearch}
              aria-label={t.housing.clearSearch}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 justify-between sm:justify-end">
          <span className="text-xs text-stone-500 font-mono">
            {t.housing.shownCount.replace("{shown}", String(filteredCount)).replace("{total}", String(totalCount))}
          </span>

          <div role="group" aria-label={t.housing.viewLabel} className="flex items-center bg-stone-100 border border-stone-200 rounded-2xl p-1 gap-1">
            {views.map(({ mode, label, icon: Icon }) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                aria-pressed={viewMode === mode}
                aria-label={label}
                className={`min-h-[44px] min-w-[44px] justify-center px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === mode
                    ? "bg-stone-900 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
                title={label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <span className="text-stone-400 font-serif italic text-xs mr-1 hidden sm:inline flex-shrink-0">
          <Filter className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
          {t.housing.statusLabel}:
        </span>
        {statuses.map((s) => {
          const isActive = filters.status === s.key;
          return (
            <button
              key={s.key}
              onClick={() => onFilterChange("status", s.key)}
              aria-pressed={isActive}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 min-h-[44px] ${
                isActive
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <span>{s.label}</span>
              {s.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    isActive ? "bg-stone-700 text-amber-300" : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {s.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-stone-500 font-medium">{t.housing.addedBy}:</span>
          {partners.map((p) => {
            const isActive = filters.partner === p.key;
            return (
              <button
                key={p.key}
                onClick={() => onFilterChange("partner", p.key)}
                aria-pressed={isActive}
                className={`min-h-[44px] px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-amber-100 text-amber-950 border border-amber-300 font-bold"
                    : "bg-stone-50 text-stone-600 border border-stone-200 hover:bg-stone-100"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label className="min-h-[44px] flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-stone-500">{t.housing.maxRent}:</span>
            <input
              type="number"
              step="100"
              placeholder={t.housing.maxRentPlaceholder}
              value={filters.maxPrice ?? ""}
              onChange={(e) => onFilterChange("maxPrice", e.target.value ? Number(e.target.value) : undefined)}
              className="w-24 min-h-[44px] bg-transparent font-mono font-bold text-stone-800 text-xs focus:outline-none"
            />
          </label>

          <label className="min-h-[44px] flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-stone-500">{t.housing.roomsLabel}:</span>
            <select
              value={filters.minBedrooms ?? ""}
              onChange={(e) => onFilterChange("minBedrooms", e.target.value ? Number(e.target.value) : undefined)}
              className="min-h-[44px] min-w-[44px] bg-transparent font-semibold text-stone-800 text-xs focus:outline-none cursor-pointer"
            >
              <option value="">{t.housing.anyBedrooms}</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
            </select>
          </label>

          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="min-h-[44px] flex items-center gap-1 px-3 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-stone-500" />
              {t.housing.clearFilters}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
