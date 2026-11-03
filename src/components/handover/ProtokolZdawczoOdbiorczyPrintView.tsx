"use client";

import React from "react";
import {
  WarsawApartmentItemInput,
  HandoverProtocolDetails,
  groupItemsByRoom,
  getConditionBadgeConfig,
  getStandardPolishHandoverClauses,
} from "@/lib/calculators/warsaw_inventory";
import { handoverLabel } from "@/lib/i18n/handover_labels";
import { translations } from "@/lib/i18n/translations";
import {
  FileText,
  Printer,
  Copy,
  Check,
  Building,
  User,
  Zap,
  Key,
  Layers,
  ShieldAlert,
} from "lucide-react";

interface ProtokolZdawczoOdbiorczyPrintViewProps {
  details: HandoverProtocolDetails;
  items: WarsawApartmentItemInput[];
}

export function ProtokolZdawczoOdbiorczyPrintView({
  details,
  items,
}: ProtokolZdawczoOdbiorczyPrintViewProps) {
  const groupedRooms = groupItemsByRoom(items);
  const clauses =
    details.legalClauses ||
    getStandardPolishHandoverClauses(details.protocolType || "handover_to_tenant");

  const isReturn = details.protocolType === "return_from_tenant";
  const protocolTitle = isReturn
    ? "PROTOKÓŁ ZDAWCZO-ODBIORCZY ZWROTU LOKALU MIESZKALNEGO"
    : "PROTOKÓŁ ZDAWCZO-ODBIORCZY WYDANIA LOKALU MIESZKALNEGO";

  return (
    <div className="bg-white text-stone-900 font-sans p-6 sm:p-10 max-w-4xl mx-auto border border-stone-200 rounded-3xl shadow-xl print:p-0 print:border-none print:shadow-none print:max-w-none print:rounded-none">
      {/* Document Header */}
      <div className="border-b-2 border-stone-900 pb-4 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-black tracking-tight uppercase text-stone-950 print:text-black">
              {protocolTitle}
            </h1>
            <p className="text-xs text-stone-600 font-mono mt-1 print:text-stone-800">
              Załącznik do Umowy Najmu Lokalu Mieszkalnego • Warszawa
            </p>
          </div>
          <div className="text-right text-xs font-mono text-stone-600 print:text-stone-800">
            <p>Data sporządzenia:</p>
            <p className="font-bold text-stone-900 print:text-black text-sm">
              {details.handoverDate || "........................"}
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Parties and Property */}
      <section className="mb-6 print-avoid-break">
        <h2 className="text-xs font-bold font-mono uppercase tracking-wider bg-stone-100 print:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg border border-stone-300 mb-3">
          1. Dane Stron i Przedmiotu Najmu
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-stone-50 print:bg-white rounded-xl border border-stone-200 print:border-stone-400">
            <p className="font-bold text-stone-900 print:text-black uppercase text-[11px] mb-1">
              Wynajmujący (Zdający):
            </p>
            <p className="font-semibold text-stone-950 text-sm">{details.landlordName || "Patryk Wieczorek / Marlena"}</p>
            {details.landlordId && (
              <p className="text-stone-600 font-mono mt-0.5">PESEL / Nr dowodu: {details.landlordId}</p>
            )}
            {details.landlordPhone && (
              <p className="text-stone-600 font-mono">Tel: {details.landlordPhone}</p>
            )}
          </div>

          <div className="p-3 bg-stone-50 print:bg-white rounded-xl border border-stone-200 print:border-stone-400">
            <p className="font-bold text-stone-900 print:text-black uppercase text-[11px] mb-1">
              Najemca (Odbierający):
            </p>
            <p className="font-semibold text-stone-950 text-sm">{details.tenantName || "...................................................."}</p>
            <p className="text-stone-600 font-mono mt-0.5">
              PESEL / Nr dowodu: {details.tenantId || "........................................"}
            </p>
            <p className="text-stone-600 font-mono">
              Tel: {details.tenantPhone || "........................................"}
            </p>
          </div>
        </div>

        <div className="mt-3 p-3 bg-stone-50 print:bg-white rounded-xl border border-stone-200 print:border-stone-400 text-xs">
          <span className="font-bold text-stone-900 print:text-black">Adres Lokalu Mieszkalnego: </span>
          <span className="font-semibold">{details.propertyAddress || "ul. Mokotowska 45 m. 12, 00-542 Warszawa"}</span>
        </div>
      </section>

      {/* Section 2: Meter Readings */}
      <section className="mb-6 print-avoid-break">
        <h2 className="text-xs font-bold font-mono uppercase tracking-wider bg-stone-100 print:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg border border-stone-300 mb-3">
          2. Stany Liczników Mediów na Dzień Przekazania
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse border border-stone-300">
            <thead>
              <tr className="bg-stone-100 print:bg-stone-200 text-stone-900 border-b border-stone-300">
                <th className="p-2 border-r border-stone-300 font-bold">Medium / Rodzaj</th>
                <th className="p-2 border-r border-stone-300 font-bold">Nr Licznika</th>
                <th className="p-2 border-r border-stone-300 font-bold">Lokalizacja</th>
                <th className="p-2 border-r border-stone-300 font-bold text-right">Stan Licznika</th>
                <th className="p-2 border-r border-stone-300 font-bold text-center">Jednostka</th>
                <th className="p-2 font-bold">Uwagi / Taryfa</th>
              </tr>
            </thead>
            <tbody>
              {details.meters && details.meters.length > 0 ? (
                details.meters.map((meter) => (
                  <tr key={meter.id} className="border-b border-stone-300 hover:bg-stone-50">
                    <td className="p-2 border-r border-stone-300 font-semibold">{meter.namePl}</td>
                    <td className="p-2 border-r border-stone-300 font-mono text-[11px]">{meter.meterNumber || "---"}</td>
                    <td className="p-2 border-r border-stone-300 text-stone-700">{meter.location || "Szacht"}</td>
                    <td className="p-2 border-r border-stone-300 font-mono font-bold text-right text-stone-950 text-sm">
                      {meter.initialReading || ".........."}
                    </td>
                    <td className="p-2 border-r border-stone-300 font-mono text-center">{meter.unit}</td>
                    <td className="p-2 text-stone-600 text-[11px]">{meter.tariffOrNotes || "-"}</td>
                  </tr>
                ))
              ) : (
                <>
                  <tr className="border-b border-stone-300">
                    <td className="p-2 border-r border-stone-300 font-semibold">Energia elektryczna</td>
                    <td className="p-2 border-r border-stone-300 font-mono">---</td>
                    <td className="p-2 border-r border-stone-300">Klatka schodowa</td>
                    <td className="p-2 border-r border-stone-300 font-mono font-bold text-right">{details.electricityMeterReading || ".........."}</td>
                    <td className="p-2 border-r border-stone-300 font-mono text-center">kWh</td>
                    <td className="p-2 text-stone-600 text-[11px]">Taryfa G11</td>
                  </tr>
                  <tr className="border-b border-stone-300">
                    <td className="p-2 border-r border-stone-300 font-semibold">Woda zimna (ZW)</td>
                    <td className="p-2 border-r border-stone-300 font-mono">---</td>
                    <td className="p-2 border-r border-stone-300">Szacht łazienka</td>
                    <td className="p-2 border-r border-stone-300 font-mono font-bold text-right">{details.coldWaterMeterReading || ".........."}</td>
                    <td className="p-2 border-r border-stone-300 font-mono text-center">m³</td>
                    <td className="p-2 text-stone-600 text-[11px]">-</td>
                  </tr>
                  <tr className="border-b border-stone-300">
                    <td className="p-2 border-r border-stone-300 font-semibold">Woda ciepła (CW)</td>
                    <td className="p-2 border-r border-stone-300 font-mono">---</td>
                    <td className="p-2 border-r border-stone-300">Szacht łazienka</td>
                    <td className="p-2 border-r border-stone-300 font-mono font-bold text-right">{details.hotWaterMeterReading || ".........."}</td>
                    <td className="p-2 border-r border-stone-300 font-mono text-center">m³</td>
                    <td className="p-2 text-stone-600 text-[11px]">-</td>
                  </tr>
                  <tr className="border-b border-stone-300">
                    <td className="p-2 border-r border-stone-300 font-semibold">Centralne Ogrzewanie (C.O.)</td>
                    <td className="p-2 border-r border-stone-300 font-mono">---</td>
                    <td className="p-2 border-r border-stone-300">Szacht korytarz</td>
                    <td className="p-2 border-r border-stone-300 font-mono font-bold text-right">{details.heatingMeterReading || ".........."}</td>
                    <td className="p-2 border-r border-stone-300 font-mono text-center">GJ</td>
                    <td className="p-2 text-stone-600 text-[11px]">Ciepłomierz</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Handed Over Keys */}
      <section className="mb-6 print-avoid-break">
        <h2 className="text-xs font-bold font-mono uppercase tracking-wider bg-stone-100 print:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg border border-stone-300 mb-3">
          3. Przekazane Klucze, Chipy i Piloty
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {details.keys && details.keys.length > 0 ? (
            details.keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between p-2.5 bg-stone-50 print:bg-white rounded-xl border border-stone-200 print:border-stone-300"
              >
                <div>
                  <p className="font-semibold text-stone-900">{k.namePl}</p>
                  {k.description && <p className="text-[11px] text-stone-600">{k.description}</p>}
                </div>
                <span className="font-mono font-bold text-sm px-2.5 py-1 bg-stone-200 print:bg-stone-100 rounded-lg text-stone-900">
                  {k.quantity} szt.
                </span>
              </div>
            ))
          ) : (
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 col-span-2">
              <p className="text-stone-700">
                {details.keysHandedOver?.join(", ") ||
                  "2 komplety kluczy do drzwi, 1 klucz do skrzynki pocztowej, 2 chipy do domofonu"}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Section 4: Room-by-Room Inventory */}
      <section className="mb-6">
        <h2 className="text-xs font-bold font-mono uppercase tracking-wider bg-stone-100 print:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg border border-stone-300 mb-3">
          4. Spis Wyposażenia, Mebli i Urządzeń AGD/RTV
        </h2>

        {items.length === 0 ? (
          <p className="text-xs text-stone-500 italic p-3 border border-stone-200 rounded-xl">
            Lokal przekazywany bez ruchomego wyposażenia (wyłącznie stałe elementy zabudowy i instalacje).
          </p>
        ) : (
          <div className="space-y-4">
            {groupedRooms.map((group) => {
              if (group.items.length === 0) return null;
              return (
                <div key={group.room} className="print-avoid-break">
                  <div className="flex justify-between items-center bg-stone-50 print:bg-stone-100 px-3 py-1.5 rounded-t-lg border-t border-x border-stone-300">
                    <span className="font-bold text-xs uppercase text-stone-900 font-mono">
                      📍 {handoverLabel(group.room, translations.pl)}
                    </span>
                    <span className="text-[11px] font-mono text-stone-600">
                      Pozycji: {group.items.length} • Wartość szac.: {group.totalValuePln.toLocaleString()} PLN
                    </span>
                  </div>

                  <table className="w-full text-left text-xs border-collapse border border-stone-300 rounded-b-lg overflow-hidden">
                    <thead>
                      <tr className="bg-stone-100 print:bg-stone-200 text-stone-800 border-b border-stone-300 text-[11px]">
                        <th className="p-1.5 border-r border-stone-300 w-8 text-center">Lp.</th>
                        <th className="p-1.5 border-r border-stone-300 font-semibold">Przedmiot / Wyposażenie</th>
                        <th className="p-1.5 border-r border-stone-300 font-semibold w-24">Kategoria</th>
                        <th className="p-1.5 border-r border-stone-300 font-semibold w-12 text-center">Ilość</th>
                        <th className="p-1.5 border-r border-stone-300 font-semibold w-28 text-center">Stan</th>
                        <th className="p-1.5 font-semibold">Uwagi / Numery seryjne</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((item, idx) => {
                        const badge = getConditionBadgeConfig(item.condition);
                        return (
                          <tr key={item.id || idx} className="border-b border-stone-200 hover:bg-stone-50/80">
                            <td className="p-1.5 border-r border-stone-300 text-center font-mono text-[11px]">
                              {idx + 1}
                            </td>
                            <td className="p-1.5 border-r border-stone-300 font-medium text-stone-900">
                              {item.itemName}
                              {item.isEssential && (
                                <span className="ml-1 text-[10px] text-amber-700 font-bold">★</span>
                              )}
                            </td>
                            <td className="p-1.5 border-r border-stone-300 text-stone-600 text-[11px]">
                              {handoverLabel(item.category || "Other", translations.pl)}
                            </td>
                            <td className="p-1.5 border-r border-stone-300 text-center font-mono font-semibold">
                              {item.quantity || 1}
                            </td>
                            <td className="p-1.5 border-r border-stone-300 text-center text-[11px]">
                              <span className="font-semibold text-stone-800">{badge.label.split(" (")[0]}</span>
                            </td>
                            <td className="p-1.5 text-stone-600 text-[11px]">
                              {item.notes || "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 5: Legal Declarations */}
      <section className="mb-6 print-avoid-break">
        <h2 className="text-xs font-bold font-mono uppercase tracking-wider bg-stone-100 print:bg-stone-200 text-stone-900 px-3 py-1.5 rounded-lg border border-stone-300 mb-3">
          5. Oświadczenia Prawne Stron i Uwagi Końcowe
        </h2>
        <ol className="list-decimal list-inside space-y-1.5 text-xs text-stone-800 pl-1 leading-relaxed">
          {clauses.map((clause, idx) => (
            <li key={idx} className="pl-1">
              <span>{clause}</span>
            </li>
          ))}
        </ol>

        {details.generalNotes && (
          <div className="mt-3 p-3 bg-amber-50 print:bg-white rounded-xl border border-amber-200 print:border-stone-300 text-xs">
            <span className="font-bold text-amber-900 print:text-black">Dodatkowe ustalenia i uwagi stron: </span>
            <span className="text-stone-800">{details.generalNotes}</span>
          </div>
        )}
      </section>

      {/* Section 6: Dual Signature Blocks */}
      <section className="pt-6 border-t-2 border-stone-900 print-avoid-break">
        <div className="grid grid-cols-2 gap-8 text-xs text-center">
          <div>
            <p className="font-bold text-stone-900 print:text-black uppercase text-[11px] mb-12">
              WYNAJMUJĄCY (Zdający):
            </p>
            <div className="border-t border-stone-400 pt-1.5">
              <p className="font-semibold text-stone-900">{details.landlordName || "Patryk Wieczorek / Marlena"}</p>
              <p className="text-[10px] text-stone-500 font-mono">(podpis czytelny)</p>
            </div>
          </div>

          <div>
            <p className="font-bold text-stone-900 print:text-black uppercase text-[11px] mb-12">
              NAJEMCA (Odbierający):
            </p>
            <div className="border-t border-stone-400 pt-1.5">
              <p className="font-semibold text-stone-900">{details.tenantName || "...................................................."}</p>
              <p className="text-[10px] text-stone-500 font-mono">(podpis czytelny)</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
