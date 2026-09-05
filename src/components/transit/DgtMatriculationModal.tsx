"use client";

import React from "react";
import { DgtMatriculationManager } from "./DgtMatriculationManager";
import { Printer, X, Car } from "lucide-react";

interface DgtMatriculationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DgtMatriculationModal({ isOpen, onClose }: DgtMatriculationModalProps) {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-5xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none print:max-h-none">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3 print:hidden sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                Official DGT Spanish Vehicle Matriculation Hub
              </h3>
              <p className="text-xs text-stone-500">
                Modelo 06 Tax Exemption (Ley 38/1992 Art. 66.1.d), ITV Station Directory & 8-Step Tracker
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Dossier (PDF)
            </button>
            <button
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Manager Component */}
        <DgtMatriculationManager onPrint={handlePrint} />
      </div>
    </div>
  );
}

