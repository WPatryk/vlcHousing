"use client";

import React, { useState } from "react";
import {
  Property,
  CargoBox,
  Milestone,
  PetTransitStep,
  RelocationExpense,
  Neighborhood,
  WarsawApartmentItem,
} from "@/db/schema";
import { HousingWorkspace } from "../workspaces/HousingWorkspace";
import { CargoWorkspace } from "../workspaces/CargoWorkspace";
import { TimelineWorkspace } from "../workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "../workspaces/PetTransitWorkspace";
import { RoadTripWorkspace } from "../workspaces/RoadTripWorkspace";
import { RunwayWorkspace } from "../workspaces/RunwayWorkspace";
import { WarsawHandoverWorkspace } from "../workspaces/WarsawHandoverWorkspace";
import {
  Compass,
  Calendar,
  Home,
  Package,
  CreditCard,
  Building2,
  HeartHandshake,
  Car,
  CheckCircle2,
  MapPin,
  Clock,
  Sparkles,
  CheckSquare,
  Square,
  ChevronRight,
  Plane,
  Coins,
  Layers,
  ArrowRight,
  Shield,
} from "lucide-react";

interface VariantProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  expenses: RelocationExpense[];
  neighborhoods: Neighborhood[];
  warsawItems?: WarsawApartmentItem[];
  selectedPartner: string;
  onSelectPartner: (partner: string) => void;
}

export function VariantC_JourneyCanvas({
  properties,
  cargoBoxes,
  milestones,
  petSteps,
  expenses,
  neighborhoods,
  warsawItems = [],
  selectedPartner,
  onSelectPartner,
}: VariantProps) {
  const [activeTab, setActiveTab] = useState<string>("canvas");

  // Statistics
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const phase1Tasks = milestones.filter((m) => m.phaseId === 1);
  const phase2Tasks = milestones.filter((m) => m.phaseId === 2);
  const phase34Tasks = milestones.filter((m) => m.phaseId >= 3);

  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  const targetDate = new Date("2026-11-15");
  const today = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const routeStops = [
    { name: "Warsaw (Origin)", code: "WAW", distance: "0 km", status: "Done", tag: "Exit" },
    { name: "Berlin / Frankfurt", code: "DE", distance: "570 km", status: "Transit", tag: "Fuel Stop" },
    { name: "Lyon / Rhone Valley", code: "FR", distance: "1,650 km", status: "Transit", tag: "Overnight Hotel" },
    { name: "Valencia (Landing)", code: "VLC", distance: "2,650 km", status: "Destination", tag: "Apartment Entry" },
  ];

  const quickNavs = [
    { id: "canvas", label: "Journey Canvas", icon: Compass },
    { id: "housing", label: "Valencia Real Estate", icon: Home, count: rentalListings.length },
    { id: "cargo", label: "Cargo Logistics", icon: Package, count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "warsaw-handover", label: "Warsaw Handover", icon: Building2, count: warsawItems.length },
    { id: "timeline", label: "Full Roadmap", icon: Calendar },
    { id: "pet-transit", label: "Pet Air & Dossier", icon: HeartHandshake },
    { id: "road-trip", label: "Route A Transit", icon: Car },
    { id: "runway", label: "Budget & Runway", icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Floating Dynamic Island HUD */}
      <header className="sticky top-4 z-40 max-w-5xl mx-auto px-4">
        <div className="bg-slate-900/90 border border-white/10 backdrop-blur-2xl rounded-full p-2 pl-6 pr-3 shadow-2xl flex items-center justify-between gap-4">
          {/* Brand Mark & Dynamic Indicator */}
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping shrink-0" />
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-white tracking-wide">Valencia MoveOS</span>
              <span className="text-[10px] text-slate-400 font-mono ml-2">Spatial Canvas</span>
            </div>
          </div>

          {/* Central Live T-Minus Pill */}
          <div className="flex items-center gap-4 bg-slate-950/70 px-4 py-1.5 rounded-full border border-white/5 font-mono text-xs">
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>T-{diffDays} Days to Landing</span>
            </div>
            <div className="w-[1px] h-3.5 bg-slate-800" />
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Coins className="w-3.5 h-3.5" />
              <span>€{totalExpensesEur.toLocaleString()} spent</span>
            </div>
          </div>

          {/* Partner Selector */}
          <div className="flex items-center bg-slate-950/80 p-0.5 rounded-full border border-white/10 text-xs">
            {(["all", "Patryk", "Marlena", "Both"] as const).map((p) => (
              <button
                key={p}
                onClick={() => onSelectPartner(p)}
                className={`px-3 py-1 rounded-full font-medium transition-all cursor-pointer ${
                  selectedPartner === p
                    ? "bg-cyan-600 text-white shadow-md font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {p === "all" ? "All" : p}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-[1650px] mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
          {quickNavs.map((nav) => {
            const Icon = nav.icon;
            const isActive = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setActiveTab(nav.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? "bg-cyan-500/10 border-cyan-500/60 text-cyan-300 shadow-lg shadow-cyan-500/10"
                    : "bg-slate-900/40 border-white/5 text-slate-400 hover:text-white hover:bg-slate-850"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-cyan-400" : "text-slate-500"}`} />
                <span>{nav.label}</span>
                {nav.count && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-950 font-mono border border-white/10 text-slate-300">
                    {nav.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "canvas" && (
          <div className="space-y-8">
            {/* Warsaw ➔ Valencia Interactive Route Header Strip */}
            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    Route A Geographic Corridor (2,650 km)
                  </h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  PL A2 ➔ DE A9 ➔ FR A36 ➔ ES AP-7 (€0 Free Tolls)
                </span>
              </div>

              {/* Waypoint Rail */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative">
                {routeStops.map((stop, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-white/5 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-cyan-400 font-bold">{stop.code}</span>
                      <span className="text-slate-500">{stop.distance}</span>
                    </div>
                    <div className="font-bold text-white text-sm mt-1">{stop.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                      <span>{stop.tag}</span>
                      <span className={`font-semibold ${idx === 0 ? "text-emerald-400" : "text-cyan-400"}`}>
                        {stop.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3-Column Relocation Kanban Swimlanes */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Column 1: Warsaw Exit & Handover */}
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-4 shadow-lg backdrop-blur-xl">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-bold text-white font-mono">1. Warsaw Exit</h4>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    Phase 1
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 text-xs space-y-2">
                    <div className="flex justify-between items-start font-semibold text-white">
                      <span>Apartment Handover Protocol</span>
                      <span className="text-emerald-400 font-mono">✓ Ready</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      {warsawItems.length} Retained furniture items cataloged for incoming tenant.
                    </p>
                    <button
                      onClick={() => setActiveTab("warsaw-handover")}
                      className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 font-mono"
                    >
                      View Protocol →
                    </button>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 text-xs space-y-2">
                    <div className="flex justify-between items-start font-semibold text-white">
                      <span>Cargo Sorting & Tagging</span>
                      <span className="text-cyan-400 font-mono">{packedBoxes} boxes</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      Car trunk electronics separated from DPD Courier freight.
                    </p>
                  </div>
                </div>
              </div>

              {/* Column 2: Transit & Pet Dossier (Active Sprint) */}
              <div className="bg-slate-900/80 border border-cyan-500/40 rounded-3xl p-5 space-y-4 shadow-xl shadow-cyan-500/5 backdrop-blur-xl ring-1 ring-cyan-500/30">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-cyan-400" />
                    <h4 className="text-sm font-bold text-white font-mono">2. Transit & Pet (Active)</h4>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse">
                    T-30 Sprint
                  </span>
                </div>

                <div className="space-y-2.5">
                  {phase2Tasks.slice(0, 4).map((task) => (
                    <div
                      key={task.id}
                      className="p-3.5 rounded-2xl bg-slate-950/90 border border-white/10 text-xs space-y-1.5 hover:border-cyan-500/40 transition-all"
                    >
                      <div className="flex justify-between items-start font-medium text-white">
                        <span>{task.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-white/5">
                          {task.assignedTo || "Both"}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex justify-between">
                        <span>Target: {task.targetDate || "Nov 2026"}</span>
                        <span className="text-amber-400 font-semibold">{task.status}</span>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => setActiveTab("timeline")}
                    className="w-full py-2.5 rounded-2xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-cyan-300 text-xs font-semibold text-center transition-all"
                  >
                    View All {phase2Tasks.length} Active Tasks →
                  </button>
                </div>
              </div>

              {/* Column 3: Valencia Landing & Real Estate */}
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 space-y-4 shadow-lg backdrop-blur-xl">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-valencia-400" />
                    <h4 className="text-sm font-bold text-white font-mono">3. Valencia Landing</h4>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-valencia-500/10 text-valencia-400 border border-valencia-500/30">
                    Arrival
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 text-xs space-y-2">
                    <div className="flex justify-between items-start font-semibold text-white">
                      <span>Rental Shortlist</span>
                      <span className="text-valencia-400 font-mono">{rentalListings.length} units</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      Ruzafa & Benimaclet candidates with €0 tenant agency fees.
                    </p>
                    <button
                      onClick={() => setActiveTab("housing")}
                      className="text-[11px] text-valencia-400 hover:underline flex items-center gap-1 font-mono"
                    >
                      Housing Hunter →
                    </button>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/5 text-xs space-y-2">
                    <div className="flex justify-between items-start font-semibold text-white">
                      <span>DGT Spanish Car Registration</span>
                      <span className="text-emerald-400 font-mono">100% Tax Free</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      Modelo 06 impueso de matriculación exemption ready for submission.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Workspace Switcher */}
        {activeTab !== "canvas" && (
          <div className="bg-slate-900/90 rounded-3xl p-6 border border-white/10 shadow-2xl">
            {activeTab === "warsaw-handover" && (
              <WarsawHandoverWorkspace warsawItems={warsawItems} selectedPartner={selectedPartner} />
            )}
            {activeTab === "housing" && (
              <HousingWorkspace properties={properties} selectedPartner={selectedPartner} />
            )}
            {activeTab === "cargo" && (
              <CargoWorkspace cargoBoxes={cargoBoxes} selectedPartner={selectedPartner} />
            )}
            {activeTab === "timeline" && (
              <TimelineWorkspace milestones={milestones} selectedPartner={selectedPartner} />
            )}
            {activeTab === "pet-transit" && (
              <PetTransitWorkspace petSteps={petSteps} selectedPartner={selectedPartner} />
            )}
            {activeTab === "road-trip" && (
              <RoadTripWorkspace selectedPartner={selectedPartner} />
            )}
            {activeTab === "runway" && (
              <RunwayWorkspace expenses={expenses} selectedPartner={selectedPartner} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
