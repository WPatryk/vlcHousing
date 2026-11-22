"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface PartnerChipsProps {
  value: string;
  onChange: (partner: string) => void;
}

export function PartnerChips({ value, onChange }: PartnerChipsProps) {
  const { t } = useLanguage();
  const options = [
    ["all", t.common.all],
    ["Patryk", t.common.patryk],
    ["Marlena", t.common.marlena],
    ["Both", t.common.both],
  ];
  return (
    <div role="group" aria-label={t.shared.partnerFilter} className="flex flex-wrap gap-2">
      {options.map(([id, label]) => (
        <button key={id} type="button" className="chip" aria-pressed={value === id} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
