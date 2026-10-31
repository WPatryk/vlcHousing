import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { composeRoute } from "@/lib/routes/route_catalog";
import { planTrip } from "@/lib/calculators/trip_planner";
import { DEFAULT_DRIVING_LIMITS } from "@/lib/calculators/trip_settings";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { TripDayPlan } from "./TripDayPlan";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ cancelOvernightStayAction: vi.fn() }));

describe("daylight itinerary explanation", () => {
  it.each([
    ["en", "Wait for daylight until 08:00"], ["pl", "Poczekaj na światło dzienne do 08:00"],
  ] as const)("explains the wait in %s", (language, expected) => {
    const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
    const plan = planTrip({ route, anchors: { arrivalAt: "2026-11-06T18:00:00+01:00", days: 4 },
      limits: { ...DEFAULT_DRIVING_LIMITS, darkness: "forbid" },
      daylight: date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: `${date}T18:00:00+01:00` }) });
    const html = renderToStaticMarkup(<LanguageProvider initialLanguage={language}><TripDayPlan plan={plan} route={route} stays={[]} isFromPosition={false} isHeldDropped={false} /></LanguageProvider>);
    expect(html).toContain(expected);
  });

  it("labels an impossible pinned daylight plan", () => {
    const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
    const plan = planTrip({ route, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 4 },
      limits: { ...DEFAULT_DRIVING_LIMITS, darkness: "forbid" },
      daylight: date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: `${date}T18:00:00+01:00` }) });
    expect(renderToStaticMarkup(<TripDayPlan plan={plan} route={route} stays={[]} isFromPosition={false} isHeldDropped={false} />)).toContain("Does not fit these driving limits");
  });
});
