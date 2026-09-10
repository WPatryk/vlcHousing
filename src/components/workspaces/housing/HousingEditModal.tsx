"use client";

import React, { useState, useEffect } from "react";
import { Property } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { validateHousingForm } from "@/lib/validation/form_validators";
import { showToast } from "@/lib/ui/toast_store";
import { Pencil, Trash2, X, Loader2 } from "lucide-react";

interface HousingEditModalProps {
  property: Property | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  isPending?: boolean;
}

export function HousingEditModal({
  property,
  isOpen,
  onClose,
  onSave,
  onDelete,
  isPending = false,
}: HousingEditModalProps) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) {
      setErrors({});
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !property) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const formInput = {
      title: fd.get("title") as string,
      price: fd.get("price") as string,
      neighborhood: fd.get("neighborhood") as string,
      usefulSqm: fd.get("usefulSqm") as string,
      bedrooms: fd.get("bedrooms") as string,
      bathrooms: fd.get("bathrooms") as string,
      guaranteeMonths: fd.get("guaranteeMonths") as string,
      assignedTo: fd.get("assignedTo") as string,
    };

    const validation = validateHousingForm(formInput);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({
        type: "error",
        message: isPl ? "Popraw błędy w formularzu mieszkania." : "Please correct the highlighted errors.",
      });
      return;
    }

    setErrors({});
    const data = {
      title: formInput.title.trim(),
      price: Number(formInput.price),
      neighborhood: formInput.neighborhood.trim(),
      bedrooms: Number(formInput.bedrooms || 2),
      bathrooms: Number(formInput.bathrooms || 1),
      usefulSqm: Number(formInput.usefulSqm || 75),
      additionalGuaranteeMonths: Number(formInput.guaranteeMonths || 0),
      assignedTo: formInput.assignedTo,
      status: fd.get("status") as string,
      sourceUrl: (fd.get("sourceUrl") as string)?.trim() || "",
      hasElevator: fd.get("hasElevator") === "on",
      hasTerrace: fd.get("hasTerrace") === "on",
      hasAc: fd.get("hasAc") === "on",
      allowsPets: fd.get("allowsPets") === "on",
      pros: (fd.get("pros") as string)?.trim() || undefined,
      cons: (fd.get("cons") as string)?.trim() || undefined,
    };
    onSave(property.id, data);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({property.title})
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-stone-700 font-semibold mb-1">{isPl ? "Tytuł Oferty *" : "Listing Title *"}</label>
            <input
              name="title"
              required
              defaultValue={property.title}
              placeholder="e.g. Sunny 2BR Apartment with Terrace"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
            />
            {errors.title && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.priceEur} *</label>
              <input
                name="price"
                type="number"
                required
                defaultValue={property.price}
                placeholder="1200"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[40px]"
              />
              {errors.price && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.price}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.district} *</label>
              <input
                name="neighborhood"
                required
                defaultValue={property.neighborhood || "Ruzafa (L'Eixample)"}
                placeholder="Ruzafa, Benimaclet..."
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.neighborhood && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.neighborhood}</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.roomsLabel}</label>
              <input
                name="bedrooms"
                type="number"
                defaultValue={property.bedrooms || 2}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.bedrooms && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.bedrooms}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.bathroomsLabel}</label>
              <input
                name="bathrooms"
                type="number"
                defaultValue={property.bathrooms || 1}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.bathrooms && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.bathrooms}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.surfaceLabel} (m²)</label>
              <input
                name="usefulSqm"
                type="number"
                defaultValue={property.usefulSqm || 75}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.usefulSqm && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.usefulSqm}</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.addedBy}</label>
              <select
                name="assignedTo"
                defaultValue={property.assignedTo || "Both"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer min-h-[40px]"
              >
                <option value="Both">👥 {t.common.jointBoth}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
              {errors.assignedTo && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.assignedTo}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.common.status}</label>
              <select
                name="status"
                defaultValue={property.status || "interested"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer min-h-[40px]"
              >
                <option value="interested">{t.housing.statusPending}</option>
                <option value="contacted">{isPl ? "Skontaktowano" : "Contacted"}</option>
                <option value="visited">{t.housing.statusViewing}</option>
                <option value="applied">{isPl ? "Aplikowano" : "Applied"}</option>
                <option value="accepted">{t.housing.statusAccepted}</option>
                <option value="rejected">{t.housing.statusRejected}</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{isPl ? "Gwarancja (Mies.)" : "Extra Guarantee"}</label>
              <input
                name="guaranteeMonths"
                type="number"
                max={2}
                min={0}
                defaultValue={property.additionalGuaranteeMonths || 0}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.guaranteeMonths && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.guaranteeMonths}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasElevator" defaultChecked={property.hasElevator ?? true} className="accent-terracotta-600 rounded" />
              {isPl ? "Winda" : "Has Elevator"}
            </label>
            <label className="flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasTerrace" defaultChecked={property.hasTerrace ?? true} className="accent-terracotta-600 rounded" />
              {isPl ? "Taras / Balkon" : "Has Terrace / Balcony"}
            </label>
            <label className="flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasAc" defaultChecked={property.hasAc ?? true} className="accent-terracotta-600 rounded" />
              {isPl ? "Klimatyzacja (AC)" : "Has AC"}
            </label>
            <label className="flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="allowsPets" defaultChecked={property.allowsPets ?? true} className="accent-terracotta-600 rounded" />
              {isPl ? "🐾 Zwierzęta Dozwolone" : "🐾 Allows Pets"}
            </label>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">{t.housing.urlLabel}</label>
            <input
              name="sourceUrl"
              defaultValue={property.sourceUrl || ""}
              placeholder="https://www.idealista.com/inmueble/..."
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono min-h-[40px]"
            />
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={() => onDelete(property.id)}
              className="px-3.5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer min-h-[44px]"
            >
              <Trash2 className="w-3.5 h-3.5" /> {isPl ? "Usuń Mieszkanie" : "Delete Property"}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer min-h-[44px]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isPending ? (isPl ? "Zapisywanie..." : "Saving...") : t.common.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
