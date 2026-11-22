import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const REMOVED_MODULE = /lib\/routes\b|trip_planner|trip_replan|trip_workspace|trip_settings|trip_allowance|day_driving_allowance|previous_plan|route_costs|route_comparison|daylight|driving_transit_costs|TripCostContext|TripAnchorContext|trip_persistence|trip_version|trip_validation|fixtures\/trip\b|TransitPocketCard|transit_pocket_card|trip_documents|useSavedTripDocuments|SetupWizardModal|DiagnosticsModal|useSyncedProfileDates/;
const IMPORT_SPECIFIER = /(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*|vi\.mock\s*\(\s*)["']([^"']+)["']/g;

function listFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(entryPath) : [entryPath.replaceAll("\\", "/")];
  });
}

describe("Removed route and trip code", () => {
  const files = ["src", "e2e"].flatMap(listFiles);

  it("has no file named after a removed route or trip module", () => {
    expect(files.filter((file) => REMOVED_MODULE.test(file))).toEqual([]);
  });

  it("has no import of a removed route or trip module", () => {
    const offenders = files.filter((file) => /\.(ts|tsx)$/.test(file)).flatMap((file) =>
      [...fs.readFileSync(file, "utf8").matchAll(IMPORT_SPECIFIER)]
        .filter(([, specifier]) => REMOVED_MODULE.test(specifier))
        .map(([, specifier]) => `${file} imports ${specifier}`));
    expect(offenders).toEqual([]);
  });
});
