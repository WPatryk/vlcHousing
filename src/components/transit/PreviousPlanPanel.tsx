"use client";

import React, { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getTripStateAction, saveCompleteTripAction } from "@/app/actions";
import type { TripOvernightStay } from "@/db/schema";
import type { TripSettings } from "@/lib/calculators/trip_settings";
import { previewPreviousPlan, type PreviousPlan } from "@/lib/calculators/previous_plan";
import type { TripPosition } from "@/lib/calculators/trip_planner_types";
import type { PositionCheckin } from "@/lib/routes/position";
import { getDaylight } from "@/lib/calculators/daylight";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatWallClock } from "@/lib/i18n/trip_format";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { TRIP_WRITE_FAILED, TripVersionContext, TripWriteFeedback, assertTripOnline, tripWriteError } from "./TripWriteFeedback";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { describeWarning } from "./TripDayPlan";
import { useNow } from "./useNow";

interface Props { settings: TripSettings; stays: TripOvernightStay[]; position?: TripPosition; checkins: readonly PositionCheckin[]; heightM: number | null; isOpen: boolean; onToggle: () => void }
const buttonClass = "min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-4 py-2 font-semibold disabled:opacity-50";

function inspect(input: Parameters<typeof previewPreviousPlan>[0]) {
  try { return previewPreviousPlan(input); }
  catch { return undefined; }
}

function PreviousPlanDays({ preview }: { preview: NonNullable<ReturnType<typeof inspect>> }) {
  const { t, language } = useLanguage();
  return <>
    <ol className="space-y-3">{preview.active.plan.days.map(day => <li key={day.date} className="rounded-xl bg-white p-4">
      <p>{formatWallClock(day.startAt, language)} → {formatWallClock(day.endAt, language)}</p>
      <p>{formatNumber(day.startKm, 0, language)}–{formatNumber(day.endKm, 0, language)} km · {preview.active.route.nodes.find(node => node.id === day.overnightNodeId)?.name ?? "Valencia"}</p>
    </li>)}</ol>
    {preview.active.plan.warnings.map((warning, index) => <p key={index}>{describeWarning(t.roadTrip, warning)}</p>)}
  </>;
}

function PreviousPlanStays({ stays, preview }: { stays: TripOvernightStay[]; preview: ReturnType<typeof inspect> }) {
  const { t } = useLanguage();
  const nodes = preview?.active.route.nodes ?? [];
  return <>{stays.filter(stay => stay.status !== "cancelled").map(stay => {
    const town = nodes.find(node => node.id === stay.nodeId)?.name ?? stay.nodeId;
    const status = stay.status === "locked" ? t.tonightStop.booked : t.tonightStop.tentative;
    return <p key={stay.nightIndex} className="break-words">{stay.nightIndex}: {[town, status, stay.hotelName, stay.address, stay.bookingUrl].filter(Boolean).join(" · ")}</p>;
  })}</>;
}

function RestoreButton({ preview, isArrivalConfirmed, isBusy, onRestore }: { preview: ReturnType<typeof inspect>; isArrivalConfirmed: boolean; isBusy: boolean; onRestore: () => void }) {
  const { t } = useLanguage();
  const needsConfirmation = preview?.hasArrivalChange === true && !isArrivalConfirmed;
  return <button type="button" className={`${buttonClass} bg-orange-700 text-white`} disabled={isBusy || !preview?.canSave || needsConfirmation} onClick={onRestore}>{t.previousPlan.restore}</button>;
}

function PreviousPlanReview({ previous, preview, position, isArrivalConfirmed, onConfirm, isBusy, onRestore }: {
  previous: PreviousPlan; preview: ReturnType<typeof inspect>; position: TripPosition | undefined;
  isArrivalConfirmed: boolean; onConfirm: () => void; isBusy: boolean; onRestore: () => void;
}) {
  const { t, language } = useLanguage();
  const copy = t.previousPlan;
  const canRestore = preview?.canSave === true;
  return <div data-testid="previous-plan-preview" className="space-y-4">
    <p>{copy.fromPosition}: {formatNumber(position?.kmFromStart ?? 0, 0, language)} km</p>
    <p>{copy.arrival}: {formatWallClock(previous.settings.arrivalAt!, language)}</p>
    {preview && <PreviousPlanDays preview={preview} />}
    <PreviousPlanStays stays={previous.stays} preview={preview} />
    {!canRestore && <p role="alert">{copy.infeasible}</p>}
    <p>{copy.bookings}</p>
    {preview?.hasArrivalChange && <label className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-11 w-11 shrink-0" checked={isArrivalConfirmed} onChange={onConfirm} />{copy.confirm}</label>}
    <RestoreButton preview={preview} isArrivalConfirmed={isArrivalConfirmed} isBusy={isBusy} onRestore={onRestore} />
  </div>;
}

function PreviousPlanDraft(props: Props) {
  const { t } = useLanguage();
  const copy = t.previousPlan;
  const version = useContext(TripVersionContext);
  const router = useRouter();
  const now = useNow();
  const [previous, setPrevious] = useState<PreviousPlan | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isArrivalConfirmed, setIsArrivalConfirmed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let isActive = true;
    void getTripStateAction().then(result => {
      if (!isActive) return;
      if (!result.success) setMessage(TRIP_WRITE_FAILED);
      else if (result.data.plan.planVersion !== version) setMessage(PLAN_CHANGED_ERROR);
      else setPrevious(result.data.plan.previousPlan);
      setIsLoaded(true);
    }).catch(() => { if (isActive) { setMessage(TRIP_WRITE_FAILED); setIsLoaded(true); } });
    return () => { isActive = false; };
  }, [version]);
  const preview = previous && now ? inspect({ ...props, previous, now, daylight: getDaylight, vehicleHeightM: props.heightM ?? undefined }) : undefined;

  async function restore() {
    if (!preview?.canSave) return;
    setIsBusy(true);
    setMessage("");
    try {
      assertTripOnline();
      const result = await saveCompleteTripAction({ ...props.settings, expectedPlanVersion: version, expectedRouteId: props.settings.activeRouteId,
        expectedEntryLeg: props.settings.entryLeg, expectedConnection: props.settings.germanConnection ?? "hermsdorf", shouldRestorePrevious: true, isArrivalConfirmed });
      if (!result.success) { setMessage(tripWriteError(result.error)); return; }
      props.onToggle();
      router.refresh();
    } catch (error) { setMessage(tripWriteError(error)); }
    finally { setIsBusy(false); }
  }

  return <section data-testid="previous-plan" className="space-y-4 rounded-3xl border border-stone-200 bg-stone-50 p-5 sm:p-6">
    <h3 id="previous-plan-title" tabIndex={-1} className="font-serif text-xl font-bold">{copy.title}</h3>
    <p>{copy.explanation}</p>
    <TripWriteFeedback message={message} fallback={copy.failed} />
    {isLoaded && !previous && !message && <p>{copy.empty}</p>}
    {previous && <button type="button" className={buttonClass} aria-expanded={props.isOpen} onClick={props.onToggle}>{copy.preview}</button>}
    {props.isOpen && previous && <PreviousPlanReview previous={previous} preview={preview} position={props.position} isArrivalConfirmed={isArrivalConfirmed} onConfirm={() => setIsArrivalConfirmed(!isArrivalConfirmed)} isBusy={isBusy} onRestore={() => void restore()} />}
  </section>;
}

export function PreviousPlanPanel(props: Props) {
  const version = useContext(TripVersionContext);
  return <PreviousPlanDraft key={version} {...props} />;
}
