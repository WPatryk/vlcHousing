const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { LegacyESLint } = require('eslint/use-at-your-own-risk');
(async () => {
  const files = [...new Set([
    ...execFileSync('git', ['diff', '--name-only'], { encoding: 'utf8' }).trim().split(/\r?\n/),
    ...execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { encoding: 'utf8' }).trim().split(/\r?\n/),
  ])].filter(file => /^(src|e2e)\/.*\.tsx?$/.test(file));
  const eslint = new LegacyESLint({ overrideConfig: { rules: { complexity: ['warn', 0] } } });
  const reports = [];
  for (const file of files) {
    let baseline = '';
    try { baseline = execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch {}
    const before = baseline ? await eslint.lintText(baseline, { filePath: file }) : [];
    const after = await eslint.lintText(fs.readFileSync(file, 'utf8'), { filePath: file });
    const messages = results => results.flatMap(result => result.messages).filter(message => message.ruleId === 'complexity');
    reports.push({ file, before: messages(before), after: messages(after) });
  }
  fs.writeFileSync('.scratch/adjustable-road-trip-final/evidence/70/complexity-r2-results.json', JSON.stringify(reports, null, 2));
  for (const report of reports) {
    const high = report.after.filter(message => Number(message.message.match(/complexity of (\d+)/)[1]) > 10);
    for (const message of high) console.log(`${report.file}:${message.line} ${message.message}`);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
