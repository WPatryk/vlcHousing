import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { loadESLint } from "eslint";
const ESLint = await loadESLint({ useFlatConfig: false });
const eslint = new ESLint({ overrideConfig: { rules: { complexity: ["warn", 0] } } });
const paths = execFileSync("git", ["diff", "--name-only", "--", "src"], { encoding: "utf8" }).trim().split(/\r?\n/).filter(file => /\.tsx?$/.test(file) && !file.includes(".test."));
paths.push("src/lib/routes/route_a72_geometry.ts");
const result = [];
for (const filePath of paths) {
  let before = "";
  try { before = execFileSync("git", ["show", `15483cf:${filePath}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch {}
  const versions = {};
  for (const [version, content] of [["before", before], ["after", fs.readFileSync(filePath, "utf8")]]) {
    const [report] = await eslint.lintText(content, { filePath });
    versions[version] = report.messages.filter(message => message.ruleId === "complexity").map(message => ({ line: message.line, message: message.message }));
  }
  result.push({ filePath, ...versions });
}
fs.writeFileSync(".scratch/adjustable-road-trip-next/evidence/64/complexity.json", JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
