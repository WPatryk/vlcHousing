"use client";

import React from "react";
import { getRouteAEmergencyContacts } from "@/lib/calculators/transit_execution";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { PhoneCall, ShieldAlert } from "lucide-react";

type ContactCountry = "EU" | "DE" | "FR" | "ES" | "PL";

export function EmergencyQuickDial() {
  const { t } = useLanguage();
  const copy = t.emergencyNumbers;
  const contacts = getRouteAEmergencyContacts();

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 text-xs space-y-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            {copy.title}
          </h3>
        </div>
        <span className="shrink-0 bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono">
          {copy.badge}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {contacts.map((c, i) => {
          const country = c.country as ContactCountry;
          const service = copy[`${country}_service`];
          return (
            <a
              key={i}
              href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}
              aria-label={fillTemplate(copy.call, { service, phone: c.phone })}
              className="flex items-start justify-between gap-2 p-3 rounded-2xl border border-stone-200 bg-stone-50/70 hover:bg-rose-50/50 hover:border-rose-300 transition-colors group cursor-pointer"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-stone-200 text-stone-800">
                    {c.country}
                  </span>
                  <span className="font-bold text-stone-900 group-hover:text-rose-900">{service}</span>
                </div>
                <p className="text-[10px] text-stone-500 leading-tight">{copy[`${country}_coverage`]}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1 bg-white px-2 py-1 rounded-xl border border-stone-200 text-stone-900 font-mono font-bold text-xs group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <PhoneCall className="w-3 h-3" />
                <span>{c.phone}</span>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
