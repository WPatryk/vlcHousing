import fs from "node:fs";
function edit(p, pairs) {
  let s = fs.readFileSync(p, "utf8");
  const eol = s.includes("\r\n") ? "\r\n" : "\n";
  s = s.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(p + " missing: " + a.slice(0, 70)); s = s.replace(a, b); }
  fs.writeFileSync(p, s.replace(/\n/g, eol));
}
edit("src/app/page.tsx", [
  ['import { tripOvernightStays } from "@/db/schema";', 'import { tripCheckins, tripOvernightStays } from "@/db/schema";'],
  ['import { asc, desc, eq } from "drizzle-orm";', 'import { asc, desc } from "drizzle-orm";'],
  ['    dbProfile,\n  ] = await Promise.all([', '    dbProfile,\n    tripStays,\n    allTripCheckins,\n  ] = await Promise.all(['],
  ['    db.query.relocationProfile.findFirst(),\n  ]);', '    db.query.relocationProfile.findFirst(),\n    db.select().from(tripOvernightStays).orderBy(asc(tripOvernightStays.nightIndex)),\n    db.select().from(tripCheckins).orderBy(asc(tripCheckins.id)),\n  ]);'],
  ['      tripCostSettings={{ settings: readTripSettings(trip), lockedStays: await db.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked")) }}',
   '      tripCostSettings={{ settings: readTripSettings(trip), lockedStays: tripStays.filter((stay) => stay.status === "locked") }}\n      tripStays={tripStays}\n      tripCheckins={allTripCheckins}'],
]);
edit("src/components/CommandCenterApp.tsx", [
  ['  TransitReceipt,\n} from "@/db/schema";', '  TransitReceipt,\n  TripCheckin,\n  TripOvernightStay,\n} from "@/db/schema";'],
  ['  tripCostSettings: TripCostSettings;\n}', '  tripCostSettings: TripCostSettings;\n  tripStays?: TripOvernightStay[];\n  tripCheckins?: TripCheckin[];\n}'],
  ['  tripCostSettings,\n}: CommandCenterAppProps) {', '  tripCostSettings,\n  tripStays = [],\n  tripCheckins = [],\n}: CommandCenterAppProps) {'],
  ['              transitReceipts={transitReceipts}\n            />\n          )}\n\n          {activeTab === "runway"', '              transitReceipts={transitReceipts}\n              tripStays={tripStays}\n              tripCheckins={tripCheckins}\n              profile={profile}\n            />\n          )}\n\n          {activeTab === "runway"'],
]);
