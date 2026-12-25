#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Checks the preflight prompts and manifest for broken links, naming drift and missing pieces.
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/preflight-lint.mjs — Zero-dependency preflight integrity, mate-link & prefix linter
// Last Updated: 2026-11-28T00:00:00-08:00

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { RETIRED_MARKER, renderAll } from './gen-preflight.mjs';

const root = 'prompts/preflight/uni';
const runDir = join(root, 'run');
const readDir = join(runDir, 'read');
const cleanTemplate = join(root, 'templates', 'pf-launcher-uni-clean.md');
const launcher = join(root, 'pf-launcher-uni.md');
const checkPrefix = process.argv.includes('--check-prefix');
const MAX_FILE_SIZE = 262144; // 256 KB
const errors = [];

const forbidden = [
  /PF-launcher\.md/,
  /run\/docs\//,
  /run\/tokens\.md/,
  /run\/wiring\.md/,
  /\[ONE-TIME-SETUP\]/,
  /\[PER-RELEASE SINGLE-USE\]/,
  /\[PER-RELEASE\]/,
  /PER_RELEASE/,
  /master_launcher_clean\.md/,
];

const allFiles = [];
function walk(dir) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.name !== e.name.toLowerCase()) errors.push(`Uppercase name: ${full}`);
    if (e.isDirectory()) walk(full);
    else allFiles.push(full);
  }
}

walk(root);

for (const f of allFiles) {
  if (statSync(f).size > MAX_FILE_SIZE) continue;
  if (f.endsWith('.json')) {
    try {
      JSON.parse(readFileSync(f, 'utf8'));
    } catch (err) {
      errors.push(`Invalid JSON in ${f}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  if (f.endsWith('.md') && !f.includes('feedback')) {
    const txt = readFileSync(f, 'utf8');
    for (const rx of forbidden) {
      if (rx.test(txt)) errors.push(`Forbidden legacy pattern ${rx} in ${f}`);
    }
  }
}

if (existsSync(launcher) && statSync(launcher).size <= MAX_FILE_SIZE) {
  const lTxt = readFileSync(launcher, 'utf8');
  const cStart = lTxt.indexOf('=== CONSTRAINTS ===');
  const cEnd = lTxt.indexOf('===================', cStart);
  const cBlock = cStart !== -1 && cEnd !== -1 ? lTxt.slice(cStart, cEnd) : lTxt;
  const matches = cBlock.match(/^(\d+)\./gm) || [];
  const seen = new Set();
  for (const m of matches) {
    if (seen.has(m)) errors.push(`Duplicate constraint numbering in ${launcher}: ${m}`);
    seen.add(m);
  }
}

if (existsSync(runDir) && existsSync(readDir)) {
  const prompts = readdirSync(runDir).filter((f) => f.endsWith('.md'));
  const readmes = readdirSync(readDir).filter((f) => f.endsWith('-readme.md'));
  const promptSet = new Set(prompts);
  const readmeSet = new Set(readmes);
  for (const file of prompts) {
    const mate = file.replace(/\.md$/, '-readme.md');
    if (!readmeSet.has(mate)) {
      errors.push(`Missing mate readme for ${file}: expected ${mate}`);
      continue;
    }
    const pPath = join(runDir, file);
    const rPath = join(readDir, mate);
    if (statSync(pPath).size <= MAX_FILE_SIZE && statSync(rPath).size <= MAX_FILE_SIZE) {
      const pTxt = readFileSync(pPath, 'utf8');
      const rTxt = readFileSync(rPath, 'utf8');
      if (!pTxt.includes(`prompts/preflight/uni/run/read/${mate}`)) {
        errors.push(`Missing mate link in ${file} -> ${mate}`);
      }
      if (!rTxt.includes(`prompts/preflight/uni/run/${file}`)) {
        errors.push(`Missing mate link in ${mate} -> ${file}`);
      }
    }
  }
  for (const r of readmes) {
    const mate = r.replace(/-readme\.md$/, '.md');
    if (!promptSet.has(mate)) errors.push(`Orphaned readme with no prompt mate: ${r}`);
  }
}

// Dual-audience convention (`docs/ARCHITECTURE_GUIDE.md` pattern): every module prompt carries a
// short human/AI header, and every readmate is split into a plain-English Part 1 and a technical
// Part 2. The convention only ever existed by hand, so it decayed into single-audience files; it is
// a gate now, and a new run file missing either half fails here instead of quietly reverting.
const PART1_PROMPT = /Part\s*1\s*[-\u2013\u2014]\s*For A Human/i;
const PART2_PROMPT = /Part\s*2\s*[-\u2013\u2014]\s*For The AI/i;
const PART1_README = '## Part 1: Plain-English Guide';
const PART2_README = '## Part 2: Technical Reference';
if (existsSync(runDir) && existsSync(readDir)) {
  const at = (txt, pattern) => (pattern instanceof RegExp ? txt.search(pattern) : txt.indexOf(pattern));
  const checkDualAudience = (path, first, second, label) => {
    if (!existsSync(path) || statSync(path).size > MAX_FILE_SIZE) return;
    const txt = readFileSync(path, 'utf8');
    const a = at(txt, first);
    const b = at(txt, second);
    if (a === -1 || b === -1) {
      errors.push(`${label} is missing its dual-audience block in ${path}: needs a Part 1 human block and a Part 2 AI block`);
      return;
    }
    if (a > b) errors.push(`Dual-audience blocks are out of order in ${path}: Part 1 must come before Part 2`);
  };
  for (const f of readdirSync(runDir).filter((n) => n.endsWith('.md'))) {
    checkDualAudience(join(runDir, f), PART1_PROMPT, PART2_PROMPT, 'Prompt');
  }
  for (const f of readdirSync(readDir).filter((n) => n.endsWith('-readme.md'))) {
    checkDualAudience(join(readDir, f), PART1_README, PART2_README, 'Readmate');
  }
}

const rcPath = join(runDir, 'release-check.md');
if (existsSync(rcPath) && statSync(rcPath).size <= MAX_FILE_SIZE) {
  const rc = readFileSync(rcPath, 'utf8');
  for (const tag of [
    '<!-- RELEASE_CHECK_1_START -->',
    '<!-- RELEASE_CHECK_1_END -->',
    '<!-- RELEASE_CHECK_2_START -->',
    '<!-- RELEASE_CHECK_2_END -->',
  ]) {
    if (!rc.includes(tag)) errors.push(`Missing anchor ${tag} in release-check.md`);
  }
}

if (existsSync(cleanTemplate) && statSync(cleanTemplate).size <= MAX_FILE_SIZE) {
  const ct = readFileSync(cleanTemplate, 'utf8');
  // The launcher no longer rewrites itself. A step line carrying the removed retirement marker is
  // a rollback to the old self-rewrite behaviour, in the template or in the launcher itself.
  if (ct.split('\n').some((line) => RETIRED_MARKER.test(line))) {
    errors.push('Pristine template contains a retired SINGLE-USE-COMPLETED step line');
  }
}
if (existsSync(launcher) && statSync(launcher).size <= MAX_FILE_SIZE) {
  const lt = readFileSync(launcher, 'utf8');
  if (lt.split('\n').some((line) => RETIRED_MARKER.test(line))) {
    errors.push('Launcher contains a retired SINGLE-USE-COMPLETED step line; the launcher must never rewrite itself');
  }
}

if (checkPrefix && existsSync(launcher) && existsSync(cleanTemplate)) {
  const getPrefix = (p) => {
    if (statSync(p).size > MAX_FILE_SIZE) return '';
    const t = readFileSync(p, 'utf8');
    const idx = t.indexOf('===================');
    return idx === -1
      ? ''
      : createHash('sha256').update(t.slice(t.indexOf('# Reusable Modular'), idx)).digest('hex');
  };
  if (getPrefix(launcher) !== getPrefix(cleanTemplate)) {
    errors.push(
      'Prompt-cache prefix mismatch between pf-launcher-uni.md and templates/pf-launcher-uni-clean.md'
    );
  }
}

// Privacy/path-leak check for docs/preflight-state.json
const statePath = join('docs', 'preflight-state.json');
if (existsSync(statePath) && statSync(statePath).size <= MAX_FILE_SIZE) {
  try {
    const state = JSON.parse(readFileSync(statePath, 'utf8'));
    const leakPattern = /\/Users\/|\/home\/|C:\\Users\\/;
    if (state.last_error && leakPattern.test(state.last_error)) {
      errors.push('Local path leak detected in docs/preflight-state.json last_error');
    }
    if (Array.isArray(state.history)) {
      for (let i = 0; i < state.history.length; i++) {
        if (state.history[i]?.error && leakPattern.test(state.history[i].error)) {
          errors.push(`Local path leak detected in docs/preflight-state.json history[${i}].error`);
        }
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in ${statePath}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Manifest integrity: every scheduled step must have a prompt file and a mate readme on disk.
// These are hard failures on purpose - a manifest pointing at a file nobody has is exactly how
// this scaffolding rotted silently before (14 of 16 steps had no prompt file while lint said OK).
const manifestPath = join(root, 'manifest', 'preflight.manifest.json');
if (!existsSync(manifestPath)) {
  errors.push(`Missing ${manifestPath}`);
} else if (statSync(manifestPath).size <= MAX_FILE_SIZE) {
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const steps = Array.isArray(manifest.steps) ? manifest.steps : [];
    if (steps.length === 0) errors.push(`No steps declared in ${manifestPath}`);
    const seenIds = new Set();
    for (const step of steps) {
      if (!step || typeof step.id !== 'string' || typeof step.file !== 'string') {
        errors.push(`Manifest entry without string id/file in ${manifestPath}: ${JSON.stringify(step)}`);
        continue;
      }
      if (seenIds.has(step.id)) errors.push(`Duplicate manifest step id: ${step.id}`);
      seenIds.add(step.id);
      const stepPath = join(root, step.file);
      if (!existsSync(stepPath)) {
        errors.push(`Manifest step "${step.id}" points at missing prompt file ${stepPath}`);
        continue;
      }
      const mateName = step.file.split('/').pop().replace(/\.md$/, '-readme.md');
      const matePath = join(readDir, mateName);
      if (!existsSync(matePath)) {
        errors.push(`Manifest step "${step.id}" is missing mate readme ${matePath}`);
      }
    }
    // A report on disk is evidence a step actually ran, so the state file has to say so. Three audit
    // reports sat in the tree with no history entry, and a sweep that trusted history alone would
    // have re-run them as though they had never happened. The report path is read from the step's own
    // instruction (`writes `reports/<name>.md``), with an explicit `report` field for a step whose
    // wording names none, so this can never become a second hand-kept list.
    // No state file means the launcher was rearmed (preflight-reset --full deletes it): every step is
    // armed and nothing is recorded, so the reports already in the tree prove nothing about this run.
    const ledgerPresent = existsSync(statePath);
    let completed = new Set();
    if (ledgerPresent && statSync(statePath).size <= MAX_FILE_SIZE) {
      try {
        const state = JSON.parse(readFileSync(statePath, 'utf8'));
        completed = new Set(
          (Array.isArray(state.history) ? state.history : [])
            .filter((h) => h && (h.status === 'completed' || h.status === 'awaiting_human'))
            .map((h) => h.step_id)
        );
      } catch {
        // The JSON is already reported by the privacy block above; no history means no claim here.
      }
    }
    for (const step of steps) {
      if (typeof step.id !== 'string' || typeof step.file !== 'string') continue;
      const report =
        typeof step.report === 'string'
          ? step.report
          : (String(step.instruction ?? '').match(/`(reports\/[a-z0-9-]+\.md)`/) ?? [])[1];
      if (!report) continue;
      const reportPath = join(root, report);
      if (!ledgerPresent || !existsSync(reportPath) || completed.has(step.id)) continue;
      errors.push(
        `Manifest step "${step.id}" has its report on disk (${reportPath}) but no completed entry in ${statePath}; log the run: node prompts/preflight/uni/scripts/preflight-log.mjs --step ${step.id} --status completed --platform <runner> --files ${reportPath}`
      );
    }
  } catch (err) {
    errors.push(`Invalid JSON in ${manifestPath}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// The manifest used to exist twice, byte-identical, with this gate enforcing the duplication.
// One copy plus a generator is the fix: every file below that lists steps is rendered from
// `manifest/preflight.manifest.json`, so a hand edit that misses it is caught here instead of
// silently disagreeing with the wiring table on the next run.
try {
  for (const [relPath, expected] of renderAll()) {
    if (!existsSync(relPath)) {
      errors.push(`Generated file is missing: ${relPath} (run \`npm run preflight:gen -- --write\`)`);
      continue;
    }
    if (statSync(relPath).size > MAX_FILE_SIZE) continue;
    if (readFileSync(relPath, 'utf8') !== expected) {
      errors.push(`Generated file is stale: ${relPath} (run \`npm run preflight:gen -- --write\`)`);
    }
  }
} catch (err) {
  errors.push(`Preflight generator failed: ${err instanceof Error ? err.message : String(err)}`);
}

// `_triage.md` is the one-line summary every audit step appends, and it reads as current unless each
// line says when it ran: every line was undated, so a 2026-11-30 measurement of a 335-file tree looked
// like today's. A line must name its report, a real calendar date, and the report's score when the
// report states one.
const triagePath = join(root, 'reports', '_triage.md');
if (existsSync(triagePath) && statSync(triagePath).size <= MAX_FILE_SIZE) {
  const triageLines = readFileSync(triagePath, 'utf8').split('\n');
  triageLines.forEach((line, idx) => {
    const text = line.trim();
    if (!text || text.startsWith('#')) return;
    const where = `_triage.md line ${idx + 1}`;
    const date = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (!date) {
      errors.push(`${where} carries no run date (expected YYYY-MM-DD): ${text}`);
    } else {
      const [year, month, day] = [Number(date[1]), Number(date[2]), Number(date[3])];
      const asDate = new Date(Date.UTC(year, month - 1, day));
      if (
        asDate.getUTCFullYear() !== year ||
        asDate.getUTCMonth() !== month - 1 ||
        asDate.getUTCDate() !== day
      ) {
        errors.push(`${where} has an impossible date ${date[0]}`);
      }
    }
    const target = text.match(/->\s*(\S+\.md)$/);
    if (!target) {
      errors.push(`${where} names no report path (expected \`-> reports/<name>.md\`)`);
      return;
    }
    const reportPath = target[1].startsWith('prompts/') ? target[1] : join(root, target[1]);
    if (!existsSync(reportPath)) {
      errors.push(`${where} points at missing report ${target[1]}`);
      return;
    }
    if (statSync(reportPath).size <= MAX_FILE_SIZE) {
      const scored = /^(?:SCORE|DELTA):/m.test(readFileSync(reportPath, 'utf8'));
      if (scored && !/score\s+\d+/i.test(text)) {
        errors.push(`${where} must carry the score its report states (\`score <n>\`)`);
      }
    }
  });
}

// Coverage: structure is not coverage. A report, a triage family or a gate can stop being owned
// while every filename, hash and mate link still matches, and the suite then reads green with
// nothing behind it. Three audit reports sat on disk with no history entry, the a11y baseline a
// retired step promised was never written, and a whole track can drop out without breaking a
// structural check. The manifest's `coverage` block is the register these rules read.
const runPromptNames = existsSync(runDir) ? readdirSync(runDir).filter((f) => f.endsWith('.md')) : [];
const releasePrompt = join(root, 'pf-release-uni.md');
const promptText = [...runPromptNames.map((f) => join(runDir, f)), releasePrompt]
  .filter((f) => existsSync(f) && statSync(f).size <= MAX_FILE_SIZE)
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
let pkgScripts = {};
if (existsSync('package.json')) {
  try {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    pkgScripts = pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  } catch {
    // package.json is npm's file, not this linter's schema.
  }
}
let coverage = {};
let manifestSteps = [];
if (existsSync(manifestPath) && statSync(manifestPath).size <= MAX_FILE_SIZE) {
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifestSteps = Array.isArray(parsed.steps) ? parsed.steps : [];
    coverage = parsed.coverage && typeof parsed.coverage === 'object' ? parsed.coverage : {};
  } catch {
    // Invalid JSON is already reported above.
  }
}
if (manifestSteps.length > 0 && Object.keys(coverage).length === 0) {
  errors.push(
    'Manifest has no `coverage` block: report ownership, triage families and deliberately excluded gates are unchecked'
  );
}
const completedStepIds = new Set();
// No state file = a freshly rearmed launcher (preflight-reset --full deletes it): no step is recorded
// as done, so a report already on disk is history, not a claim that this tree has run the step.
const stateLedgerPresent = existsSync(statePath);
if (stateLedgerPresent && statSync(statePath).size <= MAX_FILE_SIZE) {
  try {
    const state = JSON.parse(readFileSync(statePath, 'utf8'));
    for (const entry of Array.isArray(state.history) ? state.history : []) {
      if (entry && (entry.status === 'completed' || entry.status === 'awaiting_human')) {
        if (typeof entry.step_id === 'string') completedStepIds.add(entry.step_id);
      }
    }
  } catch {
    // Invalid JSON is already reported above.
  }
}
for (const step of manifestSteps) {
  if (typeof step.report !== 'string' || !/^reports\/[a-z0-9-]+\.md$/.test(step.report)) {
    errors.push(
      `Manifest step "${step.id}" declares no report; every step writes \`reports/<step>.md\` so the final report can link it and name it unknown when it is missing`
    );
  }
}
const declaredReports = coverage.reports && typeof coverage.reports === 'object' ? coverage.reports : {};
for (const [stepId, reportPaths] of Object.entries(declaredReports)) {
  if (!manifestSteps.some((step) => step.id === stepId)) {
    errors.push(`coverage.reports names "${stepId}", which is not a manifest step`);
    continue;
  }
  if (!Array.isArray(reportPaths)) {
    errors.push(`coverage.reports.${stepId} must be an array of report paths`);
    continue;
  }
  for (const rel of reportPaths) {
    if (typeof rel !== 'string' || !/^reports\/[a-z0-9-]+\.md$/.test(rel)) {
      errors.push(`coverage.reports.${stepId} has an invalid report path: ${JSON.stringify(rel)}`);
      continue;
    }
    const full = join(root, rel);
    const present = existsSync(full);
    if (!present && completedStepIds.has(stepId)) {
      errors.push(
        `Manifest step "${stepId}" is logged completed but its declared artifact ${rel} is missing \u2014 write it, or re-arm the step with \`preflight-reset.mjs --rearm ${stepId}\``
      );
    }
    if (stateLedgerPresent && present && !completedStepIds.has(stepId)) {
      errors.push(
        `Manifest step "${stepId}" has its artifact ${rel} on disk but no completed entry in ${statePath}; log the run with preflight-log.mjs`
      );
    }
  }
}
const declaredTriage = coverage.triage && typeof coverage.triage === 'object' ? coverage.triage : {};
const staleDays = Number.isInteger(coverage.staleDays) && coverage.staleDays > 0 ? coverage.staleDays : 30;
const triageOwners = new Map();
for (const [family, owners] of Object.entries(declaredTriage)) {
  if (!/^[A-Z][A-Z0-9-]*$/.test(family)) {
    errors.push(`coverage.triage family "${family}" must be an uppercase label like A11Y`);
    continue;
  }
  if (!Array.isArray(owners) || owners.length === 0) {
    errors.push(`coverage.triage.${family} must name at least one step id`);
    continue;
  }
  for (const owner of owners) {
    if (!manifestSteps.some((step) => step.id === owner)) {
      errors.push(`coverage.triage.${family} names "${owner}", which is not a manifest step`);
    }
  }
  triageOwners.set(
    family,
    owners.filter((owner) => typeof owner === 'string')
  );
}
if (existsSync(triagePath) && statSync(triagePath).size <= MAX_FILE_SIZE) {
  const seenFamilies = new Set();
  const newestByFamily = new Map();
  const triageLines = readFileSync(triagePath, 'utf8').split('\n');
  triageLines.forEach((line, index) => {
    const text = line.trim();
    if (!text || text.startsWith('#')) return;
    const familyMatch = text.match(/^([A-Z][A-Z0-9-]*):/);
    if (!familyMatch) return;
    const family = familyMatch[1];
    seenFamilies.add(family);
    if (!declaredTriage[family]) {
      errors.push(
        `_triage.md line ${index + 1} writes family ${family}, which no step owns in coverage.triage \u2014 an orphan line is an audit whose step left`
      );
    }
    const date = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (date) {
      const iso = `${date[1]}-${date[2]}-${date[3]}`;
      if (!newestByFamily.has(family) || newestByFamily.get(family) < iso) newestByFamily.set(family, iso);
    }
  });
  for (const [family, owners] of triageOwners) {
    const completedOwners = owners.filter((owner) => completedStepIds.has(owner));
    if (completedOwners.length > 0 && !seenFamilies.has(family)) {
      errors.push(
        `Triage family ${family} has a completed owner (${completedOwners.join(', ')}) but no line in ${triagePath} \u2014 the track ran, or its report is a ghost`
      );
    }
    const newest = newestByFamily.get(family);
    if (newest) {
      const ageDays = Math.floor((Date.now() - Date.parse(`${newest}T00:00:00Z`)) / 86400000);
      if (ageDays > staleDays) {
        errors.push(
          `Triage family ${family} is stale: newest line is ${newest} (${ageDays} days old, limit ${staleDays}) \u2014 a stale audit reads like today's verdict`
        );
      }
    }
  }
}
const GATE_LIKE =
  /^(?:verify:|audit:docs$|preflight:(?:lint|gen)$|rules:load$|pre-merge:check$|relock:boot$|sites:stage$|indexnow$)/;
// `verify:gates` is the parallel runner, so its ordered list is in `scripts/gates.json` instead of a
// `npm run` chain; without this expansion every gate it runs looks unreachable from a step prompt.
const gatesListPath = join(process.cwd(), 'scripts', 'gates.json');
let listedGates = [];
if (existsSync(gatesListPath)) {
  try {
    const parsed = JSON.parse(readFileSync(gatesListPath, 'utf8'));
    if (Array.isArray(parsed)) {
      listedGates = parsed
        .filter((entry) => typeof entry === 'string')
        .map((entry) => entry.trim().split(/\s+/)[0])
        .filter(Boolean);
    }
  } catch {
    // A malformed gate list is `verify:gates`' own failure to report; here it only means no expansion.
  }
}
const reachableGates = new Set();
const addGate = (name) => {
  if (reachableGates.has(name) || typeof pkgScripts[name] !== 'string') return;
  reachableGates.add(name);
  if (pkgScripts[name].includes('run-gates.ts')) {
    for (const gate of listedGates) addGate(gate);
  }
  for (const match of pkgScripts[name].matchAll(/npm run (?:-s )?([a-z][a-z0-9:-]*)/g)) addGate(match[1]);
};
for (const name of Object.keys(pkgScripts)) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const boundary = new RegExp(`(^|[^a-z0-9:-])${escaped}([^a-z0-9:-]|$)`);
  if (boundary.test(promptText)) addGate(name);
}
const excludedGates = coverage.excludedGates && typeof coverage.excludedGates === 'object' ? coverage.excludedGates : {};
for (const name of Object.keys(pkgScripts)) {
  if (!GATE_LIKE.test(name) || reachableGates.has(name)) continue;
  if (typeof excludedGates[name] === 'string' && excludedGates[name].trim().length >= 20) continue;
  errors.push(
    `Gate "${name}" is reachable from no step prompt and is not listed in coverage.excludedGates with a reason \u2014 nothing runs it, or its owner left without a trace`
  );
}
for (const [name, reason] of Object.entries(excludedGates)) {
  if (typeof pkgScripts[name] !== 'string') {
    errors.push(`coverage.excludedGates names "${name}", which is not a package.json script`);
  } else if (!GATE_LIKE.test(name)) {
    errors.push(`coverage.excludedGates names "${name}", which is not a gate-like script`);
  }
  if (typeof reason !== 'string' || reason.trim().length < 20) {
    errors.push(`coverage.excludedGates.${name} needs a reason a reader can decide on`);
  }
}

// Static config must be filled in before a run: an angle-bracket placeholder is not a value.
const configPath = join(root, 'preflight.config.json');
if (!existsSync(configPath)) {
  errors.push(`Missing ${configPath}`);
} else if (statSync(configPath).size <= MAX_FILE_SIZE) {
  try {
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    const placeholders = [];
    const scanValues = (value, keyPath) => {
      if (typeof value === 'string') {
        if (/<[A-Za-z][^<>]*>/.test(value)) placeholders.push(`${keyPath}=${value}`);
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item, idx) => scanValues(item, `${keyPath}[${idx}]`));
        return;
      }
      if (value && typeof value === 'object') {
        for (const [key, inner] of Object.entries(value)) {
          if (key === '_comment') continue;
          scanValues(inner, `${keyPath}.${key}`);
        }
      }
    };
    for (const [key, value] of Object.entries(config)) {
      if (key === '_comment') continue;
      scanValues(value, key);
    }
    if (placeholders.length > 0) {
      errors.push(`preflight.config.json still holds placeholder values: ${placeholders.join(', ')}`);
    }
  } catch (err) {
    errors.push(`Invalid JSON in ${configPath}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

if (errors.length > 0) {
  console.error(`PREFLIGHT_LINT_FAILED (${errors.length} issues):`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log(
  'PREFLIGHT_LINT_OK: lowercase names, 1-to-1 mate links, dual-audience blocks, JSON schemas, anchors, clean paths, report ownership, triage freshness and gate coverage verified.'
);