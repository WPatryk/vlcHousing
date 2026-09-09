"use client";

import React from "react";
import { HandoverKeyItem } from "@/lib/calculators/warsaw_inventory";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Key,
  Shield,
  Radio,
  Mail,
  Car,
  Trash,
  Plus,
  Minus,
  CheckCircle2,
} from "lucide-react";

export interface HandoverKeySectionProps {
  keys: HandoverKeyItem[];
  onChangeKeys: (keys: HandoverKeyItem[]) => void;
}

function getKeyIcon(id: string) {
  switch (id) {
    case "door_keys":
      return <Key className="w-4 h-4 text-amber-600" />;
    case "intercom_fobs":
      return <Radio className="w-4 h-4 text-sky-600" />;
    case "mailbox":
      return <Mail className="w-4 h-4 text-emerald-600" />;
    case "garage_remote":
      return <Car className="w-4 h-4 text-indigo-600" />;
    case "trash_key":
      return <Trash className="w-4 h-4 text-stone-600" />;
    default:
      return <Shield className="w-4 h-4 text-stone-600" />;
  }
}

export function HandoverKeySection({
  keys,
  onChangeKeys,
}: HandoverKeySectionProps) {
  const { language } = useLanguage();

  const handleUpdateQuantity = (id: string, delta: number) => {
    const updated = keys.map((k) => {
      if (k.id === id) {
        const nextQty = Math.max(0, k.quantity + delta);
        return { ...k, quantity: nextQty };
      }
      return k;
    });
    onChangeKeys(updated);
  };

  const totalKeys = keys.reduce((sum, k) => sum + k.quantity, 0);

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
            <Key className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {language === "pl"
                ? "Klucze, Chipy i Piloty Dostępu"
                : "Handover Keys, RFID Fobs & Gate Remotes"}
            </h3>
            <p className="text-[11px] text-stone-500">
              {language === "pl"
                ? "Wyszczególnij liczbę przekazywanych kompletów kluczy i chipów wejściowych."
                : "Specify apartment door keys, intercom tags, mailbox keys, and garage transmitters."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900">
            {totalKeys} {language === "pl" ? "szt. łącznie" : "total items"}
          </span>
        </div>
      </div>

      {/* Keys List Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {keys.map((keyItem) => (
          <div
            key={keyItem.id}
            className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:bg-stone-50 transition-colors"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2 bg-white rounded-xl border border-stone-200 shadow-2xs shrink-0 mt-0.5">
                {getKeyIcon(keyItem.id)}
              </div>
              <div className="min-w-0">
                <h4 className="font-serif font-bold text-xs text-stone-900 truncate">
                  {keyItem.namePl}
                </h4>
                {keyItem.description && (
                  <p className="text-[10px] text-stone-500 truncate mt-0.5 font-mono">
                    {keyItem.description}
                  </p>
                )}
              </div>
            </div>

            {/* Stepper Controls */}
            <div className="flex items-center gap-1.5 shrink-0 bg-white border border-stone-200 rounded-xl p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => handleUpdateQuantity(keyItem.id, -1)}
                disabled={keyItem.quantity <= 0}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="w-7 text-center font-mono font-bold text-xs text-stone-900">
                {keyItem.quantity}
              </span>

              <button
                type="button"
                onClick={() => handleUpdateQuantity(keyItem.id, 1)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
