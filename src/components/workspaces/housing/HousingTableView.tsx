"use client";

import React, { useState } from "react";
import { Property } from "@/db/schema";
import { CurrencyMode, HousingSortColumn, HousingSortDirection } from "./types";
import { HousingTableRow } from "./HousingTableRow";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Home, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface HousingTableViewProps {
  properties: Property[];
  selectedPropertyIds: number[];
  onToggleSelect: (id: number) => void;
  onToggleSelectAll: () => void;
  onDeleteBulk: () => void;
  onClearSelection: () => void;
  selectedNeighborhoodFilter?: string | null;
  onClearNeighborhoodFilter?: () => void;
  currencyMode: CurrencyMode;
  exchangeRate: number;
  warsawYieldEur: number;
  householdNetIncomeEur: number;
  householdDebtsEur: number;
  includeWarsawInSolvency: boolean;
  onStatusChange: (id: number, newStatus: string) => void;
  onEdit: (prop: Property) => void;
  onDelete: (id: number) => void;
  onSolvencyDossier: (prop: Property) => void;
  onLandlordInquiry: (prop: Property) => void;
  onScheduleViewing: (prop: Property) => void;
  onAuditLau?: (prop: Property) => void;
  isPending?: boolean;
}

export function HousingTableView({
  properties,
  selectedPropertyIds,
  onToggleSelect,
  onToggleSelectAll,
  onDeleteBulk,
  onClearSelection,
  selectedNeighborhoodFilter,
  onClearNeighborhoodFilter,
  currencyMode,
  exchangeRate,
  warsawYieldEur,
  householdNetIncomeEur,
  householdDebtsEur,
  includeWarsawInSolvency,
  onStatusChange,
  onEdit,
  onDelete,
  onSolvencyDossier,
  onLandlordInquiry,
  onScheduleViewing,
  onAuditLau,
  isPending,
}: HousingTableViewProps) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";

  const [sortCol, setSortCol] = useState<HousingSortColumn>("price");
  const [sortDir, setSortDir] = useState<HousingSortDirection>("asc");

  const handleSort = (col: HousingSortColumn) => {
    if (sortCol === col) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const sortedProperties = [...properties].sort((a, b) => {
    let comp = 0;
    if (sortCol === "price") comp = (a.price || 0) - (b.price || 0);
    else if (sortCol === "usefulSqm") comp = (a.usefulSqm || a.totalSqm || 0) - (b.usefulSqm || b.totalSqm || 0);
    else if (sortCol === "title") comp = (a.title || "").localeCompare(b.title || "");
    else if (sortCol === "neighborhood") comp = (a.neighborhood || "").localeCompare(b.neighborhood || "");
    else if (sortCol === "status") comp = (a.status || "").localeCompare(b.status || "");
    else if (sortCol === "assignedTo") comp = (a.assignedTo || "Both").localeCompare(b.assignedTo || "Both");
    return sortDir === "asc" ? comp : -comp;
  });

  const renderSortIcon = (col: HousingSortColumn) => {
    if (sortCol !== col) return <ArrowUpDown className="w-3 h-3 text-stone-400 opacity-60" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 text-amber-600 font-bold" /> : <ArrowDown className="w-3 h-3 text-amber-600 font-bold" />;
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Home className="w-4 h-4 text-terracotta-600" />
            {isPl ? `Kandydujące Mieszkania w Walencji (${properties.length})` : `Valencia Candidate Properties (${properties.length})`}
          </h3>
          {selectedPropertyIds.length > 0 && (
            <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full font-mono">
              {selectedPropertyIds.length} {isPl ? "wybranych" : "selected"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedPropertyIds.length > 0 && (
            <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl p-1">
              <button
                onClick={onDeleteBulk}
                disabled={isPending}
                className="bg-red-100 hover:bg-red-200 text-red-800 border border-red-200 text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                {isPl ? `Usuń Wybrane (${selectedPropertyIds.length})` : `Delete Selected (${selectedPropertyIds.length})`}
              </button>
              <button onClick={onClearSelection} className="text-stone-500 hover:text-stone-800 text-xs px-2 py-1 cursor-pointer">
                {isPl ? "Odznacz Wszystko" : "Clear Selection"}
              </button>
            </div>
          )}

          {selectedNeighborhoodFilter && onClearNeighborhoodFilter && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-600">
                {isPl ? "Filtr:" : "Filtered by:"} <strong className="text-stone-900">{selectedNeighborhoodFilter}</strong>
              </span>
              <button onClick={onClearNeighborhoodFilter} className="text-[11px] text-terracotta-700 hover:text-terracotta-900 underline cursor-pointer">
                {isPl ? "Wyczyść Filtr" : "Clear Filter"}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-stone-700">
          <thead className="bg-stone-50/80 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
            <tr>
              <th className="py-2.5 px-3 w-8">
                <input
                  type="checkbox"
                  checked={selectedPropertyIds.length === properties.length && properties.length > 0}
                  onChange={onToggleSelectAll}
                  className="accent-terracotta-600 rounded cursor-pointer"
                  title={isPl ? "Zaznacz Wszystkie" : "Select All"}
                />
              </th>
              <th className="py-2.5 px-3 cursor-pointer select-none" onClick={() => handleSort("title")}>
                <div className="flex items-center gap-1">{isPl ? "Oferta Mieszkania" : "Property Listing"} {renderSortIcon("title")}</div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer select-none" onClick={() => handleSort("neighborhood")}>
                <div className="flex items-center gap-1">{t.housing.district} {renderSortIcon("neighborhood")}</div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer select-none" onClick={() => handleSort("price")}>
                <div className="flex items-center gap-1">{isPl ? "Czynsz Brutto / Netto" : "Gross & Effective Rent"} {renderSortIcon("price")}</div>
              </th>
              <th className="py-2.5 px-3">{isPl ? "Kaucja i Limit LAU" : "Move-In Deposit Cap"}</th>
              <th className="py-2.5 px-3">{isPl ? "Zdolność (35% DTI)" : "Solvency (35% DTI)"}</th>
              <th className="py-2.5 px-3 cursor-pointer select-none" onClick={() => handleSort("assignedTo")}>
                <div className="flex items-center gap-1">{t.housing.addedBy} {renderSortIcon("assignedTo")}</div>
              </th>
              <th className="py-2.5 px-3 cursor-pointer select-none" onClick={() => handleSort("status")}>
                <div className="flex items-center gap-1">{t.common.status} {renderSortIcon("status")}</div>
              </th>
              <th className="py-2.5 px-3 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {sortedProperties.map((prop) => (
              <HousingTableRow
                key={prop.id}
                property={prop}
                isSelected={selectedPropertyIds.includes(prop.id)}
                onToggleSelect={onToggleSelect}
                currencyMode={currencyMode}
                exchangeRate={exchangeRate}
                warsawYieldEur={warsawYieldEur}
                householdNetIncomeEur={householdNetIncomeEur}
                householdDebtsEur={householdDebtsEur}
                includeWarsawInSolvency={includeWarsawInSolvency}
                onStatusChange={onStatusChange}
                onEdit={onEdit}
                onDelete={onDelete}
                onSolvencyDossier={onSolvencyDossier}
                onLandlordInquiry={onLandlordInquiry}
                onScheduleViewing={onScheduleViewing}
                onAuditLau={onAuditLau}
                isPending={isPending}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
