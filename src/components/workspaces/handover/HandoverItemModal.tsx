"use client";

import { handoverLabel } from "@/lib/i18n/handover_labels";
import React from "react";
import { WarsawApartmentItem } from "@/db/schema";
import {
  WARSAW_ROOMS,
  WARSAW_ITEM_CATEGORIES,
  WARSAW_ITEM_CONDITIONS,
} from "@/lib/calculators/warsaw_inventory";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Building2, Pencil, X, Loader2 } from "lucide-react";
import { validateHandoverItemForm } from "@/lib/validation/form_validators";
import { translations } from "@/lib/i18n/translations";
import { showToast } from "@/lib/ui/toast_store";

export interface HandoverItemModalProps {
  isOpen: boolean;
  editingItem: WarsawApartmentItem | null;
  defaultRoom?: string;
  onClose: () => void;
  onSave: (data: {
    itemName: string;
    room: string;
    category: string;
    quantity: number;
    condition: string;
    estimatedValuePln: number;
    isEssential: boolean;
    notes: string;
  }) => Promise<void> | void;
  isPending?: boolean;
}

export function HandoverItemModal({
  isOpen,
  editingItem,
  defaultRoom = "Kitchen",
  onClose,
  onSave,
  isPending = false,
}: HandoverItemModalProps) {
  const { t, language } = useLanguage();
  const [isSaving, setIsSaving] = React.useState(false);
  const [hasSaveError, setHasSaveError] = React.useState(false);
  const isBusy = isPending || isSaving;
  const [errors, setErrors] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (!isOpen) {
      setErrors({});
      setHasSaveError(false);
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
      if (e.key === "Escape" && (isOpen || editingItem)) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, editingItem, onClose]);

  if (!isOpen && !editingItem) return null;

  const isEditing = Boolean(editingItem);
  const title = isEditing
    ? `${t.common.edit} (${editingItem?.itemName})`
    : t.warsawHandover.addItemBtn;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      itemName: ((fd.get("itemName") as string) || "").trim(),
      room: ((fd.get("room") as string) || defaultRoom).trim(),
      category: ((fd.get("category") as string) || "Furniture").trim(),
      quantity: Number(fd.get("quantity") || 1),
      condition: ((fd.get("condition") as string) || "good").trim(),
      estimatedValuePln: Number(fd.get("estimatedValuePln") || 0),
      isEssential: fd.get("isEssential") === "on",
      notes: ((fd.get("notes") as string) || "").trim(),
    };
    const validation = validateHandoverItemForm(data);
    if (!validation.isValid) {
      setErrors(Object.fromEntries(Object.keys(validation.errors).map(field => [field, true])));
      return;
    }
    setErrors({});
    setIsSaving(true);
    setHasSaveError(false);
    try {
      await onSave(data);
      showToast({ type: "success", message: (selectedLanguage) => {
        const copy = translations[selectedLanguage].handoverUI;
        return (isEditing ? copy.updated : copy.added).replace("{name}", () => data.itemName);
      }});
      onClose();
    } catch { setHasSaveError(true); } finally { setIsSaving(false); }
  };

  return (
    <div
      data-testid="handover-item-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={t.handoverUI.document}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            {isEditing ? (
              <Pencil className="w-4 h-4 text-terracotta-600" />
            ) : (
              <Building2 className="w-4 h-4 text-terracotta-600" />
            )}
            {title}
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs" onInvalid={(event) => {
          event.preventDefault();
          const field = event.target as HTMLInputElement;
          setErrors(previous => ({ ...previous, [field.name]: true }));
        }}>
          {hasSaveError && <p role="alert" className="text-rose-700">{t.handoverUI.failed}</p>}
          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {t.warsawHandover.itemName} *
            </label>
            <input
              name="itemName"
              aria-label={t.warsawHandover.itemName}
              required
              defaultValue={editingItem?.itemName || ""}
              placeholder={
                language === "pl"
                  ? "np. Zmywarka BOSCH SilencePlus 60cm"
                  : "e.g. BOSCH Dishwasher SilencePlus 60cm"
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[44px]"
            />
            {errors.itemName && <p className="text-rose-600 text-xs mt-1 font-medium">{t.handoverUI.itemNameError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.room} *
              </label>
              <select
                name="room"
              aria-label={t.warsawHandover.room}
                required
                defaultValue={editingItem?.room || defaultRoom}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[44px]"
              >
                {WARSAW_ROOMS.map((r) => (
                  <option key={r} value={r}>
                    {handoverLabel(r, t)}
                  </option>
                ))}
              </select>
              {errors.room && <p className="text-rose-600 text-xs mt-1 font-medium">{t.handoverUI.roomError}</p>}
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.category}
              </label>
              <select
                name="category"
              aria-label={t.warsawHandover.category}
                defaultValue={editingItem?.category || "Furniture"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[44px]"
              >
                {WARSAW_ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {handoverLabel(c, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.quantity}
              </label>
              <input
                name="quantity"
              aria-label={t.warsawHandover.quantity}
                type="number"
                min={1}
                defaultValue={editingItem?.quantity || 1}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono focus:outline-none focus:border-amber-500 min-h-[44px]"
              />
              {errors.quantity && <p className="text-rose-600 text-xs mt-1 font-medium">{t.handoverUI.quantityError}</p>}
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.condition}
              </label>
              <select
                name="condition"
              aria-label={t.warsawHandover.condition}
                defaultValue={editingItem?.condition || "good"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[44px]"
              >
                <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                <option value="good">{t.warsawHandover.conditionGood}</option>
                <option value="fair">{t.warsawHandover.conditionUsed}</option>
                <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
              </select>
              <p className="text-stone-500 mt-1">{t.handoverUI.conditionHelp}</p>
            </div>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {t.handoverUI.value}
            </label>
            <input
              name="estimatedValuePln"
              aria-label={t.handoverUI.value}
              type="number"
              min={0}
              step={10}
              defaultValue={editingItem?.estimatedValuePln || 0}
              placeholder="0"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono focus:outline-none focus:border-amber-500 min-h-[44px]"
            />
            {errors.estimatedValuePln && <p className="text-rose-600 text-xs mt-1 font-medium">{t.handoverUI.valueError}</p>}
          </div>

          <div>
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                name="isEssential"
                defaultChecked={editingItem ? (editingItem.isEssential ?? true) : true}
                className="rounded border-stone-300 accent-terracotta-600 cursor-pointer"
              />
              <span>
                {t.handoverUI.essential}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {t.warsawHandover.serialNumber} / {t.common.notes}
            </label>
            <textarea
              name="notes"
              aria-label={t.common.notes}
              rows={2}
              defaultValue={editingItem?.notes || ""}
              placeholder={
                language === "pl"
                  ? "np. SN: BOSCH-2023-8812, karta gwarancyjna w szufladzie..."
                  : "e.g. SN: BOSCH-2023-8812, warranty card in kitchen drawer..."
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer min-h-[44px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer shadow-sm min-h-[44px] flex items-center gap-1.5"
            >
              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isBusy ? t.shared.saving : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
