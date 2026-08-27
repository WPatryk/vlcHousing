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
  const patrykTasks = pendingTasks.filter((m) => (m.assignedTo || "Both") === "Patryk").length;
  const marlenaTasks = pendingTasks.filter((m) => (m.assignedTo || "Both") === "Marlena").length;
  const bothTasks = pendingTasks.filter((m) => (m.assignedTo || "Both") === "Both").length;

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

  return (
    <div className="space-y-6">
      {/* HUD Overview Grid (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Focus */}
        <div
          onClick={() => onNavigateTab("timeline")}
          className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 cursor-pointer hover:border-indigo-500/60 transition-all shadow-md group"
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Active Focus (T-30)
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <div className="text-2xl font-extrabold text-orange-400 mt-2 mb-1">
            {pendingTasks.filter((m) => m.phaseId === 2).length} Priority Tasks
          </div>
          <div className="text-xs text-slate-300">
            {patrykTasks} for Patryk • {marlenaTasks} for Marlena • {bothTasks} Both
          </div>
        </div>

        {/* Card 2: Rental Candidates */}
        <div
          onClick={() => onNavigateTab("housing")}
          className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 cursor-pointer hover:border-indigo-500/60 transition-all shadow-md group"
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Rental Candidates
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <div className="text-2xl font-extrabold text-white mt-2 mb-1">
            {rentalListings.length} Listings
          </div>
          <div className="text-xs text-emerald-400">
            {visitedListings} Visited • {offerPending > 0 ? `${offerPending} Offer Pending` : "1 Offer In Prep"}
          </div>
        </div>

        {/* Card 3: Cargo Packed */}
        <div
          onClick={() => onNavigateTab("cargo")}
          className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 cursor-pointer hover:border-indigo-500/60 transition-all shadow-md group"
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Cargo Packed
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <div className="text-2xl font-extrabold text-white mt-2 mb-1">
            {packedBoxes} / {totalBoxes} Boxes
          </div>
          <div className="text-xs text-sky-400">
            Car Trunk: {Math.round(carTrunkWeight)}kg • Freight: {freightBoxesCount} Boxes
          </div>
        </div>

        {/* Card 4: Relocation Runway */}
        <div
          onClick={() => onNavigateTab("runway")}
          className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 cursor-pointer hover:border-indigo-500/60 transition-all shadow-md group"
        >
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Relocation Runway
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-2 mb-1">
            €{totalRunwaySpentOrCommitted.toLocaleString()} / €{totalTargetBudget.toLocaleString()}
          </div>
          <div className="text-xs text-slate-300">
            Deposits + Transit + Furniture Buffer
          </div>
        </div>
      </div>

      {/* Document Dossier & Expiry Tracker */}
      <DocumentExpiryTracker />

      {/* Top Active Phase Priority Tasks (T-30 Days) */}
      <PriorityTasksTable milestones={milestones} selectedPartner={selectedPartner} />

      {/* Quick Visual Workspaces Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Housing Snapshot */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Valencia Apartment Hunter</h3>
            </div>
            <button
              onClick={() => onNavigateTab("housing")}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
            >
              View All ➔
            </button>
          </div>
          <div className="space-y-3">
            {rentalListings.slice(0, 3).map((prop) => (
              <div
                key={prop.id}
                className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-3 text-xs"
              >
                <div className="flex justify-between items-start">
                  <strong className="text-slate-100">{prop.title}</strong>
                  <span className="text-sky-400 font-bold">€{prop.price}/mo</span>
                </div>
                <div className="flex justify-between items-center text-slate-400 mt-1 text-[11px]">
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
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-orange-400" />
              <h3 className="text-sm font-bold text-white">Cargo Packing Channels</h3>
            </div>
            <button
              onClick={() => onNavigateTab("cargo")}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
            >
              Kanban ➔
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-3">
              <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                🚗 Car Trunk
              </div>
              <div className="text-lg font-extrabold text-white mt-1">
                {carTrunkBoxes.length} Boxes
              </div>
              <div className="text-[11px] text-slate-400">
                Fragile gear & Dossier safe
              </div>
            </div>
            <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-3">
              <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                🚚 DPD Freight
              </div>
              <div className="text-lg font-extrabold text-white mt-1">
                {freightBoxesCount} Boxes
              </div>
              <div className="text-[11px] text-sky-400">
                Live tracking active
              </div>
            </div>
          </div>
          <div className="mt-3 bg-indigo-950/40 border border-indigo-800/50 rounded-lg p-2.5 text-[11px] text-indigo-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-400 flex-shrink-0" />
            <span>Document Safe & Pet Road Essentials packed in trunk!</span>
          </div>
        </div>

        {/* Road & Pet Quick Check */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Route A & Pet Compliance</h3>
            </div>
            <button
              onClick={() => onNavigateTab("road-trip")}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
            >
              Route ➔
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <span className="text-slate-300">Route A Distance (WAW ➔ VLC)</span>
              <strong className="text-white">2,650 km</strong>
            </div>
            <div className="flex justify-between items-center bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <span className="text-slate-300">EU Pet Passport & Rabies (21d)</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Valid
              </span>
            </div>
            <div className="flex justify-between items-center bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <span className="text-slate-300">DGT Modelo 06 Tax Exemption</span>
              <span className="text-emerald-400 font-bold">100% Exempt</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
