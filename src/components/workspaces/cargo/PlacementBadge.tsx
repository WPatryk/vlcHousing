"use client";

import React from "react";
import { CargoBox } from "@/db/schema";
import { resolveCargoPlacement } from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export function PlacementBadge({ box }: { box: CargoBox }) {
  const { t } = useLanguage();
  const placement = resolveCargoPlacement(box.placement);
  if (!(box.channel || "").toLowerCase().includes("trunk") || placement === "trunk") return null;
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200 font-mono">
      {placement === "roof_box" ? t.cargo.placementRoofBox : t.cargo.placementCabin}
    </span>
  );
}
