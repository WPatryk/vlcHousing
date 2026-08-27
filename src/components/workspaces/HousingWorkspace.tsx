"use client";

import React, { useState, useTransition } from "react";
import { Property } from "@/db/schema";
import { checkTenantSolvency, calculateRentalCosts } from "@/lib/calculators/valencia_rental_costs";
import { parseListingUrl, generateBookmarkletSnippet } from "@/lib/parsers/listing_url_parser";
import { ValenciaNeighborhoodMap } from "@/components/maps/ValenciaNeighborhoodMap";
import { addPropertyAction, updatePropertyStatusAction } from "@/app/actions";
import {
  Home,
  Plus,
  ShieldCheck,
  Calculator,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MapPin,
  Sparkles,
  Info,
  Link,
  Zap,
  Bookmark,
  Copy,
  Check,
} from "lucide-react";

interface HousingWorkspaceProps {
  properties: Property[];
  selectedPartner: string;
}

export function HousingWorkspace({ properties, selectedPartner }: HousingWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBookmarkletModalOpen, setIsBookmarkletModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Fast Ingestion State
  const [fastUrlInput, setFastUrlInput] = useState("");
  const [prefilledData, setPrefilledData] = useState<{
    title?: string;
    source?: string;
    sourceUrl?: string;
    neighborhood?: string;
    price?: number;
  }>({});

  // Neighborhood Map Filter
  const [selectedNeighborhoodFilter, setSelectedNeighborhoodFilter] = useState<string | null>(null);

  // Solvency Simulator State
  const [simIncome, setSimIncome] = useState<number>(4200);
  const [simDebts, setSimDebts] = useState<number>(0);

  const solvencyResult = checkTenantSolvency({
    monthlyRent: 1200,
    netMonthlyIncome: simIncome,
    existingMonthlyDebts: simDebts,
    dtiThreshold: 0.35,
  });

  // Filter properties by partner AND neighborhood if selected
  const filteredProperties = properties.filter((p) => {
    if (selectedPartner !== "all") {
      const assigned = (p.assignedTo || "Both").toLowerCase();
      const target = selectedPartner.toLowerCase();
      if (assigned !== target && assigned !== "both") return false;
    }
    if (selectedNeighborhoodFilter) {
      const pNeigh = (p.neighborhood || "").toLowerCase();
      const filterKey = selectedNeighborhoodFilter.toLowerCase();
      if (!pNeigh.includes(filterKey) && !filterKey.includes(pNeigh)) return false;
    }
    return true;
  });

  const handleStatusChange = (id: number, newStatus: string) => {
    startTransition(async () => {
      await updatePropertyStatusAction(id, newStatus);
    });
  };

  const handleFastIngest = (urlToParse?: string) => {
    const targetUrl = urlToParse || fastUrlInput;
    if (!targetUrl.trim()) return;

    const parsed = parseListingUrl(targetUrl);
    setPrefilledData({
      title: parsed.suggestedTitle,
      source: parsed.source,
      sourceUrl: parsed.canonicalUrl,
      neighborhood: parsed.detectedNeighborhood || "Ruzafa (L'Eixample)",
      price: 1200,
    });
    setFastUrlInput("");
    setIsAddModalOpen(true);
  };

  const bookmarkletCode = generateBookmarkletSnippet(
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  );

  const handleCopyBookmarklet = () => {
    navigator.clipboard.writeText(bookmarkletCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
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

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Valencia Apartment Hunter</h2>
            <span className="bg-indigo-950 text-indigo-300 border border-indigo-700/60 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              Dual-Mode: Rentals Primary
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Compliant with Spanish LAU (Art. 36 1m fianza + max 2m garantía cap) and Ley 12/2023 0€ tenant fees.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsBookmarkletModalOpen(true)}
            className="bg-slate-900 hover:bg-slate-750 text-slate-300 border border-slate-700 text-xs font-semibold px-3 py-2.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Bookmark className="w-4 h-4 text-amber-400" /> 1-Click Bookmarklet
          </button>

          <button
            onClick={() => {
              setPrefilledData({});
              setIsAddModalOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-md transition-all self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Rental Listing
          </button>
        </div>
      </div>

      {/* Fast URL Ingestion Bar */}
      <div className="bg-slate-900/90 border border-indigo-800/50 rounded-xl p-3.5 shadow-md flex flex-col sm:flex-row items-center gap-3">
        <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs whitespace-nowrap">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Fast URL Ingestion:</span>
        </div>
        <div className="flex-1 w-full flex items-center gap-2">
          <input
            type="url"
            value={fastUrlInput}
            onChange={(e) => setFastUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFastIngest()}
            placeholder="Paste Idealista, Fotocasa, or Habitaclia link (e.g. https://www.idealista.com/inmueble/98234123/)..."
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => handleFastIngest()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm whitespace-nowrap cursor-pointer transition-all"
          >
            ⚡ Ingest Link
          </button>
        </div>
      </div>

      {/* Interactive Valencia Neighborhoods Map */}
      <ValenciaNeighborhoodMap
        properties={properties}
        onSelectNeighborhood={(name) => setSelectedNeighborhoodFilter(name)}
      />

      {/* Solvency Simulator HUD */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-800/50 rounded-xl p-5 shadow-lg">
        <div className="flex items-center gap-2 mb-3">
          <Calculator className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Live Seguro de Impago Solvency Simulator (35% DTI Underwriting Model)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">
              Household Net Monthly Income (€)
            </label>
            <input
              type="number"
              value={simIncome}
              onChange={(e) => setSimIncome(Number(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">
              Existing Monthly Debts (€)
            </label>
            <input
              type="number"
              value={simDebts}
              onChange={(e) => setSimDebts(Number(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white font-mono"
            />
          </div>

          <div className="bg-slate-900/80 border border-indigo-700/40 rounded-lg p-3 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span>Max Allowed Monthly Rent:</span>
              <strong className="text-emerald-400 font-mono text-sm">
                €{solvencyResult.maxAllowedRent}/mo
              </strong>
            </div>
            <div className="flex justify-between items-center text-slate-400 text-[11px] mt-1">
              <span>Solvency Underwriting Ratio:</span>
              <span className="text-indigo-300 font-semibold">
                35% Max DTI
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Property Listings Table */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-5 shadow-lg space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Home className="w-4 h-4 text-indigo-400" />
            Valencia Candidate Properties ({filteredProperties.length})
          </h3>
          {selectedNeighborhoodFilter && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">
                Filtered by: <strong className="text-indigo-300">{selectedNeighborhoodFilter}</strong>
              </span>
              <button
                onClick={() => setSelectedNeighborhoodFilter(null)}
                className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
              >
                Clear Filter
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-900/70 text-[11px] text-slate-400 uppercase border-b border-slate-700/80">
              <tr>
                <th className="py-2.5 px-3">Property Listing</th>
                <th className="py-2.5 px-3">Neighborhood</th>
                <th className="py-2.5 px-3">Monthly Rent</th>
                <th className="py-2.5 px-3">Move-In Deposit Cap</th>
                <th className="py-2.5 px-3">Solvency (35% DTI)</th>
                <th className="py-2.5 px-3">Assigned</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {filteredProperties.map((prop) => {
                const costs = calculateRentalCosts({
                  monthlyRent: prop.price,
                  contractType: "habitual",
                  requestedGuaranteeMonths: prop.additionalGuaranteeMonths || 0,
                });

                const solvency = checkTenantSolvency({
                  monthlyRent: prop.price,
                  netMonthlyIncome: simIncome,
                  existingMonthlyDebts: simDebts,
                  dtiThreshold: 0.35,
                });

                return (
                  <tr key={prop.id} className="hover:bg-slate-700/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        {prop.title}
                        {prop.sourceUrl && (
                          <a
                            href={prop.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-400 hover:text-indigo-300"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {prop.bedrooms} Bed • {prop.bathrooms} Bath • {prop.usefulSqm || prop.totalSqm || "--"} m²
                        {prop.hasTerrace && " • Terrace"}
                        {prop.hasElevator && " • Elevator"}
                        {prop.allowsPets && " • 🐾 Pets OK"}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-300">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        {prop.neighborhood || "Valencia"}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-white text-sm">
                      €{prop.price.toLocaleString()}/mo
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono text-emerald-400 font-semibold">
                        €{costs.totalDeposit.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {costs.fianzaMonths}m Fianza + {costs.additionalGuaranteeMonths}m Gar.
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {solvency.isSolvent ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60">
                          <CheckCircle2 className="w-3 h-3" /> Passed ({solvency.dtiPercentage}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-950/80 text-red-300 border border-red-800/60">
                          <XCircle className="w-3 h-3" /> High DTI ({solvency.dtiPercentage}%)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getPartnerBadge(prop.assignedTo)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        value={prop.status || "interested"}
                        onChange={(e) => handleStatusChange(prop.id, e.target.value)}
                        disabled={isPending}
                        className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="interested">Interested</option>
                        <option value="contacted">Contacted</option>
                        <option value="visited">Visited</option>
                        <option value="applied">Applied</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bookmarklet Instructions Modal */}
      {isBookmarkletModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-400" /> Idealista / Fotocasa 1-Click Bookmarklet
              </h3>
              <button
                onClick={() => setIsBookmarkletModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <p>
                Drag or copy this bookmarklet to your browser bookmarks bar. When viewing any apartment on <strong>Idealista</strong>, <strong>Fotocasa</strong>, or <strong>Habitaclia</strong>, click it to instantly import the listing into your command center!
              </p>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-400 break-all max-h-28 overflow-y-auto">
                {bookmarkletCode}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleCopyBookmarklet}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                >
                  {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {isCopied ? "Copied to Clipboard!" : "Copy Bookmarklet Code"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Rental Listing Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Home className="w-4 h-4 text-indigo-400" /> Add Valencia Rental Listing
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
                  await addPropertyAction({
                    title: fd.get("title") as string,
                    listingType: "rent",
                    source: (fd.get("source") as string) || "idealista",
                    sourceUrl: fd.get("sourceUrl") as string,
                    price: Number(fd.get("price")),
                    depositMonths: 1.0,
                    additionalGuaranteeMonths: Number(fd.get("guaranteeMonths") || 0),
                    neighborhood: fd.get("neighborhood") as string,
                    address: fd.get("address") as string,
                    bedrooms: Number(fd.get("bedrooms") || 2),
                    bathrooms: Number(fd.get("bathrooms") || 1),
                    usefulSqm: Number(fd.get("usefulSqm") || 75),
                    hasElevator: fd.get("hasElevator") === "on",
                    hasTerrace: fd.get("hasTerrace") === "on",
                    hasAc: fd.get("hasAc") === "on",
                    allowsPets: fd.get("allowsPets") === "on",
                    assignedTo: fd.get("assignedTo") as string,
                    pros: fd.get("pros") as string,
                    cons: fd.get("cons") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Listing Title *</label>
                <input
                  name="title"
                  required
                  defaultValue={prefilledData.title || ""}
                  placeholder="e.g. Sunny 2BR Apartment with Terrace"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Monthly Rent (€) *</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={prefilledData.price || 1200}
                    placeholder="1200"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Neighborhood</label>
                  <input
                    name="neighborhood"
                    defaultValue={prefilledData.neighborhood || "Ruzafa (L'Eixample)"}
                    placeholder="Ruzafa, Benimaclet..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Bedrooms</label>
                  <input
                    name="bedrooms"
                    type="number"
                    defaultValue={2}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Bathrooms</label>
                  <input
                    name="bathrooms"
                    type="number"
                    defaultValue={1}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Area (m²)</label>
                  <input
                    name="usefulSqm"
                    type="number"
                    defaultValue={75}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Both">Both (Patryk & Marlena)</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Extra Guarantee (Months)</label>
                  <input
                    name="guaranteeMonths"
                    type="number"
                    max={2}
                    defaultValue={1}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" name="hasElevator" defaultChecked /> Has Elevator
                </label>
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" name="hasTerrace" defaultChecked /> Has Terrace / Balcony
                </label>
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" name="hasAc" defaultChecked /> Has AC
                </label>
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" name="allowsPets" defaultChecked /> 🐾 Allows Pets
                </label>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Listing URL</label>
                <input
                  name="sourceUrl"
                  defaultValue={prefilledData.sourceUrl || ""}
                  placeholder="https://www.idealista.com/inmueble/..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs font-mono"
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
                  Save Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
