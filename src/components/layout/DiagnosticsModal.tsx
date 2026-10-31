"use client";

import React, { useState, useEffect } from "react";
import {
  Activity,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
  X,
  Server,
  Clock,
  HardDrive,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const BACKUP_URL_RELEASE_DELAY_MS = 1000;

interface HealthData {
  status: "healthy" | "degraded";
  latencyMs: number;
  timestamp: string;
  storage: {
    engine: "turso" | "sqlite";
    label: string;
    isCloud: boolean;
    databaseUrlMasked: string;
  };
  session: {
    isAuthenticated: boolean;
    partner: string | null;
    mode: string;
    ttlDays: number;
    description: string;
  };
  stats?: {
    milestonesTotal: number;
  };
}

interface DiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DiagnosticsModal({ isOpen, onClose }: DiagnosticsModalProps) {
  const { t } = useLanguage();
  const [isLoading, setLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [hasBackupFailed, setHasBackupFailed] = useState(false);
  const [health, setHealth] = useState<HealthData | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    setHasFailed(false);
    setHealth(null);
    try {
      const res = await fetch("/api/diagnostics/health");
      if (!res.ok) throw new Error("Status unavailable");
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
      }
    } catch {
      setHasFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const downloadBackup = async () => {
    setIsDownloading(true);
    setHasBackupFailed(false);
    try {
      const response = await fetch("/api/export/backup");
      if (!response.ok) throw new Error("Backup unavailable");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "valencia-backup.json";
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), BACKUP_URL_RELEASE_DELAY_MS);
      }
    } catch {
      setHasBackupFailed(true);
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHealth();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!isOpen) return null;


  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="diagnostics-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden text-stone-900">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/80">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-amber-600" />
            <h2 id="diagnostics-title" className="text-base font-serif font-bold text-stone-900">
              {t.diagnostics.modalTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label={t.diagnostics.close}
            className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {isLoading && <p role="status">{t.shared.loadingStatus}</p>}
          {hasFailed && <p role="alert">{t.shared.statusFailed}</p>}
          {health && <DiagnosticsDetails health={health} />}
          {hasBackupFailed && <p role="alert">{t.shared.backupFailed}</p>}
          {/* Backup Action Card */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-stone-900 font-serif flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-amber-700" />
                {t.diagnostics.backupTitle}
              </div>
              <p className="text-[11px] text-stone-600">
                {t.diagnostics.backupDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={downloadBackup}
              disabled={isDownloading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDownloading ? t.shared.backupSaving : t.diagnostics.downloadBackup}</span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-100 bg-stone-50/50">
          <button
            onClick={fetchHealth}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-medium text-stone-700 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-amber-600" : ""}`} />
            <span>{t.diagnostics.testConnection}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-medium bg-stone-200/80 hover:bg-stone-300 text-stone-800 transition-colors cursor-pointer"
          >
            {t.diagnostics.close}
          </button>
        </div>
      </div>
    </div>
  );
}

function sessionDescription(health: HealthData, copy: { devSession: string; signedIn: string; guest: string }) {
  if (!health.session.isAuthenticated) return copy.guest;
  if (health.session.mode === "development") return copy.devSession;
  return copy.signedIn.replace("{days}", String(health.session.ttlDays));
}

function DiagnosticsDetails({ health }: { health: HealthData }) {
  const { t } = useLanguage();
  const isCloud = health.storage.isCloud;
  const isHealthy = health.status === "healthy";
  return (
    <>
          {/* Storage & Engine Status */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 font-mono flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-stone-600" />
                {t.diagnostics.storageEngine}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold ${
                  isCloud
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    : "bg-amber-100 text-amber-800 border border-amber-300"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isCloud ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                  }`}
                />
                {isCloud ? t.diagnostics.cloudTurso : t.diagnostics.localSqlite}
              </span>
            </div>

            <div className="text-xs font-mono text-stone-600 truncate bg-white px-3 py-2 rounded-lg border border-stone-200/60">
              {health.storage.databaseUrlMasked.replace(/ \(Local\)$/, "")}
            </div>
          </div>

          {/* Connection Latency & Health */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80">
              <div className="text-[11px] font-mono font-semibold text-stone-500 uppercase flex items-center gap-1">
                <Server className="w-3 h-3 text-stone-600" />
                {t.diagnostics.connectionHealth}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isHealthy ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <span className="text-sm font-bold text-stone-800">
                  {isHealthy ? t.diagnostics.healthy : t.diagnostics.degraded}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80">
              <div className="text-[11px] font-mono font-semibold text-stone-500 uppercase flex items-center gap-1">
                <Clock className="w-3 h-3 text-stone-600" />
                {t.diagnostics.latency}
              </div>
              <div className="mt-1.5 text-sm font-mono font-bold text-stone-800">
                {`${health.latencyMs} ms`}
              </div>
            </div>
          </div>

          {/* Partner Session Info */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-stone-500 font-mono flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                {t.diagnostics.activePartner}
              </span>
              <span className="font-mono font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                {health.session.partner || t.shared.guest}
              </span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              {sessionDescription(health, t.shared)}
            </p>
          </div>

    </>
  );
}
