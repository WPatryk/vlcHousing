"use client";

import React, { useState } from "react";
import {
  getDefaultLandingStreams,
  calculateLandingReadiness,
  updateStreamStatus,
  localizeLandingStream,
  BureaucracyStream,
} from "@/lib/calculators/valencia_landing";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { BureaucracyStreamCard } from "@/components/landing/BureaucracyStreamCard";
import { DocumentExpiryTracker } from "@/components/timeline/DocumentExpiryTracker";
import { SpanishTaxSimulatorCard } from "@/components/landing/SpanishTaxSimulatorCard";
import { DgtMatriculationModal } from "@/components/transit/DgtMatriculationModal";
import { CitaPreviaModal } from "@/components/landing/CitaPreviaModal";
import { RiviaRegistryModal } from "@/components/landing/RiviaRegistryModal";
import { SipHealthcareModal } from "@/components/landing/SipHealthcareModal";
import { SepaMigrationModal } from "@/components/landing/SepaMigrationModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Landmark,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FileText,
  Building,
  UserCheck,
  Car,
  Dog,
  HeartPulse,
  CreditCard,
  Printer,
} from "lucide-react";

export interface ValenciaLandingWorkspaceProps {
  selectedPartner: string;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function ValenciaLandingWorkspace({
  selectedPartner,
  profile,
  onNavigateTab,
  onOpenSettings,
}: ValenciaLandingWorkspaceProps) {
  const { t, language } = useLanguage();
  const [streams, setStreams] = useState<BureaucracyStream[]>(getDefaultLandingStreams());
  const [isDgtModalOpen, setIsDgtModalOpen] = useState(false);
  const [isCitaPreviaModalOpen, setIsCitaPreviaModalOpen] = useState(false);
  const [isRiviaModalOpen, setIsRiviaModalOpen] = useState(false);
  const [isSipModalOpen, setIsSipModalOpen] = useState(false);
  const [isSepaModalOpen, setIsSepaModalOpen] = useState(false);
  const [citaPreviaTab, setCitaPreviaTab] = useState<"padron" | "nie-verde" | "tasa790">("padron");
  const readiness = calculateLandingReadiness(streams, "2026-11-19");

  const padronStream = streams.find((s) => s.id === "stream-padron");
  const isPadronDone = padronStream?.status === "completed";

  const handleStatusChange = (id: string, status: BureaucracyStream["status"]) => {
    setStreams((prev) => updateStreamStatus(prev, id, status));
  };

  const handleOpenDossier = (streamId: string) => {
    if (streamId === "stream-sip-health") {
      setIsSipModalOpen(true);
    } else if (streamId === "stream-rivia") {
      setIsRiviaModalOpen(true);
    } else if (streamId === "stream-bank" || streamId === "stream-telecom") {
      setIsSepaModalOpen(true);
    } else if (streamId === "stream-nie-verde") {
      setCitaPreviaTab("nie-verde");
      setIsCitaPreviaModalOpen(true);
    } else {
      setCitaPreviaTab("padron");
      setIsCitaPreviaModalOpen(true);
    }
  };

  const filteredStreams = streams.filter((s) => {
    if (selectedPartner === "all" || selectedPartner === "Both") return true;
    return s.assignedPartner === selectedPartner || s.assignedPartner === "Both";
  });

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-terracotta-100 flex items-center justify-center text-terracotta-700">
              <Landmark className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">
              {t.valenciaLanding.workspaceTitle}
            </h2>
            <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              {t.valenciaLanding.phaseBadge}
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            {t.valenciaLanding.workspaceSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2 text-right shadow-2xs">
            <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">{t.valenciaLanding.settlementReadiness}</div>
            <div className="text-base font-serif font-bold text-terracotta-700 font-mono">
              {t.valenciaLanding.streamsProgress
                .replace("{completed}", String(readiness.completedStreams))
                .replace("{total}", String(readiness.totalStreams))
                .replace("{percentage}", String(readiness.readinessPercentage))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCitaPreviaTab("padron");
              setIsCitaPreviaModalOpen(true);
            }}
            className="bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Building className="w-3.5 h-3.5 text-amber-300" /> {t.valenciaLanding.citaPreviaBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsSipModalOpen(true)}
            className="bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <HeartPulse className="w-3.5 h-3.5 text-amber-300" /> {t.valenciaLanding.sipHealthBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsSepaModalOpen(true)}
            className="bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-200" /> {t.valenciaLanding.sepaBankingBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsRiviaModalOpen(true)}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Dog className="w-3.5 h-3.5 text-emerald-300" /> {t.valenciaLanding.riviaPetBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsDgtModalOpen(true)}
            className="bg-stone-900 hover:bg-black text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Car className="w-3.5 h-3.5 text-amber-400" /> {t.valenciaLanding.dgtModelo06Btn}
          </button>
        </div>
      </div>

      {/* Critical Statutory Deadlines Alert */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 font-serif font-bold text-amber-950 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{t.valenciaLanding.statutoryDeadlinesTitle}</span>
        </div>
        <p className="text-xs text-amber-800 leading-relaxed">
          {t.valenciaLanding.statutoryDeadlinesDesc}
        </p>
      </div>

      {/* 7 Stream Cards Grid */}
      <div className="space-y-3.5">
        {filteredStreams.map((stream) => (
          <BureaucracyStreamCard
            key={stream.id}
            stream={localizeLandingStream(stream, language)}
            onStatusChange={handleStatusChange}
            onOpenDossier={handleOpenDossier}
            isPadronCompleted={isPadronDone}
          />
        ))}
      </div>


      {/* Document expiry dates (moved from the old Mission Control) */}
      <DocumentExpiryTracker />

      {/* Spanish Autónomo vs Polish B2B Tax Residency Simulator */}
      <SpanishTaxSimulatorCard
        profile={profile}
        onNavigateTab={onNavigateTab}
        onOpenSettings={onOpenSettings}
      />

      {/* Cita Previa & Padrón / EX-18 Modal */}
      <CitaPreviaModal
        isOpen={isCitaPreviaModalOpen}
        onClose={() => setIsCitaPreviaModalOpen(false)}
        initialTab={citaPreviaTab}
        padronStatus={isPadronDone ? "completed" : "pending"}
      />

      {/* SIP Healthcare Registration Modal */}
      <SipHealthcareModal
        isOpen={isSipModalOpen}
        onClose={() => setIsSipModalOpen(false)}
        partner={selectedPartner === "Marlena" ? "Marlena" : "Patryk"}
        padronStatus={isPadronDone ? "completed" : "pending"}
      />

      {/* SEPA Banking & Utility Migration Modal */}
      <SepaMigrationModal
        isOpen={isSepaModalOpen}
        onClose={() => setIsSepaModalOpen(false)}
        partner={selectedPartner === "Marlena" ? "Marlena" : "Patryk"}
      />

      {/* RIVIA Pet Register Modal */}
      <RiviaRegistryModal
        isOpen={isRiviaModalOpen}
        onClose={() => setIsRiviaModalOpen(false)}
        partner={selectedPartner === "Patryk" ? "Patryk" : "Marlena"}
      />

      {/* DGT Matriculation Modal */}
      <DgtMatriculationModal
        isOpen={isDgtModalOpen}
        onClose={() => setIsDgtModalOpen(false)}
      />
    </div>
  );
}