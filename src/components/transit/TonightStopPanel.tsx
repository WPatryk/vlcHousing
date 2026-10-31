"use client";

import React, { useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCompleteTripAction } from "@/app/actions";
import { findTonightStops } from "@/lib/calculators/tonight_stop";
import { getDaylight } from "@/lib/calculators/daylight";
import type { ActivePlanInput } from "@/lib/calculators/trip_workspace";
import { generateHotelSearchLink } from "@/lib/calculators/transit_hotels";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatDuration, formatMoney, formatWallClock } from "@/lib/i18n/trip_format";
import { TripVersionContext, TripWriteFeedback, assertTripOnline, tripWriteError } from "./TripWriteFeedback";
import { useNow } from "./useNow";
import { describeWarning } from "./TripDayPlan";

const controlClass = "min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2";
const MINUTES_PER_HOUR = 60;

function TonightDraft(input: ActivePlanInput & { now: string }) {
  const { t, language } = useLanguage();
  const copy = t.tonightStop;
  const router = useRouter();
  const expectedPlanVersion = useContext(TripVersionContext);
  const [hours, setHours] = useState(1);
  const [isWithinHours, setIsWithinHours] = useState(false);
  const [nodeId, setNodeId] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const remainingDrivingMinutes = isWithinHours ? hours * MINUTES_PER_HOUR : undefined;
  const result = findTonightStops({ ...input, remainingDrivingMinutes });
  const choice = result.choices.find(choice => choice.node.id === nodeId);
  const isBooked = choice && input.stays.some(stay => stay.nightIndex === choice.nightIndex && stay.status === "locked");

  function save() {
    if (!choice || isBooked) return;
    startTransition(async () => {
      try {
        assertTripOnline();
        const existing = input.stays.find(stay => stay.nightIndex === choice.nightIndex && stay.nodeId === choice.node.id && stay.status === "suggested");
        const upsert = existing ? { nightIndex: choice.nightIndex, nodeId: choice.node.id } : {
          nightIndex: choice.nightIndex, nodeId: choice.node.id, hotelName: null, address: null, phone: null, bookingRef: null, bookingUrl: null,
          nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null,
        };
        const saved = await saveCompleteTripAction({ ...input.settings, expectedPlanVersion, expectedRouteId: input.settings.activeRouteId,
          expectedEntryLeg: input.settings.entryLeg, expectedConnection: input.settings.germanConnection ?? "hermsdorf",
          tonightStop: { nightIndex: choice.nightIndex, nodeId: choice.node.id, remainingDrivingMinutes }, upserts: [upsert] });
        if (!saved.success) throw new Error(saved.error);
        router.refresh();
      } catch (error) { setMessage(tripWriteError(error)); }
    });
  }

  return <div className="space-y-4" data-testid="tonight-stop">
    <p>{copy.planned}: <strong>{result.plannedNode?.name ?? copy.noNight}</strong></p>
    <p className="text-sm">{copy.help}</p>
    <label className="block">{copy.mode}<select className={`${controlClass} w-full`} value={isWithinHours ? "hours" : "normal"} onChange={event => { setIsWithinHours(event.target.value === "hours"); setNodeId(""); }}><option value="normal">{copy.normal}</option><option value="hours">{copy.within}</option></select></label>
    {isWithinHours && <label className="block">{copy.hours}<input className={`${controlClass} w-full`} type="number" min="0.05" max="24" step="0.05" value={hours} onChange={event => { setHours(Number(event.target.value)); setNodeId(""); }} /></label>}
    {result.choices.length === 0 && <p role="status">{copy.none}</p>}
    <div className="flex flex-wrap gap-3">{result.choices.map(candidate => <div key={candidate.node.id} className="space-y-2 rounded-xl border border-stone-200 p-3">
      <button className={controlClass} type="button" aria-pressed={nodeId === candidate.node.id} onClick={() => setNodeId(candidate.node.id)}>{candidate.node.name}</button>
      <a className={`${controlClass} block`} href={generateHotelSearchLink({ town: candidate.node.name, country: candidate.node.country })} target="_blank" rel="noopener noreferrer">{copy.search}: {candidate.node.name}</a>
    </div>)}</div>
    {choice && <div className="space-y-2 rounded-xl bg-white p-4" data-testid="tonight-preview">
      <p>{copy.preview}</p>
      <p>{t.drivingAllowance.endpoint}: {choice.node.name} · {formatWallClock(choice.day.endAt, language)}</p>
      <p>{t.drivingAllowance.driving}: {formatDuration(choice.drivingMinutes, t.roadTrip)}</p>
      <p>{t.drivingAllowance.breaks}: {formatDuration(choice.day.blocks.flatMap(block => block.stops).reduce((sum, stop) => sum + stop.minutes, 0), t.roadTrip)}</p>
      <p>{copy.days}: {choice.active.plan.days.length} · {t.drivingAllowance.nights}: {choice.active.plan.totals.nights}</p>
      <p>{t.drivingAllowance.arrival}: {formatWallClock(choice.active.plan.days.at(-1)!.endAt, language)}</p>
      <p>{t.drivingAllowance.cost}: {formatMoney((choice.active.plan.totals.nights - result.baseline.plan.totals.nights) * input.settings.hotelNightRateEur, language, { isSigned: true })}</p>
      <p>{t.drivingAllowance.unknown}</p>
      {choice.active.plan.warnings.map((warning, index) => <p key={index}>{describeWarning(t.roadTrip, warning)}</p>)}
      <p>{copy.details}</p>
      {isBooked ? <p>{copy.fixed}</p> : <button type="button" className={controlClass} disabled={isPending} onClick={save}>{copy.save}</button>}
    </div>}
    <TripWriteFeedback message={message} fallback={copy.failed} />
  </div>;
}

export function TonightStopPanel(input: ActivePlanInput) {
  const { t } = useLanguage();
  const version = useContext(TripVersionContext);
  const now = useNow();
  return <section className="space-y-3 rounded-3xl border border-stone-200 bg-stone-50 p-5" aria-label={t.tonightStop.title}>
    <h3 className="font-serif text-xl font-bold">{t.tonightStop.title}</h3>
    {now && <TonightDraft key={`${version}:${now.slice(0, 10)}`} {...input} now={now} daylight={getDaylight} />}
  </section>;
}
