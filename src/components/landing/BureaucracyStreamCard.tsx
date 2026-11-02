"use client";

import React, { useState } from "react";
import { BureaucracyStream } from "@/lib/calculators/valencia_landing";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatMoney } from "@/lib/i18n/trip_format";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Building,
  FileText,
  AlertCircle,
  Calendar,
} from "lucide-react";

const DOSSIER_BUTTON_KEYS = {
  "stream-padron": "generatePadronDossier",
  "stream-nie-verde": "generateNieDossier",
  "stream-sip-health": "generateSipDossier",
  "stream-rivia": "generateRiviaRequest",
} as const;

interface BureaucracyStreamCardProps {
  stream: BureaucracyStream;
  onStatusChange: (id: string, status: BureaucracyStream["status"]) => void;
  onOpenDossier?: (streamId: string) => void;
  isPadronCompleted?: boolean;
}

export function BureaucracyStreamCard({
  stream,
  onStatusChange,
  onOpenDossier,
  isPadronCompleted = false,
}: BureaucracyStreamCardProps) {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const dossierButtonKey = DOSSIER_BUTTON_KEYS[stream.id as keyof typeof DOSSIER_BUTTON_KEYS];
  const fee = stream.officialFeeEur === 0 ? t.valenciaLanding.feeFree : formatMoney(stream.officialFeeEur ?? 0, language);
  const isDone = stream.status === "completed";
  const isInProgress = stream.status === "appointment_booked" || stream.status === "documents_submitted";

  const getPartnerLabel = (assigned: string) => {
    if (assigned === "Patryk") return t.common.patryk;
    if (assigned === "Marlena") return t.common.marlena;
    return t.common.both;
  };

  const getStatusBadge = () => {
    if (isDone) {
      return (
        <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-700" /> {t.valenciaLanding.statusCompleted}
        </span>
      );
    }
    if (stream.status === "appointment_booked") {
      return (
        <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
          <Calendar className="w-3 h-3 text-amber-700" /> {t.valenciaLanding.statusCitaBooked}
        </span>
      );
    }
    if (stream.status === "documents_submitted") {
      return (
        <span className="bg-sky-100 text-sky-900 border border-sky-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
          <Clock className="w-3 h-3 text-sky-700" /> {t.valenciaLanding.statusSubmitted}
        </span>
      );
    }
    return (
      <span className="bg-stone-100 text-stone-600 border border-stone-200 text-[10px] font-mono px-2.5 py-0.5 rounded-full">
        {t.valenciaLanding.statusPending}
      </span>
    );
  };

  return (
    <div
      className={`p-4 sm:p-5 rounded-3xl border transition-all space-y-3 shadow-2xs ${
        isDone
          ? "bg-emerald-50/40 border-emerald-200 text-stone-800"
          : isInProgress
          ? "bg-amber-50/50 border-amber-300 text-stone-900 shadow-sm"
          : "bg-white border-stone-200 text-stone-800"
      }`}
    >
      {/* Stream Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full">
            #{stream.order}
          </span>
          <h4 className="font-bold text-xs sm:text-sm text-stone-900">
            {stream.title}
          </h4>
          <span className="text-[10px] font-mono text-pink-700 bg-pink-50 border border-pink-200 px-2 py-0.5 rounded-full">
            👤 {t.valenciaLanding.whoLabel.replace("{name}", getPartnerLabel(stream.assignedPartner))}
          </span>
          {(stream.id === "stream-nie-verde" || stream.id === "stream-dgt") && !isPadronCompleted && (
            <span className="text-[10px] font-mono text-amber-800 bg-amber-100/90 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
              {t.valenciaLanding.padronPendingWarning}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge()}
          <select
            value={stream.status}
            aria-label={t.valenciaLanding.statusFor.replace("{title}", () => stream.title)}
            onChange={(e) => onStatusChange(stream.id, e.target.value as BureaucracyStream["status"])}
            className="min-h-[44px] text-[11px] bg-stone-50 border border-stone-200 rounded-xl px-2 py-1 text-stone-800 font-mono cursor-pointer"
          >
            <option value="pending">{t.valenciaLanding.statusPending}</option>
            <option value="appointment_booked">{t.valenciaLanding.statusCitaBooked}</option>
            <option value="documents_submitted">{t.valenciaLanding.statusSubmitted}</option>
            <option value="completed">{t.valenciaLanding.statusCompleted}</option>
          </select>
        </div>
      </div>

      {/* Authority & Location */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-1.5 text-stone-700 font-medium">
          <Building className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
          <span>{stream.authority}</span>
        </div>
        <p className="text-[11px] text-stone-500 pl-5">{stream.officeLocation}</p>
      </div>

      {/* Target Window & Fee */}
      <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
        <span className="bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full text-stone-700">
          ⏱️ {stream.targetWindowDescription}
        </span>
        {stream.officialFeeEur !== undefined && (
          <span className="bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full text-stone-700">
            💶 {t.valenciaLanding.feeLabel.replace("{fee}", fee)}
          </span>
        )}
        {stream.officialFormCode && (
          <span className="bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-amber-900">
            📋 {t.valenciaLanding.formCodeLabel.replace("{code}", stream.officialFormCode)}
          </span>
        )}
      </div>

      {/* Expandable Document Checklist */}
      <div className="pt-1">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className="min-h-[44px] text-xs text-terracotta-700 hover:text-terracotta-900 font-semibold flex items-center gap-1 cursor-pointer"
        >
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{isExpanded ? t.valenciaLanding.hideRequirements : t.valenciaLanding.viewRequirements.replace("{count}", String(stream.requiredDocuments.length))}</span>
        </button>

        {isExpanded && (
          <div className="mt-2.5 space-y-2.5 bg-stone-50 p-3.5 rounded-2xl border border-stone-200 text-xs animate-in fade-in duration-200">
            {stream.prerequisites.length > 0 && (
              <div className="space-y-1">
                <span className="font-bold text-[11px] text-amber-900 block">{t.valenciaLanding.prerequisitesTitle}</span>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-stone-700">
                  {stream.prerequisites.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1">
              <span className="font-bold text-[11px] text-stone-900 block">{t.valenciaLanding.documentsTitle}</span>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-stone-600">
                {stream.requiredDocuments.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </div>

            {stream.notes && (
              <p className="text-[10.5px] text-stone-500 italic bg-white p-2 rounded-xl border border-stone-200/80">
                {t.valenciaLanding.tipsTitle} {stream.notes}
              </p>
            )}

            <div className="pt-1 flex items-center gap-2 flex-wrap">
              {onOpenDossier && dossierButtonKey && (
                <button
                  type="button"
                  onClick={() => onOpenDossier(stream.id)}
                  className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-[11px] font-semibold px-4 py-2 rounded-full shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t.valenciaLanding[dossierButtonKey]}</span>
                </button>
              )}

              <a
                href={stream.officialPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] inline-flex items-center gap-1.5 bg-white hover:bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-semibold px-3.5 py-2 rounded-full shadow-2xs transition-colors cursor-pointer"
              >
                <span>{t.valenciaLanding.bookPortalBtn}</span>
                <ExternalLink className="w-3 h-3 text-stone-500" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
