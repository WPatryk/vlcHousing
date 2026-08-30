"use client";

import React from "react";
import { Property, CargoBox, Milestone, RelocationExpense } from "@/db/schema";
import { PriorityTasksTable } from "../timeline/PriorityTasksTable";
import { DocumentExpiryTracker } from "../timeline/DocumentExpiryTracker";
import {
  Home,
  Package,
  Calendar,
  CreditCard,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  Plane,
  Car,
  Sparkles,
  Coins,
  Compass,
} from "lucide-react";

interface MissionControlWorkspaceProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  expenses: RelocationExpense[];
  selectedPartner: string;
  onNavigateTab: (tab: string) => void;
}

export function MissionControlWorkspace({
  properties,
  cargoBoxes,
  milestones,
  expenses,
  selectedPartner,
  onNavigateTab,
}: MissionControlWorkspaceProps) {
  // Statistics
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const phase2Tasks = pendingTasks.filter((m) => m.phaseId === 2);
  const patrykTasks = phase2Tasks.filter((m) => (m.assignedTo || "Both") === "Patryk").length;
  const marlenaTasks = phase2Tasks.filter((m) => (m.assignedTo || "Both") === "Marlena").length;
  const bothTasks = phase2Tasks.filter((m) => (m.assignedTo || "Both") === "Both").length;

  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const visitedListings = rentalListings.filter((p) => p.status === "visited").length;
  const offerPending = rentalListings.filter((p) => p.status === "applied" || p.status === "accepted").length;

  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalBoxes = cargoBoxes.length;
  const carTrunkBoxes = cargoBoxes.filter((b) => b.channel === "Car Trunk");
  const carTrunkWeight = carTrunkBoxes.reduce((acc, b) => acc + (b.weightKg || 0), 0);
  const freightBoxesCount = cargoBoxes.filter((b) => b.channel === "Courier Freight").length;

  const totalRunwaySpentOrCommitted = expenses.reduce((acc, e) => acc + e.amountEur, 0);
  const totalTargetBudget = 9000;
  const budgetProgressPercent = Math.min(100, Math.round((totalRunwaySpentOrCommitted / totalTargetBudget) * 100));

  return (
    <div className="space-y-6">
      {/* Primary Bento Hero Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Phase 2 Sprint */}
        <div
          onClick={() => onNavigateTab("timeline")}
          className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 cursor-pointer hover:border-valencia-500/50 hover:shadow-glow transition-all backdrop-blur-xl group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-valencia-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-valencia-400 animate-pulse" />
                Active Focus (T-30)
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-valencia-400 transition-colors" />
            </div>
            <div className="text-2xl font-black font-mono text-white mt-3 mb-1 tracking-tight">
              {phase2Tasks.length} Priority Tasks
            </div>
          </div>
          <div className="text-xs text-slate-400 pt-3 border-t border-white/5">
            <span className="text-mediterranean-300 font-semibold">{patrykTasks} Patryk</span> •{" "}
            <span className="text-pink-300 font-semibold">{marlenaTasks} Marlena</span> •{" "}
            <span className="text-valencia-300 font-semibold">{bothTasks} Both</span>
          </div>
        </div>

        {/* Card 2: Valencia Rental Pipeline */}
        <div
          onClick={() => onNavigateTab("housing")}
          className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 cursor-pointer hover:border-mediterranean-500/50 hover:shadow-glow-azure transition-all backdrop-blur-xl group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-mediterranean-400 uppercase tracking-wider font-mono">
                Rental Pipeline
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-mediterranean-400 transition-colors" />
            </div>
            <div className="text-2xl font-black font-mono text-white mt-3 mb-1 tracking-tight">
              {rentalListings.length} Listings
            </div>
          </div>
          <div className="text-xs text-emerald-400 pt-3 border-t border-white/5 font-medium">
            {visitedListings} Visited • {offerPending > 0 ? `${offerPending} Offer Pending` : "1 Preferred Option"}
          </div>
        </div>

        {/* Card 3: Cargo Packing Matrix */}
        <div
          onClick={() => onNavigateTab("cargo")}
          className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 cursor-pointer hover:border-amber-500/50 transition-all backdrop-blur-xl group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono">
                Cargo Channels
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
            </div>
            <div className="text-2xl font-black font-mono text-white mt-3 mb-1 tracking-tight">
              {packedBoxes} / {totalBoxes} Boxes
            </div>
          </div>
          <div className="text-xs text-slate-400 pt-3 border-t border-white/5 font-mono">
            Trunk: {Math.round(carTrunkWeight)}kg • Freight: {freightBoxesCount} Boxes
          </div>
        </div>

        {/* Card 4: Relocation Runway */}
        <div
          onClick={() => onNavigateTab("runway")}
          className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 cursor-pointer hover:border-emerald-500/50 transition-all backdrop-blur-xl group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono">
                Runway Committed
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400 mt-3 mb-1 tracking-tight">
              €{totalRunwaySpentOrCommitted.toLocaleString()}
            </div>
          </div>
          <div className="text-xs text-slate-400 pt-3 border-t border-white/5 flex justify-between items-center">
            <span>Target: €{totalTargetBudget.toLocaleString()}</span>
            <span className="text-emerald-400 font-mono font-semibold">{budgetProgressPercent}%</span>
          </div>
        </div>
      </div>

      {/* Document Expiry Tracker */}
      <DocumentExpiryTracker />

      {/* Top Active Phase Priority Tasks (T-30 Days) */}
      <PriorityTasksTable milestones={milestones} selectedPartner={selectedPartner} />

      {/* Quick Visual Workspaces Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Housing Snapshot */}
        <div className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 shadow-lg backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-mediterranean-500/10 border border-mediterranean-500/20 text-mediterranean-400">
                <Home className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Valencia Apartment Hunter</h3>
            </div>
            <button
              onClick={() => onNavigateTab("housing")}
              className="text-xs text-valencia-400 hover:text-valencia-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              Shortlist ➔
            </button>
          </div>
          <div className="space-y-2.5">
            {rentalListings.slice(0, 3).map((prop) => (
              <div
                key={prop.id}
                className="bg-oceanic-950/70 border border-white/[0.06] rounded-2xl p-3 text-xs hover:border-white/10 transition-all"
              >
                <div className="flex justify-between items-start">
                  <strong className="text-slate-100 font-semibold">{prop.title}</strong>
                  <span className="text-valencia-400 font-bold font-mono">€{prop.price}/mo</span>
                </div>
                <div className="flex justify-between items-center text-slate-400 mt-1.5 text-[11px] font-mono">
                  <span>{prop.neighborhood}</span>
                  <span className="text-emerald-400 font-medium">
                    Max Deposit: €{prop.price * (prop.depositMonths || 1) + prop.price * (prop.additionalGuaranteeMonths || 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cargo Multi-Channel Snapshot */}
        <div className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 shadow-lg backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Package className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Cargo Packing Channels</h3>
            </div>
            <button
              onClick={() => onNavigateTab("cargo")}
              className="text-xs text-valencia-400 hover:text-valencia-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              Kanban ➔
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-oceanic-950/70 border border-white/[0.06] rounded-2xl p-3">
              <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                🚗 Car Trunk
              </div>
              <div className="text-lg font-black text-white mt-1 font-mono">
                {carTrunkBoxes.length} Boxes
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Fragile & Safe Dossier
              </div>
            </div>
            <div className="bg-oceanic-950/70 border border-white/[0.06] rounded-2xl p-3">
              <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                🚚 DPD Freight
              </div>
              <div className="text-lg font-black text-white mt-1 font-mono">
                {freightBoxesCount} Boxes
              </div>
              <div className="text-[11px] text-mediterranean-400 mt-0.5">
                Courier Tracking
              </div>
            </div>
          </div>
          <div className="mt-3 bg-valencia-500/10 border border-valencia-500/20 rounded-2xl p-2.5 text-[11px] text-valencia-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-valencia-400 shrink-0" />
            <span>Document Safe & Pet Road Essentials packed in car trunk!</span>
          </div>
        </div>

        {/* Road & Pet Quick Check */}
        <div className="bg-oceanic-900/80 border border-white/[0.08] rounded-3xl p-5 shadow-lg backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Car className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Route A & Pet Compliance</h3>
            </div>
            <button
              onClick={() => onNavigateTab("road-trip")}
              className="text-xs text-valencia-400 hover:text-valencia-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              Route ➔
            </button>
          </div>
          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between items-center bg-oceanic-950/70 p-2.5 rounded-2xl border border-white/[0.06]">
              <span className="text-slate-300 font-sans">Route A Distance (WAW ➔ VLC)</span>
              <strong className="text-white font-bold">2,650 km</strong>
            </div>
            <div className="flex justify-between items-center bg-oceanic-950/70 p-2.5 rounded-2xl border border-white/[0.06]">
              <span className="text-slate-300 font-sans">EU Pet Passport & Rabies (21d)</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
              </span>
            </div>
            <div className="flex justify-between items-center bg-oceanic-950/70 p-2.5 rounded-2xl border border-white/[0.06]">
              <span className="text-slate-300 font-sans">DGT Modelo 06 Tax Exemption</span>
              <span className="text-valencia-400 font-bold">100% Exempt</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
