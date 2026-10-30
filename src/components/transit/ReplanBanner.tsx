"use client";
import { TripVersionContext, TripWriteFeedback, tripWriteError } from "./TripWriteFeedback";

import React, { useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReplanKind, ReplanOption } from "@/lib/calculators/trip_replan";
import { classifyApplication, classifySlack, optionTarget, type TripSetup } from "@/lib/calculators/trip_workspace";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatDuration, formatWallClock } from "@/lib/i18n/trip_format";
import type { RouteDefinition } from "@/lib/routes/route_types";
import { showToast } from "@/lib/ui/toast_store";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { persistTransition } from "./replan_persistence";

const UNDO_TOAST_MS = 12000;
const OPTION_COPY_KEYS = {
  extend_today: "replanExtendToday",
  start_earlier_tomorrow: "replanStartEarlierTomorrow",
  add_night: "replanAddNight",
  shift_arrival: "replanShiftArrival",
  change_unlocked_stay: "replanChangeUnlockedStay",
  finish_earlier: "replanFinishEarlier",
  longer_break: "replanLongerBreak",
} as const satisfies Record<ReplanKind, string>;
const buttonClass = "min-h-[44px] min-w-[44px] rounded-xl px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600";

function useOptionTitle(route: RouteDefinition) {
  const { t, language } = useLanguage();
  return (option: ReplanOption): string => {
    const stayNode = route.nodes.find(node => node.id === option.suggestedStays[0]?.nodeId);
    return fillTemplate(t.roadTrip[OPTION_COPY_KEYS[option.kind]], {
      place: stayNode?.name ?? "",
      time: option.settings.earliestStartLocalTime,
      arrival: formatWallClock(option.settings.arrivalAt ?? option.summary.arrivalAt, language),
      minutes: option.settings.mainBreakMinutes,
    });
  };
}

function ConfirmArrivalDialog({ option, current, title, onConfirm, onCancel }: { option: ReplanOption; current: TripSetup; title: string; onConfirm: () => void; onCancel: () => void }) {
  const { t, language } = useLanguage();
  const copy = t.roadTrip;
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { confirmRef.current?.focus(); }, []);
  const from = formatWallClock(current.settings.arrivalAt ?? option.summary.arrivalAt, language);
  const to = formatWallClock(option.settings.arrivalAt ?? option.summary.arrivalAt, language);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="replan-confirm-title" onKeyDown={event => { if (event.key === "Escape") onCancel(); }} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl">
      <h3 id="replan-confirm-title" className="font-serif text-lg font-bold">{copy.replanConfirmTitle}</h3>
      <p className="text-sm font-medium">{title}</p>
      <p data-testid="replan-confirm-arrival" className="rounded-xl bg-stone-100 p-3 font-mono text-sm">{fillTemplate(copy.replanConfirmBody, { from, to })}</p>
      <p className="text-sm text-stone-600">{fillTemplate(copy.replanConfirmScheduled, { scheduled: formatWallClock(option.summary.arrivalAt, language) })}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={`${buttonClass} border border-stone-300`}>{copy.replanCancel}</button>
        <button ref={confirmRef} type="button" onClick={onConfirm} className={`${buttonClass} bg-orange-700 text-white`}>{copy.replanConfirm}</button>
      </div>
    </div>
  </div>;
}

function OptionAction({ option, isBusy, onApply }: { option: ReplanOption; isBusy: boolean; onApply: () => void }) {
  const { t } = useLanguage();
  const copy = t.roadTrip;
  const mode = classifyApplication(option);
  if (mode === "needs_unlock") return <div><p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">{copy.replanUnlockFirst}</p><p className="mt-1 text-xs text-stone-600">{copy.replanUnlockHint}</p></div>;
  if (mode === "not_applicable") return <p className="text-xs text-stone-600">{copy.replanNotApplicable}</p>;
  return <button type="button" disabled={isBusy} onClick={onApply} className={`${buttonClass} bg-orange-700 text-white`}>{copy.replanApply}</button>;
}

/** Proposals only: nothing is saved until Apply (moves of the target arrival also need a confirmation, D18). */
export function ReplanBanner({ options, current, route, isAhead }: { options: ReplanOption[]; current: TripSetup; route: RouteDefinition; isAhead: boolean }) {
  const { t, language } = useLanguage();
  const copy = t.roadTrip;
  const router = useRouter();
  const expectedPlanVersion = useContext(TripVersionContext);
  const describe = useOptionTitle(route);
  const [pending, setPending] = useState<ReplanOption | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const euro = new Intl.NumberFormat(language, { style: "currency", currency: "EUR", signDisplay: "exceptZero", maximumFractionDigits: 0 });

  async function apply(option: ReplanOption) {
    setPending(null);
    setIsBusy(true);
    setMessage("");
    const applied = optionTarget(option);
    const result = await persistTransition(current, applied, expectedPlanVersion);
    setIsBusy(false);
    if (!result.success) { setMessage(tripWriteError(result.error, copy.replanFailed)); return; }
    router.refresh();
    showToast({
      message: fillTemplate(copy.replanApplied, { option: describe(option) }), type: "success", duration: UNDO_TOAST_MS,
      action: { label: copy.replanUndo, onClick: async () => {
        const undone = await persistTransition(applied, current, result.data.planVersion);
        if (undone.success) router.refresh();
        else setMessage(tripWriteError(undone.error, copy.replanUndoFailed));
        const isOutdated = !undone.success && undone.error === PLAN_CHANGED_ERROR;
        showToast({ message: undone.success ? copy.replanUndone : isOutdated ? t.tripSave.outdated : copy.replanUndoFailed, type: undone.success ? "info" : "error",
          action: isOutdated ? { label: t.tripSave.reload, onClick: () => window.location.reload() } : undefined });
      } },
    });
  }

  function request(option: ReplanOption) {
    if (classifyApplication(option) === "needs_confirmation") setPending(option);
    else void apply(option);
  }

  return <section data-testid="replan-banner" aria-label={isAhead ? copy.replanTitleAhead : copy.replanTitleBehind} className="space-y-4 rounded-3xl border border-amber-300 bg-amber-50 p-5 sm:p-6">
    <div>
      <h3 className="font-serif text-xl font-bold text-amber-950">{isAhead ? copy.replanTitleAhead : copy.replanTitleBehind}</h3>
      <p className="text-sm text-amber-900">{isAhead ? copy.replanSubtitleAhead : copy.replanSubtitleBehind}</p>
    </div>
    <TripWriteFeedback message={message} />
    <ul className="grid gap-3 lg:grid-cols-3">{options.map(option => {
      const slack = classifySlack(option.summary.slackMinutes);
      const slackText = slack.kind === "on_track" ? copy.slackOnTrack : fillTemplate(slack.kind === "behind" ? copy.slackBehind : copy.slackAhead, { time: formatDuration(slack.minutes, copy) });
      return <li key={option.id} data-testid={`replan-option-${option.kind}`} className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4">
        <div className="space-y-1">
          <p className="font-semibold">{describe(option)}</p>
          <p className="text-xs text-stone-600">{fillTemplate(copy.replanScheduled, { arrival: formatWallClock(option.summary.arrivalAt, language), slack: slackText })}</p>
          {option.costDeltaEur !== 0 && <p className="text-xs text-stone-600">{fillTemplate(copy.replanHotels, { amount: euro.format(option.costDeltaEur) })}</p>}
        </div>
        <OptionAction option={option} isBusy={isBusy} onApply={() => request(option)} />
      </li>;
    })}</ul>
    {pending && <ConfirmArrivalDialog option={pending} current={current} title={describe(pending)} onConfirm={() => void apply(pending)} onCancel={() => setPending(null)} />}
  </section>;
}
