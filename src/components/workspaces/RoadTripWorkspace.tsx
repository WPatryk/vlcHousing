"use client";

import React, { useContext, useState } from "react";
import type { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { TripCostContext } from "@/lib/TripCostContext";
import { ActiveRouteMap } from "@/components/maps/ActiveRouteMap";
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
import { DrivingAllowancePanel } from "@/components/transit/DrivingAllowancePanel";
import { TonightStopPanel } from "@/components/transit/TonightStopPanel";
import { PreviousPlanPanel } from "@/components/transit/PreviousPlanPanel";
import { TripSettingsPanel } from "@/components/transit/TripSettingsPanel";
import { TripVersionContext } from "@/components/transit/TripWriteFeedback";
import { WhereAreWeCard } from "@/components/transit/WhereAreWeCard";
import { useActiveTrip } from "@/components/transit/useActiveTrip";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TransitLog, TransitReceipt, TripCheckin, TripOvernightStay } from "@/db/schema";
import { BadgePercent, FileText } from "lucide-react";

interface RoadTripWorkspaceProps {
  selectedPartner: string;
  profile: RelocationProfileData;
  transitLogs: TransitLog[];
  transitReceipts: TransitReceipt[];
  tripStays: TripOvernightStay[];
  tripCheckins: TripCheckin[];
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
  transitLogs,
  transitReceipts,
  tripStays,
  tripCheckins,
}: RoadTripWorkspaceProps) {
  const { t } = useLanguage();
  const { settings, lockedStays, fxPlnEur, heightM } = useContext(TripCostContext);
  const planVersion = useContext(TripVersionContext);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPreviousOpen, setIsPreviousOpen] = useState(false);
  const [isComparisonOpen, setIsComparisonOpen] = useState<boolean | undefined>(undefined);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isPocketCardModalOpen, setIsPocketCardModalOpen] = useState(false);
  const [isDgtModalOpen, setIsDgtModalOpen] = useState(false);
  const { active, banner, heldStays, position, routeCheckins, setPosition, hasTripStarted, kmTotal } = useActiveTrip({ settings, stays: tripStays, checkins: tripCheckins, heightM });
  const { route } = active;
  const isComparisonShown = isComparisonOpen ?? !hasTripStarted;
  const openPreviousPlanFromUndo = () => {
    setIsPreviousOpen(true);
    const heading = document.getElementById("previous-plan-title");
    heading?.scrollIntoView({ block: "start" });
    heading?.focus({ preventScroll: true });
  };
  const vaultKey = `${planVersion}:${settings.activeRouteId}:${tripStays.map((stay) => `${stay.nightIndex}${stay.nodeId}${stay.status}`).join(",")}`;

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
          <TripSettingsPanel key={`${planVersion}:${JSON.stringify(settings)}`} settings={settings} profile={profile} />
        </div>
      )}

      <WhereAreWeCard route={route} checkins={tripCheckins} onPositionChange={setPosition} />

      <DrivingAllowancePanel settings={settings} stays={tripStays} position={position} checkins={routeCheckins} heightM={heightM} />
      <TonightStopPanel settings={settings} stays={tripStays} position={position} checkins={routeCheckins} vehicleHeightM={heightM ?? undefined} />
      <PreviousPlanPanel settings={settings} stays={tripStays} position={position} checkins={routeCheckins} heightM={heightM} isOpen={isPreviousOpen} onToggle={() => setIsPreviousOpen(!isPreviousOpen)} />

      {banner.options.length > 0 && (
        <ReplanBanner options={banner.options} current={{ settings, heldStays }} route={route} isAhead={banner.isAhead} onUndoPreview={openPreviousPlanFromUndo} />
      )}

      <TripDayPlan plan={active.plan} route={route} stays={tripStays} isFromPosition={active.isFromPosition} isHeldDropped={active.isHeldDropped} />

      <ActiveRouteMap route={route} plan={active.plan} stays={tripStays} position={position} />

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
          <RouteComparisonCards settings={settings} profile={profile} lockedStays={lockedStays} fxPlnEur={fxPlnEur} hasCheckins={position !== undefined} />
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
