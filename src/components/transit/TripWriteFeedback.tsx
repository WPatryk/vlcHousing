"use client";
import React, { createContext } from "react";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const TripVersionContext = createContext(0);
export const OFFLINE_TRIP_ERROR = "TRIP_REQUIRES_CONNECTION";

export function assertTripOnline() {
  if (!navigator.onLine) throw new Error(OFFLINE_TRIP_ERROR);
}

export function tripWriteError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : error;
  return message === PLAN_CHANGED_ERROR || message === OFFLINE_TRIP_ERROR ? message : fallback;
}

export function TripWriteFeedback({ message }: { message: string }) {
  const { t } = useLanguage();
  const copy = t.tripSave;
  if (!message) return null;
  const text = { [PLAN_CHANGED_ERROR]: copy.outdated, [OFFLINE_TRIP_ERROR]: copy.offline }[message] ?? message;
  return <div className="space-y-2">
    <p role="alert">{text}</p>
    {message === PLAN_CHANGED_ERROR && <button type="button" onClick={() => window.location.reload()} className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-4">{copy.reload}</button>}
  </div>;
}
