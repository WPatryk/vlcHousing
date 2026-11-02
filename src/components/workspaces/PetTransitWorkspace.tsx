"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PetTransitStep } from "@/db/schema";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import {
  togglePetStepStatusAction,
  updatePetTransitStepAction,
  addPetTransitStepAction,
  deletePetTransitStepAction,
} from "@/app/actions";
import { PetTransitDossierModal } from "@/components/pet/PetTransitDossierModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { getValenciaEmergencyVetClinics, localizeVetSpecialty } from "@/lib/calculators/pet_transit_compliance";
import { fillTemplate, formatTripDate } from "@/lib/i18n/trip_format";
import {
  CheckCircle2,
  Circle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Plane,
  Train,
  FileCheck,
  HeartHandshake,
  Pencil,
  Trash2,
  Plus,
  Printer,
  PhoneCall,
  X,
} from "lucide-react";

interface PetTransitWorkspaceProps {
  petSteps: PetTransitStep[];
  selectedPartner: string;
  profile?: RelocationProfileData;
}

export function PetTransitWorkspace({ petSteps, selectedPartner, profile }: PetTransitWorkspaceProps) {
  const { t, language } = useLanguage();
  const copy = t.petTransit;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<PetTransitStep | null>(null);

  const handleToggle = (step: PetTransitStep, e: React.MouseEvent) => {
    e.stopPropagation();
    startTransition(async () => {
      await togglePetStepStatusAction(step.id, step.status || "pending");
      router.refresh();
    });
  };

  const handleDeleteStep = (id: number, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(fillTemplate(t.tasksUI.deleteConfirm, { title }))) {
      startTransition(async () => {
        await deletePetTransitStepAction(id);
        router.refresh();
      });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
        setEditingStep(null);
        setIsDossierModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const completedCount = petSteps.filter((s) => s.status === "completed").length;
  const progressPercent = Math.round((completedCount / Math.max(petSteps.length, 1)) * 100);
  const vetClinics = getValenciaEmergencyVetClinics();

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐾</span>
            <h2 className="text-lg font-serif font-bold text-stone-900">{t.petTransit.workspaceTitle}</h2>
            <span className="bg-pink-100 text-pink-800 border border-pink-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              {copy.ownerBadge}
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            {copy.workspaceSubtitle}
          </p>
          {profile && <p className="text-xs text-stone-500 mt-1">{fillTemplate(copy.petsInProfile, { count: profile.petsCount, type: profile.petsType })}{profile.petNames ? ` — ${profile.petNames}` : ""}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2 text-right shadow-2xs">
            <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">{copy.complianceReadiness}</div>
            <div className="text-base font-serif font-bold text-pink-700">
              {fillTemplate(copy.stepsProgress, { completed: completedCount, total: petSteps.length, percent: progressPercent })}
            </div>
          </div>

          <button
            onClick={() => setIsDossierModalOpen(true)}
            className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> {copy.officialPetPassBtn}
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[44px] bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> {t.petTransit.addStepBtn}
          </button>
        </div>
      </div>

      {/* Critical Legal Invariant Alert */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 text-xs shadow-2xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-amber-900">
              {t.petTransit.microchipAlertTitle}
            </h3>
            <p className="text-amber-800 leading-relaxed">
              {copy.microchipAlertDesc}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Compliance Steps Checklist */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-terracotta-600" /> {t.petTransit.actionChecklistTitle}
          </h3>
          <span className="text-xs text-stone-500 font-mono">
            {fillTemplate(copy.stepsDoneCount, { completed: completedCount, total: petSteps.length })}
          </span>
        </div>

        <div className="space-y-3">
          {petSteps.length === 0 && <p className="text-xs text-stone-500">{copy.emptySteps}</p>}
          {petSteps.map((step) => {
            const isDone = step.status === "completed";
            const isInProgress = step.status === "in_progress";

            return (
              <div
                key={step.id}
                className={`p-4 rounded-2xl border transition-all flex flex-wrap items-start justify-between gap-3 ${
                  isDone
                    ? "bg-sage-50/60 border-sage-200 text-stone-700"
                    : isInProgress
                    ? "bg-amber-50/60 border-amber-300 text-stone-900 shadow-2xs"
                    : "bg-stone-50/60 border-stone-200 text-stone-800 hover:bg-amber-50/40"
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    onClick={(e) => handleToggle(step, e)}
                    disabled={isPending}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center -mt-2 -ml-2 text-stone-400 hover:text-sage-600 transition-colors cursor-pointer p-2.5"
                    aria-pressed={isDone}
                    aria-label={fillTemplate(t.tasksUI.markDone, { title: step.title })}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-sage-600" />
                    ) : isInProgress ? (
                      <Clock className="w-5 h-5 text-amber-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-stone-400" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-bold text-xs ${isDone ? "line-through text-stone-400" : "text-stone-900"}`}>
                        {step.title}
                      </span>
                      {step.targetDate && (
                        <span className="text-[10px] font-mono text-stone-500 bg-white border border-stone-200 px-2 py-0.5 rounded-full shadow-2xs">
                          {fillTemplate(copy.targetDate, { date: formatTripDate(step.targetDate, language) })}
                        </span>
                      )}
                      {step.assignedTo && (
                        <span className="text-[10px] font-mono text-pink-700 bg-pink-50 border border-pink-200 px-2 py-0.5 rounded-full">
                          👤 {step.assignedTo === "Both" ? t.common.both : step.assignedTo}
                        </span>
                      )}
                    </div>
                    {step.description && (
                      <p className="text-xs text-stone-600 leading-relaxed">{step.description}</p>
                    )}
                    {step.notes && (
                      <p className="text-[11px] text-stone-500 bg-stone-100/80 border border-stone-200/60 px-2.5 py-1 rounded-xl">
                        📝 {step.notes}
                      </p>
                    )}
                    {step.complianceRule && (
                      <p className="text-[11px] text-pink-800 font-medium bg-pink-50 border border-pink-200 px-2.5 py-0.5 rounded-full inline-block">
                        ⚖️ {step.complianceRule}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase whitespace-nowrap font-mono ${
                      isDone
                        ? "bg-sage-100 text-sage-800 border border-sage-200"
                        : isInProgress
                        ? "bg-amber-100 text-amber-900 border border-amber-200"
                        : "bg-stone-100 text-stone-600 border border-stone-200"
                    }`}
                  >
                    {isDone ? copy.statusCompleted : isInProgress ? copy.statusInProgress : copy.statusPending}
                  </span>
                  <button
                    onClick={() => setEditingStep(step)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-800 p-2 rounded-xl hover:bg-stone-200/60 transition-colors cursor-pointer"
                    aria-label={`${t.common.edit}: ${step.title}`}
                    title={`${t.common.edit}: ${step.title}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteStep(step.id, step.title, e)}
                    disabled={isPending}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                    aria-label={`${t.common.delete}: ${step.title}`}
                    title={`${t.common.delete}: ${step.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Carrier & Routing Comparison Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Airline Comparison Card */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 text-xs space-y-3 shadow-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-stone-900 border-b border-stone-200 pb-2.5">
            <Plane className="w-4 h-4 text-sky-600" /> {copy.flightsTitle}
          </div>
          <div className="space-y-2.5">
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-sky-900 font-bold">✈️ {copy.lotTitle}</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                {copy.lotBody}
              </p>
            </div>
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-amber-900 font-bold">✈️ {copy.lufthansaTitle}</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                {copy.lufthansaBody}
              </p>
            </div>
            <div className="bg-red-50 p-2.5 rounded-xl border border-red-200 text-[11px] text-red-800">
              ⛔ {copy.lowCostNote}
            </div>
          </div>
        </div>

        {/* Renfe High Speed Train Option */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 text-xs space-y-3 shadow-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-stone-900 border-b border-stone-200 pb-2.5">
            <Train className="w-4 h-4 text-sage-600" /> {copy.trainTitle}
          </div>
          <div className="space-y-2.5">
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-sage-900 font-bold">🚄 {copy.trainOptionTitle}</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                {copy.trainBody}
              </p>
            </div>
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-amber-900 font-bold">🏛️ {copy.riviaCardTitle}</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                {copy.riviaCardBody}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Step Modal */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.addModalTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                🐾 {copy.addModalTitle}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await addPetTransitStepAction({
                    title: fd.get("title") as string,
                    targetDate: fd.get("targetDate") as string,
                    assignedTo: fd.get("assignedTo") as string,
                    status: fd.get("status") as string,
                    description: fd.get("description") as string,
                    complianceRule: fd.get("complianceRule") as string,
                    notes: fd.get("notes") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-title">{copy.fieldTitle}</label>
                <input
                  id="pet-add-title"
                  name="title"
                  required
                  placeholder={copy.fieldTitlePlaceholder}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-target-date">{copy.fieldTargetDate}</label>
                  <input
                    id="pet-add-target-date"
                    name="targetDate"
                    type="date"
                    className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-assigned">{copy.fieldAssigned}</label>
                  <select
                    id="pet-add-assigned"
                    name="assignedTo"
                    defaultValue="Marlena"
                    className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Marlena">Marlena</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Both">{t.common.both}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-status">{copy.fieldStatus}</label>
                <select
                  id="pet-add-status"
                  name="status"
                  defaultValue="pending"
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                >
                  <option value="pending">{copy.statusPending}</option>
                  <option value="in_progress">{copy.statusInProgress}</option>
                  <option value="completed">{copy.statusCompleted}</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-description">{copy.fieldDescription}</label>
                <input
                  id="pet-add-description"
                  name="description"
                  placeholder={copy.fieldDescriptionPlaceholder}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-rule">{copy.fieldRule}</label>
                <input
                  id="pet-add-rule"
                  name="complianceRule"
                  placeholder={copy.fieldRulePlaceholder}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-add-notes">{copy.fieldNotes}</label>
                <textarea
                  id="pet-add-notes"
                  name="notes"
                  rows={2}
                  placeholder={copy.fieldNotesPlaceholder}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {copy.saveStep}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Step Modal */}
      {editingStep && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fillTemplate(copy.editModalTitle, { title: editingStep.title })}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingStep(null);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> {fillTemplate(copy.editModalTitle, { title: editingStep.title })}
              </h3>
              <button
                onClick={() => setEditingStep(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await updatePetTransitStepAction(editingStep.id, {
                    title: fd.get("title") as string,
                    targetDate: fd.get("targetDate") as string,
                    assignedTo: fd.get("assignedTo") as string,
                    status: fd.get("status") as string,
                    description: fd.get("description") as string,
                    complianceRule: fd.get("complianceRule") as string,
                    notes: fd.get("notes") as string,
                  });
                  setEditingStep(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-title">{copy.fieldTitle}</label>
                <input
                  id="pet-edit-title"
                  name="title"
                  required
                  defaultValue={editingStep.title}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-target-date">{copy.fieldTargetDate}</label>
                  <input
                    id="pet-edit-target-date"
                    name="targetDate"
                    type="date"
                    defaultValue={editingStep.targetDate || ""}
                    className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-assigned">{copy.fieldAssigned}</label>
                  <select
                    id="pet-edit-assigned"
                    name="assignedTo"
                    defaultValue={editingStep.assignedTo || "Marlena"}
                    className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Marlena">Marlena</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Both">{t.common.both}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-status">{copy.fieldStatus}</label>
                <select
                  id="pet-edit-status"
                  name="status"
                  defaultValue={editingStep.status || "pending"}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                >
                  <option value="pending">{copy.statusPending}</option>
                  <option value="in_progress">{copy.statusInProgress}</option>
                  <option value="completed">{copy.statusCompleted}</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-description">{copy.fieldDescription}</label>
                <input
                  id="pet-edit-description"
                  name="description"
                  defaultValue={editingStep.description || ""}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-rule">{copy.fieldRule}</label>
                <input
                  id="pet-edit-rule"
                  name="complianceRule"
                  defaultValue={editingStep.complianceRule || ""}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1" htmlFor="pet-edit-notes">{copy.fieldNotes}</label>
                <textarea
                  id="pet-edit-notes"
                  name="notes"
                  rows={2}
                  defaultValue={editingStep.notes || ""}
                  placeholder={copy.fieldNotesPlaceholder}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingStep(null)}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 24/7 Emergency Veterinary Hospitals in Valencia */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {copy.emergencyClinicsTitle}
            </h3>
          </div>
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono">
            {copy.clinicsBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {vetClinics.map((clinic, idx) => (
            <div key={idx} className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 text-xs space-y-1.5 shadow-2xs">
              <div className="flex justify-between items-start">
                <strong className="text-stone-900 font-bold block">{clinic.name}</strong>
                {clinic.is24hEmergency && (
                  <span className="bg-rose-100 text-rose-800 border border-rose-200 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded">
                    {copy.clinicOpen24h}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-500">📍 {clinic.address}</p>
              <a
                href={`tel:${clinic.phone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center gap-1 min-h-[44px] text-emerald-700 hover:text-emerald-900 font-mono font-bold text-xs cursor-pointer"
              >
                <PhoneCall className="w-3 h-3" /> {clinic.phone}
              </a>
              <div className="pt-1 flex flex-wrap gap-1">
                {clinic.specialties.map((spec, sIdx) => (
                  <span key={sIdx} className="bg-white border border-stone-200 text-[9px] text-stone-600 px-1.5 py-0.5 rounded">
                    {localizeVetSpecialty(spec, language)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Official Pet Transit Dossier Modal */}
      <PetTransitDossierModal
        isOpen={isDossierModalOpen}
        onClose={() => setIsDossierModalOpen(false)}
      />
    </div>
  );
}
