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
import { formatMoney } from "@/lib/i18n/trip_format";
import { PROPERTY_STATUSES, propertyStatusLabel } from "./housing_copy";
import {
  MapPin,
  ExternalLink,
  ShieldCheck,
  MessageSquareQuote,
  CalendarClock,
  Pencil,
  Trash2,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowDownRight,
  Scale,
} from "lucide-react";

interface HousingCardProps {
  property: Property;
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

export function HousingCard({
  property,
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
}: HousingCardProps) {
  const { t, language } = useLanguage();
  const percent = (value: number) => value.toLocaleString(language === "pl" ? "pl-PL" : "en-GB");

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
    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-900 border border-sky-300">👤 Patryk</span>
  ) : partner === "Marlena" ? (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-100 text-pink-900 border border-pink-300">👩 Marlena</span>
  ) : (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-950 border border-amber-300">👥 {t.common.jointBoth}</span>
  );

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 group">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-bold text-stone-900 text-xs leading-snug line-clamp-2">{property.title}</h4>
          <div className="flex items-center gap-1 flex-shrink-0">
            {partnerBadge}
            {property.sourceUrl && (
              <a href={property.sourceUrl} target="_blank" rel="noreferrer" className="min-h-[44px] min-w-[44px] flex items-center justify-center text-terracotta-600 hover:text-terracotta-800" title={t.housing.openListing} aria-label={t.housing.openListing}>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-stone-500">
          <MapPin className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
          <span className="font-medium truncate">{property.neighborhood || "Valencia"}</span>
        </div>

        <div className="text-[11px] text-stone-600 flex flex-wrap gap-x-1.5 gap-y-0.5 pt-0.5">
          <span>{t.housing.bedroomsCount.replace("{count}", String(property.bedrooms ?? 2))}</span>
          <span>•</span>
          <span>{t.housing.bathroomsCount.replace("{count}", String(property.bathrooms ?? 1))}</span>
          <span>•</span>
          <span>{(property.usefulSqm || property.totalSqm)?.toLocaleString(language === "pl" ? "pl-PL" : "en-GB") || "--"} m²</span>
          {property.hasTerrace && <span>• {t.housing.terrace}</span>}
          {property.hasElevator && <span>• {t.housing.lift}</span>}
          {property.hasAc && <span>• {t.housing.airConditioning}</span>}
          {property.allowsPets && <span>• 🐾 {t.housing.petsAllowed}</span>}
        </div>
      </div>

      <div className="bg-stone-50/90 rounded-xl p-2.5 border border-stone-200/80 space-y-1.5 text-xs">
        <div className="flex items-baseline justify-between">
          <span className="font-mono font-bold text-stone-900 text-sm">{t.housing.perMonth.replace("{amount}", formatMoney(property.price, language, { fractionDigits: 0 }))}</span>
          {currencyMode !== "eur" && (
            <span className="text-[10px] text-stone-500 font-mono">≈ {formatMoney(effRent.spanishRentPln, language, { currency: "PLN", fractionDigits: 0 })}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span title={t.housing.afterWarsawRentHelp} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sage-100 text-sage-800 border border-sage-200">
            <ArrowDownRight className="w-3 h-3 text-sage-600" />
            {t.housing.afterWarsawRent.replace("{amount}", formatMoney(effRent.effectiveOutOfPocketRentEur, language)).replace("{percent}", percent(effRent.savingsPercentage))}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-stone-200/60 text-[11px]">
          <span className="text-stone-500">{t.housing.depositLabel}: <strong className="text-stone-800 font-mono">{formatMoney(costs.totalDeposit, language, { fractionDigits: 0 })}</strong></span>
          {propSolv.isSolvent ? (
            propSolv.isSolvent && !baseSolv.isSolvent ? (
              <span title={t.housing.affordabilityHelp} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                <Sparkles className="w-3 h-3 text-amber-600" /> {t.housing.affordableWithWarsaw.replace("{percent}", percent(propSolv.dtiPercentage))}
              </span>
            ) : (
              <span title={t.housing.affordabilityHelp} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sage-100 text-sage-800 border border-sage-200">
                <CheckCircle2 className="w-3 h-3 text-sage-600" /> {t.housing.affordable.replace("{percent}", percent(propSolv.dtiPercentage))}
              </span>
            )
          ) : (
            <span title={t.housing.affordabilityHelp} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-800 border border-red-200">
              <XCircle className="w-3 h-3 text-red-600" /> {t.housing.overLimit.replace("{percent}", percent(propSolv.dtiPercentage))}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <select
          value={property.status || "interested"}
          onChange={(e) => onStatusChange(property.id, e.target.value)}
          disabled={isPending}
          aria-label={t.housing.statusFor.replace("{title}", () => property.title)}
          className="bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-2.5 py-1.5 min-h-[44px] focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          {PROPERTY_STATUSES.map((status) => <option key={status} value={status}>{propertyStatusLabel(status, t.housing)}</option>)}
        </select>

        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => onSolvencyDossier(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-emerald-100 text-emerald-800 cursor-pointer transition-colors p-1" title={t.housing.solvencyDossier} aria-label={t.housing.solvencyDossier}>
            <ShieldCheck className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onLandlordInquiry(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-100 text-amber-800 cursor-pointer transition-colors p-1" title={t.housing.inquireLandlord} aria-label={t.housing.inquireLandlord}>
            <MessageSquareQuote className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onScheduleViewing(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-sky-100 text-sky-700 cursor-pointer transition-colors p-1" title={t.housing.scheduleViewing} aria-label={t.housing.scheduleViewing}>
            <CalendarClock className="w-4 h-4" />
          </button>
          {onAuditLau && (
            <button type="button" onClick={() => onAuditLau(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-100 text-amber-800 cursor-pointer transition-colors p-1" title={t.housing.auditLau} aria-label={t.housing.auditLau}>
              <Scale className="w-4 h-4" />
            </button>
          )}
          <button type="button" onClick={() => onEdit(property)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 hover:text-stone-900 cursor-pointer transition-colors p-1" title={t.common.edit} aria-label={t.common.edit}>
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onDelete(property.id)} disabled={isPending} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-red-50 text-stone-400 hover:text-red-600 cursor-pointer transition-colors p-1" title={t.common.delete} aria-label={t.common.delete}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
