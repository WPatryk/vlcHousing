"use client";

import React from "react";
import { BrandLogo } from "../brand/BrandLogo";
import { Calendar, Download, Sparkles, User, Users, FileSpreadsheet } from "lucide-react";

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
  const targetDate = new Date(targetMoveDateStr);
  const today = new Date();
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const countdownText = diffDays > 0 ? `T-${diffDays} Days` : diffDays === 0 ? "T-0 Moving Day!" : "T+ Post-Arrival";

  const icsExportUrl = `/api/export/calendar?partner=${selectedPartner}`;
  const todoistExportUrl = `/api/export/todoist?partner=${selectedPartner}`;

  return (
    <header className="sticky top-0 z-40 bg-oceanic-950/85 border-b border-white/[0.08] backdrop-blur-2xl px-4 sm:px-8 py-3.5 shadow-2xl">
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand Logo & Identifier */}
        <BrandLogo />

        {/* Global HUD Stats & Partner Filter */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {/* Partner Selector */}
          <div className="flex items-center bg-oceanic-900/90 border border-white/10 rounded-2xl p-1 shadow-inner">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-2.5 font-mono">
              FILTER:
            </span>
            <button
              onClick={() => onSelectPartner("all")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                selectedPartner === "all"
                  ? "bg-slate-700/80 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All
            </button>
            <button
              onClick={() => onSelectPartner("Patryk")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Patryk"
                  ? "bg-mediterranean-600 text-white shadow-md shadow-mediterranean-600/30"
                  : "text-slate-400 hover:text-mediterranean-300"
              }`}
            >
              <User className="w-3 h-3" /> Patryk
            </button>
            <button
              onClick={() => onSelectPartner("Marlena")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Marlena"
                  ? "bg-pink-600 text-white shadow-md shadow-pink-600/30"
                  : "text-slate-400 hover:text-pink-300"
              }`}
            >
              <User className="w-3 h-3" /> Marlena
            </button>
            <button
              onClick={() => onSelectPartner("Both")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                selectedPartner === "Both"
                  ? "bg-valencia-600 text-white shadow-md shadow-valencia-600/30"
                  : "text-slate-400 hover:text-valencia-300"
              }`}
            >
              <Users className="w-3 h-3" /> Both
            </button>
          </div>

          {/* Target Move Date */}
          <div className="hidden sm:block text-right border-l border-white/10 pl-4">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
              Target Arrival
            </div>
            <div className="text-sm font-bold text-mediterranean-400 flex items-center gap-1 justify-end">
              <Calendar className="w-3.5 h-3.5" /> 15 Nov 2026
            </div>
          </div>

          {/* Dynamic Countdown Dial */}
          <div className="text-right border-l border-white/10 pl-4 flex items-center gap-2.5">
            <div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
                Countdown
              </div>
              <div className="text-base font-black text-valencia-400 font-mono tracking-tight flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-valencia-400 animate-ping" />
                {countdownText}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
