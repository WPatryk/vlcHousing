"use client";

import { kmFromStart } from "@/lib/routes/route_catalog";
import { useTripCosts } from "@/lib/TripCostContext";
import { formatNumber } from "@/lib/calculators/currency_converter";


import React, { useState } from "react";
import {
  getCountryBreakdownProtocol,
  getAllCountryBreakdownProtocols,
  generateEmergencyGpsBeacon,
  getSymptomTriageGuides,
  findNearestVetClinic,
  CountryBreakdownProtocol,
  EmergencySymptom,
} from "@/lib/calculators/road_emergency_protocols";
import {
  AlertTriangle,
  Radio,
  Share2,
  Copy,
  Check,
  ShieldAlert,
  PhoneCall,
  MapPin,
  Flame,
  Activity,
  HeartPulse,
  ExternalLink,
  LocateFixed,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface RoadsideBreakdownProtocolsCardProps {
  selectedPartner?: string;
}

export function RoadsideBreakdownProtocolsCard({ selectedPartner }: RoadsideBreakdownProtocolsCardProps) {
  const { route } = useTripCosts();
  const totalKm = Math.round(kmFromStart(route, "es-valencia"));
  const [selectedCountry, setSelectedCountry] = useState<"PL" | "DE" | "FR" | "ES">("FR");
  const [lat, setLat] = useState<number>(44.9125);
  const [lng, setLng] = useState<number>(4.8856);
  const [beaconLang, setBeaconLang] = useState<"pl" | "en" | "es" | "de">("pl");
  const [emergencyIssue, setEmergencyIssue] = useState("Vehicle breakdown on hard shoulder");
  const [copied, setCopied] = useState(false);
  const [expandedSymptom, setExpandedSymptom] = useState<EmergencySymptom | null>("pet_heat_distress");
  const [currentKmMark, setCurrentKmMark] = useState<number>(1400);

  const protocol = getCountryBreakdownProtocol(selectedCountry);
  const triageGuides = getSymptomTriageGuides();
  const nearestVet = findNearestVetClinic(currentKmMark);

  const beacon = generateEmergencyGpsBeacon({
    lat,
    lng,
    messageLang: beaconLang,
    carPlate: "WI 9928X (Volvo V60)",
    emergencyType: emergencyIssue,
  });

  const handleGetLocation = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLat(Math.round(position.coords.latitude * 100000) / 100000);
          setLng(Math.round(position.coords.longitude * 100000) / 100000);
        },
        () => {
          // Keep current fallback coordinates
        }
      );
    }
  };

  const handleCopyBeacon = async () => {
    try {
      await navigator.clipboard.writeText(beacon.shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-800">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              Corridor Emergency & Breakdown Protocols (PL • DE • FR • ES)
            </h3>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Official motorway emergency safety mandates, Orange Call Box procedures, and 1-click WhatsApp GPS beacon.
          </p>
        </div>

        {/* Country Selector */}
        <div className="flex bg-stone-100 p-1 rounded-2xl gap-1 self-start sm:self-auto">
          {(["PL", "DE", "FR", "ES"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCountry(c)}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                selectedCountry === c
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {c === "PL" ? "🇵🇱 Poland" : c === "DE" ? "🇩🇪 Germany" : c === "FR" ? "🇫🇷 France" : "🇪🇸 Spain"}
            </button>
          ))}
        </div>
      </div>

      {/* Protocol Details for Selected Country */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Step-by-step rules */}
        <div className="lg:col-span-2 bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
            <h4 className="text-xs font-serif font-bold text-stone-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Roadside Safety Mandate: {protocol.countryName}
            </h4>
            <a
              href={`tel:${protocol.roadsideAssistancePhone.replace(/\s+/g, "")}`}
              className="min-h-[44px] px-3 py-1.5 bg-red-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-red-900 transition-colors shadow-2xs"
            >
              <PhoneCall className="w-3.5 h-3.5" /> {protocol.roadsideAssistancePhone}
            </a>
          </div>

          <ol className="list-decimal list-inside space-y-1.5 text-xs text-stone-700 leading-relaxed">
            {protocol.stepByStepRules.map((rule, idx) => (
              <li key={idx} className="pl-1">{rule}</li>
            ))}
          </ol>

          {protocol.authorizedTowOnly && (
            <div className="bg-amber-100/70 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 space-y-1">
              <strong>⚠️ French Motorway Law (Concessionnaire Exclusif):</strong>
              <p className="text-[11px] leading-relaxed">
                Private breakdown assistance cannot enter French autoroutes. You MUST use the Orange Emergency Call Box (Borne d'Appel) or the official APRR / VINCI SOS app to dispatch certified recovery.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <div className="p-2 bg-white rounded-xl border border-stone-200 text-stone-700">
              <span className="font-semibold block text-stone-900">Warning Triangle:</span>
              {protocol.safetyMandate.warningTriangleDistanceMeters}m behind vehicle
            </div>
            <div className="p-2 bg-white rounded-xl border border-stone-200 text-stone-700">
              <span className="font-semibold block text-stone-900">Safety Barrier:</span>
              Stand behind guardrail at all times
            </div>
          </div>
        </div>

        {/* 1-Click WhatsApp GPS Beacon */}
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-3 text-xs flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-serif font-bold text-emerald-950 flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-emerald-700" />
                1-Click WhatsApp GPS Beacon
              </h4>
              <button
                onClick={handleGetLocation}
                title="Get Device GPS Location"
                className="min-h-[44px] min-w-[44px] p-2 bg-white text-emerald-800 rounded-xl border border-emerald-300 hover:bg-emerald-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LocateFixed className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-emerald-900">
              Broadcasts exact coordinates and safety status to WhatsApp in 1-click.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-stone-600 block">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-emerald-300 rounded-xl px-2 py-1 text-xs font-mono text-stone-900"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-600 block">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-emerald-300 rounded-xl px-2 py-1 text-xs font-mono text-stone-900"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Language</label>
              <select
                value={beaconLang}
                onChange={(e) => setBeaconLang(e.target.value as any)}
                className="w-full bg-white border border-emerald-300 rounded-xl px-2 py-1 text-xs text-stone-900"
              >
                <option value="pl">🇵🇱 Polski (Polish)</option>
                <option value="en">🇬🇧 English</option>
                <option value="fr">🇫🇷 Français (French)</option>
                <option value="es">🇪🇸 Español (Spanish)</option>
                <option value="de">🇩🇪 Deutsch (German)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <a
              href={beacon.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors text-xs"
            >
              <Share2 className="w-3.5 h-3.5" /> Send WhatsApp GPS Beacon
            </a>

            <button
              onClick={handleCopyBeacon}
              className="w-full min-h-[44px] bg-white hover:bg-stone-50 border border-emerald-300 text-emerald-950 font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied Beacon Text!" : "Copy Coordinates & Text"}
            </button>
          </div>
        </div>
      </div>

      {/* Critical Symptom Triage Guides & 24h Vet Clinic Finder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        {/* Triage Guides */}
        <div className="space-y-3">
          <h4 className="text-xs font-serif font-bold text-stone-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-700" />
            Critical Vehicle & Pet Symptom Triage
          </h4>

          <div className="space-y-2">
            {triageGuides.map((guide) => {
              const isExpanded = expandedSymptom === guide.symptom;
              return (
                <div
                  key={guide.symptom}
                  className="bg-stone-50 border border-stone-200 rounded-2xl overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setExpandedSymptom(isExpanded ? null : guide.symptom)}
                    className="w-full min-h-[44px] p-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-100/80 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase font-mono ${
                        guide.severity === "critical"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {guide.severity}
                      </span>
                      <strong className="text-xs text-stone-900 font-serif">{guide.titleEn}</strong>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-stone-500" /> : <ChevronDown className="w-4 h-4 text-stone-500" />}
                  </button>

                  {isExpanded && (
                    <div className="p-3.5 pt-0 text-xs text-stone-700 space-y-2 border-t border-stone-200/60 mt-1">
                      <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-950 font-medium">
                        <strong>Immediate Action:</strong> {guide.immediateActionEn}
                      </div>
                      <ul className="list-disc list-inside space-y-1 text-[11px] text-stone-600 pl-1">
                        {guide.detailedStepsEn.map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ul>
                      <p className="text-[10px] text-red-700 font-semibold italic">
                        ⚠️ {guide.warningEn}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 24h Corridor Emergency Vet Locator */}
        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3 text-xs flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-serif font-bold text-stone-900 flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-red-600" />
                Nearest 24h Emergency Vet Clinic along Route A
              </h4>
              <span className="text-[10px] bg-red-100 text-red-900 font-bold px-2 py-0.5 rounded-md font-mono">
                24/7 Notdienst
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-stone-500 mb-1">
                <span>Current Route Progress:</span>
                <strong className="text-stone-800 font-mono">{currentKmMark} km / {formatNumber(totalKm)} km</strong>
              </div>
              <input
                type="range"
                min="0"
                max={totalKm}
                step="50"
                value={currentKmMark}
                onChange={(e) => setCurrentKmMark(Number(e.target.value))}
                className="w-full accent-amber-800 cursor-pointer"
              />
            </div>

            <div className="bg-white p-3 rounded-xl border border-stone-200 space-y-1.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-stone-500 font-bold uppercase">
                  {nearestVet.country} • {nearestVet.city}
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-medium px-1.5 py-0.5 rounded">
                  {nearestVet.speaksEnglish ? "English Spoken" : "Local Lang"}
                </span>
              </div>
              <strong className="text-stone-900 block font-serif text-sm">{nearestVet.name}</strong>
              <p className="text-[11px] text-stone-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                {nearestVet.address}
              </p>
            </div>
          </div>

          <a
            href={`tel:${nearestVet.phone24h.replace(/\s+/g, "")}`}
            className="w-full min-h-[44px] bg-red-800 hover:bg-red-900 text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors text-xs"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Call 24h Vet: {nearestVet.phone24h}
          </a>
        </div>
      </div>
    </div>
  );
}
