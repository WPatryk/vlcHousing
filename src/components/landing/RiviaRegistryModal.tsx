"use client";

import React, { useState, useEffect } from "react";
import {
  Eye,
  Dog,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MapPin,
  Printer,
  X,
  ExternalLink,
  ShieldCheck,
  Building,
  Info,
} from "lucide-react";
import {
  calculateRiviaStatutoryCountdown,
  calculateRiviaRegistrationFees,
  validateRiviaPrerequisites,
  getRiviaTransferChecklist,
  getCentralValenciaVetClinics,
  getDefaultRiviaDossier,
  localizeClinicSchedule,
  RiviaDossierData,
  RiviaVetClinic,
} from "@/lib/calculators/rivia_registry";
import type { Pet } from "@/db/schema";
import { RiviaTransferRequestPrintView } from "./RiviaTransferRequestPrintView";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMoney, formatTripDate } from "@/lib/i18n/trip_format";

interface RiviaRegistryModalProps {
  isOpen: boolean;
  onClose: () => void;
  partner?: "Patryk" | "Marlena";
  flightOn: string;
  pet?: Pet;
}

type ModalTab = "countdown" | "checklist" | "clinics" | "dossier";

const STATUS_ACTION_KEYS = {
  healthy: "statusHealthy",
  urgent: "statusUrgent",
  critical: "statusCritical",
  expired: "statusExpired",
  completed: "statusCompleted",
} as const;

export function RiviaRegistryModal({
  isOpen,
  onClose,
  partner = "Marlena",
  flightOn,
  pet,
}: RiviaRegistryModalProps) {
  const { t, language } = useLanguage();
  const copy = t.riviaRegistry;
  const [activeTab, setActiveTab] = useState<ModalTab>("countdown");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [dossierData, setDossierData] = useState<RiviaDossierData>(() =>
    getDefaultRiviaDossier(partner, flightOn, pet)
  );
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [selectedArrivalDate, setSelectedArrivalDate] = useState(flightOn);

  useEffect(() => {
    setDossierData(getDefaultRiviaDossier(partner, flightOn, pet));
    setSelectedArrivalDate(flightOn);
  }, [partner, flightOn, pet]);

  // Modal Escape key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const countdown = selectedArrivalDate ? calculateRiviaStatutoryCountdown({ arrivalDate: selectedArrivalDate }) : undefined;
  const fees = calculateRiviaRegistrationFees(true);
  const validation = validateRiviaPrerequisites(dossierData, language);
  const checklist = getRiviaTransferChecklist(dossierData, language);
  const clinics = getCentralValenciaVetClinics(districtFilter);

  const handleSelectClinic = (clinic: RiviaVetClinic) => {
    setDossierData((prev) => ({
      ...prev,
      selectedClinic: clinic,
    }));
    setActiveTab("dossier");
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "healthy":
        return "bg-teal-100 text-teal-900 border-teal-300";
      case "urgent":
        return "bg-amber-100 text-amber-900 border-amber-300";
      case "critical":
        return "bg-orange-100 text-orange-900 border-orange-300";
      case "expired":
      default:
        return "bg-rose-100 text-rose-900 border-rose-300";
    }
  };

  return (
    <>
      <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rivia-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF8F5] w-full max-w-4xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh] my-auto">
        {/* Header */}
        <div className="bg-stone-900 text-white p-4 sm:p-5 flex justify-between items-center border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
              <Dog className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2
                id="rivia-modal-title"
                className="text-base sm:text-lg font-bold text-white tracking-tight"
              >
                {t.riviaRegistry.modalTitle}
              </h2>
              <p className="text-xs text-stone-400">
                {t.riviaRegistry.modalSubtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t.riviaRegistry.close}
            className="w-11 h-11 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer min-h-[44px] min-w-[44px]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-200 bg-stone-100/70 overflow-x-auto p-1.5 gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("countdown")}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === "countdown"
                ? "bg-white text-stone-900 shadow-xs border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Clock className="w-4 h-4 text-emerald-600" />
            {t.riviaRegistry.tabCountdown}
          </button>
          <button
            onClick={() => setActiveTab("checklist")}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === "checklist"
                ? "bg-white text-stone-900 shadow-xs border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {t.riviaRegistry.tabChecklist}
          </button>
          <button
            onClick={() => setActiveTab("clinics")}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === "clinics"
                ? "bg-white text-stone-900 shadow-xs border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Building className="w-4 h-4 text-emerald-600" />
            {t.riviaRegistry.tabClinics}
          </button>
          <button
            onClick={() => setActiveTab("dossier")}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === "dossier"
                ? "bg-white text-stone-900 shadow-xs border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Printer className="w-4 h-4 text-emerald-600" />
            {t.riviaRegistry.tabDossier}
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Tab 1: Countdown & Status HUD */}
          {activeTab === "countdown" && (
            <div className="space-y-4">
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{t.riviaRegistry.statutoryNotice}</span>
              </div>

              {/* Countdown Card */}
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {countdown ? (
                    <div>
                      <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                        {copy.daysRemainingLabel}
                      </span>
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-stone-900 mt-0.5">
                        {countdown.daysRemaining}
                      </div>
                      <span className="text-xs text-stone-500">
                        {copy.deadlineLabel} <strong>{formatTripDate(countdown.deadlineDate, language)}</strong>
                      </span>
                    </div>
                  ) : (
                    <p role="status" className="text-sm font-bold text-stone-900">{copy.arrivalMissing}</p>
                  )}

                  <div className="flex flex-col sm:items-end gap-1.5">
                    {countdown && (
                      <span
                        className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold border ${getStatusColor(
                          countdown.status
                        )}`}
                      >
                        {fillTemplate(copy[STATUS_ACTION_KEYS[countdown.status]], { days: countdown.daysRemaining })}
                      </span>
                    )}
                    <label className="text-[11px] text-stone-500 font-medium flex items-center gap-1.5 mt-1">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      {copy.arrivalDateLabel}:
                      <input
                        type="date"
                        value={selectedArrivalDate}
                        onChange={(e) => setSelectedArrivalDate(e.target.value)}
                        className="bg-stone-50 border border-stone-300 rounded px-2 py-1 text-xs font-mono font-medium min-h-[44px]"
                      />
                    </label>
                  </div>
                </div>

                {countdown && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-stone-500">
                    <span>{fillTemplate(copy.progressArrival, { date: formatTripDate(countdown.arrivalDate, language) })}</span>
                    <span>{fillTemplate(copy.progressElapsed, { percent: countdown.percentageElapsed })}</span>
                    <span>{fillTemplate(copy.progressDeadline, { date: formatTripDate(countdown.deadlineDate, language) })}</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-3 overflow-hidden border border-stone-200">
                    <div
                      className={`h-full transition-all duration-500 ${
                        countdown.status === "expired"
                          ? "bg-rose-600"
                          : countdown.status === "critical"
                          ? "bg-orange-500"
                          : countdown.status === "urgent"
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                      }`}
                      style={{ width: `${Math.min(100, countdown.percentageElapsed)}%` }}
                    />
                  </div>
                </div>
                )}
              </div>

              {/* Fee Breakdown */}
              <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  {t.riviaRegistry.feeSummaryTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                    <span className="text-stone-500 block text-[11px]">
                      {t.riviaRegistry.vetFeeLabel}
                    </span>
                    <strong className="text-sm font-bold text-stone-900 font-mono mt-0.5 block">
                      {formatMoney(fees.veterinaryRiviaFeeEur, language)}
                    </strong>
                    <span className="text-[10px] text-stone-400">{copy.vetFeeNote}</span>
                  </div>
                  <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                    <span className="text-stone-500 block text-[11px]">
                      {t.riviaRegistry.municipalFeeLabel}
                    </span>
                    <strong className="text-sm font-bold text-stone-900 font-mono mt-0.5 block">
                      {formatMoney(fees.municipalCensoFeeEur, language)}
                    </strong>
                    <span className="text-[10px] text-stone-400">{copy.municipalFeeNote}</span>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-emerald-800 block text-[11px] font-semibold">
                      {t.riviaRegistry.totalFeeLabel}
                    </span>
                    <strong className="text-base font-bold text-emerald-950 font-mono mt-0.5 block">
                      {formatMoney(fees.totalEstimatedFeeEur, language)}
                    </strong>
                    <span className="text-[10px] text-emerald-700">
                      {fillTemplate(copy.totalFeeNote, { pet: dossierData.pet.name || copy.unnamedPet })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Checklist */}
          {activeTab === "checklist" && (
            <div className="space-y-3">
              <div className="p-3 bg-white border border-stone-200 rounded-xl flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-800">
                  {validation.canProceed
                    ? t.riviaRegistry.prerequisitesMet
                    : t.riviaRegistry.missingPrerequisites}
                </span>
                {validation.warnings.length > 0 && (
                  <span className="text-[11px] text-amber-700 font-medium">
                    {validation.warnings[0]}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {checklist.map((step) => (
                  <div
                    key={step.id}
                    className="p-3.5 bg-white border border-stone-200 rounded-xl shadow-2xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold font-mono text-[10px] flex items-center justify-center">
                          {step.stepNumber}
                        </span>
                        <strong className="text-xs text-stone-900 font-bold">
                          {step.title}
                        </strong>
                      </div>
                      <span className="text-[10px] text-stone-500 font-medium">
                        {step.authority}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 pl-7 leading-relaxed">
                      {step.description}
                    </p>
                    {step.officialUrl && (
                      <div className="pl-7 pt-1">
                        <a
                          href={step.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold underline min-h-[44px]"
                        >
                          {step.officialUrl} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Valencia Vet Directory */}
          {activeTab === "clinics" && (
            <div className="space-y-4">
              {/* District Filter Buttons */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { id: "all", label: t.riviaRegistry.filterDistrictAll },
                  { id: "ruzafa", label: t.riviaRegistry.filterDistrictRuzafa },
                  { id: "botànic", label: t.riviaRegistry.filterDistrictBotanic },
                  { id: "gran vía", label: t.riviaRegistry.filterDistrictGranVia },
                  { id: "benimaclet", label: t.riviaRegistry.filterDistrictBenimaclet },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDistrictFilter(d.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      districtFilter === d.id
                        ? "bg-stone-900 text-white shadow-2xs"
                        : "bg-white text-stone-600 hover:text-stone-900 border border-stone-200"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Clinic Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {clinics.map((clinic) => {
                  const isSelected = dossierData.selectedClinic.id === clinic.id;
                  return (
                    <div key={clinic.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                        isSelected
                          ? "bg-emerald-50/60 border-emerald-400 shadow-xs"
                          : "bg-white border-stone-200 shadow-2xs hover:border-stone-300"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-start gap-1">
                          <h4 className="text-xs font-bold text-stone-950">
                            {clinic.name}
                          </h4>
                          {clinic.is24hEmergency && (
                            <span className="bg-rose-100 text-rose-800 border border-rose-200 text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0">
                              {copy.emergency24h}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-600 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span>
                            {clinic.address} ({clinic.district})
                          </span>
                        </div>
                        <div className="text-[10px] text-stone-500">
                          {fillTemplate(copy.clinicHours, { hours: localizeClinicSchedule(clinic.schedule, language) })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={`tel:${clinic.phone}`}
                          className="min-h-[44px] flex-1 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-stone-600" />
                          {clinic.phone}
                        </a>
                        <button
                          onClick={() => handleSelectClinic(clinic)}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? "bg-emerald-700 text-white"
                              : "bg-stone-900 hover:bg-stone-800 text-white"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isSelected
                            ? t.riviaRegistry.selectedClinicBadge
                            : t.riviaRegistry.selectClinic}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: Printable A4 Document */}
          {activeTab === "dossier" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-stone-100 p-3 rounded-xl border border-stone-200">
                <span className="text-xs font-medium text-stone-700">{copy.dossierLanguageNote}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-4 py-2 rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-amber-800" />
                    <span>{t.masterDossier.previewAction}</span>
                  </button>
                  <button
                    onClick={handlePrint}
                    className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    {t.riviaRegistry.printRequest}
                  </button>
                </div>
              </div>

              <div className="border border-stone-300 rounded-xl overflow-hidden shadow-sm bg-white p-2">
                <RiviaTransferRequestPrintView data={dossierData} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-stone-100 p-3.5 sm:p-4 border-t border-stone-200 flex justify-between items-center text-xs">
          <span className="text-stone-500 font-mono text-[11px]">
            {copy.ownerLabel} <strong>{dossierData.owner.fullName}</strong> • {copy.petLabel}{" "}
            <strong>{dossierData.pet.name || copy.unnamedPet}</strong>
          </span>
          <button
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {t.riviaRegistry.close}
          </button>
        </div>
      </div>
    </div>

    {isPreviewOpen && (
      <A4DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        dossierType="rivia_pet_registry"
        data={dossierData}
      >
        <RiviaTransferRequestPrintView data={dossierData} />
      </A4DocumentPreviewModal>
    )}
      </>
  );
}
