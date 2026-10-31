import { z } from "zod";
export const PLAN_CHANGED_ERROR = "The trip was changed on another screen. Reload to see the latest plan before saving.";
export const planVersionSchema = z.number({ error: "Reload the latest plan before saving." }).int().nonnegative();
export const overnightStaySchema = z.object({
  nightIndex: z.number().int().positive(), nodeId: z.string().min(1),
  hotelName: z.string().max(300).nullable().optional(), address: z.string().max(1000).nullable().optional(), phone: z.string().max(100).nullable().optional(),
  bookingRef: z.string().max(300).nullable().optional(), nightRateEur: z.number().nonnegative().nullable().optional(), parkingFeeEur: z.number().nonnegative().nullable().optional(),
  bookingUrl: z.url({ protocol: /^https?$/ }).max(2000).nullable().optional(),
  garageHeightLimitM: z.number().positive().nullable().optional(),
  parkingSecurityType: z.enum(["enclosed_barrier", "monitored_underground", "closed_perimeter_gate", "locked_night_access", "street_unsecured"]).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
}).strict();
export const nightSchema = z.object({ nightIndex: z.number().int().positive() }).strict();
export const checkinSchema = z.object({
  nodeId: z.string().min(1).optional(), kmFromStart: z.number().nonnegative(), source: z.enum(["tap", "gps", "odometer"]),
  odometerKm: z.number().nonnegative().optional(), lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional(),
  accuracyM: z.number().nonnegative().optional(), routeId: z.string().min(1).optional(), at: z.iso.datetime({ offset: true }),
  germanConnection: z.enum(["a72", "hermsdorf"]).optional(),
}).strict().superRefine((input, ctx) => {
  if (input.source === "tap" && !input.nodeId) ctx.addIssue({ code: "custom", path: ["nodeId"], message: "Tap check-ins require a route node" });
  if (input.source === "odometer" && input.odometerKm === undefined) ctx.addIssue({ code: "custom", path: ["odometerKm"], message: "Odometer reading is required" });
  if (input.source === "gps" && (input.lat === undefined || input.lng === undefined || input.accuracyM === undefined)) ctx.addIssue({ code: "custom", path: ["lat"], message: "GPS coordinates and accuracy are required" });
});
export const undoCheckinSchema = z.object({ id: z.number().int().positive() }).strict();

export const ROUTE_CHANGED_ERROR = "The route was changed by your partner. Reload to see the current route.";
export const ROUTE_CONFIRMATION_ERROR = "ROUTE_CHANGE_CONFIRMATION_REQUIRED";
export const ENTRY_LEG_PROGRESS_ERROR = "The Polish entry leg cannot change after a check-in. Recorded distances must keep their original entry leg.";
export const CONNECTION_RECORDS_ERROR = "The German connection cannot change while check-ins or saved stops use it. Keep the original path.";

/** Stored progress fixes the shared entry leg; corridor changes keep their route-scoped confirmation rule. */
export function assertRouteWrite(write: { storedRouteId: string; requestedRouteId: string; expectedRouteId: string;
  storedEntryLeg: string; requestedEntryLeg: string; expectedEntryLeg: string;
  storedConnection: string; requestedConnection: string; expectedConnection: string; hasSavedStays: boolean;
  hasProgress: boolean; hasAnyProgress: boolean; isConfirmed: boolean }) {
  const selections = [[write.storedRouteId, write.expectedRouteId], [write.storedEntryLeg, write.expectedEntryLeg], [write.storedConnection, write.expectedConnection]];
  if (selections.some(([stored, expected]) => stored !== expected)) throw new Error(ROUTE_CHANGED_ERROR);
  if (write.requestedConnection !== write.storedConnection && [write.hasAnyProgress, write.hasSavedStays].some(Boolean)) throw new Error(CONNECTION_RECORDS_ERROR);
  if (write.requestedEntryLeg !== write.storedEntryLeg && write.hasAnyProgress) throw new Error(ENTRY_LEG_PROGRESS_ERROR);
  if (write.requestedRouteId !== write.storedRouteId && write.hasProgress && !write.isConfirmed) throw new Error(ROUTE_CONFIRMATION_ERROR);
}
