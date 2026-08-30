"use client";

import React from "react";
import { Check, ArrowRight, Sparkles } from "lucide-react";

interface PhasedStepperProps {
  activePhaseId: number;
  onSelectPhase: (phaseId: number) => void;
}

export function PhasedStepper({ activePhaseId, onSelectPhase }: PhasedStepperProps) {
  const steps = [
    {
      id: 1,
      tag: "01",
      title: "Warsaw Exit",
      subtitle: "T-90 Days (Done)",
      status: "completed",
    },
    {
      id: 2,
      tag: "02",
      title: "Cargo & Rentals",
      subtitle: "T-30 Days (Active Sprint)",
      status: "active",
    },
    {
      id: 3,
      tag: "03",
      title: "Road & Pet Transit",
      subtitle: "T-0 Moving Days",
      status: "pending",
    },
    {
      id: 4,
      tag: "04",
      title: "Valencia Landing",
      subtitle: "Day 1–30 Post-Arrival",
      status: "pending",
    },
  ];

  return (
    <div className="bg-oceanic-950/70 border border-white/[0.08] rounded-3xl p-4 md:p-5 mb-6 relative overflow-hidden shadow-xl backdrop-blur-xl">
      {/* Background Connecting Line */}
      <div className="hidden md:block absolute top-[42px] left-[12%] right-[12%] h-[2px] bg-oceanic-800/80 z-0" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 relative z-10">
        {steps.map((step) => {
          const isSelected = activePhaseId === step.id;
          const isCompleted = step.id < 2; // Phase 1 is done
          const isActive = step.id === 2;

          return (
            <button
              key={step.id}
              onClick={() => onSelectPhase(step.id)}
              className={`flex flex-col items-center text-center p-3 rounded-2xl transition-all cursor-pointer border ${
                isSelected
                  ? "bg-oceanic-800/80 border-valencia-500/60 shadow-lg shadow-valencia-500/10 ring-1 ring-valencia-500/40"
                  : "bg-transparent border-transparent hover:bg-oceanic-850/50 hover:border-white/5"
              }`}
            >
              {/* Circle Badge */}
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm mb-2.5 shadow-md transition-all font-mono ${
                  isCompleted
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-emerald-500/10"
                    : isActive
                    ? "bg-gradient-to-br from-valencia-500 to-amber-500 text-white border border-valencia-300 shadow-glow ring-2 ring-valencia-500/30"
                    : "bg-oceanic-900 text-slate-500 border border-white/10"
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5" /> : step.tag}
              </div>

              {/* Title & Timing */}
              <span
                className={`text-xs font-bold ${
                  isActive
                    ? "text-valencia-300"
                    : isCompleted
                    ? "text-emerald-400"
                    : "text-slate-300"
                }`}
              >
                {step.title}
              </span>
              <span
                className={`text-[11px] font-mono mt-0.5 ${
                  isActive ? "text-amber-400 font-semibold" : "text-slate-400"
                }`}
              >
                {step.subtitle}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
