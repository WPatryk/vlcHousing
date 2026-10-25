"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export interface PlacementSelectProps {
  channel: string;
  currentPlacement?: string | null;
  isRoofBoxFitted: boolean;
}

/** Placement choice for car-borne boxes; the roof box option is hidden unless fitted or already in use. */
export function PlacementSelect({ channel, currentPlacement, isRoofBoxFitted }: PlacementSelectProps) {
  const { t } = useLanguage();
  if (channel !== "Car Trunk") return null;
  const hasRoofOption = isRoofBoxFitted || currentPlacement === "roof_box";
  return (
    <div>
      <label className="block text-stone-700 font-semibold mb-1">{t.cargo.placementLabel}</label>
      <select
        name="placement"
        defaultValue={currentPlacement || "trunk"}
        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 min-h-[44px] cursor-pointer"
      >
        <option value="trunk">{t.cargo.placementTrunk}</option>
        <option value="cabin">{t.cargo.placementCabin}</option>
        {hasRoofOption && (
          <option value="roof_box">
            {isRoofBoxFitted ? t.cargo.placementRoofBox : t.cargo.placementRoofBoxNotFitted}
          </option>
        )}
      </select>
    </div>
  );
}
