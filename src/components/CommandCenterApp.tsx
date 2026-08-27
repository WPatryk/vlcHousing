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
import { HeaderHUD } from "./layout/HeaderHUD";
import { PhasedStepper } from "./timeline/PhasedStepper";
import { MissionControlWorkspace } from "./workspaces/MissionControlWorkspace";
import { HousingWorkspace } from "./workspaces/HousingWorkspace";
import { CargoWorkspace } from "./workspaces/CargoWorkspace";
import { TimelineWorkspace } from "./workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "./workspaces/PetTransitWorkspace";
import { RoadTripWorkspace } from "./workspaces/RoadTripWorkspace";
import { RunwayWorkspace } from "./workspaces/RunwayWorkspace";
import { WarsawHandoverWorkspace } from "./workspaces/WarsawHandoverWorkspace";
import {
  BarChart3,
  Home,
  Package,
  Calendar,
  HeartHandshake,
  Car,
  CreditCard,
  Building2,
  Download,
  FileSpreadsheet,
  Layers,
} from "lucide-react";

interface CommandCenterAppProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  expenses: RelocationExpense[];
  neighborhoods: Neighborhood[];
  warsawItems?: WarsawApartmentItem[];
}

export function CommandCenterApp({
  properties,
  cargoBoxes,
  milestones,
  petSteps,
  expenses,
  neighborhoods,
  warsawItems = [],
}: CommandCenterAppProps) {
  const [activeTab, setActiveTab] = useState<string>("mission-control");
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [activePhaseId, setActivePhaseId] = useState<number>(2); // Phase 2: Active

  const navItems = [
    {
      id: "mission-control",
      label: "Mission Control",
      icon: BarChart3,
      badge: "68%",
      badgeColor: "bg-indigo-950 text-indigo-300",
    },
    {
      id: "warsaw-handover",
      label: "Warsaw Handover",
      icon: Building2,
      badge: warsawItems.length.toString(),
      badgeColor: "bg-emerald-950 text-emerald-300",
    },
    {
      id: "housing",
      label: "Housing & Rentals",
      icon: Home,
      badge: properties.length.toString(),
      badgeColor: "bg-sky-950 text-sky-300",
    },
    {
      id: "cargo",
      label: "Cargo & Packing",
      icon: Package,
      badge: cargoBoxes.length.toString(),
      badgeColor: "bg-amber-950 text-amber-300",
    },
    {
      id: "timeline",
      label: "Relocation Timeline",
      icon: Calendar,
      badge: milestones.filter((m) => m.status !== "completed").length.toString(),
      badgeColor: "bg-purple-950 text-purple-300",
    },
    {
      id: "pet-transit",
      label: "Pet Transit Dossier",
      icon: HeartHandshake,
      badge: "LOT",
      badgeColor: "bg-pink-950 text-pink-300",
    },
    {
      id: "road-trip",
      label: "Road Trip & DGT Legal",
      icon: Car,
    },
    {
      id: "runway",
      label: "Runway & Budget",
      icon: CreditCard,
    },
  ];

  const icsExportUrl = `/api/export/calendar?partner=${selectedPartner}`;
  const todoistExportUrl = `/api/export/todoist?partner=${selectedPartner}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header HUD */}
      <HeaderHUD
        selectedPartner={selectedPartner}
        onSelectPartner={setSelectedPartner}
        targetMoveDateStr="2026-11-15"
      />

      {/* Main Container */}
      <main className="max-w-[1600px] w-full mx-auto p-4 md:p-6 flex-1">
        {/* Phased Journey Stepper */}
        <PhasedStepper
          activePhaseId={activePhaseId}
          onSelectPhase={(phaseId) => {
            setActivePhaseId(phaseId);
            setActiveTab("timeline");
          }}
        />

        {/* Unified Layout: Sidebar Navigation + Dynamic Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Left Modular Sidebar */}
          <aside className="bg-slate-850/90 border border-slate-700/80 rounded-xl p-4 sticky top-24 shadow-xl space-y-5">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
                Navigation Hub
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                          : "text-slate-300 hover:bg-slate-750 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-700/50 ${item.badgeColor || "bg-slate-900 text-slate-300"}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Integrations */}
            <div className="pt-3 border-t border-slate-700/80 space-y-2">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3">
                Quick Integrations
              </div>
              <div className="space-y-1.5">
                <a
                  href={icsExportUrl}
                  download
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-all shadow-sm cursor-pointer text-center"
                >
                  <Calendar className="w-3.5 h-3.5" /> Sync .ICS Calendar
                </a>
                <a
                  href={todoistExportUrl}
                  download
                  className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/80 text-xs font-semibold py-2 px-3 rounded-lg transition-all cursor-pointer text-center"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export Todoist CSV
                </a>
              </div>
            </div>
          </aside>

          {/* Dynamic Active Workspace Pane */}
          <div className="flex-1 min-w-0">
            {activeTab === "mission-control" && (
              <MissionControlWorkspace
                properties={properties}
                cargoBoxes={cargoBoxes}
                milestones={milestones}
                expenses={expenses}
                selectedPartner={selectedPartner}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === "warsaw-handover" && (
              <WarsawHandoverWorkspace
                warsawItems={warsawItems}
                selectedPartner={selectedPartner}
              />
            )}

            {activeTab === "housing" && (
              <HousingWorkspace
                properties={properties}
                selectedPartner={selectedPartner}
              />
            )}

            {activeTab === "cargo" && (
              <CargoWorkspace
                cargoBoxes={cargoBoxes}
                selectedPartner={selectedPartner}
              />
            )}

            {activeTab === "timeline" && (
              <TimelineWorkspace
                milestones={milestones}
                selectedPartner={selectedPartner}
              />
            )}

            {activeTab === "pet-transit" && (
              <PetTransitWorkspace
                petSteps={petSteps}
                selectedPartner={selectedPartner}
              />
            )}

            {activeTab === "road-trip" && (
              <RoadTripWorkspace selectedPartner={selectedPartner} />
            )}

            {activeTab === "runway" && (
              <RunwayWorkspace
                expenses={expenses}
                selectedPartner={selectedPartner}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
