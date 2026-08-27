"use client";

import React, { useState, useTransition } from "react";
import { Milestone } from "@/db/schema";
import { toggleMilestoneStatusAction } from "@/app/actions";
import {
  Calendar,
  Download,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  Flame,
  FileSpreadsheet,
} from "lucide-react";

interface TimelineWorkspaceProps {
  milestones: Milestone[];
  selectedPartner: string;
}

export function TimelineWorkspace({ milestones, selectedPartner }: TimelineWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | "all">("all");
  const [selectedTrackFilter, setSelectedTrackFilter] = useState<string>("all");

  const filteredMilestones = milestones.filter((m) => {
    if (selectedPhaseFilter !== "all" && m.phaseId !== selectedPhaseFilter) return false;
    if (selectedTrackFilter !== "all" && m.track !== selectedTrackFilter) return false;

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

  const icsUrl = `/api/export/calendar?partner=${selectedPartner}`;
  const todoistUrl = `/api/export/todoist?partner=${selectedPartner}`;

  return (
    <div className="space-y-6">
      {/* Top Header & Dynamic Export Triggers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Relocation Timeline & Milestone Pipeline</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Reverse-scheduled roadmap from Warsaw exit to Valencia landing registrations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={icsUrl}
            download
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" /> Sync .ICS Calendar
          </a>
          <a
            href={todoistUrl}
            download
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export Todoist CSV
          </a>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
        {/* Phase Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-400 uppercase px-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Phase:
          </span>
          <button
            onClick={() => setSelectedPhaseFilter("all")}
            className={`px-2.5 py-1 rounded text-xs font-semibold ${
              selectedPhaseFilter === "all" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            All Phases
          </button>
          {[1, 2, 3, 4].map((id) => (
            <button
              key={id}
              onClick={() => setSelectedPhaseFilter(id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap ${
                selectedPhaseFilter === id ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              Phase {id}
            </button>
          ))}
        </div>

        {/* Track Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-400 uppercase px-1">Track:</span>
          {["all", "housing", "cargo", "pet_transit", "road_trip", "admin_legal"].map((track) => (
            <button
              key={track}
              onClick={() => setSelectedTrackFilter(track)}
              className={`px-2.5 py-1 rounded text-xs font-semibold capitalize ${
                selectedTrackFilter === track ? "bg-slate-700 text-white" : "bg-slate-800/80 text-slate-400 hover:text-white"
              }`}
            >
              {track.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Full Milestones Table */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-900/70 text-[11px] text-slate-400 uppercase border-b border-slate-700/80">
              <tr>
                <th className="py-2.5 px-3 w-8"></th>
                <th className="py-2.5 px-3">Phase & Title</th>
                <th className="py-2.5 px-3">Track</th>
                <th className="py-2.5 px-3">Target Date</th>
                <th className="py-2.5 px-3">Assigned To</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {filteredMilestones.map((m) => {
                const isCompleted = m.status === "completed";

                return (
                  <tr
                    key={m.id}
                    className={`hover:bg-slate-700/40 transition-colors ${
                      isCompleted ? "opacity-60 bg-slate-900/20" : ""
                    }`}
                  >
                    <td className="py-3 px-3">
                      <button
                        onClick={() => handleToggle(m)}
                        disabled={isPending}
                        className="text-slate-400 hover:text-emerald-400 cursor-pointer"
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">
                        {m.phase}
                      </div>
                      <div className={`font-bold text-sm mt-0.5 ${isCompleted ? "line-through text-slate-400" : "text-white"}`}>
                        {m.title}
                      </div>
                      {m.description && (
                        <p className="text-[11px] text-slate-400 mt-0.5">{m.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-900 text-slate-300 border border-slate-700 uppercase">
                        {m.track.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-slate-300">
                      {m.targetDate}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getPartnerBadge(m.assignedTo)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(m.status || "pending")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
