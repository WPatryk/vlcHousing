"use client";
import { TripVersionContext, TripWriteFeedback, tripWriteError, assertTripOnline } from "./TripWriteFeedback";

import React, { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import type { TripOvernightStay } from "@/db/schema";
import { cancelOvernightStayAction } from "@/app/actions";
import { getDaylight } from "@/lib/calculators/daylight";
import { findStayLockState } from "@/lib/calculators/trip_workspace";
import type { PlanWarning, PlannedBlock, PlannedDay, TripPlan } from "@/lib/calculators/trip_planner_types";
import { daysBetween, formatInstant, MS_PER_MINUTE, zoneOf } from "@/lib/calculators/trip_planner_time";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatClock } from "@/lib/i18n/trip_format";
import { formatNumber } from "@/lib/calculators/currency_converter";
import type { RouteDefinition, RouteNode } from "@/lib/routes/route_types";
import type { Language } from "@/lib/i18n/translations";

const SIMPLE_WARNING_KEYS = {
  DAILY_CAP_EXCEEDED: "warnDailyCap",
  DAY_TOO_LONG: "warnDayTooLong",
  BLOCK_STRETCHED: "warnBlockStretched",
  SEASONAL_RULE_UNMET: "warnSeasonalUnmet",
  SEASONAL_RULE_UNVERIFIED: "warnSeasonalUnverified",
  WEATHER_TRIGGERED_RULE: "warnWeather",
  NO_OVERNIGHT_FITS_HEIGHT: "warnNoHeight",
  LOCKED_STAY_UNREACHABLE: "warnLockedUnreachable",
  ARRIVAL_LATE: "warnArrivalLate",
} as const;
const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };

type RoadTripCopy = ReturnType<typeof useLanguage>["t"]["roadTrip"];

export function describeWarning(copy: RoadTripCopy, warning: PlanWarning): string {
  if (warning.code !== "AFTER_DARK") return copy[SIMPLE_WARNING_KEYS[warning.code]];
  if (warning.minutesAfterSunset !== undefined) return fillTemplate(copy.warnAfterDarkSunset, { minutes: warning.minutesAfterSunset });
  if (warning.minutesBeforeSunrise !== undefined) return fillTemplate(copy.warnAfterDarkSunrise, { minutes: warning.minutesBeforeSunrise });
  return copy.warnAfterDark;
}

function daylightLine(copy: RoadTripCopy, date: string, node: RouteNode): string | undefined {
  try {
    const { sunrise, sunset } = getDaylight(date, node.lat, node.lng);
    const zone = zoneOf(node.country);
    return fillTemplate(copy.sunriseSunset, {
      sunrise: formatClock(formatInstant(Date.parse(sunrise), zone)),
      sunset: formatClock(formatInstant(Date.parse(sunset), zone)),
    });
  } catch {
    return undefined;
  }
}

function BlockLine({ block, copy, waitFromMs }: { block: PlannedBlock; copy: RoadTripCopy; waitFromMs: number }) {
  const { language } = useLanguage();
  const km = (value: number) => formatNumber(value, 0, language);
  return <li className="space-y-0.5">
    {Date.parse(block.startAt) > waitFromMs && <p className="text-xs text-stone-600">{fillTemplate(copy.waitDaylight, { time: formatClock(block.startAt) })}</p>}
    <span className="font-mono">{fillTemplate(copy.driveBlock, { start: formatClock(block.startAt), end: formatClock(block.endAt), from: km(block.fromKm), to: km(block.toKm) })}</span>
    {block.stops.map(stop => <p key={`${stop.kind}-${stop.atKm}`} className="pl-3 text-xs text-stone-600">
      {fillTemplate(stop.kind === "main_break" ? copy.stopMainBreak : copy.stopMidBlock, { minutes: stop.minutes, km: km(stop.atKm) })}
    </p>)}
  </li>;
}

function OvernightLine({ day, nightIndex, node, stays, copy }: { day: PlannedDay; nightIndex: number; node: RouteNode; stays: TripOvernightStay[]; copy: RoadTripCopy }) {
  const router = useRouter();
  const expectedPlanVersion = useContext(TripVersionContext);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const isArrival = day.overnightNodeId === undefined;
  const lockState = isArrival ? undefined : findStayLockState(stays, nightIndex, node.id);
  const lockLabel = { locked: copy.stayLocked, held: copy.stayHeld, suggested: copy.staySuggested }[lockState ?? "suggested"];

  async function release() {
    setIsBusy(true);
    setError("");
    try {
      assertTripOnline();
      const result = await cancelOvernightStayAction({ nightIndex, expectedPlanVersion });
      if (!result.success) throw new Error(result.error);
      router.refresh();
    } catch (error) {
      setError(tripWriteError(error));
    } finally {
      setIsBusy(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-2">
    <p className="font-semibold">{fillTemplate(isArrival ? copy.arrivalAt : copy.overnightAt, { place: node.name })}</p>
    {lockState && <span data-testid={`plan-day-${nightIndex}-lock`} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lockState === "locked" ? "bg-emerald-100 text-emerald-900" : "bg-stone-100 text-stone-700"}`}>{lockLabel}</span>}
    {lockState === "held" && <button type="button" disabled={isBusy} onClick={release} className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-3 text-xs font-medium disabled:opacity-50">{copy.releaseStop}</button>}
    <TripWriteFeedback message={error} fallback={copy.releaseFailed} />
  </div>;
}

function DayCard({ day, plan, route, stays }: { day: PlannedDay; plan: TripPlan; route: RouteDefinition; stays: TripOvernightStay[] }) {
  const { t, language } = useLanguage();
  const copy = t.roadTrip;
  const nightIndex = daysBetween(plan.derived.departureAt.slice(0, 10), day.date) + 1;
  const node = route.nodes.find(candidate => candidate.id === day.overnightNodeId) ?? route.nodes[route.nodes.length - 1];
  const date = new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day.date}T12:00:00Z`));
  const daylight = daylightLine(copy, day.date, node);
  return <article data-testid={`plan-day-${nightIndex}`} aria-label={fillTemplate(copy.dayHeading, { day: nightIndex, date })} className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h4 className="font-serif text-base font-bold">{fillTemplate(copy.dayHeading, { day: nightIndex, date })}</h4>
      <span className="font-mono text-sm text-stone-600">{formatClock(day.startAt)}–{formatClock(day.endAt)}</span>
    </div>
    <ul className="space-y-1.5 text-sm">{day.blocks.map((block, index) => {
      const previous = day.blocks[index - 1];
      const waitFromMs = previous ? Date.parse(previous.endAt) + previous.stops.filter(stop => stop.kind === "main_break").reduce((sum, stop) => sum + stop.minutes, 0) * MS_PER_MINUTE : Date.parse(day.startAt);
      return <BlockLine key={block.startAt} block={block} copy={copy} waitFromMs={waitFromMs} />;
    })}</ul>
    {stays.filter(stay => stay.nightIndex === nightIndex && stay.nodeId === day.overnightNodeId && stay.status !== "cancelled" && stay.hotelName).map(stay => <div key={stay.nightIndex} className="space-y-1 text-sm">
      <p>{stay.status === "locked" ? t.tonightStop.booked : t.tonightStop.tentative}: {stay.hotelName}</p><p>{stay.address}</p>
      {stay.bookingUrl && <a className="inline-block min-h-[44px] min-w-[44px] break-all py-3 underline" href={stay.bookingUrl} target="_blank" rel="noopener noreferrer">{t.tonightStop.bookingUrl}</a>}
    </div>)}
    <OvernightLine day={day} nightIndex={nightIndex} node={node} stays={stays} copy={copy} />
    {daylight && <p className="text-xs text-stone-600">{daylight}</p>}
    {day.warnings.length > 0 && <ul className="space-y-1">{day.warnings.map((warning, index) => <li key={`${warning.code}-${index}`} className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900">{describeWarning(copy, warning)}</li>)}</ul>}
  </article>;
}

export function TripDayPlan({ plan, route, stays, isFromPosition, isHeldDropped }: { plan: TripPlan; route: RouteDefinition; stays: TripOvernightStay[]; isFromPosition: boolean; isHeldDropped: boolean }) {
  const { t } = useLanguage();
  const copy = t.roadTrip;
  return <section aria-label={copy.dayPlanTitle} className="space-y-3">
    <h3 className="font-serif text-xl font-bold">{copy.dayPlanTitle}</h3>
    {!plan.feasible && <p role="status" className="text-sm text-amber-900">{t.routeCosts.infeasible}</p>}
    {isFromPosition && <p className="text-sm text-stone-600">{copy.planFromPosition}</p>}
    {isHeldDropped && <p role="status" className="text-sm text-amber-900">{copy.heldDropped}</p>}
    <div className="grid gap-4 lg:grid-cols-2">{plan.days.map(day => <DayCard key={day.date} day={day} plan={plan} route={route} stays={stays} />)}</div>
  </section>;
}
