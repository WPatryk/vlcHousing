"use client";
import { TripVersionContext, TripWriteFeedback, tripWriteError, assertTripOnline } from "./TripWriteFeedback";
import React, { useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTripSettingsAction, updateRelocationProfileAction } from "@/app/actions";
import { assertRouteWrite, CONNECTION_RECORDS_ERROR, ENTRY_LEG_PROGRESS_ERROR, ROUTE_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { CHECKIN_QUEUE_KEY, parseCheckinQueue } from "@/lib/pwa/checkin_queue";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { tripSettingsSchema, type TripSettings } from "@/lib/calculators/trip_settings";
import type { RelocationProfileData } from "@/lib/calculators/relocation_profile";

const inputClass = "min-h-[44px] min-w-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 text-stone-900";
const limitFields = ["preferredBlockMinutes", "maxBlockMinutes", "maxBlocksPerDay", "maxDailyDrivingMinutes", "dayElapsedWarnMinutes", "midBlockStopMinutes", "mainBreakMinutes", "paceKmh", "speedCapKmh"] as const;
const pins = ["departure", "arrival", "days"] as const;
const pinLabels = { departure: "pinDeparture", arrival: "pinArrival", days: "pinDays" } as const;
/** Mounted from the Road Trip header. Trip/equipment and vehicle writes use their existing separate contracts. */
export function TripSettingsPanel({ settings, profile }: { settings: TripSettings; profile: RelocationProfileData }) {
  const { t } = useLanguage();
  const copy = t.routeCosts;
  const router = useRouter();
  const version = useContext(TripVersionContext);
  const [expectedPlanVersion, setExpectedPlanVersion] = useState(version);
  const currentConnection = settings.germanConnection ?? "hermsdorf";
  const [draft, setDraft] = useState(settings);
  const [consumption, setConsumption] = useState(profile.loadedConsumptionLPer100Km);
  const [height, setHeight] = useState(profile.vehicleHeightWithBoxM ?? "");
  const [message, setMessage] = useState("");
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const errorMessages: Record<string, string> = { [CONNECTION_RECORDS_ERROR]: copy.connectionLocked, [ENTRY_LEG_PROGRESS_ERROR]: copy.entryLegLocked, [ROUTE_CHANGED_ERROR]: copy.routeChanged };
  function update<K extends keyof TripSettings>(key: K, value: TripSettings[K]) { setDraft(current => ({ ...current, [key]: value })); }
  function togglePin(pin: TripSettings["pinnedAnchors"][number]) {
    update("pinnedAnchors", draft.pinnedAnchors.includes(pin) ? draft.pinnedAnchors.filter(value => value !== pin) : [...draft.pinnedAnchors, pin]);
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (draft.pinnedAnchors.length !== 2) { setMessage(copy.pinsError); return; }
    if (!Number.isFinite(consumption) || consumption <= 0 || (height !== "" && (!Number.isFinite(Number(height)) || Number(height) <= 0))) { setMessage(copy.invalid); return; }
    const parsed = tripSettingsSchema.safeParse(draft);
    if (!parsed.success) {
      setInvalidFields(parsed.error.issues.map(issue => String(issue.path[0]))); setMessage(copy.invalid); return;
    }
    const requestedConnection = parsed.data.germanConnection ?? "hermsdorf";
    startTransition(async () => {
      try {
        assertRouteWrite({ storedRouteId: settings.activeRouteId, requestedRouteId: parsed.data.activeRouteId, expectedRouteId: settings.activeRouteId,
          storedConnection: currentConnection, requestedConnection, expectedConnection: currentConnection, hasSavedStays: false,
          storedEntryLeg: settings.entryLeg, requestedEntryLeg: parsed.data.entryLeg, expectedEntryLeg: settings.entryLeg,
          hasProgress: false, hasAnyProgress: parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY)).length > 0, isConfirmed: false });
        assertTripOnline();
        const tripResult = await saveTripSettingsAction({ ...parsed.data, expectedRouteId: settings.activeRouteId, expectedEntryLeg: settings.entryLeg, expectedConnection: currentConnection, expectedPlanVersion });
        if (!tripResult.success) {
          setMessage(errorMessages[tripResult.error] ?? tripWriteError(tripResult.error, copy.failed));
          if (tripResult.error === ROUTE_CHANGED_ERROR) router.refresh();
          return;
        }
        setExpectedPlanVersion(tripResult.data.planVersion);
        const vehicleResult = await updateRelocationProfileAction({ loadedConsumptionLPer100Km: consumption, vehicleHeightWithBoxM: height === "" ? null : Number(height) });
        setMessage(vehicleResult.success ? copy.saved : copy.partial);
        router.refresh();
      } catch (error) { setMessage(errorMessages[String(error instanceof Error ? error.message : error)] ?? tripWriteError(error, copy.failed)); }
    });
  }
  return <form noValidate onSubmit={submit} className="space-y-5 rounded-3xl border border-stone-200 bg-stone-50 p-5">
    <h2 className="font-serif text-xl font-bold">{copy.settings}</h2>
    <div className="grid gap-4 sm:grid-cols-3">{pins.map(pin => {
      const field = pin === "days" ? "days" : `${pin}At` as const;
      return <div key={pin} className="space-y-2"><label className="block text-sm">{copy[pin]}<input className={inputClass} type={pin === "days" ? "number" : "text"} value={draft[field] ?? ""} aria-invalid={invalidFields.includes(field)} onChange={event => update(field, pin === "days" ? Number(event.target.value) : event.target.value)} /></label>
        <button type="button" aria-pressed={draft.pinnedAnchors.includes(pin)} onClick={() => togglePin(pin)} className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-3 aria-pressed:bg-orange-100">{copy[pinLabels[pin]]}</button></div>;
    })}</div>
    <div className="grid gap-4 sm:grid-cols-3">{limitFields.map(field => <label key={field} className="text-sm">{copy[field]}<input type="number" className={inputClass} value={draft[field] ?? ""} aria-invalid={invalidFields.includes(field)} onChange={event => update(field, Number(event.target.value))} /></label>)}
      <label className="text-sm">{copy.earliestStartLocalTime}<input type="time" className={inputClass} value={draft.earliestStartLocalTime} onChange={event => update("earliestStartLocalTime", event.target.value)} /></label>
      <label className="text-sm">{copy.darkness}<select className={inputClass} value={draft.darkness} onChange={event => update("darkness", event.target.value as TripSettings["darkness"])}>{(["warn", "forbid", "ignore"] as const).map(value => <option key={value} value={value}>{copy[value]}</option>)}</select></label>
      <label className="text-sm">{copy.hotelRate}<input type="number" min="0" step="0.01" className={inputClass} value={draft.hotelNightRateEur} onChange={event => update("hotelNightRateEur", Number(event.target.value))} /></label>
      <label className="text-sm">{copy.consumption}<input type="number" min="0.1" step="0.1" required className={inputClass} value={consumption} onChange={event => setConsumption(Number(event.target.value))} /></label>
      <label className="text-sm">{copy.height}<input type="number" min="0.1" step="0.01" className={inputClass} value={height} onChange={event => setHeight(event.target.value)} /></label>
      <label className="text-sm">{copy.tyres}<select className={inputClass} aria-describedby="trip-tyre-help" value={draft.equipment3pmsf} onChange={event => update("equipment3pmsf", event.target.value as TripSettings["equipment3pmsf"])}>{(["yes", "no", "unknown"] as const).map(value => <option key={value} value={value}>{copy[value]}</option>)}</select></label>
      <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="h-11 w-11 shrink-0" checked={draft.carriesSocksOrChains} onChange={event => update("carriesSocksOrChains", event.target.checked)} />{copy.socks}</label>
      <label className="text-sm">{copy.entryLeg}<select className={inputClass} value={draft.entryLeg} onChange={event => update("entryLeg", event.target.value as TripSettings["entryLeg"])}><option value="PL_S8_A4">{copy.s8}</option><option value="PL_A2">{copy.a2}</option></select></label>
      {draft.entryLeg === "PL_S8_A4" && <label className="text-sm">{copy.germanConnection}<select className={inputClass} value={draft.germanConnection ?? "hermsdorf"} onChange={event => update("germanConnection", event.target.value as TripSettings["germanConnection"])}><option value="a72">{copy.a72}</option><option value="hermsdorf">{copy.hermsdorf}</option></select></label>}
    </div>
    <p className="text-sm text-stone-600">{copy.connectionHelp}</p>
    <p id="trip-tyre-help" className="text-sm text-stone-600">{copy.tyreHelp}</p>
    {message === copy.saved ? <p role="status">{message}</p> : <TripWriteFeedback message={message} />}
    <button type="submit" disabled={isPending} className="min-h-[44px] min-w-[44px] rounded-xl bg-orange-700 px-5 text-white disabled:opacity-50">{isPending ? copy.saving : copy.save}</button>
  </form>;
}
