"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getTripStateAction, recordCheckinAction, undoCheckinAction } from "@/app/actions";
import type { TripCheckin } from "@/db/schema";
import { CHECKIN_QUEUE_KEY, connectionFromRouteKey, parseCheckinQueue, replayCheckin, type CheckinInput, type QueuedCheckin } from "@/lib/pwa/checkin_queue";

async function withQueueLock(work: () => Promise<void>) {
  if (navigator.locks) await navigator.locks.request(CHECKIN_QUEUE_KEY, work);
  else await work();
}

/** Durable local outbox. Web Locks serialize tabs; each acknowledged write is persisted separately. */
export function useCheckinQueue(routeKey: string, initialCheckins: TripCheckin[]) {
  const [checkins, setCheckins] = useState(initialCheckins);
  const [queue, setQueue] = useState<QueuedCheckin[]>([]);
  const [error, setError] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const isRunning = useRef(false);

  const persist = useCallback((items: QueuedCheckin[]) => {
    localStorage.setItem(CHECKIN_QUEUE_KEY, JSON.stringify(items));
    setQueue(items);
  }, []);

  const refresh = useCallback(async () => {
    const result = await getTripStateAction();
    if (!result.success) throw new Error(result.error);
    setCheckins(result.data.checkins);
    return { routeKey: `${result.data.plan.activeRouteId}:${result.data.plan.entryLeg}:${result.data.plan.germanConnection ?? "hermsdorf"}`, checkins: result.data.checkins };
  }, []);

  const replay = useCallback(async () => {
    const items = parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY));
    setQueue(items);
    for (const item of items) {
      if (item.error) continue;
      const state = await refresh();
      const result = await replayCheckin(item, state, async input => {
        const current = parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY));
        persist(current.map(entry => entry.id === item.id ? { ...entry, hasAttempted: true } : entry));
        return recordCheckinAction(input);
      });
      if (result.status === "retry") { setError("connection"); break; }
      const latest = parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY));
      if (result.status === "confirmed") {
        await refresh();
        persist(parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY)).filter(entry => entry.id !== item.id));
      } else {
        persist(latest.map(entry => entry.id === item.id ? { ...entry, error: result.error } : entry));
      }
    }
    await refresh();
  }, [persist, refresh]);

  const synchronize = useCallback(async () => {
    if (isRunning.current || !navigator.onLine) return;
    isRunning.current = true;
    setIsBusy(true);
    setError("");
    try {
      await withQueueLock(replay);
    } catch { setError("sync"); }
    finally { isRunning.current = false; setIsBusy(false); }
  }, [replay]);

  useEffect(() => {
    setCheckins(initialCheckins);
  }, [initialCheckins]);

  useEffect(() => {
    try { setQueue(parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY))); setIsReady(true); }
    catch { setError("storage"); }
    const handleOnline = () => { void synchronize(); };
    const handleStorage = () => {
      try { setQueue(parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY))); }
      catch { setError("storage"); }
      void synchronize();
    };
    void synchronize();
    window.addEventListener("online", handleOnline);
    window.addEventListener("storage", handleStorage);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("storage", handleStorage); };
  }, [synchronize]);

  const enqueue = async (input: CheckinInput) => {
    try {
      await withQueueLock(async () => {
        const items = parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY));
        persist([...items, { id: crypto.randomUUID(), routeKey, input: { ...input, germanConnection: connectionFromRouteKey(routeKey), routeId: input.routeId ?? routeKey.split(":")[0] } }]);
      });
      await synchronize();
    } catch { setError("storage"); }
  };

  const discard = async (id: string) => {
    try { await withQueueLock(async () => {
      const items = parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY));
      const item = items.find(entry => entry.id === id);
      if (item?.hasAttempted && !item.error) { setError("sync"); return; }
      persist(items.filter(entry => entry.id !== id));
    }); }
    catch { setError("storage"); }
  };

  const undo = async (id: number) => {
    setIsBusy(true);
    try {
      const result = await undoCheckinAction({ id });
      if (!result.success) { setError("undo"); return; }
      await refresh();
    } catch { setError("undo"); }
    finally { setIsBusy(false); }
  };

  return { checkins, queue, error, isReady, isBusy, enqueue, discard, undo, synchronize };
}
