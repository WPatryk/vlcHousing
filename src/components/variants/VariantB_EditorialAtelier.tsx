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
  Home,
  Building2,
  Car,
  Check,
  ArrowRight,
  Clock,
  Coins,
  Package,
} from "lucide-react";

// Curated high-res Mediterranean architectural photography
const VALENCIA_PHOTOS = [
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80", // Sunlit Spanish terrace
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80", // Timber beam penthouse
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80", // Turia gardens apartment
];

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

export function VariantB_EditorialAtelier({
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
  const [activeTab, setActiveTab] = useState<string>("overview");

  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter((b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered").length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  const targetDate = new Date("2026-11-15");
  const today = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const navItems = [
    { id: "overview", label: "Editorial Overview" },
    { id: "housing", label: "Valencia Residences", count: rentalListings.length },
    { id: "warsaw-handover", label: "Warsaw Handover", count: warsawItems.length },
    { id: "cargo", label: "Cargo Logistics", count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "timeline", label: "Relocation Journey", count: pendingTasks.length },
    { id: "pet-transit", label: "Pet Air Dossier" },
    { id: "road-trip", label: "Route A Transit" },
    { id: "runway", label: "Financial Runway" },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans selection:bg-amber-200">
      {/* Top Editorial Masthead */}
      <header className="border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-md sticky top-0 z-40 px-6 sm:px-12 py-4">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-stone-900 text-amber-50 flex items-center justify-center font-serif text-xl font-bold shadow-md">
              V
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900">
                  VALENCIA ATELIER
                </h1>
                <span className="text-[10px] uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-100/70 text-amber-900 border border-amber-200/60 font-mono font-semibold">
                  Vol. 02 • Active Sprint
                </span>
              </div>
              <p className="text-xs text-stone-500 font-serif italic">
                Warsaw ➔ Valencia Relocation & Architectural Living
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-1 bg-stone-200/60 p-1 rounded-full text-xs font-medium">
              {(["all", "Patryk", "Marlena", "Both"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => onSelectPartner(p)}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                    selectedPartner === p
                      ? "bg-stone-900 text-white shadow-sm font-semibold"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {p === "all" ? "Whole Family" : p}
                </button>
              ))}
            </div>

            <div className="text-right pl-4 border-l border-stone-300 font-mono text-xs">
              <div className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Target Arrival</div>
              <div className="font-bold text-amber-900 text-sm font-serif">15 Nov 2026 • T-{diffDays}d</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-[1600px] mx-auto px-6 sm:px-12 py-8 space-y-10">
        {/* Navigation Ribbon */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-stone-200 scrollbar-none">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-4 py-2 text-xs font-medium transition-all cursor-pointer whitespace-nowrap rounded-xl flex items-center gap-2 ${
                  isActive
                    ? "bg-stone-900 text-white shadow-md font-semibold"
                    : "text-stone-600 hover:text-stone-900 hover:bg-stone-200/50"
                }`}
              >
                <span>{item.label}</span>
                {item.count && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                      isActive ? "bg-stone-800 text-stone-200" : "bg-stone-200 text-stone-700 font-semibold"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "overview" && (
          <div className="space-y-12">
            {/* Hero Editorial Statement */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-stone-200/80 shadow-[0_4px_25px_-4px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <span className="text-[11px] uppercase tracking-widest font-mono text-amber-800 font-bold">
                  Phase 02 • T-30 Days Active Sprint
                </span>
                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight leading-tight">
                  Curating Your Valencia Landing
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed font-serif">
                  Coordinating leases in Ruzafa and Benimaclet with verified €0 tenant fees, organizing multi-channel cargo from Warsaw, and preparing official EU pet transit health certificates.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 shrink-0">
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-stone-200 shadow-sm text-center min-w-[150px]">
                  <div className="text-[10px] uppercase font-mono text-stone-400 font-bold tracking-wider">Runway Committed</div>
                  <div className="text-3xl font-serif font-bold text-stone-900 mt-1">€{totalExpensesEur.toLocaleString()}</div>
                  <div className="text-[11px] text-emerald-700 mt-1 font-semibold">32% DTI Solvent</div>
                </div>
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-stone-200 shadow-sm text-center min-w-[150px]">
                  <div className="text-[10px] uppercase font-mono text-stone-400 font-bold tracking-wider">Cargo Matrix</div>
                  <div className="text-3xl font-serif font-bold text-stone-900 mt-1">{packedBoxes} / {cargoBoxes.length}</div>
                  <div className="text-[11px] text-amber-800 mt-1 font-semibold">Boxes Packed</div>
                </div>
              </div>
            </div>

            {/* Featured Valencia Residences (Large Architectural Cards) */}
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-serif font-bold text-stone-900">Featured Valencia Residences</h3>
                  <p className="text-xs text-stone-500 font-serif">Curated rental candidates under Spanish Ley 12/2023 0€ tenant agency fees</p>
                </div>
                <button
                  onClick={() => setActiveTab("housing")}
                  className="text-xs font-semibold text-stone-900 hover:text-amber-800 flex items-center gap-1.5 cursor-pointer"
                >
                  View All Residences <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {rentalListings.slice(0, 3).map((prop, idx) => (
                  <div
                    key={prop.id}
                    className="bg-white rounded-3xl border border-stone-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group flex flex-col justify-between"
                  >
                    <div>
                      {/* Real Architectural Image */}
                      <div className="h-52 bg-stone-200 relative overflow-hidden">
                        <img
                          src={VALENCIA_PHOTOS[idx % VALENCIA_PHOTOS.length]}
                          alt={prop.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-stone-950/20 to-transparent" />
                        
                        <div className="absolute top-3.5 left-3.5 z-20">
                          <span className="text-[10px] uppercase font-mono px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-stone-900 font-bold shadow-sm">
                            {prop.neighborhood}
                          </span>
                        </div>

                        <div className="absolute bottom-3.5 left-3.5 right-3.5 z-20 flex justify-between items-end text-white">
                          <span className="text-xs px-2 py-0.5 rounded bg-emerald-600/90 text-white font-medium capitalize font-mono">
                            {prop.status}
                          </span>
                          <div className="text-xl font-serif font-bold text-amber-200">€{prop.price}<span className="text-xs font-sans text-white/80 font-normal">/mo</span></div>
                        </div>
                      </div>

                      <div className="p-6 space-y-2.5">
                        <h4 className="font-serif font-bold text-stone-900 text-lg group-hover:text-amber-800 transition-colors">
                          {prop.title}
                        </h4>
                        <p className="text-xs text-stone-500 leading-relaxed line-clamp-2 font-serif">
                          {prop.description || "Spacious apartment with natural Mediterranean sunlight, terrace, and fast transit access to Turia park."}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-3 border-t border-stone-100 flex justify-between items-center text-xs text-stone-600 font-mono">
                      <span>Deposit: €{prop.price * (prop.depositMonths || 1)}</span>
                      <span className="text-amber-800 font-semibold cursor-pointer group-hover:underline">
                        Details →
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Split Section: Warsaw Handover & Transit Compliance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Warsaw Apartment Handover Checklist */}
              <div className="bg-white rounded-3xl p-7 border border-stone-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-5 h-5 text-stone-800" />
                    <h3 className="font-serif font-bold text-stone-900 text-lg">Warsaw Handover Protocol</h3>
                  </div>
                  <button
                    onClick={() => setActiveTab("warsaw-handover")}
                    className="text-xs font-semibold text-stone-700 hover:text-amber-800"
                  >
                    Manage Inventory →
                  </button>
                </div>
                <p className="text-xs text-stone-500 font-serif">
                  Official Polish tenant protocol checklist for retained furniture and utility meter readings.
                </p>
                <div className="space-y-2 text-xs">
                  {warsawItems.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">
                          ✓
                        </div>
                        <span className="font-medium text-stone-800">{item.itemName}</span>
                      </div>
                      <span className="text-stone-500 font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-stone-200">
                        {item.room}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transit & Compliance */}
              <div className="bg-white rounded-3xl p-7 border border-stone-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2.5">
                    <Car className="w-5 h-5 text-stone-800" />
                    <h3 className="font-serif font-bold text-stone-900 text-lg">Route A & Pet Compliance</h3>
                  </div>
                  <button
                    onClick={() => setActiveTab("road-trip")}
                    className="text-xs font-semibold text-stone-700 hover:text-amber-800"
                  >
                    View Route →
                  </button>
                </div>
                <div className="space-y-3 text-xs font-serif">
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70 flex justify-between items-center">
                    <span className="text-stone-700">Warsaw ➔ Valencia Road Distance</span>
                    <strong className="text-stone-900 font-mono text-sm">2,650 km</strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70 flex justify-between items-center">
                    <span className="text-stone-700">EU Pet Passport & Rabies (21d)</span>
                    <span className="text-emerald-800 font-semibold font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      ✓ Validated
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70 flex justify-between items-center">
                    <span className="text-stone-700">DGT Spanish Car Tax Exemption (Modelo 06)</span>
                    <span className="text-amber-900 font-semibold font-mono bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      100% Tax Free
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Workspace Switcher */}
        {activeTab !== "overview" && (
          <div className="bg-white rounded-3xl p-8 border border-stone-200 shadow-xl">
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
