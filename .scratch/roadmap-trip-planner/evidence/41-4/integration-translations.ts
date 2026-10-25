import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import ts from "typescript";
import { createRequire } from "node:module";
import { translations } from "../../../../src/lib/i18n/translations";
for (const key of ["routeCosts", "whereAreWe"] as const) {
  assert.deepEqual(Object.keys(translations.en[key]).sort(), Object.keys(translations.pl[key]).sort());
  console.log(`${key}: EN/PL keys match (${Object.keys(translations.en[key]).length})`);
}
for (const [ref, key] of [["4f65152fb1ea962409d9036259583459877b9dd4", "routeCosts"], ["303a2aabe3f71768e99f07b907c0e4c59563f95c", "whereAreWe"]] as const) {
  const source = execFileSync("git", ["show", `${ref}:src/lib/i18n/translations.ts`], { encoding: "utf8" });
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const result = { exports: {} as { translations: typeof translations } };
  new Function("exports", "require", compiled)(result.exports, createRequire(process.cwd() + "/package.json"));
  for (const language of ["en", "pl"] as const) assert.deepEqual(translations[language][key], result.exports.translations[language][key]);
  console.log(`${key}: both languages preserved exactly from ${ref}`);
}
console.log(`Probe runtime: ${process.version}; ${process.execPath}`);
