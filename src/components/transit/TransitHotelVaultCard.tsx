"use client";

import { useLanguage } from "@/lib/i18n/LanguageContext";
import React, { useState } from "react";
import {
  TransitHotel,
  calculateHotelVaultBudget,
  generateNavigationDeepLink,
  updateHotelBookingRef,
} from "@/lib/calculators/transit_hotels";
import { TransitHotelPassModal } from "./TransitHotelPassModal";
import {
  Building2,
  Dog,
  ShieldCheck,
  MapPin,
  Phone,
  Navigation,
  ExternalLink,
  QrCode,
  Edit2,
  Check,
  Calendar,
  Sparkles,
} from "lucide-react";

interface TransitHotelVaultCardProps {
  selectedPartner?: string;
}

export function TransitHotelVaultCard({ selectedPartner }: TransitHotelVaultCardProps) {
  const { t } = useLanguage();
  const [hotels, setHotels] = useState<TransitHotel[]>([]);
  const [selectedPassHotel, setSelectedPassHotel] = useState<TransitHotel | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRefVal, setEditRefVal] = useState("");

  const summary = calculateHotelVaultBudget(hotels);

  const handleStartEdit = (hotel: TransitHotel) => {
    setEditingId(hotel.id);
    setEditRefVal(hotel.bookingConfirmationRef);
  };

  const handleSaveEdit = (hotelId: string) => {
    if (editRefVal.trim()) {
      setHotels((prev) => updateHotelBookingRef(prev, hotelId, editRefVal.trim(), "confirmed"));
    }
    setEditingId(null);
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Building2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              Overnight Pet-Friendly Transit Hotel Vault & Check-in Pass
            </h3>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            {t.tripAnchors.noBookedStays}
          </p>
        </div>

        {/* Budget Badge */}
        <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2 text-right shadow-2xs self-start sm:self-auto">
          <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">
            {t.tripAnchors.savedStayBudget}
          </div>
          <div className="text-base font-serif font-bold text-amber-800 font-mono">
            €{summary.grandTotalHotelCostEur.toFixed(2)}
          </div>
          <div className="text-[10px] text-stone-500">
            Base €{summary.totalBaseCostEur} + Dog €{summary.totalPetFeesEur} + Parking €{summary.totalParkingFeesEur}
          </div>
        </div>
      </div>

      {hotels.length === 0 && <p className="text-sm text-stone-600">{t.tripAnchors.noBookedStays}</p>}
      {/* Hotel Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {hotels.map((hotel) => (
          <div
            key={hotel.id}
            className="flex flex-col justify-between bg-stone-50/70 border border-stone-200 rounded-2xl p-4 space-y-4 hover:shadow-xs transition-shadow"
          >
            {/* Top Night Pill & Name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono uppercase">
                  Night {hotel.nightNumber} • {hotel.locationCity}
                </span>
                <span className="text-xs">{hotel.country === "DE" ? "🇩🇪" : hotel.country === "FR" ? "🇫🇷" : "🇪🇸"}</span>
              </div>

              <h4 className="text-sm font-serif font-bold text-stone-900 leading-tight">
                {hotel.name}
              </h4>

              <p className="text-[11px] text-stone-500 flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                <span>{hotel.address}</span>
              </p>
            </div>

            {/* Middle Policy & Garage Details */}
            <div className="space-y-2 text-xs border-t border-stone-200/80 pt-3">
              {/* Pet Info */}
              <div className="flex items-center justify-between text-[11px] bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-2">
                <span className="flex items-center gap-1 font-semibold text-emerald-900">
                  <Dog className="w-3.5 h-3.5 text-emerald-700" /> Baron Allowed
                </span>
                <span className="font-mono font-bold text-emerald-900">
                  +€{hotel.petPolicy.dogFeePerNightEur}/night
                </span>
              </div>

              {/* Parking Info */}
              <div className="flex items-center justify-between text-[11px] bg-stone-100 border border-stone-200 rounded-xl p-2">
                <span className="flex items-center gap-1 font-semibold text-stone-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-stone-600" /> Monitored Parking
                </span>
                <span className="font-mono text-stone-700">
                  {hotel.parkingSecurity.parkingFeeEur === 0 ? "Included" : `+€${hotel.parkingSecurity.parkingFeeEur}`}
                </span>
              </div>

              {/* Booking Ref */}
              <div className="flex items-center justify-between text-[11px] bg-white border border-stone-200 rounded-xl p-2">
                <span className="text-stone-500 font-mono">Ref:</span>
                {editingId === hotel.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={editRefVal}
                      onChange={(e) => setEditRefVal(e.target.value)}
                      className="w-28 text-[11px] px-1.5 py-0.5 border border-stone-300 rounded font-mono"
                    />
                    <button
                      onClick={() => handleSaveEdit(hotel.id)}
                      className="min-h-[32px] px-2 bg-emerald-700 text-white rounded text-[10px] font-bold"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 font-mono font-bold text-amber-900">
                    <span>{hotel.bookingConfirmationRef}</span>
                    <button
                      onClick={() => handleStartEdit(hotel)}
                      className="min-h-[32px] px-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="space-y-2 border-t border-stone-200/80 pt-3">
              {/* Check-in QR Pass Button */}
              <button
                onClick={() => setSelectedPassHotel(hotel)}
                className="w-full min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" /> Check-in QR Pass
              </button>

              {/* Navigation Deep Links */}
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <a
                  href={generateNavigationDeepLink({ address: hotel.address, lat: hotel.coordinates.lat, lng: hotel.coordinates.lng, provider: "google" })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex flex-col items-center justify-center bg-white hover:bg-stone-100 border border-stone-200 rounded-xl font-medium text-stone-700 transition-colors"
                >
                  <Navigation className="w-3 h-3 text-amber-600 mb-0.5" />
                  Google
                </a>
                <a
                  href={generateNavigationDeepLink({ address: hotel.address, lat: hotel.coordinates.lat, lng: hotel.coordinates.lng, provider: "apple" })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex flex-col items-center justify-center bg-white hover:bg-stone-100 border border-stone-200 rounded-xl font-medium text-stone-700 transition-colors"
                >
                  <Navigation className="w-3 h-3 text-stone-700 mb-0.5" />
                  Apple
                </a>
                <a
                  href={generateNavigationDeepLink({ address: hotel.address, lat: hotel.coordinates.lat, lng: hotel.coordinates.lng, provider: "waze" })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex flex-col items-center justify-center bg-white hover:bg-stone-100 border border-stone-200 rounded-xl font-medium text-stone-700 transition-colors"
                >
                  <Navigation className="w-3 h-3 text-sky-600 mb-0.5" />
                  Waze
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Check-in Pass Modal */}
      <TransitHotelPassModal
        hotel={selectedPassHotel}
        isOpen={!!selectedPassHotel}
        onClose={() => setSelectedPassHotel(null)}
      />
    </div>
  );
}
