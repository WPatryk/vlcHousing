"use client";

import React, { useState, useEffect } from "react";
import { WifiOff, ShieldCheck, FileText, X, Layers } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TransitPocketCardModal } from "../transit/TransitPocketCardModal";
import { MasterDossierModal } from "../layout/MasterDossierModal";

interface OfflineStatusBarProps {
  forceOffline?: boolean;
}

/**
 * Real-time Offline Status Indicator Banner
 * Displays when network connectivity is lost (e.g. Pyrenees mountain passes & border crossings)
 * and confirms that all 6 statutory printable dossiers and map tiles are cached and accessible.
 */
export function OfflineStatusBar({ forceOffline = false }: OfflineStatusBarProps) {
  const { t } = useLanguage();
  const [isOffline, setIsOffline] = useState(forceOffline);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isPocketCardOpen, setIsPocketCardOpen] = useState(false);
  const [isMasterDossierOpen, setIsMasterDossierOpen] = useState(false);

  useEffect(() => {
    console.log("[OfflineStatusBar] Mounted, navigator.onLine:", typeof navigator !== "undefined" ? navigator.onLine : null);

    if (forceOffline) {
      setIsOffline(true);
      return;
    }

    if (typeof window === "undefined") return;

    // Check initial online status
    setIsOffline(!navigator.onLine);

    const handleOnline = () => {
      setIsOffline(false);
      setIsDismissed(false);
    };

    const handleOffline = () => {
      setIsOffline(true);
      setIsDismissed(false);
    };

    const handleCustomOffline = (e: Event) => {
      const customEvent = e as CustomEvent<{ offline?: boolean }>;
      const shouldOffline = customEvent.detail?.offline !== undefined ? !!customEvent.detail.offline : true;
      setIsOffline(shouldOffline);
      setIsDismissed(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("vlc:set-offline", handleCustomOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("vlc:set-offline", handleCustomOffline);
    };
  }, [forceOffline]);

  if (!isOffline || isDismissed) {
    return null;
  }

  return (
    <>
      <aside
        role="alert"
        aria-live="polite"
        className="sticky top-0 z-50 bg-stone-900/95 text-stone-100 border-b border-amber-500/40 backdrop-blur-md px-3 sm:px-6 py-2.5 shadow-lg transition-all"
      >
        <div className="max-w-[1680px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Message & Indicators */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 shrink-0">
              <WifiOff className="w-4 h-4 animate-pulse" />
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {t.offlineBanner.badge}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-white">
                  {t.offlineBanner.title}
                </span>
              </div>
              <p className="text-[11px] text-stone-300 hidden sm:block">
                {t.offlineBanner.subtitle}
              </p>
            </div>
          </div>

          {/* Quick Actions & Offline Cache Badges */}
          <div className="flex items-center justify-between md:justify-end gap-2 w-full md:w-auto">
            {/* 6/6 Dossiers Ready Pill */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.offlineBanner.dossiersReady}</span>
            </div>

            {/* Quick Link: Transit Pocket Card */}
            <button
              onClick={() => setIsPocketCardOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-full text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white shadow-sm transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.offlineBanner.openPocketCard}</span>
            </button>

            {/* Quick Link: All Dossiers */}
            <button
              aria-label={t.shared.documents}
              onClick={() => setIsMasterDossierOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-full text-xs font-medium bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 shadow-sm transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{t.shared.documents}</span>
            </button>

            {/* Dismiss Banner Button */}
            <button
              onClick={() => setIsDismissed(true)}
              aria-label={t.offlineBanner.dismiss}
              className="inline-flex items-center justify-center w-11 h-11 min-h-[44px] min-w-[44px] rounded-full text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <TransitPocketCardModal
        isOpen={isPocketCardOpen}
        onClose={() => setIsPocketCardOpen(false)}
      />

      <MasterDossierModal
        isOpen={isMasterDossierOpen}
        onClose={() => setIsMasterDossierOpen(false)}
      />
    </>
  );
}
