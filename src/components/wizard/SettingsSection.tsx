"use client";
import { useRouter } from "next/navigation";
import { TripWriteFeedback, assertTripOnline, tripWriteError } from "../transit/TripWriteFeedback";
import { CalendarSubscriptionModal } from "../timeline/CalendarSubscriptionModal";

import { FIELD_ERRORS_SAVE_REFUSAL, profileFieldErrors } from "@/lib/i18n/shared_feedback";


import React, { useState, useEffect } from "react";
import { Save, RotateCcw, Loader2, Download, HardDrive, FileSpreadsheet } from "lucide-react";
import { CasitaIcon } from "../casita/CasitaIcon";
import { showToast } from "@/lib/ui/toast_store";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  RelocationProfileData,
  DEFAULT_RELOCATION_PROFILE,
  validateRelocationProfileInput,
} from "@/lib/calculators/relocation_profile";
import { updateRelocationProfileAction } from "@/app/actions";
import { BillSettings } from "../money/BillSettings";
import { CategorySettings } from "../money/CategorySettings";
import type { MoneyBill, MoneyCategory } from "../money/ExpenseSheet";

const BACKUP_URL_RELEASE_DELAY_MS = 1000;
const INLINE_MESSAGE_DURATION_MS = 3000;

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-clay";
const FIELD = `w-full min-h-[44px] px-3.5 py-2.5 bg-paper border border-control rounded-control text-text text-fs-sm ${FOCUS}`;
const NUMBER_FIELD = `${FIELD} tabular-nums`;
const SELECT_FIELD = `${FIELD} cursor-pointer`;
const LABEL = "block text-fs-xs font-bold uppercase tracking-[.09em] text-muted mb-1";
const CARD = "bg-paper border border-line rounded-card p-4 lg:p-5 shadow-[0_1px_2px_var(--shadow)]";
const CARD_TITLE = "font-serif text-fs-md text-cobalt";
const CHOICE = `inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-control border border-line bg-paper text-fs-sm font-semibold text-text cursor-pointer transition-colors aria-pressed:bg-cobalt-deep aria-pressed:border-cobalt-deep aria-pressed:text-on-cobalt ${FOCUS}`;
const SECONDARY_BUTTON = `inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-control border border-line bg-paper text-fs-sm font-semibold text-text hover:bg-raised transition-colors cursor-pointer ${FOCUS}`;
const PRIMARY_BUTTON = `inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-control text-fs-sm font-semibold text-on-cobalt bg-cobalt-deep hover:bg-cobalt transition-colors cursor-pointer disabled:opacity-50 ${FOCUS}`;

interface SettingsSectionProps {
  profile?: RelocationProfileData;
  categories?: MoneyCategory[];
  bills?: MoneyBill[];
  today?: string;
  initialTab?: SettingsTab;
}

type SettingsTab = "pets" | "categories" | "bills";

export function SettingsSection({
  profile = DEFAULT_RELOCATION_PROFILE,
  categories = [],
  bills = [],
  today = "",
  initialTab = "pets",
}: SettingsSectionProps) {
  const { t, language, setLanguage } = useLanguage();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [formData, setFormData] = useState<RelocationProfileData>(profile);
  const [errors, setErrors] = useState<Record<string, unknown>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCalendarHubOpen, setIsCalendarHubOpen] = useState(false);

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  const savedMessage = t.settings.savedSuccess;

  const handleSave = async () => {
    const validation = validateRelocationProfileInput(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({ type: "error", message: t.shared.correctFields });
      return;
    }
    setErrors({});
    setIsSaving(true);
    try {
      assertTripOnline();
      const { petsCount, petsType, petNames } = formData;
      const result = await updateRelocationProfileAction({ petsCount, petsType, petNames });
      if (!result.success) {
        setErrors(result.fieldErrors ? { _save: FIELD_ERRORS_SAVE_REFUSAL, ...result.fieldErrors } : { _save: result.error });
        return;
      }
      router.refresh();
      showToast({ type: "success", message: savedMessage });
      setToastMessage(savedMessage);
      setTimeout(() => {
        setToastMessage(null);
      }, INLINE_MESSAGE_DURATION_MS);
    } catch (err) {
      setErrors({ _save: tripWriteError(err, "unknown") });
      showToast({ type: "error", message: t.shared.saveFailed });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const { petsCount, petsType, petNames } = DEFAULT_RELOCATION_PROFILE;
    setFormData({ ...formData, petsCount, petsType, petNames });
    setErrors({});
    setToastMessage(t.settings.resetSuccess);
    setTimeout(() => {
      setToastMessage(null);
    }, INLINE_MESSAGE_DURATION_MS);
  };

  return (
    <section aria-labelledby="settings-title" className="text-text space-y-4">
      <div>
        <h1 id="settings-title" className="font-serif text-fs-xl text-cobalt leading-[1.12]">{t.settings.openSettings}</h1>
        <p className="text-fs-sm text-muted">{t.settings.modalSubtitle}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] items-start">
        <section aria-label={t.settings.modalTitle} className={`${CARD} min-w-0 space-y-5`}>
          <div role="group" aria-label={t.settings.modalTitle} className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={activeTab === "pets"} onClick={() => setActiveTab("pets")} className={CHOICE}>
              <CasitaIcon name="pets" className="!w-[18px] !h-[18px]" />
              <span>{t.settings.tabPets}</span>
            </button>
            <button type="button" aria-pressed={activeTab === "categories"} onClick={() => setActiveTab("categories")} className={CHOICE}>
              <CasitaIcon name="money" className="!w-[18px] !h-[18px]" />
              <span>{t.settings.tabCategories}</span>
            </button>
            <button type="button" aria-pressed={activeTab === "bills"} onClick={() => setActiveTab("bills")} className={CHOICE}>
              <CasitaIcon name="calendar" className="!w-[18px] !h-[18px]" />
              <span>{t.settings.tabBills}</span>
            </button>
          </div>

          {Object.entries(profileFieldErrors(errors, t)).map(([field, message]) => <TripWriteFeedback key={field} message={message} />)}
          {toastMessage && (
            <div className="bg-soft-good border border-good text-good px-4 py-3 rounded-control text-fs-sm flex items-center gap-2">
              <CasitaIcon name="check" className="!w-4 !h-4" />
              <span className="font-semibold">{toastMessage}</span>
            </div>
          )}

          {activeTab === "pets" && <PetsTab formData={formData} setFormData={setFormData} isSaving={isSaving} onReset={handleReset} onSave={handleSave} />}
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
              <a href="/api/export/todoist?partner=all" download="valencia_todoist.csv" className={SECONDARY_BUTTON}>
                <FileSpreadsheet className="w-[18px] h-[18px] shrink-0 text-cobalt" />
                <span>{t.shared.todoistExport}</span>
              </a>
            </div>
            <BackupCard />
          </section>
        </div>
      </div>

      <CalendarSubscriptionModal
        isOpen={isCalendarHubOpen}
        onClose={() => setIsCalendarHubOpen(false)}
      />
    </section>
  );
}

function PetsTab({ formData, setFormData, isSaving, onReset, onSave }: {
  formData: RelocationProfileData; setFormData: (data: RelocationProfileData) => void; isSaving: boolean; onReset: () => void; onSave: () => void;
}) {
  const { t } = useLanguage();
  return (
    <>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-petsCount" className={LABEL}>
              {t.wizard.petsCountLabel}
            </label>
            <input id="settings-petsCount"
              type="number"
              min="0"
              value={formData.petsCount}
              onChange={(e) => setFormData({ ...formData, petsCount: parseInt(e.target.value, 10) || 0 })}
              className={NUMBER_FIELD}
            />
          </div>
          <div>
            <label htmlFor="settings-petsType" className={LABEL}>
              {t.wizard.petsTypeLabel}
            </label>
            <select id="settings-petsType"
              value={formData.petsType}
              onChange={(e) => setFormData({ ...formData, petsType: e.target.value })}
              className={SELECT_FIELD}
            >
              <option value="cats">{t.shared.cats}</option>
              <option value="dogs">{t.shared.dogs}</option>
              <option value="mixed">{t.shared.mixed}</option>
              <option value="other">{t.shared.other}</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="settings-petNames" className={LABEL}>
            {t.wizard.petNamesLabel}
          </label>
          <input id="settings-petNames"
            type="text"
            value={formData.petNames || ""}
            onChange={(e) => setFormData({ ...formData, petNames: e.target.value })}
            placeholder={t.shared.petNamesPlaceholder}
            className={FIELD}
          />
        </div>

        <div className="bg-soft-cobalt rounded-control p-4 text-fs-sm text-text leading-relaxed">
          <strong>{t.shared.petRequirements}:</strong> {t.shared.petHelp}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
        <button onClick={onReset} disabled={isSaving} className={SECONDARY_BUTTON}>
          <RotateCcw className="w-4 h-4" />
          <span>{t.settings.resetDefaults}</span>
        </button>
        <button onClick={onSave} disabled={isSaving} className={PRIMARY_BUTTON}>
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{isSaving ? t.shared.saving : t.settings.saveChanges}</span>
        </button>
      </div>
    </>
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
