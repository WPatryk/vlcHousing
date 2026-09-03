"use client";

import React, { useMemo } from "react";
import {
  TransitHotel,
  generateHotelCheckinPass,
} from "@/lib/calculators/transit_hotels";
import { generateQrMatrix, generateQrSvgPath } from "@/lib/export/qr";
import {
  X,
  Printer,
  Building,
  MapPin,
  Phone,
  Calendar,
  ShieldCheck,
  Dog,
  Car,
  QrCode,
  CheckCircle2,
} from "lucide-react";

interface TransitHotelPassModalProps {
  hotel: TransitHotel | null;
  isOpen: boolean;
  onClose: () => void;
  guestNames?: string;
  dogName?: string;
  vehiclePlate?: string;
}

export function TransitHotelPassModal({
  hotel,
  isOpen,
  onClose,
  guestNames = "Patryk & Marlena",
  dogName = "Baron",
  vehiclePlate = "WI 9928X",
}: TransitHotelPassModalProps) {
  const pass = useMemo(() => {
    if (!hotel) return null;
    return generateHotelCheckinPass({
      hotel,
      guestNames,
      dogName,
      vehiclePlate,
    });
  }, [hotel, guestNames, dogName, vehiclePlate]);

  const qrSvgPath = useMemo(() => {
    if (!pass) return "";
    const matrix = generateQrMatrix(pass.qrPayload);
    return generateQrSvgPath(matrix, 160, 2);
  }, [pass]);

  React.useEffect(() => {
    if (!isOpen || !hotel) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, hotel, onClose]);

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen || !hotel || !pass) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Building className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-stone-900 text-sm">
                Overnight Hotel Check-in Pass
              </h3>
              <p className="text-[11px] text-stone-500 font-mono">
                Night {hotel.nightNumber} • {hotel.locationCity}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="min-h-[44px] min-w-[44px] text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-800 text-white hover:bg-amber-900 flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print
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

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Top Hotel Banner */}
          <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider font-mono">
                  Booking Confirmation
                </span>
                <h4 className="text-base font-serif font-bold text-stone-900">{hotel.name}</h4>
              </div>
              <span className="bg-amber-800 text-white font-mono text-xs font-bold px-2.5 py-1 rounded-lg">
                {hotel.bookingConfirmationRef}
              </span>
            </div>
            <p className="text-xs text-stone-600 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              {hotel.address}
            </p>
            <p className="text-xs text-stone-600 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              {hotel.phone}
            </p>
          </div>

          {/* QR Code & Check-in Details */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-stone-50 border border-stone-200 rounded-2xl">
            <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-2xs shrink-0">
              <svg
                viewBox="0 0 160 160"
                className="w-32 h-32 text-stone-900"
                fill="currentColor"
                shapeRendering="crispEdges"
              >
                <path d={qrSvgPath} />
              </svg>
            </div>

            <div className="space-y-2 text-xs w-full">
              <div className="flex justify-between border-b border-stone-200/80 pb-1.5">
                <span className="text-stone-500">Guests:</span>
                <strong className="text-stone-900">{pass.guestNames}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/80 pb-1.5">
                <span className="text-stone-500">Dog (Pet Pass):</span>
                <strong className="text-amber-900 flex items-center gap-1">
                  <Dog className="w-3.5 h-3.5 text-amber-700" /> {pass.dogName}
                </strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/80 pb-1.5">
                <span className="text-stone-500">Vehicle:</span>
                <strong className="text-stone-900 font-mono flex items-center gap-1">
                  <Car className="w-3.5 h-3.5 text-stone-500" /> {pass.vehiclePlate}
                </strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/80 pb-1.5">
                <span className="text-stone-500">Check-in Window:</span>
                <strong className="text-stone-900 font-mono">{pass.checkInWindow}</strong>
              </div>
            </div>
          </div>

          {/* Parking & Cargo Security Instructions */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-stone-900 font-serif font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Secure Vehicle & Cargo Parking Instructions
            </div>
            <p className="text-stone-600 leading-relaxed">
              {pass.parkingInstructions}
            </p>
            <p className="text-[11px] text-stone-500">
              {hotel.petPolicy.notes}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500 font-mono">
          <span>Pass ID: {pass.passId}</span>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified Pet Friendly
          </span>
        </div>
      </div>
    </div>
  );
}
