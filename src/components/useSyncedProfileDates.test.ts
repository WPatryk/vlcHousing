// @vitest-environment jsdom
import { expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { useSyncedProfileDates } from "./useSyncedProfileDates";

const saved = { ...DEFAULT_RELOCATION_PROFILE, departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00" };

it("falls back to the default profile when none is saved", () => {
  const { result } = renderHook(() => useSyncedProfileDates(undefined));
  expect(result.current[0]).toBe(DEFAULT_RELOCATION_PROFILE);
});

it("takes the saved trip dates when the server profile changes without discarding local edits", () => {
  const { result, rerender } = renderHook(({ initial }) => useSyncedProfileDates(initial), { initialProps: { initial: saved } });
  act(() => result.current[1](current => ({ ...current, loadedConsumptionLPer100Km: 9.5 })));
  rerender({ initial: { ...saved, departureAt: "2026-11-04T07:00:00+01:00", arrivalAt: "2026-11-07T15:00:00+01:00" } });
  expect(result.current[0]).toMatchObject({ departureAt: "2026-11-04T07:00:00+01:00", arrivalAt: "2026-11-07T15:00:00+01:00", moveDate: "2026-11-07", loadedConsumptionLPer100Km: 9.5 });
});
