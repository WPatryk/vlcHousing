"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { buildCalendarFeedUrls } from "@/lib/export/calendar_feed";
import { generateQrMatrix, generateQrSvgPath } from "@/lib/export/qr";

interface CalendarSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPartner?: string;
}

export function CalendarSubscriptionModal({
  isOpen,
  onClose,
  defaultPartner = "all",
}: CalendarSubscriptionModalProps) {
  const { t } = useLanguage();
  const partnerLabels: Record<string, string> = { all: t.common.all, Both: t.common.both, Patryk: t.common.patryk, Marlena: t.common.marlena };
  const [partner, setPartner] = useState<string>(defaultPartner);
  const [hasCopyError, setHasCopyError] = useState(false);
  const [copied, setCopied] = useState(false);

  // Derive origin safely on client
  const origin = typeof window !== "undefined" ? window.location.origin : "https://we-go-valencia.vercel.app";

  const feedUrls = useMemo(() => {
    return buildCalendarFeedUrls({
      baseUrl: origin,
      partner,
    });
  }, [origin, partner]);

  // Generate QR Code SVG Path
  const qrSvgPath = useMemo(() => {
    const matrix = generateQrMatrix(feedUrls.webcalUrl);
    return generateQrSvgPath(matrix, 180, 2);
  }, [feedUrls.webcalUrl]);

  const handleCopy = async () => {
    setHasCopyError(false);
    try {
      await navigator.clipboard.writeText(feedUrls.httpsUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setHasCopyError(true);
    }
  };

  React.useEffect(() => {
    if (!isOpen) setHasCopyError(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-xl w-full max-h-[94vh] overflow-y-auto text-stone-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/80">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-amber-600" />
            <h2 id="calendar-modal-title" className="text-base font-serif font-bold text-stone-900">
              {t.calendarHub.modalTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label={t.calendarHub.close}
            className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <p className="text-xs text-stone-600 leading-relaxed">
            {t.calendarHub.subtitle}
          </p>

          {/* Partner Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider font-mono">
              {t.calendarHub.filterPartner}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setPartner("all")}
                className={`px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  partner === "all"
                    ? "bg-stone-900 text-white border-stone-900 font-semibold shadow-sm"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                }`}
              >
                {t.common.all}
              </button>
              <button
                onClick={() => setPartner("Patryk")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  partner === "Patryk"
                    ? "bg-sky-700 text-white border-sky-700 font-semibold shadow-sm"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-sky-50 hover:text-sky-800"
                }`}
              >
                <User className="w-3.5 h-3.5" /> {t.common.patryk}
              </button>
              <button
                onClick={() => setPartner("Marlena")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  partner === "Marlena"
                    ? "bg-pink-700 text-white border-pink-700 font-semibold shadow-sm"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-pink-50 hover:text-pink-800"
                }`}
              >
                <User className="w-3.5 h-3.5" /> {t.common.marlena}
              </button>
              <button
                onClick={() => setPartner("Both")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  partner === "Both"
                    ? "bg-terracotta-600 text-white border-terracotta-600 font-semibold shadow-sm"
                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-amber-50 hover:text-terracotta-800"
                }`}
              >
                <Users className="w-3.5 h-3.5" /> {t.common.both}
              </button>
            </div>
          </div>

          {/* 1-Click Launch Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Apple Calendar */}
            <a
              href={feedUrls.appleCalendarUrl}
              className="flex flex-col justify-between p-4 rounded-2xl bg-amber-500/10 border border-amber-300 hover:bg-amber-500/20 transition-colors group cursor-pointer min-h-[88px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-950 font-serif flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  {t.calendarHub.appleCalendar}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <span className="text-[11px] text-amber-800/90 mt-1">
                {t.calendarHub.appleDesc}
              </span>
            </a>

            {/* Google Calendar */}
            <a
              href={feedUrls.googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between p-4 rounded-2xl bg-sky-50 border border-sky-200 hover:bg-sky-100/80 transition-colors group cursor-pointer min-h-[88px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-950 font-serif flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  {t.calendarHub.googleCalendar}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-sky-700 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <span className="text-[11px] text-sky-800/90 mt-1">
                {t.calendarHub.googleDesc}
              </span>
            </a>
          </div>

          {/* Dynamic Scannable QR Code Card */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white p-2 rounded-2xl border border-stone-200/80 shadow-sm shrink-0">
              <svg
                width="140"
                height="140"
                viewBox="0 0 180 180"
                className="fill-stone-900"
                role="img"
                aria-label={t.tasksUI.qrLabel}
              >
                <rect width="180" height="180" fill="#ffffff" />
                <path d={qrSvgPath} />
              </svg>
            </div>
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="text-xs font-bold text-stone-900 font-serif flex items-center justify-center sm:justify-start gap-1.5">
                <QrCode className="w-4 h-4 text-amber-600" />
                {t.calendarHub.qrTitle}
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                {t.calendarHub.qrDesc}
              </p>
              <div className="pt-1">
                <span className="text-[10px] font-mono text-stone-500 bg-stone-200/60 px-2 py-1 rounded">
                  {t.tasksUI.feedFor} {partnerLabels[partner]}
                </span>
              </div>
            </div>
          </div>

          <p hidden={!hasCopyError} role="alert" className="text-xs text-rose-700">{t.tasksUI.copyFailed}</p>
          {/* Copyable Feed URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider font-mono">
              {t.calendarHub.copyUrl}
            </label>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="text"
                readOnly
                aria-label={t.calendarHub.copyUrl}
                value={feedUrls.httpsUrl}
                className="w-full text-xs font-mono bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-700 select-all min-h-[44px]"
              />
              <button
                onClick={handleCopy}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  copied
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-900 text-white hover:bg-stone-800"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.calendarHub.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t.calendarHub.copyUrl}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center flex-wrap gap-2 justify-between px-6 py-4 border-t border-stone-100 bg-stone-50/50">
          <a
            href={feedUrls.httpsUrl}
            download={`valencia-relocation-${partner}.ics`}
            className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 font-medium py-2 min-h-[44px]"
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            <span>{t.calendarHub.downloadIcs}</span>
          </a>

          <button
            onClick={onClose}
            className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-medium bg-stone-200/80 hover:bg-stone-300 text-stone-800 transition-colors cursor-pointer"
          >
            {t.calendarHub.close}
          </button>
        </div>
      </div>
    </div>
  );
}
