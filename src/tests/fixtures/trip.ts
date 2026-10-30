import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";

/** The original distance basis for existing-trip regression cases and their pinned timing receipts. */
export const LEGACY_TRIP_SETTINGS = { ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf" as const };
