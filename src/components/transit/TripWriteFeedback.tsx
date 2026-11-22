"use client";
import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const OFFLINE_TRIP_ERROR = "TRIP_REQUIRES_CONNECTION";
export const TRIP_WRITE_FAILED = "TRIP_WRITE_FAILED";

export function assertTripOnline() {
  if (!navigator.onLine) throw new Error(OFFLINE_TRIP_ERROR);
}

/** Keeps the offline refusal as its code so it is translated while rendering; anything else becomes the fallback. */
export function tripWriteError(error: unknown, fallback = TRIP_WRITE_FAILED) {
  const code = String(error instanceof Error ? error.message : error);
  return code === OFFLINE_TRIP_ERROR ? code : fallback;
}

export function TripWriteFeedback({ message, fallback }: { message: string; fallback?: string }) {
  const { t } = useLanguage();
  const copy = t.tripSave;
  if (!message) return null;
  const text = message === OFFLINE_TRIP_ERROR ? copy.offline : message === TRIP_WRITE_FAILED ? fallback ?? copy.failed : message;
  return <p role="alert">{text}</p>;
}
