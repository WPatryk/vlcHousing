"use client";

import React, { useState, useEffect } from "react";
import { CargoBox } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Box, Pencil, X, Loader2, Info } from "lucide-react";
import { validateCargoBoxForm } from "@/lib/validation/form_validators";
import { showToast } from "@/lib/ui/toast_store";
import {
  CARRIER_REGISTRY,
  resolveCarrier,
} from "@/lib/calculators/cargo_budget";

export interface CargoFormData {
  boxNumber: string;
  channel: string;
  title: string;
  trackingCode?: string;
  trackingUrl?: string;
  carrierName?: string;
  weightKg?: number;
  volumeM3?: number;
  destinationRoom?: string;
  assignedTo?: string;
  priority?: string;
  estimatedValueEur?: number;
  notes?: string;
  placement?: string;
}

export interface CargoBoxFormModalProps {
  isOpen: boolean;
  editingBox: CargoBox | null;
  onClose: () => void;
  onSubmit: (data: CargoFormData, isEdit: boolean, boxId?: number) => void;
  isPending?: boolean;
  isRoofBoxFitted?: boolean;
}

const boxChannel = (fd: FormData) => (fd.get("channel") as string) || "Car Trunk";

export function CargoBoxFormModal({
  isOpen,
  editingBox,
  onClose,
  onSubmit,
  isPending = false,
  isRoofBoxFitted = true,
}: CargoBoxFormModalProps) {
  const { t, language } = useLanguage();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [carrierInput, setCarrierInput] = useState<string>(
    editingBox?.carrierName || "InPost (Kurier)"
  );

  const [channelInput, setChannelInput] = useState<string>(editingBox?.channel || "Car Trunk");

  useEffect(() => {
    if (editingBox) {
      setCarrierInput(editingBox.carrierName || "InPost (Kurier)");
      setChannelInput(editingBox.channel || "Car Trunk");
    } else {
      setCarrierInput("InPost (Kurier)");
      setChannelInput("Car Trunk");
    }
  }, [editingBox, isOpen]);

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

  if (!isOpen) return null;

  const isEdit = Boolean(editingBox);
  const resolvedCarrier = resolveCarrier(carrierInput);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const boxInput: CargoFormData = {
      boxNumber: ((fd.get("boxNumber") as string) || "").trim(),
      channel: (fd.get("channel") as string) || "Car Trunk",
      title: ((fd.get("title") as string) || "").trim(),
      carrierName: ((fd.get("carrierName") as string) || "InPost (Kurier)").trim(),
      trackingCode: (fd.get("trackingCode") as string)?.trim() || undefined,
      trackingUrl: (fd.get("trackingUrl") as string)?.trim() || undefined,
      weightKg: Number(fd.get("weightKg") || 0),
      destinationRoom: (fd.get("destinationRoom") as string)?.trim() || undefined,
      assignedTo: (fd.get("assignedTo") as string) || "Both",
      priority: (fd.get("priority") as string) || "medium",
      placement: boxChannel(fd) === "Car Trunk" ? ((fd.get("placement") as string) || "trunk") : "trunk",
      notes: (fd.get("notes") as string)?.trim() || undefined,
    };
    const validation = validateCargoBoxForm(boxInput);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({
        type: "error",
        message: language === "pl" ? "Uzupełnij wymagane pola kartonu." : "Please correct box form errors.",
      });
      return;
    }
    setErrors({});
    onSubmit(boxInput, isEdit, editingBox?.id);
    showToast({
      type: "success",
      message: isEdit
        ? (language === "pl" ? `Zaktualizowano ${boxInput.title}` : `Updated ${boxInput.title}`)
        : (language === "pl" ? `Dodano ${boxInput.boxNumber} do ładunku` : `Added ${boxInput.boxNumber} to cargo`),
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
            {isEdit ? (
              <>
                <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({editingBox?.title})
              </>
            ) : (
              <>
                <Box className="w-4 h-4 text-terracotta-600" /> {t.cargo.addBoxBtn}
              </>
            )}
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {language === "pl" ? "Numer Kartonu / ID *" : "Box / Item ID *"}
              </label>
              <input
                name="boxNumber"
                required
                defaultValue={editingBox?.boxNumber || ""}
                placeholder="e.g. Box #10"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
              {errors.boxNumber && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.boxNumber}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.cargo.filterChannel} *
              </label>
              <select
                name="channel"
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
              >
                <option value="Car Trunk">{t.cargo.channelTrunk}</option>
                <option value="Courier Freight">{t.cargo.channelCourier}</option>
                <option value="Sell WAW">{t.cargo.channelSell}</option>
                <option value="Buy VLC">{t.cargo.channelBuy}</option>
              </select>
            </div>
          </div>

          {channelInput === "Car Trunk" && (
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.cargo.placementLabel}</label>
              <select
                name="placement"
                defaultValue={editingBox?.placement || "trunk"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px] cursor-pointer"
              >
                <option value="trunk">{t.cargo.placementTrunk}</option>
                <option value="cabin">{t.cargo.placementCabin}</option>
                {(isRoofBoxFitted || editingBox?.placement === "roof_box") && (
                  <option value="roof_box">
                    {isRoofBoxFitted ? t.cargo.placementRoofBox : t.cargo.placementRoofBoxNotFitted}
                  </option>
                )}
              </select>
            </div>
          )}

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {language === "pl" ? "Opis / Zawartość Kartonu *" : "Item Title / Description *"}
            </label>
            <input
              name="title"
              required
              defaultValue={editingBox?.title || ""}
              placeholder={language === "pl" ? "np. Zimowe kurtki i buty trekkingowe" : "e.g. Winter Coats & Snow Boots"}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
            />
            {errors.title && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {language === "pl" ? "Przewoźnik" : "Courier Carrier"}
              </label>
              <select
                name="carrierName"
                value={carrierInput}
                onChange={(e) => setCarrierInput(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
              >
                <option value="InPost (Kurier)">InPost (Kurier) — max 30.0 kg</option>
                <option value="InPost (Paczkomat)">InPost (Paczkomat) — max 25.0 kg</option>
                <option value="DPD">DPD — max 31.5 kg</option>
                <option value="DHL">DHL — max 31.5 kg</option>
                <option value="GLS">GLS — max 31.5 kg</option>
                <option value="Other">Inny przewoźnik / Other — max 31.5 kg</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {language === "pl" ? "Numer Przesyłki" : "Tracking Code"}
              </label>
              <input
                name="trackingCode"
                defaultValue={editingBox?.trackingCode || ""}
                placeholder={resolvedCarrier.id.includes("inpost") ? "24 cyfry / e.g. 5200..." : "e.g. 0192837205"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
              />
            </div>
          </div>

          {/* Dynamic Weight Cap Helper Hint */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-800 rounded-xl text-[11px] font-mono border border-sky-200">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span>
              {language === "pl"
                ? `Limit wagi dla wybranego przewoźnika: ${resolvedCarrier.maxWeightKg} kg (${resolvedCarrier.name})`
                : `Max weight limit for selected carrier: ${resolvedCarrier.maxWeightKg} kg (${resolvedCarrier.name})`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Waga (kg)" : "Weight (kg)"}</label>
              <input
                name="weightKg"
                type="number"
                step="0.5"
                defaultValue={editingBox?.weightKg ?? 15}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono min-h-[40px]"
              />
              {errors.weightKg && <p className="text-rose-600 text-xs mt-1 font-medium">{errors.weightKg}</p>}
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{t.common.assigned}</label>
              <select
                name="assignedTo"
                defaultValue={editingBox?.assignedTo || "Both"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
              >
                <option value="Both">👥 {t.common.jointBoth}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-700 font-semibold mb-1">{language === "pl" ? "Priorytet" : "Priority"}</label>
              <select
                name="priority"
                defaultValue={editingBox?.priority || "medium"}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px] cursor-pointer"
              >
                <option value="high">{language === "pl" ? "Pilne (Pierwsza Noc)" : "High (First Night)"}</option>
                <option value="medium">{t.common.medium}</option>
                <option value="low">{t.common.low}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">
              {language === "pl" ? "Docelowy Pokój w Walencji" : "Target Room in Valencia"}
            </label>
            <input
              name="destinationRoom"
              defaultValue={editingBox?.destinationRoom || ""}
              placeholder="e.g. Master Bedroom, Office, Kitchen"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[40px]"
            />
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
            <textarea
              name="notes"
              rows={2}
              defaultValue={editingBox?.notes || ""}
              placeholder={language === "pl" ? "Dokładny spis rzeczy w kartonie, uwagi..." : "Specific items inside box, fragile notes..."}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer min-h-[40px]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer shadow-sm min-h-[40px] flex items-center gap-1.5"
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
