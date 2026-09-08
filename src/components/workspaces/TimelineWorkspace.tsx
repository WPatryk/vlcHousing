"use client";

import React, { useState, useTransition, useEffect } from "react";
import { Milestone } from "@/db/schema";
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

interface TimelineWorkspaceProps {
  milestones: Milestone[];
  selectedPartner: string;
  activePhaseId?: number;
}

export function TimelineWorkspace({
  milestones,
  selectedPartner,
  activePhaseId = 2,
}: TimelineWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | "all">(
    activePhaseId || "all"
  );
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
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
    const statusLabel = nextStatus === "completed" ? "completed" : "pending";

    startTransition(async () => {
      await toggleMilestoneStatusAction(task.id, currentStatus);
    });

    showToast({
      message: `Task "${task.title}" marked as ${statusLabel}`,
      type: nextStatus === "completed" ? "success" : "info",
      action: {
        label: "Undo",
        onClick: async () => {
          startTransition(async () => {
            await toggleMilestoneStatusAction(task.id, nextStatus);
          });
        },
      },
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
    startTransition(async () => {
      await addMilestoneAction(data);
    });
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
    startTransition(async () => {
      await updateMilestoneAction(id, data);
    });
  };

  const handleDelete = async (id: number) => {
    startTransition(async () => {
      await deleteMilestoneAction(id);
    });
  };

  const getPartnerBadge = (assignedTo: string | null) => {
    const partner = assignedTo || "Both";
    if (partner === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 font-mono">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 text-pink-800 border border-pink-200 font-mono">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 font-mono">
        👥 Both
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> Completed
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
          <Clock className="w-3.5 h-3.5 text-amber-600" /> In Progress
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
        <Circle className="w-3 h-3 text-stone-400" /> Pending
      </span>
    );
  };

  const icsUrl = `/api/export/calendar?partner=${selectedPartner}`;
  const todoistUrl = `/api/export/todoist?partner=${selectedPartner}`;

  return (
    <div className="space-y-6">
      {/* Top Header & Dynamic Export Triggers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">Relocation Timeline & Milestone Pipeline</h2>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Reverse-scheduled roadmap from Warsaw exit to Valencia landing registrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Milestone
          </button>
          <button
            onClick={() => setIsCalendarHubOpen(true)}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
          >
            <Calendar className="w-3.5 h-3.5" /> Webcal & .ICS Hub
          </button>
          <a
            href={todoistUrl}
            download
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-sage-600" /> Export Todoist CSV
          </a>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200/90 p-4 rounded-2xl shadow-2xs">
        {/* Phase Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-stone-500 uppercase px-1 flex items-center gap-1 font-mono">
            <Filter className="w-3 h-3 text-stone-400" /> Phase:
          </span>
          <button
            onClick={() => setSelectedPhaseFilter("all")}
            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              selectedPhaseFilter === "all" ? "bg-stone-900 text-white shadow-2xs" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            All Phases
          </button>
          {[1, 2, 3, 4].map((id) => (
            <button
              key={id}
              onClick={() => setSelectedPhaseFilter(id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                selectedPhaseFilter === id ? "bg-stone-900 text-white shadow-2xs" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              Phase {id}
            </button>
          ))}
        </div>

        {/* Track Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-stone-500 uppercase px-1 font-mono">Track:</span>
          {["all", "housing", "cargo", "pet_transit", "road_trip", "admin_legal", "finance"].map((track) => (
            <button
              key={track}
              onClick={() => setSelectedTrackFilter(track)}
              className={`px-3 py-1 rounded-full text-xs font-semibold capitalize cursor-pointer transition-all ${
                selectedTrackFilter === track ? "bg-amber-100 text-amber-900 border border-amber-300 font-bold" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {track.replace("_", " ")}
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
                <th className="py-2.5 px-3">Phase & Title</th>
                <th className="py-2.5 px-3">Track</th>
                <th className="py-2.5 px-3">Target Date</th>
                <th className="py-2.5 px-3">Assigned To</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredMilestones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-400">
                    No milestone tasks found matching current filters.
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
                          className="text-stone-400 hover:text-sage-600 cursor-pointer p-1 rounded-full hover:bg-stone-100"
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
                          {m.phase}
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
                          {m.track.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-stone-700">
                        {m.targetDate}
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
                            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit Milestone"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete "${m.title}"?`)) {
                                handleDelete(m.id);
                              }
                            }}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Milestone"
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
