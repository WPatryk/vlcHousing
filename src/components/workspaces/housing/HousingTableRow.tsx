"use client";

import React from "react";
import { Property } from "@/db/schema";
import { CurrencyMode } from "./types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { calculateRentalCosts } from "@/lib/calculators/valencia_rental_costs";
import {
  calculateEffectiveSpanishRent,
  calculateCombinedSolvencyWithRentalIncome,
} from "@/lib/calculators/warsaw_rental_yield";
import { formatNumber } from "@/lib/calculators/currency_converter";
import {
  ExternalLink,
  MapPin,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowDownRight,
  ShieldCheck,
  MessageSquareQuote,
  CalendarClock,
  Pencil,
  Trash2,
  Scale,
} from "lucide-react";

interface HousingTableRowProps {
  property: Property;
  isSelected: boolean;
  onToggleSelect: (id: number) => void;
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

export function HousingTableRow({
  property,
  isSelected,
  onToggleSelect,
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
}: HousingTableRowProps) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";

  const costs = calculateRentalCosts({
    monthlyRent: property.price,
    contractType: "habitual",
    requestedGuaranteeMonths: property.additionalGuaranteeMonths || 0,
  });
  const effRent = calculateEffectiveSpanishRent(property.price, warsawYieldEur, exchangeRate);
  const propSolv = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: property.price,
    baseNetIncomeEur: householdNetIncomeEur,
    warsawRentalYieldEur: warsawYieldEur,
    includeWarsawYield: includeWarsawInSolvency,
    existingMonthlyDebtsEur: householdDebtsEur,
    dtiThreshold: 0.35,
  });
  const baseSolv = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: property.price,
    baseNetIncomeEur: householdNetIncomeEur,
    warsawRentalYieldEur: warsawYieldEur,
    includeWarsawYield: false,
    existingMonthlyDebtsEur: householdDebtsEur,
    dtiThreshold: 0.35,
  });

  const partner = property.assignedTo || "Both";
  const partnerBadge = partner === "Patryk" ? (
    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-900 border border-sky-300">👤 {t.common.addedByPatryk}</span>
  ) : partner === "Marlena" ? (
    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-pink-100 text-pink-900 border border-pink-300">👩 {t.common.addedByMarlena}</span>
  ) : (
    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-950 border border-amber-300">👥 {t.common.jointBoth}</span>
  );

  return (
    <tr className={`hover:bg-amber-50/40 transition-colors ${isSelected ? "bg-amber-50/60" : ""}`}>
      <td className="py-3 px-3">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(property.id)}
          className="accent-terracotta-600 rounded cursor-pointer"
        />
      </td>
      <td className="py-3 px-3">
        <div className="font-bold text-stone-900 flex items-center gap-1.5">
          {property.title}
          {property.sourceUrl && (
            <a href={property.sourceUrl} target="_blank" rel="noreferrer" className="text-terracotta-600 hover:text-terracotta-800">
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        <div className="text-[11px] text-stone-500 mt-0.5">
          {property.bedrooms} {isPl ? "pok." : "Bed"} • {property.bathrooms} {isPl ? "łaz." : "Bath"} • {property.usefulSqm || property.totalSqm || "--"} m²
          {property.hasTerrace && (isPl ? " • Taras" : " • Terrace")}
          {property.hasElevator && (isPl ? " • Winda" : " • Elevator")}
          {property.hasAc && " • AC"}
          {property.allowsPets && (isPl ? " • 🐾 Zwierzęta OK" : " • 🐾 Pets OK")}
        </div>
      </td>
      <td className="py-3 px-3 whitespace-nowrap text-stone-600">
        <div className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-stone-400" />
          {property.neighborhood || "Valencia"}
        </div>
      </td>
      <td className="py-3 px-3 whitespace-nowrap">
        <div className="font-mono font-bold text-stone-900 text-sm">€{formatNumber(property.price)}/mo</div>
        <div className="mt-1">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sage-100 text-sage-800 border border-sage-200 font-mono">
            <ArrowDownRight className="w-3 h-3 text-sage-600" />
            €{effRent.effectiveOutOfPocketRentEur.toFixed(2)}/mo
            <span className="text-sage-700 font-normal">(-{effRent.savingsPercentage}%)</span>
          </span>
        </div>
      </td>
      <td className="py-3 px-3 whitespace-nowrap">
        <div className="font-mono text-stone-900 font-semibold">€{formatNumber(costs.totalDeposit)}</div>
        <div className="text-[10px] text-stone-500">{costs.fianzaMonths}m Fianza + {costs.additionalGuaranteeMonths}m Gar.</div>
      </td>
      <td className="py-3 px-3 whitespace-nowrap">
        {propSolv.isSolvent ? (
          propSolv.isSolvent && !baseSolv.isSolvent ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
              <Sparkles className="w-3 h-3 text-amber-600" /> {isPl ? "Z najmem" : "Yield OK"} ({propSolv.dtiPercentage}%)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sage-100 text-sage-800 border border-sage-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> OK ({propSolv.dtiPercentage}%)
            </span>
          )
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> {propSolv.dtiPercentage}% DTI
          </span>
        )}
      </td>
      <td className="py-3 px-3 whitespace-nowrap">{partnerBadge}</td>
      <td className="py-3 px-3 whitespace-nowrap">
        <select
          value={property.status || "interested"}
          onChange={(e) => onStatusChange(property.id, e.target.value)}
          disabled={isPending}
          className="bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-2.5 py-1.5 min-h-[36px] focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          <option value="interested">{t.housing.statusPending}</option>
          <option value="contacted">{isPl ? "Skontaktowano" : "Contacted"}</option>
          <option value="visited">{t.housing.statusViewing}</option>
          <option value="applied">{isPl ? "Aplikowano" : "Applied"}</option>
          <option value="accepted">{t.housing.statusAccepted}</option>
          <option value="rejected">{t.housing.statusRejected}</option>
        </select>
      </td>
      <td className="py-2 px-2 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-1">
          <button type="button" onClick={() => onSolvencyDossier(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-emerald-100 text-emerald-800 cursor-pointer p-2" title={t.housing.solvencyDossier}>
            <ShieldCheck className="w-4 h-4" />
          </button>
          <button onClick={() => onLandlordInquiry(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-100 text-amber-800 cursor-pointer p-2" title={t.housing.inquireLandlord}>
            <MessageSquareQuote className="w-4 h-4" />
          </button>
          <button onClick={() => onScheduleViewing(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-sky-100 text-sky-700 cursor-pointer p-2" title={t.housing.scheduleViewing}>
            <CalendarClock className="w-4 h-4" />
          </button>
          {onAuditLau && (
            <button onClick={() => onAuditLau(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-100 text-amber-800 cursor-pointer p-2" title={t.housing.auditLau}>
              <Scale className="w-4 h-4" />
            </button>
          )}
          <button onClick={() => onEdit(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 hover:text-stone-900 cursor-pointer p-2" title={t.common.edit}>
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={() => onDelete(property.id)} disabled={isPending} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-red-50 text-stone-400 hover:text-red-600 cursor-pointer p-2" title={t.common.delete}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
