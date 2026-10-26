"use client";

import { useEffect, useState } from "react";
import { getTripStateAction } from "@/app/actions";
import { buildTripDocuments, type TripDocuments } from "@/lib/export/trip_documents";

/** Each opening reads saved state, independently of stale workspace props or queued check-ins. */
export function useSavedTripDocuments({ isOpen }: { isOpen: boolean }) {
  const [data, setData] = useState<TripDocuments>();
  const [error, setError] = useState("");
  useEffect(() => {
    let isActive = true;
    setData(undefined);
    setError("");
    if (!isOpen) return;
    async function load() {
      try {
        const result = await getTripStateAction();
        if (!result.success) throw new Error(result.error);
        const next = buildTripDocuments(result.data);
        if (isActive) setData(next);
      } catch {
        if (isActive) setError("Could not load saved trip. Close and reopen. / Nie udało się wczytać podróży. Zamknij i otwórz ponownie.");
      }
    }
    void load();
    return () => { isActive = false; };
  }, [isOpen]);
  return { data, error };
}
