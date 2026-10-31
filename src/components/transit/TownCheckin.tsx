"use client";

import React, { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { kmFromStart } from "@/lib/routes/route_catalog";
import type { RouteDefinition } from "@/lib/routes/route_types";
import type { CheckinInput } from "@/lib/pwa/checkin_queue";
import { formatNumber } from "@/lib/calculators/currency_converter";

export function TownCheckin({ route, isDisabled, save }: { route: RouteDefinition; isDisabled: boolean; save: (input: CheckinInput) => Promise<void> }) {
  const { t, language } = useLanguage();
  const text = t.whereAreWe;
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const search = query.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
  const matches = route.nodes.filter(node => node.name.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().includes(search));
  const selected = matches.find(node => node.id === selectedId);
  const selectedIndex = route.nodes.findIndex(node => node.id === selectedId);
  const neighbours = route.nodes.filter((_, index) => Math.abs(index - selectedIndex) === 1);
  const confirm = async () => {
    if (!selected || isDisabled) return;
    await save({ source: "tap", nodeId: selected.id, kmFromStart: kmFromStart(route, selected.id), at: new Date().toISOString() });
    setSelectedId("");
    setQuery("");
  };

  return <div className="space-y-3 border-t border-stone-200 pt-4">
    <p id="town-checkin-hint" className="text-sm text-stone-600">{text.townHint}</p>
    <label htmlFor="town-checkin-search" className="block font-medium">{text.townSearch}</label>
    <input id="town-checkin-search" type="search" value={query} onChange={event => { setQuery(event.target.value); setSelectedId(""); }} aria-describedby="town-checkin-hint" className="min-h-[44px] w-full rounded-xl border border-stone-300 px-3" />
    <label htmlFor="town-checkin-select" className="block font-medium">{text.townSelect}</label>
    <select id="town-checkin-select" value={selected?.id ?? ""} onChange={event => setSelectedId(event.target.value)} className="min-h-[44px] w-full min-w-0 rounded-xl border border-stone-300 px-3">
      <option value="">{text.townPlaceholder}</option>
      {matches.map(node => <option key={node.id} value={node.id}>{node.name} · {formatNumber(kmFromStart(route, node.id), 0, language)} km</option>)}
    </select>
    {matches.length === 0 && <p role="status">{text.townNoMatch}</p>}
    {selected && <div aria-live="polite" className="space-y-1 rounded-xl bg-orange-50 p-3 text-sm">
      <p>{text.townDistance.replace("{km}", formatNumber(kmFromStart(route, selected.id), 0, language))}</p>
      {neighbours.map(node => <p key={node.id}>{text.townSpacing.replace("{place}", node.name).replace("{km}", formatNumber(Math.abs(kmFromStart(route, node.id) - kmFromStart(route, selected.id)), 0, language))}</p>)}
    </div>}
    <button type="button" disabled={isDisabled || !selected} onClick={confirm} className="min-h-[44px] min-w-[44px] rounded-xl border border-orange-700 bg-orange-700 px-4 py-3 font-medium text-white disabled:opacity-50">{text.townConfirm}</button>
  </div>;
}
