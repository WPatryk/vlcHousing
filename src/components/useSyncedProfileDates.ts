"use client";

import { useEffect, useState } from "react";
import { DEFAULT_RELOCATION_PROFILE, type RelocationProfileData } from "@/lib/calculators/relocation_profile";

/** Local profile state that follows the saved trip dates, which the server recomputes when the trip settings change. */
export function useSyncedProfileDates(initialProfile: RelocationProfileData | undefined) {
  const [profile, setProfile] = useState<RelocationProfileData>(initialProfile ?? DEFAULT_RELOCATION_PROFILE);
  const savedDepartureAt = initialProfile?.departureAt;
  const savedArrivalAt = initialProfile?.arrivalAt;
  useEffect(() => {
    if (savedDepartureAt === undefined || savedArrivalAt === undefined) return;
    setProfile((current) => ({ ...current, departureAt: savedDepartureAt, arrivalAt: savedArrivalAt, moveDate: savedArrivalAt.slice(0, 10) }));
  }, [savedDepartureAt, savedArrivalAt]);
  return [profile, setProfile] as const;
}
