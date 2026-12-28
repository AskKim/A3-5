#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Writes the PreFlight final report, including the wart report: how many
// critical, high, medium, low and info findings each step left unresolved, in one table you can
// read before tagging a version.
// PART 2 — FOR AI / DEVELOPERS:
//
// SPDX-FileCopyrightText: 2024-2026 AskKim
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// prompts/preflight/uni/scripts/preflight-final-report.mjs — final report and wart aggregation.
//
// The counts come from `docs/preflight-state.json`: the `severity` object `preflight-log.mjs
// --severity` writes on every completed step. This script parses no report prose on purpose —
// summaries are free-form (`## Summary` bullets, `**Verdict:** FLAG (0 CRIT, 7 HIGH)`, `[CRIT]
// None`, `SCORE 90/100`), so a regex over them would be wrong exactly when a step words its
// verdict differently, which is the silent failure the wart report exists to prevent.
//
// The report path each step should write is the manifest's `report` field, nothing else. A step
// that logged counts but left no report on disk is listed as missing and counted as unknown, so
// a step cannot pass by reporting numbers it never wrote down.
//
// Usage:
//   node prompts/preflight/uni/scripts/preflight-final-report.mjs [--write] [--json] [--gate] [--release]
//        [--branch <name>] [--version <tag>] [--step <step-id>]
//
//   --write    write prompts/preflight/uni/reports/final-report.md
//   --gate     exit 1 on any critical or high finding, 2 when a sweep step reported no counts, a
//              report is missing, or a sweep step never ran (unknown is not zero), 0 otherwise
//   --release  with --gate: also exit 2 when a release-track step never ran; a sweep does not pass
//              this flag, so release-only steps never block a sweep
//   --step     print one step's latest record and the report to dig into
//
// Zero dependencies: node built-ins only, so it runs inside a sandboxed AI Studio.

import fs from 'node:fs';

const MANIFEST = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const STATE = 'docs/preflight-state.json';
const OUT = 'prompts/preflight/uni/reports/final-report.md';
const SEVERITIES = ['crit', 'high', 'med', 'low', 'info'];
const COUNTED_STATUSES = ['completed', 'failed'];

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const getArg = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : null;
};

function fail(message) {
  console.error(`FINAL_REPORT_FAILED: ${message}`);
  process.exit(1);
}

let manifest;
let state;
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
} catch {
  fail(`cannot read ${MANIFEST}`);
}
if (!fs.existsSync(STATE)) fail(`${STATE} is missing; run the launcher first`);
try {
  state = JSON.parse(fs.readFileSync(STATE, 'utf8'));
} catch {
  fail(`cannot parse ${STATE}`);
}
const steps = Array.isArray(manifest.steps) ? manifest.steps : [];
const history = Array.isArray(state.history) ? state.history : [];
if (steps.length === 0) fail('manifest has no steps');
if (history.length === 0) fail('history is empty; no step has been logged yet');

const wantBranch = getArg('--branch') ?? state.active_branch ?? null;
const wantVersion = getArg('--version') ?? state.target_version ?? null;
let scoped = history.filter(
  (h) => h && (!wantBranch || h.branch === wantBranch) && (!wantVersion || h.version === wantVersion)
);
let scopeNote = `branch \`${wantBranch}\` @ \`${wantVersion}\``;
if (scoped.length === 0) {
  let latest = null;
  for (const entry of history) {
    if (!entry) continue;
    if (!latest || String(entry.completed_at ?? '') >= String(latest.completed_at ?? '')) latest = entry;
  }
  if (!latest) fail('history has no usable entry');
  scoped = history.filter((h) => h && h.branch === latest.branch && h.version === latest.version);
  scopeNote = `fallback to the latest logged run: branch \`${latest.branch}\` @ \`${latest.version}\` (state names \`${wantBranch}\` @ \`${wantVersion}\`)`;
}

const latestByStep = new Map();
for (const entry of scoped) {
  if (entry && typeof entry.step_id === 'string') latestByStep.set(entry.step_id, entry);
}

const reportPathOf = (step) => (typeof step.report === 'string' ? step.report : null);
const reportOnDisk = (rel) => (rel ? fs.existsSync(`prompts/preflight/uni/${rel}`) : false);

const rows = steps.map((step, index) => {
  const entry = latestByStep.get(step.id) ?? null;
  const raw = entry && entry.severity && typeof entry.severity === 'object' ? entry.severity : null;
  const severity = raw && SEVERITIES.every((key) => Number.isInteger(raw[key])) ? raw : null;
  return {
    index: index + 1,
    id: step.id,
    track: step.track ?? 'preflight',
    phase: step.phase ?? '?',
    status: entry?.status ?? 'not-run',
    at: entry?.completed_at ?? null,
    platform: entry?.platform ?? null,
    severity,
    report: reportPathOf(step),
    reportExists: reportOnDisk(reportPathOf(step)),
    error: entry?.error ?? null,
  };
});

if (has('--step')) {
  const id = getArg('--step');
  const row = rows.find((r) => r.id === id);
  if (!row) fail(`no manifest step "${id}"; steps are: ${rows.map((r) => r.id).join(', ')}`);
  console.log(
    JSON.stringify(
      {
        step: row.id,
        phase: row.phase,
        status: row.status,
        logged_at: row.at,
        platform: row.platform,
        severity: row.severity,
        report: row.report,
        error: row.error,
        dig_in: row.report
          ? row.reportExists
            ? `open ${row.report}`
            : `MISSING — ${row.report} was declared but never written`
          : 'no report path declared for this step in the manifest; the counts above are its whole record',
      },
      null,
      2
    )
  );
  process.exit(0);
}

const total = Object.fromEntries(SEVERITIES.map((key) => [key, 0]));
for (const row of rows) {
  if (!row.severity) continue;
  for (const key of SEVERITIES) total[key] += row.severity[key];
}

const unreported = rows.filter((row) => row.severity === null && COUNTED_STATUSES.includes(row.status));
const notRun = rows.filter((row) => row.status === 'not-run');
const notRunSweep = notRun.filter((row) => row.track !== 'release');
const notRunRelease = notRun.filter((row) => row.track === 'release');
const failed = rows.filter((row) => row.status === 'failed');
const blockers = rows.filter((row) => row.severity && (row.severity.crit > 0 || row.severity.high > 0));
const missingReports = rows.filter((row) => !row.reportExists && COUNTED_STATUSES.includes(row.status));

if (has('--json')) {
  console.log(
    JSON.stringify(
      {
        scope: scopeNote,
        generated_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        steps: rows,
        totals: total,
        blockers: blockers.map((r) => r.id),
        unreported: unreported.map((r) => r.id),
        report_missing: missingReports.map((r) => r.id),
        not_run: notRun.map((r) => r.id),
        not_run_release: notRunRelease.map((r) => r.id),
        failed: failed.map((r) => r.id),
      },
      null,
      2
    )
  );
  process.exit(has('--gate') ? gateExit(has('--release')) : 0);
}

const cell = (value) => (value === null || value === undefined ? '—' : String(value));
const tableLines = [
  '| # | Step | Phase | Status | CRIT | HIGH | MED | LOW | INFO | Report |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map(
    (row) =>
      `| ${row.index} | \`${row.id}\` | ${row.phase} | ${row.status} | ${cell(row.severity?.crit)} | ${cell(
        row.severity?.high
      )} | ${cell(row.severity?.med)} | ${cell(row.severity?.low)} | ${cell(row.severity?.info)} | ${
        row.report ? `\`${row.report}\`` : '—'
      } |`
  ),
  `| | **Total** | | | **${total.crit}** | **${total.high}** | **${total.med}** | **${total.low}** | **${total.info}** | |`,
];

const blockerLine = blockers.length
  ? `**BLOCKERS: ${total.crit} critical, ${total.high} high** — do not tag until each is resolved or consciously accepted.`
  : 'No critical or high finding is open.';

const report = [
  '# PreFlight Final Report',
  '',
  `**Written:** ${new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')}`,
  `**Scope:** ${scopeNote} · ${steps.length} manifest steps, latest entry per step.`,
  '',
  '## Wart Report',
  '',
  'Unresolved findings each step left behind, by the severity that step assigned them. `—` is not a',
  'zero: it means the step reported no counts, so its number is unknown.',
  '',
  ...tableLines,
  '',
  `**Totals:** CRIT ${total.crit} · HIGH ${total.high} · MED ${total.med} · LOW ${total.low} · INFO ${total.info}`,
  '',
  `- ${blockerLine}`,
  `- **Unreported: ${unreported.length}** step(s) carried no counts — unknown, not zero.`,
  `- **Report missing: ${missingReports.length}** step(s) logged counts but left no report on disk — unknown, not zero.`,
  `- **Not run: ${notRun.length}** step(s) have no entry for this branch and version (${notRunSweep.length} sweep, ${notRunRelease.length} release track).`,
  `- **Failed: ${failed.length}** step(s).`,
  '',
  '### Steps With Critical Or High Findings',
  '',
  ...(blockers.length
    ? blockers.map(
        (row) =>
          `- \`${row.id}\` — CRIT ${row.severity.crit}, HIGH ${row.severity.high}, MED ${row.severity.med}, LOW ${row.severity.low}, INFO ${row.severity.info}${row.report ? ` — dig in: \`${row.report}\`` : ''}`
      )
    : ['None.']),
  '',
  '### Steps That Reported No Counts',
  '',
  ...(unreported.length
    ? unreported.map((row) => `- \`${row.id}\` — ${row.status}, logged ${row.at ?? 'unknown'}${row.error ? `: ${row.error}` : ''}`)
    : ['None.']),
  '',
  '### Steps Whose Declared Report Is Missing',
  '',
  ...(missingReports.length
    ? missingReports.map(
        (row) => `- \`${row.id}\` — ${row.status}, declared \`${row.report}\`, no such file`
      )
    : ['None.']),
  '',
  '### Not Run, Failed Or Blocked',
  '',
  ...[
    ...notRunSweep.map((row) => `- \`${row.id}\` — not run for this branch and version`),
    ...notRunRelease.map((row) => `- \`${row.id}\` — release track, not run (expected outside a release)`),
    ...failed.map((row) => `- \`${row.id}\` — failed${row.error ? `: ${row.error}` : ''}`),
  ],
  ...((notRun.length === 0 && failed.length === 0) ? ['None.'] : []),
  '',
  '## How To Dig In',
  '',
  '- Each count is the step\'s own classification of what it left unresolved, written by',
  '  `preflight-log.mjs --severity` into that step\'s latest `history[]` entry.',
  '- `node prompts/preflight/uni/scripts/preflight-final-report.mjs --step <id>` prints one step\'s',
  '  record and the report its counts came from.',
  '- Regenerate this file with `npm run preflight:report -- --write`; gate it with `--gate`.',
  '',
  '## Machine Summary',
  '',
  '```',
  `WART_TOTAL crit=${total.crit} high=${total.high} med=${total.med} low=${total.low} info=${total.info}`,
  `WARTS_BLOCKERS=${blockers.length}`,
  `WARTS_UNREPORTED=${unreported.length}`,
  `WARTS_REPORT_MISSING=${missingReports.length}`,
  `WARTS_NOT_RUN=${notRun.length}`,
  `WARTS_RELEASE_NOT_RUN=${notRunRelease.length}`,
  `WARTS_FAILED=${failed.length}`,
  '```',
  '',
].join('\n');

if (has('--write')) {
  fs.mkdirSync('prompts/preflight/uni/reports', { recursive: true });
  fs.writeFileSync(OUT, report, 'utf8');
}

console.log(`SCOPE: ${scopeNote}`);
console.log('');
console.log('WART REPORT — unresolved findings left by each step');
console.log(tableLines.join('\n'));
console.log('');
console.log(`WART_TOTAL crit=${total.crit} high=${total.high} med=${total.med} low=${total.low} info=${total.info}`);
console.log(`WARTS_BLOCKERS=${blockers.length} WARTS_UNREPORTED=${unreported.length} WARTS_REPORT_MISSING=${missingReports.length} WARTS_NOT_RUN=${notRun.length} WARTS_RELEASE_NOT_RUN=${notRunRelease.length} WARTS_FAILED=${failed.length}`);
console.log(blockerLine);
if (has('--write')) console.log(`WROTE ${OUT}`);

function gateExit(releaseGate = false) {
  if (total.crit > 0 || total.high > 0) return 1;
  if (unreported.length > 0 || missingReports.length > 0 || notRunSweep.length > 0) return 2;
  if (releaseGate && notRunRelease.length > 0) return 2;
  return 0;
}

if (has('--gate')) {
  const releaseGate = has('--release');
  const code = gateExit(releaseGate);
  if (code === 1) console.error('WART_GATE: FAIL — critical or high findings are open.');
  else if (code === 2)
    console.error(
      'WART_GATE: UNKNOWN — at least one step reported no counts, declared a report it never wrote, or never ran; unknown is not zero.' +
        (releaseGate ? '' : ' (Release-track steps not run are expected outside a release; pass --release to hold on them.)')
    );
  else
    console.log(
      'WART_GATE: PASS — no critical or high findings, and every step that must run for this gate reported counts.'
    );
  process.exit(code);
}
