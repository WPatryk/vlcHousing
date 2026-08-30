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
  LayoutDashboard,
  Calendar,
  Home,
  Package,
  CreditCard,
  Building2,
  HeartHandshake,
  Car,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Plane,
  Download,
  FileSpreadsheet,
  Layers,
  ArrowRight,
  Sliders,
  CheckSquare,
  AlertTriangle,
  User,
  Users,
  PanelLeftClose,
  PanelLeft,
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

export function VariantC_ExecutiveCommand({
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [activePhaseId, setActivePhaseId] = useState<number>(2);

  // Computed data
  const pendingMilestones = milestones.filter((m) => m.status !== "completed");
  const phase2Milestones = pendingMilestones.filter((m) => m.phaseId === 2);
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  const targetDate = new Date("2026-11-15");
  const today = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const navSections = [
    {
      title: "Core Operations",
      items: [
        { id: "mission-control", label: "Executive Dashboard", icon: LayoutDashboard, badge: "Live" },
        { id: "timeline", label: "Phased Roadmap", icon: Calendar, badge: pendingMilestones.length.toString() },
        { id: "housing", label: "Valencia Real Estate", icon: Home, badge: rentalListings.length.toString() },
        { id: "cargo", label: "Cargo Logistics", icon: Package, badge: `${packedBoxes}/${cargoBoxes.length}` },
      ],
    },
    {
      title: "Logistics & Compliance",
      items: [
        { id: "warsaw-handover", label: "Warsaw Handover", icon: Building2, badge: warsawItems.length.toString() },
        { id: "pet-transit", label: "Pet Air Dossier", icon: HeartHandshake, badge: "LOT" },
        { id: "road-trip", label: "Route A & DGT Tax", icon: Car, badge: "2,650km" },
        { id: "runway", label: "Runway & CapEx", icon: CreditCard, badge: `€${totalExpensesEur}` },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Executive Status Ribbon */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3 sticky top-0 z-40 shadow-lg">
        <div className="max-w-[1700px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left App Brand */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors"
              title="Toggle Sidebar"
            >
              {sidebarCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white tracking-tight">
                  Relocation Executive Suite
                </span>
                <span className="bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                  Warsaw ➔ Valencia
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Active Sprint: Phase 2 Cargo & Rentals • Target Date: 15 Nov 2026
              </p>
            </div>
          </div>

          {/* Center Telemetry Pills */}
          <div className="hidden xl:flex items-center gap-3 text-xs bg-slate-950/80 px-4 py-1.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-slate-400">Solvency DTI:</span>
              <span className="font-bold text-emerald-400">32% (Approved)</span>
            </div>
            <div className="w-[1px] h-4 bg-slate-800" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Warsaw Rent Net:</span>
              <span className="font-bold text-sky-400">€850/mo</span>
            </div>
            <div className="w-[1px] h-4 bg-slate-800" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">DGT Modelo 06:</span>
              <span className="font-bold text-purple-400">100% Tax Free</span>
            </div>
          </div>

          {/* Right Partner & Countdown */}
          <div className="flex items-center gap-4">
            <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
              {(["all", "Patryk", "Marlena", "Both"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => onSelectPartner(p)}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    selectedPartner === p
                      ? "bg-slate-800 text-white shadow-sm font-semibold text-indigo-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {p === "all" ? "All" : p}
                </button>
              ))}
            </div>

            <div className="text-right pl-3 border-l border-slate-800">
              <div className="text-[10px] uppercase font-bold text-slate-400">Countdown</div>
              <div className="text-sm font-black text-amber-400 font-mono">T-{diffDays} Days</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-[1700px] w-full mx-auto px-4 md:px-6 py-6 flex-1 flex gap-6 items-start">
        {/* Collapsible Executive Sidebar */}
        <aside
          className={`${
            sidebarCollapsed ? "w-16" : "w-64"
          } shrink-0 bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-6 sticky top-24 transition-all duration-300 shadow-xl`}
        >
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1.5">
              {!sidebarCollapsed && (
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-1">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? "justify-center p-3" : "justify-between px-3 py-2"
                    } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span>{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && item.badge && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Quick Exports */}
          {!sidebarCollapsed && (
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3">
                Calendar & Task Export
              </div>
              <div className="space-y-1">
                <a
                  href={`/api/export/calendar?partner=${selectedPartner}`}
                  download
                  className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold border border-slate-700/60 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                  Sync .ICS Calendar
                </a>
                <a
                  href={`/api/export/todoist?partner=${selectedPartner}`}
                  download
                  className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold border border-slate-700/60 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  Export Todoist CSV
                </a>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          {/* Breadcrumb Path & Phase Indicator */}
          <div className="flex items-center justify-between mb-5 bg-slate-900/60 border border-slate-800 px-4 py-2.5 rounded-xl text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="font-semibold text-slate-200">Relocation Command</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span>Phase 2: Cargo & Rentals (T-30)</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-indigo-400 font-bold uppercase">{activeTab}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-slate-400">Filtered for:</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-semibold border border-slate-700">
                {selectedPartner === "all" ? "Whole Family (All)" : selectedPartner}
              </span>
            </div>
          </div>

          {activeTab === "mission-control" && (
            <div className="space-y-6">
              {/* Top 4 KPI Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Phase Tasks</div>
                  <div className="text-2xl font-black text-amber-400 mt-1">{phase2Milestones.length} Tasks</div>
                  <div className="text-xs text-slate-400 mt-1">Patryk: {phase2Milestones.filter((m) => m.assignedTo === "Patryk").length} • Marlena: {phase2Milestones.filter((m) => m.assignedTo === "Marlena").length}</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Housing Pipeline</div>
                  <div className="text-2xl font-black text-white mt-1">{rentalListings.length} Listings</div>
                  <div className="text-xs text-emerald-400 mt-1">1 Offer In Preparation</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cargo Packed</div>
                  <div className="text-2xl font-black text-white mt-1">{packedBoxes} / {cargoBoxes.length} Boxes</div>
                  <div className="text-xs text-sky-400 mt-1">Trunk + Freight Ready</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Runway Committed</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">€{totalExpensesEur.toLocaleString()}</div>
                  <div className="text-xs text-slate-400 mt-1">Target Cap: €9,000</div>
                </div>
              </div>

              {/* Dossier Alert & Priority Tasks */}
              <DocumentExpiryTracker />
              <PriorityTasksTable milestones={milestones} selectedPartner={selectedPartner} />

              {/* Operations Breakdown Matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      <Home className="w-4 h-4 text-sky-400" />
                      <span>Housing Strategy</span>
                    </div>
                    <button onClick={() => setActiveTab("housing")} className="text-xs text-indigo-400 hover:underline">
                      Manage →
                    </button>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <p className="text-slate-400">
                      Focus: <strong className="text-slate-200">Ruzafa / Benimaclet</strong> for proximity to Metro & green parks.
                    </p>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                      Cap: 1m Fianza + Max 2m Garantía Adicional (Ley 12/2023)
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      <Package className="w-4 h-4 text-amber-400" />
                      <span>Cargo Logistics</span>
                    </div>
                    <button onClick={() => setActiveTab("cargo")} className="text-xs text-indigo-400 hover:underline">
                      Kanban →
                    </button>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <p className="text-slate-400">
                      Car Trunk: Fragile electronics & Pet carrier. DPD Freight: Wardrobe & books.
                    </p>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                      All courier freight labels printed with QR codes.
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      <Car className="w-4 h-4 text-purple-400" />
                      <span>Transit & DGT</span>
                    </div>
                    <button onClick={() => setActiveTab("road-trip")} className="text-xs text-indigo-400 hover:underline">
                      Details →
                    </button>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <p className="text-slate-400">
                      Route A: 2,650 km via Lyon & Costa Brava. AP-7 tolls in ES are 100% free (€0).
                    </p>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                      Modelo 06 Exemption valid within 60 days of Spanish NIE/Padron.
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
        </main>
      </div>
    </div>
  );
}
