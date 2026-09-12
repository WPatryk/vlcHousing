"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Property,
  CargoBox,
  Milestone,
  PetTransitStep,
  RelocationExpense,
  Neighborhood,
  WarsawApartmentItem,
  TransitLog,
  TransitReceipt,
} from "@/db/schema";
import { HeaderHUD } from "./layout/HeaderHUD";
import { CommandPaletteModal } from "./layout/CommandPaletteModal";
import { SetupWizardModal } from "./wizard/SetupWizardModal";
import { SettingsModal } from "./wizard/SettingsModal";
import { RelocationProfileData, DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { MobileNav } from "./layout/MobileNav";
import { ToastContainer } from "./ui/ToastContainer";
import { MissionControlWorkspace } from "./workspaces/MissionControlWorkspace";
import { HousingWorkspace } from "./workspaces/HousingWorkspace";
import { WarsawHandoverWorkspace } from "./workspaces/WarsawHandoverWorkspace";
import { CargoWorkspace } from "./workspaces/CargoWorkspace";
import { TimelineWorkspace } from "./workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "./workspaces/PetTransitWorkspace";
import { RoadTripWorkspace } from "./workspaces/RoadTripWorkspace";
import { RunwayWorkspace } from "./workspaces/RunwayWorkspace";
import { ValenciaLandingWorkspace } from "./workspaces/ValenciaLandingWorkspace";
import {
  Compass,
  Home,
  Package,
  Building2,
  Calendar,
  HeartHandshake,
  Car,
  CreditCard,
  CheckCircle2,
  Clock,
  ChevronRight,
  Landmark,
} from "lucide-react";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface CommandCenterAppProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  expenses: RelocationExpense[];
  neighborhoods: Neighborhood[];
  warsawItems?: WarsawApartmentItem[];
  transitLogs?: TransitLog[];
  transitReceipts?: TransitReceipt[];
  initialProfile?: RelocationProfileData;
}

export function CommandCenterApp({
  properties = [],
  cargoBoxes = [],
  milestones = [],
  petSteps = [],
  expenses = [],
  neighborhoods = [],
  warsawItems = [],
  transitLogs = [],
  transitReceipts = [],
  initialProfile,
}: CommandCenterAppProps) {
  const [profile, setProfile] = useState<RelocationProfileData>(initialProfile || DEFAULT_RELOCATION_PROFILE);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(Boolean(initialProfile && !initialProfile.hasCompletedOnboarding));
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>("mission-control");
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [currency, setCurrency] = useState<"EUR" | "PLN">("EUR");
  const [activePhaseId, setActivePhaseId] = useState<number>(2);

  // Core Relocation Statistics
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter(
    (b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered"
  ).length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  // 9 Workspace Navigation Items
  const navTabs = useMemo(() => [
    { id: "mission-control", label: t.nav.missionControl, shortcut: "1", icon: Compass, count: null },
    { id: "housing", label: t.nav.housing, shortcut: "2", icon: Home, count: rentalListings.length },
    { id: "cargo", label: t.nav.cargo, shortcut: "3", icon: Package, count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "warsaw-handover", label: t.nav.warsawHandover, shortcut: "4", icon: Building2, count: warsawItems.length },
    { id: "timeline", label: t.nav.timeline, shortcut: "5", icon: Calendar, count: pendingTasks.length },
    { id: "pet-transit", label: t.nav.petTransit, shortcut: "6", icon: HeartHandshake, count: "LOT" },
    { id: "road-trip", label: t.nav.roadTrip, shortcut: "7", icon: Car, count: "2,650 km" },
    { id: "runway", label: t.nav.runway, shortcut: "8", icon: CreditCard, count: currency === "PLN" ? `${formatNumber(Math.round(totalExpensesEur * 4.3))} zł` : `€${formatNumber(totalExpensesEur)}` },
    { id: "valencia-landing", label: t.nav.valenciaLanding, shortcut: "9", icon: Landmark, count: "Phase 4" },
  ], [t, rentalListings.length, packedBoxes, cargoBoxes.length, warsawItems.length, pendingTasks.length, currency, totalExpensesEur]);

  // 4 Relocation Phases
  const phases = [
    { id: 1, tag: "01", name: t.phases.phase1, time: "T-90d", state: "done" },
    { id: 2, tag: "02", name: t.phases.phase2, time: "T-30d", state: "active" },
    { id: 3, tag: "03", name: t.phases.phase3, time: "T-0d", state: "pending" },
    { id: 4, tag: "04", name: t.phases.phase4, time: "Day 1-30", state: "pending" },
  ];

  // Search Index Dataset
  const searchData = useMemo(() => ({
    properties,
    cargoBoxes,
    milestones,
    warsawItems,
    petSteps,
    expenses,
  }), [properties, cargoBoxes, milestones, warsawItems, petSteps, expenses]);

  // Global Keyboard Shortcuts (Cmd+K / Ctrl+K, /, 1-9 and Alt+Arrows)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Global shortcut: Cmd+K / Ctrl+K
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement;
      const isInputFocused =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (isInputFocused) {
        return;
      }

      // Quick search trigger: '/'
      if (e.key === "/") {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
        return;
      }

      // Keys 1-9 workspace jumping
      const keyNum = parseInt(e.key, 10);
      if (!isNaN(keyNum) && keyNum >= 1 && keyNum <= navTabs.length && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setActiveTab(navTabs[keyNum - 1].id);
        return;
      }

      // Alt + Left / Right cycling
      if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const currentIndex = navTabs.findIndex((t) => t.id === activeTab);
        if (currentIndex !== -1) {
          const nextIndex =
            e.key === "ArrowRight"
              ? (currentIndex + 1) % navTabs.length
              : (currentIndex - 1 + navTabs.length) % navTabs.length;
          setActiveTab(navTabs[nextIndex].id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, navTabs]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans selection:bg-amber-200 selection:text-stone-900">
      {/* Master Top Command HUD */}
      <HeaderHUD
        selectedPartner={selectedPartner}
        onSelectPartner={setSelectedPartner}
        currency={currency}
        onCurrencyChange={setCurrency}
        profile={profile}
        onProfileSaved={(updated) => setProfile(updated)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSearch={() => setIsCommandPaletteOpen(true)}
      />

      {/* Main Command Center Container */}
      <main className="max-w-[1680px] mx-auto px-3 sm:px-8 py-4 sm:py-6 pb-24 lg:pb-12 space-y-5 sm:space-y-6">
        {!profile.setupCoreCompleted && (
          <section className="bg-amber-50 border border-amber-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-serif font-bold text-stone-900">Initialize project</h1>
              <p className="text-sm text-stone-700">Add the route and move date to start. Household, housing, logistics, and companion animals remain optional.</p>
            </div>
            <button onClick={() => setIsWizardOpen(true)} className="min-h-[44px] px-4 rounded-xl bg-terracotta-600 text-white text-sm font-semibold">Initialize project</button>
          </section>
        )}
        <section className="bg-white border border-stone-200 rounded-2xl px-4 py-3 text-xs text-stone-600 flex flex-wrap gap-x-5 gap-y-2">
          <span>Route &amp; move date: {profile.setupCoreCompleted ? "complete" : "incomplete"}</span>
          <span>Household &amp; housing: incomplete</span>
          <span>Logistics: incomplete</span>
          <span>Companion animals: incomplete</span>
          {profile.setupLastUpdatedBy && profile.setupLastUpdatedAt && <span>Shared setup last changed by {profile.setupLastUpdatedBy} on {new Date(profile.setupLastUpdatedAt).toLocaleString()}</span>}
        </section>
        {/* Phase Stepper & Horizontal Workspace Bar (Desktop/Tablet) */}
        <section
          aria-label="Relocation Phases and Workspaces"
          className="bg-white border border-stone-200/90 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4"
        >
          {/* Top Phase Stepper */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/70">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-terracotta-500 animate-pulse" />
              <span className="text-xs font-serif font-bold text-stone-800 uppercase tracking-widest">
                {t.phases.flightPlan}
              </span>
            </div>

            {/* Stepper Steps */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
              {phases.map((phase) => {
                const isActive = phase.id === activePhaseId;
                const isDone = phase.state === "done";

                return (
                  <button
                    key={phase.id}
                    onClick={() => setActivePhaseId(phase.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 min-h-[40px] sm:min-h-[38px] rounded-full text-xs transition-all cursor-pointer border ${
                      isActive
                        ? "bg-amber-100/90 border-amber-300 text-terracotta-800 font-semibold shadow-xs"
                        : isDone
                        ? "bg-sage-50 border-sage-200 text-sage-800 font-medium"
                        : "bg-stone-50 border-stone-200 text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold opacity-75">
                      {phase.tag}
                    </span>
                    <span className="font-medium">{phase.name}</span>
                    <span className="text-[10px] font-mono opacity-80 ml-auto sm:ml-0">
                      {phase.time}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horizontal Desktop Workspaces Tabs */}
          <div
            role="tablist"
            aria-label="Workspaces"
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer border ${
                    isActive
                      ? "bg-stone-900 text-white border-stone-900 shadow-md font-semibold"
                      : "bg-stone-100/80 border-stone-200 text-stone-600 hover:bg-stone-200/80 hover:text-stone-900"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-amber-400" : "text-stone-500"}`} />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count !== null && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-amber-100/80 text-amber-900 border border-amber-200/60"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  <span
                    className={`hidden xl:inline-block text-[9px] font-mono px-1 rounded ${
                      isActive ? "text-amber-300" : "text-stone-400"
                    }`}
                  >
                    [{tab.shortcut}]
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Workspace View Rendering */}
        <section aria-label="Active Workspace" className="transition-opacity duration-200">
          {activeTab === "mission-control" && (
            <MissionControlWorkspace
              properties={properties}
              cargoBoxes={cargoBoxes}
              milestones={milestones}
              expenses={expenses}
              warsawItems={warsawItems}
              petSteps={petSteps}
              currency={currency}
              selectedPartner={selectedPartner}
              activePhaseId={activePhaseId}
              profile={profile}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "housing" && (
            <HousingWorkspace
              properties={properties}
              selectedPartner={selectedPartner}
              profile={profile}
            />
          )}

          {activeTab === "warsaw-handover" && (
            <WarsawHandoverWorkspace
              warsawItems={warsawItems}
              selectedPartner={selectedPartner}
            />
          )}

          {activeTab === "cargo" && (
            <CargoWorkspace
              cargoBoxes={cargoBoxes}
              selectedPartner={selectedPartner}
              profile={profile}
            />
          )}

          {activeTab === "timeline" && (
            <TimelineWorkspace
              milestones={milestones}
              selectedPartner={selectedPartner}
              activePhaseId={activePhaseId}
            />
          )}

          {activeTab === "pet-transit" && (
            <PetTransitWorkspace
              petSteps={petSteps}
              selectedPartner={selectedPartner}
              profile={profile}
            />
          )}

          {activeTab === "road-trip" && (
            <RoadTripWorkspace
              selectedPartner={selectedPartner}
              transitLogs={transitLogs}
              transitReceipts={transitReceipts}
            />
          )}

          {activeTab === "runway" && (
            <RunwayWorkspace
              expenses={expenses}
              selectedPartner={selectedPartner}
            />
          )}

          {activeTab === "valencia-landing" && (
            <ValenciaLandingWorkspace
              selectedPartner={selectedPartner}
            />
          )}
        </section>
      </main>

      {/* Global Command Palette & Universal Search Modal */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        data={searchData}
        activePartner={selectedPartner}
        onSelectPartner={setSelectedPartner}
        onNavigateTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Persistent Relocation Profile Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        profile={profile}
        onProfileSaved={(updated) => setProfile(updated)}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Onboarding Setup Wizard Modal (First-Run) */}
      <SetupWizardModal
        isOpen={isWizardOpen}
        initialProfile={profile}
        onProfileSaved={(updated) => {
          setProfile(updated);
          setIsWizardOpen(false);
        }}
        onClose={() => setIsWizardOpen(false)}
      />

      {/* Mobile Fixed Bottom Navigation Bar & Drawer */}
      <ToastContainer />

      {/* Mobile Fixed Bottom Navigation Bar & Drawer */}
      <MobileNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        partner={selectedPartner}
        counts={{
          housing: rentalListings.length,
          cargo: `${packedBoxes}/${cargoBoxes.length}`,
          warsaw: warsawItems.length,
          timeline: pendingTasks.length,
          runway: `€${totalExpensesEur}`,
        }}
      />
    </div>
  );
}
