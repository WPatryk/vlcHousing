"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { getTripStateAction } from "@/app/actions";
import { buildTripDocuments, type TripDocuments } from "@/lib/export/trip_documents";

/** Each opening reads saved state, independently of stale workspace props or queued check-ins. */
export function useSavedTripDocuments({ isOpen }: { isOpen: boolean }) {
  const { t, language } = useLanguage();
  const [data, setData] = useState<TripDocuments>();
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    let isActive = true;
    setData(undefined);
    setHasError(false);
    if (!isOpen) return;
    async function load() {
      try {
        const result = await getTripStateAction();
        if (!result.success) throw new Error(result.error);
        const next = buildTripDocuments(result.data, language);
        if (isActive) setData(next);
      } catch {
        if (isActive) setHasError(true);
      }
    }
    void load();
    return () => { isActive = false; };
  }, [isOpen, language]);
  return { data, error: hasError ? t.tripDocument.loadError : "" };
}
