import { defineConfig } from "vitest/config";
import base from "../../../../vitest.config";

export default defineConfig({ ...base, test: { ...base.test,
  include: [".scratch/roadmap-trip-planner/evidence/41-5/local-checkins.test.ts"],
  fileParallelism: false,
} });
