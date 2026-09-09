"use client";

import React from "react";
import { Property } from "@/db/schema";
import { CurrencyMode } from "./types";
import { HousingCard } from "./HousingCard";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { Sparkles, CalendarClock, Send, CheckCircle2, XCircle } from "lucide-react";

interface HousingKanbanViewProps {
  properties: Property[];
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

export function HousingKanbanView({
  properties,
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
}: HousingKanbanViewProps) {
  const { language } = useLanguage();
  const isPl = language === "pl";

  const columns = [
    {
      id: "interested",
      title: isPl ? "Zainteresowanie" : "Interested / Saved",
      icon: Sparkles,
      color: "border-stone-300 bg-stone-50/50 text-stone-800",
      filterFn: (p: Property) => !p.status || p.status === "interested" || p.status === "saved",
    },
    {
      id: "viewing_scheduled",
      title: isPl ? "Wizyta / Kontakt" : "Viewing / Contacted",
      icon: CalendarClock,
      color: "border-sky-300 bg-sky-50/30 text-sky-900",
      filterFn: (p: Property) =>
        p.status === "contacted" || p.status === "visited" || p.status === "viewing_scheduled",
    },
    {
      id: "applied",
      title: isPl ? "Aplikacja Złożona" : "Applied / Submitted",
      icon: Send,
      color: "border-indigo-300 bg-indigo-50/30 text-indigo-900",
      filterFn: (p: Property) => p.status === "applied",
    },
    {
      id: "approved",
      title: isPl ? "Zaakceptowane" : "Approved / Accepted",
      icon: CheckCircle2,
      color: "border-emerald-300 bg-emerald-50/30 text-emerald-900",
      filterFn: (p: Property) =>
        p.status === "accepted" || p.status === "approved" || p.status === "rented" || p.status === "purchased",
    },
    {
      id: "rejected",
      title: isPl ? "Odrzucone" : "Rejected / Passed",
      icon: XCircle,
      color: "border-rose-300 bg-rose-50/30 text-rose-900",
      filterFn: (p: Property) => p.status === "rejected",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 overflow-x-auto pb-4 items-start">
      {columns.map((col) => {
        const colProps = properties.filter(col.filterFn);
        const colTotalRent = colProps.reduce((acc, p) => acc + (p.price || 0), 0);
        const Icon = col.icon;

        return (
          <div
            key={col.id}
            className={`rounded-3xl border ${col.color} p-3.5 space-y-3 min-w-[260px] flex flex-col`}
          >
            <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-stone-200/60">
              <div className="flex items-center gap-1.5 min-w-0">
                <Icon className="w-4 h-4 flex-shrink-0" />
                <h4 className="font-serif font-bold text-xs truncate">{col.title}</h4>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/90 border border-stone-200 shadow-2xs">
                {colProps.length}
              </span>
            </div>

            {colProps.length > 0 && (
              <div className="text-[10px] text-stone-500 font-mono flex items-center justify-between">
                <span>{isPl ? "Suma czynszów:" : "Total Rent:"}</span>
                <span className="font-bold text-stone-700">€{formatNumber(colTotalRent)}/mo</span>
              </div>
            )}

            <div className="space-y-3 flex-1">
              {colProps.length === 0 ? (
                <div className="text-center py-8 text-stone-400 text-xs italic bg-white/40 rounded-2xl border border-dashed border-stone-200">
                  {isPl ? "Brak mieszkań" : "No properties"}
                </div>
              ) : (
                colProps.map((prop) => (
                  <HousingCard
                    key={prop.id}
                    property={prop}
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
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
