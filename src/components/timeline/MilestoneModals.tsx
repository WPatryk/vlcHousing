"use client";

import React, { useState } from "react";
import { Milestone } from "@/db/schema";
import { X, Plus, Edit2, Trash2 } from "lucide-react";

interface AddMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePhaseId: number;
  onAdd: (data: {
    title: string;
    phaseId: number;
    track: string;
    targetDate: string;
    description?: string;
    priority: string;
    assignedTo: string;
    isPriorityT30: boolean;
  }) => Promise<void>;
  isPending: boolean;
}

export function AddMilestoneModal({
  isOpen,
  onClose,
  activePhaseId,
  onAdd,
  isPending,
}: AddMilestoneModalProps) {
  const [title, setTitle] = useState("");
  const [phaseId, setPhaseId] = useState(activePhaseId);
  const [track, setTrack] = useState("housing");
  const [targetDate, setTargetDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("high");
  const [assignedTo, setAssignedTo] = useState("Both");
  const [isPriorityT30, setIsPriorityT30] = useState(true);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onAdd({
      title: title.trim(),
      phaseId: Number(phaseId),
      track,
      targetDate,
      description: description.trim() || undefined,
      priority,
      assignedTo,
      isPriorityT30,
    });
    setTitle("");
    setDescription("");
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              Add New Milestone Task
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Schedule NIE appointment at Rambla de Guart"
              className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Relocation Phase
              </label>
              <select
                value={phaseId}
                onChange={(e) => setPhaseId(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value={1}>Phase 1: Warsaw Exit</option>
                <option value={2}>Phase 2: Cargo & Rentals</option>
                <option value={3}>Phase 3: Road & Pet Transit</option>
                <option value={4}>Phase 4: Valencia Landing</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Domain Track
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="housing">Housing & Solvency</option>
                <option value="cargo">Cargo & Freight</option>
                <option value="pet_transit">Pet Transit</option>
                <option value="road_trip">Road Trip & Tolls</option>
                <option value="admin_legal">Valencia Landing</option>
                <option value="finance">Finance & Tax</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Assigned To
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="Patryk">Patryk</option>
                <option value="Marlena">Marlena</option>
                <option value="Both">Both (Joint)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="high">High Urgency</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Target Date
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Description / Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key requirements, documents needed, or reference links..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isPriorityT30"
              checked={isPriorityT30}
              onChange={(e) => setIsPriorityT30(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500"
            />
            <label htmlFor="isPriorityT30" className="text-stone-600 font-medium">
              Pin to Active Phase Priority Focus (Top Dashboard)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-stone-600 hover:bg-stone-100 font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-stone-900 text-white font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
            >
              {isPending ? "Adding..." : "Add Milestone"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditMilestoneModalProps {
  task: Milestone | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (
    id: number,
    data: {
      title?: string;
      phaseId?: number;
      track?: string;
      targetDate?: string;
      description?: string;
      priority?: string;
      assignedTo?: string;
      status?: string;
      isPriorityT30?: boolean;
    }
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  isPending: boolean;
}

export function EditMilestoneModal({
  task,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
  isPending,
}: EditMilestoneModalProps) {
  const [title, setTitle] = useState(task?.title || "");
  const [phaseId, setPhaseId] = useState(task?.phaseId || 2);
  const [track, setTrack] = useState(task?.track || "housing");
  const [targetDate, setTargetDate] = useState(
    task?.targetDate || new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [assignedTo, setAssignedTo] = useState(task?.assignedTo || "Both");
  const [status, setStatus] = useState(task?.status || "pending");
  const [isPriorityT30, setIsPriorityT30] = useState(
    task?.isPriorityT30 ?? true
  );

  React.useEffect(() => {
    if (task) {
      setTitle(task.title);
      setPhaseId(task.phaseId);
      setTrack(task.track);
      setTargetDate(task.targetDate || new Date().toISOString().split("T")[0]);
      setDescription(task.description || "");
      setPriority(task.priority || "medium");
      setAssignedTo(task.assignedTo || "Both");
      setStatus(task.status || "pending");
      setIsPriorityT30(task.isPriorityT30 ?? true);
    }
  }, [task]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onUpdate(task.id, {
      title: title.trim(),
      phaseId: Number(phaseId),
      track,
      targetDate,
      description: description.trim() || undefined,
      priority,
      assignedTo,
      status,
      isPriorityT30,
    });
    onClose();
  };

  const handleDelete = async () => {
    if (window.confirm(`Delete milestone "${task.title}"?`)) {
      await onDelete(task.id);
      onClose();
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-900 flex items-center justify-center font-bold">
              <Edit2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              Edit Milestone Task
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Relocation Phase
              </label>
              <select
                value={phaseId}
                onChange={(e) => setPhaseId(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value={1}>Phase 1: Warsaw Exit</option>
                <option value={2}>Phase 2: Cargo & Rentals</option>
                <option value={3}>Phase 3: Road & Pet Transit</option>
                <option value={4}>Phase 4: Valencia Landing</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Domain Track
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="housing">Housing & Solvency</option>
                <option value="cargo">Cargo & Freight</option>
                <option value="pet_transit">Pet Transit</option>
                <option value="road_trip">Road Trip & Tolls</option>
                <option value="admin_legal">Valencia Landing</option>
                <option value="finance">Finance & Tax</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Assigned To
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="Patryk">Patryk</option>
                <option value="Marlena">Marlena</option>
                <option value="Both">Both (Joint)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="high">High Urgency</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Target Date
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="editIsPriorityT30"
                checked={isPriorityT30}
                onChange={(e) => setIsPriorityT30(e.target.checked)}
                className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500"
              />
              <label htmlFor="editIsPriorityT30" className="text-stone-600 font-medium">
                Pin to Priority Focus
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Description / Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key requirements, documents needed..."
              className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-sans"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-800 font-semibold px-3 py-2 min-h-[44px] rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-stone-600 hover:bg-stone-100 font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-stone-900 text-white font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
              >
                {isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
