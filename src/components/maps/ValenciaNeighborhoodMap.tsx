"use client";

import React, { useState } from "react";
import {
  VALENCIA_NEIGHBORHOODS,
  NeighborhoodPolygon,
  getNeighborhoodPolygonSvg,
} from "@/lib/maps/route_map_data";
import { Property } from "@/db/schema";
import {
  MapPin,
  Home,
  TrendingUp,
  Euro,
  Sparkles,
  TreePine,
  Waves,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

interface ValenciaNeighborhoodMapProps {
  properties?: Property[];
  selectedNeighborhoodId?: string | null;
  onSelectNeighborhood?: (neighborhoodName: string | null) => void;
}

export function ValenciaNeighborhoodMap({
  properties = [],
  selectedNeighborhoodId: controlledSelectedId,
  onSelectNeighborhood,
}: ValenciaNeighborhoodMapProps) {
  const [internalSelectedId, setInternalSelectedId] = useState<string>("ruzafa");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeSelectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;

  const handleSelect = (id: string) => {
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
    VALENCIA_NEIGHBORHOODS.find((n) => n.id === (hoveredId || activeSelectedId)) ||
    VALENCIA_NEIGHBORHOODS[0];

  // Property counts per neighborhood
  const getPropertyCount = (name: string) => {
    return properties.filter((p) => {
      const pNeigh = (p.neighborhood || "").toLowerCase();
      const target = name.toLowerCase();
      return pNeigh.includes(target) || target.includes(pNeigh);
    }).length;
  };

  return (
    <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-5 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">
            Interactive Valencia Neighborhood & Price/m² Explorer
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[11px] font-semibold text-slate-400">
            Click any zone to inspect market metrics & filter listings
          </span>
        </div>
      </div>

      {/* Map Graphic Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner p-2">
          {/* Subtle Grid */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <div className="w-full h-full bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:20px_20px]" />
          </div>

          <svg
            viewBox="0 0 1000 800"
            className="w-full h-auto min-h-[320px] max-h-[460px] select-none"
          >
            <defs>
              {/* Turia Riverbed Pattern */}
              <linearGradient id="turia-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#059669" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
              </linearGradient>

              {/* Mediterranean Sea Gradient */}
              <linearGradient id="sea-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0284c7" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.5" />
              </linearGradient>
            </defs>

            {/* Mediterranean Sea Coastline (East / Right side) */}
            <path
              d="M 880,0 C 890,200 910,500 940,800 L 1000,800 L 1000,0 Z"
              fill="url(#sea-gradient)"
            />
            <text
              x="950"
              y="400"
              transform="rotate(90 950 400)"
              textAnchor="middle"
              className="text-[14px] fill-sky-400/60 font-bold tracking-widest uppercase"
            >
              🌊 Mediterranean Sea (Platja de la Malva-rosa)
            </text>

            {/* Turia Riverbed Green Park Corridor (Curving across the city) */}
            <path
              d="M 120,420 C 220,320 320,240 500,240 C 680,240 820,380 900,580 L 920,600 C 830,400 680,260 500,260 C 320,260 210,340 100,450 Z"
              fill="url(#turia-gradient)"
            />
            <text
              x="420"
              y="225"
              textAnchor="middle"
              className="text-[12px] fill-emerald-400 font-bold tracking-wider"
            >
              🌿 Jardí del Túria (9 km Green Riverbed Park)
            </text>

            {/* Parc Central in Ruzafa */}
            <circle cx="500" cy="680" r="28" fill="#10b981" fillOpacity="0.3" stroke="#059669" strokeWidth="2" strokeDasharray="3 3" />
            <text x="500" y="685" textAnchor="middle" className="text-[10px] fill-emerald-300 font-semibold">Parc Central</text>

            {/* Neighborhood Polygons */}
            {VALENCIA_NEIGHBORHOODS.map((n) => {
              const isSelected = activeSelectedId === n.id;
              const isHovered = hoveredId === n.id;
              const pathD = getNeighborhoodPolygonSvg(n);
              const [cx, cy] = n.centroid;

              let fillColor = "#6366f1";
              if (n.id === "ruzafa") fillColor = "#38bdf8";
              if (n.id === "benimaclet") fillColor = "#a855f7";
              if (n.id === "el-botanic") fillColor = "#10b981";
              if (n.id === "el-carmen") fillColor = "#f59e0b";

              return (
                <g
                  key={n.id}
                  onClick={() => handleSelect(n.id)}
                  onMouseEnter={() => setHoveredId(n.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer transition-all"
                >
                  {/* Polygon Shape */}
                  <path
                    d={pathD}
                    fill={fillColor}
                    fillOpacity={isSelected ? 0.45 : isHovered ? 0.35 : 0.18}
                    stroke={fillColor}
                    strokeWidth={isSelected ? 3.5 : isHovered ? 2.5 : 1.5}
                    strokeLinejoin="round"
                    className="transition-all duration-200"
                  />

                  {/* Centroid Tag & Price/m2 */}
                  <g transform={`translate(${cx}, ${cy})`}>
                    {/* Background Tag Box */}
                    <rect
                      x="-80"
                      y="-28"
                      width="160"
                      height="56"
                      rx="8"
                      fill="#0f172a"
                      fillOpacity="0.9"
                      stroke={isSelected ? fillColor : "#334155"}
                      strokeWidth={isSelected ? "2" : "1"}
                    />

                    {/* Neighborhood Name */}
                    <text
                      x="0"
                      y="-10"
                      textAnchor="middle"
                      className={`text-[12px] font-bold ${
                        isSelected ? "fill-white" : "fill-slate-200"
                      }`}
                    >
                      {n.name.split(" ")[0]}
                    </text>

                    {/* Price & Rent Badge */}
                    <text
                      x="0"
                      y="8"
                      textAnchor="middle"
                      className="text-[10px] font-mono fill-emerald-400 font-bold"
                    >
                      €{n.avgRentPerSqm}/m² rent • €{n.avgPricePerSqm}/m²
                    </text>

                    <text
                      x="0"
                      y="21"
                      textAnchor="middle"
                      className="text-[9px] fill-slate-400"
                    >
                      {getPropertyCount(n.name)} active listings
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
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
            <button
              onClick={() => handleSelect(selectedNeighborhood.id)}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              {activeSelectedId === selectedNeighborhood.id
                ? "Clear Neighborhood Filter"
                : `Filter ${selectedNeighborhood.name.split(" ")[0]} Listings`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
