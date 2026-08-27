"use client";

import React from "react";
import { Calendar, Download, Sparkles, User, Users } from "lucide-react";

interface HeaderHUDProps {
  selectedPartner: string;
  onSelectPartner: (partner: string) => void;
  targetMoveDateStr?: string;
}

export function HeaderHUD({
  selectedPartner,
  onSelectPartner,
  targetMoveDateStr = "2026-11-15",
}: HeaderHUDProps) {
  // Calculate dynamic countdown
  const targetDate = new Date(targetMoveDateStr);
  const today = new Date();
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const countdownText = diffDays > 0 ? `T-${diffDays} Days` : diffDays === 0 ? "T-0 Moving Day!" : "T+ Post-Arrival";

  return (
    <header className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 border-b border-slate-800 px-6 py-4 sticky top-0 z-40 shadow-xl backdrop-blur-md">
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Title */}
        <div className="flex items-center gap-3">
          <span className="text-2xl">🇪🇸</span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Warsaw ➔ Valencia Relocation Command Center
              </h1>
              <span className="bg-orange-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Live Master Hub
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Patryk & Marlena • Dual-Mode Housing & Multi-Channel Logistics
            </p>
          </div>
        </div>

        {/* HUD Controls & Stats */}
        <div className="flex flex-wrap items-center gap-5">
          {/* Partner Filter */}
          <div className="flex items-center bg-slate-900/90 border border-slate-700/80 rounded-lg p-1 shadow-inner">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-2">
              PARTNER:
            </span>
            <button
              onClick={() => onSelectPartner("all")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                selectedPartner === "all"
                  ? "bg-slate-700 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All
            </button>
            <button
              onClick={() => onSelectPartner("Patryk")}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                selectedPartner === "Patryk"
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-sky-300"
              }`}
            >
              <User className="w-3 h-3" /> Patryk
            </button>
            <button
              onClick={() => onSelectPartner("Marlena")}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                selectedPartner === "Marlena"
                  ? "bg-pink-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-pink-300"
              }`}
            >
              <User className="w-3 h-3" /> Marlena
            </button>
            <button
              onClick={() => onSelectPartner("Both")}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                selectedPartner === "Both"
                  ? "bg-purple-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-purple-300"
              }`}
            >
              <Users className="w-3 h-3" /> Both
            </button>
          </div>

          {/* Target Move Date */}
          <div className="text-right border-l border-slate-800 pl-4">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Target Move Date
            </div>
            <div className="text-sm font-bold text-sky-400 flex items-center gap-1 justify-end">
              <Calendar className="w-3.5 h-3.5" /> 15 Nov 2026
            </div>
          </div>

          {/* Countdown */}
          <div className="text-right border-l border-slate-800 pl-4">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Countdown
            </div>
            <div className="text-base font-extrabold text-orange-400 animate-pulse">
              {countdownText}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
