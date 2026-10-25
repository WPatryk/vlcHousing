import fs from "node:fs";
const p = "src/lib/calculators/trip_workspace.ts";
let s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
s = s.replace(/\r\n/g, "\n");
const must = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a.slice(0, 50)); s = s.replace(a, b); };
must(`function planFromPosition(`, `/** A partner's phone clock can run behind a check-in made on another phone; the engine rejects a clock before the check-in. */
export function effectiveNow(position: TripPosition, now: string): string {
  return Date.parse(now) < Date.parse(position.at) ? position.at : now;
}

function planFromPosition(`);
must(`  const at = Date.parse(now) < Date.parse(position.at) ? position.at : now;\n`, ``);
must(`{ kmFromStart: position.kmFromStart, at }); }`, `{ kmFromStart: position.kmFromStart, at: effectiveNow(position, now) }); }`);
fs.writeFileSync(p, s.replace(/\n/g, eol));
