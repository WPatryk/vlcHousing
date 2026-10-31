"use client";

import React, { useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TripOvernightStay } from "@/db/schema";
import { saveCompleteTripAction } from "@/app/actions";
import { TripVersionContext, TripWriteFeedback, assertTripOnline, tripWriteError } from "./TripWriteFeedback";
import { useNow } from "./useNow";
import { describeWarning } from "./TripDayPlan";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { Translations } from "@/lib/i18n/translations";
import { fillTemplate, formatDuration, formatMoney, formatTripDate, formatWallClock } from "@/lib/i18n/trip_format";
import { departureTimeForDate, drivingAllowanceForDate, setDepartureTime, setDrivingAllowance, type DayDrivingAllowance } from "@/lib/calculators/day_driving_allowance";
import { previewDepartureException, previewDrivingAllowance } from "@/lib/calculators/trip_allowance";
import { getDaylight } from "@/lib/calculators/daylight";
import { effectiveNow } from "@/lib/calculators/trip_workspace";
import { localDate, MS_PER_MINUTE } from "@/lib/calculators/trip_planner_time";
import type { TripPosition } from "@/lib/calculators/trip_planner_types";
import type { PositionCheckin } from "@/lib/routes/position";
import { tripSettingsSchema, type TripSettings } from "@/lib/calculators/trip_settings";

const MINUTES_PER_HOUR = 60;
const TRIP_TIME_ZONE = "Europe/Warsaw";
const controlClass = "min-h-[44px] min-w-[44px] w-full rounded-xl border border-stone-300 bg-white px-3";
const buttonClass = "min-h-[44px] min-w-[44px] rounded-xl px-4 py-2 font-semibold disabled:opacity-50";
interface AllowanceProps { settings: TripSettings; stays: TripOvernightStay[]; position?: TripPosition; checkins: readonly PositionCheckin[]; heightM: number | null }

function inspect(input: Parameters<typeof previewDrivingAllowance>[0]) {
  try { return previewDrivingAllowance({ ...input, settings: tripSettingsSchema.parse(input.settings) }); }
  catch { return undefined; }
}

type PreviewCopy = Pick<Translations["drivingAllowance"], "preview" | "endpoint" | "noToday" | "driving" | "breaks" | "nights" | "arrival" | "cost" | "unknown" | "daylight" | "noDark" | "infeasible">;

function inspectDeparture(input: Parameters<typeof previewDepartureException>[0]) {
  try { return previewDepartureException({ ...input, settings: tripSettingsSchema.parse(input.settings) }); }
  catch { return undefined; }
}

function AllowancePreview({ preview, baseline, date, rate, copy }: {
  preview: ReturnType<typeof previewDrivingAllowance>; baseline: ReturnType<typeof previewDrivingAllowance>; date: string; rate: number; copy: PreviewCopy;
}) {
  const { t, language } = useLanguage();
  const { plan, route } = preview.active;
  const day = plan.days.find(item => item.date === date);
  const blocks = day?.blocks ?? [];
  const breaks = blocks.flatMap(block => block.stops).reduce((sum, stop) => sum + stop.minutes, 0);
  const driving = blocks.reduce((sum, block) => sum + (Date.parse(block.endAt) - Date.parse(block.startAt)) / MS_PER_MINUTE
    - block.stops.filter(stop => stop.kind === "mid_block").reduce((minutes, stop) => minutes + stop.minutes, 0), 0);
  const endpoint = route.nodes.find(node => node.id === day?.overnightNodeId)?.name ?? route.nodes.at(-1)!.name;
  const dark = plan.warnings.filter(warning => warning.code === "AFTER_DARK");
  return <div data-testid="allowance-preview" className="space-y-3 rounded-2xl bg-white p-4">
    <p>{copy.preview}</p>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div><dt>{copy.endpoint}</dt><dd className="font-semibold">{day ? endpoint : copy.noToday}</dd></div>
      <div><dt>{copy.driving}</dt><dd>{formatDuration(driving, t.roadTrip)}</dd></div>
      <div><dt>{copy.breaks}</dt><dd>{formatDuration(breaks, t.roadTrip)}</dd></div>
      <div><dt>{copy.nights}</dt><dd>{plan.totals.nights}</dd></div>
      <div><dt>{copy.arrival}</dt><dd>{formatWallClock(plan.days.at(-1)?.endAt ?? plan.derived.arrivalAt, language)}</dd></div>
      <div><dt>{copy.cost}</dt><dd>{formatMoney((plan.totals.nights - baseline.active.plan.totals.nights) * rate, language, { isSigned: true })}</dd></div>
    </dl>
    <p>{copy.unknown}</p>
    <p>{copy.daylight}: {dark.length === 0 ? copy.noDark : dark.map(warning => describeWarning(t.roadTrip, warning)).join(" ")}</p>
    <ul className="list-inside list-disc text-sm">{plan.warnings.filter(warning => warning.code !== "AFTER_DARK").map((warning, index) => <li key={index}>{describeWarning(t.roadTrip, warning)}</li>)}</ul>
    {!preview.canSave && <p role="alert" className="font-semibold text-red-800">{copy.infeasible}</p>}
  </div>;
}

function AllowanceReview({ preview, baseline, date, rate, hasAnchorChange, hasArrivalChange, isArrivalAccepted, onAccept }: {
  preview: ReturnType<typeof inspect>; baseline: ReturnType<typeof inspect>; date: string; rate: number;
  hasAnchorChange: boolean; hasArrivalChange: boolean; isArrivalAccepted: boolean; onAccept: (input: { isAccepted: boolean }) => void;
}) {
  const { t } = useLanguage();
  return <>
    {hasAnchorChange && <p className="text-sm" data-testid="allowance-pins-note">{t.drivingAllowance.pinsNote}</p>}
    <p className="text-sm">{t.drivingAllowance.rules}</p>
    {preview && baseline ? <AllowancePreview preview={preview} baseline={baseline} date={date} rate={rate} copy={t.drivingAllowance} /> : <p role="alert">{t.drivingAllowance.invalid}</p>}
    {hasArrivalChange && <label className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-11 w-11 shrink-0" checked={isArrivalAccepted} onChange={event => onAccept({ isAccepted: event.target.checked })} />{t.drivingAllowance.confirm}</label>}
  </>;
}

function AllowanceDraft({ settings, stays, position, checkins, heightM, date, now }: AllowanceProps & { date: string; now: string }) {
  const { t, language } = useLanguage();
  const copy = t.drivingAllowance;
  const expectedPlanVersion = useContext(TripVersionContext);
  const router = useRouter();
  const [hours, setHours] = useState(drivingAllowanceForDate(settings, date) / MINUTES_PER_HOUR);
  const [scope, setScope] = useState<DayDrivingAllowance["scope"]>("today");
  const [departureAt, setDepartureAt] = useState(settings.departureAt!);
  const [arrivalAt, setArrivalAt] = useState(settings.arrivalAt!);
  const [isArrivalAccepted, setIsArrivalAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const hasAnchorChange = departureAt !== settings.departureAt || arrivalAt !== settings.arrivalAt;
  const hasArrivalChange = Date.parse(arrivalAt) !== Date.parse(settings.arrivalAt!);
  const departureDate = Number.isFinite(Date.parse(departureAt)) ? localDate(Date.parse(departureAt), "Europe/Warsaw") : date;
  const ruleDate = departureDate > date ? departureDate : date;
  const draft: TripSettings = { ...settings, departureAt, arrivalAt,
    pinnedAnchors: hasAnchorChange ? ["departure", "arrival"] : settings.pinnedAnchors,
    dayDrivingAllowances: setDrivingAllowance(settings.dayDrivingAllowances, { date: ruleDate, scope, minutes: hours * MINUTES_PER_HOUR }) };
  const input = { stays, position, checkins, now, previousDepartureAt: settings.departureAt!, daylight: getDaylight, vehicleHeightM: heightM ?? undefined };
  const preview = inspect({ ...input, settings: draft });
  const baseline = inspect({ ...input, settings });
  const canSave = preview?.canSave === true && (!hasArrivalChange || isArrivalAccepted) && !isPending;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    startTransition(async () => {
      try {
        assertTripOnline();
        const result = await saveCompleteTripAction({ ...draft, expectedPlanVersion, expectedRouteId: settings.activeRouteId,
          expectedEntryLeg: settings.entryLeg, expectedConnection: settings.germanConnection ?? "hermsdorf" });
        if (!result.success) throw new Error(result.error);
        setMessage("");
        router.refresh();
      } catch (error) { setMessage(tripWriteError(error, t.routeCosts.failed)); }
    });
  }

  return <form onSubmit={submit} className="space-y-4" data-testid="allowance-form">
    <p>{copy.date}: <strong>{formatTripDate(ruleDate, language)}</strong></p><p className="text-sm">{copy.help}</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>{copy.hours}<input type="number" min="1" max="24" step="0.5" className={controlClass} value={hours} onChange={event => setHours(Number(event.target.value))} /></label>
      <label>{copy.scope}<select aria-label={copy.scope} className={controlClass} value={scope} onChange={event => setScope(event.target.value as DayDrivingAllowance["scope"])}><option value="today">{copy.today}</option><option value="remaining">{copy.remaining}</option></select></label>
      <p id="allowance-time-hint" className="text-sm text-stone-600 sm:col-span-2">{t.routeCosts.timeFormatHint}</p>
      <label>{t.routeCosts.departure}<input type="text" aria-describedby="allowance-time-hint" className={controlClass} value={departureAt} onChange={event => { setDepartureAt(event.target.value); setIsArrivalAccepted(false); }} /></label>
      <label>{t.routeCosts.arrival}<input type="text" aria-describedby="allowance-time-hint" className={controlClass} value={arrivalAt} onChange={event => { setArrivalAt(event.target.value); setIsArrivalAccepted(false); }} /></label>
    </div>
    <AllowanceReview preview={preview} baseline={baseline} date={ruleDate} rate={settings.hotelNightRateEur} hasAnchorChange={hasAnchorChange} hasArrivalChange={hasArrivalChange} isArrivalAccepted={isArrivalAccepted} onAccept={({ isAccepted }) => setIsArrivalAccepted(isAccepted)} />
    <TripWriteFeedback message={message} />
    <button type="submit" disabled={!canSave} aria-busy={isPending} className={`${buttonClass} bg-orange-700 text-white`}>{copy.save}</button>
  </form>;
}

/** Later trip dates of the plan being followed; a pinned departure already fixes the first date's start. */
function departureDates(baseline: ReturnType<typeof inspectDeparture>, settings: TripSettings, now: string): string[] {
  const today = localDate(Date.parse(now), TRIP_TIME_ZONE);
  const pinned = settings.pinnedAnchors.includes("departure") ? localDate(Date.parse(settings.departureAt!), TRIP_TIME_ZONE) : "";
  const dates = [...(baseline?.active.plan.days ?? []).map(day => day.date), ...(settings.dayDepartureTimes ?? []).map(rule => rule.date)];
  return [...new Set(dates)].filter(date => date > today && date !== pinned).sort();
}

function DepartureReview({ preview, baseline, date, rate, hasArrivalChange, isArrivalAccepted, onAccept }: {
  preview: ReturnType<typeof inspectDeparture>; baseline: ReturnType<typeof inspectDeparture>; date: string; rate: number;
  hasArrivalChange: boolean; isArrivalAccepted: boolean; onAccept: (input: { isAccepted: boolean }) => void;
}) {
  const { t, language } = useLanguage();
  const copy = t.departureException;
  if (!preview || !baseline) return <p role="alert">{t.drivingAllowance.invalid}</p>;
  const day = preview.active.plan.days.find(item => item.date === date);
  const town = (nodeId: string) => preview.active.route.nodes.find(node => node.id === nodeId)?.name ?? nodeId;
  return <>
    {day && <p data-testid="departure-start">{copy.start}: <strong>{formatWallClock(day.startAt, language)}</strong></p>}
    <AllowancePreview preview={preview} baseline={baseline} date={date} rate={rate} copy={copy} />
    {preview.isDateRefused && <p role="alert">{copy.refused}</p>}
    {preview.conflicts.length > 0 && <div role="alert" data-testid="departure-conflicts"><p>{copy.conflicts}</p><ul className="list-inside list-disc">
      {preview.conflicts.map(stay => <li key={stay.nightIndex}>{fillTemplate(copy.night, { night: stay.nightIndex, town: town(stay.nodeId), state: stay.status === "locked" ? copy.booked : copy.held })}</li>)}
    </ul></div>}
    {hasArrivalChange && <label className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-11 w-11 shrink-0" checked={isArrivalAccepted} onChange={event => onAccept({ isAccepted: event.target.checked })} />{copy.confirm}</label>}
  </>;
}

function DepartureDraft({ settings, stays, position, checkins, heightM, now, dates }: AllowanceProps & { now: string; dates: string[] }) {
  const { t, language } = useLanguage();
  const copy = t.departureException;
  const expectedPlanVersion = useContext(TripVersionContext);
  const router = useRouter();
  const [date, setDate] = useState(dates[0]);
  const [time, setTime] = useState(departureTimeForDate(settings, dates[0]));
  const [arrivalAt, setArrivalAt] = useState(settings.arrivalAt!);
  const [isArrivalAccepted, setIsArrivalAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const hasArrivalChange = Date.parse(arrivalAt) !== Date.parse(settings.arrivalAt!);
  const hasChange = hasArrivalChange || time !== departureTimeForDate(settings, date);
  const draft: TripSettings = { ...settings, arrivalAt,
    dayDepartureTimes: setDepartureTime(settings.dayDepartureTimes, date, time === settings.earliestStartLocalTime ? "" : time) };
  const input = { stays, position, checkins, now, saved: settings, previousDepartureAt: settings.departureAt!, daylight: getDaylight, vehicleHeightM: heightM ?? undefined };
  const preview = inspectDeparture({ ...input, settings: draft });
  const canSave = hasChange && preview?.canSave === true && (!hasArrivalChange || isArrivalAccepted) && !isPending;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    startTransition(async () => {
      try {
        assertTripOnline();
        const result = await saveCompleteTripAction({ ...draft, expectedPlanVersion, expectedRouteId: settings.activeRouteId,
          expectedEntryLeg: settings.entryLeg, expectedConnection: settings.germanConnection ?? "hermsdorf" });
        if (!result.success) throw new Error(result.error);
        setMessage("");
        router.refresh();
      } catch (error) { setMessage(tripWriteError(error, t.routeCosts.failed)); }
    });
  }

  return <form onSubmit={submit} className="space-y-4" data-testid="departure-form">
    <div className="grid gap-4 sm:grid-cols-2">
      <label>{copy.date}<select aria-label={copy.date} className={controlClass} value={date} onChange={event => { setDate(event.target.value); setTime(departureTimeForDate(settings, event.target.value)); }}>{dates.map(item => <option key={item} value={item}>{formatTripDate(item, language)}</option>)}</select></label>
      <label>{copy.time}<input type="time" className={controlClass} value={time} onChange={event => setTime(event.target.value || settings.earliestStartLocalTime)} /></label>
      {settings.pinnedAnchors.includes("arrival") && <><p id="departure-time-hint" className="text-sm text-stone-600 sm:col-span-2">{t.routeCosts.timeFormatHint}</p>
        <label>{t.routeCosts.arrival}<input type="text" aria-describedby="departure-time-hint" className={controlClass} value={arrivalAt} onChange={event => { setArrivalAt(event.target.value); setIsArrivalAccepted(false); }} /></label></>}
    </div>
    <button type="button" onClick={() => setTime(settings.earliestStartLocalTime)} className={`${buttonClass} border border-stone-300 bg-white`}>{copy.normal}</button>
    <DepartureReview preview={preview} baseline={inspectDeparture({ ...input, settings })} date={date} rate={settings.hotelNightRateEur} hasArrivalChange={hasArrivalChange} isArrivalAccepted={isArrivalAccepted} onAccept={({ isAccepted }) => setIsArrivalAccepted(isAccepted)} />
    <TripWriteFeedback message={message} />
    <button type="submit" disabled={!canSave} aria-busy={isPending} className={`${buttonClass} bg-orange-700 text-white`}>{copy.save}</button>
  </form>;
}

/** Same adjustment surface as the allowance; it offers only the dates it may change. */
function DepartureSection(props: AllowanceProps & { now: string }) {
  const { t, language } = useLanguage();
  const copy = t.departureException;
  const version = useContext(TripVersionContext);
  const baseline = inspectDeparture({ ...props, saved: props.settings, previousDepartureAt: props.settings.departureAt!, daylight: getDaylight, vehicleHeightM: props.heightM ?? undefined });
  const dates = departureDates(baseline, props.settings, props.position ? effectiveNow(props.position, props.now) : props.now);
  return <section className="space-y-3 border-t border-stone-200 pt-4" aria-label={copy.title}>
    <h3 className="font-semibold">{copy.title}</h3>
    <p className="text-sm">{fillTemplate(copy.help, { time: props.settings.earliestStartLocalTime })}</p>
    <p className="text-sm">{copy.saved}: {(props.settings.dayDepartureTimes ?? []).map(rule => `${formatTripDate(rule.date, language)} ${rule.time}`).join("; ") || copy.none}</p>
    {dates.length === 0 ? <p>{copy.noDates}</p> : <DepartureDraft key={`${version}:${dates.join(",")}:${JSON.stringify(props.settings)}`} {...props} dates={dates} />}
  </section>;
}

/** Available even when the trip is on track. Drafts retain the version and trip date they were opened with. */
export function DrivingAllowancePanel(props: AllowanceProps) {
  const { t, language } = useLanguage();
  const now = useNow();
  const version = useContext(TripVersionContext);
  const [isOpen, setIsOpen] = useState(false);
  const departure = props.settings.departureAt!;
  const date = localDate(Math.max(Date.parse(now ?? departure), Date.parse(departure), Date.parse(props.position?.at ?? departure)), "Europe/Warsaw");
  return <section className="space-y-4 rounded-3xl border border-stone-200 bg-stone-50 p-5">
    <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className={`${buttonClass} border border-stone-300 bg-white`}>{t.drivingAllowance.title}</button>
    {isOpen && <>
      <p className="text-sm">{t.drivingAllowance.savedRules}: {(props.settings.dayDrivingAllowances ?? []).map(rule => `${formatTripDate(rule.date, language)}: ${formatDuration(rule.minutes, t.roadTrip)} (${rule.scope === "today" ? t.drivingAllowance.today : t.drivingAllowance.remaining})`).join("; ") || t.drivingAllowance.none}</p>
      <AllowanceDraft key={`${version}:${date}:${JSON.stringify(props.settings)}`} {...props} date={date} now={now ?? departure} />
      <DepartureSection {...props} now={now ?? departure} />
    </>}
  </section>;
}
