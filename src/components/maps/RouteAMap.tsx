"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ROUTE_A_WAYPOINTS,
  ROUTE_A_CORRIDOR_COORDS,
  RouteWaypoint,
} from "@/lib/maps/route_map_data";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Car,
  MapPin,
  ShieldCheck,
  CreditCard,
  Building,
  Maximize2,
  Compass,
} from "lucide-react";

export function RouteAMap() {
  const { language } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ [id: string]: any }>({});
  const polylineRef = useRef<any>(null);

  const [selectedWaypointId, setSelectedWaypointId] = useState<string>("nuremberg");
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);

  const selectedWaypoint =
    ROUTE_A_WAYPOINTS.find((w) => w.id === selectedWaypointId) || ROUTE_A_WAYPOINTS[1];

  // Initialize Leaflet 1.9 Map dynamically on client
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const L = (await import("leaflet")).default;

      if (!isMounted || !mapContainerRef.current) return;

      // Center around Europe / Route A midpoint (Karlsruhe / Lyon)
      const map = L.map(mapContainerRef.current, {
        center: [46.5, 8.5],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      // Standard OSM Tile Layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      // Route A Corridor Polyline (Glow + Directional Path)
      const glowPolyline = L.polyline(ROUTE_A_CORRIDOR_COORDS, {
        color: "#c2410c", // terracotta-700
        weight: 8,
        opacity: 0.35,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      const mainPolyline = L.polyline(ROUTE_A_CORRIDOR_COORDS, {
        color: "#d97706", // amber-600
        weight: 4,
        opacity: 0.95,
        dashArray: "8, 6",
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      polylineRef.current = { glow: glowPolyline, main: mainPolyline };

      // Add Custom HTML divIcon Waypoint Markers
      ROUTE_A_WAYPOINTS.forEach((wp) => {
        const isOrigin = wp.type === "origin";
        const isDest = wp.type === "destination";

        const bgClass = isOrigin
          ? "bg-sky-600"
          : isDest
          ? "bg-emerald-600"
          : "bg-amber-600";

        const iconHtml = `
          <div class="relative flex items-center justify-center">
            <div class="w-8 h-8 rounded-full ${bgClass} text-white font-bold flex items-center justify-center text-xs shadow-lg border-2 border-white ring-2 ring-stone-900/20 transform hover:scale-125 transition-transform duration-200">
              ${isOrigin ? "🏁" : isDest ? "🏆" : "D" + wp.day}
            </div>
            <div class="absolute -bottom-5 whitespace-nowrap bg-stone-900/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">
              ${wp.name}
            </div>
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconHtml,
          className: "custom-route-marker",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -20],
        });

        const popupContent = `
          <div class="p-2 space-y-1 font-sans text-stone-900 max-w-[220px]">
            <div class="font-bold text-xs border-b border-stone-200 pb-1 text-stone-900">
              ${wp.name}, ${wp.country}
            </div>
            <div class="text-[11px] text-stone-600">
              ${wp.day ? "Day " + wp.day + " Stop • " + wp.segmentDistanceKm + " km (" + wp.driveTime + ")" : wp.type === "origin" ? "Route Origin (0 km)" : "Final Destination (2,650 km)"}
            </div>
            ${wp.hotelName ? `<div class="text-[10px] text-amber-700 font-semibold mt-1">🏨 ${wp.hotelName}</div>` : ""}
            ${wp.parkingSecurity ? `<div class="text-[10px] text-emerald-700">🔒 ${wp.parkingSecurity}</div>` : ""}
          </div>
        `;

        const marker = L.marker([wp.lat, wp.lng], { icon: customIcon })
          .addTo(map)
          .bindPopup(popupContent);

        marker.on("click", () => {
          setSelectedWaypointId(wp.id);
        });

        markersRef.current[wp.id] = marker;
      });

      // Fit bounds to whole corridor with padding
      const bounds = L.latLngBounds(ROUTE_A_CORRIDOR_COORDS);
      map.fitBounds(bounds, { padding: [40, 40] });

      mapInstanceRef.current = map;
      setMapLoaded(true);

      setTimeout(() => {
        map.invalidateSize();
      }, 200);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle focusing waypoint
  const focusWaypoint = (wp: RouteWaypoint) => {
    setSelectedWaypointId(wp.id);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([wp.lat, wp.lng], 8, {
        duration: 1.2,
      });
      const marker = markersRef.current[wp.id];
      if (marker) {
        marker.openPopup();
      }
    }
  };

  // Reset view to full corridor
  const resetFullCorridor = () => {
    if (mapInstanceRef.current) {
      import("leaflet").then(({ default: L }) => {
        const bounds = L.latLngBounds(ROUTE_A_CORRIDOR_COORDS);
        mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40] });
      });
    }
  };

  const isPl = language === "pl";

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-terracotta-100 text-terracotta-700">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {isPl
                ? "Interaktywna Mapa Trasy A (2,650 km • 4 Dni Podróży)"
                : "Interactive Route A Transit Map (2,650 km • 4-Day European Transit)"}
            </h3>
            <p className="text-xs text-stone-500 font-serif italic">
              {isPl
                ? "Standardowa mapa OpenStreetMap z punktami postoju i profilami bezpiecznego parkingu"
                : "OpenStreetMap standard corridor with overnight stops and secure garage telemetry"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetFullCorridor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-stone-500" />
            <span>{isPl ? "Pokaż Całą Trasę" : "Fit Full Route"}</span>
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-stone-300 shadow-inner bg-stone-100 min-h-[380px] sm:min-h-[460px]">
        <div ref={mapContainerRef} className="w-full h-[380px] sm:h-[460px] z-10" />

        {!mapLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-100/90 z-20">
            <div className="flex items-center gap-2 text-stone-600 text-sm font-mono font-medium">
              <Compass className="w-5 h-5 animate-spin text-terracotta-600" />
              <span>{isPl ? "Ładowanie mapy OpenStreetMap..." : "Loading OpenStreetMap route..."}</span>
            </div>
          </div>
        )}
      </div>

      {/* Selected Waypoint Detailed Card */}
      {selectedWaypoint && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 transition-all space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-amber-200/70 pb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-serif font-bold text-stone-900">
                    {selectedWaypoint.name}, {selectedWaypoint.country}
                  </span>
                  {selectedWaypoint.day && (
                    <span className="bg-amber-200/80 text-amber-900 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {isPl ? `Dzień ${selectedWaypoint.day} Nocleg` : `Day ${selectedWaypoint.day} Overnight Stop`}
                    </span>
                  )}
                  {selectedWaypoint.type === "origin" && (
                    <span className="bg-sky-100 text-sky-800 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {isPl ? "Start Warszawa" : "Start Departure"}
                    </span>
                  )}
                  {selectedWaypoint.type === "destination" && (
                    <span className="bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {isPl ? "Cel Walencja" : "Valencia Landing Target"}
                    </span>
                  )}
                </div>
                <div className="text-xs text-stone-600 font-mono mt-0.5 flex flex-wrap items-center gap-2 sm:gap-3">
                  <span>
                    {isPl ? "Dystans sumaryczny:" : "Cumulative:"}{" "}
                    <strong>{selectedWaypoint.distanceFromStartKm} km</strong>
                  </span>
                  {selectedWaypoint.segmentDistanceKm ? (
                    <span>
                      • {isPl ? "Odcinek:" : "Leg:"}{" "}
                      <strong>{selectedWaypoint.segmentDistanceKm} km</strong> ({selectedWaypoint.driveTime})
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {selectedWaypoint.tollNote && (
              <div className="text-xs bg-white/90 px-3 py-1.5 rounded-xl border border-amber-200 text-stone-700 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-mono text-[11px]">{selectedWaypoint.tollNote}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {selectedWaypoint.hotelName && (
              <div className="bg-white/90 p-3 rounded-xl border border-amber-200/80 space-y-1">
                <div className="font-semibold text-stone-700 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-amber-600" />
                  <span>{isPl ? "Planowany Nocleg" : "Overnight Accommodations"}</span>
                </div>
                <div className="text-stone-900 font-bold font-serif">{selectedWaypoint.hotelName}</div>
              </div>
            )}

            {selectedWaypoint.parkingSecurity && (
              <div className="bg-white/90 p-3 rounded-xl border border-amber-200/80 space-y-1">
                <div className="font-semibold text-stone-700 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isPl ? "Bezpieczeństwo Samochodu i Bagażu" : "Vehicle & Cargo Security Profile"}</span>
                </div>
                <div className="text-emerald-800 font-medium">{selectedWaypoint.parkingSecurity}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Interactive Waypoint Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {ROUTE_A_WAYPOINTS.map((wp) => {
          const isSelected = selectedWaypointId === wp.id;
          return (
            <button
              key={wp.id}
              onClick={() => focusWaypoint(wp)}
              className={`p-2.5 rounded-2xl text-left text-xs transition-all cursor-pointer border ${
                isSelected
                  ? "bg-terracotta-600 text-white border-terracotta-700 shadow-sm"
                  : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              }`}
            >
              <div className={`text-[10px] uppercase font-mono font-bold ${isSelected ? "text-amber-200" : "text-stone-400"}`}>
                {wp.day
                  ? isPl
                    ? `Dzień ${wp.day}`
                    : `Day ${wp.day}`
                  : wp.type === "origin"
                  ? isPl
                    ? "Start"
                    : "Start"
                  : isPl
                  ? "Cel"
                  : "Target"}
              </div>
              <div className="truncate text-xs font-serif font-bold mt-0.5">{wp.name}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
