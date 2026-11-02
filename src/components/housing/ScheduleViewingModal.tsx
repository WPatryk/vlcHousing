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
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { formatTripDate } from "@/lib/i18n/trip_format";
import { housingFieldError } from "@/components/workspaces/housing/housing_copy";

const VIEWING_TIMES = ["09:30", "10:30", "11:30", "12:30", "16:00", "17:00", "18:00", "19:00"];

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
  }) => Promise<{ success: boolean }>;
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
  const { t } = useLanguage();
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [saveProblem, setSaveProblem] = useState<"refused" | "failed" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = isPending || isSaving;

  React.useEffect(() => {
    if (property) {
      setErrors({});
      setSaveProblem(null);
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
      setErrors(Object.fromEntries(Object.keys(validation.errors).map((field) => [field, true])));
      return;
    }
    setErrors({});
    setSaveProblem(null);
    setIsSaving(true);

    try {
      const result = await onSchedule({
        propertyId: property.id,
        viewingDate,
        viewingTime,
        viewingType,
        assignedTo,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        syncToTimeline,
      });
      if (!result.success) {
        setSaveProblem("refused");
        return;
      }
    } catch {
      setSaveProblem("failed");
      return;
    } finally {
      setIsSaving(false);
    }
    const title = property.title;
    showToast({
      type: "success",
      message: (language) => translations[language].housing.viewingSaved
        .replace("{date}", formatTripDate(viewingDate, language))
        .replace("{time}", viewingTime)
        .replace("{title}", () => title),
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
      <div role="dialog" aria-modal="true" aria-label={t.housing.viewingTitle} className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 my-8">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-serif font-bold text-stone-900">
                {t.housing.viewingTitle}
              </h3>
              <p className="text-xs text-stone-500 break-words max-w-full">
                {property.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
          {Object.keys(errors).map(field => <p key={field} role="alert" className="text-rose-600 text-xs">{housingFieldError(field, t.housing)}</p>)}
          {saveProblem && (
            <p role="alert" className="text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
              {{ refused: t.housing.viewingRefused, failed: t.shared.saveFailed }[saveProblem]}
            </p>
          )}
          {/* Viewing Type Selector */}
          <div className="space-y-1.5">
            <span className="block text-stone-700 font-semibold">{t.housing.viewingType}</span>
            <div role="group" aria-label={t.housing.viewingType} className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setViewingType("in_person")}
                aria-pressed={viewingType === "in_person"}
                className={`py-2 px-3 min-h-[44px] rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  viewingType === "in_person"
                    ? "bg-amber-100 border-amber-300 text-terracotta-800 shadow-xs"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                }`}
              >
                <Building className="w-4 h-4" /> {t.housing.inPerson}
              </button>
              <button
                type="button"
                onClick={() => setViewingType("video")}
                aria-pressed={viewingType === "video"}
                className={`py-2 px-3 min-h-[44px] rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  viewingType === "video"
                    ? "bg-sky-100 border-sky-300 text-sky-800 shadow-xs"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                }`}
              >
                <Video className="w-4 h-4" /> {t.housing.video}
              </button>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="viewing-date" className="block text-stone-700 font-semibold mb-1">{t.housing.viewingDate} <span aria-hidden="true">*</span></label>
              <input
                id="viewing-date"
                type="date"
                required
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="viewing-time" className="block text-stone-700 font-semibold mb-1">{t.housing.viewingTime} <span aria-hidden="true">*</span></label>
              <select
                id="viewing-time"
                value={viewingTime}
                onChange={(e) => setViewingTime(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[44px] cursor-pointer"
              >
                {VIEWING_TIMES.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </div>
          </div>

          {/* Partner & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="viewing-who" className="block text-stone-700 font-semibold mb-1">{t.housing.whoGoes}</label>
              <select
                id="viewing-who"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px] cursor-pointer"
              >
                <option value="Both">👥 {t.common.both}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
            </div>
            <div>
              <label htmlFor="viewing-place" className="block text-stone-700 font-semibold mb-1">{t.housing.location}</label>
              <input
                id="viewing-place"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.housing.locationPlaceholder}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
            </div>
          </div>

          {/* Notes & Questions to Ask */}
          <div>
            <label htmlFor="viewing-notes" className="block text-stone-700 font-semibold mb-1">
              {t.housing.viewingNotes}
            </label>
            <textarea
              id="viewing-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.housing.viewingNotesPlaceholder}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
            />
          </div>

          {/* Sync to Timeline & Calendar Checkbox */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between">
            <label className="min-h-[44px] flex items-center gap-2 font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToTimeline}
                onChange={(e) => setSyncToTimeline(e.target.checked)}
                className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500 accent-terracotta-600 w-4 h-4"
              />
              <span>{t.housing.addToTasks}</span>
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
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm disabled:opacity-50"
            >
              {(isBusy) && <Loader2 className="w-4 h-4 animate-spin" />}
              {isBusy ? t.shared.saving : t.housing.saveViewing}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
