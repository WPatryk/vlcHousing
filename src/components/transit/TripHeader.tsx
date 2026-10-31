"use client";

import React from "react";
import { Car, CreditCard, Printer, Settings2 } from "lucide-react";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { classifySlack } from "@/lib/calculators/trip_workspace";
import type { TripPlan } from "@/lib/calculators/trip_planner_types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatDuration, formatWallClock } from "@/lib/i18n/trip_format";
import type { RouteDefinition } from "@/lib/routes/route_types";

const SLACK_STYLES = {
  on_track: "bg-emerald-100 text-emerald-900 border-emerald-200",
  behind: "bg-rose-100 text-rose-900 border-rose-200",
  ahead: "bg-sky-100 text-sky-900 border-sky-200",
} as const;
const actionClass = "min-h-[44px] min-w-[44px] rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 flex items-center gap-1.5 shadow-2xs cursor-pointer hover:bg-stone-50";

interface TripHeaderProps {
  route: RouteDefinition;
  plan: TripPlan;
  kmDone: number;
  kmTotal: number;
  isSettingsOpen: boolean;
  onToggleSettings: () => void;
  onOpenPocketCard: () => void;
  onOpenEmergency: () => void;
}

export function TripHeader({ route, plan, kmDone, kmTotal, isSettingsOpen, onToggleSettings, onOpenPocketCard, onOpenEmergency }: TripHeaderProps) {
  const { t, language } = useLanguage();
  const copy = t.roadTrip;
  const slack = classifySlack(plan.slackMinutes);
  const slackText = slack.kind === "on_track" ? copy.slackOnTrack : fillTemplate(slack.kind === "behind" ? copy.slackBehind : copy.slackAhead, { time: formatDuration(slack.minutes, copy) });
  const scheduledArrival = plan.days.at(-1)?.endAt ?? plan.derived.arrivalAt;
  const routeLabel = `${route.id} · ${t.routeCosts[route.id.toLowerCase() as "r1" | "r1b" | "r2" | "r3"]}`;

  return <section aria-label={copy.workspaceTitle} data-testid="trip-header" className="flex flex-col gap-4 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-start lg:justify-between">
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-800"><Car className="h-4 w-4" /></div>
        <h2 className="font-serif text-lg font-bold text-stone-900">{copy.workspaceTitle}</h2>
      </div>
      <p className="text-xs text-stone-600">{copy.workspaceSubtitle}</p>
      <p className="text-sm"><span className="text-stone-600">{copy.activeRoute}: </span><strong data-testid="route-name">{routeLabel}</strong></p>
      <p data-testid="trip-connection" className="text-sm text-stone-600">{route.entryLeg === "PL_A2" ? t.routeCosts.a2 : t.routeCosts[route.germanConnection]}</p>
      <p data-testid="trip-dates" className="text-sm"><span className="text-stone-600">{copy.departure}: </span><strong>{formatWallClock(plan.derived.departureAt, language)}</strong> → <span className="text-stone-600">{copy.targetArrival}: </span><strong>{formatWallClock(plan.derived.arrivalAt, language)}</strong></p>
      <p className="text-xs text-stone-600">{fillTemplate(copy.scheduledArrival, { time: formatWallClock(scheduledArrival, language) })}</p>
    </div>
    <div className="flex flex-col gap-3 lg:items-end">
      <div className="flex flex-wrap items-center gap-3">
        <span data-testid="trip-slack-badge" className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${SLACK_STYLES[slack.kind]}`}>{slackText}</span>
        <span data-testid="trip-km-progress" className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2 font-mono text-base font-bold text-amber-800">{fillTemplate(copy.kmProgress, { done: formatNumber(kmDone, 0, language), total: formatNumber(kmTotal, 0, language) })}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={isSettingsOpen} aria-controls="trip-settings-panel" onClick={onToggleSettings} className={actionClass}><Settings2 className="h-3.5 w-3.5 text-amber-800" />{copy.tripSettingsBtn}</button>
        <button type="button" onClick={onOpenPocketCard} className={actionClass}><CreditCard className="h-3.5 w-3.5 text-amber-800" />{copy.pocketCardBtn}</button>
        <button type="button" onClick={onOpenEmergency} className="min-h-[44px] min-w-[44px] rounded-full bg-amber-800 px-4 py-2 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm cursor-pointer hover:bg-amber-900"><Printer className="h-3.5 w-3.5" />{copy.emergencyDossierBtn}</button>
      </div>
    </div>
  </section>;
}
