"use client";

import React, { useState } from "react";
import { Property } from "@/db/schema";
import {
  CalendarClock,
  MapPin,
  Video,
  Building,
  User,
  Users,
  X,
  Calendar,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { validateViewingForm } from "@/lib/validation/form_validators";
import { showToast } from "@/lib/ui/toast_store";

interface ScheduleViewingModalProps {
  property: Property | null;
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (formData: {
    propertyId: number;
    viewingDate: string;
    viewingTime?: string;
    viewingType: "in_person" | "video";
    assignedTo?: string;
    location?: string;
    notes?: string;
    syncToTimeline?: boolean;
  }) => Promise<void>;
  isPending: boolean;
}

export function ScheduleViewingModal({
  property,
  isOpen,
  onClose,
  onSchedule,
  isPending,
}: ScheduleViewingModalProps) {
  const [viewingDate, setViewingDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [viewingTime, setViewingTime] = useState("17:00");
  const [viewingType, setViewingType] = useState<"in_person" | "video">("in_person");
  const [assignedTo, setAssignedTo] = useState(property?.assignedTo || "Both");
  const [location, setLocation] = useState(
    property?.address || property?.neighborhood || "Valencia"
  );
  const [notes, setNotes] = useState("");
  const [syncToTimeline, setSyncToTimeline] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (property) {
      setAssignedTo(property.assignedTo || "Both");
      setLocation(property.address || property.neighborhood || "Valencia");
    }
  }, [property]);

  React.useEffect(() => {
    if (!isOpen || !property) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, property, onClose]);

  if (!isOpen || !property) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateViewingForm({ viewingDate, viewingTime });
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({ type: "error", message: "Please select a valid appointment date and time slot." });
      return;
    }
    setErrors({});

    await onSchedule({
      propertyId: property.id,
      viewingDate,
      viewingTime,
      viewingType,
      assignedTo,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      syncToTimeline,
    });
    showToast({
      type: "success",
      message: `Viewing scheduled for "${property.title}" on ${viewingDate} at ${viewingTime}!`,
    });
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 my-8">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-stone-900">
                Schedule Valencia Property Viewing
              </h3>
              <p className="text-xs text-stone-500 truncate max-w-sm font-mono">
                {property.title} • €{property.price}/mo
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Viewing Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-stone-700 font-semibold">Viewing Format *</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setViewingType("in_person")}
                className={`py-2 px-3 min-h-[44px] rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  viewingType === "in_person"
                    ? "bg-amber-100 border-amber-300 text-terracotta-800 shadow-xs"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                }`}
              >
                <Building className="w-4 h-4" /> In-Person (Presencial)
              </button>
              <button
                type="button"
                onClick={() => setViewingType("video")}
                className={`py-2 px-3 min-h-[44px] rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  viewingType === "video"
                    ? "bg-sky-100 border-sky-300 text-sky-800 shadow-xs"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                }`}
              >
                <Video className="w-4 h-4" /> Virtual Video Walkthrough
              </button>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Appointment Date *</label>
              <input
                type="date"
                required
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[42px]"
              />
              {errors.viewingDate && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.viewingDate}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Time Slot *</label>
              <select
                value={viewingTime}
                onChange={(e) => setViewingTime(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[42px] cursor-pointer"
              >
                <option value="09:30">09:30 AM</option>
                <option value="10:30">10:30 AM</option>
                <option value="11:30">11:30 AM</option>
                <option value="12:30">12:30 PM</option>
                <option value="16:00">04:00 PM</option>
                <option value="17:00">05:00 PM</option>
                <option value="18:00">06:00 PM</option>
                <option value="19:00">07:00 PM</option>
              </select>
              {errors.viewingTime && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.viewingTime}</p>}
            </div>
          </div>

          {/* Partner & Location */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Assigned Partner</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[42px] cursor-pointer"
              >
                <option value="Both">👥 Both</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Meeting Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Calle Ruzafa 12"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[42px]"
              />
            </div>
          </div>

          {/* Notes & Questions to Ask */}
          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              Inspection Notes / Questions for Landlord
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ask about air conditioning inverter, community fee inclusion, fiber optic..."
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
            />
          </div>

          {/* Sync to Timeline & Calendar Checkbox */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between">
            <label className="flex items-center gap-2 font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToTimeline}
                onChange={(e) => setSyncToTimeline(e.target.checked)}
                className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500 accent-terracotta-600 w-4 h-4"
              />
              <span>Sync to Timeline & Calendar (.ics export with alarms)</span>
            </label>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm disabled:opacity-50"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isPending ? "Scheduling..." : "Schedule Viewing"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
