"use client";

import { useNow } from "@/components/transit/useNow";
import { useTripAnchors } from "@/lib/TripAnchorContext";
import { getTripDeparture, getTripArrival } from "@/lib/calculators/trip_settings";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatTripDate } from "@/lib/i18n/trip_format";
import React, { useState } from "react";
import {
  calculateDossierDeadlines,
  FullDossierStatus,
} from "@/lib/calculators/dossier_deadlines";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  ShieldCheck,
  BadgePercent,
  Dog,
  Car,
} from "lucide-react";

interface DocumentExpiryTrackerProps {
  empadronamientoDate?: string;
  arrivalDate?: string;
  rabiesDate?: string;
  targetMoveDate?: string;
}

const dayOf = (instant: string) => instant.slice(0, 10);

export function DocumentExpiryTracker({
  empadronamientoDate = "2026-11-20",
  arrivalDate,
  rabiesDate = "2026-06-10",
  targetMoveDate,
}: DocumentExpiryTrackerProps) {
  const { t, language } = useLanguage();
  const dateLabel = (value: string | null) => value ? formatTripDate(value, language) : "—";
  const anchors = useTripAnchors();
  const [empDate, setEmpDate] = useState<string>(empadronamientoDate);
  const [arrDate, setArrDate] = useState<string>(arrivalDate ?? getTripArrival(anchors).slice(0, 10));

  const now = useNow();
  const dossier = calculateDossierDeadlines({
    currentDate: dayOf(now ?? getTripDeparture(anchors)),
    empadronamientoDate: empDate,
    arrivalDate: arrDate,
    rabiesVaccinationDate: rabiesDate,
    targetTravelDate: targetMoveDate ?? getTripDeparture(anchors).slice(0, 10),
  });

  const dgtNext = fillTemplate(t.deadlineUI.dgtAction, { days: dossier.dgtModelo06.daysRemaining.toLocaleString(language) });
  const riviaNext = fillTemplate(t.deadlineUI.riviaAction, { days: dossier.riviaPetRegister.daysRemaining.toLocaleString(language) });
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "healthy":
      case "valid":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200">
            <CheckCircle2 className="w-3 h-3" /> {status === "valid" ? t.deadlineUI.valid : t.deadlineUI.healthy}
          </span>
        );
      case "urgent":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <Clock className="w-3 h-3" /> {t.deadlineUI.urgent}
          </span>
        );
      case "critical":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-terracotta-100 text-terracotta-800 border border-terracotta-300">
            <AlertTriangle className="w-3 h-3" /> {t.deadlineUI.critical}
          </span>
        );
      case "expired":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3 h-3" /> {t.deadlineUI.expired}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 text-stone-500 border border-stone-200">
            {({ quarantine_pending: t.deadlineUI.waiting, not_started: t.deadlineUI.notStarted } as Record<string, string>)[status]}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            {t.deadlineUI.title}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-stone-500 font-medium">{t.deadlineUI.padron}</span>
          <input
            type="date"
            aria-label={t.deadlineUI.padron}
            value={empDate}
            onChange={(e) => setEmpDate(e.target.value)}
            className="min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900 font-mono shadow-inner"
          />
        </div>
      </div>

      {/* Deadlines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Item 1: DGT Modelo 06 Exemption */}
        <div className="bg-stone-50/80 border border-stone-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2 justify-between items-start">
            <div className="flex items-center gap-1.5 font-serif font-bold text-stone-900">
              <Car className="w-4 h-4 text-terracotta-600" />
              <span>{t.deadlineUI.dgt}</span>
            </div>
            {getStatusBadge(dossier.dgtModelo06.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-stone-600">
              <span>{t.deadlineUI.remaining}</span>
              <strong className="text-terracotta-700 font-mono text-base font-extrabold">
                {dossier.dgtModelo06.daysRemaining.toLocaleString(language)} {t.deadlineUI.window60}
              </strong>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-stone-200 rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  dossier.dgtModelo06.status === "expired"
                    ? "bg-red-500"
                    : dossier.dgtModelo06.status === "urgent"
                    ? "bg-amber-500"
                    : "bg-sage-600"
                }`}
                style={{ width: `${dossier.dgtModelo06.percentageElapsed}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1 font-mono">
              <span>{t.deadlineUI.start} {dateLabel(dossier.dgtModelo06.startDate)}</span>
              <span>{t.deadlineUI.deadline} {dateLabel(dossier.dgtModelo06.deadlineDate)}</span>
            </div>
          </div>

          <div className="text-[11px] text-stone-600 bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-xs">
            <span className="font-semibold text-stone-900">⚖️ {dossier.dgtModelo06.legalBasis}:</span>{" "}
            {{ expired: t.deadlineUI.dgtExpired, not_started: t.deadlineUI.dgtMissing, healthy: dgtNext, urgent: dgtNext, critical: dgtNext }[dossier.dgtModelo06.status]}
          </div>
        </div>

        {/* Item 2: Valencian RIVIA Pet Register */}
        <div className="bg-stone-50/80 border border-stone-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2 justify-between items-start">
            <div className="flex items-center gap-1.5 font-serif font-bold text-stone-900">
              <Dog className="w-4 h-4 text-pink-600" />
              <span>{t.deadlineUI.rivia}</span>
            </div>
            {getStatusBadge(dossier.riviaPetRegister.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-stone-600">
              <span>{t.deadlineUI.remaining}</span>
              <strong className="text-pink-700 font-mono text-base font-extrabold">
                {dossier.riviaPetRegister.daysRemaining.toLocaleString(language)} {t.deadlineUI.window30}
              </strong>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-stone-200 rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  dossier.riviaPetRegister.status === "expired"
                    ? "bg-red-500"
                    : dossier.riviaPetRegister.status === "urgent"
                    ? "bg-amber-500"
                    : "bg-pink-600"
                }`}
                style={{ width: `${dossier.riviaPetRegister.percentageElapsed}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1 font-mono">
              <span>{t.deadlineUI.arrival} {dateLabel(dossier.riviaPetRegister.startDate)}</span>
              <span>{t.deadlineUI.deadline} {dateLabel(dossier.riviaPetRegister.deadlineDate)}</span>
            </div>
          </div>

          <div className="text-[11px] text-stone-600 bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-xs">
            <span className="font-semibold text-stone-900">⚖️ Ley 2/2023:</span>{" "}
            {{ expired: t.deadlineUI.riviaExpired, not_started: t.deadlineUI.riviaMissing, healthy: riviaNext, urgent: riviaNext, critical: riviaNext }[dossier.riviaPetRegister.status]}
          </div>
        </div>

        {/* Item 3: Rabies 21-Day Waiting Rule */}
        <div className="bg-stone-50/80 border border-stone-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2 justify-between items-start">
            <div className="flex items-center gap-1.5 font-serif font-bold text-stone-900">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>{t.deadlineUI.rabies}</span>
            </div>
            {getStatusBadge(dossier.rabiesCompliance.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-stone-600">
              <span>{t.deadlineUI.since}</span>
              <strong className="text-sky-700 font-mono text-base font-extrabold">
                {dossier.rabiesCompliance.daysSinceVaccination.toLocaleString(language)}
              </strong>
            </div>

            <div className="w-full bg-stone-200 rounded-full h-2 mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-sage-600 w-full" />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1 font-mono">
              <span>{t.deadlineUI.vaccine} {dateLabel(dossier.rabiesCompliance.vaccinationDate)}</span>
              <span>{t.deadlineUI.validFrom} {dateLabel(dossier.rabiesCompliance.validFromDate)}</span>
            </div>
          </div>

          <div className="text-[11px] text-stone-600 bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-xs">
            <span className="font-semibold text-stone-900">⚖️ {dossier.rabiesCompliance.legalBasis}:</span>{" "}
            {{ valid: t.deadlineUI.rabiesReady, quarantine_pending: fillTemplate(t.deadlineUI.rabiesWait, { date: dateLabel(dossier.rabiesCompliance.validFromDate), days: dossier.rabiesCompliance.daysRemainingForValidity.toLocaleString(language) }), expired: t.deadlineUI.expired }[dossier.rabiesCompliance.status]}
          </div>
        </div>
      </div>
    </div>
  );
}

