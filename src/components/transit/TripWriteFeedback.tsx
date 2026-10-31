"use client";
import React, { createContext } from "react";
import { BOOKED_STAY_CHANGE_ERROR, CONNECTION_RECORDS_ERROR, DEPARTURE_TIME_REFUSED_ERROR, DRIVING_HOURS_REFUSED_ERROR, ENTRY_LEG_PROGRESS_ERROR, GARAGE_TOO_LOW_ERROR,
  NO_PREVIOUS_PLAN_ERROR, PLAN_CHANGED_ERROR, PREVIOUS_ARRIVAL_UNCONFIRMED_ERROR, PREVIOUS_PLAN_REFUSED_ERROR, ROUTE_CHANGED_ERROR, STAY_OFF_ROUTE_ERROR,
  TONIGHT_STOP_REFUSED_ERROR, TRIP_AUTH_ERROR } from "@/lib/actions/trip_validation";
import { TRIP_NOT_FEASIBLE_ERROR } from "@/lib/calculators/trip_settings";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { Translations } from "@/lib/i18n/translations";

export const TripVersionContext = createContext(0);
export const OFFLINE_TRIP_ERROR = "TRIP_REQUIRES_CONNECTION";
export const TRIP_WRITE_FAILED = "TRIP_WRITE_FAILED";

const REFUSAL_COPY: Record<string, keyof Translations["tripSave"]> = {
  [PLAN_CHANGED_ERROR]: "outdated", [OFFLINE_TRIP_ERROR]: "offline", [TRIP_AUTH_ERROR]: "signedOut", [ROUTE_CHANGED_ERROR]: "routeChanged",
  [ENTRY_LEG_PROGRESS_ERROR]: "entryLegLocked", [CONNECTION_RECORDS_ERROR]: "connectionLocked", [TRIP_NOT_FEASIBLE_ERROR]: "notFeasible",
  [TONIGHT_STOP_REFUSED_ERROR]: "tonightStopRefused", [DEPARTURE_TIME_REFUSED_ERROR]: "departureRefused", [DRIVING_HOURS_REFUSED_ERROR]: "drivingHoursRefused",
  [NO_PREVIOUS_PLAN_ERROR]: "noPreviousPlan", [PREVIOUS_PLAN_REFUSED_ERROR]: "previousPlanRefused", [PREVIOUS_ARRIVAL_UNCONFIRMED_ERROR]: "previousArrivalUnconfirmed",
  [BOOKED_STAY_CHANGE_ERROR]: "bookedStayChange", [STAY_OFF_ROUTE_ERROR]: "stayOffRoute", [GARAGE_TOO_LOW_ERROR]: "garageTooLow",
};

export function assertTripOnline() {
  if (!navigator.onLine) throw new Error(OFFLINE_TRIP_ERROR);
}

function refusalCode(message: unknown) {
  const text = String(message);
  return text.startsWith(`${TRIP_NOT_FEASIBLE_ERROR}:`) ? TRIP_NOT_FEASIBLE_ERROR : text;
}

/** Keeps a known server or offline refusal as its code so it is translated while rendering; anything else becomes the fallback. */
export function tripWriteError(error: unknown, fallback = TRIP_WRITE_FAILED) {
  const code = refusalCode(error instanceof Error ? error.message : error);
  return Object.hasOwn(REFUSAL_COPY, code) ? code : fallback;
}

export function TripWriteFeedback({ message, fallback }: { message: string; fallback?: string }) {
  const { t } = useLanguage();
  const copy = t.tripSave;
  if (!message) return null;
  const known = Object.hasOwn(REFUSAL_COPY, message) ? copy[REFUSAL_COPY[message]] : undefined;
  const text = known ?? (message === TRIP_WRITE_FAILED ? fallback ?? copy.failed : message);
  return <div className="space-y-2">
    <p role="alert">{text}</p>
    {message === PLAN_CHANGED_ERROR && <button type="button" onClick={() => window.location.reload()} className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-4">{copy.reload}</button>}
  </div>;
}
