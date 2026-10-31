"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { TripCheckin } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { RouteDefinition } from "@/lib/routes/route_types";
import { kmFromStart } from "@/lib/routes/route_catalog";
import { checkinsForRoute, currentPosition, deriveCheckpoints, kmFromOdometer, snapToRoute, type PositionCheckin } from "@/lib/routes/position";
import { connectionFromRouteKey, type CheckinInput } from "@/lib/pwa/checkin_queue";
import { CHECKIN_BEYOND_ROUTE_ERROR, CHECKIN_NODE_MISMATCH_ERROR } from "@/lib/actions/checkin_route";
import { ROUTE_CHANGED_ERROR, TRIP_AUTH_ERROR } from "@/lib/actions/trip_validation";
import { formatNumber } from "@/lib/calculators/currency_converter";
import type { Translations } from "@/lib/i18n/translations";
import { useCheckinQueue } from "./useCheckinQueue";
import { TownCheckin } from "./TownCheckin";

const NEXT_CHECKPOINT_COUNT = 3;
const QUEUE_ERRORS: Record<string, string> = { storage: "storageError", sync: "syncError", connection: "syncError", undo: "undoError" };

function rejectionReason(error: string, text: Translations["whereAreWe"]) {
  if (error === "route_changed" || error === ROUTE_CHANGED_ERROR) return text.routeChanged;
  if (error === CHECKIN_BEYOND_ROUTE_ERROR) return text.beyondRoute;
  if (error === CHECKIN_NODE_MISMATCH_ERROR) return text.nodeMismatch;
  return error === TRIP_AUTH_ERROR ? text.signedOut : text.rejectedOther;
}
const GEOLOCATION_TIMEOUT_MS = 10000;
const buttonClass = "min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-4 py-3 text-left font-medium disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600";

type SaveCheckin = (input: CheckinInput) => Promise<void>;

function LocationCheckin({ route, isDisabled, save }: { route: RouteDefinition; isDisabled: boolean; save: SaveCheckin }) {
  const { t, language } = useLanguage();
  const text = t.whereAreWe;
  const [candidate, setCandidate] = useState<CheckinInput | null>(null);
  const [message, setMessage] = useState("");
  const [isLocating, setIsLocating] = useState(false);

  const locate = () => {
    setCandidate(null);
    setMessage("");
    if (!navigator.geolocation) { setMessage(text.locationUnavailable); return; }
    setIsLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(position => {
        setIsLocating(false);
        try {
          const { latitude: lat, longitude: lng, accuracy: accuracyM } = position.coords;
          const snap = snapToRoute(route, lat, lng);
          if (snap.status === "off_route") { setMessage(text.offRoute); return; }
          setCandidate({ source: "gps", kmFromStart: snap.kmFromStart, lat, lng, accuracyM, at: new Date().toISOString() });
        } catch { setMessage(text.locationUnavailable); }
      }, () => { setIsLocating(false); setMessage(text.locationUnavailable); }, { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 0 });
    } catch { setIsLocating(false); setMessage(text.locationUnavailable); }
  };

  const nextNode = route.nodes.find(node => kmFromStart(route, node.id) >= (candidate?.kmFromStart ?? 0)) ?? route.nodes[route.nodes.length - 1];
  return <div className="space-y-3">
    <button type="button" className={buttonClass} disabled={isDisabled || isLocating} onClick={locate}>{isLocating ? text.locating : text.useLocation}</button>
    {message && <p role="alert" className="text-amber-900">{message}</p>}
    {candidate && <div className="space-y-2 rounded-xl bg-orange-50 p-4">
      <p>{text.before.replace("{km}", formatNumber(kmFromStart(route, nextNode.id) - candidate.kmFromStart, 0, language)).replace("{place}", nextNode.name)}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={isDisabled} onClick={async () => { await save(candidate); setCandidate(null); }}>{text.confirmLocation}</button>
        <button type="button" className={buttonClass} onClick={() => setCandidate(null)}>{text.cancel}</button>
      </div>
    </div>}
  </div>;
}

function OdometerCheckin({ route, startOdometerKm, isDisabled, save }: { route: RouteDefinition; startOdometerKm: number | undefined; isDisabled: boolean; save: SaveCheckin }) {
  const { t } = useLanguage();
  const text = t.whereAreWe;
  const [reading, setReading] = useState("");
  const [error, setError] = useState("");
  const totalKm = kmFromStart(route, route.nodes[route.nodes.length - 1].id);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const odometerKm = Number(reading);
    if (reading.trim() === "" || !Number.isFinite(odometerKm) || odometerKm < 0) { setError(text.invalidOdometer); return; }
    const km = kmFromOdometer(startOdometerKm ?? odometerKm, odometerKm, totalKm);
    await save({ source: "odometer", kmFromStart: km, odometerKm, at: new Date().toISOString(), ...(startOdometerKm === undefined ? { nodeId: route.nodes[0].id } : {}) });
    setReading(""); setError("");
  };
  return <form onSubmit={submit} className="space-y-2 border-t border-stone-200 pt-4">
    <label htmlFor="trip-odometer" className="block font-medium">{text.odometer}</label>
    <p id="trip-odometer-hint" className="text-sm text-stone-600">{startOdometerKm === undefined ? text.startOdometer : text.currentOdometer}</p>
    <div className="flex flex-wrap gap-2">
      <input id="trip-odometer" type="number" min="0" step="any" inputMode="decimal" value={reading} onChange={event => setReading(event.target.value)} aria-describedby="trip-odometer-hint" className="min-h-[44px] w-40 rounded-xl border border-stone-300 px-3" />
      <button type="submit" className={buttonClass} disabled={isDisabled}>{startOdometerKm === undefined ? text.saveDeparture : text.saveOdometer}</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

/** `onPositionChange` reports the latest position, including check-ins still waiting in the outbox. */
export function WhereAreWeCard({ route, checkins, onPositionChange }: { route: RouteDefinition; checkins: TripCheckin[]; onPositionChange?: (position: PositionCheckin | undefined) => void }) {
  const { t, language } = useLanguage();
  const text = t.whereAreWe;
  const routeKey = `${route.id}:${route.entryLeg}:${route.germanConnection}`;
  const outbox = useCheckinQueue(routeKey, checkins);
  const positions = useMemo(() => {
    const pending = outbox.queue.filter(item => item.routeKey.split(":").slice(0, 2).join(":") === `${route.id}:${route.entryLeg}`
      && connectionFromRouteKey(item.routeKey) === route.germanConnection && !item.error);
    return [...checkinsForRoute(outbox.checkins, route.id).map(item => ({ ...item, canUndo: true })), ...pending.map(item => ({ ...item.input, id: item.id, canUndo: !item.hasAttempted }))];
  }, [outbox.checkins, outbox.queue, route.id, route.entryLeg, route.germanConnection]);
  const position = currentPosition(positions);
  useEffect(() => { onPositionChange?.(position); }, [position, onPositionChange]);
  const lastTap = currentPosition(positions.filter(item => item.source === "tap"));
  const checkpoints = deriveCheckpoints(route, positions);
  const next = checkpoints.filter(node => !node.isPassed).slice(0, NEXT_CHECKPOINT_COUNT);
  const start = positions.filter(item => item.kmFromStart === 0 && item.odometerKm != null).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  const isDisabled = !outbox.isReady || outbox.isBusy;

  return <section aria-label={text.title} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 text-stone-900 shadow-sm sm:p-6" aria-busy={outbox.isBusy}>
    <PositionReadout route={route} position={position} />
    <div className="grid gap-2 sm:grid-cols-3">
      {next.map(node => <button type="button" className={`${buttonClass} border-orange-700 bg-orange-700 text-white`} key={node.id} disabled={isDisabled} onClick={() => outbox.enqueue({ source: "tap", nodeId: node.id, kmFromStart: node.kmFromStart, at: new Date().toISOString() })}>{text.atCheckpoint.replace("{place}", node.name)}</button>)}
    </div>
    {lastTap && <button type="button" className={buttonClass} disabled={isDisabled || !lastTap.canUndo} onClick={() => typeof lastTap.id === "string" ? outbox.discard(lastTap.id) : outbox.undo(lastTap.id)}>{text.undo.replace("{place}", route.nodes.find(node => node.id === lastTap.nodeId)?.name ?? "")}</button>}
    <div role="status" aria-live="polite">{text.pending.replace("{count}", formatNumber(outbox.queue.length, 0, language))}</div>
    <QueueFeedback outbox={outbox} />
    <TownCheckin key={`town-${routeKey}`} route={route} isDisabled={isDisabled} save={outbox.enqueue} />
    <LocationCheckin key={routeKey} route={route} isDisabled={isDisabled} save={outbox.enqueue} />
    <OdometerCheckin key={`odometer-${routeKey}`} route={route} startOdometerKm={start?.odometerKm ?? undefined} isDisabled={isDisabled} save={outbox.enqueue} />
  </section>;
}

function PositionReadout({ route, position }: { route: RouteDefinition; position: (PositionCheckin & { nodeId?: string | null }) | undefined }) {
  const { t, language } = useLanguage();
  const text = t.whereAreWe;
  const totalKm = kmFromStart(route, route.nodes[route.nodes.length - 1].id);
  const doneKm = position?.kmFromStart ?? 0;
  const currentNode = route.nodes.find(node => node.id === position?.nodeId);
  return <>
    <h3 className="font-serif text-xl font-bold">{text.title}</h3>
    <p>{currentNode?.name ?? text.betweenCheckpoints}</p>
    <p className="text-lg font-semibold">{text.progress.replace("{done}", formatNumber(doneKm, 0, language)).replace("{remaining}", formatNumber(totalKm - doneKm, 0, language))}</p>
    {position ? <p className="text-sm text-stone-600">{text.lastCheckin} <time dateTime={position.at}>{new Date(position.at).toLocaleString(language === "pl" ? "pl-PL" : "en-GB")}</time></p> : <p>{text.noCheckin}</p>}
  </>;
}

function QueueFeedback({ outbox }: { outbox: ReturnType<typeof useCheckinQueue> }) {
  const { t } = useLanguage();
  const text = t.whereAreWe;
  return <div className="space-y-2">
    {outbox.error && <p role="alert">{text[(QUEUE_ERRORS[outbox.error] ?? "syncError") as keyof typeof text]}</p>}
    {outbox.queue.filter(item => item.error).map(item => <div key={item.id} className="rounded-xl bg-amber-50 p-3">
      <p role="alert">{text.rejected} {rejectionReason(item.error!, text)}</p>
      <button type="button" className={buttonClass} disabled={outbox.isBusy} onClick={() => outbox.discard(item.id)}>{text.discard}</button>
    </div>)}
    <button type="button" className={buttonClass} disabled={outbox.isBusy || !outbox.isReady} onClick={() => outbox.synchronize()}>{text.sync}</button>
  </div>;
}
