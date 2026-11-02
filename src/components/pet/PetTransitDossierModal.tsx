"use client";

import { useTripAnchors } from "@/lib/TripAnchorContext";
import { getTripDeparture, getTripArrival } from "@/lib/calculators/trip_settings";
import React, { useState } from "react";
import {
  CANONICAL_PET_PROFILE,
  validatePetTransitCompliance,
  getValenciaEmergencyVetClinics,
  PetProfile,
} from "@/lib/calculators/pet_transit_compliance";
import { PetTransitPassPrintView } from "./PetTransitPassPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Printer, X, ShieldCheck, HeartHandshake, AlertTriangle } from "lucide-react";

interface PetTransitDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PetTransitDossierModal({ isOpen, onClose }: PetTransitDossierModalProps) {
  const anchors = useTripAnchors();
  const { t } = useLanguage();
  const [pet, setPet] = useState<PetProfile>(CANONICAL_PET_PROFILE);
  const compliance = validatePetTransitCompliance(pet, getTripDeparture(anchors).slice(0, 10));
  const vetClinics = getValenciaEmergencyVetClinics();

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
      role="dialog"
      aria-modal="true"
      aria-label={t.petTransit.dossierTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none">
        {/* Modal Controls */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">
                {t.petTransit.dossierTitle}
              </h3>
              <p className="text-xs text-stone-500">
                {t.petTransit.dossierSubtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 min-h-[44px] rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> {t.petTransit.officialPetPassBtn}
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

        {/* Printable View */}
        <PetTransitPassPrintView
          pet={pet}
          compliance={compliance}
          vetClinics={vetClinics}
        />
      </div>
    </div>
  );
}
