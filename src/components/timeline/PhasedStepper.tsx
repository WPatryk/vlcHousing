"use client";

import React from "react";
import { Check, ArrowRight } from "lucide-react";

interface PhasedStepperProps {
  activePhaseId: number;
  onSelectPhase: (phaseId: number) => void;
}

export function PhasedStepper({ activePhaseId, onSelectPhase }: PhasedStepperProps) {
  const steps = [
    {
      id: 1,
      title: "Phase 1: Warsaw Exit",
      subtitle: "T-90 Days (Done)",
      status: "completed",
    },
    {
      id: 2,
      title: "Phase 2: Cargo & Rentals",
      subtitle: "T-30 Days (Active Focus)",
      status: "active",
    },
    {
      id: 3,
      title: "Phase 3: Road & Pet Transit",
      subtitle: "T-0 Moving Days",
      status: "pending",
    },
    {
      id: 4,
      title: "Phase 4: Valencia Landing",
      subtitle: "Day 1–30 Post-Arrival",
      status: "pending",
    },
  ];

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 md:p-5 mb-6 relative overflow-hidden shadow-lg backdrop-blur-sm">
      {/* Background Connecting Line */}
      <div className="hidden md:block absolute top-[38px] left-[10%] right-[10%] h-[3px] bg-slate-700/80 z-0" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
        {steps.map((step) => {
          const isSelected = activePhaseId === step.id;
          const isCompleted = step.id < 2; // Phase 1 is done
          const isActive = step.id === 2;

          return (
            <button
              key={step.id}
              onClick={() => onSelectPhase(step.id)}
              className={`flex flex-col items-center text-center p-2 rounded-lg transition-all ${
                isSelected
                  ? "bg-slate-700/60 ring-2 ring-indigo-500/80"
                  : "hover:bg-slate-700/30"
              }`}
            >
              {/* Circle Badge */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm mb-2 shadow-md transition-all ${
                  isCompleted
                    ? "bg-emerald-500 text-white border-2 border-emerald-400"
                    : isActive
                    ? "bg-indigo-600 text-white border-2 border-indigo-400 ring-4 ring-indigo-500/30 shadow-indigo-500/50"
                    : "bg-slate-900 text-slate-400 border-2 border-slate-600"
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5" /> : step.id}
              </div>

              {/* Title & Timing */}
              <span
                className={`text-xs font-bold ${
                  isActive
                    ? "text-indigo-300"
                    : isCompleted
                    ? "text-emerald-400"
                    : "text-slate-300"
                }`}
              >
                {step.title}
              </span>
              <span
                className={`text-[11px] ${
                  isActive ? "text-orange-400 font-semibold" : "text-slate-400"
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
