// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { buildActivePlan } from "@/lib/calculators/trip_workspace";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { ActiveRouteMap } from "./ActiveRouteMap";

const leaflet = vi.hoisted(() => {
  const map = { remove: vi.fn(), fitBounds: vi.fn(), zoomControl: { setPosition: vi.fn() } };
  const layer = { addTo: vi.fn().mockReturnThis(), bindPopup: vi.fn().mockReturnThis(), bindTooltip: vi.fn().mockReturnThis() };
  return { map: vi.fn().mockReturnValue(map), tileLayer: vi.fn().mockReturnValue(layer), polyline: vi.fn().mockReturnValue(layer),
    marker: vi.fn().mockReturnValue(layer), divIcon: vi.fn(), circleMarker: vi.fn().mockReturnValue(layer) };
});
vi.mock("leaflet", () => ({ default: leaflet }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("preserves the map instance when a clock tick supplies an equivalent route and plan", async () => {
  const { route, plan } = buildActivePlan({ settings: DEFAULT_TRIP_SETTINGS, stays: [] });
  const view = render(<ActiveRouteMap route={route} plan={plan} stays={[]} />);
  await waitFor(() => expect(leaflet.map).toHaveBeenCalledTimes(1));
  await act(async () => view.rerender(<ActiveRouteMap route={structuredClone(route)} plan={structuredClone(plan)} stays={[]} />));
  expect(leaflet.map).toHaveBeenCalledTimes(1);
});
