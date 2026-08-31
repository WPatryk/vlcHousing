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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐾</span>
            <h2 className="text-lg font-serif font-bold text-stone-900">Pet Transit Dossier & Veterinary Compliance</h2>
            <span className="bg-pink-100 text-pink-800 border border-pink-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Owner: Marlena
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            Regulation (EU) No 576/2013, Spanish Ley 7/2023 Animal Welfare & Valencian RIVIA Register.
          </p>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2.5 text-right shadow-2xs">
          <div className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">Compliance Readiness</div>
          <div className="text-base font-serif font-bold text-pink-700">
            {completedCount} / {petSteps.length} Steps ({progressPercent}%)
          </div>
        </div>
      </div>

      {/* Critical Legal Invariant Alert */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 text-xs shadow-2xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-amber-900">
              Crucial Veterinary Rule: Microchip Implantation Date Sequence
            </h3>
            <p className="text-amber-800 leading-relaxed">
              Under EU Regulation 576/2013, the ISO 11784/11785 microchip <strong>MUST be implanted and recorded before or on the exact same day</strong> as the rabies vaccination. Spain does not permit derogations for unvaccinated young pets. Primary rabies vaccination requires a strict <strong>21-day waiting period</strong> before travel validity.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Compliance Steps Checklist */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <h3 className="text-sm font-serif font-bold text-stone-900 mb-4 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-terracotta-600" /> Veterinary & Travel Action Checklist
        </h3>

        <div className="space-y-3">
          {petSteps.map((step) => {
            const isDone = step.status === "completed";
            const isInProgress = step.status === "in_progress";

            return (
              <div
                key={step.id}
                onClick={() => handleToggle(step)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isDone
                    ? "bg-sage-50/60 border-sage-200 text-stone-700"
                    : isInProgress
                    ? "bg-amber-50/60 border-amber-300 text-stone-900 shadow-2xs"
                    : "bg-stone-50/60 border-stone-200 text-stone-800 hover:bg-amber-50/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    disabled={isPending}
                    className="mt-0.5 text-stone-400 hover:text-sage-600 transition-colors cursor-pointer"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-sage-600" />
                    ) : isInProgress ? (
                      <Clock className="w-5 h-5 text-amber-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-stone-400" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-bold text-xs ${isDone ? "line-through text-stone-400" : "text-stone-900"}`}>
                        {step.title}
                      </span>
                      {step.targetDate && (
                        <span className="text-[10px] font-mono text-stone-500 bg-white border border-stone-200 px-2 py-0.5 rounded-full shadow-2xs">
                          Target: {step.targetDate}
                        </span>
                      )}
                    </div>
                    {step.description && (
                      <p className="text-xs text-stone-600 leading-relaxed">{step.description}</p>
                    )}
                    {step.complianceRule && (
                      <p className="text-[11px] text-pink-800 font-medium bg-pink-50 border border-pink-200 px-2.5 py-0.5 rounded-full inline-block">
                        ⚖️ {step.complianceRule}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap font-mono ${
                    isDone
                      ? "bg-sage-100 text-sage-800 border border-sage-200"
                      : isInProgress
                      ? "bg-amber-100 text-amber-900 border border-amber-200"
                      : "bg-stone-100 text-stone-600 border border-stone-200"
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
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 text-xs space-y-3 shadow-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-stone-900 border-b border-stone-200 pb-2.5">
            <Plane className="w-4 h-4 text-sky-600" /> Carrier Flight Matrix (Warsaw ➔ Spain)
          </div>
          <div className="space-y-2.5">
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-sky-900 font-bold">✈️ LOT Polish Airlines (Direct WAW ➔ MAD)</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                In-cabin (PETC) up to <strong>8 kg</strong> (carrier max 55x40x20cm). AVIH cargo hold supported for rigid IATA crates. Fee: ~280 PLN (€65).
              </p>
            </div>
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-amber-900 font-bold">✈️ Lufthansa / SWISS / KLM (1-Stop ➔ VLC)</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                Max 8 kg in cabin (55x40x23cm flexible bag). Brachycephalic (snub-nosed) breeds strictly banned from hold. Fee: ~€60–€100.
              </p>
            </div>
            <div className="bg-red-50 p-2.5 rounded-xl border border-red-200 text-[11px] text-red-800">
              ⛔ <strong>Ryanair & Wizz Air</strong> maintain strict zero-pet policies on all flights (guide dogs only).
            </div>
          </div>
        </div>

        {/* Renfe High Speed Train Option */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 text-xs space-y-3 shadow-sm">
          <div className="flex items-center gap-2 font-serif font-bold text-stone-900 border-b border-stone-200 pb-2.5">
            <Train className="w-4 h-4 text-sage-600" /> Renfe AVE Fast-Track (Madrid ➔ Valencia)
          </div>
          <div className="space-y-2.5">
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-sage-900 font-bold">🚄 Renfe Pet Friendly AVE (1h 50m)</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                Pets $\le$ 10 kg travel free or small fee inside carrier (60x35x35cm). Large dogs up to <strong>40 kg</strong> permitted on designated Pet Friendly AVE trains for a flat <strong>€40 supplement</strong>.
              </p>
            </div>
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <strong className="text-amber-900 font-bold">🏛️ Valencia RIVIA Register (Post-Arrival)</strong>
              <p className="text-stone-600 mt-1 leading-relaxed">
                Under Valencian Law 2/2023, visit a local vet clinic within <strong>30 days of arrival</strong> to scan chip and link to Spanish NIE.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
