"use client";

import { TripVersionContext } from "./transit/TripWriteFeedback";
import { TripCostContext, type TripCostSettings } from "@/lib/TripCostContext";

import { TripAnchorContext } from "@/lib/TripAnchorContext";
import { OfflineStatusBar } from "./pwa/OfflineStatusBar";
import React, { useState, useEffect, useMemo } from "react";
import { Milestone, PetTransitStep, RelocationExpense } from "@/db/schema";
import { HeaderHUD } from "./layout/HeaderHUD";
import { SetupWizardModal } from "./wizard/SetupWizardModal";
import { SettingsModal } from "./wizard/SettingsModal";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { useSyncedProfileDates } from "./useSyncedProfileDates";
import { MobileNav } from "./layout/MobileNav";
import { ToastContainer } from "./ui/ToastContainer";
import { TimelineWorkspace } from "./workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "./workspaces/PetTransitWorkspace";
import { RunwayWorkspace } from "./workspaces/RunwayWorkspace";
import { ValenciaLandingWorkspace } from "./workspaces/ValenciaLandingWorkspace";
import { Calendar, HeartHandshake, CreditCard, Landmark } from "lucide-react";
import { formatMoney } from "@/lib/i18n/trip_format";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface CommandCenterAppProps {
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  expenses: RelocationExpense[];
  initialProfile?: RelocationProfileData;
  tripCostSettings: TripCostSettings;
  planVersion: number;
}

export function CommandCenterApp(props: CommandCenterAppProps) {
  const { milestones, petSteps, expenses, initialProfile, tripCostSettings } = props;
  const [profile, setProfile] = useSyncedProfileDates(initialProfile);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(Boolean(initialProfile && !initialProfile.hasCompletedOnboarding));
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>("timeline");
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [currency, setCurrency] = useState<"EUR" | "PLN">("EUR");
  const [activePhaseId] = useState<number>(2);

  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const totalExpensesEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);
  const expenseBadge = currency === "PLN"
    ? formatMoney(Math.round(totalExpensesEur * 4.3), language, { currency: "PLN", fractionDigits: 0 })
    : formatMoney(totalExpensesEur, language, { fractionDigits: 0 });

  // Temporary navigation until the Casita redesign (docs/casita/ROADMAP.md, step 3).
  const navTabs = useMemo(() => [
    { id: "timeline", group: "command", label: t.nav.timeline, icon: Calendar, count: pendingTasks.length },
    { id: "runway", group: "command", label: t.nav.runway, icon: CreditCard, count: expenseBadge },
    { id: "pet-transit", group: "corridors", label: t.nav.petTransit, icon: HeartHandshake, count: null },
    { id: "valencia-landing", group: "corridors", label: t.nav.valenciaLanding, icon: Landmark, count: null },
  ], [t, pendingTasks.length, expenseBadge]);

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
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Workspace View Rendering */}
        <section aria-label={t.shared.activeWorkspace} className="transition-opacity duration-200">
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
          timeline: pendingTasks.length,
          runway: expenseBadge,
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
    </div>
    </TripAnchorContext.Provider>
    </TripCostContext.Provider>
    </TripVersionContext.Provider>
  );
}
