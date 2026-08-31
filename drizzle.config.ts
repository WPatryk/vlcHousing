import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: process.env.TURSO_DATABASE_URL ? "turso" : "sqlite",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL || "file:data/properties.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
