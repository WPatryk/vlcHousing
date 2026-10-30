import { expect, it, vi } from "vitest";
import { parseCheckinQueue, replayCheckin, type QueuedCheckin } from "./checkin_queue";

const queued: QueuedCheckin = {
  id: "offline-1", routeKey: "R1:PL_S8_A4",
  input: { source: "tap", nodeId: "de-dresden", kmFromStart: 647.2, at: "2026-11-03T15:00:00Z" },
};

it("removes a queued write only when the action confirms success", async () => {
  const record = vi.fn().mockResolvedValue({ success: true, data: { id: 42 } });
  expect(await replayCheckin(queued, { routeKey: "R1:PL_S8_A4", checkins: [] }, record)).toEqual({ status: "confirmed" });
});

it("keeps a lost response queued and reconciles a committed write before retrying", async () => {
  const record = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
  expect(await replayCheckin(queued, { routeKey: "R1:PL_S8_A4", checkins: [] }, record)).toEqual({ status: "retry" });
  record.mockClear();
  const saved = { ...queued.input, germanConnection: "hermsdorf" as const, id: 42, routeId: null, createdBy: "Patryk" as const, nodeId: "de-dresden", odometerKm: null, lat: null, lng: null, accuracyM: null };
  expect(await replayCheckin(queued, { routeKey: "R1:PL_S8_A4", checkins: [saved] }, record)).toEqual({ status: "confirmed" });
  expect(record).not.toHaveBeenCalled();
});

it("surfaces validation and route errors without treating them as network retries", async () => {
  const record = vi.fn().mockResolvedValue({ success: false, error: "Check-in is beyond the active route" });
  expect(await replayCheckin(queued, { routeKey: "R1:PL_S8_A4", checkins: [] }, record)).toEqual({ status: "rejected", error: "Check-in is beyond the active route" });
  record.mockClear();
  expect(await replayCheckin(queued, { routeKey: "R3:PL_A2", checkins: [] }, record)).toEqual({ status: "rejected", error: "route_changed" });
  expect(record).not.toHaveBeenCalled();
});

it("keeps the tap-time route when the active route changed before the replay", async () => {
  const tapped = { ...queued, input: { ...queued.input, routeId: "R1" } };
  const record = vi.fn().mockResolvedValue({ success: true, data: { id: 43 } });
  expect(await replayCheckin(tapped, { routeKey: "R2:PL_S8_A4", checkins: [] }, record)).toEqual({ status: "confirmed" });
  expect(record).toHaveBeenCalledWith(tapped.input);
});

it("does not mistake a check-in saved on another route for the queued one", async () => {
  const tapped = { ...queued, input: { ...queued.input, routeId: "R2" } };
  const saved = { ...queued.input, germanConnection: "hermsdorf" as const, id: 42, routeId: "R1", nodeId: "de-dresden", createdBy: "Patryk" as const, odometerKm: null, lat: null, lng: null, accuracyM: null };
  const record = vi.fn().mockResolvedValue({ success: true, data: { id: 43 } });
  await replayCheckin(tapped, { routeKey: "R1:PL_S8_A4", checkins: [saved] }, record);
  expect(record).toHaveBeenCalled();
});

it("rejects corrupt persisted data so it cannot be silently dropped or replayed", () => {
  expect(parseCheckinQueue(null)).toEqual([]);
  expect(() => parseCheckinQueue('{"broken":')).toThrow();
  expect(() => parseCheckinQueue('[{"input":{"source":"tap"}}]')).toThrow();
});

it("retains a legacy offline check-in instead of replaying its kilometres onto A72", async () => {
  const record = vi.fn().mockResolvedValue({ success: true, data: {} });
  expect(await replayCheckin(queued, { routeKey: "R1:PL_S8_A4:a72", checkins: [] }, record))
    .toEqual({ status: "rejected", error: "route_changed" });
  expect(record).not.toHaveBeenCalled();
});
