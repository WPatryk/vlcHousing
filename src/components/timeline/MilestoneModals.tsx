"use client";

import { useLanguage } from "@/lib/i18n/LanguageContext";
import React, { useState } from "react";
import { Milestone } from "@/db/schema";
import { X, Plus, Edit2, Trash2 } from "lucide-react";

interface AddMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePhaseId: number;
  onAdd: (data: {
    title: string;
    phaseId: number;
    track: string;
    targetDate: string;
    description?: string;
    priority: string;
    assignedTo: string;
    isPriorityT30: boolean;
  }) => Promise<void>;
  isPending: boolean;
}

export function AddMilestoneModal({
  isOpen,
  onClose,
  activePhaseId,
  onAdd,
  isPending,
}: AddMilestoneModalProps) {
  const { t } = useLanguage();
  const [hasInputError, setHasInputError] = useState(false);
  const [hasSaveError, setHasSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = isPending || isSaving;
  const [title, setTitle] = useState("");
  const [phaseId, setPhaseId] = useState(activePhaseId);
  const [track, setTrack] = useState("housing");
  const [targetDate, setTargetDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("high");
  const [assignedTo, setAssignedTo] = useState("Both");
  const [isPriorityT30, setIsPriorityT30] = useState(true);

  const titleRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    return () => opener?.focus();
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) { setHasInputError(false); setHasSaveError(false); return; }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasInputError(false);
    if (!title.trim() || !targetDate) { setHasInputError(true); return; }

    setHasSaveError(false);
    setIsSaving(true);
    try {
    await onAdd({
      title: title.trim(),
      phaseId: Number(phaseId),
      track,
      targetDate,
      description: description.trim() || undefined,
      priority,
      assignedTo,
      isPriorityT30,
    });
    setTitle("");
    setDescription("");
    onClose();
    } catch { setHasSaveError(true); } finally { setIsSaving(false); }
  };

  return (
    <div
      data-testid="task-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={t.tasksUI.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              {t.tasksUI.add}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
          <p hidden={!hasInputError} role="alert" className="text-rose-700">{t.tasksUI.titleRequired}</p>
          <p hidden={!hasSaveError} role="alert" className="text-rose-700">{t.tasksUI.failed}</p>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.title}
            </label>
            <input ref={titleRef} aria-label={t.tasksUI.title}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.tasksUI.titleHint}
              className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.stage}
            </label>
            <select aria-label={t.tasksUI.stage}
                value={phaseId}
                onChange={(e) => setPhaseId(Number(e.target.value))}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value={1}>{t.phases.phase1}</option>
                <option value={2}>{t.phases.phase2}</option>
                <option value={3}>{t.phases.phase3}</option>
                <option value={4}>{t.phases.phase4}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.topic}
            </label>
            <select aria-label={t.tasksUI.topic}
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="housing">{t.timeline.trackHousing}</option>
                <option value="cargo">{t.timeline.trackCargo}</option>
                <option value="pet_transit">{t.timeline.trackPetTransit}</option>
                <option value="road_trip">{t.timeline.trackRoadTrip}</option>
                <option value="admin_legal">{t.timeline.trackAdminLegal}</option>
                <option value="finance">{t.timeline.trackFinance}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.owner}
            </label>
            <select aria-label={t.tasksUI.owner}
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="Patryk">Patryk</option>
                <option value="Marlena">Marlena</option>
                <option value="Both">{t.common.both}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.priority}
            </label>
            <select aria-label={t.tasksUI.priority}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="high">{t.common.high}</option>
                <option value="medium">{t.common.medium}</option>
                <option value="low">{t.common.low}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.date}
            </label>
            <input aria-label={t.tasksUI.date}
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.notes}
            </label>
            <textarea aria-label={t.tasksUI.notes}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.tasksUI.notesHint}
              className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="min-h-[44px] flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isPriorityT30"
              checked={isPriorityT30}
              onChange={(e) => setIsPriorityT30(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500"
            />
            <label htmlFor="isPriorityT30" className="min-h-[44px] flex items-center text-stone-600 font-medium">
              {t.tasksUI.overview}
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-stone-600 hover:bg-stone-100 font-semibold transition-colors cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-stone-900 text-white font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
            >
              {isSaving ? t.tasksUI.adding : t.tasksUI.add}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditMilestoneModalProps {
  task: Milestone | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (
    id: number,
    data: {
      title?: string;
      phaseId?: number;
      track?: string;
      targetDate?: string;
      description?: string;
      priority?: string;
      assignedTo?: string;
      status?: string;
      isPriorityT30?: boolean;
    }
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  isPending: boolean;
}

export function EditMilestoneModal({
  task,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
  isPending,
}: EditMilestoneModalProps) {
  const { t } = useLanguage();
  const [hasInputError, setHasInputError] = useState(false);
  const [hasSaveError, setHasSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = isPending || isSaving;
  const [title, setTitle] = useState(task?.title || "");
  const [phaseId, setPhaseId] = useState(task?.phaseId || 2);
  const [track, setTrack] = useState(task?.track || "housing");
  const [targetDate, setTargetDate] = useState(
    task?.targetDate || new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [assignedTo, setAssignedTo] = useState(task?.assignedTo || "Both");
  const [status, setStatus] = useState(task?.status || "pending");
  const [isPriorityT30, setIsPriorityT30] = useState(
    task?.isPriorityT30 !== false
  );

  React.useEffect(() => {
    if (task) {
      setTitle(task.title);
      setPhaseId(task.phaseId);
      setTrack(task.track);
      setTargetDate(task.targetDate || new Date().toISOString().split("T")[0]);
      setDescription(task.description || "");
      setPriority(task.priority || "medium");
      setAssignedTo(task.assignedTo || "Both");
      setStatus(task.status || "pending");
      setIsPriorityT30(task.isPriorityT30 !== false);
    }
  }, [task]);

  React.useEffect(() => {
    if (!isOpen) { setHasInputError(false); setHasSaveError(false); return; }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasInputError(false);
    if (!title.trim() || !targetDate) { setHasInputError(true); return; }

    setHasSaveError(false);
    setIsSaving(true);
    try {
    await onUpdate(task.id, {
      title: title.trim(),
      phaseId: Number(phaseId),
      track,
      targetDate,
      description: description.trim() || undefined,
      priority,
      assignedTo,
      status,
      isPriorityT30,
    });
    onClose();
    } catch { setHasSaveError(true); } finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (window.confirm(t.tasksUI.deleteConfirm.replace("{title}", () => task.title))) {
      try {
        await onDelete(task.id);
        onClose();
      } catch { setHasSaveError(true); }
    }
  };

  return (
    <div
      data-testid="task-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={t.tasksUI.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-900 flex items-center justify-center font-bold">
              <Edit2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              {t.tasksUI.edit}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
          <p hidden={!hasInputError} role="alert" className="text-rose-700">{t.tasksUI.titleRequired}</p>
          <p hidden={!hasSaveError} role="alert" className="text-rose-700">{t.tasksUI.failed}</p>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.title}
            </label>
            <input aria-label={t.tasksUI.title}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.stage}
            </label>
            <select aria-label={t.tasksUI.stage}
                value={phaseId}
                onChange={(e) => setPhaseId(Number(e.target.value))}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value={1}>{t.phases.phase1}</option>
                <option value={2}>{t.phases.phase2}</option>
                <option value={3}>{t.phases.phase3}</option>
                <option value={4}>{t.phases.phase4}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.topic}
            </label>
            <select aria-label={t.tasksUI.topic}
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="housing">{t.timeline.trackHousing}</option>
                <option value="cargo">{t.timeline.trackCargo}</option>
                <option value="pet_transit">{t.timeline.trackPetTransit}</option>
                <option value="road_trip">{t.timeline.trackRoadTrip}</option>
                <option value="admin_legal">{t.timeline.trackAdminLegal}</option>
                <option value="finance">{t.timeline.trackFinance}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.owner}
            </label>
            <select aria-label={t.tasksUI.owner}
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="Patryk">Patryk</option>
                <option value="Marlena">Marlena</option>
                <option value="Both">{t.common.both}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.priority}
            </label>
            <select aria-label={t.tasksUI.priority}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="high">{t.common.high}</option>
                <option value="medium">{t.common.medium}</option>
                <option value="low">{t.common.low}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.common.status}
            </label>
            <select aria-label={t.common.status}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="pending">{t.common.pending}</option>
                <option value="in_progress">{t.common.inProgress}</option>
                <option value="completed">{t.common.completed}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.date}
            </label>
            <input aria-label={t.tasksUI.date}
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="editIsPriorityT30"
                checked={isPriorityT30}
                onChange={(e) => setIsPriorityT30(e.target.checked)}
                className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500"
              />
              <label htmlFor="editIsPriorityT30" className="min-h-[44px] flex items-center text-stone-600 font-medium">
                {t.tasksUI.overview}
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t.tasksUI.notes}
            </label>
            <textarea aria-label={t.tasksUI.notes}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.tasksUI.notesHint}
              className="min-h-[44px] w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-800 font-semibold px-3 py-2 min-h-[44px] rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> {t.common.delete}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-stone-600 hover:bg-stone-100 font-semibold transition-colors cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-stone-900 text-white font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
              >
                {isSaving ? t.shared.saving : t.common.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
