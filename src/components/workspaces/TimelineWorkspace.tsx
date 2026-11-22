"use client";

import React, { useState, useTransition, useEffect } from "react";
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
  Calendar,
  Download,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  Flame,
  FileSpreadsheet,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { AddMilestoneModal, EditMilestoneModal } from "../timeline/MilestoneModals";
import { CalendarSubscriptionModal } from "../timeline/CalendarSubscriptionModal";
import { filterMilestones } from "@/lib/milestones/milestone_filters";
import { formatTripDate } from "@/lib/i18n/trip_format";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface TimelineWorkspaceProps {
  milestones: Milestone[];
  selectedPartner: string;
  activePhaseId?: number;
  addTaskRequest?: number;
}

export function TimelineWorkspace({
  milestones,
  selectedPartner,
  activePhaseId = 2,
  addTaskRequest = 0,
}: TimelineWorkspaceProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | "all">(
    activePhaseId || "all"
  );
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [handledAddTaskRequest, setHandledAddTaskRequest] = useState(0);
  if (addTaskRequest !== handledAddTaskRequest) {
    setHandledAddTaskRequest(addTaskRequest);
    if (addTaskRequest > 0) setIsAddModalOpen(true);
  }
  const [isCalendarHubOpen, setIsCalendarHubOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Milestone | null>(null);

  useEffect(() => {
    if (activePhaseId) {
      setSelectedPhaseFilter(activePhaseId);
    }
  }, [activePhaseId]);

  const filteredMilestones = filterMilestones(milestones, {
    phaseId: selectedPhaseFilter,
    track: selectedTrackFilter,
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
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 font-mono">
          👤 {t.common.patryk}
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 text-pink-800 border border-pink-200 font-mono">
          👩 {t.common.marlena}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 font-mono">
        👥 {t.common.both}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> {t.common.completed}
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
          <Clock className="w-3.5 h-3.5 text-amber-600" /> {t.common.inProgress}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
        <Circle className="w-3 h-3 text-stone-400" /> {t.common.pending}
      </span>
    );
  };

  const getTrackName = (track: string) => {
    const map: Record<string, string> = {
      all: t.timeline.allTracks,
      housing: t.timeline.trackHousing,
      cargo: t.timeline.trackCargo,
      pet_transit: t.timeline.trackPetTransit,
      road_trip: t.timeline.trackRoadTrip,
      admin_legal: t.timeline.trackAdminLegal,
      finance: t.timeline.trackFinance,
    };
    return map[track] || track.replace("_", " ");
  };

  const todoistUrl = `/api/export/todoist?partner=${selectedPartner}`;

  return (
    <div data-testid="timeline-workspace" className="space-y-6">
      {/* Top Header & Dynamic Export Triggers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">{t.timeline.workspaceTitle}</h2>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            {t.timeline.workspaceSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[44px] bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t.timeline.addMilestoneBtn}
          </button>
          <button
            onClick={() => setIsCalendarHubOpen(true)}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Calendar className="w-3.5 h-3.5" /> {t.timeline.calendarHubBtn}
          </button>
          <a
            href={todoistUrl}
            download
            className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-sage-600" /> {t.timeline.exportTodoistBtn}
          </a>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200/90 p-4 rounded-2xl shadow-2xs">
        {/* Phase Filter */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-bold text-stone-500 uppercase px-1 flex items-center gap-1 font-mono">
            <Filter className="w-3 h-3 text-stone-400" /> {t.timeline.filterPhase}
          </span>
          <button
            onClick={() => setSelectedPhaseFilter("all")}
            className={`min-h-[44px] min-w-[44px] px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              selectedPhaseFilter === "all" ? "bg-stone-900 text-white shadow-2xs" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            {t.timeline.allPhases}
          </button>
          {[1, 2, 3, 4].map((id) => (
            <button
              key={id}
              onClick={() => setSelectedPhaseFilter(id)}
              className={`min-h-[44px] min-w-[44px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                selectedPhaseFilter === id ? "bg-stone-900 text-white shadow-2xs" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {t.timeline.phaseNumber.replace("{id}", String(id))}
            </button>
          ))}
        </div>

        {/* Track Filter */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-bold text-stone-500 uppercase px-1 font-mono">{t.timeline.filterTrack}</span>
          {["all", "housing", "cargo", "pet_transit", "road_trip", "admin_legal", "finance"].map((track) => (
            <button
              key={track}
              onClick={() => setSelectedTrackFilter(track)}
              className={`min-h-[44px] min-w-[44px] px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                selectedTrackFilter === track ? "bg-amber-100 text-amber-900 border border-amber-300 font-bold" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {getTrackName(track)}
            </button>
          ))}
        </div>
      </div>

      {/* Full Milestones Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3 w-8"></th>
                <th className="py-2.5 px-3">{t.timeline.colPhaseTitle}</th>
                <th className="py-2.5 px-3">{t.timeline.colTrack}</th>
                <th className="py-2.5 px-3">{t.timeline.colTargetDate}</th>
                <th className="py-2.5 px-3">{t.timeline.colAssignedTo}</th>
                <th className="py-2.5 px-3">{t.timeline.colStatus}</th>
                <th className="py-2.5 px-3 text-right">{t.timeline.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredMilestones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-400">
                    {t.timeline.emptyMilestones}
                  </td>
                </tr>
              ) : (
                filteredMilestones.map((m) => {
                  const isCompleted = m.status === "completed";

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-amber-50/30 transition-colors group ${
                        isCompleted ? "opacity-60 bg-stone-50/50" : ""
                      }`}
                    >
                      <td className="py-3 px-3">
                        <button
                          onClick={() => handleToggle(m)}
                          disabled={isPending}
                          aria-label={(isCompleted ? t.tasksUI.markPending : t.tasksUI.markDone).replace("{title}", () => m.title)}
                          className="min-h-[44px] min-w-[44px] text-stone-400 hover:text-sage-600 cursor-pointer p-1 rounded-full hover:bg-stone-100"
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-sage-600" />
                          ) : (
                            <Circle className="w-4 h-4 text-stone-400 hover:text-stone-600" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[10px] font-bold text-terracotta-700 uppercase tracking-wider font-mono">
                          {({ 1: t.phases.phase1, 2: t.phases.phase2, 3: t.phases.phase3, 4: t.phases.phase4 } as Record<number, string>)[m.phaseId] || m.phase}
                        </div>
                        <div className={`font-bold text-sm mt-0.5 ${isCompleted ? "line-through text-stone-400" : "text-stone-900"}`}>
                          {m.title}
                        </div>
                        {m.description && (
                          <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">{m.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200 uppercase font-mono">
                          {getTrackName(m.track)}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-stone-700">
                        {formatTripDate(m.targetDate, language)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getPartnerBadge(m.assignedTo)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getStatusBadge(m.status || "pending")}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditingTask(m)}
                            className="min-h-[44px] min-w-[44px] p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                            title={t.common.edit}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`${t.common.delete} "${m.title}"?`)) {
                                handleDelete(m.id).catch(() => {
                                  showToast({ type: "error", message: (language) => translations[language].tasksUI.failed });
                                });
                              }
                            }}
                            className="min-h-[44px] min-w-[44px] p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title={t.common.delete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Task Modal */}
      <AddMilestoneModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activePhaseId={typeof selectedPhaseFilter === "number" ? selectedPhaseFilter : 2}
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

      {/* Calendar Subscription Hub Modal */}
      <CalendarSubscriptionModal
        isOpen={isCalendarHubOpen}
        onClose={() => setIsCalendarHubOpen(false)}
        defaultPartner={selectedPartner}
      />
    </div>
  );
}
