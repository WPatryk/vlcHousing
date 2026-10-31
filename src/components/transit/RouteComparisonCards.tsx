"use client";
import { TripVersionContext, TripWriteFeedback, tripWriteError, assertTripOnline } from "./TripWriteFeedback";
import React, { useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTripSettingsAction } from "@/app/actions";
import { ROUTE_CHANGED_ERROR, ROUTE_CONFIRMATION_ERROR } from "@/lib/actions/trip_validation";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { compareRoute, type CostedStay } from "@/lib/calculators/route_comparison";
import type { TripSettings } from "@/lib/calculators/trip_settings";
import type { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import type { RouteId } from "@/lib/routes/route_types";
import type { TripPlan } from "@/lib/calculators/trip_planner_types";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { formatMoney, formatWallClock } from "@/lib/i18n/trip_format";

const routeIds: RouteId[] = ["R1", "R1B", "R2", "R3"];
const MINUTES_PER_HOUR = 60;
function seasonalStatus(plan: TripPlan, settings: TripSettings) {
  if (plan.warnings.some(warning => warning.code === "SEASONAL_RULE_UNMET")) return "notCompliant";
  if (plan.warnings.some(warning => warning.code === "SEASONAL_RULE_UNVERIFIED")) return "unverified";
  return settings.equipment3pmsf !== "yes" && settings.carriesSocksOrChains ? "socksCompliant" : "compliant";
}
/** Four offline comparisons, mounted in the Road Trip workspace (collapsed by default once the trip has started). */
export function RouteComparisonCards({ settings, profile, lockedStays, fxPlnEur, hasCheckins = false }: { settings: TripSettings; profile: RelocationProfileData; lockedStays: CostedStay[]; fxPlnEur: number; hasCheckins?: boolean }) {
  const { t, language } = useLanguage();
  const copy = t.routeCosts;
  const router = useRouter();
  const expectedPlanVersion = useContext(TripVersionContext);
  const [message, setMessage] = useState("");
  const [pendingRouteId, setPendingRouteId] = useState<RouteId | undefined>();
  const [isPending, startTransition] = useTransition();
  const comparisons = routeIds.map(id => {
    try { return { id, result: compareRoute(settings, id, { consumptionLPer100Km: profile.loadedConsumptionLPer100Km, heightM: profile.vehicleHeightWithBoxM ?? undefined }, lockedStays, fxPlnEur) }; }
    catch { return { id, result: undefined }; }
  });
  const feasible = comparisons.flatMap(item => item.result?.plan.feasible ? [item.result] : []);
  const fewestDays = Math.min(...feasible.map(item => item.plan.derived.days));
  const cheapest = Math.min(...feasible.filter(item => item.costs.isComplete).map(item => item.costs.totalEur));
  function activate(activeRouteId: RouteId, confirmRouteChange = false) {
    setPendingRouteId(undefined);
    startTransition(async () => {
      try {
        assertTripOnline();
        const result = await saveTripSettingsAction({ ...settings, activeRouteId, expectedRouteId: settings.activeRouteId, expectedEntryLeg: settings.entryLeg, expectedConnection: settings.germanConnection ?? "hermsdorf", confirmRouteChange, expectedPlanVersion });
        if (!result.success) {
          // A partner's check-in can add progress after this page loaded: ask for confirmation instead of switching silently.
          if (result.error === ROUTE_CONFIRMATION_ERROR) { setPendingRouteId(activeRouteId); return; }
          if (result.error === ROUTE_CHANGED_ERROR) router.refresh();
          setMessage(tripWriteError(result.error)); return;
        }
        router.refresh();
      } catch (error) { setMessage(tripWriteError(error)); }
    });
  }
  return <section aria-label={copy.title} className="space-y-3">
    <h2 className="font-serif text-xl font-bold">{copy.title}</h2>
    <TripWriteFeedback message={message} fallback={copy.failed} />
    {pendingRouteId && <div role="alertdialog" aria-label={copy.switchConfirm} className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <p>{copy.switchWarning}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isPending} onClick={() => activate(pendingRouteId, true)} className="min-h-[44px] min-w-[44px] rounded-xl bg-orange-700 px-4 text-sm text-white disabled:opacity-50">{copy.switchConfirm}</button>
        <button type="button" onClick={() => setPendingRouteId(undefined)} className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 bg-white px-4 text-sm">{copy.switchCancel}</button>
      </div>
    </div>}
    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">{comparisons.map(({ id, result }) => <article key={id} aria-label={id} className="w-[85vw] max-w-sm shrink-0 snap-start rounded-3xl border border-stone-200 bg-white p-5 lg:w-auto lg:min-w-0">
      <div className="flex flex-wrap gap-2"><h3 className="font-serif text-lg font-bold">{id} · {copy[id.toLowerCase() as "r1" | "r1b" | "r2" | "r3"]}</h3>{id === settings.activeRouteId && <span className="rounded-full bg-orange-100 px-2 py-1 text-xs">{copy.active}</span>}</div>
      {!result?.plan.feasible ? <p className="mt-4 text-sm">{copy.infeasible}</p> : <>
        <p className="mt-4 font-mono text-sm">{formatNumber(result.plan.totals.km, 1, language)} km · {formatNumber(result.plan.totals.drivingMinutes / MINUTES_PER_HOUR, 1, language)} {copy.drivingHours}</p>
        <p className="text-sm">{result.plan.derived.days} {copy.daysNeeded} · {copy.derivedDeparture}: {formatWallClock(result.plan.derived.departureAt, language)}</p>
        <div className="my-3 flex flex-wrap gap-2 text-xs">{result.plan.derived.days === fewestDays && <span className="rounded-full bg-stone-100 px-2 py-1">{copy.fewestDays}</span>}{result.costs.isComplete && result.costs.totalEur === cheapest && <span className="rounded-full bg-stone-100 px-2 py-1">{copy.cheapest}</span>}</div>
        <RouteCostBreakdown costs={result.costs} fxPlnEur={fxPlnEur} />
        <p className="my-3 rounded-xl bg-stone-100 p-2 text-sm">{copy[seasonalStatus(result.plan, settings)]}</p>
        <p className="text-xs text-stone-600">{copy.weatherNote}</p>
        <ul className="my-3 flex flex-wrap gap-2">{result.route.risks.map((risk, index) => <li key={risk} className="rounded-xl border border-stone-200 px-2 py-1 text-xs text-stone-700">{[copy.riskTolls, copy.riskSeason, copy.riskFuel, id === "R2" ? copy.riskR2 : copy.riskR3][index]}</li>)}</ul>
        {id !== settings.activeRouteId && <button type="button" disabled={isPending} onClick={() => hasCheckins ? setPendingRouteId(id) : activate(id)} className="mt-3 min-h-[44px] min-w-[44px] w-full rounded-xl bg-orange-700 px-3 text-sm text-white disabled:opacity-50">{copy.useRoute}</button>}
      </>}
    </article>)}</div>
  </section>;
}

function RouteCostBreakdown({ costs, fxPlnEur }: { costs: ReturnType<typeof compareRoute>["costs"]; fxPlnEur: number }) {
  const { t, language } = useLanguage();
  const copy = t.routeCosts;
  const money = (value: number, currency: "EUR" | "PLN" = "EUR") => formatMoney(value, language, { currency });
  return <>
        <dl className="my-4 space-y-2 text-sm">{(["fuel", "tolls", "vignettes", "hotels"] as const).map(key => <div key={key} className="flex justify-between gap-2"><dt>{copy[key]}</dt><dd>{Number.isFinite(costs[key].totalEur) ? money(costs[key].totalEur) : copy.unverifiedAmount}</dd></div>)}</dl>
        <p className="text-sm font-semibold">{costs.isComplete ? copy.total : copy.knownTotal}: {money(costs.isComplete ? costs.totalEur : costs.knownTotalEur)}</p>
        <p className="text-xs text-stone-600">{money((costs.isComplete ? costs.totalEur : costs.knownTotalEur) * fxPlnEur, "PLN")}</p>
        {!costs.isComplete && <p className="mt-2 text-sm text-amber-900">{copy.unknownTolls}</p>}
  </>;
}
