"use client";
import { CalendarSubscriptionModal } from "../timeline/CalendarSubscriptionModal";
import React, { useState } from "react";
import { Download, HardDrive, FileSpreadsheet } from "lucide-react";
import { CasitaIcon } from "../casita/CasitaIcon";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { BillSettings } from "../money/BillSettings";
import { CategorySettings } from "../money/CategorySettings";
import type { MoneyBill, MoneyCategory } from "../money/ExpenseSheet";

const BACKUP_URL_RELEASE_DELAY_MS = 1000;

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-clay";
const CARD = "bg-paper border border-line rounded-card p-4 lg:p-5 shadow-[0_1px_2px_var(--shadow)]";
const CARD_TITLE = "font-serif text-fs-md text-cobalt";
const CHOICE = `inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-control border border-line bg-paper text-fs-sm font-semibold text-text cursor-pointer transition-colors aria-pressed:bg-cobalt-deep aria-pressed:border-cobalt-deep aria-pressed:text-on-cobalt ${FOCUS}`;
const SECONDARY_BUTTON = `inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-control border border-line bg-paper text-fs-sm font-semibold text-text hover:bg-raised transition-colors cursor-pointer ${FOCUS}`;
const PRIMARY_BUTTON = `inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-control text-fs-sm font-semibold text-on-cobalt bg-cobalt-deep hover:bg-cobalt transition-colors cursor-pointer disabled:opacity-50 ${FOCUS}`;

interface SettingsSectionProps {
  categories?: MoneyCategory[];
  bills?: MoneyBill[];
  today?: string;
  initialTab?: SettingsTab;
  calendarToken?: string;
}

type SettingsTab = "categories" | "bills";

export function SettingsSection({
  categories = [],
  bills = [],
  today = "",
  initialTab = "categories",
  calendarToken,
}: SettingsSectionProps) {
  const { t, language, setLanguage } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isCalendarHubOpen, setIsCalendarHubOpen] = useState(false);

  return (
    <section aria-labelledby="settings-title" className="text-text space-y-4">
      <div>
        <h1 id="settings-title" className="font-serif text-fs-xl text-cobalt leading-[1.12]">{t.settings.openSettings}</h1>
        <p className="text-fs-sm text-muted">{t.settings.modalSubtitle}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] items-start">
        <section aria-label={t.settings.modalTitle} className={`${CARD} min-w-0 space-y-5`}>
          <div role="group" aria-label={t.settings.modalTitle} className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={activeTab === "categories"} onClick={() => setActiveTab("categories")} className={CHOICE}>
              <CasitaIcon name="money" className="!w-[18px] !h-[18px]" />
              <span>{t.settings.tabCategories}</span>
            </button>
            <button type="button" aria-pressed={activeTab === "bills"} onClick={() => setActiveTab("bills")} className={CHOICE}>
              <CasitaIcon name="calendar" className="!w-[18px] !h-[18px]" />
              <span>{t.settings.tabBills}</span>
            </button>
          </div>

          {activeTab === "categories" && <CategorySettings categories={categories} />}
          {activeTab === "bills" && <BillSettings bills={bills} categories={categories} today={today} />}
        </section>

        <div className="space-y-4 min-w-0">
          <section aria-labelledby="settings-language-title" className={`${CARD} space-y-3`}>
            <h2 id="settings-language-title" className={CARD_TITLE}>{t.shared.language}</h2>
            <div role="group" aria-label={t.shared.language} className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={language === "pl"} onClick={() => setLanguage("pl")} className={CHOICE}>Polski</button>
              <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={CHOICE}>English</button>
            </div>
          </section>

          <section aria-labelledby="settings-exports-title" className={`${CARD} space-y-3`}>
            <h2 id="settings-exports-title" className={CARD_TITLE}>{t.settings.exportsTitle}</h2>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => setIsCalendarHubOpen(true)} className={SECONDARY_BUTTON}>
                <CasitaIcon name="calendar" className="!w-[18px] !h-[18px] text-cobalt" />
                <span>{t.shared.calendarExport}</span>
              </button>
            </div>
            <BackupCard />
          </section>
        </div>
      </div>

      <CalendarSubscriptionModal
        isOpen={isCalendarHubOpen}
        onClose={() => setIsCalendarHubOpen(false)}
        token={calendarToken}
      />
    </section>
  );
}

function BackupCard() {
  const { t } = useLanguage();
  const [isDownloading, setIsDownloading] = useState(false);
  const [hasBackupFailed, setHasBackupFailed] = useState(false);

  const downloadBackup = async () => {
    setIsDownloading(true);
    setHasBackupFailed(false);
    try {
      const response = await fetch("/api/export/backup");
      if (!response.ok) throw new Error("Backup unavailable");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "la-casita-backup.json";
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

  return (
    <div className="space-y-2 pt-3 border-t border-line">
      {hasBackupFailed && <p role="alert" className="text-fs-sm text-bad">{t.shared.backupFailed}</p>}
      <div className="space-y-0.5">
        <div className="text-fs-sm font-bold text-text flex items-center gap-1.5">
          <HardDrive className="w-[18px] h-[18px] text-cobalt" />
          {t.diagnostics.backupTitle}
        </div>
        <p className="text-fs-xs text-muted">
          {t.diagnostics.backupDescription}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={downloadBackup}
          disabled={isDownloading}
          className={PRIMARY_BUTTON}
        >
          <Download className="w-4 h-4" />
          <span>{isDownloading ? t.shared.backupSaving : t.diagnostics.downloadBackup}</span>
        </button>
        <a href="/api/export/expenses" download className={SECONDARY_BUTTON}>
          <FileSpreadsheet className="w-4 h-4" />
          <span>{t.diagnostics.exportExpenses}</span>
        </a>
      </div>
    </div>
  );
}
