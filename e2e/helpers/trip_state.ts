import { createClient } from "@libsql/client";
import path from "node:path";

const BUSY_TIMEOUT_MS = 5000;

async function withDatabase(work: (database: ReturnType<typeof createClient>) => Promise<void>): Promise<void> {
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try {
    await database.execute(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    await work(database);
  } finally {
    database.close();
  }
}

export async function resetTripState(): Promise<void> {
  await withDatabase(async (database) => {
    await database.execute("DELETE FROM trip_checkins");
    await database.execute("DELETE FROM trip_overnight_stays");
    // Preserve the original planner receipts in existing journeys; A72 journeys explicitly choose their new connection.
    await database.execute("UPDATE trip_plan SET german_connection = 'hermsdorf'");
    await database.execute("UPDATE relocation_profile SET vehicle_height_with_box_m = NULL");
  });
}

export async function readCheckinRoutes(): Promise<Array<string | null>> {
  let routes: Array<string | null> = [];
  await withDatabase(async (database) => {
    routes = (await database.execute("SELECT route_id FROM trip_checkins ORDER BY id")).rows.map((row) => (row.route_id as string | null));
  });
  return routes;
}

export async function setVehicleHeight(heightM: number): Promise<void> {
  await withDatabase(async (database) => {
    await database.execute({ sql: "UPDATE relocation_profile SET vehicle_height_with_box_m = ?", args: [heightM] });
  });
}
