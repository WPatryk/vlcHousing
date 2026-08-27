"use client";

import React, { useState, useTransition } from "react";
import { RelocationExpense } from "@/db/schema";
import { addRelocationExpenseAction } from "@/app/actions";
import {
  CreditCard,
  Plus,
  TrendingUp,
  PieChart,
  CheckCircle2,
  Clock,
  CircleDollarSign,
  Wallet,
} from "lucide-react";

interface RunwayWorkspaceProps {
  expenses: RelocationExpense[];
  selectedPartner: string;
}

export function RunwayWorkspace({ expenses, selectedPartner }: RunwayWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const filteredExpenses = expenses.filter((e) => {
    if (selectedPartner === "all") return true;
    const payer = (e.payer || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return payer === target || payer === "both";
  });

  const totalSpent = filteredExpenses.reduce((acc, e) => acc + e.amountEur, 0);
  const paidTotal = filteredExpenses
    .filter((e) => e.paymentStatus === "paid")
    .reduce((acc, e) => acc + e.amountEur, 0);
  const estimatedTotal = filteredExpenses
    .filter((e) => e.paymentStatus !== "paid")
    .reduce((acc, e) => acc + e.amountEur, 0);

  const targetBudget = 9000;
  const remainingBudget = targetBudget - totalSpent;

  // Category breakdown
  const categoryTotals: Record<string, number> = {};
  filteredExpenses.forEach((e) => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amountEur;
  });

  const categoryNames: Record<string, string> = {
    rental_deposit: "🏠 Rental Move-In Deposit",
    freight_courier: "🚚 DPD Freight Courier",
    fuel_tolls: "⛽ Fuel & Motorway Tolls",
    hotels_transit: "🏨 Transit Hotels",
    pet_transit: "🐾 Pet Transit & Vet",
    furniture_ikea: "🛒 IKEA Living Buffer",
    car_matriculation: "🚗 Car Matriculation",
    admin_fees: "📁 Translations & Admin",
    other: "📦 Other Relocation Costs",
  };

  const getPartnerBadge = (payer: string | null) => {
    const p = payer || "Both";
    if (p === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-950/80 text-sky-300 border border-sky-800/60">
          👤 Patryk
        </span>
      );
    }
    if (p === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-950/80 text-pink-300 border border-pink-800/60">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-950/80 text-purple-300 border border-purple-800/60">
        👥 Joint (Both)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Relocation Runway Capital Command Center</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Total capital required to execute the Warsaw to Valencia move and landing setup.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Expense Item
        </button>
      </div>

      {/* Runway Overview HUD Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow-md">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Runway Committed
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">
            €{totalSpent.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Target Reserve: €{targetBudget.toLocaleString()}
          </div>
        </div>

        <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow-md">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Already Paid / Booked
          </div>
          <div className="text-2xl font-extrabold text-sky-400 font-mono mt-1">
            €{paidTotal.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Settled via bank / cards
          </div>
        </div>

        <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow-md">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Remaining Buffer
          </div>
          <div className="text-2xl font-extrabold text-orange-400 font-mono mt-1">
            €{remainingBudget.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Contingency safety runway
          </div>
        </div>
      </div>

      {/* Category Breakdown Progress */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <PieChart className="w-4 h-4 text-indigo-400" /> Itemized Runway Category Allocation
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {Object.entries(categoryTotals).map(([cat, amount]) => (
            <div
              key={cat}
              className="bg-slate-900/80 border border-slate-700/60 rounded-lg p-3 space-y-1"
            >
              <span className="text-slate-300 font-medium block">
                {categoryNames[cat] || cat}
              </span>
              <div className="text-base font-extrabold text-white font-mono">
                €{amount.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {Math.round((amount / totalSpent) * 100)}% of total runway
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Itemized Expenses Table */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-900/70 text-[11px] text-slate-400 uppercase border-b border-slate-700/80">
              <tr>
                <th className="py-2.5 px-3">Expense Item</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Amount (€)</th>
                <th className="py-2.5 px-3">Payer</th>
                <th className="py-2.5 px-3">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-700/40 transition-colors">
                  <td className="py-3 px-3 font-semibold text-white">
                    {exp.name}
                    {exp.notes && (
                      <p className="text-[11px] text-slate-400 font-normal mt-0.5">{exp.notes}</p>
                    )}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-slate-300">
                    {categoryNames[exp.category] || exp.category}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-sm text-emerald-400">
                    €{exp.amountEur.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getPartnerBadge(exp.payer)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                        exp.paymentStatus === "paid"
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                          : exp.paymentStatus === "booked"
                          ? "bg-sky-950 text-sky-300 border border-sky-800"
                          : "bg-slate-800 text-slate-400 border border-slate-700"
                      }`}
                    >
                      {exp.paymentStatus === "paid" ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {exp.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" /> Add Runway Expense Item
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await addRelocationExpenseAction({
                    name: fd.get("name") as string,
                    category: fd.get("category") as string,
                    amountEur: Number(fd.get("amountEur")),
                    paymentStatus: fd.get("paymentStatus") as string,
                    payer: fd.get("payer") as string,
                    notes: fd.get("notes") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Expense Name *</label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Sworn translation of Polish rental records"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category *</label>
                  <select
                    name="category"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="rental_deposit">🏠 Rental Move-In Deposit</option>
                    <option value="freight_courier">🚚 Freight & Logistics</option>
                    <option value="fuel_tolls">⛽ Fuel & Highway Tolls</option>
                    <option value="hotels_transit">🏨 Transit Hotels</option>
                    <option value="pet_transit">🐾 Pet Transit & Vet</option>
                    <option value="furniture_ikea">🛒 IKEA Living Starter</option>
                    <option value="car_matriculation">🚗 Vehicle Matriculation</option>
                    <option value="admin_fees">📁 Administrative & Translations</option>
                    <option value="other">📦 Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Amount (€) *</label>
                  <input
                    name="amountEur"
                    type="number"
                    required
                    placeholder="250"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payer</label>
                  <select
                    name="payer"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Both">Both (Joint Account)</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payment Status</label>
                  <select
                    name="paymentStatus"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="estimated">Estimated</option>
                    <option value="booked">Booked</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Notes</label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Receipt details, invoice numbers, deadline..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
