// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getTripStateAction, saveOvernightBookingAction } from "@/app/actions";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { composeRoute } from "@/lib/routes/route_catalog";
import { CHECKIN_QUEUE_KEY } from "@/lib/pwa/checkin_queue";
import { CHECKIN_BEYOND_ROUTE_ERROR } from "@/lib/actions/checkin_route";
import { GARAGE_TOO_LOW_ERROR } from "@/lib/actions/trip_validation";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { getDaylight } from "@/lib/calculators/daylight";
import { WhereAreWeCard } from "./WhereAreWeCard";
import { TransitHotelVaultCard } from "./TransitHotelVaultCard";
import { RoadsideBreakdownProtocolsCard } from "./RoadsideBreakdownProtocolsCard";
import { TonightStopPanel } from "./TonightStopPanel";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({
  getTripStateAction: vi.fn(), recordCheckinAction: vi.fn(), undoCheckinAction: vi.fn(),
  saveOvernightBookingAction: vi.fn(), upsertOvernightStayAction: vi.fn(), cancelOvernightStayAction: vi.fn(), saveCompleteTripAction: vi.fn(),
}));

const ISO_INSTANT = /\d{4}-\d\d-\d\dT\d\d:\d\d/;

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <><button onClick={() => setLanguage("pl")}>Polski</button><button onClick={() => setLanguage("en")}>English</button></>;
}

function savedTripState() {
  const saved = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
  return { success: true as const, data: { plan: { ...saved, speedCapKmh: saved.speedCapKmh ?? null, id: 1, planVersion: 0, previousPlan: null,
    pinnedAnchors: saved.pinnedAnchors.join(","), updatedAt: "2026-10-26T12:00:00Z", updatedBy: null }, stays: [], checkins: [] } };
}

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  vi.mocked(getTripStateAction).mockResolvedValue(savedTripState() as never);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });

it("explains a check-in the server rejected in the selected language and follows a language switch", async () => {
  localStorage.setItem(CHECKIN_QUEUE_KEY, JSON.stringify([{ id: "rejected-1", routeKey: "R1:PL_S8_A4:hermsdorf", hasAttempted: true, error: CHECKIN_BEYOND_ROUTE_ERROR,
    input: { source: "tap", nodeId: "de-dresden", kmFromStart: 647.2, routeId: "R1", germanConnection: "hermsdorf", at: "2026-11-03T12:00:00+01:00" } }]));
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} /></LanguageProvider>);
  const polish = "Tej aktualizacji pozycji nie zapisano. Wypada za końcem obecnej trasy. Odrzuć ją i zapisz pozycję ponownie.";
  expect((await screen.findByText(polish)).getAttribute("role")).toBe("alert");
  expect(screen.queryByText(new RegExp(CHECKIN_BEYOND_ROUTE_ERROR))).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByText("This position update was not saved. It is past the end of the current route. Discard it and save your position again.")).toBeTruthy();
});

async function submitBookedStay(error: string) {
  vi.mocked(saveOvernightBookingAction).mockResolvedValue({ success: false, error });
  const night = await screen.findByTestId("overnight-1");
  const form = night.querySelector("form")!;
  fireEvent.change(form.querySelector("select[name=hotelState]")!, { target: { value: "booked" } });
  fireEvent.change(form.querySelector("input[name=hotelName]")!, { target: { value: "Hotel Łódź" } });
  fireEvent.change(form.querySelector("input[name=address]")!, { target: { value: "ul. Piotrkowska 1" } });
  fireEvent.submit(form);
  await waitFor(() => expect(saveOvernightBookingAction).toHaveBeenCalled());
  return night;
}

it("explains a refused hotel booking in the selected language and keeps it current after a language switch", async () => {
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><TransitHotelVaultCard /></LanguageProvider>);
  const night = await submitBookedStay(GARAGE_TOO_LOW_ERROR);
  expect((await within(night).findByRole("alert")).textContent).toBe("Garaż jest za niski dla zmierzonej wysokości auta z zapasem 5 cm. Niczego nie zapisano.");
  fireEvent.click(screen.getByRole("button", { name: "English" }));
  expect(within(night).getByRole("alert").textContent).toBe("The garage is too low for the measured car height, including the 5 cm margin. Nothing was saved.");
});

it("keeps unexpected server details off the hotel card", async () => {
  render(<LanguageProvider initialLanguage="pl"><TransitHotelVaultCard /></LanguageProvider>);
  const night = await submitBookedStay("SQLITE_BUSY private diagnostic");
  expect((await within(night).findByRole("alert")).textContent).not.toContain("SQLITE_BUSY");
});

it("shows breakdown rules and problem guides in Polish", () => {
  render(<LanguageProvider initialLanguage="pl"><RoadsideBreakdownProtocolsCard /></LanguageProvider>);
  expect(screen.getByText("Zjedź na pas awaryjny (BAU, bande d'arrêt d'urgence).")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Przegrzanie silnika lub ostrzeżenie o płynie chłodzącym/ })).toBeTruthy();
  expect(screen.queryByText(/Engine Overheating/i)).toBeNull();
});

it("shows tonight's stop preview times on the trip clock instead of raw timestamps", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") });
  render(<LanguageProvider initialLanguage="pl"><TonightStopPanel settings={DEFAULT_TRIP_SETTINGS} stays={[]} checkins={[]} daylight={getDaylight} /></LanguageProvider>);
  const panel = await screen.findByTestId("tonight-stop");
  fireEvent.click(within(panel).getAllByRole("button", { pressed: false })[0]);
  const preview = await screen.findByTestId("tonight-preview");
  expect(preview.textContent).not.toMatch(ISO_INSTANT);
  expect(preview.textContent).not.toMatch(/€\s?-?\d/);
});
