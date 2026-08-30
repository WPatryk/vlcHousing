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
  Compass,
  Calendar,
  Home,
  Package,
  CreditCard,
  Building2,
  HeartHandshake,
  Car,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Plane,
  Coins,
  MapPin,
  FileSpreadsheet,
  Download,
  Users,
  User,
  Zap,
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

export function VariantB_ModernBento({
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

  // Statistics
  const completedMilestones = milestones.filter((m) => m.status === "completed").length;
  const totalMilestones = milestones.length || 1;
  const overallProgressPercent = Math.round((completedMilestones / totalMilestones) * 100);

  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const phase2Tasks = pendingTasks.filter((m) => m.phaseId === 2);
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);
  const targetBudgetEur = 9000;
  const budgetPercent = Math.min(100, Math.round((totalExpensesEur / targetBudgetEur) * 100));

  // Countdown
  const targetDate = new Date("2026-11-15");
  const today = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const navTabs = [
    { id: "mission-control", label: "Mission Hub", icon: Compass, glow: "from-indigo-500/20 to-purple-500/20" },
    { id: "housing", label: "Valencia Housing", icon: Home, count: rentalListings.length },
    { id: "cargo", label: "Cargo Logistics", icon: Package, count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "warsaw-handover", label: "Warsaw Handover", icon: Building2, count: warsawItems.length },
    { id: "timeline", label: "Phased Roadmap", icon: Calendar, count: pendingTasks.length },
    { id: "pet-transit", label: "Pet Air & Dossier", icon: HeartHandshake, count: "LOT" },
    { id: "road-trip", label: "Route A Transit", icon: Car, count: "2,650 km" },
    { id: "runway", label: "Runway & Budget", icon: CreditCard, count: `€${totalExpensesEur}` },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 relative overflow-hidden font-sans">
      {/* Background Ambient Glow Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-10 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Bento Header Card */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-5">
        <header className="rounded-3xl bg-slate-900/60 border border-white/10 backdrop-blur-2xl p-5 shadow-2xl">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
            {/* Title & Tagline */}
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white font-black text-xl">
                ✈
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-white">
                    Warsaw ➔ Valencia Relocation Matrix
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300">
                    Bento Edition
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dual-Mode Housing, Multi-Partner Freight & Legal Compliance
                </p>
              </div>
            </div>

            {/* Middle Countdown & Progress Dial */}
            <div className="flex items-center gap-6 bg-slate-950/50 px-5 py-2.5 rounded-2xl border border-white/5">
              <div className="text-center">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Countdown</div>
                <div className="text-lg font-black text-orange-400">T-{diffDays} Days</div>
              </div>
              <div className="w-[1px] h-8 bg-slate-800" />
              <div className="text-center">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Journey Progress</div>
                <div className="text-lg font-black text-indigo-400">{overallProgressPercent}% Ready</div>
              </div>
            </div>

            {/* Right Partner & Export Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center bg-slate-950/60 p-1 rounded-xl border border-white/10">
                {(["all", "Patryk", "Marlena", "Both"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => onSelectPartner(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedPartner === p
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {p === "all" ? "All" : p}
                  </button>
                ))}
              </div>

              <a
                href={`/api/export/calendar?partner=${selectedPartner}`}
                download
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-white/10 shadow-sm transition-all"
              >
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                .ICS
              </a>
            </div>
          </div>
        </header>
      </div>

      {/* Main Workspace Layout */}
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Modern Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? "bg-slate-800/90 text-white border-indigo-500/60 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/40"
                    : "bg-slate-900/40 text-slate-400 hover:text-slate-200 border-white/5 hover:bg-slate-800/40"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                <span>{tab.label}</span>
                {tab.count && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-950/80 border border-white/10 text-slate-300">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* View Switcher */}
        {activeTab === "mission-control" && (
          <div className="space-y-6">
            {/* Bento Grid Architecture */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Bento Card 1: Phase 2 Active Focus (Span 7) */}
              <div
                onClick={() => setActiveTab("timeline")}
                className="md:col-span-7 rounded-3xl bg-gradient-to-br from-slate-900/80 via-slate-900/50 to-indigo-950/30 border border-white/10 p-6 backdrop-blur-xl hover:border-indigo-500/50 transition-all shadow-xl cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-400 animate-pulse" />
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Phase 2 Sprint</span>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <div className="mt-3">
                    <h2 className="text-3xl font-black text-white tracking-tight">
                      {phase2Tasks.length} Priority Tasks In Progress
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      T-30 Days: Cargo Packing, Spanish Dossier Verification & Landlord Contacting
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 flex flex-wrap items-center gap-3">
                  <span className="text-xs px-3 py-1 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 font-semibold">
                    👤 Patryk: {phase2Tasks.filter((t) => t.assignedTo === "Patryk").length} tasks
                  </span>
                  <span className="text-xs px-3 py-1 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-300 font-semibold">
                    👤 Marlena: {phase2Tasks.filter((t) => t.assignedTo === "Marlena").length} tasks
                  </span>
                  <span className="text-xs px-3 py-1 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300 font-semibold">
                    👥 Both: {phase2Tasks.filter((t) => t.assignedTo === "Both").length} tasks
                  </span>
                </div>
              </div>

              {/* Bento Card 2: Runway & Budget Gauge (Span 5) */}
              <div
                onClick={() => setActiveTab("runway")}
                className="md:col-span-5 rounded-3xl bg-slate-900/60 border border-white/10 p-6 backdrop-blur-xl hover:border-emerald-500/50 transition-all shadow-xl cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Relocation Runway</span>
                    <Coins className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-black text-emerald-400">
                      €{totalExpensesEur.toLocaleString()}
                      <span className="text-sm font-medium text-slate-400"> / €{targetBudgetEur.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2.5 mt-3 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all"
                        style={{ width: `${budgetPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-xs text-slate-400 flex justify-between">
                  <span>Deposits & Transit buffer</span>
                  <span className="text-emerald-400 font-semibold">{budgetPercent}% Allocated</span>
                </div>
              </div>

              {/* Bento Card 3: Housing Hunter (Span 4) */}
              <div
                onClick={() => setActiveTab("housing")}
                className="md:col-span-4 rounded-3xl bg-slate-900/60 border border-white/10 p-5 backdrop-blur-xl hover:border-sky-500/50 transition-all shadow-xl cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-bold text-white">Valencia Housing</h3>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 transition-colors" />
                </div>
                <div className="text-2xl font-black text-white">{rentalListings.length} Listings</div>
                <p className="text-xs text-slate-400 mt-1">Ruzafa, Benimaclet, El Carmen & Cabanyal</p>
                <div className="mt-4 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-emerald-300 font-medium">
                  ✓ LAU 0€ Tenant Agency Fee Enforced
                </div>
              </div>

              {/* Bento Card 4: Cargo & Packing Matrix (Span 4) */}
              <div
                onClick={() => setActiveTab("cargo")}
                className="md:col-span-4 rounded-3xl bg-slate-900/60 border border-white/10 p-5 backdrop-blur-xl hover:border-amber-500/50 transition-all shadow-xl cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-bold text-white">Cargo Logistics</h3>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
                </div>
                <div className="text-2xl font-black text-white">{packedBoxes} / {cargoBoxes.length} Packed</div>
                <p className="text-xs text-slate-400 mt-1">Car Trunk (Electronics/Pet) & DPD Freight</p>
                <div className="mt-4 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-indigo-300 font-medium">
                  📦 QR Labeling & Color-Coded Room Tags
                </div>
              </div>

              {/* Bento Card 5: Road & Pet Transit (Span 4) */}
              <div
                onClick={() => setActiveTab("road-trip")}
                className="md:col-span-4 rounded-3xl bg-slate-900/60 border border-white/10 p-5 backdrop-blur-xl hover:border-purple-500/50 transition-all shadow-xl cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Car className="w-4 h-4 text-purple-400" />
                    <h3 className="text-sm font-bold text-white">Road & Pet Compliance</h3>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 transition-colors" />
                </div>
                <div className="text-2xl font-black text-white">2,650 km Route A</div>
                <p className="text-xs text-slate-400 mt-1">PL A2 ➔ DE ➔ FR A36 ➔ ES AP-7 (€0 toll)</p>
                <div className="mt-4 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-emerald-300 font-medium">
                  🐾 LOT Cabin Pet & DGT Modelo 06 100% Tax Free
                </div>
              </div>
            </div>

            {/* Dossier Alert & Priority Tasks */}
            <DocumentExpiryTracker />
            <PriorityTasksTable milestones={milestones} selectedPartner={selectedPartner} />
          </div>
        )}

        {/* Specialized Workspaces */}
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
  );
}
