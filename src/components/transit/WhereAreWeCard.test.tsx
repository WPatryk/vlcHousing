// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { composeRoute } from "@/lib/routes/route_catalog";
import { WhereAreWeCard } from "./WhereAreWeCard";
import { recordCheckinAction, undoCheckinAction } from "@/app/actions";
import { CHECKIN_QUEUE_KEY } from "@/lib/pwa/checkin_queue";
import type { TripCheckin } from "@/db/schema";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { checkinSchema } from "@/lib/actions/trip_validation";

const backend = vi.hoisted(() => { const checkins: TripCheckin[] = []; return { checkins }; });

vi.mock("@/app/actions", () => ({
  getTripStateAction: vi.fn(async () => ({ success: true, data: { plan: { activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "hermsdorf" }, checkins: [...backend.checkins] } })),
  recordCheckinAction: vi.fn(async input => {
    const row = { nodeId: null, odometerKm: null, lat: null, lng: null, accuracyM: null, ...input, id: backend.checkins.length + 1, createdBy: "Patryk" };
    backend.checkins.push(row);
    return { success: true, data: row };
  }),
  undoCheckinAction: vi.fn(async ({ id }) => {
    backend.checkins = backend.checkins.filter(row => row.id !== id);
    return { success: true, data: { id } };
  }),
}));

beforeEach(() => {
  localStorage.clear(); backend.checkins = []; vi.clearAllMocks();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("searches listed route towns without moving progress until explicitly confirmed", async () => {
  render(<WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} />);
  const search = screen.getByRole("searchbox", { name: "Find a town on this route" });
  await waitFor(() => expect(screen.getByRole("button", { name: "We're here" }).hasAttribute("disabled")).toBe(true));
  fireEvent.change(search, { target: { value: "Dres" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Select the town we're in" }), { target: { value: "de-dresden" } });
  expect(screen.getByText("No position saved yet.")).toBeTruthy();
  expect(recordCheckinAction).not.toHaveBeenCalled();
  expect(screen.getByText(/647 km from departure/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "We're here" }));
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ source: "tap", nodeId: "de-dresden", kmFromStart: 647.2, routeId: "R1", germanConnection: "hermsdorf" })));
});

it("finds accented towns from an unaccented name", async () => {
  render(<WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "beziers" } });
  expect(screen.getByRole("option", { name: /^Béziers/ })).toBeTruthy();
});

it("rejects unmatched text and clears a selection when the search or composed route changes", async () => {
  const view = render(<WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} />);
  const select = screen.getByRole("combobox", { name: "Select the town we're in" });
  fireEvent.change(select, { target: { value: "de-hermsdorfer-kreuz" } });
  await waitFor(() => expect(screen.getByRole("button", { name: "We're here" }).hasAttribute("disabled")).toBe(false));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Atlantis" } });
  expect(screen.getByText(/No listed town matches/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "We're here" }));
  expect(recordCheckinAction).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  fireEvent.change(select, { target: { value: "de-hermsdorfer-kreuz" } });
  view.rerender(<WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "a72")} checkins={[]} />);
  expect(screen.queryByRole("option", { name: /^Hermsdorfer Kreuz/ })).toBeNull();
  expect(screen.getByRole("button", { name: "We're here" }).hasAttribute("disabled")).toBe(true);
  expect(recordCheckinAction).not.toHaveBeenCalled();
});

it("keeps a confirmed Polish town check-in offline through reload and sync", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  const content = <LanguageProvider initialLanguage="pl"><WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} /></LanguageProvider>;
  const first = render(content);
  await waitFor(() => expect(screen.getByRole("button", { name: "Jesteśmy w: Sieradz" }).hasAttribute("disabled")).toBe(false));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "de-dresden" } });
  fireEvent.click(screen.getByRole("button", { name: "Jesteśmy tutaj" }));
  await screen.findByText("Aktualizacje pozycji czekające na wysłanie: 1");
  first.unmount();
  render(content);
  await screen.findByText("Przejechano 647 km · pozostało 2120 km");
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  fireEvent(window, new Event("online"));
  await screen.findByText("Aktualizacje pozycji czekające na wysłanie: 0");
  expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ nodeId: "de-dresden", routeId: "R1", germanConnection: "hermsdorf" }));
});

it.each([
  ["R1", "Lyon", "Bern"],
  ["R1B", "Metz", "Millau"],
  ["R2", "Millau", "Lyon"],
  ["R3", "Bern", "Metz"],
])("limits the town list to %s with either entry and connection", (routeId, included, excluded) => {
  for (const entry of ["PL_S8_A4", "PL_A2"]) {
    for (const connection of ["hermsdorf", "a72"] as const) {
      const view = render(<WhereAreWeCard route={composeRoute(routeId, entry, connection)} checkins={[]} />);
      const names = screen.getAllByRole("option").map(option => option.textContent).join("\n");
      expect(names).toContain(included);
      expect(names).not.toContain(excluded);
      expect(names.includes("Dresden")).toBe(entry === "PL_S8_A4");
      expect(names.includes("Poznań")).toBe(entry === "PL_A2");
      expect(names.includes("Hof (A72 / A9)")).toBe(entry === "PL_S8_A4" && connection === "a72");
      view.unmount();
    }
  }
});

it("offers the odometer when geolocation is unavailable without console errors", async () => {
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
  const errors = vi.spyOn(console, "error");
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  const locationButton = await screen.findByRole("button", { name: "Use my location" });
  await waitFor(() => expect(locationButton.hasAttribute("disabled")).toBe(false));
  fireEvent.click(locationButton);
  expect(screen.getByRole("alert").textContent).toContain("Location is not available.");
  expect(screen.getByLabelText("Odometer (km)")).toBeTruthy();
  await waitFor(() => expect(errors).not.toHaveBeenCalled());
});

it("handles a denied location request with no console errors and keeps checkpoint buttons usable", async () => {
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: (_success: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1, message: "Denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }) } });
  const errors = vi.spyOn(console, "error");
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Use my location" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  expect(screen.getByRole("alert").textContent).toContain("Location is not available.");
  expect(screen.getByRole("button", { name: "We're at Sieradz" }).hasAttribute("disabled")).toBe(false);
  expect(errors).not.toHaveBeenCalled();
});

it("requires confirmation for an on-route GPS fix and never saves an off-route fix", async () => {
  let latitude = 51.0772;
  let longitude = 13.6836;
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: (success: PositionCallback) => success({ coords: { latitude, longitude, accuracy: 20, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) }, timestamp: 1, toJSON: () => ({}) }) } });
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Use my location" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  expect(screen.getByText("About 0 km before Dresden")).toBeTruthy();
  expect(recordCheckinAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirm this location" }));
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ source: "gps", lat: 51.0772, lng: 13.6836, accuracyM: 20 })));
  await waitFor(() => expect(screen.getByRole("button", { name: "Use my location" }).hasAttribute("disabled")).toBe(false));
  latitude = 48.8566; longitude = 2.3522;
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  expect(screen.getByRole("alert").textContent).toContain("more than 25 km from the route");
  expect(screen.queryByRole("button", { name: "Confirm this location" })).toBeNull();
  expect(recordCheckinAction).toHaveBeenCalledTimes(1);
});

it("keeps an offline tap through remount and replays it when connectivity returns", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  const props = { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] };
  const first = render(React.createElement(WhereAreWeCard, props));
  await waitFor(() => expect(screen.getByRole("button", { name: "We're at Sieradz" }).hasAttribute("disabled")).toBe(false));
  const primary = screen.getAllByRole("button", { name: /We're at/ });
  expect(primary.map(button => button.textContent)).toEqual(["We're at Sieradz", "We're at Wrocław", "We're at Zgorzelec / Görlitz"]);
  fireEvent.click(screen.getByRole("button", { name: "We're at Sieradz" }));
  await screen.findByText("Position updates waiting to send: 1");
  expect(recordCheckinAction).not.toHaveBeenCalled();
  first.unmount();
  render(React.createElement(WhereAreWeCard, props));
  await screen.findByText("Position updates waiting to send: 1");
  expect(screen.getByText("225 km done · 2,542 km remaining")).toBeTruthy();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  fireEvent(window, new Event("online"));
  await screen.findByText("Position updates waiting to send: 0");
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ source: "tap", nodeId: "pl-sieradz", kmFromStart: 225.1 })));
  expect(JSON.parse(localStorage.getItem(CHECKIN_QUEUE_KEY) ?? "null")).toEqual([]);
});

const savedTap = (id: number, routeId: string | null, kmFromStart: number): TripCheckin => ({ id, routeId, germanConnection: "hermsdorf", nodeId: "pl-sieradz", kmFromStart, source: "tap", odometerKm: null, lat: null, lng: null, accuracyM: null, at: "2026-11-03T12:00:00Z", createdBy: "Patryk" });

it("shows progress only from check-ins stored for the active route", async () => {
  backend.checkins.push(savedTap(1, "R1", 225.1));
  const props = { checkins: [...backend.checkins] };
  const first = render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), ...props }));
  await screen.findByText("225 km done · 2,542 km remaining");
  first.unmount();
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R2", "PL_S8_A4", "hermsdorf"), ...props }));
  await screen.findByText(/^0 km done/);
});

it("replays an offline tap on the route it was tapped on after the active route changed", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  const first = render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  fireEvent.click(await screen.findByRole("button", { name: "We're at Sieradz" }));
  await screen.findByText("Position updates waiting to send: 1");
  first.unmount();
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R2", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  await screen.findByText(/^0 km done/);
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  fireEvent(window, new Event("online"));
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ nodeId: "pl-sieradz", routeId: "R1" })));
});

it("records the departure odometer and uses it for a later reading while offline", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  fireEvent.change(screen.getByLabelText("Odometer (km)"), { target: { value: "10000" } });
  fireEvent.click(await screen.findByRole("button", { name: "Save departure reading" }));
  await screen.findByText("Position updates waiting to send: 1");
  fireEvent.change(screen.getByLabelText("Odometer (km)"), { target: { value: "10150" } });
  fireEvent.click(screen.getByRole("button", { name: "Save odometer reading" }));
  await screen.findByText("Position updates waiting to send: 2");
  expect(screen.getByText("150 km done · 2,617 km remaining")).toBeTruthy();
});

it("can undo a pending tap without contacting the server", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  fireEvent.click(await screen.findByRole("button", { name: "We're at Sieradz" }));
  fireEvent.click(await screen.findByRole("button", { name: "Undo position at Sieradz" }));
  await screen.findByText("Position updates waiting to send: 0");
  expect(screen.getByRole("button", { name: "We're at Sieradz" })).toBeTruthy();
});

it("shows Polish controls and does not silently drop a rejected item", async () => {
  vi.mocked(recordCheckinAction).mockResolvedValueOnce({ success: false, error: "Validation failed", fieldErrors: {} });
  render(<LanguageProvider initialLanguage="pl"><WhereAreWeCard route={composeRoute("R1", "PL_S8_A4", "hermsdorf")} checkins={[]} /></LanguageProvider>);
  await waitFor(() => expect(screen.getByRole("button", { name: "Jesteśmy w: Sieradz" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Jesteśmy w: Sieradz" }));
  await screen.findByText("Tej aktualizacji pozycji nie zapisano. Serwer jej nie przyjął. Odrzuć ją i zapisz pozycję ponownie.");
  expect(screen.getByText("Aktualizacje pozycji czekające na wysłanie: 1")).toBeTruthy();
  fireEvent(window, new Event("online"));
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledTimes(1));
  expect(screen.getByLabelText("Licznik przebiegu (km)")).toBeTruthy();
});

it("undoes a saved tap through the action and restores the next checkpoint", async () => {
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "We're at Sieradz" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "We're at Sieradz" }));
  await waitFor(() => expect(recordCheckinAction).toHaveBeenCalledWith(expect.objectContaining({ source: "tap", nodeId: "pl-sieradz" })));
  await screen.findByText("Position updates waiting to send: 0");
  await waitFor(() => expect(screen.getByRole("button", { name: "Undo position at Sieradz" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Undo position at Sieradz" }));
  await waitFor(() => expect(undoCheckinAction).toHaveBeenCalledWith({ id: 1 }));
  await screen.findByRole("button", { name: "We're at Sieradz" });
});

it("keeps a lost response queued and avoids inserting it twice on the next sync", async () => {
  vi.mocked(recordCheckinAction).mockImplementationOnce(async input => {
    backend.checkins.push({ nodeId: null, odometerKm: null, lat: null, lng: null, accuracyM: null, routeId: null, ...checkinSchema.parse(input), germanConnection: checkinSchema.parse(input).germanConnection ?? "hermsdorf", id: 42, createdBy: "Patryk" });
    throw new TypeError("Failed to fetch");
  });
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "We're at Sieradz" }).hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "We're at Sieradz" }));
  await screen.findByText("Could not send position updates. They stay on this device. Try again when you are online.");
  expect(screen.getByText("Position updates waiting to send: 1")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Undo position at Sieradz" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Send waiting position updates" }));
  await screen.findByText("Position updates waiting to send: 0");
  expect(recordCheckinAction).toHaveBeenCalledTimes(1);
});

it("shows storage failure instead of claiming an offline check-in was queued", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Quota exceeded", "QuotaExceededError"); });
  render(React.createElement(WhereAreWeCard, { route: composeRoute("R1", "PL_S8_A4", "hermsdorf"), checkins: [] }));
  fireEvent.click(await screen.findByRole("button", { name: "We're at Sieradz" }));
  await screen.findByText("This browser cannot save data on the device, so the position was not kept. Check the browser storage settings and try again.");
  expect(screen.getByText("Position updates waiting to send: 0")).toBeTruthy();
  expect(recordCheckinAction).not.toHaveBeenCalled();
});
