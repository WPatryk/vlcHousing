"use client";

import { TripVersionContext } from "./transit/TripWriteFeedback";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { composeRoute, kmFromStart } from "@/lib/routes/route_catalog";
import { TripCostContext, type TripCostSettings } from "@/lib/TripCostContext";
import { upgradeTripConnectionAction } from "@/app/actions";
import { CHECKIN_QUEUE_KEY, parseCheckinQueue } from "@/lib/pwa/checkin_queue";
import { showToast } from "@/lib/ui/toast_store";
import { useRouter } from "next/navigation";

import { TripAnchorContext } from "@/lib/TripAnchorContext";
import { OfflineStatusBar } from "./pwa/OfflineStatusBar";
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
  TripCheckin,
  TripOvernightStay,
} from "@/db/schema";
import { HeaderHUD } from "./layout/HeaderHUD";
import { CommandPaletteModal } from "./layout/CommandPaletteModal";
import { SetupWizardModal } from "./wizard/SetupWizardModal";
import { SettingsModal } from "./wizard/SettingsModal";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { useSyncedProfileDates } from "./useSyncedProfileDates";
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
  tripCostSettings: TripCostSettings;
  planVersion: number;
  tripStays?: TripOvernightStay[];
  tripCheckins?: TripCheckin[];
}

type EmptyListKey = "properties" | "cargoBoxes" | "milestones" | "petSteps" | "expenses" | "neighborhoods" | "warsawItems" | "transitLogs" | "transitReceipts" | "tripStays" | "tripCheckins";
const EMPTY_LISTS: Required<Pick<CommandCenterAppProps, EmptyListKey>> = {
  properties: [], cargoBoxes: [], milestones: [], petSteps: [], expenses: [], neighborhoods: [],
  warsawItems: [], transitLogs: [], transitReceipts: [], tripStays: [], tripCheckins: [],
};

function withEmptyLists(props: CommandCenterAppProps) {
  const definedProps: Partial<CommandCenterAppProps> = Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined));
  return { ...EMPTY_LISTS, ...definedProps } as CommandCenterAppProps & typeof EMPTY_LISTS;
}

export function CommandCenterApp(props: CommandCenterAppProps) {
  const {
    properties, cargoBoxes, milestones, petSteps, expenses, neighborhoods, warsawItems,
    transitLogs, transitReceipts, initialProfile, tripCostSettings, tripStays, tripCheckins,
  } = withEmptyLists(props);
  const [profile, setProfile] = useSyncedProfileDates(initialProfile);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(Boolean(initialProfile && !initialProfile.hasCompletedOnboarding));
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const { t, language } = useLanguage();
  const router = useRouter();
  useEffect(() => {
    const settings = tripCostSettings.settings;
    if (settings.germanConnection !== null || settings.entryLeg !== "PL_S8_A4" || tripCheckins.length > 0 || tripStays.some(stay => stay.status !== "cancelled")) return;
    try {
      if (parseCheckinQueue(localStorage.getItem(CHECKIN_QUEUE_KEY)).length > 0) return;
      void upgradeTripConnectionAction({ expectedRouteId: settings.activeRouteId, expectedEntryLeg: settings.entryLeg, expectedConnection: "hermsdorf", expectedPlanVersion: props.planVersion })
        .then(result => {
          if (!result.success) {
            if (result.error === PLAN_CHANGED_ERROR) showToast({ type: "error", message: t.tripSave.outdated,
              action: { label: t.tripSave.reload, onClick: () => window.location.reload() } });
            return;
          }
          if (!result.data.hasChanged) return;
          showToast({ type: "success", message: t.routeCosts.connectionUpdated });
          router.refresh();
        }).catch(() => { /* A later online visit can retry; no offline edit is queued. */ });
    } catch { /* Keep the original path when the local queue cannot be read. */ }
  }, [props.planVersion, tripCostSettings.settings, tripCheckins, tripStays, router, t.routeCosts.connectionUpdated, t.tripSave.outdated, t.tripSave.reload]);
  const [activeTab, setActiveTab] = useState<string>("mission-control");
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [currency, setCurrency] = useState<"EUR" | "PLN">("EUR");
  const [activePhaseId] = useState<number>(2);

  const activeRoute = composeRoute(tripCostSettings.settings.activeRouteId, tripCostSettings.settings.entryLeg, tripCostSettings.settings.germanConnection);
  const routeDistanceLabel = `${formatNumber(Math.round(kmFromStart(activeRoute, "es-valencia")), 0, language)} km`;

  // Core Relocation Statistics
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const packedBoxes = cargoBoxes.filter(
    (b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered"
  ).length;
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);

  // 9 Workspace Navigation Items in 2 Distinct Visual/Semantic Groups
  const navTabs = useMemo(() => [
    // Group 1: Global Command & Operations (1-3)
    { id: "mission-control", group: "command", label: t.nav.missionControl, shortcut: "1", icon: Compass, count: null },
    { id: "timeline", group: "command", label: t.nav.timeline, shortcut: "2", icon: Calendar, count: pendingTasks.length },
    { id: "runway", group: "command", label: t.nav.runway, shortcut: "3", icon: CreditCard, count: currency === "PLN" ? `${formatNumber(Math.round(totalExpensesEur * 4.3), 0, language)} zł` : `€${formatNumber(totalExpensesEur, 0, language)}` },
    // Group 2: Relocation Execution Corridors (4-9)
    { id: "housing", group: "corridors", label: t.nav.housing, shortcut: "4", icon: Home, count: rentalListings.length },
    { id: "warsaw-handover", group: "corridors", label: t.nav.warsawHandover, shortcut: "5", icon: Building2, count: warsawItems.length },
    { id: "cargo", group: "corridors", label: t.nav.cargo, shortcut: "6", icon: Package, count: `${packedBoxes}/${cargoBoxes.length}` },
    { id: "pet-transit", group: "corridors", label: t.nav.petTransit, shortcut: "7", icon: HeartHandshake, count: t.shared.petBadge },
    { id: "road-trip", group: "corridors", label: t.nav.roadTrip, shortcut: "8", icon: Car, count: `${routeDistanceLabel}` },
    { id: "valencia-landing", group: "corridors", label: t.nav.valenciaLanding, shortcut: "9", icon: Landmark, count: t.shared.phase4 },
  ], [routeDistanceLabel, language, t, pendingTasks.length, currency, totalExpensesEur, rentalListings.length, warsawItems.length, packedBoxes, cargoBoxes.length]);

  // Tab selection with URL search params synchronization
  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabId);
      window.history.replaceState({}, "", url.toString());
    }
  };

  // Sync initial tab from URL search params if present
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const tabParam = url.searchParams.get("tab");
    if (tabParam && navTabs.some((tab) => tab.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [navTabs]);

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
        handleSelectTab(navTabs[keyNum - 1].id);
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
          handleSelectTab(navTabs[nextIndex].id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, navTabs]);

  return (
    <TripVersionContext.Provider value={props.planVersion}>
    <TripCostContext.Provider value={{ ...tripCostSettings, consumptionLPer100Km: profile.loadedConsumptionLPer100Km, heightM: profile.vehicleHeightWithBoxM, fxPlnEur: profile.housingExchangeRate }}>
    <TripAnchorContext.Provider value={{ departureAt: profile.departureAt, arrivalAt: profile.arrivalAt }}>
    <OfflineStatusBar />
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
              <h1 className="font-serif font-bold text-stone-900">{t.shared.setup}</h1>
              <p className="text-sm text-stone-700">{t.shared.setupHint}</p>
            </div>
            <button onClick={() => setIsWizardOpen(true)} className="min-h-[44px] px-4 rounded-xl bg-terracotta-600 text-white text-sm font-semibold cursor-pointer hover:bg-terracotta-700 transition-colors">{t.shared.setup}</button>
          </section>
        )}

        {/* Dual-Group Consolidated Horizontal Workspace Navigation Bar */}
        <nav
          role="tablist"
          aria-label={t.shared.workspaces}
          className="bg-white border border-stone-200/90 rounded-3xl p-2 sm:p-2.5 shadow-xs flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar"
        >
          {/* Group 1: Global Command & Operations */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold font-mono uppercase tracking-wider text-stone-500 shrink-0 select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>{t.nav.groupCommand}</span>
            </div>
            {navTabs.filter((tab) => tab.group === "command").map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 min-h-[44px] rounded-2xl text-xs font-medium shrink-0 transition-all cursor-pointer border ${
                    isActive
                      ? "bg-stone-900 text-white border-stone-900 shadow-sm font-semibold"
                      : "bg-stone-50/80 border-stone-200 text-stone-700 hover:bg-stone-100 hover:text-stone-900 hover:border-stone-300"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-amber-400" : "text-stone-500"}`} />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count !== null && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-amber-100/90 text-amber-900 border border-amber-200/70"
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

          {/* Group Separator */}
          <div className="h-7 w-[1px] bg-stone-200 mx-1 shrink-0" aria-hidden="true" />

          {/* Group 2: Relocation Execution Corridors */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold font-mono uppercase tracking-wider text-stone-500 shrink-0 select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-terracotta-600" />
              <span>{t.nav.groupCorridors}</span>
            </div>
            {navTabs.filter((tab) => tab.group === "corridors").map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 min-h-[44px] rounded-2xl text-xs font-medium shrink-0 transition-all cursor-pointer border ${
                    isActive
                      ? "bg-stone-900 text-white border-stone-900 shadow-sm font-semibold"
                      : "bg-stone-50/80 border-stone-200 text-stone-700 hover:bg-stone-100 hover:text-stone-900 hover:border-stone-300"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-amber-400" : "text-stone-500"}`} />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count !== null && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-amber-100/90 text-amber-900 border border-amber-200/70"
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
        </nav>

        {/* Active Workspace View Rendering */}
        <section aria-label={t.shared.activeWorkspace} className="transition-opacity duration-200">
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
              onNavigateTab={handleSelectTab}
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
              tripStays={tripStays}
              tripCheckins={tripCheckins}
              profile={profile}
            />
          )}

          {activeTab === "runway" && (
            <RunwayWorkspace
              expenses={expenses}
              selectedPartner={selectedPartner}
              profile={profile}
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
        onNavigateTab={handleSelectTab}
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

      {/* Toast Notification Container */}
      <ToastContainer />

      {/* Mobile Fixed Bottom Navigation Bar & Drawer */}
      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        partner={selectedPartner}
        counts={{
          housing: rentalListings.length,
          cargo: `${packedBoxes}/${cargoBoxes.length}`,
          warsaw: warsawItems.length,
          timeline: pendingTasks.length,
          runway: currency === "PLN" ? `${formatNumber(Math.round(totalExpensesEur * 4.3), 0, language)} zł` : `€${formatNumber(totalExpensesEur, 0, language)}`,
        }}
      />
    </div>
    </TripAnchorContext.Provider>
    </TripCostContext.Provider>
    </TripVersionContext.Provider>
  );
}
