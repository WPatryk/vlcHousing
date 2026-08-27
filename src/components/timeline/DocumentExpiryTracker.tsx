"use client";

import React, { useState } from "react";
import {
  calculateDossierDeadlines,
  FullDossierStatus,
} from "@/lib/calculators/dossier_deadlines";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  ShieldCheck,
  BadgePercent,
  Dog,
  Car,
} from "lucide-react";

interface DocumentExpiryTrackerProps {
  empadronamientoDate?: string;
  arrivalDate?: string;
  rabiesDate?: string;
  targetMoveDate?: string;
}

export function DocumentExpiryTracker({
  empadronamientoDate = "2026-11-20",
  arrivalDate = "2026-11-18",
  rabiesDate = "2026-06-10",
  targetMoveDate = "2026-11-15",
}: DocumentExpiryTrackerProps) {
  const [empDate, setEmpDate] = useState<string>(empadronamientoDate);
  const [arrDate, setArrDate] = useState<string>(arrivalDate);

  const dossier = calculateDossierDeadlines({
    empadronamientoDate: empDate,
    arrivalDate: arrDate,
    rabiesVaccinationDate: rabiesDate,
    targetTravelDate: targetMoveDate,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "healthy":
      case "valid":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3" /> Valid & Healthy
          </span>
        );
      case "urgent":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800/60">
            <Clock className="w-3 h-3" /> Urgent (&lt;15d Left)
          </span>
        );
      case "critical":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-orange-950/80 text-orange-300 border border-orange-800/60">
            <AlertTriangle className="w-3 h-3" /> Critical Action (&lt;5d)
          </span>
        );
      case "expired":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-red-950/80 text-red-300 border border-red-800/60">
            <XCircle className="w-3 h-3" /> Window Expired
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
            Pending Setup
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/80 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">
            Document Dossier & Statutory Expiration Tracker
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Padrón Date:</span>
          <input
            type="date"
            value={empDate}
            onChange={(e) => setEmpDate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-mono"
          />
        </div>
      </div>

      {/* Deadlines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Item 1: DGT Modelo 06 Exemption */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <Car className="w-4 h-4 text-emerald-400" />
              <span>DGT Modelo 06 Window</span>
            </div>
            {getStatusBadge(dossier.dgtModelo06.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Remaining Days:</span>
              <strong className="text-emerald-400 font-mono text-base font-extrabold">
                {dossier.dgtModelo06.daysRemaining} of 60 days
              </strong>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-950 rounded-full h-2 mt-2 border border-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  dossier.dgtModelo06.status === "expired"
                    ? "bg-red-500"
                    : dossier.dgtModelo06.status === "urgent"
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${dossier.dgtModelo06.percentageElapsed}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
              <span>Start: {dossier.dgtModelo06.startDate}</span>
              <span>Deadline: {dossier.dgtModelo06.deadlineDate}</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800">
            <span className="font-semibold text-slate-300">⚖️ {dossier.dgtModelo06.legalBasis}:</span>{" "}
            {dossier.dgtModelo06.actionRequired}
          </div>
        </div>

        {/* Item 2: Valencian RIVIA Pet Register */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <Dog className="w-4 h-4 text-pink-400" />
              <span>RIVIA Animal Register</span>
            </div>
            {getStatusBadge(dossier.riviaPetRegister.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Remaining Days:</span>
              <strong className="text-pink-400 font-mono text-base font-extrabold">
                {dossier.riviaPetRegister.daysRemaining} of 30 days
              </strong>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-950 rounded-full h-2 mt-2 border border-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  dossier.riviaPetRegister.status === "expired"
                    ? "bg-red-500"
                    : dossier.riviaPetRegister.status === "urgent"
                    ? "bg-amber-500"
                    : "bg-pink-500"
                }`}
                style={{ width: `${dossier.riviaPetRegister.percentageElapsed}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
              <span>Arrival: {dossier.riviaPetRegister.startDate}</span>
              <span>Deadline: {dossier.riviaPetRegister.deadlineDate}</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800">
            <span className="font-semibold text-slate-300">⚖️ {dossier.riviaPetRegister.legalBasis}:</span>{" "}
            {dossier.riviaPetRegister.actionRequired}
          </div>
        </div>

        {/* Item 3: Rabies 21-Day Waiting Rule */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Rabies 21d Travel Quarantine</span>
            </div>
            {getStatusBadge(dossier.rabiesCompliance.status)}
          </div>

          <div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Days Since Vaccine:</span>
              <strong className="text-sky-400 font-mono text-base font-extrabold">
                {dossier.rabiesCompliance.daysSinceVaccination} days (Valid)
              </strong>
            </div>

            <div className="w-full bg-slate-950 rounded-full h-2 mt-2 border border-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-sky-500 w-full" />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
              <span>Vaccine: {dossier.rabiesCompliance.vaccinationDate}</span>
              <span>Valid From: {dossier.rabiesCompliance.validFromDate}</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800">
            <span className="font-semibold text-slate-300">⚖️ {dossier.rabiesCompliance.legalBasis}:</span>{" "}
            {dossier.rabiesCompliance.actionRequired}
          </div>
        </div>
      </div>
    </div>
  );
}
