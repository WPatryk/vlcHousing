"use client";

import { formatTripDate } from "@/lib/i18n/trip_format";
import React, { useState } from "react";
import {
  ReadinessIndexResult,
  ReadinessPillarKey,
  ReadinessTier,
  PillarBreakdown,
  ReadinessActionItem,
} from "@/lib/calculators/readiness_index";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  Package,
  Home,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Zap,
} from "lucide-react";

interface RelocationReadinessCardProps {
  readiness: ReadinessIndexResult;
  onNavigateTab: (tab: string) => void;
}

const PILLAR_ICONS: Record<ReadinessPillarKey, React.ComponentType<{ className?: string }>> = {
  warsaw_exit: Building2,
  cargo_logistics: Package,
  housing_solvency: Home,
  valencia_landing: Compass,
};

function getTierBadgeDetails(tier: ReadinessTier, t: any) {
  if (tier === "departure_ready") {
    return {
      title: t.readinessIndex.tierDepartureReady,
      desc: t.readinessIndex.tierDepartureReadyDesc,
      badgeClass: "bg-sage-100 text-sage-800 border-sage-300",
      strokeClass: "text-sage-500",
      icon: ShieldCheck,
      iconColor: "text-sage-600",
    };
  }
  if (tier === "on_track") {
    return {
      title: t.readinessIndex.tierOnTrack,
      desc: t.readinessIndex.tierOnTrackDesc,
      badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
      strokeClass: "text-amber-500",
      icon: Sparkles,
      iconColor: "text-amber-600",
    };
  }
  return {
    title: t.readinessIndex.tierAttentionNeeded,
    desc: t.readinessIndex.tierAttentionNeededDesc,
    badgeClass: "bg-rose-100 text-rose-900 border-rose-300",
    strokeClass: "text-rose-500",
    icon: AlertTriangle,
    iconColor: "text-rose-600",
  };
}

function RadialGauge({ score, tier }: { score: number; tier: ReadinessTier }) {
  const { t } = useLanguage();
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let strokeColor = "stroke-rose-500";
  if (tier === "departure_ready") strokeColor = "stroke-sage-500";
  else if (tier === "on_track") strokeColor = "stroke-amber-500";

  return (
    <div className="relative flex items-center justify-center shrink-0 w-28 h-28 sm:w-32 sm:h-32">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          className="stroke-stone-200/80"
          strokeWidth="8"
          fill="transparent"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          className={`${strokeColor} transition-all duration-700 ease-out`}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl sm:text-3xl font-black font-mono text-stone-900 tracking-tight">
          {score}%
        </span>
        <span className="text-[10px] sm:text-[11px] font-bold text-stone-500 font-mono uppercase tracking-wider">
          {t.overviewUI.score}
        </span>
      </div>
    </div>
  );
}

function PillarMiniCard({
  pillar,
  onClick,
}: {
  pillar: PillarBreakdown;
  onClick: () => void;
}) {
  const { t } = useLanguage();
  const name = { warsaw_exit: t.readinessIndex.pillarWarsaw, cargo_logistics: t.readinessIndex.pillarCargo, housing_solvency: t.readinessIndex.pillarHousing, valencia_landing: t.readinessIndex.pillarLanding }[pillar.key];
  const IconComponent = PILLAR_ICONS[pillar.key] || Compass;

  let barBg = "bg-rose-500";
  let statusText = "text-rose-700";
  if (pillar.status === "departure_ready") {
    barBg = "bg-sage-600";
    statusText = "text-sage-700";
  } else if (pillar.status === "on_track") {
    barBg = "bg-amber-600";
    statusText = "text-amber-700";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white/80 border border-stone-200/80 hover:border-amber-400 hover:shadow-xs transition-all rounded-2xl p-3.5 cursor-pointer group flex flex-col justify-between text-left min-h-[44px]"
    >
      <div>
        <div className="flex items-center justify-between gap-1.5 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <IconComponent className="w-4 h-4 text-stone-500 group-hover:text-terracotta-600 transition-colors shrink-0" />
            <span className="text-xs font-serif font-bold text-stone-900">
              {name}
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-stone-900 shrink-0">
            {pillar.rawScore}%
          </span>
        </div>
        <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full ${barBg} transition-all duration-500 rounded-full`}
            style={{ width: `${pillar.rawScore}%` }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2 font-mono">
        <span className="text-[10px] text-stone-400 font-sans">{t.readinessIndex.weight.replace("{pct}", "25")}</span>
        <span className={`font-semibold ${statusText}`}>
          {getTierBadgeDetails(pillar.status, t).title}
        </span>
      </div>
    </button>
  );
}

function ActionItemRow({
  item,
  onNavigate,
}: {
  item: ReadinessActionItem;
  onNavigate: (tab: string) => void;
}) {
  const { t, language } = useLanguage();
  const ownerBadge =
    item.owner === "Patryk"
      ? "bg-sky-100 text-sky-800 border-sky-200"
      : item.owner === "Marlena"
      ? "bg-pink-100 text-pink-800 border-pink-200"
      : "bg-amber-100 text-amber-800 border-amber-200";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-white border border-stone-200/70 hover:border-amber-300 transition-all shadow-2xs">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="mt-0.5">
          {item.priority === "high" ? (
            <AlertTriangle className="w-4 h-4 text-terracotta-600 shrink-0" />
          ) : (
            <Clock className="w-4 h-4 text-stone-400 shrink-0" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-stone-900">{item.title}</div>
          <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-500 font-mono">
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full border font-bold ${ownerBadge}`}>
              {item.owner === "Both" ? t.common.both : item.owner}
            </span>
            {item.targetDate && <span>{t.tasksUI.due.replace("{date}", formatTripDate(item.targetDate, language))}</span>}
          </div>
        </div>
      </div>
      <button
        onClick={() => onNavigate(item.actionTab)}
        className="self-end sm:self-auto shrink-0 inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] text-xs font-semibold font-serif text-terracotta-700 hover:text-terracotta-900 bg-amber-50/80 hover:bg-amber-100 rounded-lg border border-amber-200 transition-colors cursor-pointer"
      >
        <span>{t.tasksUI.open}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function RelocationReadinessCard({
  readiness,
  onNavigateTab,
}: RelocationReadinessCardProps) {
  const { t, language } = useLanguage();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const tierDetails = getTierBadgeDetails(readiness.tier, t);
  const TierIcon = tierDetails.icon;

  const pillarList: PillarBreakdown[] = [
    readiness.pillars.warsaw_exit,
    readiness.pillars.cargo_logistics,
    readiness.pillars.housing_solvency,
    readiness.pillars.valencia_landing,
  ];

  return (
    <div
      data-testid="relocation-readiness-hud"
      className="bg-stone-50/90 border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Top Header with Radial Gauge and Composite Tier */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-4 border-b border-stone-200/80">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <RadialGauge score={readiness.compositeScore} tier={readiness.tier} />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-terracotta-700 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {t.readinessIndex.title}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold font-mono px-2.5 py-0.5 rounded-full border ${tierDetails.badgeClass}`}
              >
                <TierIcon className={`w-3.5 h-3.5 ${tierDetails.iconColor}`} />
                {tierDetails.title}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900">
              {t.readinessIndex.compositeReadiness}: {readiness.compositeScore}%
            </h2>
            <p className="text-xs text-stone-600 max-w-md font-sans">{tierDetails.desc}</p>
          </div>
        </div>

        {/* Drawer Trigger Button */}
        <button
          data-testid="toggle-readiness-breakdown"
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-serif font-bold text-stone-700 hover:text-stone-950 bg-white hover:bg-stone-100 rounded-2xl border border-stone-200 shadow-2xs transition-all cursor-pointer w-full md:w-auto"
        >
          <span>{isDrawerOpen ? t.readinessIndex.hideBreakdown : t.readinessIndex.viewBreakdown}</span>
          {isDrawerOpen ? (
            <ChevronUp className="w-4 h-4 text-stone-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-stone-500" />
          )}
        </button>
      </div>

      {/* 4 Pillar Mini-Meters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {pillarList.map((pillar) => (
          <PillarMiniCard
            key={pillar.key}
            pillar={pillar}
            onClick={() => onNavigateTab(pillar.actionTab)}
          />
        ))}
      </div>

      {/* Expandable Breakdown Drawer */}
      {isDrawerOpen && (
        <div
          data-testid="readiness-breakdown-drawer"
          className="pt-4 border-t border-stone-200/80 space-y-6 animate-in fade-in duration-200"
        >
          {/* Detailed Pillars List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pillarList.map((pillar) => {
              const IconComponent = PILLAR_ICONS[pillar.key] || Compass;
              return (
                <div
                  key={`detail-${pillar.key}`}
                  className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-amber-50 text-terracotta-700 border border-amber-200">
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-serif font-bold text-stone-900">{{ warsaw_exit: t.readinessIndex.pillarWarsaw, cargo_logistics: t.readinessIndex.pillarCargo, housing_solvency: t.readinessIndex.pillarHousing, valencia_landing: t.readinessIndex.pillarLanding }[pillar.key]}</h4>
                    </div>
                    <span className="text-xs font-mono font-bold text-stone-900 bg-stone-100 px-2 py-0.5 rounded-md">
                      {pillar.rawScore}% ({pillar.weightedScore.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 25 {t.overviewUI.points})
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-stone-600 font-sans">
                    {pillar.highlights.map((hl, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 shrink-0" />
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex justify-end">
                    <button
                      onClick={() => onNavigateTab(pillar.actionTab)}
                      className="min-h-[44px] inline-flex items-center gap-1 text-xs font-serif font-semibold text-terracotta-700 hover:text-terracotta-900 cursor-pointer"
                    >
                      <span>{t.readinessIndex.jumpToWorkspace}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Immediate Readiness Boosters */}
          {readiness.actionItems.length > 0 && (
            <div className="space-y-3 bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <h3 className="text-xs font-serif font-bold text-amber-950">
                    {t.readinessIndex.readinessBoosters}
                  </h3>
                </div>
                <span className="text-[11px] text-stone-500 font-serif italic hidden sm:inline">
                  {t.readinessIndex.readinessBoostersSub}
                </span>
              </div>

              <div className="space-y-2">
                {readiness.actionItems.slice(0, 4).map((item) => (
                  <ActionItemRow
                    key={item.id}
                    item={item}
                    onNavigate={onNavigateTab}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}