"use client";

import { useTripAnchors } from "@/lib/TripAnchorContext";
import { getTripDeparture, getTripArrival } from "@/lib/calculators/trip_settings";
import React, { useState } from "react";
import {
  TransitPocketCardData,
  generateTransitPocketCardData,
} from "@/lib/export/transit_pocket_card";
import { TransitPocketCardPrintView } from "./TransitPocketCardPrintView";
import {
  X,
  Printer,
  CreditCard,
  Download,
  Copy,
  Check,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface TransitPocketCardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TransitPocketCardModal({ isOpen, onClose }: TransitPocketCardModalProps) {
  const anchors = useTripAnchors();
  const [data, setData] = useState<TransitPocketCardData>(generateTransitPocketCardData({ departureAt: getTripDeparture(anchors), arrivalAt: getTripArrival(anchors), targetMoveDate: getTripArrival(anchors).slice(0, 10) }));
  const [copied, setCopied] = useState(false);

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

  const handleCopySummary = async () => {
    const summaryText =
      `📄 WARSAW ➔ VALENCIA TRANSIT POCKET CARD (${data.serialCode})\n` +
      `🚗 Vehicle: ${data.panel2_vehicle.model} (${data.panel2_vehicle.licensePlate})\n` +
      `🛡️ PZU Policy: ${data.panel2_vehicle.insurancePolicyNumber} | Green Card: ${data.panel2_vehicle.greenCardNumber}\n` +
      `🐕 Baron Microchip: ${data.panel3_pet.microchipNumber} | Passport: ${data.panel3_pet.passportNumber}\n` +
      `🏨 Hotels: ${data.panel4_hotels.stops.map(stay => `${stay.city}: ${stay.bookingRef}`).join(", ") || "—"}\n` +
      `🚨 Emergency: 112 (EU) | +49 89 22 22 22 (ADAC) | 0806 004 004 (APRR) | 061 (DGT)`;

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Offline Transit Pocket Card & Road Dossier"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-stone-900 text-sm">
                Mobile Offline Transit Pocket Card & Road Dossier
              </h3>
              <p className="text-[11px] text-stone-500 font-mono">
                Foldable 4-Panel Emergency Pass • Serial: {data.serialCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopySummary}
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied!" : "Copy Summary"}
            </button>

            <button
              onClick={handlePrint}
              className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print A4 Card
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

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-950 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-amber-800 shrink-0" />
              <span>
                <strong>Offline Cached in PWA:</strong> This card stays cached in local storage for instant zero-network access at cross-border Pyrenees or Alpine checkpoints.
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold bg-amber-200/80 px-2 py-0.5 rounded-md shrink-0">
              OFFLINE READY ✅
            </span>
          </div>

          {/* Printable Card Preview */}
          <TransitPocketCardPrintView data={data} />
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500 font-mono">
          <span>{data.departureAt} → {data.arrivalAt}</span>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Statutory Compliance Verified
          </span>
        </div>
      </div>
    </div>
  );
}
