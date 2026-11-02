"use client";

import React, { useState } from "react";
import {
  CANONICAL_VEHICLE,
  buildMatriculationPackage,
  VehicleProfile,
  MatriculationStep,
  Modelo06TaxSavingResult,
  ValenciaItvStation,
  localizeMatriculationStep,
  localizeItvText,
} from "@/lib/calculators/dgt_matriculation";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMoney } from "@/lib/i18n/trip_format";
import { DgtMatriculationDossierPrintView } from "./DgtMatriculationDossierPrintView";
import {
  Car,
  ShieldCheck,
  Calendar,
  Clock,
  Euro,
  ExternalLink,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Building,
  FileCheck2,
  Wrench,
  Printer,
  ChevronRight,
} from "lucide-react";

const COUNTDOWN_TEXT_CLASS: Record<Modelo06TaxSavingResult["status"], string> = {
  healthy: "text-emerald-700",
  urgent: "text-amber-700",
  critical: "text-red-700",
  expired: "text-red-700",
};

interface DgtMatriculationManagerProps {
  initialVehicle?: VehicleProfile;
  onPrint?: () => void;
}

export function DgtMatriculationManager({
  initialVehicle = CANONICAL_VEHICLE,
  onPrint,
}: DgtMatriculationManagerProps) {
  const { t, language } = useLanguage();
  const copy = t.dgtMatriculation;
  const [vehicle, setVehicle] = useState<VehicleProfile>(initialVehicle);
  const [daysElapsed, setDaysElapsed] = useState<number>(10);
  const [activeTab, setActiveTab] = useState<"steps" | "countdown" | "itv" | "dossier">("steps");

  const pkg = buildMatriculationPackage(vehicle, daysElapsed);
  const [stepsState, setStepsState] = useState<MatriculationStep[]>(pkg.steps);

  const toggleStep = (stepNumber: number) => {
    setStepsState((prev) =>
      prev.map((s) => (s.stepNumber === stepNumber ? { ...s, isCompleted: !s.isCompleted } : s))
    );
  };

  const completedCount = stepsState.filter((s) => s.isCompleted).length;
  const progressPercent = Math.round((completedCount / stepsState.length) * 100);

  const countdown = pkg.taxExemption;

  return (
    <div className="space-y-4">
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-emerald-800 block">
            {copy.exemptionLabel}
          </span>
          <div className="text-lg font-mono font-bold text-emerald-900 mt-0.5">
            {formatMoney(pkg.totalExemptionSavingsEur, language)}
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold block">
            {countdown.isExempt ? copy.exemptionApplies : copy.exemptionLost}
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            {copy.windowLabel}
          </span>
          <div className={`text-lg font-mono font-bold mt-0.5 ${COUNTDOWN_TEXT_CLASS[countdown.status]}`}>
            {fillTemplate(copy.daysLeft, { days: countdown.statutoryDaysRemaining })}
          </div>
          <span className="text-[10px] text-stone-600 font-medium block">
            {countdown.isWithin60DayWindow ? copy.withinWindow : copy.windowExpired}
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            {copy.ivtmLabel}
          </span>
          <div className="text-lg font-mono font-bold text-stone-900 mt-0.5">
            {formatMoney(pkg.ivtm.quarterlyProratedRateEur, language)}
          </div>
          <span className="text-[10px] text-stone-600 block">
            {fillTemplate(copy.ivtmNote, { cvf: formatNumber(pkg.ivtm.cvf, 1, language) })}
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            {copy.progressLabel}
          </span>
          <div className="text-lg font-mono font-bold text-stone-900 mt-0.5">
            {fillTemplate(copy.stepsDone, { completed: completedCount, total: stepsState.length })}
          </div>
          <span className="text-[10px] text-stone-600 block">
            {fillTemplate(copy.percentDone, { percent: progressPercent })}
          </span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-stone-200 gap-1 print:hidden overflow-x-auto">
        <button
          onClick={() => setActiveTab("steps")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "steps"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" /> {fillTemplate(copy.tabSteps, { completed: completedCount, total: stepsState.length })}
        </button>
        <button
          onClick={() => setActiveTab("countdown")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "countdown"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> {copy.tabDeadline}
        </button>
        <button
          onClick={() => setActiveTab("itv")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "itv"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" /> {copy.tabItv}
        </button>
        <button
          onClick={() => setActiveTab("dossier")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "dossier"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Printer className="w-3.5 h-3.5" /> {copy.tabPrint}
        </button>
      </div>

      {/* Tab 1: 8-Step Interactive Progress Tracker */}
      {activeTab === "steps" && (
        <div className="space-y-3 print:hidden">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              {fillTemplate(copy.vehicleSummary, {
                model: vehicle.makeModel,
                plate: vehicle.currentPlate,
                co2: vehicle.co2WltpGPerKm,
                cvf: formatNumber(vehicle.fiscalHorsepowerCvf, 1, language),
                value: formatMoney(vehicle.estimatedFiscalValueEur, language),
              })}
            </p>
          </div>

          <div className="space-y-2">
            {stepsState.map((rawStep) => localizeMatriculationStep(rawStep, language)).map((step) => (
              <div
                key={step.stepNumber}
                onClick={() => toggleStep(step.stepNumber)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  step.isCompleted
                    ? "bg-emerald-50/60 border-emerald-300"
                    : "bg-white border-stone-200 hover:border-stone-400"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-pressed={step.isCompleted}
                    aria-label={fillTemplate(copy.markStepDone, { number: step.stepNumber })}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStep(step.stepNumber);
                    }}
                    className="-m-2.5 text-stone-400 hover:text-emerald-700 min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    {step.isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-serif font-bold text-stone-900 text-sm">
                        {fillTemplate(copy.stepTitle, { number: step.stepNumber, title: step.title })}
                      </span>
                      <span className="bg-stone-100 text-stone-700 text-[10px] font-mono font-medium px-2 py-0.5 rounded-md border border-stone-200">
                        {step.authority}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">{step.notes}</p>
                    <div className="text-[11px] text-stone-500">
                      📄 <strong>{copy.bring}</strong> {step.requiredDocuments.join(" • ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:self-center shrink-0">
                  <span className="font-mono font-bold text-xs bg-stone-100 text-stone-800 px-2.5 py-1 rounded-xl border border-stone-200">
                    {step.estimatedFeeEur === 0 ? copy.noFee : formatMoney(step.estimatedFeeEur, language)}
                  </span>
                  {step.portalUrl && (
                    <a
                      href={step.portalUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold px-3 py-1 rounded-xl bg-terracotta-50 hover:bg-terracotta-100 border border-terracotta-200 transition-colors"
                    >
                      {copy.website} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: 60-Day Statutory Countdown Simulator */}
      {activeTab === "countdown" && (
        <div className="space-y-4 print:hidden">
          <div className="bg-white border border-stone-200 rounded-3xl p-5 space-y-4">
            <h4 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-terracotta-600" />
              {copy.deadlineHeading}
            </h4>
            <p className="text-xs text-stone-600 leading-relaxed">
              {copy.deadlineExplainer}
            </p>

            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-stone-700">{copy.daysSincePadron}</span>
                <span className="font-mono font-bold text-stone-900 text-sm">{daysElapsed}</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                value={daysElapsed}
                aria-label={copy.daysSincePadron}
                onChange={(e) => setDaysElapsed(parseInt(e.target.value, 10))}
                className="w-full min-h-[44px] accent-terracotta-600 cursor-pointer"
              />
              <div className="flex justify-between gap-2 text-[10px] text-stone-400 font-mono">
                <span>{copy.padronDay}</span>
                <span>{fillTemplate(copy.dayMark, { day: 30 })}</span>
                <span>{copy.deadlineDay}</span>
                <span>{fillTemplate(copy.dayMark, { day: 90 })}</span>
              </div>
            </div>

            <div
              className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                countdown.isWithin60DayWindow
                  ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                  : "bg-red-50 border-red-300 text-red-950"
              }`}
            >
              <div className="font-serif font-bold text-sm flex items-center gap-2">
                {countdown.isWithin60DayWindow ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    {fillTemplate(copy.exemptionActive, { amount: formatMoney(countdown.taxSavedEur, language) })}
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-700" />
                    {fillTemplate(copy.exemptionExpired, { amount: formatMoney(countdown.potentialTaxEur, language) })}
                  </>
                )}
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {fillTemplate(copy.legalBasis, { basis: countdown.exemptionLegalBasis, days: countdown.statutoryDaysRemaining })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Valencia ITV Stations Directory */}
      {activeTab === "itv" && (
        <div className="space-y-3 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {pkg.itvStations.map((station) => (
              <div
                key={station.id}
                className="bg-white border border-stone-200 rounded-3xl p-4 shadow-sm flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="font-serif font-bold text-stone-900 text-sm">
                    {station.name}
                  </div>
                  <div className="text-xs text-stone-600 space-y-1">
                    <p>📍 {station.address}</p>
                    <p className="font-mono text-stone-700">📞 {station.phone}</p>
                    <p className="text-[11px] text-stone-500 font-serif italic">🕒 {localizeItvText(station.schedule, language)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {station.specialties.map((spec, i) => (
                      <span
                        key={i}
                        className="bg-stone-100 text-stone-700 text-[10px] px-2 py-0.5 rounded-full font-mono border border-stone-200"
                      >
                        {localizeItvText(spec, language)}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href={station.bookingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-[44px] bg-stone-900 hover:bg-terracotta-600 text-white font-serif font-bold text-xs py-2 px-3 rounded-xl transition-colors text-center inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copy.bookItv} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Printable Master Package */}
      {activeTab === "dossier" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <p className="text-xs text-stone-600">{copy.printNote}</p>
            <button
              onClick={() => (onPrint ? onPrint() : window.print())}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> {copy.print}
            </button>
          </div>
          <DgtMatriculationDossierPrintView pkg={pkg} />
        </div>
      )}
    </div>
  );
}
