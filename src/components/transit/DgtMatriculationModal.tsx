"use client";

import React, { useState, useEffect } from "react";
import { buildMatriculationPackage } from "@/lib/calculators/dgt_matriculation";
import { DgtMatriculationManager } from "./DgtMatriculationManager";
import { DgtMatriculationDossierPrintView } from "./DgtMatriculationDossierPrintView";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { Printer, X, Car, Eye } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface DgtMatriculationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DgtMatriculationModal({ isOpen, onClose }: DgtMatriculationModalProps) {
  const { t } = useLanguage();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPreviewOpen) {
          setIsPreviewOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isPreviewOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.dgtMatriculation.modalTitle}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
      >
        <div className="bg-white border border-stone-200 rounded-3xl max-w-5xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none print:max-h-none">
          {/* Modal Header */}
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-200 pb-3 print:hidden sticky top-0 bg-white z-10">
            <div className="flex flex-1 min-w-[16rem] items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                  {t.dgtMatriculation.modalTitle}
                </h3>
                <p className="text-xs text-stone-500">
                  {t.dgtMatriculation.modalSubtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-amber-800" /> {t.masterDossier.previewAction}
              </button>
              <button
                onClick={handlePrint}
                className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {t.dgtMatriculation.print}
              </button>
              <button
                onClick={onClose}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Manager Component */}
          <DgtMatriculationManager onPrint={handlePrint} />
        </div>
      </div>

      {isPreviewOpen && (
        <A4DocumentPreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          dossierType="dgt_matriculation"
        >
          <DgtMatriculationDossierPrintView pkg={buildMatriculationPackage()} />
        </A4DocumentPreviewModal>
      )}
    </>
  );
}
