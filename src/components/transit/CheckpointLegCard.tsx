"use client";

import React from "react";
import { TransitCheckpoint } from "@/lib/calculators/transit_execution";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CheckCircle2, Clock, MapPin, Building, ShieldAlert } from "lucide-react";

interface CheckpointLegCardProps {
  checkpoint: TransitCheckpoint;
  onToggleStatus: (id: string) => void;
}

export function CheckpointLegCard({ checkpoint, onToggleStatus }: CheckpointLegCardProps) {
  const { t } = useLanguage();
  const isCheckedIn = checkpoint.status === "checked_in";
  const isInProgress = checkpoint.status === "in_progress";

  const getStatusBadge = () => {
    if (isCheckedIn) {
      return (
        <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-700" /> {t.common.completed}
        </span>
      );
    }
    if (isInProgress) {
      return (
        <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-700" /> {t.common.inProgress}
        </span>
      );
    }
    return (
      <span className="bg-stone-100 text-stone-600 border border-stone-200 text-[10px] font-mono px-2 py-0.5 rounded-full">
        {t.common.pending}
      </span>
    );
  };

  return (
    <div
      className={`p-4 rounded-2xl border transition-all space-y-2.5 shadow-2xs ${
        isCheckedIn
          ? "bg-emerald-50/50 border-emerald-200 text-stone-800"
          : isInProgress
          ? "bg-amber-50/60 border-amber-300 text-stone-900 shadow-sm"
          : "bg-stone-50/70 border-stone-200 text-stone-700"
      }`}
    >
      <div className="flex justify-between items-center border-b border-stone-200/80 pb-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-amber-900">Day {checkpoint.day}</span>
          <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-stone-200">
            {checkpoint.country}
          </span>
        </div>
        {getStatusBadge()}
      </div>

      <div>
        <h4 className="font-semibold text-xs text-stone-900 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
          <span>{checkpoint.location}</span>
        </h4>
        <div className="flex items-center gap-3 text-[11px] text-stone-500 font-mono mt-1">
          <span>{checkpoint.distanceKm} km</span>
          <span>•</span>
          <span>Drive: {checkpoint.plannedDriveTime}</span>
        </div>
      </div>

      {checkpoint.hotelName && (
        <div className="bg-white p-2.5 rounded-xl border border-stone-200 text-[11px] space-y-1">
          <div className="font-medium text-stone-900 flex items-center gap-1">
            <Building className="w-3 h-3 text-stone-500" /> {checkpoint.hotelName}
          </div>
          <p className="text-[10px] text-stone-500 truncate">{checkpoint.hotelAddress}</p>
          <p className="text-[10px] text-emerald-800 font-medium">🔒 {checkpoint.parkingNotes}</p>
        </div>
      )}

      <div className="pt-1 flex justify-between items-center">
        <span className="text-[10px] text-stone-500 font-mono">
          {checkpoint.actualArrivalTime ? `Checked: ${checkpoint.actualArrivalTime}` : "Not logged"}
        </span>
        <button
          onClick={() => onToggleStatus(checkpoint.id)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
            isCheckedIn
              ? "bg-stone-200 text-stone-700 hover:bg-stone-300"
              : "bg-terracotta-600 text-white hover:bg-terracotta-700 shadow-2xs"
          }`}
        >
          {isCheckedIn ? "Reset" : "Check In"}
        </button>
      </div>
    </div>
  );
}
