"use client";

import { useTripDistanceLabel } from "@/lib/TripCostContext";

import React, { useTransition } from "react";
import { Property, CargoBox, Milestone, PetTransitStep, RelocationExpense, WarsawApartmentItem } from "@/db/schema";
import { PriorityTasksTable } from "../timeline/PriorityTasksTable";
import { DocumentExpiryTracker } from "../timeline/DocumentExpiryTracker";
import { toggleMilestoneStatusAction } from "@/app/actions";
import { showTaskStatusToast } from "@/lib/ui/task_toast";
import { translations } from "@/lib/i18n/translations";
import { showToast } from "@/lib/ui/toast_store";
import {
  Home,
  Package,
  Calendar,
  CreditCard,
  CheckCircle2,
  Circle,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  Plane,
  Car,
  Sparkles,
  User,
  Users,
  Building2,
  Flame,
  Clock,
} from "lucide-react";
import { formatMoney, formatTripDate } from "@/lib/i18n/trip_format";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { RelocationReadinessCard } from "../mission/RelocationReadinessCard";
import { calculateReadinessIndex } from "@/lib/calculators/readiness_index";

interface MissionControlWorkspaceProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  expenses: RelocationExpense[];
  warsawItems?: WarsawApartmentItem[];
  petSteps?: PetTransitStep[];
  currency?: "EUR" | "PLN";
  selectedPartner: string;
  activePhaseId?: number;
  profile?: RelocationProfileData;
  onNavigateTab: (tab: string) => void;
}

export function MissionControlWorkspace({
  properties,
  cargoBoxes,
  milestones,
  expenses,
  warsawItems = [],
  petSteps = [],
  currency = "EUR",
  selectedPartner,
  activePhaseId = 2,
  profile,
  onNavigateTab,
}: MissionControlWorkspaceProps) {
  const { t, language } = useLanguage();
  const routeDistanceLabel = useTripDistanceLabel();
  const [isPending, startTransition] = useTransition();

  const EUR_TO_PLN = 4.3;

  // Key Metric Aggregations filtered dynamically by selected Flight Plan Phase
  const pendingTasks = milestones.filter((m) => m.status !== "completed");
  const activePhaseTasks = pendingTasks.filter((m) => m.phaseId === activePhaseId);
  const patrykPhaseTasks = activePhaseTasks.filter((m) => (m.assignedTo || "Both") === "Patryk");
  const marlenaPhaseTasks = activePhaseTasks.filter((m) => (m.assignedTo || "Both") === "Marlena");
  const bothPhaseTasks = activePhaseTasks.filter((m) => (m.assignedTo || "Both") === "Both");

  const rentalListings = properties.filter((p) => p.listingType === "rent");
  const visitedRentalsCount = rentalListings.filter((p) => p.status === "visited" || p.status === "preferred" || p.status === "applied").length;

  const totalBoxesCount = cargoBoxes.length;
  const packedBoxesCount = cargoBoxes.filter(
    (b) => b.status === "packed" || b.status === "in_transit" || b.status === "delivered"
  ).length;
  const carTrunkBoxes = cargoBoxes.filter((b) => b.channel === "Car Trunk");
  const trunkBoxesWeight = carTrunkBoxes.reduce((acc, b) => acc + (b.weightKg || 0), 0);
  const freightBoxesCount = cargoBoxes.filter((b) => b.channel === "Courier Freight").length;

  const totalRunwaySpentOrCommitted = expenses.reduce((acc, e) => acc + e.amountEur, 0);
  const totalTargetBudget = profile?.liquidReservesEur ?? 9000;
  const budgetProgressPercent = Math.min(100, Math.round((totalRunwaySpentOrCommitted / totalTargetBudget) * 100));

  const formatOverviewMoney = (amountEur: number) =>
    formatMoney(amountEur * ({ EUR: 1, PLN: EUR_TO_PLN })[currency], language, { currency });

  const readiness = React.useMemo(
    () =>
      calculateReadinessIndex({
        milestones,
        petSteps,
        warsawItems,
        cargoBoxes,
        properties,
        profile,
        expenses,
      }, language),
    [language, milestones, petSteps, warsawItems, cargoBoxes, properties, profile, expenses]
  );

  const handleTaskToggle = (task: Milestone) => {
    const currentStatus = task.status || "pending";
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    const undo = async () => {
      try {
        await toggleMilestoneStatusAction(task.id, nextStatus);
      } catch {
        showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
      }
    };
    startTransition(async () => {
      try {
        await toggleMilestoneStatusAction(task.id, currentStatus);
        showTaskStatusToast({ title: task.title, status: nextStatus, onUndo: undo });
      } catch {
        showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
      }
    });
  };

  return (
    <div data-testid="overview-workspace" className="space-y-6">
      {/* Relocation Readiness Index & Macro Progress HUD */}
      <RelocationReadinessCard
        readiness={readiness}
        onNavigateTab={onNavigateTab}
      />
      {/* Morning Sync: Patryk vs Marlena Active Sprint Matrix */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200/80">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-terracotta-600" />
            <h2 className="text-sm font-serif font-bold text-stone-900">
              {t.missionControl.morningSyncTitle}
            </h2>
          </div>
          <span className="text-xs text-stone-500 font-serif italic">
            {t.missionControl.morningSyncSub}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Patryk's Column */}
          <div className="bg-sky-50/50 border border-sky-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-sky-700 text-white flex items-center justify-center text-xs font-bold">
                  P
                </div>
                <h3 className="text-xs font-serif font-bold text-sky-950">
                  {t.missionControl.patrykFocus}
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold bg-sky-100 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full">
                {t.overviewUI.important} {patrykPhaseTasks.length.toLocaleString(language)}
              </span>
            </div>

            <div className="space-y-2">
              {patrykPhaseTasks.length === 0 ? (
                <div className="text-xs text-stone-400 py-3 text-center">
                  {t.missionControl.allTasksDone}
                </div>
              ) : (
                patrykPhaseTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-sky-200/60 shadow-2xs hover:border-sky-300 transition-colors"
                  >
                    <button
                      onClick={() => handleTaskToggle(task)}
                      disabled={isPending}
                      aria-label={t.tasksUI.markDone.replace("{title}", () => task.title)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center mt-0.5 cursor-pointer text-stone-400 hover:text-sky-700 transition-colors shrink-0"
                    >
                      <Circle className="w-4 h-4 text-sky-400 hover:text-sky-700" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-stone-900 break-words">
                        {task.title}
                      </div>
                      <div className="text-[10px] text-stone-500 font-mono mt-0.5">
                        {task.targetDate ? formatTripDate(task.targetDate, language) : t.tasksUI.noDate}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Marlena's Column */}
          {/* Marlena's Column */}
          <div className="bg-pink-50/50 border border-pink-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-pink-700 text-white flex items-center justify-center text-xs font-bold">
                  M
                </div>
                <h3 className="text-xs font-serif font-bold text-pink-950">
                  {t.missionControl.marlenaFocus}
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold bg-pink-100 text-pink-800 border border-pink-200 px-2 py-0.5 rounded-full">
                {t.overviewUI.important} {marlenaPhaseTasks.length.toLocaleString(language)}
              </span>
            </div>

            <div className="space-y-2">
              {marlenaPhaseTasks.length === 0 ? (
                <div className="text-xs text-stone-400 py-3 text-center">
                  {t.missionControl.allTasksDone}
                </div>
              ) : (
                marlenaPhaseTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-pink-200/60 shadow-2xs hover:border-pink-300 transition-colors"
                  >
                    <button
                      onClick={() => handleTaskToggle(task)}
                      disabled={isPending}
                      aria-label={t.tasksUI.markDone.replace("{title}", () => task.title)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center mt-0.5 cursor-pointer text-stone-400 hover:text-pink-700 transition-colors shrink-0"
                    >
                      <Circle className="w-4 h-4 text-pink-400 hover:text-pink-700" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-stone-900 break-words">
                        {task.title}
                      </div>
                      <div className="text-[10px] text-stone-500 font-mono mt-0.5">
                        {task.targetDate ? formatTripDate(task.targetDate, language) : t.tasksUI.noDate}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Shared Joint Sprint Bar */}
        {bothPhaseTasks.length > 0 && (
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-700" />
              <span className="text-xs font-serif font-bold text-amber-950">
                {t.missionControl.jointMilestone}
              </span>
              <span className="text-xs text-stone-700 font-medium">
                {bothPhaseTasks[0].title}
              </span>
            </div>
            <button
              onClick={() => onNavigateTab("timeline")}
              className="min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold font-serif underline cursor-pointer self-end sm:self-auto"
            >
              {t.missionControl.viewAllJoint.replace("{count}", bothPhaseTasks.length.toString())}
            </button>
          </div>
        )}
      </div>

      {/* Primary Bento Hero Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Phase Sprint */}
        <button type="button"
          onClick={() => onNavigateTab("timeline")}
          className="text-left bg-white border border-stone-200/90 rounded-3xl p-5 cursor-pointer hover:border-amber-400 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-terracotta-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-terracotta-600 animate-pulse" />
                {t.tasksUI.stage} {activePhaseId.toLocaleString(language)}
              </span>
              <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-terracotta-700 transition-colors" />
            </div>
            <div className="text-2xl font-bold font-mono text-stone-900 mt-3 mb-1 tracking-tight tabular-nums">
              {t.overviewUI.important} {activePhaseTasks.length.toLocaleString(language)}
            </div>
          </div>
          <div className="text-xs text-stone-500 pt-3 border-t border-stone-100 font-medium">
            <span className="text-sky-700 font-semibold">{patrykPhaseTasks.length} {t.common.patryk}</span> •{" "}
            <span className="text-pink-700 font-semibold">{marlenaPhaseTasks.length} {t.common.marlena}</span> •{" "}
            <span className="text-amber-800 font-semibold">{bothPhaseTasks.length} {t.common.both}</span>
          </div>
        </button>

        {/* Card 2: Valencia Rental Pipeline */}
        <button type="button"
          onClick={() => onNavigateTab("housing")}
          className="text-left bg-white border border-stone-200/90 rounded-3xl p-5 cursor-pointer hover:border-amber-400 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-sky-700 uppercase tracking-wider font-mono">
                {t.missionControl.rentalPipeline}
              </span>
              <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-sky-700 transition-colors" />
            </div>
            <div className="text-2xl font-bold font-mono text-stone-900 mt-3 mb-1 tracking-tight tabular-nums">
              {t.overviewUI.listings} {rentalListings.length.toLocaleString(language)}
            </div>
          </div>
          <div className="text-xs text-sage-700 pt-3 border-t border-stone-100 font-medium">
            {t.overviewUI.visited} {visitedRentalsCount.toLocaleString(language)}
          </div>
        </button>

        {/* Card 3: Cargo Packing Matrix */}
        <button type="button"
          onClick={() => onNavigateTab("cargo")}
          className="text-left bg-white border border-stone-200/90 rounded-3xl p-5 cursor-pointer hover:border-amber-400 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider font-mono">
                {t.missionControl.cargoChannels}
              </span>
              <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-amber-700 transition-colors" />
            </div>
            <div className="text-2xl font-bold font-mono text-stone-900 mt-3 mb-1 tracking-tight tabular-nums">
              {t.overviewUI.boxes} {packedBoxesCount.toLocaleString(language)} / {totalBoxesCount.toLocaleString(language)}
            </div>
          </div>
          <div className="text-xs text-stone-600 pt-3 border-t border-stone-100 font-mono">
            {t.missionControl.trunk} {Math.round(trunkBoxesWeight).toLocaleString(language)} kg • {t.missionControl.freight} {freightBoxesCount.toLocaleString(language)}
          </div>
        </button>

        {/* Card 4: Relocation Runway */}
        <button type="button"
          onClick={() => onNavigateTab("runway")}
          className="text-left bg-white border border-stone-200/90 rounded-3xl p-5 cursor-pointer hover:border-amber-400 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-sage-700 uppercase tracking-wider font-mono">
                {t.missionControl.runwayCommitted}
              </span>
              <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-sage-700 transition-colors" />
            </div>
            <div className="text-2xl font-bold font-mono text-sage-800 mt-3 mb-1 tracking-tight tabular-nums">
              {formatOverviewMoney(totalRunwaySpentOrCommitted)}
            </div>
          </div>
          <div className="text-xs text-stone-500 pt-3 border-t border-stone-100 flex justify-between items-center">
            <span className="font-mono">{t.missionControl.targetBudget} {formatOverviewMoney(totalTargetBudget)}</span>
            <span className="font-bold text-sage-700 font-mono">{budgetProgressPercent}%</span>
          </div>
        </button>
      </div>

      {/* Document Expiry Tracker */}
      <DocumentExpiryTracker />

      {/* Top Active Phase Priority Tasks (T-30 Days) */}
      <PriorityTasksTable
        milestones={milestones}
        selectedPartner={selectedPartner}
        activePhaseId={activePhaseId}
      />

      {/* Quick Visual Workspaces Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Housing Snapshot */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-amber-100/70 border border-amber-200 text-amber-800">
                <Home className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-serif font-bold text-stone-900">{t.overviewUI.housing}</h3>
            </div>
            <button
              onClick={() => onNavigateTab("housing")}
              className="min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold font-serif cursor-pointer"
            >
              {t.overviewUI.shortlist}
            </button>
          </div>
          <div className="space-y-2.5">
            <p hidden={rentalListings.length > 0} className="text-xs text-stone-600">{t.overviewUI.noHomes}</p>
            {rentalListings.slice(0, 3).map((prop) => (
              <div
                key={prop.id}
                className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-3 text-xs hover:border-stone-300 transition-all"
              >
                <div className="flex justify-between items-start">
                  <strong className="text-stone-900 font-semibold">{prop.title}</strong>
                  <span className="text-terracotta-700 font-bold font-mono">{formatOverviewMoney(prop.price)} {t.overviewUI.monthly}</span>
                </div>
                <div className="flex justify-between items-center text-stone-500 mt-1.5 text-[11px] font-mono">
                  <span>{prop.neighborhood}</span>
                  <span className="text-sage-700 font-medium">
                    {t.overviewUI.deposit} {formatOverviewMoney(prop.price * (prop.depositMonths || 1) + prop.price * (prop.additionalGuaranteeMonths || 0))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cargo Multi-Channel Snapshot */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-amber-100/70 border border-amber-200 text-amber-800">
                <Package className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-serif font-bold text-stone-900">{t.overviewUI.packing}</h3>
            </div>
            <button
              onClick={() => onNavigateTab("cargo")}
              className="min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold font-serif cursor-pointer"
            >
              {t.overviewUI.openPacking}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold text-stone-600 flex items-center gap-1">
                🚗 {t.overviewUI.car}
              </div>
              <div className="text-lg font-black text-stone-900 mt-1 font-mono">
                {t.overviewUI.boxes} {carTrunkBoxes.length}
              </div>
              <div className="text-[11px] text-stone-500 mt-0.5">
                {t.overviewUI.carHelp}
              </div>
            </div>
            <div className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold text-stone-600 flex items-center gap-1">
                🚚 {t.overviewUI.byCourier}
              </div>
              <div className="text-lg font-black text-stone-900 mt-1 font-mono">
                {t.overviewUI.boxes} {freightBoxesCount}
              </div>
              <div className="text-[11px] text-sky-700 mt-0.5">
                {t.overviewUI.tracking}
              </div>
            </div>
          </div>
          <div className="mt-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl p-2.5 text-[11px] text-amber-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{t.overviewUI.packingReminder}</span>
          </div>
        </div>

        {/* Road & Pet Quick Check */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-sage-100 border border-sage-200 text-sage-800">
                <Car className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-serif font-bold text-stone-900">{t.overviewUI.tripDocs}</h3>
            </div>
            <button
              onClick={() => onNavigateTab("road-trip")}
              className="min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold font-serif cursor-pointer"
            >
              {t.overviewUI.openTrip}
            </button>
          </div>
          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between items-center bg-stone-50/70 p-2.5 rounded-2xl border border-stone-200/80">
              <span className="text-stone-700 font-sans">{t.overviewUI.route}</span>
              <strong className="text-stone-900 font-bold">{routeDistanceLabel}</strong>
            </div>
            <div className="flex justify-between items-center bg-stone-50/70 p-2.5 rounded-2xl border border-stone-200/80">
              <span className="text-stone-700 font-sans">{t.overviewUI.petCheck}</span>
              <span className="text-sage-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {t.overviewUI.check}
              </span>
            </div>
            <div className="flex justify-between items-center bg-stone-50/70 p-2.5 rounded-2xl border border-stone-200/80">
              <span className="text-stone-700 font-sans">{t.overviewUI.dgt}</span>
              <span className="text-terracotta-700 font-bold">{t.overviewUI.check}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
