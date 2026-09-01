"use client";

import React, { useState } from "react";
import {
  CANONICAL_VEHICLE,
  buildMatriculationPackage,
  VehicleProfile,
} from "@/lib/calculators/dgt_matriculation";
import { DgtMatriculationDossierPrintView } from "./DgtMatriculationDossierPrintView";
import { Printer, X, ShieldCheck, Car, BadgePercent, Sparkles } from "lucide-react";

interface DgtMatriculationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DgtMatriculationModal({ isOpen, onClose }: DgtMatriculationModalProps) {
  const [vehicle, setVehicle] = useState<VehicleProfile>(CANONICAL_VEHICLE);
  const pkg = buildMatriculationPackage(vehicle, 10);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">
                Official DGT Spanish Vehicle Matriculation Dossier
              </h3>
              <p className="text-xs text-stone-500">
                Modelo 06 Tax Exemption (100% IEDMT Saving: €{pkg.totalExemptionSavingsEur.toLocaleString()}) & IVTM Valencia
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print DGT Dossier (PDF)
            </button>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable View */}
        <DgtMatriculationDossierPrintView pkg={pkg} />
      </div>
    </div>
  );
}
