"use client";

import React, { useState } from "react";
import {
  CANONICAL_VEHICLE,
  buildMatriculationPackage,
  VehicleProfile,
  MatriculationStep,
  ValenciaItvStation,
} from "@/lib/calculators/dgt_matriculation";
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

interface DgtMatriculationManagerProps {
  initialVehicle?: VehicleProfile;
  onPrint?: () => void;
}

export function DgtMatriculationManager({
  initialVehicle = CANONICAL_VEHICLE,
  onPrint,
}: DgtMatriculationManagerProps) {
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
            Modelo 06 Exemption
          </span>
          <div className="text-lg font-mono font-bold text-emerald-900 mt-0.5">
            €{pkg.totalExemptionSavingsEur.toLocaleString()}
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold block">
            100% Tax Saved (Ley 38/1992)
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            Statutory Window
          </span>
          <div
            className={`text-lg font-mono font-bold mt-0.5 ${
              countdown.status === "healthy"
                ? "text-emerald-700"
                : countdown.status === "urgent"
                ? "text-amber-700"
                : "text-red-700"
            }`}
          >
            {countdown.statutoryDaysRemaining} Days Left
          </div>
          <span className="text-[10px] text-stone-600 font-medium block">
            {countdown.isWithin60DayWindow ? "Within 60-Day Window" : "Window Expired"}
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            IVTM Valencia (A601)
          </span>
          <div className="text-lg font-mono font-bold text-stone-900 mt-0.5">
            €{pkg.ivtm.quarterlyProratedRateEur.toFixed(2)}
          </div>
          <span className="text-[10px] text-stone-600 block">
            {pkg.ivtm.cvfBracket} (Q4 Prorated)
          </span>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 text-center">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
            Matriculation Progress
          </span>
          <div className="text-lg font-mono font-bold text-stone-900 mt-0.5">
            {completedCount} / {stepsState.length} Steps
          </div>
          <span className="text-[10px] text-stone-600 block">
            {progressPercent}% Complete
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
          <FileCheck2 className="w-3.5 h-3.5" /> 8-Step Progress Tracker ({completedCount}/8)
        </button>
        <button
          onClick={() => setActiveTab("countdown")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "countdown"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> 60-Day Tax Exemption Simulator
        </button>
        <button
          onClick={() => setActiveTab("itv")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "itv"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" /> Valencia ITV Station Directory
        </button>
        <button
          onClick={() => setActiveTab("dossier")}
          className={`px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-t-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "dossier"
              ? "bg-stone-900 text-white"
              : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
          }`}
        >
          <Printer className="w-3.5 h-3.5" /> A4 Printable Master Package
        </button>
      </div>

      {/* Tab 1: 8-Step Interactive Progress Tracker */}
      {activeTab === "steps" && (
        <div className="space-y-3 print:hidden">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              Vehicle: <strong>{vehicle.makeModel}</strong> ({vehicle.currentPlate}) • CO₂: {vehicle.co2WltpGPerKm} g/km • CVF: {vehicle.fiscalHorsepowerCvf} • Estimated Market Value: €{vehicle.estimatedFiscalValueEur.toLocaleString()}
            </p>
          </div>

          <div className="space-y-2">
            {stepsState.map((step) => (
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
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStep(step.stepNumber);
                    }}
                    className="mt-0.5 text-stone-400 hover:text-emerald-700 min-h-[24px] min-w-[24px] flex items-center justify-center cursor-pointer"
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
                        Step {step.stepNumber}: {step.title}
                      </span>
                      <span className="bg-stone-100 text-stone-700 text-[10px] font-mono font-medium px-2 py-0.5 rounded-md border border-stone-200">
                        {step.authority}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">{step.notes}</p>
                    <div className="text-[11px] text-stone-500">
                      📄 <strong>Required:</strong> {step.requiredDocuments.join(" • ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:self-center shrink-0">
                  <span className="font-mono font-bold text-xs bg-stone-100 text-stone-800 px-2.5 py-1 rounded-xl border border-stone-200">
                    {step.estimatedFeeEur === 0 ? "€0 (Exempt)" : `€${step.estimatedFeeEur.toFixed(2)}`}
                  </span>
                  {step.portalUrl && (
                    <a
                      href={step.portalUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold px-2.5 py-1 rounded-xl bg-terracotta-50 hover:bg-terracotta-100 border border-terracotta-200 transition-colors"
                    >
                      Portal <ExternalLink className="w-3 h-3" />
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
              Empadronamiento to Modelo 06 Statutory Timeline
            </h4>
            <p className="text-xs text-stone-600 leading-relaxed">
              Under Spanish Ley 38/1992 Art. 66.1.d, vehicles imported as part of a change of permanent residence are 100% exempt from the Impuesto Especial Sobre Determinados Medios de Transporte (IEDMT), provided the exemption application (Modelo 06) is filed within <strong>60 statutory calendar days</strong> of municipal registration (Empadronamiento).
            </p>

            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-stone-700">Days Elapsed Since Empadronamiento:</span>
                <span className="font-mono font-bold text-stone-900 text-sm">{daysElapsed} days</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                value={daysElapsed}
                onChange={(e) => setDaysElapsed(parseInt(e.target.value, 10))}
                className="w-full accent-terracotta-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                <span>0 days (Empadronamiento Day)</span>
                <span>30 days</span>
                <span>60 days (Legal Deadline)</span>
                <span>90 days</span>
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
                    100% Tax Exemption Active (€{countdown.taxSavedEur.toLocaleString()} Saved)
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-700" />
                    Statutory Window Expired: Full IEDMT Tax Due (€{countdown.potentialTaxEur.toLocaleString()})
                  </>
                )}
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">
                Legal Basis: {countdown.exemptionLegalBasis} • Remaining Statutory Days: <strong>{countdown.statutoryDaysRemaining} days</strong>.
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
                    <p className="text-[11px] text-stone-500 font-serif italic">🕒 {station.schedule}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {station.specialties.map((spec, i) => (
                      <span
                        key={i}
                        className="bg-stone-100 text-stone-700 text-[10px] px-2 py-0.5 rounded-full font-mono border border-stone-200"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href={station.bookingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-stone-900 hover:bg-terracotta-600 text-white font-serif font-bold text-xs py-2 px-3 rounded-xl transition-colors text-center inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Book ITV Online <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Printable Master Package */}
      {activeTab === "dossier" && (
        <div className="space-y-3">
          <div className="flex justify-end print:hidden">
            <button
              onClick={() => (onPrint ? onPrint() : window.print())}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print DGT Master Dossier (A4)
            </button>
          </div>
          <DgtMatriculationDossierPrintView pkg={pkg} />
        </div>
      )}
    </div>
  );
}
