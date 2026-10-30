/** Replay is caller-driven: the service worker caches GETs and must never cache action POSTs. */
import { z } from "zod";
import { checkinSchema } from "../actions/trip_validation";
import type { ActionResult } from "../actions/safe_action";
import type { TripCheckin } from "@/db/schema";
import type { GermanConnection } from "../routes/route_types";

export type CheckinInput = z.infer<typeof checkinSchema>;
const queuedCheckinSchema = z.object({
  id: z.string().min(1), routeKey: z.string().min(1), input: checkinSchema, error: z.string().optional(), hasAttempted: z.boolean().optional(),
}).strict();
export type QueuedCheckin = z.infer<typeof queuedCheckinSchema>;
export const CHECKIN_QUEUE_KEY = "vlc-checkins-v1";

/** Older durable queues predate A72 and keep the original distance basis. */
export function connectionFromRouteKey(routeKey: string): GermanConnection {
  const connection = routeKey.split(":")[2] ?? "hermsdorf";
  if (connection !== "hermsdorf" && connection !== "a72") throw new Error("Unknown queued German connection");
  return connection;
}

export function parseCheckinQueue(value: string | null): QueuedCheckin[] {
  return z.array(queuedCheckinSchema).parse(JSON.parse(value ?? "[]"));
}

function matchesSavedCheckin(input: CheckinInput, saved: TripCheckin): boolean {
  const keys: (keyof CheckinInput)[] = ["at", "source", "nodeId", "kmFromStart", "odometerKm", "lat", "lng", "accuracyM"];
  const isSameRoute = input.routeId === undefined || saved.routeId == null || input.routeId === saved.routeId;
  return isSameRoute && (input.germanConnection ?? "hermsdorf") === saved.germanConnection
    && keys.every(key => (input[key] ?? undefined) === (saved[key] ?? undefined));
}

/** Reconcile the exact payload before retrying a lost response; no server/schema changes required. */
export async function replayCheckin(
  queued: QueuedCheckin,
  state: { routeKey: string; checkins: TripCheckin[] },
  record: (input: CheckinInput) => Promise<ActionResult<unknown>>,
): Promise<{ status: "confirmed" } | { status: "rejected"; error: string } | { status: "retry" }> {
  if (state.checkins.some(saved => matchesSavedCheckin(queued.input, saved))) return { status: "confirmed" };
  if (queued.routeKey.split(":")[1] !== state.routeKey.split(":")[1] || connectionFromRouteKey(queued.routeKey) !== connectionFromRouteKey(state.routeKey)) return { status: "rejected", error: "route_changed" };
  try {
    const result = await record(queued.input);
    if (result.success) return { status: "confirmed" };
    return { status: "rejected", error: result.error };
  } catch {
    return { status: "retry" };
  }
}
