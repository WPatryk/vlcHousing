"use client";

import { useMemo, useState } from "react";
import type { TripCheckin, TripOvernightStay } from "@/db/schema";
import { getDaylight } from "@/lib/calculators/daylight";
import type { TripSettings } from "@/lib/calculators/trip_settings";
import { buildActivePlan, findBanner, planningStays } from "@/lib/calculators/trip_workspace";
import { checkinsForRoute, currentPosition, type PositionCheckin } from "@/lib/routes/position";
import { kmFromStart } from "@/lib/routes/route_catalog";
import { useNow } from "./useNow";

interface ActiveTripInput {
  settings: TripSettings;
  stays: TripOvernightStay[];
  checkins: TripCheckin[];
  heightM: number | null;
}

/** The plan being followed, the latest position and any re-plan proposals, recomputed as stays, check-ins or the clock change. */
export function useActiveTrip({ settings, stays, checkins, heightM }: ActiveTripInput) {
  const now = useNow();
  const routeCheckins = useMemo(() => checkinsForRoute(checkins, settings.activeRouteId), [checkins, settings.activeRouteId]);
  const [position, setPosition] = useState<PositionCheckin | undefined>(() => currentPosition(checkinsForRoute(checkins, settings.activeRouteId)));
  const active = useMemo(
    () => buildActivePlan({ settings, stays, position, checkins: routeCheckins, now, daylight: getDaylight, vehicleHeightM: heightM ?? undefined }),
    [settings, stays, position, routeCheckins, now, heightM],
  );
  const banner = useMemo(
    () => findBanner({ settings, stays, active, position, now, daylight: getDaylight, vehicleHeightM: heightM ?? undefined }),
    [settings, stays, active, position, now, heightM],
  );
  const heldStays = useMemo(() => planningStays(stays).held, [stays]);
  const hasTripStarted = now !== undefined && Date.parse(now) >= Date.parse(active.plan.derived.departureAt);
  const kmTotal = kmFromStart(active.route, active.route.nodes[active.route.nodes.length - 1].id);
  return { active, banner, heldStays, position, routeCheckins, setPosition, hasTripStarted, kmTotal };
}
