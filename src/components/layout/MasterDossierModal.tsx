"use client";

import React, { useState } from "react";
import {
  getMasterDossierCatalog,
  calculateMasterDossierBundleSummary,
  MasterDossierItem,
} from "@/lib/export/master_dossier";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  FileCheck2,
  Printer,
  X,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Building,
  Car,
  Dog,
  Scale,
  Calendar,
  Layers,
} from "lucide-react";

interface MasterDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDossier?: (dossierId: string) => void;
}

export function MasterDossierModal({
  isOpen,
  onClose,
  onOpenDossier,
}: MasterDossierModalProps) {
  const { t, language } = useLanguage();
  const [dossiers] = useState<MasterDossierItem[]>(getMasterDossierCatalog());

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = calculateMasterDossierBundleSummary("2026-11-15", dossiers);

  const getDossierIcon = (category: string) => {
    switch (category) {
      case "housing":
        return <Scale className="w-4 h-4 text-amber-700" />;
      case "warsaw":
        return <Building className="w-4 h-4 text-amber-700" />;
      case "pet":
        return <Dog className="w-4 h-4 text-emerald-700" />;
      case "transit":
        return <Car className="w-4 h-4 text-sky-700" />;
      case "landing":
        return <ShieldCheck className="w-4 h-4 text-terracotta-700" />;
      default:
        return <FileCheck2 className="w-4 h-4 text-stone-700" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.masterDossier.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-stone-900">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-white border-b border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-900 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                {t.masterDossier.modalTitle}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">{t.masterDossier.modalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> {t.masterDossier.printAll}
            </button>
            <button
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Summary KPIs */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
              <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                {t.masterDossier.totalDossiers}
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 mt-0.5">
                {summary.totalDossiers}
              </div>
            </div>

            <div className="p-3.5 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
              <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                {t.masterDossier.readiness}
              </span>
              <div className="text-xl font-serif font-bold text-emerald-800 mt-0.5 flex items-center justify-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> {summary.readyDossiersCount}/{summary.totalDossiers}
              </div>
            </div>

            <div className="p-3.5 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
              <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                {t.masterDossier.totalPages}
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 mt-0.5">
                ~{summary.totalPagesEstimate} {t.masterDossier.pages}
              </div>
            </div>
          </div>

          {/* Dossiers List */}
          <div className="space-y-3">
            <h4 className="text-xs font-serif font-bold uppercase tracking-wider text-stone-900">
              {t.masterDossier.binderCatalog}
            </h4>

            <div className="space-y-2.5">
              {dossiers.map((d) => {
                const title = language === "pl" ? d.titlePl : d.titleEn;
                const subtitle = language === "pl" ? d.subtitlePl : d.subtitleEn;

                return (
                  <div
                    key={d.id}
                    className="p-4 bg-white border border-stone-200/90 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-300 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-stone-100 flex items-center justify-center shrink-0 mt-0.5">
                        {getDossierIcon(d.category)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-xs font-serif font-bold text-stone-900">
                            {title}
                          </strong>
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                            {d.jurisdiction}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      <span className="text-[10px] font-mono text-stone-400">
                        {d.pagesEstimate} {d.pagesEstimate === 1 ? "page" : "pages"}
                      </span>
                      <button
                        onClick={() => {
                          if (onOpenDossier) onOpenDossier(d.id);
                          window.print();
                        }}
                        className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-stone-600" />
                        <span>Print</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
