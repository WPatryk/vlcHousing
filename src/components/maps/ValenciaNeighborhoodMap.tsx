"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  VALENCIA_NEIGHBORHOODS,
  NeighborhoodPolygon,
  TURIA_PARK_GEO,
  isPropertyInNeighborhood,
  findMatchingNeighborhood,
} from "@/lib/maps/route_map_data";
import { Property } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations, type Language } from "@/lib/i18n/translations";
import { formatMoney } from "@/lib/i18n/trip_format";
import { propertyStatusLabel } from "@/components/workspaces/housing/housing_copy";
import {
  MapPin,
  Home,
  Sparkles,
  Maximize2,
  Compass,
  RotateCcw,
  TreePine,
  ExternalLink,
} from "lucide-react";
import type * as LeafletType from "leaflet";

interface ValenciaNeighborhoodMapProps {
  properties?: Property[];
  selectedNeighborhoodId?: string | null;
  onSelectNeighborhood?: (neighborhoodName: string | null) => void;
}

/**
 * Calculates coordinates for a candidate property
 */
function getPropertyCoordinates(prop: Property, index: number): [number, number] {
  if (prop.latitude && prop.longitude) {
    return [prop.latitude, prop.longitude];
  }

  const matched = findMatchingNeighborhood(prop.neighborhood);
  let baseCenter: [number, number] = [39.4699, -0.3763]; // Valencia city center fallback

  if (matched && matched.geoCenter) {
    baseCenter = matched.geoCenter;
  }

  // Deterministic jitter around centroid so multiple properties do not perfectly overlap
  const angle = (index * 137.5 * Math.PI) / 180;
  const distance = matched ? 0.0008 + (index % 3) * 0.0004 : 0.0015;
  return [
    baseCenter[0] + Math.sin(angle) * distance,
    baseCenter[1] + Math.cos(angle) * distance,
  ];
}

/**
 * Creates custom HTML divIcon for candidate properties
 */
function createPropertyPinHtml(prop: Property, isSelected: boolean, language: Language) {
  const isSale = prop.listingType === "sale";
  const bgClass = isSelected
    ? "bg-terracotta-600 text-white border-terracotta-700 ring-2 ring-terracotta-400"
    : isSale
    ? "bg-amber-600 text-white border-amber-700"
    : "bg-stone-900 text-white border-stone-800";

  const amount = isSale ? Math.round(prop.price / 1000) * 1000 : prop.price;
  const money = formatMoney(amount, language, { fractionDigits: 0 });
  const priceFormatted = isSale ? money : translations[language].housing.perMonth.replace("{amount}", money);

  return `
    <div class="${bgClass} px-2 py-1 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 shadow-md border transform hover:scale-110 transition-transform cursor-pointer -translate-x-1/2 -translate-y-full whitespace-nowrap">
      <span>${isSale ? "🏷️" : "🏠"}</span>
      <span>${priceFormatted}</span>
      ${prop.allowsPets ? '<span class="text-[9px]">🐾</span>' : ""}
    </div>
  `;
}

/**
 * Generates popup HTML content for a candidate property
 */
function createPropertyPopupHtml(prop: Property, language: Language) {
  const copy = translations[language].housing;
  const price = formatMoney(prop.price, language, { fractionDigits: 0 });
  const priceDisplay = prop.listingType === "sale"
    ? copy.salePrice.replace("{amount}", price)
    : copy.perMonth.replace("{amount}", price);

  const linkHtml = prop.sourceUrl
    ? `<a href="${prop.sourceUrl}" target="_blank" rel="noreferrer" class="inline-flex items-center justify-center w-full bg-stone-900 hover:bg-terracotta-600 text-white font-serif font-bold text-xs py-1.5 px-3 rounded-xl transition-colors mt-2 text-center text-decoration-none">
        ${copy.openListing} ↗
       </a>`
    : "";

  return `
    <div class="p-1 min-w-[220px] font-sans text-stone-900">
      <div class="font-serif font-bold text-sm text-stone-900 mb-1 leading-snug">
        ${prop.title}
      </div>
      <div class="text-xs text-stone-600 mb-2">
        📍 ${prop.neighborhood || "Valencia"} • ${copy.bedroomsCount.replace("{count}", String(prop.bedrooms))} • ${copy.bathroomsCount.replace("{count}", String(prop.bathrooms))} • ${(prop.usefulSqm || 75).toLocaleString(language === "pl" ? "pl-PL" : "en-GB")} m²
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-xl p-2 mb-1">
        <div class="font-mono font-bold text-amber-900 text-xs">${priceDisplay}</div>
        <div class="text-[10px] text-stone-500 font-mono">${copy.statusLabel}: <strong>${propertyStatusLabel(prop.status || "interested", copy)}</strong></div>
      </div>
      ${linkHtml}
    </div>
  `;
}

/**
 * Generates custom centroid badge for a district
 */
function createDistrictCentroidIcon(
  L: any,
  n: NeighborhoodPolygon,
  isSelected: boolean,
  count: number,
  language: Language
) {
  const color = n.color || "#c2410c";
  const iconHtml = `
    <div class="flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform hover:scale-105">
      <div class="bg-white/95 text-stone-900 border-2 rounded-xl px-2.5 py-1 text-center shadow-md font-sans" style="border-color: ${color}">
        <div class="text-xs font-serif font-bold leading-tight ${isSelected ? "text-terracotta-700" : "text-stone-900"}">
          ${n.shortName || n.name}
        </div>
        <div class="text-[10px] font-mono font-semibold text-stone-600 leading-tight mt-0.5">
          ${formatMoney(n.avgRentPerSqm, language, { fractionDigits: 0 })}/m² ${count > 0 ? `• <span class="text-emerald-700 font-bold font-mono">${count}</span>` : ""}
        </div>
      </div>
    </div>
  `;

  return L.divIcon({
    className: "custom-district-badge",
    html: iconHtml,
    iconSize: [0, 0],
  });
}

/**
 * District Details Card Sidebar
 */
function NeighborhoodProfileCard({
  neighborhood,
  activeSelectedId,
  onToggleFilter,
  onZoomCenter,
}: {
  neighborhood: NeighborhoodPolygon;
  activeSelectedId: string | null;
  onToggleFilter: (id: string) => void;
  onZoomCenter: (n: NeighborhoodPolygon) => void;
}) {
  const { t, language } = useLanguage();
  const isPl = language === "pl";
  const areaName = neighborhood.shortName || neighborhood.name;
  return (
    <div className="bg-stone-50/80 border border-stone-200/90 rounded-2xl p-4 space-y-3 text-xs">
      <div className="border-b border-stone-200/80 pb-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-mono font-bold text-stone-500">
            {t.housing.mapDistrict.replace("{name}", neighborhood.district)}
          </span>
          <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
            ⭐ {t.housing.mapSafety.replace("{rating}", String(neighborhood.safetyRating))}
          </span>
        </div>
        <h4 className="text-base font-serif font-bold text-stone-900 mt-1">
          {neighborhood.name}
        </h4>
        <p className="text-stone-600 text-xs mt-1 leading-relaxed font-serif italic">
          {isPl ? neighborhood.atmospherePl : neighborhood.atmosphere}
        </p>
      </div>

      {/* Price Benchmarks */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white p-2.5 rounded-xl border border-stone-200">
          <div className="text-[10px] text-stone-500 uppercase font-mono font-semibold">
            {t.housing.mapAvgRent}
          </div>
          <div className="text-sm font-bold text-emerald-700 font-mono mt-0.5">
            {formatMoney(neighborhood.avgRentPerSqm, language, { fractionDigits: 1 })}{" "}
            <span className="text-[10px] font-normal text-stone-500">/ m²</span>
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5 font-mono">{t.housing.mapRentExample}</div>
        </div>

        <div className="bg-white p-2.5 rounded-xl border border-stone-200">
          <div className="text-[10px] text-stone-500 uppercase font-mono font-semibold">
            {t.housing.mapAvgPurchase}
          </div>
          <div className="text-sm font-bold text-terracotta-700 font-mono mt-0.5">
            {formatMoney(neighborhood.avgPricePerSqm, language, { fractionDigits: 0 })}{" "}
            <span className="text-[10px] font-normal text-stone-500">/ m²</span>
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5 font-mono">{t.housing.mapBuyExample}</div>
        </div>
      </div>

      {/* Highlights */}
      <div className="space-y-1.5 bg-white p-3 rounded-xl border border-stone-200">
        <div className="font-semibold text-stone-700 text-xs flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>{t.housing.mapHighlights}</span>
        </div>
        <ul className="space-y-1 text-xs text-stone-600">
          {(isPl ? neighborhood.highlightsPl : neighborhood.highlights).map((h, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="text-terracotta-600">•</span>
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-1">
        <button
          onClick={() => onToggleFilter(neighborhood.id)}
          className="min-h-[44px] w-full bg-stone-900 hover:bg-terracotta-600 text-white font-serif font-bold text-xs py-2 px-3 rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Home className="w-3.5 h-3.5" />
          {activeSelectedId === neighborhood.id ? t.housing.showAllAreas : t.housing.mapFilterArea.replace("{name}", areaName)}
        </button>

        <button
          onClick={() => onZoomCenter(neighborhood)}
          className="min-h-[44px] w-full bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 font-semibold text-xs py-1.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Maximize2 className="w-3.5 h-3.5 text-stone-500" />
          <span>{t.housing.mapZoomArea}</span>
        </button>
      </div>
    </div>
  );
}

export function ValenciaNeighborhoodMap({
  properties = [],
  selectedNeighborhoodId: controlledSelectedId,
  onSelectNeighborhood,
}: ValenciaNeighborhoodMapProps) {
  const { t, language } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletType.Map | null>(null);
  const layersGroupRef = useRef<LeafletType.FeatureGroup | null>(null);

  const [internalSelectedId, setInternalSelectedId] = useState<string>("ruzafa");
  const [showProperties, setShowProperties] = useState<boolean>(true);
  const [isMapReady, setIsMapReady] = useState<boolean>(false);

  const activeSelectedId =
    controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;

  const handleSelect = (id: string | null) => {
    const nextId = activeSelectedId === id ? null : id;
    setInternalSelectedId(nextId || "ruzafa");
    if (onSelectNeighborhood) {
      if (nextId) {
        const found = VALENCIA_NEIGHBORHOODS.find((n) => n.id === nextId);
        onSelectNeighborhood(found ? found.name : null);
      } else {
        onSelectNeighborhood(null);
      }
    }
  };

  const selectedNeighborhood =
    VALENCIA_NEIGHBORHOODS.find((n) => n.id === activeSelectedId) ||
    VALENCIA_NEIGHBORHOODS[0];

  const getPropertyCount = (n: NeighborhoodPolygon) => {
    return properties.filter((p) => isPropertyInNeighborhood(p.neighborhood, n)).length;
  };

  // Mount Leaflet map with standard OSM TileLayer
  useEffect(() => {
    let isMounted = true;
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [39.4699, -0.3763],
        zoom: 13,
        minZoom: 11,
        maxZoom: 18,
        zoomControl: false,
      });

      mapInstanceRef.current = map;
      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Clean OpenStreetMap standard tiles
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        subdomains: "abc",
      }).addTo(map);

      const layersGroup = L.featureGroup().addTo(map);
      layersGroupRef.current = layersGroup;
      setIsMapReady(true);

      setTimeout(() => map.invalidateSize(), 200);
    });

    return () => {
      isMounted = false;
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isMapReady) return;
    const titles = [t.housing.zoomIn, t.housing.zoomOut];
    mapContainerRef.current?.querySelectorAll(".leaflet-control-zoom a").forEach((link, index) => {
      link.setAttribute("title", titles[index]);
      link.setAttribute("aria-label", titles[index]);
    });
  }, [isMapReady, t.housing.zoomIn, t.housing.zoomOut]);

  // Update Overlays (Polygons, Turia park corridor, Candidate property pins)
  useEffect(() => {
    if (!mapInstanceRef.current || !layersGroupRef.current || !isMapReady) return;

    import("leaflet").then((L) => {
      const group = layersGroupRef.current;
      if (!group) return;
      group.clearLayers();

      // 1. Turia Park Green Corridor (Always visible)
      if (TURIA_PARK_GEO.length > 0) {
        const turiaLine = L.polyline(TURIA_PARK_GEO, {
          color: "#059669",
          weight: 6,
          opacity: 0.8,
          dashArray: "8 4",
          lineCap: "round",
        });

        turiaLine.bindTooltip(t.housing.turiaPark, {
          sticky: true,
          className: "bg-white text-emerald-900 font-serif font-bold text-xs border border-emerald-300 px-2 py-1 rounded-xl shadow-md",
        });

        group.addLayer(turiaLine);
      }

      // 2. District Polygons & Centroid Badges (Always visible)
      VALENCIA_NEIGHBORHOODS.forEach((n) => {
        const isSelected = activeSelectedId === n.id;
        const color = n.color || "#c2410c";

        if (n.geoPolygon && n.geoPolygon.length > 0) {
          const polygon = L.polygon(n.geoPolygon, {
            color: color,
            weight: isSelected ? 3 : 1.5,
            fillColor: color,
            fillOpacity: isSelected ? 0.35 : 0.15,
          });

          polygon.on("click", () => handleSelect(n.id));
          polygon.bindTooltip(
            `<div class="text-xs font-sans">
              <div class="font-bold text-stone-900 font-serif">${n.name}</div>
              <div class="text-emerald-700 font-mono font-bold">${translations[language].housing.mapTooltipPrices.replace("{rent}", formatMoney(n.avgRentPerSqm, language, { fractionDigits: 1 })).replace("{buy}", formatMoney(n.avgPricePerSqm, language, { fractionDigits: 0 }))}</div>
              <div class="text-[10px] text-stone-500 font-mono">${translations[language].housing.mapSafety.replace("{rating}", String(n.safetyRating))}</div>
            </div>`,
            {
              sticky: true,
              className: "bg-white text-stone-900 border border-stone-300 px-2.5 py-1.5 rounded-xl shadow-lg",
            }
          );

          group.addLayer(polygon);

          if (n.geoCenter) {
            const count = getPropertyCount(n);
            const labelIcon = createDistrictCentroidIcon(L, n, isSelected, count, language);
            const labelMarker = L.marker(n.geoCenter, { icon: labelIcon });
            labelMarker.on("click", () => handleSelect(n.id));
            group.addLayer(labelMarker);
          }
        }
      });

      // 3. Property Pins
      if (showProperties && properties.length > 0) {
        properties.forEach((prop, idx) => {
          const coords = getPropertyCoordinates(prop, idx);
          const isSelected =
            Boolean(activeSelectedId) &&
            (prop.neighborhood || "").toLowerCase().includes((activeSelectedId || "").toLowerCase());

          const pinIcon = L.divIcon({
            className: "custom-property-marker",
            html: createPropertyPinHtml(prop, isSelected, language),
            iconSize: [0, 0],
          });

          const marker = L.marker(coords, { icon: pinIcon });
          marker.bindPopup(createPropertyPopupHtml(prop, language), {
            className: "custom-leaflet-popup",
          });

          group.addLayer(marker);
        });
      }
    });
  }, [activeSelectedId, properties, showProperties, isMapReady, language, t.housing.turiaPark]);

  const handleCenterNeighborhood = (n: NeighborhoodPolygon) => {
    handleSelect(n.id);
    if (mapInstanceRef.current && n.geoCenter) {
      mapInstanceRef.current.flyTo(n.geoCenter, 14, { duration: 1.2 });
    }
  };

  const handleResetValenciaView = () => {
    handleSelect(null);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([39.4699, -0.3763], 13, { duration: 1.2 });
    }
  };

  const handleFitAllProperties = () => {
    if (!mapInstanceRef.current || properties.length === 0) return;
    import("leaflet").then(({ default: L }) => {
      const coords = properties.map((p, idx) => getPropertyCoordinates(p, idx));
      const bounds = L.latLngBounds(coords);
      mapInstanceRef.current?.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    });
  };

  return (
    <div className="housing-map bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      <style>{`
        .housing-map .leaflet-control-zoom a { width: 44px; height: 44px; line-height: 44px; }
        .housing-map .leaflet-control-attribution a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; }
      `}</style>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-terracotta-100 text-terracotta-700">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
              {t.housing.interactiveMapTitle}
              <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                OpenStreetMap
              </span>
            </h3>
            <p className="text-xs text-stone-500 font-serif italic">
              {t.housing.mapSubtitle}
            </p>
          </div>
        </div>

        {/* View Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {properties.length > 0 && (
            <button
              onClick={handleFitAllProperties}
              className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-stone-500" />
              <span>{t.housing.mapFitAll}</span>
            </button>
          )}

          <button
            onClick={handleResetValenciaView}
            className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
            <span>{t.housing.mapReset}</span>
          </button>
        </div>
      </div>

      {/* Main Map Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-4 items-start">
        {/* Leaflet Canvas Container */}
        <div className="relative bg-stone-100 border border-stone-300 rounded-2xl overflow-hidden shadow-inner flex flex-col">
          {/* Floating Properties Toggle (if properties exist) */}
          {properties.length > 0 && (
            <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur-md border border-stone-200 rounded-xl p-1.5 shadow-md flex items-center gap-2 text-xs">
              <label className="min-h-[44px] flex items-center gap-1.5 px-2 py-0.5 text-stone-700 text-xs font-mono font-medium cursor-pointer hover:text-stone-900">
                <input
                  type="checkbox"
                  checked={showProperties}
                  onChange={(e) => setShowProperties(e.target.checked)}
                  className="accent-terracotta-600 rounded"
                />
                {t.housing.mapShowHomes.replace("{count}", String(properties.length))}
              </label>
            </div>
          )}

          {/* Leaflet Map DOM Target */}
          <div
            ref={mapContainerRef}
            className="w-full h-[460px] z-0 rounded-2xl"
          />

          {/* Quick Jump Bar */}
          <div className="bg-stone-50 border-t border-stone-200 p-2.5 flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] uppercase font-mono font-bold text-stone-400 whitespace-nowrap mr-1">
              {t.housing.mapJump}
            </span>
            {VALENCIA_NEIGHBORHOODS.map((n) => {
              const isSelected = activeSelectedId === n.id;
              const count = getPropertyCount(n);
              return (
                <button
                  key={n.id}
                  onClick={() => handleCenterNeighborhood(n)}
                  className={`min-h-[44px] px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-terracotta-600 text-white border-terracotta-700 shadow-sm"
                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {n.shortName || n.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected District Profile Sidebar */}
        {selectedNeighborhood && (
          <NeighborhoodProfileCard
            neighborhood={selectedNeighborhood}
            activeSelectedId={activeSelectedId}
            onToggleFilter={handleSelect}
            onZoomCenter={handleCenterNeighborhood}
          />
        )}
      </div>
    </div>
  );
}
