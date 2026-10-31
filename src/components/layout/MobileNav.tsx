"use client";

import { useTripCosts } from "@/lib/TripCostContext";
import { formatNumber } from "@/lib/calculators/currency_converter";


import React, { useState } from "react";
import {
  Compass,
  Home,
  Package,
  Building2,
  MoreHorizontal,
  Calendar,
  HeartHandshake,
  Car,
  CreditCard,
  X,
  FileSpreadsheet,
  Activity,
  Landmark,
  Layers,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CalendarSubscriptionModal } from "../timeline/CalendarSubscriptionModal";
import { DiagnosticsModal } from "./DiagnosticsModal";
import { MasterDossierModal } from "./MasterDossierModal";

export interface MobileNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: string | number | null;
  shortcut?: string;
}

interface MobileNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  partner: string;
  counts: {
    housing?: number;
    cargo?: string;
    warsaw?: number;
    timeline?: number;
    runway?: string;
  };
}

export function MobileNav({ activeTab, onSelectTab, partner, counts }: MobileNavProps) {
  const { t, language } = useLanguage();
  const { plan } = useTripCosts();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCalendarHubOpen, setIsCalendarHubOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [isMasterDossierOpen, setIsMasterDossierOpen] = useState(false);

  // 4 Primary bottom bar tabs: Mission Control, Timeline, Runway, Housing
  const primaryTabs: MobileNavItem[] = [
    { id: "mission-control", label: t.nav.missionControl, icon: Compass },
    { id: "timeline", label: t.nav.timeline, icon: Calendar, count: counts.timeline },
    { id: "runway", label: t.nav.runway, icon: CreditCard, count: counts.runway },
    { id: "housing", label: t.nav.housing, icon: Home, count: counts.housing },
  ];

  // Group 1: Global Command & Operations (in drawer)
  const commandTabs: MobileNavItem[] = [
    { id: "mission-control", label: t.nav.missionControl, icon: Compass, shortcut: "1" },
    { id: "timeline", label: t.nav.timeline, icon: Calendar, count: counts.timeline, shortcut: "2" },
    { id: "runway", label: t.nav.runway, icon: CreditCard, count: counts.runway, shortcut: "3" },
  ];

  // Group 2: Relocation Execution Corridors (in drawer)
  const corridorTabs: MobileNavItem[] = [
    { id: "housing", label: t.nav.housing, icon: Home, count: counts.housing, shortcut: "4" },
    { id: "warsaw-handover", label: t.nav.warsawHandover, icon: Building2, count: counts.warsaw, shortcut: "5" },
    { id: "cargo", label: t.nav.cargo, icon: Package, count: counts.cargo, shortcut: "6" },
    { id: "pet-transit", label: t.nav.petTransit, icon: HeartHandshake, count: t.shared.petBadge, shortcut: "7" },
    { id: "road-trip", label: t.nav.roadTrip, icon: Car, count: `${formatNumber(Math.round(plan.totals.km), 0, language)} km`, shortcut: "8" },
    { id: "valencia-landing", label: t.nav.valenciaLanding, icon: Landmark, count: t.shared.phase4, shortcut: "9" },
  ];

  const isSecondaryActive = !primaryTabs.some((t) => t.id === activeTab);

  const handleTabClick = (tabId: string) => {
    onSelectTab(tabId);
    setDrawerOpen(false);
  };

  const todoistExportUrl = `/api/export/todoist?partner=${partner}`;

  return (
    <>
      {/* Mobile Bottom Fixed Nav Bar */}
      <nav
        aria-label={t.shared.mobileNav}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/95 border-t border-stone-200/90 backdrop-blur-2xl px-2 pt-1 pb-safe shadow-[0_-10px_25px_rgba(28,25,23,0.06)]"
      >
        <div className="flex items-center justify-around">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center py-2 px-2.5 min-h-[48px] rounded-2xl transition-all cursor-pointer ${
                  isActive
                    ? "text-stone-900 font-semibold"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 transition-transform ${isActive ? "scale-110 text-terracotta-600" : ""}`} />
                  {tab.count !== undefined && tab.count !== null && (
                    <span className="absolute -top-1.5 -right-3 px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-terracotta-600 text-white">
                      {tab.count}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 tracking-tight break-words text-center max-w-[65px]">{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 w-6 h-0.5 bg-terracotta-600 rounded-full" />
                )}
              </button>
            );
          })}

          {/* More Workspaces Drawer Trigger */}
          <button
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-label={t.shared.openMore}
            className={`relative flex flex-col items-center justify-center py-2 px-2.5 min-h-[48px] min-w-[44px] rounded-2xl transition-all cursor-pointer ${
              isSecondaryActive || drawerOpen
                ? "text-stone-900 font-semibold"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <MoreHorizontal className={`w-5 h-5 ${isSecondaryActive || drawerOpen ? "text-terracotta-600" : ""}`} />
            <span className="text-[10px] mt-1 tracking-tight">{t.shared.more}</span>
            {isSecondaryActive && (
              <span className="absolute bottom-0 w-6 h-0.5 bg-terracotta-600 rounded-full" />
            )}
          </button>
        </div>
      </nav>

      {/* Expandable Bottom Sheet / Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm transition-opacity"
            aria-hidden="true"
          />

          {/* Drawer Sheet */}
          <div className="relative bg-[#FAF8F5] border-t border-stone-200/90 rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto pb-safe z-10 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <div>
                <h3 className="text-sm font-serif font-bold text-stone-900 tracking-wide">{t.shared.allSections}</h3>
                <p className="text-xs text-stone-500">{t.shared.drawerHelp}</p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-stone-200/60 hover:bg-stone-200 text-stone-600 hover:text-stone-900 cursor-pointer"
                aria-label={t.shared.closeDrawer}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Group 1: Global Command & Operations */}
            <div className="mb-4">
              <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold font-mono uppercase tracking-wider text-stone-500">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>{t.nav.groupCommand}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {commandTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabClick(tab.id)}
                      className={`flex items-center gap-2.5 p-2.5 min-h-[48px] rounded-2xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? "bg-amber-100/90 border-amber-300 text-terracotta-800 font-semibold shadow-sm"
                          : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50 shadow-sm"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-xl shrink-0 ${
                          isActive ? "bg-terracotta-600 text-white" : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold break-words">{tab.label}</div>
                        {tab.count !== undefined && tab.count !== null && (
                          <div className="text-[10px] text-stone-500 font-mono truncate">{tab.count}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 2: Relocation Execution Corridors */}
            <div className="mb-5">
              <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold font-mono uppercase tracking-wider text-stone-500">
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta-600" />
                <span>{t.nav.groupCorridors}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {corridorTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabClick(tab.id)}
                      className={`flex items-center gap-2.5 p-2.5 min-h-[48px] rounded-2xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? "bg-amber-100/90 border-amber-300 text-terracotta-800 font-semibold shadow-sm"
                          : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50 shadow-sm"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-xl shrink-0 ${
                          isActive ? "bg-terracotta-600 text-white" : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold break-words">{tab.label}</div>
                        {tab.count !== undefined && tab.count !== null && (
                          <div className="text-[10px] text-stone-500 font-mono truncate">{tab.count}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Offline Data & Sync Action Controls */}
            <div className="pt-3 border-t border-stone-200 space-y-2">
              <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">
                {t.shared.tools}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setIsMasterDossierOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-3 px-2 min-h-[44px] rounded-2xl bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:text-stone-900 shadow-sm transition-colors cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-amber-700" />
                  <span>{t.shared.documents}</span>
                </button>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setIsCalendarHubOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-3 px-2 min-h-[44px] rounded-2xl bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:text-stone-900 shadow-sm transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-amber-600" />
                  <span>{t.shared.calendar}</span>
                </button>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    setIsDiagnosticsOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 py-3 px-2 min-h-[44px] rounded-2xl bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:text-stone-900 shadow-sm transition-colors cursor-pointer"
                >
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>{t.shared.appStatus}</span>
                </button>
                <a
                  href={todoistExportUrl}
                  download="valencia_todoist.csv"
                  className="flex items-center justify-center gap-1.5 py-3 px-2 min-h-[44px] rounded-2xl bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:text-stone-900 shadow-sm transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-sage-600" />
                  <span>Todoist</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <CalendarSubscriptionModal
        isOpen={isCalendarHubOpen}
        onClose={() => setIsCalendarHubOpen(false)}
        defaultPartner={partner}
      />

      <DiagnosticsModal
        isOpen={isDiagnosticsOpen}
        onClose={() => setIsDiagnosticsOpen(false)}
      />

      <MasterDossierModal
        isOpen={isMasterDossierOpen}
        onClose={() => setIsMasterDossierOpen(false)}
      />
    </>
  );
}
