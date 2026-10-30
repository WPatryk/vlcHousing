import fs from "node:fs";
import ts from "typescript";
const files = [
  "src/lib/calculators/trip_planner.test.ts", "src/lib/calculators/trip_replan.test.ts",
  "src/lib/calculators/trip_workspace.test.ts", "src/lib/calculators/route_costs.test.ts",
  "src/components/transit/ReplanBanner.test.tsx", "src/components/transit/TripDayPlan.test.tsx",
  "src/components/transit/WhereAreWeCard.test.tsx", "src/lib/routes/position.test.ts",
];
for (const file of files) {
  let source = fs.readFileSync(file, "utf8");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const edits = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === "composeRoute" && node.arguments.length === 2) edits.push(node.arguments.end);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  for (const position of edits.sort((a, b) => b - a)) source = source.slice(0, position) + ', "hermsdorf"' + source.slice(position);
  fs.writeFileSync(file, source);
}
for (const file of ["src/lib/calculators/trip_replan.test.ts", "src/lib/calculators/trip_workspace.test.ts", "src/lib/calculators/trip_settings.test.ts", "src/lib/calculators/daylight_consumers.test.ts", "src/components/transit/ReplanBanner.test.tsx"]) {
  let source = fs.readFileSync(file, "utf8");
  source = source.replace(/import \{ ([^}]*\bDEFAULT_TRIP_SETTINGS\b[^}]*) \} from ("[^"]*trip_settings");/, (_, names, target) => {
    const remaining = names.split(",").map(name => name.trim()).filter(name => name !== "DEFAULT_TRIP_SETTINGS");
    return `import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";` + (remaining.length ? `\nimport { ${remaining.join(", ")} } from ${target};` : "");
  });
  fs.writeFileSync(file, source);
}
for (const file of ["src/db/trip_persistence.test.ts", "src/db/route_write_guard.test.ts"]) {
  let source = fs.readFileSync(file, "utf8").replace(/expectedEntryLeg: /g, 'expectedConnection: "a72", expectedEntryLeg: ');
  source = source.replace(/actions\.recordCheckinAction\(\{/g, 'actions.recordCheckinAction({ germanConnection: "a72",');
  fs.writeFileSync(file, source);
}
