"use client";

import React, { useTransition } from "react";
import { Milestone } from "@/db/schema";
import { toggleMilestoneStatusAction } from "@/app/actions";
import { CheckCircle2, Circle, Clock, Flame, Sparkles } from "lucide-react";

interface PriorityTasksTableProps {
  milestones: Milestone[];
  selectedPartner: string;
}

export function PriorityTasksTable({ milestones, selectedPartner }: PriorityTasksTableProps) {
  const [isPending, startTransition] = useTransition();

  // Filter priority T-30 tasks and by partner
  const priorityTasks = milestones.filter((m) => {
    if (!m.isPriorityT30 && m.phaseId !== 2) return false;

    if (selectedPartner === "all") return true;
    const assigned = (m.assignedTo || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return assigned === target || assigned === "both";
  });

  const handleToggle = (task: Milestone) => {
    startTransition(async () => {
      await toggleMilestoneStatusAction(task.id, task.status || "pending");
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
      {/* Table Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-terracotta-600" />
          <h3 className="text-sm font-serif font-bold text-stone-900">
            Active Phase Priority Focus (T-30 Days)
          </h3>
          <span className="text-xs font-mono font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
            {priorityTasks.length} Action Items
          </span>
        </div>
        <span className="text-xs text-stone-500 font-serif italic">
          High-urgency sprint items for Warsaw exit & Valencia landing
        </span>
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
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {priorityTasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-stone-400">
                  No active priority tasks found for {selectedPartner === "all" ? "the whole family" : selectedPartner}.
                </td>
              </tr>
            ) : (
              priorityTasks.map((task) => (
                <tr
                  key={task.id}
                  className={`hover:bg-amber-50/40 transition-colors ${
                    task.status === "completed" ? "opacity-60 bg-stone-50/40" : ""
                  }`}
                >
                  <td className="py-3 px-3">
                    <button
                      onClick={() => handleToggle(task)}
                      disabled={isPending}
                      className="cursor-pointer text-stone-400 hover:text-terracotta-600 transition-colors"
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
                  <td className="py-3 px-3 text-right">{getStatusBadge(task.status || "pending")}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
