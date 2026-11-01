"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Milestone } from "@/db/schema";
import { showTaskStatusToast } from "@/lib/ui/task_toast";
import { translations } from "@/lib/i18n/translations";
import { showToast } from "@/lib/ui/toast_store";
import {
  toggleMilestoneStatusAction,
  addMilestoneAction,
  updateMilestoneAction,
  deleteMilestoneAction,
} from "@/app/actions";
import {
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { AddMilestoneModal, EditMilestoneModal } from "./MilestoneModals";
import { PHASE_NAMES, filterMilestones } from "@/lib/milestones/milestone_filters";
import { formatTripDate } from "@/lib/i18n/trip_format";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface PriorityTasksTableProps {
  milestones: Milestone[];
  selectedPartner: string;
  activePhaseId?: number;
}

export function PriorityTasksTable({
  milestones,
  selectedPartner,
  activePhaseId = 2,
}: PriorityTasksTableProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Milestone | null>(null);

  // Filter tasks by active phase and selected partner using shared domain filter
  const priorityTasks = filterMilestones(milestones, {
    phaseId: activePhaseId,
    partner: selectedPartner,
  });

  const handleToggle = (task: Milestone) => {
    const currentStatus = task.status || "pending";
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    const undo = async () => {
      try {
        await toggleMilestoneStatusAction(task.id, nextStatus);
        router.refresh();
      } catch {
        showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
      }
    };
    startTransition(async () => {
      try {
        await toggleMilestoneStatusAction(task.id, currentStatus);
        router.refresh();
        showTaskStatusToast({ title: task.title, status: nextStatus, onUndo: undo });
      } catch {
        showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
      }
    });
  };

  const handleAdd = async (data: {
    title: string;
    phaseId: number;
    track: string;
    targetDate: string;
    description?: string;
    priority: string;
    assignedTo: string;
    isPriorityT30: boolean;
  }) => {
    await addMilestoneAction(data);
    router.refresh();
  };

  const handleUpdate = async (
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
  ) => {
    await updateMilestoneAction(id, data);
    router.refresh();
  };

  const handleDelete = async (id: number) => {
    await deleteMilestoneAction(id);
    router.refresh();
  };

  const getPartnerBadge = (assignedTo: string | null) => {
    const partner = assignedTo || "Both";
    if (partner === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
          👤 {t.common.patryk}
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-100 text-pink-800 border border-pink-200">
          👩 {t.common.marlena}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
        👥 {t.common.both}
      </span>
    );
  };

  const getTrackBadge = (track: string) => {
    const colors: Record<string, string> = {
      housing: "bg-amber-100 text-amber-900 border-amber-200",
      pet_transit: "bg-pink-100 text-pink-900 border-pink-200",
      road_trip: "bg-sky-100 text-sky-900 border-sky-200",
      cargo: "bg-emerald-100 text-emerald-900 border-emerald-200",
      admin_legal: "bg-stone-200 text-stone-800 border-stone-300",
      finance: "bg-teal-100 text-teal-900 border-teal-200",
    };

    const labelMap: Record<string, string> = {
      housing: t.timeline.trackHousing,
      pet_transit: t.timeline.trackPetTransit,
      road_trip: t.timeline.trackRoadTrip,
      cargo: t.timeline.trackCargo,
      admin_legal: t.timeline.trackAdminLegal,
      finance: t.timeline.trackFinance,
    };

    return (
      <span
        className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
          colors[track] || "bg-stone-100 text-stone-700 border-stone-200"
        }`}
      >
        {labelMap[track] || track}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sage-100 text-sage-800 border border-sage-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> {t.common.done}
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3.5 h-3.5" /> {t.common.inProgress}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600 border border-stone-200">
        <Circle className="w-3.5 h-3.5 text-stone-400" /> {t.common.pending}
      </span>
    );
  };

  const phaseNameMap: Record<number, string> = {
    1: t.phases.phase1,
    2: t.phases.phase2,
    3: t.phases.phase3,
    4: t.phases.phase4,
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Table Header with Add Task Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-terracotta-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            {t.missionControl.priorityFocusTitle} {phaseNameMap[activePhaseId] || t.timeline.phaseNumber.replace("{id}", String(activePhaseId))}
          </h3>
          <span className="text-xs font-mono font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
            {t.overviewUI.important} {priorityTasks.length.toLocaleString(language)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t.common.addTask}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-stone-700">
          <thead className="bg-stone-50/80 text-[11px] uppercase tracking-wider text-stone-500 font-mono border-b border-stone-200">
            <tr>
              <th className="py-2.5 px-3 w-10">{t.common.status}</th>
              <th className="py-2.5 px-3">{t.timeline.colPhaseTitle}</th>
              <th className="py-2.5 px-3">{t.common.domain}</th>
              <th className="py-2.5 px-3">{t.common.assigned}</th>
              <th className="py-2.5 px-3">{t.common.deadline}</th>
              <th className="py-2.5 px-3">{t.common.status}</th>
              <th className="py-2.5 px-3 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {priorityTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-stone-400">
                  {t.timeline.emptyMilestones}
                </td>
              </tr>
            ) : (
              priorityTasks.map((task) => (
                <tr
                  key={task.id}
                  className={`hover:bg-amber-50/40 transition-colors group ${
                    task.status === "completed" ? "opacity-60 bg-stone-50/40" : ""
                  }`}
                >
                  <td className="py-2 px-2">
                    <button
                      onClick={() => handleToggle(task)}
                      disabled={isPending}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer text-stone-400 hover:text-terracotta-600 transition-colors p-2.5"
                      aria-label={(task.status === "completed" ? t.tasksUI.markPending : t.tasksUI.markDone).replace("{title}", () => task.title)}
                    >
                      {task.status === "completed" ? (
                        <CheckCircle2 className="w-4 h-4 text-sage-600" />
                      ) : (
                        <Circle className="w-4 h-4 text-stone-400 hover:text-terracotta-600" />
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-stone-900">{task.title}</div>
                    {task.description && (
                      <div className="text-[11px] text-stone-500 mt-0.5 line-clamp-1">
                        {task.description}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">{getTrackBadge(task.track)}</td>
                  <td className="py-3 px-3">{getPartnerBadge(task.assignedTo)}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-stone-600">
                    {task.targetDate ? formatTripDate(task.targetDate, language) : t.tasksUI.noDate}
                  </td>
                  <td className="py-3 px-3">{getStatusBadge(task.status || "pending")}</td>
                  <td className="py-2 px-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingTask(task)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
                        title={t.common.edit}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`${t.common.delete} "${task.title}"?`)) {
                            handleDelete(task.id).catch(() => {
                                  showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
                                });
                          }
                        }}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                        title={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Task Modal */}
      <AddMilestoneModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activePhaseId={activePhaseId}
        onAdd={handleAdd}
        isPending={isPending}
      />

      {/* Edit Task Modal */}
      <EditMilestoneModal
        task={editingTask}
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        isPending={isPending}
      />
    </div>
  );
}
