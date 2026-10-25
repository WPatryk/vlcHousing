"use client";
import { createContext, useContext } from "react";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
const defaultPlan = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
export const TripAnchorContext = createContext({ departureAt: defaultPlan.departureAt, arrivalAt: defaultPlan.arrivalAt });
export const useTripAnchors = () => useContext(TripAnchorContext);
