"use client";

import React, { useState } from "react";
import {
  TransitCheckpoint,
  getRouteAEmergencyContacts,
  getTollTransponderGuide,
} from "@/lib/calculators/transit_execution";
import { RoadTripEmergencyPrintView } from "./RoadTripEmergencyPrintView";
import { Printer, X } from "lucide-react";

interface RoadTripEmergencyModalProps {
  checkpoints: TransitCheckpoint[];
  isOpen: boolean;
  onClose: () => void;
}

export function RoadTripEmergencyModal({
  checkpoints,
  isOpen,
  onClose,
}: RoadTripEmergencyModalProps) {
  if (!isOpen) return null;

  const emergencyContacts = getRouteAEmergencyContacts();
  const transponderGuide = getTollTransponderGuide();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3 print:hidden">
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              Road Trip Emergency & Assistance Dossier
            </h3>
            <p className="text-xs text-stone-500">
              High-fidelity single-page printable emergency card for vehicle glovebox.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Dossier (PDF)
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
        <RoadTripEmergencyPrintView
          checkpoints={checkpoints}
          emergencyContacts={emergencyContacts}
          transponderGuide={transponderGuide}
        />
      </div>
    </div>
  );
}
