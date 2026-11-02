"use client";

import React, { useState, useEffect } from "react";
import { Property } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { validateHousingForm } from "@/lib/validation/form_validators";
import { Pencil, Trash2, X, Loader2 } from "lucide-react";
import { PROPERTY_STATUSES, housingFieldError, propertyStatusLabel } from "./housing_copy";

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
  const { t } = useLanguage();
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const fieldError = (field: string) => errors[field] && <p className="text-rose-600 text-xs mt-1 font-medium">{housingFieldError(field, t.housing)}</p>;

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
      setErrors(Object.fromEntries(Object.keys(validation.errors).map((field) => [field, true])));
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
      <div role="dialog" aria-modal="true" aria-label={t.housing.editTitle.replace("{title}", () => property.title)} className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Pencil className="w-4 h-4 text-terracotta-600" /> {t.housing.editTitle.replace("{title}", () => property.title)}
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3 text-xs">
          <div>
            <label htmlFor="housing-edit-title" className="block text-stone-700 font-semibold mb-1">{t.housing.titleLabel} <span aria-hidden="true">*</span></label>
            <input
              id="housing-edit-title"
              name="title"
              required
              defaultValue={property.title}
              placeholder={t.housing.titlePlaceholder}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
            />
            {fieldError("title")}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="housing-edit-price" className="block text-stone-700 font-semibold mb-1">{t.housing.priceEur} <span aria-hidden="true">*</span></label>
              <input
                id="housing-edit-price"
                name="price"
                type="number"
                required
                defaultValue={property.price}
                placeholder="1200"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[44px]"
              />
              {fieldError("price")}
            </div>
            <div>
              <label htmlFor="housing-edit-area" className="block text-stone-700 font-semibold mb-1">{t.housing.district} <span aria-hidden="true">*</span></label>
              <input
                id="housing-edit-area"
                name="neighborhood"
                required
                defaultValue={property.neighborhood || "Ruzafa (L'Eixample)"}
                placeholder={t.housing.areaPlaceholder}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
              {fieldError("neighborhood")}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="housing-edit-bedrooms" className="block text-stone-700 font-semibold mb-1">{t.housing.roomsLabel}</label>
              <input
                id="housing-edit-bedrooms"
                name="bedrooms"
                type="number"
                defaultValue={property.bedrooms || 2}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
              {fieldError("bedrooms")}
            </div>
            <div>
              <label htmlFor="housing-edit-bathrooms" className="block text-stone-700 font-semibold mb-1">{t.housing.bathroomsLabel}</label>
              <input
                id="housing-edit-bathrooms"
                name="bathrooms"
                type="number"
                defaultValue={property.bathrooms || 1}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
              {fieldError("bathrooms")}
            </div>
            <div>
              <label htmlFor="housing-edit-area-size" className="block text-stone-700 font-semibold mb-1">{t.housing.surfaceLabel}</label>
              <input
                id="housing-edit-area-size"
                name="usefulSqm"
                type="number"
                defaultValue={property.usefulSqm || 75}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
              {fieldError("usefulSqm")}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="housing-edit-added-by" className="block text-stone-700 font-semibold mb-1">{t.housing.addedBy}</label>
              <select
                id="housing-edit-added-by"
                name="assignedTo"
                defaultValue={property.assignedTo || "Both"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer min-h-[44px]"
              >
                <option value="Both">👥 {t.common.jointBoth}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
              {fieldError("assignedTo")}
            </div>
            <div>
              <label htmlFor="housing-edit-status" className="block text-stone-700 font-semibold mb-1">{t.common.status}</label>
              <select
                id="housing-edit-status"
                name="status"
                defaultValue={property.status || "interested"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer min-h-[44px]"
              >
                {PROPERTY_STATUSES.map((status) => <option key={status} value={status}>{propertyStatusLabel(status, t.housing)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="housing-edit-guarantee" className="block text-stone-700 font-semibold mb-1">{t.housing.extraGuarantee}</label>
              <input
                id="housing-edit-guarantee"
                name="guaranteeMonths"
                type="number"
                max={2}
                min={0}
                defaultValue={property.additionalGuaranteeMonths || 0}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px]"
              />
              {fieldError("guaranteeMonths")}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasElevator" defaultChecked={property.hasElevator ?? true} className="accent-terracotta-600 rounded" />
              {t.housing.lift}
            </label>
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasTerrace" defaultChecked={property.hasTerrace ?? true} className="accent-terracotta-600 rounded" />
              {t.housing.hasTerrace}
            </label>
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="hasAc" defaultChecked={property.hasAc ?? true} className="accent-terracotta-600 rounded" />
              {t.housing.airConditioning}
            </label>
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700">
              <input type="checkbox" name="allowsPets" defaultChecked={property.allowsPets ?? true} className="accent-terracotta-600 rounded" />
              🐾 {t.housing.petsAllowed}
            </label>
          </div>

          <div>
            <label htmlFor="housing-edit-link" className="block text-stone-700 font-semibold mb-1">{t.housing.urlLabel}</label>
            <input
              id="housing-edit-link"
              name="sourceUrl"
              defaultValue={property.sourceUrl || ""}
              placeholder="https://www.idealista.com/inmueble/..."
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono min-h-[44px]"
            />
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={() => onDelete(property.id)}
              className="px-3.5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer min-h-[44px]"
            >
              <Trash2 className="w-3.5 h-3.5" /> {t.housing.deleteHome}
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
                {isPending ? t.shared.saving : t.common.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
