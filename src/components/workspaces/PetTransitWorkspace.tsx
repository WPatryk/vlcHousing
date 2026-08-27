"use client";

import React, { useTransition } from "react";
import { PetTransitStep } from "@/db/schema";
import { togglePetStepStatusAction } from "@/app/actions";
import {
  CheckCircle2,
  Circle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Plane,
  Train,
  FileCheck,
  HeartHandshake,
} from "lucide-react";

interface PetTransitWorkspaceProps {
  petSteps: PetTransitStep[];
  selectedPartner: string;
}

export function PetTransitWorkspace({ petSteps, selectedPartner }: PetTransitWorkspaceProps) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = (step: PetTransitStep) => {
    startTransition(async () => {
      await togglePetStepStatusAction(step.id, step.status || "pending");
    });
  };

  const completedCount = petSteps.filter((s) => s.status === "completed").length;
  const progressPercent = Math.round((completedCount / petSteps.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🐾</span>
            <h2 className="text-base font-bold text-white">Pet Transit Dossier & Veterinary Compliance</h2>
            <span className="bg-pink-950 text-pink-300 border border-pink-700/60 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              Owner: Marlena
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Regulation (EU) No 576/2013, Spanish Ley 7/2023 Animal Welfare & Valencian RIVIA Register.
          </p>
        </div>

        <div className="bg-slate-900/80 border border-pink-800/40 rounded-lg px-4 py-2 text-right">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Compliance Readiness</div>
          <div className="text-base font-extrabold text-pink-400">
            {completedCount} / {petSteps.length} Steps ({progressPercent}%)
          </div>
        </div>
      </div>

      {/* Critical Legal Invariant Alert */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/40 border border-amber-600/50 rounded-xl p-4 text-xs shadow-md">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-bold text-amber-200">
              Crucial Veterinary Rule: Microchip Implantation Date Sequence
            </h3>
            <p className="text-slate-300">
              Under EU Regulation 576/2013, the ISO 11784/11785 microchip <strong>MUST be implanted and recorded before or on the exact same day</strong> as the rabies vaccination. Spain does not permit derogations for unvaccinated young pets. Primary rabies vaccination requires a strict <strong>21-day waiting period</strong> before travel validity.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Compliance Steps Checklist */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-indigo-400" /> Veterinary & Travel Action Checklist
        </h3>

        <div className="space-y-3">
          {petSteps.map((step) => {
            const isDone = step.status === "completed";
            const isInProgress = step.status === "in_progress";

            return (
              <div
                key={step.id}
                onClick={() => handleToggle(step)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isDone
                    ? "bg-slate-900/40 border-emerald-800/40 text-slate-300"
                    : isInProgress
                    ? "bg-indigo-950/30 border-indigo-700/60 text-white shadow-sm"
                    : "bg-slate-900/80 border-slate-700 text-slate-200 hover:border-slate-600"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    disabled={isPending}
                    className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : isInProgress ? (
                      <Clock className="w-5 h-5 text-amber-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-xs ${isDone ? "line-through text-slate-400" : "text-white"}`}>
                        {step.title}
                      </span>
                      {step.targetDate && (
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded">
                          Target: {step.targetDate}
                        </span>
                      )}
                    </div>
                    {step.description && (
                      <p className="text-xs text-slate-400">{step.description}</p>
                    )}
                    {step.complianceRule && (
                      <p className="text-[11px] text-pink-300 font-medium bg-pink-950/40 border border-pink-900/50 px-2 py-0.5 rounded inline-block">
                        ⚖️ {step.complianceRule}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase whitespace-nowrap ${
                    isDone
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                      : isInProgress
                      ? "bg-amber-950 text-amber-300 border border-amber-800"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {isDone ? "Done" : isInProgress ? "In Progress" : "Pending"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Carrier & Routing Comparison Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Airline Comparison Card */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 text-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-white border-b border-slate-700 pb-2">
            <Plane className="w-4 h-4 text-sky-400" /> Carrier Flight Matrix (Warsaw ➔ Spain)
          </div>
          <div className="space-y-2">
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <strong className="text-sky-300">✈️ LOT Polish Airlines (Direct WAW ➔ MAD)</strong>
              <p className="text-slate-400 mt-0.5">
                In-cabin (PETC) up to <strong>8 kg</strong> (carrier max 55x40x20cm). AVIH cargo hold supported for rigid IATA crates. Fee: ~280 PLN (€65).
              </p>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <strong className="text-amber-300">✈️ Lufthansa / SWISS / KLM (1-Stop ➔ VLC)</strong>
              <p className="text-slate-400 mt-0.5">
                Max 8 kg in cabin (55x40x23cm flexible bag). Brachycephalic (snub-nosed) breeds strictly banned from hold. Fee: ~€60–€100.
              </p>
            </div>
            <div className="bg-red-950/30 p-2 rounded-lg border border-red-900/50 text-[11px] text-red-300">
              ⛔ <strong>Ryanair & Wizz Air</strong> maintain strict zero-pet policies on all flights (guide dogs only).
            </div>
          </div>
        </div>

        {/* Renfe High Speed Train Option */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 text-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-white border-b border-slate-700 pb-2">
            <Train className="w-4 h-4 text-emerald-400" /> Renfe AVE Fast-Track (Madrid ➔ Valencia)
          </div>
          <div className="space-y-2">
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <strong className="text-emerald-300">🚄 Renfe Pet Friendly AVE (1h 50m)</strong>
              <p className="text-slate-400 mt-0.5">
                Pets $\le$ 10 kg travel free or small fee inside carrier (60x35x35cm). Large dogs up to <strong>40 kg</strong> permitted on designated Pet Friendly AVE trains for a flat <strong>€40 supplement</strong>.
              </p>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/50">
              <strong className="text-indigo-300">🏛️ Valencia RIVIA Register (Post-Arrival)</strong>
              <p className="text-slate-400 mt-0.5">
                Under Valencian Law 2/2023, visit a local vet clinic within <strong>30 days of arrival</strong> to scan chip and link to Spanish NIE.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
