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
import {
  MapPin,
  Home,
  TrendingUp,
  Euro,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Layers,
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

type TileProvider = "dark" | "voyager" | "osm";

const TILE_URLS: Record<TileProvider, { url: string; subdomains?: string; attribution: string }> = {
  dark: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin',
  },
  voyager: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    subdomains: "abcd",
    attribution: '&copy; <a href="https://carto.com/">CARTO</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
  },
  osm: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    subdomains: "abc",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
};

export function ValenciaNeighborhoodMap({
  properties = [],
  selectedNeighborhoodId: controlledSelectedId,
  onSelectNeighborhood,
}: ValenciaNeighborhoodMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletType.Map | null>(null);
  const tileLayerRef = useRef<LeafletType.TileLayer | null>(null);
  const layersGroupRef = useRef<LeafletType.FeatureGroup | null>(null);

  const [internalSelectedId, setInternalSelectedId] = useState<string>("ruzafa");
  const [tileProvider, setTileProvider] = useState<TileProvider>("dark");
  const [showProperties, setShowProperties] = useState<boolean>(true);
  const [showPolygons, setShowPolygons] = useState<boolean>(true);
  const [showTuria, setShowTuria] = useState<boolean>(true);
  const [isMapReady, setIsMapReady] = useState<boolean>(false);

  const activeSelectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;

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

  // Robust property counts per neighborhood
  const getPropertyCount = (n: NeighborhoodPolygon) => {
    return properties.filter((p) => isPropertyInNeighborhood(p.neighborhood, n)).length;
  };

  // Helper to place property pins strictly within their matched neighborhood polygon
  const getPropertyCoordinates = (prop: Property, index: number): [number, number] => {
    const matched = findMatchingNeighborhood(prop.neighborhood);
    let baseCenter: [number, number] = [39.4699, -0.3763]; // Valencia center

    if (matched && matched.geoCenter) {
      baseCenter = matched.geoCenter;
    }

    // Small deterministic jitter so multiple properties don't overlap but remain inside the zone
    const angle = (index * 137.5 * Math.PI) / 180;
    const distance = matched ? 0.0008 + (index % 3) * 0.0004 : 0.0015;
    const lat = baseCenter[0] + Math.sin(angle) * distance;
    const lng = baseCenter[1] + Math.cos(angle) * distance;

    return [lat, lng];
  };

  // Initialize Leaflet Map
  useEffect(() => {
    let isMounted = true;

    if (typeof window === "undefined" || !mapContainerRef.current) return;

    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      // Clean up previous instance if any
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Initialize map
      const map = L.map(mapContainerRef.current, {
        center: [39.4699, -0.3763],
        zoom: 13,
        minZoom: 11,
        maxZoom: 18,
        zoomControl: false,
      });

      mapInstanceRef.current = map;

      // Add Zoom Control at bottom right
      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Add Tile Layer
      const tileConfig = TILE_URLS[tileProvider];
      const tileOptions: LeafletType.TileLayerOptions = {
        attribution: tileConfig.attribution,
        maxZoom: 19,
      };
      if (tileConfig.subdomains) {
        tileOptions.subdomains = tileConfig.subdomains;
      }
      const tileLayer = L.tileLayer(tileConfig.url, tileOptions).addTo(map);
      tileLayerRef.current = tileLayer;

      // Feature Group for Dynamic Layers
      const layersGroup = L.featureGroup().addTo(map);
      layersGroupRef.current = layersGroup;

      setIsMapReady(true);
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Tile Layer when tileProvider changes
  useEffect(() => {
    if (!mapInstanceRef.current || typeof window === "undefined") return;

    import("leaflet").then((L) => {
      if (!mapInstanceRef.current) return;
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }
      const tileConfig = TILE_URLS[tileProvider];
      const tileOptions: LeafletType.TileLayerOptions = {
        attribution: tileConfig.attribution,
        maxZoom: 19,
      };
      if (tileConfig.subdomains) {
        tileOptions.subdomains = tileConfig.subdomains;
      }
      const newTile = L.tileLayer(tileConfig.url, tileOptions).addTo(mapInstanceRef.current);
      tileLayerRef.current = newTile;
      newTile.bringToBack();
    });
  }, [tileProvider]);

  // Render Overlays (Polygons, Turia park, and Property pins)
  useEffect(() => {
    if (!mapInstanceRef.current || !layersGroupRef.current || !isMapReady || typeof window === "undefined") return;

    import("leaflet").then((L) => {
      const group = layersGroupRef.current;
      if (!group) return;
      group.clearLayers();

      // 1. Render Turia Riverbed Park Corridor
      if (showTuria && TURIA_PARK_GEO.length > 0) {
        const turiaLine = L.polyline(TURIA_PARK_GEO, {
          color: "#10b981",
          weight: 6,
          opacity: 0.7,
          dashArray: "8 4",
          lineCap: "round",
        });

        turiaLine.bindTooltip("🌿 Jardí del Túria (9 km Green Park Corridor)", {
          sticky: true,
          className: "bg-slate-900 text-emerald-300 font-bold text-xs border border-emerald-700 px-2 py-1 rounded shadow-lg",
        });

        group.addLayer(turiaLine);
      }

      // 2. Render Neighborhood Polygons
      if (showPolygons) {
        VALENCIA_NEIGHBORHOODS.forEach((n) => {
          const isSelected = activeSelectedId === n.id;
          const color = n.color || "#6366f1";

          if (n.geoPolygon && n.geoPolygon.length > 0) {
            const polygon = L.polygon(n.geoPolygon, {
              color: color,
              weight: isSelected ? 3.5 : 2,
              fillColor: color,
              fillOpacity: isSelected ? 0.45 : 0.2,
            });

            polygon.on("click", () => {
              handleSelect(n.id);
            });

            polygon.on("mouseover", () => {
              polygon.setStyle({ fillOpacity: 0.5, weight: 3 });
            });

            polygon.on("mouseout", () => {
              polygon.setStyle({
                fillOpacity: isSelected ? 0.45 : 0.2,
                weight: isSelected ? 3.5 : 2,
              });
            });

            polygon.bindTooltip(
              `<div class="text-xs font-sans">
                <div class="font-bold text-white">${n.name}</div>
                <div class="text-emerald-400 font-mono font-bold">€${n.avgRentPerSqm}/m² rent • €${n.avgPricePerSqm}/m² buy</div>
                <div class="text-[10px] text-slate-300">Safety: ${n.safetyRating}/5 • Click to filter</div>
              </div>`,
              {
                sticky: true,
                className: "bg-slate-900 text-white border border-slate-700 px-2.5 py-1.5 rounded-lg shadow-xl",
              }
            );

            group.addLayer(polygon);

            // Centroid Label Pin
            if (n.geoCenter) {
              const count = getPropertyCount(n);
              const labelIcon = L.divIcon({
                className: "custom-neighborhood-pill",
                html: `
                  <div style="
                    background: ${isSelected ? color : "rgba(15, 23, 42, 0.92)"};
                    color: ${isSelected ? "#020617" : "#f8fafc"};
                    border: 1.5px solid ${color};
                    border-radius: 8px;
                    padding: 4px 10px;
                    font-size: 11px;
                    font-weight: 800;
                    font-family: inherit;
                    text-align: center;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.85);
                    cursor: pointer;
                    white-space: nowrap;
                    display: inline-flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    transform: translate(-50%, -50%);
                  ">
                    <div style="font-size: 11px; font-weight: 800; line-height: 1.2;">${n.shortName || n.name}</div>
                    <div style="font-size: 9.5px; font-family: monospace; font-weight: 700; color: ${isSelected ? "#042f2e" : "#34d399"}; line-height: 1.2; margin-top: 1px;">
                      €${n.avgRentPerSqm}/m² ${count > 0 ? `• <span style="color: ${isSelected ? '#042f2e' : '#38bdf8'}; font-weight: 800;">${count}</span>` : ""}
                    </div>
                  </div>
                `,
                iconSize: [0, 0],
              });

              const labelMarker = L.marker(n.geoCenter, { icon: labelIcon });
              labelMarker.on("click", () => handleSelect(n.id));
              group.addLayer(labelMarker);
            }
          }
        });
      }

      // 3. Render Candidate Properties Pins
      if (showProperties && properties.length > 0) {
        properties.forEach((prop, idx) => {
          const coords = getPropertyCoordinates(prop, idx);
          const isSelected = activeSelectedId && (prop.neighborhood || "").toLowerCase().includes(activeSelectedId.toLowerCase());

          const pinIcon = L.divIcon({
            className: "custom-property-marker",
            html: `
              <div style="
                background: ${isSelected ? "#4f46e5" : "#0f172a"};
                color: #ffffff;
                border: 2px solid ${isSelected ? "#38bdf8" : "#818cf8"};
                border-radius: 10px;
                padding: 2px 6px;
                font-size: 11px;
                font-weight: 700;
                font-family: monospace;
                display: flex;
                align-items: center;
                gap: 4px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.8);
                white-space: nowrap;
                cursor: pointer;
                transform: translate(-50%, -100%);
              ">
                <span style="color: #38bdf8;">🏠</span>
                <span>€${prop.price.toLocaleString()}</span>
                ${prop.allowsPets ? '<span style="font-size: 9px;">🐾</span>' : ""}
              </div>
            `,
            iconSize: [0, 0],
          });

          const marker = L.marker(coords, { icon: pinIcon });

          const popupContent = `
            <div style="font-family: sans-serif; padding: 4px; min-width: 220px; color: #f8fafc;">
              <div style="font-weight: bold; font-size: 13px; color: #ffffff; margin-bottom: 2px;">
                ${prop.title}
              </div>
              <div style="font-size: 11px; color: #94a3b8; margin-bottom: 6px;">
                📍 ${prop.neighborhood || "Valencia"} • ${prop.bedrooms} Bed • ${prop.bathrooms} Bath • ${prop.usefulSqm || 75} m²
              </div>
              <div style="background: #022c22; border: 1px solid #059669; border-radius: 6px; padding: 4px 8px; margin-bottom: 8px;">
                <div style="font-family: monospace; font-weight: bold; color: #34d399; font-size: 12px;">
                  €${prop.price.toLocaleString()}/mo Rent
                </div>
                <div style="font-size: 10px; color: #6ee7b7;">
                  Status: <strong>${prop.status || "interested"}</strong>
                </div>
              </div>
              ${
                prop.sourceUrl
                  ? `<a href="${prop.sourceUrl}" target="_blank" rel="noreferrer" style="display: block; text-align: center; background: #4f46e5; color: white; text-decoration: none; padding: 5px 8px; border-radius: 6px; font-size: 11px; font-weight: bold;">
                      Open Listing ↗
                     </a>`
                  : ""
              }
            </div>
          `;

          marker.bindPopup(popupContent, {
            className: "custom-leaflet-popup",
          });

          group.addLayer(marker);
        });
      }
    });
  }, [activeSelectedId, properties, showProperties, showPolygons, showTuria, isMapReady]);

  // Center on Selected Neighborhood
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

  return (
    <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-5 shadow-xl space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-950 text-indigo-300 border border-indigo-800">
            <Compass className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Interactive Valencia Real-Time Geo Explorer
              <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                OpenStreetMap / Leaflet
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live district polygons, price/m² benchmarks, Turia park corridor & candidate properties
            </p>
          </div>
        </div>

        {/* Map Layers & Tile Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Tile Selector */}
          <div className="bg-slate-950 border border-slate-700 rounded-lg p-0.5 flex items-center text-xs">
            <button
              onClick={() => setTileProvider("dark")}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                tileProvider === "dark"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Dark Matter
            </button>
            <button
              onClick={() => setTileProvider("voyager")}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                tileProvider === "voyager"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Voyager
            </button>
            <button
              onClick={() => setTileProvider("osm")}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                tileProvider === "osm"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              OSM Standard
            </button>
          </div>

          <button
            onClick={handleResetValenciaView}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
            title="Reset to full Valencia city view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>
        </div>
      </div>

      {/* Main Map Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-4 items-start">
        {/* Leaflet Canvas Container */}
        <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner flex flex-col">
          {/* Interactive Floating Quick Toggles */}
          <div className="absolute top-3 left-3 z-[1000] bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-lg p-1.5 shadow-xl flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300 text-[11px] cursor-pointer hover:text-white">
              <input
                type="checkbox"
                checked={showProperties}
                onChange={(e) => setShowProperties(e.target.checked)}
                className="accent-indigo-500 rounded"
              />
              Properties ({properties.length})
            </label>
            <label className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300 text-[11px] cursor-pointer hover:text-white">
              <input
                type="checkbox"
                checked={showPolygons}
                onChange={(e) => setShowPolygons(e.target.checked)}
                className="accent-indigo-500 rounded"
              />
              Districts
            </label>
            <label className="flex items-center gap-1.5 px-2 py-0.5 text-slate-300 text-[11px] cursor-pointer hover:text-white">
              <input
                type="checkbox"
                checked={showTuria}
                onChange={(e) => setShowTuria(e.target.checked)}
                className="accent-emerald-500 rounded"
              />
              Turia Park
            </label>
          </div>

          {/* Leaflet Map DOM Target */}
          <div
            ref={mapContainerRef}
            className="w-full h-[480px] z-0 rounded-xl"
            style={{ background: "#0b0f19" }}
          />

          {/* Neighborhood Quick-Jump Bar at Bottom */}
          <div className="bg-slate-950/90 border-t border-slate-800 p-2.5 flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] uppercase font-bold text-slate-400 whitespace-nowrap mr-1">
              Jump to District:
            </span>
            {VALENCIA_NEIGHBORHOODS.map((n) => {
              const isSelected = activeSelectedId === n.id;
              const count = getPropertyCount(n);
              return (
                <button
                  key={n.id}
                  onClick={() => handleCenterNeighborhood(n)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-md scale-105"
                      : "bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {n.shortName || n.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Neighborhood Profile Sidebar */}
        {selectedNeighborhood && (
          <div className="bg-slate-950/90 border border-slate-700/80 rounded-xl p-4 space-y-3.5 text-xs">
            <div className="border-b border-slate-800 pb-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  {selectedNeighborhood.district} District
                </span>
                <span className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  ⭐ Safety: {selectedNeighborhood.safetyRating}/5
                </span>
              </div>
              <h4 className="text-base font-bold text-white mt-1">
                {selectedNeighborhood.name}
              </h4>
              <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
                {selectedNeighborhood.atmosphere}
              </p>
            </div>

            {/* Price & Rent Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Avg Rent Price</div>
                <div className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5">
                  €{selectedNeighborhood.avgRentPerSqm.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">/ m²</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">~€1,100–€1,400 for 80m²</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Avg Purchase Price</div>
                <div className="text-sm font-extrabold text-sky-400 font-mono mt-0.5">
                  €{selectedNeighborhood.avgPricePerSqm.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">/ m²</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">~€235k for 80m²</div>
              </div>
            </div>

            {/* Highlights */}
            <div className="space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
              <div className="font-semibold text-slate-200 text-[11px] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Key Lifestyle Highlights
              </div>
              <ul className="space-y-1 text-[11px] text-slate-300">
                {selectedNeighborhood.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-indigo-400">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Filter Action */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => handleSelect(selectedNeighborhood.id)}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                {activeSelectedId === selectedNeighborhood.id
                  ? "Clear Neighborhood Filter"
                  : `Filter ${selectedNeighborhood.shortName || selectedNeighborhood.name} Listings`}
              </button>

              <button
                onClick={() => handleCenterNeighborhood(selectedNeighborhood)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-semibold text-xs py-1.5 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Zoom to District Center
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
