"use client";

import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";

import React, { useState, useEffect } from "react";
import {
  SipDossierData,
  ValenciaHealthCenter,
  PrimaryCareDoctor,
  SipCoveragePathway,
  getValenciaHealthCenters,
  findHealthCenterByNeighborhood,
  getAvailableDoctors,
  getSipEntitlementChecklist,
  validateSipPrerequisites,
  getDefaultSipDossier,
  localizeSipSchedule,
  OFFICIAL_SIP_PORTALS,
} from "@/lib/calculators/sip_healthcare";
import { SipHealthcareDossierPrintView } from "./SipHealthcareDossierPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import {
  Eye,
  HeartPulse,
  Stethoscope,
  Building2,
  UserCheck,
  FileText,
  Printer,
  X,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Phone,
  MapPin,
  Clock,
  ArrowRight,
  Hospital,
} from "lucide-react";

interface SipHealthcareModalProps {
  isOpen: boolean;
  onClose: () => void;
  partner?: "Patryk" | "Marlena";
  padronStatus?: "pending" | "appointment_booked" | "documents_submitted" | "completed";
}

type ModalTab = "pathway" | "health-center" | "dossier";

const SPECIALTY_KEYS = {
  "Medicina Familiar y Comunitaria": "specialtyFamily",
  "Pediatría": "specialtyPaediatrics",
} as const;

export function SipHealthcareModal({
  isOpen,
  onClose,
  partner = "Patryk",
  padronStatus = "pending",
}: SipHealthcareModalProps) {
  const { t, language } = useLanguage();
  const copy = t.sipHealthcare;
  const [activeTab, setActiveTab] = useState<ModalTab>("pathway");
  const [selectedPartner, setSelectedPartner] = useState<"Patryk" | "Marlena">(partner);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [dossierData, setDossierData] = useState<SipDossierData>(() =>
    getDefaultSipDossier(partner, "alta_autonomo")
  );

  // Keep dossier synced with partner and padron status
  useEffect(() => {
    setSelectedPartner(partner);
    setDossierData((prev) => ({
      ...getDefaultSipDossier(partner, prev.coveragePathway),
      isPadronCompleted: padronStatus === "completed",
    }));
  }, [partner, padronStatus]);

  // Modal Escape key listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const centers = getValenciaHealthCenters();
  const currentCenter = dossierData.assignedHealthCenter;
  const pathwayChecklist = getSipEntitlementChecklist(dossierData.coveragePathway, language);
  const validation = validateSipPrerequisites(dossierData, undefined, language);

  const handlePartnerChange = (newPartner: "Patryk" | "Marlena") => {
    setSelectedPartner(newPartner);
    setDossierData(getDefaultSipDossier(newPartner, dossierData.coveragePathway));
  };

  const handlePathwaySelect = (pathway: SipCoveragePathway) => {
    setDossierData((prev) => ({
      ...prev,
      coveragePathway: pathway,
    }));
  };

  const handleCenterSelect = (centerId: string) => {
    const center = centers.find((c) => c.id === centerId) || centers[0];
    setDossierData((prev) => ({
      ...prev,
      assignedHealthCenter: center,
      assignedDoctor: center.availableDoctors[0],
      submissionOffice: center.name,
    }));
  };

  const handleDoctorSelect = (doctor: PrimaryCareDoctor) => {
    setDossierData((prev) => ({
      ...prev,
      assignedDoctor: doctor,
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-stone-900">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 min-w-[16rem] items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-terracotta-100 flex items-center justify-center text-terracotta-700 shrink-0">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                  {copy.modalTitle}
                </h3>
                <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono uppercase">
                  Conselleria de Sanitat
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Partner Switcher */}
            <div className="flex bg-stone-100 p-0.5 rounded-full border border-stone-200">
              <button
                type="button"
                aria-pressed={selectedPartner === "Patryk"}
                onClick={() => handlePartnerChange("Patryk")}
                className={"min-h-[44px] px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer " + (selectedPartner === "Patryk" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-800")}
              >
                Patryk
              </button>
              <button
                type="button"
                aria-pressed={selectedPartner === "Marlena"}
                onClick={() => handlePartnerChange("Marlena")}
                className={"min-h-[44px] px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer " + (selectedPartner === "Marlena" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-800")}
              >
                Marlena
              </button>
            </div>

            <button
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-200 bg-white/70 px-4 sm:px-6 gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("pathway")}
            className={"py-3 px-3.5 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap min-h-[44px] " + (activeTab === "pathway" ? "border-terracotta-600 text-terracotta-900 font-bold" : "border-transparent text-stone-500 hover:text-stone-800")}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{copy.tabPathway}</span>
          </button>

          <button
            onClick={() => setActiveTab("health-center")}
            className={"py-3 px-3.5 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap min-h-[44px] " + (activeTab === "health-center" ? "border-terracotta-600 text-terracotta-900 font-bold" : "border-transparent text-stone-500 hover:text-stone-800")}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{copy.tabHealthCenter}</span>
          </button>

          <button
            onClick={() => setActiveTab("dossier")}
            className={"py-3 px-3.5 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap min-h-[44px] " + (activeTab === "dossier" ? "border-terracotta-600 text-terracotta-900 font-bold" : "border-transparent text-stone-500 hover:text-stone-800")}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{copy.tabDossier}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: Pathway & Prerequisites */}
          {activeTab === "pathway" && (
            <div className="space-y-4">
              {/* Only the padrón is known to the app; identity and entitlement papers are written in by hand. */}
              {validation.blockerMessage ? (
                <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-4 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 font-serif font-bold text-amber-950 text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{copy.missingPrerequisites}</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-xs text-amber-900 pl-1">
                    {validation.missingPrerequisites.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                  {validation.blockerMessage && (
                    <p className="text-[11px] text-amber-800 italic bg-white/70 p-2 rounded-xl border border-amber-200">
                      💡 {validation.blockerMessage}
                    </p>
                  )}
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-3.5 shadow-2xs flex items-center gap-2 text-xs text-emerald-900 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{copy.prerequisitesMet}</span>
                </div>
              )}

              {/* Pathway Selector Cards */}
              <div className="space-y-2">
                <label className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider block">
                  {copy.selectPathway}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: Alta Autónomo */}
                  <div
                    onClick={() => handlePathwaySelect("alta_autonomo")}
                    className={"p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 " + (dossierData.coveragePathway === "alta_autonomo" ? "bg-amber-50/60 border-amber-400 shadow-sm" : "bg-white border-stone-200 hover:border-stone-300 shadow-2xs")}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-stone-950">
                          {copy.pathwayAutonomoTitle}
                        </h4>
                        <span className="text-[9px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                          INSS / TGSS
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                        {copy.pathwayAutonomoDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={dossierData.coveragePathway === "alta_autonomo"}
                      onClick={() => handlePathwaySelect("alta_autonomo")}
                      className="min-h-[44px] flex items-center gap-1.5 text-xs font-semibold text-terracotta-700 pt-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{dossierData.coveragePathway === "alta_autonomo" ? copy.pathwayChosen : copy.pathwayChoose}</span>
                    </button>
                  </div>

                  {/* Option B: Polish S1 Form */}
                  <div
                    onClick={() => handlePathwaySelect("s1_polish_nfz")}
                    className={"p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 " + (dossierData.coveragePathway === "s1_polish_nfz" ? "bg-amber-50/60 border-amber-400 shadow-sm" : "bg-white border-stone-200 hover:border-stone-300 shadow-2xs")}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-stone-950">
                          {copy.pathwayS1Title}
                        </h4>
                        <span className="text-[9px] font-mono font-bold bg-sky-100 text-sky-900 px-2 py-0.5 rounded-full">
                          NFZ ➔ INSS
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                        {copy.pathwayS1Desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={dossierData.coveragePathway === "s1_polish_nfz"}
                      onClick={() => handlePathwaySelect("s1_polish_nfz")}
                      className="min-h-[44px] flex items-center gap-1.5 text-xs font-semibold text-terracotta-700 pt-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{dossierData.coveragePathway === "s1_polish_nfz" ? copy.pathwayChosen : copy.pathwayChoose}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Pathway Step-by-Step Guidance */}
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
                  <h4 className="text-xs font-serif font-bold text-stone-900">
                    {pathwayChecklist.title}
                  </h4>
                  <span className="text-[10px] font-mono text-stone-500">
                    {pathwayChecklist.authority}
                  </span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {pathwayChecklist.description}
                </p>

                <div className="space-y-2 pt-1">
                  {pathwayChecklist.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl flex items-start gap-2.5 text-xs"
                    >
                      <span className="w-5 h-5 rounded-full bg-terracotta-100 text-terracotta-800 font-bold font-mono text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {step.stepNumber}
                      </span>
                      <div className="flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <strong className="text-stone-900 font-semibold">{step.title}</strong>
                          <span className="text-[9px] font-mono text-stone-400">{step.authority}</span>
                        </div>
                        <p className="text-[11px] text-stone-600">{step.description}</p>
                        {step.officialUrl && (
                          <a
                            href={step.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="min-h-[44px] inline-flex items-center gap-1 text-[10.5px] font-semibold text-terracotta-700 hover:text-terracotta-900 cursor-pointer"
                          >
                            <span>{copy.openWebsite}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setActiveTab("health-center")}
                    className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{copy.nextHealthCenter}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Health Center & Primary Care Doctor */}
          {activeTab === "health-center" && (
            <div className="space-y-4">
              {/* Filter / Selector Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs">
                <div>
                  <label htmlFor="sip-health-center" className="text-xs font-bold text-stone-900 block">
                    {copy.selectNeighborhood}
                  </label>
                  <p className="text-[11px] text-stone-500">{copy.centerAssignedHint}</p>
                </div>
                <select
                  id="sip-health-center"
                  value={currentCenter.id}
                  onChange={(e) => handleCenterSelect(e.target.value)}
                  className="min-h-[44px] bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-medium text-stone-900 cursor-pointer"
                >
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.neighborhood})
                    </option>
                  ))}
                </select>
              </div>

              {/* Centro de Salud Details Card */}
              <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-stone-200/80 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-terracotta-700" />
                      <h4 className="text-sm font-serif font-bold text-stone-900">
                        {currentCenter.name}
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span>{currentCenter.address}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={"tel:" + currentCenter.phone}
                      className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-stone-600" />
                      <span>{currentCenter.phone}</span>
                    </a>
                  </div>
                </div>

                {/* PAC Emergency & Schedule Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-stone-900 font-semibold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-stone-600" /> {copy.regularHours}
                      </strong>
                      <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {copy.weekdayHoursBadge}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600">{localizeSipSchedule(currentCenter.schedule, language)}</p>
                    <p className="text-[10px] text-stone-500">{fillTemplate(copy.appointmentPhone, { phone: currentCenter.appointmentPhone })}</p>
                  </div>

                  <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-rose-950 font-semibold flex items-center gap-1">
                        <Hospital className="w-3.5 h-3.5 text-rose-700" /> {copy.pacEmergencyTitle}
                      </strong>
                      <span className="text-[10px] font-mono font-bold text-rose-900 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                        {copy.pac24hBadge}
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-900">{currentCenter.emergencyPointPac.name}</p>
                    <p className="text-[10.5px] text-rose-800">{localizeSipSchedule(currentCenter.emergencyPointPac.emergencySchedule, language)}</p>
                    <a
                      href={"tel:" + currentCenter.emergencyPointPac.phone}
                      className="inline-flex min-h-[44px] items-center gap-1 text-[10.5px] font-bold text-rose-800 hover:underline"
                    >
                      <Phone className="w-3 h-3" /> {currentCenter.emergencyPointPac.phone}
                    </a>
                  </div>
                </div>

                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs flex items-center justify-between gap-2">
                  <span className="text-stone-600">
                    {copy.hospitalRefLabel} <strong>{currentCenter.referenceHospital}</strong> ({currentCenter.hospitalAddress})
                  </span>
                  <a
                    href={OFFICIAL_SIP_PORTALS.citaPreviaSanitat}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1 bg-white hover:bg-stone-100 border border-stone-200 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-stone-800 transition-colors"
                  >
                    <span>{copy.bookCitaSanitat}</span>
                    <ExternalLink className="w-3 h-3 text-stone-500" />
                  </a>
                </div>
              </div>

              {/* Doctor Allocation List */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider">
                  {copy.assignedDoctorLabel}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentCenter.availableDoctors.map((doc) => {
                    const isSelected = dossierData.assignedDoctor.id === doc.id;

                    return (
                      <div key={doc.id}
                        className={"p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 " + (isSelected ? "bg-emerald-50/70 border-emerald-400 shadow-sm" : "bg-white border-stone-200 shadow-2xs hover:border-stone-300")}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1">
                            <strong className="text-xs font-bold text-stone-900">{doc.fullName}</strong>
                            <span className="text-[10px] font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
                              {doc.shift === "morning" ? copy.shiftMorning : copy.shiftAfternoon}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600">
                            {fillTemplate(copy.doctorRegistration, { number: doc.collegiateNumber })} • {copy[SPECIALTY_KEYS[doc.specialty]]}
                          </p>
                          <p className="text-[10px] text-stone-500">{doc.consultationRoom}</p>
                        </div>

                        <div className="pt-1 flex justify-end">
                          <button
                            onClick={() => handleDoctorSelect(doc)}
                            className={"min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 " + (isSelected ? "bg-emerald-700 text-white" : "bg-stone-900 hover:bg-stone-800 text-white")}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {isSelected ? copy.selectedDoctorBadge : copy.selectDoctor}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setActiveTab("dossier")}
                  className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>{copy.nextDossier}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: A4 SIP Dossier */}
          {activeTab === "dossier" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-100 p-3.5 rounded-2xl border border-stone-200">
                <div className="text-xs font-medium text-stone-700">
                  <span>{copy.dossierLanguageNote}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-4 py-2 rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-amber-800" />
                    <span>{t.masterDossier.previewAction}</span>
                  </button>
                  <button
                    onClick={handlePrint}
                    className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{copy.printDossier}</span>
                  </button>
                </div>
              </div>

              <div className="border border-stone-300 rounded-2xl overflow-hidden shadow-sm bg-white p-2">
                <SipHealthcareDossierPrintView data={dossierData} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-stone-100 p-3.5 sm:p-4 border-t border-stone-200 flex justify-between items-center text-xs">
          <span className="text-stone-500 font-mono text-[11px]">
            {copy.applicantLabel} <strong>{dossierData.applicant.partnerKey}</strong> • {copy.centerLabel}{" "}
            <strong>{dossierData.assignedHealthCenter.name}</strong> ({dossierData.assignedDoctor.fullName})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>

    {isPreviewOpen && (
      <A4DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        dossierType="sip_health"
        data={dossierData}
      >
        <SipHealthcareDossierPrintView data={dossierData} />
      </A4DocumentPreviewModal>
    )}
      </>
  );
}
