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
import { PriorityTasksTable } from "../timeline/PriorityTasksTable";
import { DocumentExpiryTracker } from "../timeline/DocumentExpiryTracker";
import { HousingWorkspace } from "../workspaces/HousingWorkspace";
import { CargoWorkspace } from "../workspaces/CargoWorkspace";
import { TimelineWorkspace } from "../workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "../workspaces/PetTransitWorkspace";
import { RoadTripWorkspace } from "../workspaces/RoadTripWorkspace";
import { RunwayWorkspace } from "../workspaces/RunwayWorkspace";
import { WarsawHandoverWorkspace } from "../workspaces/WarsawHandoverWorkspace";
import {
  Terminal,
  Search,
  Calendar,
  Home,
  Package,
  CreditCard,
  Building2,
  HeartHandshake,
  Car,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Shield,
  Download,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Command,
  Clock,
  ChevronRight,
  TrendingUp,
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

export function VariantA_LinearPrecision({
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
  const [activeTab, setActiveTab] = useState<string>("mission-control");
  const [activePhaseId, setActivePhaseId] = useState<number>(2);

  // Stats computation
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const phase2Tasks = pendingTasks.filter((m) => m.phaseId === 2);
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const visitedListings = rentalListings.filter((p) => p.status === "visited").length;
  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalWeight = cargoBoxes.reduce((acc, b) => acc + (b.weightKg || 0), 0);
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  // Target countdown
  const targetDate = new Date("2026-11-15");
  const today = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const navItems = [
    { id: "mission-control", label: "Overview", shortcut: "1", icon: Terminal, count: null },
    { id: "timeline", label: "Timeline & Sprints", shortcut: "2", icon: Calendar, count: pendingTasks.length },
    { id: "housing", label: "Housing Hunter", shortcut: "3", icon: Home, count: rentalListings.length },
    { id: "cargo", label: "Cargo Logistics", shortcut: "4", icon: Package, count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "warsaw-handover", label: "Warsaw Handover", shortcut: "5", icon: Building2, count: warsawItems.length },
    { id: "pet-transit", label: "Pet Passport & Air", shortcut: "6", icon: HeartHandshake, count: "LOT" },
    { id: "road-trip", label: "Road Trip & DGT", shortcut: "7", icon: Car, count: "2,650km" },
    { id: "runway", label: "Runway & CapEx", shortcut: "8", icon: CreditCard, count: `€${totalExpensesEur}` },
  ];

  const phases = [
    { id: 1, tag: "01", name: "Warsaw Exit", time: "T-90d", state: "done" },
    { id: 2, tag: "02", name: "Cargo & Housing", time: "T-30d", state: "active" },
    { id: 3, tag: "03", name: "Road & Pet Transit", time: "T-0d", state: "pending" },
    { id: 4, tag: "04", name: "Valencia Landing", time: "Day 1-30", state: "pending" },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Precision Command Bar */}
      <header className="sticky top-0 z-40 bg-[#09090b]/80 border-b border-zinc-800/80 backdrop-blur-md px-4 sm:px-6 py-2.5">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
          {/* Logo & Context */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-zinc-800 border border-zinc-700/80 flex items-center justify-center font-mono text-xs font-bold text-indigo-400">
              VLC
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tracking-wide text-zinc-200">Warsaw ➔ Valencia</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                  Dual-Mode OS
                </span>
              </div>
            </div>
          </div>

          {/* Center Search / Command Trigger Simulation */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-zinc-400 text-xs w-72 hover:border-zinc-700 transition-colors">
            <Search className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-500">Quick jump or command...</span>
            <span className="ml-auto font-mono text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">⌘K</span>
          </div>

          {/* Right Partner Switcher & Countdown */}
          <div className="flex items-center gap-3">
            {/* Segmented Partner Toggle */}
            <div className="flex items-center bg-zinc-900 p-0.5 rounded-md border border-zinc-800 text-[11px] font-mono">
              {(["all", "Patryk", "Marlena", "Both"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => onSelectPartner(p)}
                  className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                    selectedPartner === p
                      ? "bg-zinc-800 text-white font-medium shadow-sm border border-zinc-700/60"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p === "all" ? "ALL" : p.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Countdown Badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-medium">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>T-{diffDays}d</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Horizontal Phase Segmented Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-zinc-900/40 p-1.5 rounded-xl border border-zinc-800/80">
          {phases.map((ph) => {
            const isSelected = activePhaseId === ph.id;
            const isDone = ph.state === "done";
            const isActive = ph.state === "active";

            return (
              <button
                key={ph.id}
                onClick={() => {
                  setActivePhaseId(ph.id);
                  setActiveTab("timeline");
                }}
                className={`flex items-center justify-between p-2.5 rounded-lg text-left transition-all cursor-pointer ${
                  isSelected
                    ? "bg-zinc-800 border border-zinc-700 text-white shadow-sm"
                    : "hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                      isDone
                        ? "bg-emerald-950 text-emerald-300 border border-emerald-800/60"
                        : isActive
                        ? "bg-indigo-950 text-indigo-300 border border-indigo-700/80 font-bold"
                        : "bg-zinc-800 text-zinc-500 border border-zinc-700/40"
                    }`}
                  >
                    {ph.tag}
                  </span>
                  <div>
                    <div className="text-xs font-medium text-zinc-200">{ph.name}</div>
                    <div className="text-[10px] text-zinc-500 font-mono">{ph.time}</div>
                  </div>
                </div>
                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                {isActive && <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />}
              </button>
            );
          })}
        </div>

        {/* High-Density KPI Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>ACTIVE_SPRINT</span>
              <span className="text-amber-400">T-30</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {phase2Tasks.length} <span className="text-xs font-sans text-zinc-400 font-normal">Pending Tasks</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Patryk: {phase2Tasks.filter((t) => t.assignedTo === "Patryk").length} • Marlena: {phase2Tasks.filter((t) => t.assignedTo === "Marlena").length}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>HOUSING_PIPELINE</span>
              <span className="text-sky-400">VLC</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {rentalListings.length} <span className="text-xs font-sans text-zinc-400 font-normal">Tracked</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              {visitedListings} Visited • 1 Preferred Option
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>CARGO_VOLUME</span>
              <span className="text-indigo-400">{packedBoxes}/{cargoBoxes.length}</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {Math.round(totalWeight)} <span className="text-xs font-sans text-zinc-400 font-normal">kg total</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Trunk: {cargoBoxes.filter((b) => b.channel === "Car Trunk").length}b • Freight: {cargoBoxes.filter((b) => b.channel === "Courier Freight").length}b
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>RUNWAY_COMMITTED</span>
              <span className="text-emerald-400">EUR</span>
            </div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
              €{totalExpensesEur.toLocaleString()} <span className="text-xs font-sans text-zinc-400 font-normal">/ €9,000</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Solvency Cap: 30–35% Safe
            </div>
          </div>
        </div>

        {/* Layout: Sleek Linear Sidebar + Workspace Main */}
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
          {/* Sidebar */}
          <aside className="p-2 bg-zinc-900/70 border border-zinc-800/90 rounded-xl space-y-4">
            <div className="px-2 pt-1 pb-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Workspaces
            </div>
            <nav className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                      isActive
                        ? "bg-zinc-800 text-white font-medium shadow-sm border border-zinc-700/80"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400" : "text-zinc-500"}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.count && (
                      <span className="font-mono text-[10px] text-zinc-500 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-zinc-800/80 px-2 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Data Feeds
              </div>
              <div className="space-y-1">
                <a
                  href={`/api/export/calendar?partner=${selectedPartner}`}
                  download
                  className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-medium border border-zinc-700/60 transition-colors"
                >
                  <Calendar className="w-3 h-3 text-indigo-400" />
                  Sync .ICS
                </a>
                <a
                  href={`/api/export/todoist?partner=${selectedPartner}`}
                  download
                  className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-medium border border-zinc-700/60 transition-colors"
                >
                  <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
                  Export Todoist CSV
                </a>
              </div>
            </div>
          </aside>

          {/* Active Workspace View */}
          <div className="min-w-0">
            {activeTab === "mission-control" && (
              <div className="space-y-6">
                {/* Dossier Alert Tracker */}
                <DocumentExpiryTracker />

                {/* Priority Sprint Tasks */}
                <PriorityTasksTable milestones={milestones} selectedPartner={selectedPartner} />

                {/* Linear 3-Column Focus Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Housing Focus */}
                  <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                      <div className="flex items-center gap-2">
                        <Home className="w-4 h-4 text-sky-400" />
                        <span className="text-xs font-semibold text-zinc-200">Housing Shortlist</span>
                      </div>
                      <button
                        onClick={() => setActiveTab("housing")}
                        className="text-[11px] font-mono text-indigo-400 hover:underline flex items-center gap-1"
                      >
                        view <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {rentalListings.slice(0, 3).map((p) => (
                        <div key={p.id} className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 text-xs">
                          <div className="flex justify-between items-start font-medium text-zinc-200">
                            <span className="truncate pr-2">{p.title}</span>
                            <span className="font-mono text-sky-400">€{p.price}</span>
                          </div>
                          <div className="flex justify-between text-[11px] text-zinc-500 mt-1 font-mono">
                            <span>{p.neighborhood}</span>
                            <span>{p.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cargo Breakdown */}
                  <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-semibold text-zinc-200">Cargo Channels</span>
                      </div>
                      <button
                        onClick={() => setActiveTab("cargo")}
                        className="text-[11px] font-mono text-indigo-400 hover:underline flex items-center gap-1"
                      >
                        kanban <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex justify-between items-center">
                        <span className="text-zinc-300">🚗 Car Trunk (High Value)</span>
                        <span className="font-mono text-amber-400 font-bold">{cargoBoxes.filter((b) => b.channel === "Car Trunk").length} boxes</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex justify-between items-center">
                        <span className="text-zinc-300">🚚 DPD Couriers</span>
                        <span className="font-mono text-indigo-400 font-bold">{cargoBoxes.filter((b) => b.channel === "Courier Freight").length} boxes</span>
                      </div>
                      <div className="p-2 bg-indigo-950/30 border border-indigo-800/40 rounded-lg text-[11px] text-indigo-300 font-mono">
                        Safe: Document folder & pet gear in car trunk
                      </div>
                    </div>
                  </div>

                  {/* Road & DGT */}
                  <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-semibold text-zinc-200">Route A & Compliance</span>
                      </div>
                      <button
                        onClick={() => setActiveTab("road-trip")}
                        className="text-[11px] font-mono text-indigo-400 hover:underline flex items-center gap-1"
                      >
                        route <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-2 text-xs font-mono">
                      <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex justify-between items-center">
                        <span className="text-zinc-400">Total Distance</span>
                        <span className="text-white font-bold">2,650 km</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex justify-between items-center">
                        <span className="text-zinc-400">Pet Passport</span>
                        <span className="text-emerald-400">VALID (21d OK)</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 flex justify-between items-center">
                        <span className="text-zinc-400">Modelo 06 Tax</span>
                        <span className="text-emerald-400">100% EXEMPT</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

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
        </div>
      </div>
    </div>
  );
}
