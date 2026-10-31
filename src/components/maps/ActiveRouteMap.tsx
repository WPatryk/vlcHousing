"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { TripOvernightStay } from "@/db/schema";
import type { TripPlan, TripPosition } from "@/lib/calculators/trip_planner_types";
import { buildRouteMap } from "@/lib/maps/active_route_map";
import type { RouteDefinition } from "@/lib/routes/route_types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatNumber } from "@/lib/calculators/currency_converter";

const MAP_PADDING_PX = 24;
const MARKER_SIZE_PX = 44;
const stateColor: Record<string, string> = { locked: "#047857", held: "#b45309", suggested: "#57534e", border: "#1d4ed8", origin: "#0369a1", destination: "#047857" };

export function ActiveRouteMap({ route, plan, stays, position }: {
  route: RouteDefinition; plan: TripPlan; stays: TripOvernightStay[]; position?: TripPosition;
}) {
  const { language, t } = useLanguage();
  const copy = t.activeRouteMap;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const model = useMemo(() => buildRouteMap({ route, plan, stays, position }), [route, plan, stays, position]);
  const modelKey = JSON.stringify(model);

  useEffect(() => {
    const drawnModel: ReturnType<typeof buildRouteMap> = JSON.parse(modelKey);
    let isActive = true;
    async function draw() {
      const L = (await import("leaflet")).default;
      if (!isActive || !container.current) return;
      const map = L.map(container.current, { scrollWheelZoom: false });
      mapRef.current = map;
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 18,
      }).addTo(map);
      L.polyline(drawnModel.coordinates, { color: "#c2410c", weight: 4 }).addTo(map);
      drawnModel.markers.forEach(marker => {
        const text = document.createElement("span");
        text.textContent = `${marker.name} · ${copy[marker.state]}`;
        const icon = L.divIcon({ className: "active-route-marker", iconSize: [MARKER_SIZE_PX, MARKER_SIZE_PX],
          html: `<span style="display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;border:2px solid white;background:${stateColor[marker.state]};color:white;font-weight:bold">${marker.night ?? "•"}</span>` });
        L.marker([marker.lat, marker.lng], { icon, title: text.textContent }).bindPopup(text, { closeButton: false }).addTo(map);
      });
      if (drawnModel.position) L.circleMarker(drawnModel.position, { radius: 9, color: "#7c3aed", fillOpacity: 1 }).bindTooltip(copy.position).addTo(map);
      map.fitBounds(drawnModel.coordinates, { padding: [MAP_PADDING_PX, MAP_PADDING_PX] });
      map.zoomControl.setPosition("topleft");
      const zoomIn = container.current.querySelector(".leaflet-control-zoom-in");
      const zoomOut = container.current.querySelector(".leaflet-control-zoom-out");
      zoomIn?.setAttribute("aria-label", copy.zoomIn);
      zoomOut?.setAttribute("aria-label", copy.zoomOut);
    }
    void draw();
    return () => { isActive = false; mapRef.current?.remove(); mapRef.current = null; };
  }, [modelKey, copy, language]);

  return <section aria-label={copy.title} data-testid="active-route-map" data-route={route.id} data-entry={route.entryLeg} className="active-route-map bg-white border border-stone-200 rounded-3xl p-5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-serif font-bold">{copy.title} · {route.id} · {formatNumber(plan.totals.km, 0, language)} km</h3>
      <button type="button" className="min-h-[44px] min-w-[44px] rounded-xl border px-3 text-sm" onClick={() => mapRef.current?.fitBounds(model.coordinates, { padding: [MAP_PADDING_PX, MAP_PADDING_PX] })}>{copy.fit}</button>
    </div>
    <div ref={container} className="h-[380px] sm:h-[460px] rounded-xl z-0" />
    <p className="text-xs text-stone-600">{position ? `${copy.position}: ${formatNumber(position.kmFromStart, 0, language)} km · ${new Date(position.at).toLocaleString(language === "pl" ? "pl-PL" : "en-GB")}` : copy.noPosition}</p>
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label={copy.legend}>
      {model.markers.map(marker => <li key={`${marker.id}-${marker.night}`}><span style={{ color: stateColor[marker.state] }}>● </span>{marker.name} · {copy[marker.state]}</li>)}
    </ul>
  </section>;
}
