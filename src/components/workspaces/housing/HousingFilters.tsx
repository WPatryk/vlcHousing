"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ViewMode, HousingFiltersState } from "./types";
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
  const { t, language } = useLanguage();
  const isPl = language === "pl";

  const statuses = [
    { key: "all", label: isPl ? "Wszystkie" : "All", count: totalCount },
    { key: "interested", label: t.housing.statusPending, count: statusCounts["interested"] ?? 0 },
    { key: "contacted", label: isPl ? "Skontaktowano" : "Contacted", count: statusCounts["contacted"] ?? 0 },
    { key: "visited", label: t.housing.statusViewing, count: statusCounts["visited"] ?? 0 },
    { key: "applied", label: isPl ? "Aplikowano" : "Applied", count: statusCounts["applied"] ?? 0 },
    { key: "accepted", label: t.housing.statusAccepted, count: statusCounts["accepted"] ?? 0 },
    { key: "rejected", label: t.housing.statusRejected, count: statusCounts["rejected"] ?? 0 },
  ];

  const partners = [
    { key: "all", label: isPl ? "Wszyscy" : "All Partners" },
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
            placeholder={isPl ? "Szukaj po tytule, dzielnicy, opisie..." : "Search by title, district, notes..."}
            className="w-full bg-stone-50 border border-stone-200 rounded-2xl pl-10 pr-9 py-2 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500 shadow-inner"
          />
          {filters.searchQuery && (
            <button
              onClick={() => onFilterChange("searchQuery", "")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 justify-between sm:justify-end">
          <span className="text-xs text-stone-500 font-mono">
            {filteredCount} / {totalCount} {isPl ? "ofert" : "listings"}
          </span>

          <div className="flex items-center bg-stone-100 border border-stone-200 rounded-2xl p-1 gap-1">
            <button
              onClick={() => onViewModeChange("kanban")}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
              title="Kanban Board"
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Kanban</span>
            </button>

            <button
              onClick={() => onViewModeChange("grid")}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "grid"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
              title="Card Grid"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isPl ? "Siatka" : "Grid"}</span>
            </button>

            <button
              onClick={() => onViewModeChange("table")}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "table"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
              title="Table View"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isPl ? "Tabela" : "Table"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <span className="text-stone-400 font-serif italic text-xs mr-1 hidden sm:inline flex-shrink-0">
          <Filter className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
          {isPl ? "Status:" : "Status:"}
        </span>
        {statuses.map((s) => {
          const isActive = filters.status === s.key;
          return (
            <button
              key={s.key}
              onClick={() => onFilterChange("status", s.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 min-h-[32px] ${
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
                className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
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
          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-stone-500">Max €:</span>
            <input
              type="number"
              step="100"
              placeholder="e.g. 1500"
              value={filters.maxPrice ?? ""}
              onChange={(e) => onFilterChange("maxPrice", e.target.value ? Number(e.target.value) : undefined)}
              className="w-16 bg-transparent font-mono font-bold text-stone-800 text-xs focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-stone-500">Beds:</span>
            <select
              value={filters.minBedrooms ?? ""}
              onChange={(e) => onFilterChange("minBedrooms", e.target.value ? Number(e.target.value) : undefined)}
              className="bg-transparent font-semibold text-stone-800 text-xs focus:outline-none cursor-pointer"
            >
              <option value="">Any</option>
              <option value="1">1+ bed</option>
              <option value="2">2+ beds</option>
              <option value="3">3+ beds</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="flex items-center gap-1 px-3 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-semibold transition-colors cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw className="w-3 h-3 text-stone-500" />
              {isPl ? "Wyczyść filtry" : "Reset Filters"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
