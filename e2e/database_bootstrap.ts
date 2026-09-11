import fs from "fs";
import { cleanupE2eDatabase, getE2eArtifactsDir, getE2eDatabasePath } from "./database";

async function bootstrapE2eDatabase() {
  const databasePath = getE2eDatabasePath();
  cleanupE2eDatabase(databasePath);
  fs.mkdirSync(getE2eArtifactsDir(), { recursive: true });

  process.env.E2E_DATABASE_PATH = databasePath;
  process.env.TURSO_DATABASE_URL = "";
  process.env.TURSO_AUTH_TOKEN = "";

  const { client } = await import("../src/db");
  const { seedDatabase } = await import("../src/db/seed");
  await seedDatabase();
  client.close();
}

bootstrapE2eDatabase().catch((error: unknown) => {
  console.error("E2E database bootstrap failed:", error);
  process.exitCode = 1;
});
