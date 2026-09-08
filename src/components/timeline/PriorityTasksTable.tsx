"use client";

import React, { useState, useTransition } from "react";
import { Milestone } from "@/db/schema";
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
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-100 text-pink-800 border border-pink-200">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
        👥 Both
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
      housing: "Housing & Solvency",
      pet_transit: "Pet Transit",
      road_trip: "Road Trip & Tolls",
      cargo: "Cargo & Freight",
      admin_legal: "Valencia Landing",
      finance: "Finance & Tax",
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
          <CheckCircle2 className="w-3.5 h-3.5" /> Done
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3.5 h-3.5" /> In Progress
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600 border border-stone-200">
        <Circle className="w-3.5 h-3.5 text-stone-400" /> Pending
      </span>
    );
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Table Header with Add Task Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-terracotta-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            Active Phase Priority Focus: {PHASE_NAMES[activePhaseId] || `Phase ${activePhaseId}`}
          </h3>
          <span className="text-xs font-mono font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
            {priorityTasks.length} Action Items
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-stone-700">
          <thead className="bg-stone-50/80 text-[11px] uppercase tracking-wider text-stone-500 font-mono border-b border-stone-200">
            <tr>
              <th className="py-2.5 px-3 w-10">Status</th>
              <th className="py-2.5 px-3">Milestone Action</th>
              <th className="py-2.5 px-3">Domain</th>
              <th className="py-2.5 px-3">Assigned</th>
              <th className="py-2.5 px-3">Deadline</th>
              <th className="py-2.5 px-3">State</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {priorityTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-stone-400">
                  No active tasks found in this phase for {selectedPartner === "all" ? "the whole family" : selectedPartner}.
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
                      title={task.status === "completed" ? "Mark incomplete" : "Mark completed"}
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
                    {task.targetDate || "Sprint Focus"}
                  </td>
                  <td className="py-3 px-3">{getStatusBadge(task.status || "pending")}</td>
                  <td className="py-2 px-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingTask(task)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
                        title="Edit Task"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${task.title}"?`)) {
                            handleDelete(task.id);
                          }
                        }}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                        title="Delete Task"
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
