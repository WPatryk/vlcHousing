import type { Client } from "@libsql/client";

/** Exact historical sample signatures; dates here identify fake rows, never travel defaults. */
export async function purgeLegacyTransitFixtures(client: Client) {
  const receipts = [
    ["ORL-WAW-01", "2026-11-15T09:30:00Z", "Orlen Konin Północ (A2 Motorway)", 74.69, "Fuel Fill-up: 48.5L @ €1.54/L"],
    ["ARAL-SCW-02", "2026-11-15T16:15:00Z", "Aral Autohof Schwabach (A6)", 79.20, "Fuel Fill-up: 45L @ €1.76/L"],
    ["TOT-BES-03", "2026-11-16T12:45:00Z", "TotalEnergies Aire de Besançon (A36)", 95.68, "Fuel Fill-up: 52L @ €1.84/L"],
    ["REP-JON-04", "2026-11-17T14:30:00Z", "Repsol La Jonquera (AP-7 Border)", 79, "Fuel Fill-up: 50L @ €1.58/L"],
    ["AW-A2-TOLL-01", "2026-11-15T11:00:00Z", "Autostrada A2 (Konin ➔ Nowy Tomyśl ➔ Rzepin)", 20.48, "Manual toll barrier"],
    ["APRR-A36-02", "2026-11-16T10:30:00Z", "APRR A36 (Ottmarsheim ➔ Beaune)", 24.8, "Télépéage Liber-t / Fulli transponder"],
    ["VINCI-A9-03", "2026-11-17T11:30:00Z", "VINCI Autoroutes A7 / A9 (Valence ➔ Le Perthus)", 32.4, "Télépéage Liber-t / Fulli transponder"],
    ["DGT-AP7-FREE", "2026-11-17T16:00:00Z", "Autopista AP-7 (La Jonquera ➔ Girona ➔ Valencia)", 0, "Manual toll barrier"],
  ];
  const stints = [
    ["2026-11-15T08:00:00Z", "2026-11-15T12:30:00Z", "Warsaw (Departure)", "Frankfurt (Oder) Border", 0, 480, "Patryk", "Smooth run on A2, quick dog walk at MOP."],
    ["2026-11-15T13:00:00Z", "2026-11-15T16:45:00Z", "Frankfurt (Oder)", "Schwabach / Nuremberg Hotel", 480, 780, "Marlena", "German Autobahn section, arrived at hotel safely."],
  ];
  await client.batch([
    ...receipts.map(args => ({ sql: "DELETE FROM transit_receipts WHERE receipt_ref = ? AND timestamp = ? AND location_or_highway = ? AND amount_eur = ? AND notes = ?", args })),
    ...stints.map(args => ({ sql: "DELETE FROM transit_logs WHERE departure_time = ? AND arrival_time = ? AND start_location = ? AND end_location = ? AND start_km = ? AND end_km = ? AND driver = ? AND notes = ?", args })),
  ], "write");
}
