"use client";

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
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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
      setErrors(validation.errors);
      showToast({
        type: "error",
        message: language === "pl" ? "Uzupełnij wymagane pola przedmiotu." : "Please fill in all required item fields.",
      });
      return;
    }
    setErrors({});
    onSave(data);
    showToast({
      type: "success",
      message: isEditing
        ? (language === "pl" ? `Zaktualizowano "${data.itemName}"` : `Updated "${data.itemName}"`)
        : (language === "pl" ? `Dodano "${data.itemName}" do protokołu` : `Added "${data.itemName}" to protocol`),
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
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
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

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {t.warsawHandover.itemName} *
            </label>
            <input
              name="itemName"
              required
              defaultValue={editingItem?.itemName || ""}
              placeholder={
                language === "pl"
                  ? "np. Zmywarka BOSCH SilencePlus 60cm"
                  : "e.g. BOSCH Dishwasher SilencePlus 60cm"
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[40px]"
            />
            {errors.itemName && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.itemName}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.room} *
              </label>
              <select
                name="room"
                required
                defaultValue={editingItem?.room || defaultRoom}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[40px]"
              >
                {WARSAW_ROOMS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {errors.room && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.room}</p>}
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.category}
              </label>
              <select
                name="category"
                defaultValue={editingItem?.category || "Furniture"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[40px]"
              >
                {WARSAW_ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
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
                type="number"
                min={1}
                defaultValue={editingItem?.quantity || 1}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono focus:outline-none focus:border-amber-500 min-h-[40px]"
              />
              {errors.quantity && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.quantity}</p>}
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.warsawHandover.condition}
              </label>
              <select
                name="condition"
                defaultValue={editingItem?.condition || "good"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 focus:outline-none focus:border-amber-500 min-h-[40px]"
              >
                <option value="brand_new">{t.warsawHandover.conditionNew}</option>
                <option value="good">{t.warsawHandover.conditionGood}</option>
                <option value="fair">{t.warsawHandover.conditionUsed}</option>
                <option value="needs_repair">{t.warsawHandover.conditionDamaged}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {language === "pl" ? "Szacowana Wartość (PLN)" : "Estimated Replacement Value (PLN)"}
            </label>
            <input
              name="estimatedValuePln"
              type="number"
              min={0}
              step={10}
              defaultValue={editingItem?.estimatedValuePln || 0}
              placeholder="0"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono focus:outline-none focus:border-amber-500 min-h-[40px]"
            />
            {errors.estimatedValuePln && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.estimatedValuePln}</p>}
          </div>

          <div>
            <label className="flex items-center gap-2 text-stone-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                name="isEssential"
                defaultChecked={editingItem ? (editingItem.isEssential ?? true) : true}
                className="rounded border-stone-300 accent-terracotta-600 cursor-pointer"
              />
              <span>
                {language === "pl"
                  ? "Element kluczowy protokołu zdawczo-odbiorczego"
                  : "Essential Item for Handover Protocol (*Element kluczowy protokołu*)"}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {t.warsawHandover.serialNumber} / {t.common.notes}
            </label>
            <textarea
              name="notes"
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
              disabled={isPending}
              className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer shadow-sm min-h-[44px] flex items-center gap-1.5"
            >
              {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isPending ? (language === "pl" ? "Zapisywanie..." : "Saving...") : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
