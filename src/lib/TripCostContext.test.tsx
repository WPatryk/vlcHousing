// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { TripCostContext, useTripDistanceLabel } from "./TripCostContext";
import { DEFAULT_TRIP_SETTINGS } from "./calculators/trip_settings";
import { LanguageProvider } from "./i18n/LanguageContext";

afterEach(cleanup);
function Distance() { return <p>{useTripDistanceLabel()}</p>; }
it.each([
  ["hermsdorf", "2,767 km"], ["a72", "2,726 km"],
] as const)("reads the saved %s path for shared distance labels", (germanConnection, expected) => {
  render(<TripCostContext.Provider value={{ settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection }, lockedStays: [], consumptionLPer100Km: 8.5, heightM: null, fxPlnEur: 4.3 }}><Distance /></TripCostContext.Provider>);
  expect(screen.getByText(expected)).toBeTruthy();
});

it("uses Polish grouping in shared route labels", () => {
  render(<LanguageProvider initialLanguage="pl"><TripCostContext.Provider value={{ settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection: "a72" }, lockedStays: [], consumptionLPer100Km: 8.5, heightM: null, fxPlnEur: 4.3 }}><Distance /></TripCostContext.Provider></LanguageProvider>);
  expect(screen.getByText("2726 km")).toBeTruthy();
});
