"use client";

import React from "react";
import {
  WarsawInventorySummary,
  RoomInventoryGroup,
} from "@/lib/calculators/warsaw_inventory";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Building2,
  Key,
  Plus,
  Printer,
  Boxes,
  CheckSquare,
  Coins,
} from "lucide-react";

export interface HandoverSummaryHUDProps {
  summary: WarsawInventorySummary;
  roomGroups: RoomInventoryGroup[];
  selectedRoomFilter: string;
  onSelectRoomFilter: (room: string) => void;
  onOpenProtocolModal: () => void;
  onOpenAddModal: () => void;
  configuredMeterCount?: number;
  totalMeterCount?: number;
  totalKeyCount?: number;
}

export function HandoverSummaryHUD({
  summary,
  roomGroups,
  selectedRoomFilter,
  onSelectRoomFilter,
  onOpenProtocolModal,
  onOpenAddModal,
  configuredMeterCount = 4,
  totalMeterCount = 4,
  totalKeyCount = 7,
}: HandoverSummaryHUDProps) {
  const { t, language } = useLanguage();

  const healthIndex =
    summary.totalItems > 0
      ? Math.round(
          ((summary.conditions.brand_new + summary.conditions.good) /
            summary.totalItems) *
            100
        )
      : 100;

  return (
    <div className="space-y-4">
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
            onClick={onOpenProtocolModal}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer min-h-[44px]"
          >
            <Printer className="w-4 h-4 text-sage-700" /> {t.warsawHandover.generateProtocolBtn}
          </button>

          <button
            onClick={onOpenAddModal}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer min-h-[44px]"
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
            {summary.essentialCount} {language === "pl" ? "kluczowych" : "Essential"} • {summary.nonEssentialCount} {language === "pl" ? "ruchomości" : "Furnishings"}
          </div>
        </div>

        {/* Card 2: Retained Valuation */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
              {language === "pl" ? "Szacowana Wartość Mienia" : "Retained Asset Valuation"}
            </span>
            <Coins className="w-4 h-4 text-sage-600" />
          </div>
          <div className="text-2xl font-serif font-bold text-sage-700 mt-2 mb-1">
            {summary.totalValuePln.toLocaleString()} PLN
          </div>
          <div className="text-xs text-stone-500 font-mono">
            ≈ €{summary.totalValueEur.toLocaleString()} EUR (@ 4.30 PLN/EUR)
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
              {summary.conditions.brand_new} {language === "pl" ? "Nowe" : "New"}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              {summary.conditions.good} {language === "pl" ? "Dobre" : "Good"}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
              {summary.conditions.fair} {language === "pl" ? "Średnie" : "Fair"}
            </span>
            {summary.conditions.needs_repair > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                {summary.conditions.needs_repair} {language === "pl" ? "Naprawa" : "Repair"}
              </span>
            )}
          </div>
          <div className="text-[11px] text-stone-500 mt-1 font-mono">
            {language === "pl" ? "Wskaźnik Gotowości:" : "Health Index:"} {healthIndex}%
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
            {configuredMeterCount}/{totalMeterCount} {language === "pl" ? "liczników" : "meters"} • {totalKeyCount} {language === "pl" ? "kluczy/chipów" : "keys/fobs"}
          </div>
        </div>
      </div>

      {/* Room Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {roomGroups.map((group) => {
          const isSelected = selectedRoomFilter === group.room;
          return (
            <button
              key={group.room}
              onClick={() => onSelectRoomFilter(isSelected ? "all" : group.room)}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[44px] ${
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
    </div>
  );
}
