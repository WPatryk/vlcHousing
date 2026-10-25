"use client";

import React, { useContext, useMemo, useState } from "react";
import { getDaylight } from "@/lib/calculators/daylight";
import { buildActivePlan, findBanner, planningStays, toEmergencyCheckpoints } from "@/lib/calculators/trip_workspace";
import type { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { composeRoute, kmFromStart } from "@/lib/routes/route_catalog";
import { currentPosition, type PositionCheckin } from "@/lib/routes/position";
import { TripCostContext } from "@/lib/TripCostContext";
import { RouteAMap } from "@/components/maps/RouteAMap";
import { EmergencyQuickDial } from "@/components/transit/EmergencyQuickDial";
import { ReplanBanner } from "@/components/transit/ReplanBanner";
import { RouteComparisonCards } from "@/components/transit/RouteComparisonCards";
import { TransitPackingCard } from "@/components/transit/TransitPackingCard";
import { TransitExpenseLogCard } from "@/components/transit/TransitExpenseLogCard";
import { TransitHotelVaultCard } from "@/components/transit/TransitHotelVaultCard";
import { RoadsideBreakdownProtocolsCard } from "@/components/transit/RoadsideBreakdownProtocolsCard";
import { TransitPocketCardModal } from "@/components/transit/TransitPocketCardModal";
import { RoadTripEmergencyModal } from "@/components/transit/RoadTripEmergencyModal";
import { DgtMatriculationModal } from "@/components/transit/DgtMatriculationModal";
import { TripDayPlan } from "@/components/transit/TripDayPlan";
import { TripHeader } from "@/components/transit/TripHeader";
import { TripSettingsPanel } from "@/components/transit/TripSettingsPanel";
import { WhereAreWeCard } from "@/components/transit/WhereAreWeCard";
import { useNow } from "@/components/transit/useNow";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TransitLog, TransitReceipt, TripCheckin, TripOvernightStay } from "@/db/schema";
import { BadgePercent, FileText } from "lucide-react";

interface RoadTripWorkspaceProps {
  selectedPartner: string;
  profile: RelocationProfileData;
  transitLogs?: TransitLog[];
  transitReceipts?: TransitReceipt[];
  tripStays?: TripOvernightStay[];
  tripCheckins?: TripCheckin[];
}

function DgtExemptionCard({ onExport }: { onExport: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5 text-xs">
      <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
        <div className="flex items-center gap-2">
          <BadgePercent className="w-4 h-4 text-sage-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            {t.roadTrip.dgtTaxExemptionTitle}
          </h3>
        </div>
        <button
          onClick={onExport}
          className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
        >
          <FileText className="w-3 h-3" /> {t.roadTrip.exportDgtDossier}
        </button>
      </div>

      <p className="text-stone-600 leading-relaxed">
        {t.roadTrip.dgtDescription}
      </p>

      <div className="space-y-2 bg-stone-50 p-4 rounded-2xl border border-stone-200">
        <span className="font-serif font-bold text-stone-900 block text-[11px]">{t.roadTrip.workflowTitle}</span>
        <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-stone-700 leading-relaxed">
          <li>{t.roadTrip.dgtStep1}</li>
          <li>{t.roadTrip.dgtStep2}</li>
          <li>{t.roadTrip.dgtStep3}</li>
          <li>{t.roadTrip.dgtStep4}</li>
          <li>{t.roadTrip.dgtStep5}</li>
          <li>{t.roadTrip.dgtStep6}</li>
          <li>{t.roadTrip.dgtStep7}</li>
          <li>{t.roadTrip.dgtStep8}</li>
        </ol>
      </div>
    </div>
  );
}

export function RoadTripWorkspace({
  selectedPartner,
  profile,
  transitLogs = [],
  transitReceipts = [],
  tripStays = [],
  tripCheckins = [],
}: RoadTripWorkspaceProps) {
  const { t } = useLanguage();
  const { settings, lockedStays, fxPlnEur, heightM } = useContext(TripCostContext);
  const now = useNow();
  const [position, setPosition] = useState<PositionCheckin | undefined>(() => currentPosition(tripCheckins));
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isComparisonOpen, setIsComparisonOpen] = useState<boolean | undefined>(undefined);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isPocketCardModalOpen, setIsPocketCardModalOpen] = useState(false);
  const [isDgtModalOpen, setIsDgtModalOpen] = useState(false);

  const route = useMemo(() => composeRoute(settings.activeRouteId, settings.entryLeg), [settings.activeRouteId, settings.entryLeg]);
  const active = useMemo(
    () => buildActivePlan({ settings, stays: tripStays, position, now, daylight: getDaylight, vehicleHeightM: heightM ?? undefined }),
    [settings, tripStays, position, now, heightM],
  );
  const banner = useMemo(
    () => findBanner({ settings, stays: tripStays, active, position, now, daylight: getDaylight }),
    [settings, tripStays, active, position, now],
  );
  const heldStays = useMemo(() => planningStays(tripStays).held, [tripStays]);
  const hasTripStarted = now !== undefined && Date.parse(now) >= Date.parse(active.plan.derived.departureAt);
  const isComparisonShown = isComparisonOpen ?? !hasTripStarted;
  const kmTotal = kmFromStart(route, route.nodes[route.nodes.length - 1].id);
  const vaultKey = `${settings.activeRouteId}:${tripStays.map((stay) => `${stay.nightIndex}${stay.nodeId}${stay.status}`).join(",")}`;

  return (
    <div className="space-y-6">
      <TripHeader
        route={route}
        plan={active.plan}
        kmDone={position?.kmFromStart ?? 0}
        kmTotal={kmTotal}
        isSettingsOpen={isSettingsOpen}
        onToggleSettings={() => setIsSettingsOpen((isOpen) => !isOpen)}
        onOpenPocketCard={() => setIsPocketCardModalOpen(true)}
        onOpenEmergency={() => setIsEmergencyModalOpen(true)}
      />

      {isSettingsOpen && (
        <div id="trip-settings-panel">
          <TripSettingsPanel key={JSON.stringify(settings)} settings={settings} profile={profile} />
        </div>
      )}

      <WhereAreWeCard route={route} checkins={tripCheckins} onPositionChange={setPosition} />

      {banner.options.length > 0 && (
        <ReplanBanner options={banner.options} current={{ settings, heldStays }} route={route} isAhead={banner.isAhead} />
      )}

      <TripDayPlan plan={active.plan} route={route} stays={tripStays} isFromPosition={active.isFromPosition} isHeldDropped={active.isHeldDropped} />

      <RouteAMap />

      <section className="space-y-3">
        <button
          type="button"
          aria-expanded={isComparisonShown}
          onClick={() => setIsComparisonOpen(!isComparisonShown)}
          className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold"
        >
          {isComparisonShown ? t.roadTrip.hideRouteComparison : t.roadTrip.showRouteComparison}
        </button>
        {isComparisonShown && (
          <RouteComparisonCards settings={settings} profile={profile} lockedStays={lockedStays} fxPlnEur={fxPlnEur} />
        )}
      </section>

      <EmergencyQuickDial />

      <TransitPackingCard totalKm={Math.round(kmTotal)} />

      <TransitExpenseLogCard
        selectedPartner={selectedPartner}
        transitLogs={transitLogs}
        transitReceipts={transitReceipts}
      />

      <TransitHotelVaultCard key={vaultKey} selectedPartner={selectedPartner} />

      <RoadsideBreakdownProtocolsCard selectedPartner={selectedPartner} />

      <DgtExemptionCard onExport={() => setIsDgtModalOpen(true)} />

      <RoadTripEmergencyModal
        checkpoints={toEmergencyCheckpoints(route, tripStays)}
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
      />

      <TransitPocketCardModal
        isOpen={isPocketCardModalOpen}
        onClose={() => setIsPocketCardModalOpen(false)}
      />

      <DgtMatriculationModal
        isOpen={isDgtModalOpen}
        onClose={() => setIsDgtModalOpen(false)}
      />
    </div>
  );
}
