"use client";

import React, { useState } from "react";
import {
  ROUTE_A_WAYPOINTS,
  RouteWaypoint,
  projectGeoToSvg,
  getRoutePathD,
  GeoBoundingBox,
} from "@/lib/maps/route_map_data";
import {
  Car,
  MapPin,
  ShieldCheck,
  Fuel,
  CreditCard,
  Building,
  Clock,
  Sparkles,
  Info,
} from "lucide-react";

export function RouteAMap() {
  const [selectedWaypointId, setSelectedWaypointId] = useState<string>("nuremberg");

  // European corridor bounding box
  const bounds: GeoBoundingBox = {
    minLat: 38.0,
    maxLat: 54.0,
    minLng: -2.5,
    maxLng: 22.5,
  };

  const svgWidth = 840;
  const svgHeight = 460;
  const padding = 45;

  const routePathD = getRoutePathD(ROUTE_A_WAYPOINTS, bounds, svgWidth, svgHeight, padding);
  const selectedWaypoint =
    ROUTE_A_WAYPOINTS.find((w) => w.id === selectedWaypointId) || ROUTE_A_WAYPOINTS[1];

  return (
    <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-5 shadow-xl space-y-4">
      {/* Map Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Car className="w-5 h-5 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">
            Interactive Route A Corridor Map (2,650 km • 4-Day European Transit)
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 bg-emerald-950 text-emerald-300 border border-emerald-800 px-2.5 py-0.5 rounded-full font-semibold text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Secure Overnight Garages
          </span>
        </div>
      </div>

      {/* SVG Canvas & Map Visuals */}
      <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner">
        {/* Background Grid & Country Zone Ambient Labels */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="w-full h-full bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />
        </div>

        {/* Ambient European Country Labels */}
        <div className="absolute top-6 right-12 text-[13px] font-extrabold text-slate-700 pointer-events-none tracking-widest uppercase">
          Poland (PL A2)
        </div>
        <div className="absolute top-24 right-44 text-[13px] font-extrabold text-slate-700 pointer-events-none tracking-widest uppercase">
          Germany (Autobahn 0€)
        </div>
        <div className="absolute bottom-28 left-48 text-[13px] font-extrabold text-slate-700 pointer-events-none tracking-widest uppercase">
          France (A36 / A7 / A9)
        </div>
        <div className="absolute bottom-6 left-12 text-[13px] font-extrabold text-slate-700 pointer-events-none tracking-widest uppercase">
          Spain (AP-7 Toll-Free)
        </div>

        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-h-[300px] max-h-[460px] select-none"
        >
          <defs>
            {/* Glow Filter */}
            <filter id="route-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id="route-gradient" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="45%" stopColor="#6366f1" />
              <stop offset="80%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          {/* Background Route Glow Line */}
          <path
            d={routePathD}
            fill="none"
            stroke="#6366f1"
            strokeWidth="8"
            strokeOpacity="0.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Main Transit Route Line */}
          <path
            d={routePathD}
            fill="none"
            stroke="url(#route-gradient)"
            strokeWidth="3.5"
            strokeDasharray="6 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Waypoints & Pins */}
          {ROUTE_A_WAYPOINTS.map((wp) => {
            const { x, y } = projectGeoToSvg(wp.lat, wp.lng, bounds, svgWidth, svgHeight, padding);
            const isSelected = selectedWaypointId === wp.id;
            const isOrigin = wp.type === "origin";
            const isDest = wp.type === "destination";

            let pinColor = "#6366f1";
            if (isOrigin) pinColor = "#38bdf8";
            if (isDest) pinColor = "#10b981";

            return (
              <g
                key={wp.id}
                onClick={() => setSelectedWaypointId(wp.id)}
                className="cursor-pointer transition-transform hover:scale-110"
                style={{ transformOrigin: `${x}px ${y}px` }}
              >
                {/* Selection Ring */}
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r="18"
                    fill="none"
                    stroke={pinColor}
                    strokeWidth="2"
                    strokeOpacity="0.8"
                    className="animate-ping"
                  />
                )}

                {/* Outer halo */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? "14" : "10"}
                  fill="#0f172a"
                  stroke={pinColor}
                  strokeWidth={isSelected ? "3" : "2"}
                />

                {/* Inner dot */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? "6" : "4"}
                  fill={pinColor}
                />

                {/* Label text */}
                <text
                  x={x}
                  y={y - 16}
                  textAnchor="middle"
                  className={`text-[12px] font-bold ${
                    isSelected ? "fill-white font-extrabold" : "fill-slate-300"
                  }`}
                  style={{
                    filter: "drop-shadow(0px 2px 4px rgba(0,0,0,0.9))",
                  }}
                >
                  {isOrigin && "🏁 "}
                  {isDest && "🏆 "}
                  {wp.name}
                  {wp.day ? ` (Day ${wp.day})` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Waypoint Info Card */}
      {selectedWaypoint && (
        <div className="bg-slate-950/80 border border-slate-700/80 rounded-xl p-4 transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-indigo-950 text-indigo-300 border border-indigo-800">
                <MapPin className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">
                    {selectedWaypoint.name}, {selectedWaypoint.country}
                  </h4>
                  {selectedWaypoint.day && (
                    <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Day {selectedWaypoint.day} Overnight Stop
                    </span>
                  )}
                  {selectedWaypoint.type === "origin" && (
                    <span className="bg-sky-950 text-sky-300 border border-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Start Departure
                    </span>
                  )}
                  {selectedWaypoint.type === "destination" && (
                    <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Valencia Landing Target
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
                  <span>Cumulative Distance: <strong>{selectedWaypoint.distanceFromStartKm} km</strong></span>
                  {selectedWaypoint.segmentDistanceKm ? (
                    <span>• Leg: <strong>{selectedWaypoint.segmentDistanceKm} km</strong> ({selectedWaypoint.driveTime})</span>
                  ) : null}
                </div>
              </div>
            </div>

            {selectedWaypoint.tollNote && (
              <div className="text-xs bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-slate-300 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                <span>{selectedWaypoint.tollNote}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-xs">
            {selectedWaypoint.hotelName && (
              <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-indigo-400" /> Overnight Accommodations
                </div>
                <div className="text-white font-bold">{selectedWaypoint.hotelName}</div>
              </div>
            )}

            {selectedWaypoint.parkingSecurity && (
              <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Vehicle & Cargo Security Profile
                </div>
                <div className="text-emerald-300 font-medium">{selectedWaypoint.parkingSecurity}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Interactive Waypoint Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
        {ROUTE_A_WAYPOINTS.map((wp) => {
          const isSelected = selectedWaypointId === wp.id;
          return (
            <button
              key={wp.id}
              onClick={() => setSelectedWaypointId(wp.id)}
              className={`p-2 rounded-lg text-left text-xs transition-all cursor-pointer border ${
                isSelected
                  ? "bg-indigo-600/30 border-indigo-500 text-white font-bold"
                  : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="text-[10px] text-slate-400 uppercase">
                {wp.day ? `Day ${wp.day}` : wp.type === "origin" ? "Start" : "Target"}
              </div>
              <div className="truncate text-xs font-semibold">{wp.name}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
