import { initializeDatabase } from "./index";

export async function seedDatabase() {
  console.log("Ensuring database schema tables exist...");
  await initializeDatabase();
}

if (require.main === module || process.argv[1]?.includes("seed.ts")) {
  seedDatabase()
    .then(() => {
      console.log("Seed script completed.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed script failed:", err);
      process.exit(1);
    });
}
