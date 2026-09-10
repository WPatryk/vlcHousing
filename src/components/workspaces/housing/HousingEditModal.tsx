"use client";

import React from "react";
import { Property } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Pencil, Trash2, X } from "lucide-react";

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
  isPending,
}: HousingEditModalProps) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";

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
    const data = {
      title: fd.get("title") as string,
      price: Number(fd.get("price")),
      neighborhood: fd.get("neighborhood") as string,
      bedrooms: Number(fd.get("bedrooms") || 2),
      bathrooms: Number(fd.get("bathrooms") || 1),
      usefulSqm: Number(fd.get("usefulSqm") || 75),
      additionalGuaranteeMonths: Number(fd.get("guaranteeMonths") || 0),
      assignedTo: fd.get("assignedTo") as string,
      status: fd.get("status") as string,
      sourceUrl: fd.get("sourceUrl") as string,
      hasElevator: fd.get("hasElevator") === "on",
      hasTerrace: fd.get("hasTerrace") === "on",
      hasAc: fd.get("hasAc") === "on",
      allowsPets: fd.get("allowsPets") === "on",
      pros: fd.get("pros") as string,
      cons: fd.get("cons") as string,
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
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
            />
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
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.district}</label>
              <input
                name="neighborhood"
                defaultValue={property.neighborhood || "Ruzafa (L'Eixample)"}
                placeholder="Ruzafa, Benimaclet..."
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.roomsLabel}</label>
              <input
                name="bedrooms"
                type="number"
                defaultValue={property.bedrooms || 2}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.bathroomsLabel}</label>
              <input
                name="bathrooms"
                type="number"
                defaultValue={property.bathrooms || 1}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
              />
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.surfaceLabel} (m²)</label>
              <input
                name="usefulSqm"
                type="number"
                defaultValue={property.usefulSqm || 75}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.housing.addedBy}</label>
              <select
                name="assignedTo"
                defaultValue={property.assignedTo || "Both"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer"
              >
                <option value="Both">👥 {t.common.jointBoth}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.common.status}</label>
              <select
                name="status"
                defaultValue={property.status || "interested"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer"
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
                defaultValue={property.additionalGuaranteeMonths || 0}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
              />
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
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono"
            />
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={() => onDelete(property.id)}
              className="px-3.5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> {isPl ? "Usuń Mieszkanie" : "Delete Property"}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
