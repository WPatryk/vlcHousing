"use client";

import React, { useState, useEffect } from "react";
import {
  getDefaultPadronData,
  getDefaultEx18Data,
  getDefaultApplicants,
  validatePadronPrerequisites,
  validateEx18Prerequisites,
  getTasa790Checklist,
  OFFICIAL_CITA_PREVIA_PORTALS,
  PadronDossierData,
  Ex18DossierData,
  ApplicantData,
} from "@/lib/calculators/cita_previa_dossier";
import { PadronDossierPrintView } from "./PadronDossierPrintView";
import { Ex18NieVerdeDossierPrintView } from "./Ex18NieVerdeDossierPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMoney } from "@/lib/i18n/trip_format";
import {
  Building,
  ShieldCheck,
  CreditCard,
  Printer,
  X,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  UserCheck,
  ArrowRight,
  Info,
} from "lucide-react";

interface CitaPreviaModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "padron" | "nie-verde" | "tasa790";
  padronStatus?: "pending" | "appointment_booked" | "documents_submitted" | "completed";
}

export function CitaPreviaModal({
  isOpen,
  onClose,
  initialTab = "padron",
  padronStatus = "pending",
}: CitaPreviaModalProps) {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"padron" | "nie-verde" | "tasa790">(initialTab);
  const [selectedPartner, setSelectedPartner] = useState<"Patryk" | "Marlena">("Patryk");
  const [padronData, setPadronData] = useState<PadronDossierData>(getDefaultPadronData());
  const [ex18Patryk, setEx18Patryk] = useState<Ex18DossierData>(getDefaultEx18Data("Patryk"));
  const [ex18Marlena, setEx18Marlena] = useState<Ex18DossierData>(getDefaultEx18Data("Marlena"));
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentEx18 = selectedPartner === "Patryk" ? ex18Patryk : ex18Marlena;
  const padronPrereqs = validatePadronPrerequisites(padronData);
  const ex18Prereqs = validateEx18Prerequisites(currentEx18, padronStatus);
  const tasaChecklist = getTasa790Checklist(2, language);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.citaPrevia.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-stone-900 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none print:max-h-none">
        {/* Modal Top Header */}
        <div className="p-4 sm:p-5 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-1 min-w-[16rem] items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-900 shrink-0">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                {t.citaPrevia.modalTitle}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">{t.citaPrevia.modalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {activeTab === "padron" ? t.citaPrevia.printPadronDossier : t.citaPrevia.printEx18Dossier}
              </span>
            </button>
            <button
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation Ribbon */}
        <div className="bg-stone-100/90 border-b border-stone-200 p-2 sm:px-6 flex items-center gap-2 overflow-x-auto print:hidden">
          <button
            onClick={() => {
              setActiveTab("padron");
              setShowPrintPreview(false);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer border ${
              activeTab === "padron"
                ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            <Building className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.citaPrevia.padronTab}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("nie-verde");
              setShowPrintPreview(false);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer border ${
              activeTab === "nie-verde"
                ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.citaPrevia.ex18Tab}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("tasa790");
              setShowPrintPreview(false);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer border ${
              activeTab === "tasa790"
                ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-sky-400" />
            <span>{t.citaPrevia.tasa790Tab}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 print:p-0 print:overflow-visible">
          {/* TAB 1: EMPADRONAMIENTO */}
          {activeTab === "padron" && (
            <div className="space-y-4">
              {/* Top Action Bar & Portal Link */}
              <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full">
                      Ajuntament de València
                    </span>
                    <span className="text-xs text-stone-500 font-mono">Trámite EX.PD.05</span>
                  </div>
                  <p className="text-xs text-stone-600 mt-1">{t.citaPrevia.padronOfficeHint}</p>
                </div>

                <a
                  href={OFFICIAL_CITA_PREVIA_PORTALS.valenciaSedePadron}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] bg-stone-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
                >
                  <span>{t.citaPrevia.bookValenciaSede}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                </a>
              </div>

              {/* Printable View */}
              <PadronDossierPrintView data={padronData} />
            </div>
          )}

          {/* TAB 2: NIE VERDE / EX-18 */}
          {activeTab === "nie-verde" && (
            <div className="space-y-4">
              {/* Prerequisite Blocker Alert if Padron is pending */}
              {padronStatus !== "completed" && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 space-y-2 shadow-2xs print:hidden animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-xs font-serif font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{t.citaPrevia.prerequisiteBlockerTitle}</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {t.citaPrevia.prerequisiteBlockerPadron}
                  </p>
                  <button
                    onClick={() => setActiveTab("padron")}
                    className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>{t.citaPrevia.goToPadron}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Partner Switcher & Portal Link */}
              <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-stone-700">{t.citaPrevia.partnerProfile}:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedPartner("Patryk")}
                      className={`px-3 py-1.5 min-h-[44px] rounded-full text-xs font-mono font-semibold transition-colors cursor-pointer border ${
                        selectedPartner === "Patryk"
                          ? "bg-amber-100 text-amber-950 border-amber-300"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      👤 Patryk Wieczorek
                    </button>
                    <button
                      onClick={() => setSelectedPartner("Marlena")}
                      className={`px-3 py-1.5 min-h-[44px] rounded-full text-xs font-mono font-semibold transition-colors cursor-pointer border ${
                        selectedPartner === "Marlena"
                          ? "bg-pink-100 text-pink-950 border-pink-300"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      👩 Marlena
                    </button>
                  </div>
                </div>

                <a
                  href={OFFICIAL_CITA_PREVIA_PORTALS.policiaNacionalNieVerde}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] bg-stone-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
                >
                  <span>{t.citaPrevia.bookPoliciaNie}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                </a>
              </div>

              {/* Printable View */}
              <Ex18NieVerdeDossierPrintView data={currentEx18} />
            </div>
          )}

          {/* TAB 3: TASA 790-012 BANK TRACKER */}
          {activeTab === "tasa790" && (
            <div className="space-y-4">
              {/* Tasa Summary Banner */}
              <div className="p-5 bg-white border border-stone-200 rounded-3xl shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center text-sky-800 font-bold font-mono text-xs">
                      790
                    </div>
                    <div>
                      <h4 className="text-sm font-serif font-bold text-stone-900">{t.citaPrevia.tasaHeading}</h4>
                      <p className="text-xs text-stone-500 font-mono">
                        {fillTemplate(t.citaPrevia.tasaFeePerPerson, {
                          fee: formatMoney(tasaChecklist.feePerApplicantEur, language),
                          total: formatMoney(tasaChecklist.totalFeeEur, language),
                          count: tasaChecklist.applicantsCount,
                        })}
                      </p>
                    </div>
                  </div>

                  <a
                    href={OFFICIAL_CITA_PREVIA_PORTALS.tasa790012}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
                  >
                    <span>{t.citaPrevia.generateTasa790}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-sky-200" />
                  </a>
                </div>

                {/* 4-Step Banking Procedure */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {tasaChecklist.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-3 bg-stone-50 border border-stone-200 rounded-2xl space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs text-stone-900">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 flex items-center justify-center font-mono text-[10px]">
                          {step.stepNumber}
                        </span>
                        <span>{step.title}</span>
                      </div>
                      <p className="text-[11px] text-stone-600 pl-6 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Participating Banks */}
                <div className="pt-2 border-t border-stone-200/80">
                  <span className="text-[11px] font-semibold text-stone-700 block mb-1.5">{t.citaPrevia.banksTitle}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {tasaChecklist.participatingBanks.map((bank) => (
                      <span
                        key={bank}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white border border-stone-200 text-stone-700 shadow-2xs"
                      >
                        {bank}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
