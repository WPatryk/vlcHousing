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
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-950/80 text-sky-300 border border-sky-800/60">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-950/80 text-pink-300 border border-pink-800/60">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-950/80 text-purple-300 border border-purple-800/60">
        👥 Both
      </span>
    );
  };

  const getTrackBadge = (track: string) => {
    const colors: Record<string, string> = {
      housing: "bg-blue-900/50 text-blue-300 border-blue-700/50",
      pet_transit: "bg-amber-900/50 text-amber-300 border-amber-700/50",
      road_trip: "bg-indigo-900/50 text-indigo-300 border-indigo-700/50",
      cargo: "bg-emerald-900/50 text-emerald-300 border-emerald-700/50",
      admin_legal: "bg-purple-900/50 text-purple-300 border-purple-700/50",
      finance: "bg-teal-900/50 text-teal-300 border-teal-700/50",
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
        className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
          colors[track] || "bg-slate-800 text-slate-300 border-slate-700"
        }`}
      >
        {labelMap[track] || track}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-900/50 text-emerald-300 border border-emerald-700/50">
          <CheckCircle2 className="w-3 h-3" /> Completed
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-900/50 text-amber-300 border border-amber-700/50">
          <Clock className="w-3 h-3" /> In Progress
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
        <Circle className="w-3 h-3" /> Pending
      </span>
    );
  };

  return (
    <div className="bg-slate-800/90 border border-slate-700/80 border-l-4 border-l-orange-500 rounded-xl p-5 mb-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-400" />
          <h2 className="text-sm font-bold text-white tracking-wide">
            Active Phase Priority Tasks (T-30 Days: Cargo, Rentals & Pet Booking)
          </h2>
        </div>
        <span className="self-start sm:self-auto bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
          Immediate Execution
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-200">
          <thead className="bg-slate-900/70 text-[11px] text-slate-400 uppercase border-b border-slate-700/80">
            <tr>
              <th className="py-2.5 px-3 w-8"></th>
              <th className="py-2.5 px-3">Milestone Action</th>
              <th className="py-2.5 px-3">Track</th>
              <th className="py-2.5 px-3">Target Date</th>
              <th className="py-2.5 px-3">Assigned To</th>
              <th className="py-2.5 px-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {priorityTasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  No priority tasks found for the selected partner.
                </td>
              </tr>
            ) : (
              priorityTasks.map((task) => {
                const isCompleted = task.status === "completed";

                return (
                  <tr
                    key={task.id}
                    className={`hover:bg-slate-700/40 transition-colors ${
                      isCompleted ? "opacity-70 bg-slate-900/20" : ""
                    }`}
                  >
                    <td className="py-3 px-3">
                      <button
                        onClick={() => handleToggle(task)}
                        disabled={isPending}
                        className="text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                        title={isCompleted ? "Mark as pending" : "Mark as completed"}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-3 font-medium">
                      <span className={isCompleted ? "line-through text-slate-400" : "text-white"}>
                        {task.title}
                      </span>
                      {task.description && (
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">{getTrackBadge(task.track)}</td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-300 font-mono">
                      {task.targetDate}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getPartnerBadge(task.assignedTo)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(task.status || "pending")}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
