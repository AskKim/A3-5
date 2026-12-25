#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Resets or re-arms the preflight state, with backups, instead of editing it by hand.
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/preflight-reset.mjs — Launcher & Schema v2 state reset helper
// Last Updated: 2026-11-28T09:45:00-08:00
//
// Usage:
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --full [--dry-run]
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --init --branch <name> --version <tag>
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --branch <name> --version <tag>
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --clear-error
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --reopen-phase A|B [--dry-run]
//   node prompts/preflight/uni/scripts/preflight-reset.mjs --rearm <step_id> [--dry-run]
//
// The launcher never rewrites itself: every step line is always armed, and completion lives only in
// docs/preflight-state.json. --full resets the whole preflight to a never-run state: it restores the
// launcher from the pristine template, deletes the state log and removes every run output under
// prompts/preflight/uni/reports/ (step reports, final-report.md and the _triage.md log) with no
// backup kept. --rearm <step_id> removes that step's completed history entries for the current
// branch and version, its unshared report, and its triage lines when no other completed owner
// remains, so the step runs again as though it had never run. Branch-local resets preserve history[].

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const LAUNCHER = 'prompts/preflight/uni/pf-launcher-uni.md';
const TEMPLATE = 'prompts/preflight/uni/templates/pf-launcher-uni-clean.md';
const CONFIG = 'prompts/preflight/uni/preflight.config.json';
const STATE_PATH = 'docs/preflight-state.json';
const REPORTS_DIR = 'prompts/preflight/uni/reports';
const TRIAGE_PATH = join(REPORTS_DIR, '_triage.md');
const MANIFEST = 'prompts/preflight/uni/manifest/preflight.manifest.json';
function rollbackRecordPaths() {
  const paths = [];
  try {
    const gitPath = execFileSync('git', ['rev-parse', '--git-path', 'preflight-rollback.json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (gitPath) paths.push(gitPath);
  } catch {
    // git unavailable; only the temporary location can hold a record.
  }
  paths.push('/tmp/preflight-rollback.json');
  return [...new Set(paths)];
}

const RECORD_CANDIDATES = rollbackRecordPaths();

const args = process.argv.slice(2);
const getArg = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null;
};
const dryRun = args.includes('--dry-run');
const branchArg = getArg('--branch');
const versionArg = getArg('--version');
const rearmId = getArg('--rearm');

const DEFAULT_STATE = {
  schema_version: 2,
  active_branch: 'unknown',
  target_version: 'unknown',
  resume_cursor: null,
  phase_a_scope_hash: null,
  ai_studio_status: 'pending',
  ai_studio_completed_at: null,
  ai_studio_commit_sha: null,
  improvement_log_anchor: null,
  antigravity_status: 'pending',
  antigravity_completed_at: null,
  history: [],
  last_error: null,
};

const RESETTABLE = [
  'resume_cursor',
  'phase_a_scope_hash',
  'ai_studio_completed_at',
  'ai_studio_commit_sha',
  'improvement_log_anchor',
  'antigravity_completed_at',
];
const RESETTABLE_STATUS = ['ai_studio_status', 'antigravity_status'];

function fail(message) {
  console.error(`STEP_BLOCKED: ${message}`);
  process.exit(1);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Every file under the reports directory, in a stable order; [] when the directory is absent. */
function reportFiles() {
  if (!existsSync(REPORTS_DIR)) return [];
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  };
  walk(REPORTS_DIR);
  return files.sort();
}

function readManifest() {
  if (!existsSync(MANIFEST)) return { steps: [], coverage: {} };
  try {
    return JSON.parse(readFileSync(MANIFEST, 'utf8'));
  } catch {
    return { steps: [], coverage: {} };
  }
}

function readConfigDefaults() {
  if (!existsSync(CONFIG)) return { branch: null, version: null };
  try {
    const config = readJson(CONFIG);
    return {
      branch: typeof config.dev_branch === 'string' && !config.dev_branch.startsWith('<') ? config.dev_branch : null,
      version: null,
    };
  } catch {
    return { branch: null, version: null };
  }
}

function writeState(state) {
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  writeFileSync(`${STATE_PATH}.tmp`, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  renameSync(`${STATE_PATH}.tmp`, STATE_PATH);
}

function clearRollbackRecord() {
  for (const path of RECORD_CANDIDATES) {
    if (existsSync(path)) {
      if (!dryRun) unlinkSync(path);
      console.log(`cleared rollback record: ${path}`);
    }
  }
}

if (args.includes('--full')) {
  if (!existsSync(TEMPLATE)) fail(`${TEMPLATE} is missing; cannot perform a full reset.`);
  const statePresent = existsSync(STATE_PATH) || existsSync(`${STATE_PATH}.tmp`);
  const reports = reportFiles();
  // A full rearm is a never-run state, not a history: the reports, the triage log, the final
  // report and the state go, and no backup is left behind to be mistaken for current evidence.
  if (!dryRun) {
    copyFileSync(TEMPLATE, LAUNCHER);
    if (existsSync(STATE_PATH)) unlinkSync(STATE_PATH);
    if (existsSync(`${STATE_PATH}.tmp`)) unlinkSync(`${STATE_PATH}.tmp`);
    if (existsSync(REPORTS_DIR)) rmSync(REPORTS_DIR, { recursive: true, force: true });
  }
  clearRollbackRecord();
  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: 'full',
        launcher_restored_from: TEMPLATE,
        state_removed: statePresent && !dryRun,
        reports_removed: reports.length,
        reports_dir: REPORTS_DIR,
        dry_run: dryRun,
      },
      null,
      2
    )
  );
  process.exit(0);
}

const stateExists = existsSync(STATE_PATH);

if (args.includes('--init')) {
  if (stateExists) fail(`${STATE_PATH} already exists; use --branch/--version for a branch-local reset.`);
  const defaults = readConfigDefaults();
  const state = {
    ...DEFAULT_STATE,
    active_branch: branchArg ?? defaults.branch ?? 'unknown',
    target_version: versionArg ?? defaults.version ?? 'unknown',
  };
  if (!dryRun) writeState(state);
  console.log(JSON.stringify({ ok: true, mode: 'init', path: STATE_PATH, active_branch: state.active_branch, target_version: state.target_version, dry_run: dryRun }, null, 2));
  process.exit(0);
}

if (!stateExists) {
  if (rearmId) {
    // No ledger means no step is recorded as done: every step is already armed.
    console.log(JSON.stringify({ ok: true, mode: 'rearm', step_id: rearmId, changed: false, note: 'No state file: every step is already armed.' }, null, 2));
    process.exit(0);
  }
  fail(`${STATE_PATH} is missing; run --init (or the seed-handshake step) first.`);
}
const state = readJson(STATE_PATH);
state.history = Array.isArray(state.history) ? state.history : [];

// Re-arming a step now means clearing what the ledger says about it. The launcher keeps every
// step line armed at all times, so there is no line to restore: a step runs again once its
// completed entry for this branch and version is gone.
if (rearmId) {
  const before = state.history.length;
  const kept = state.history.filter(
    (entry) =>
      !(
        entry &&
        entry.step_id === rearmId &&
        entry.status === 'completed' &&
        entry.branch === state.active_branch &&
        entry.version === state.target_version
      )
  );
  const cleared = before - kept.length;

  // A re-armed step is owed from scratch again: its old report and triage line are history of the
  // run just thrown away. A report another manifest step also declares stays, because that step's
  // completed entry still points at it.
  const manifest = readManifest();
  const steps = Array.isArray(manifest.steps) ? manifest.steps : [];
  const reportOwners = new Map();
  const declare = (stepId, rel) => {
    if (typeof rel !== 'string') return;
    if (!reportOwners.has(rel)) reportOwners.set(rel, new Set());
    reportOwners.get(rel).add(stepId);
  };
  for (const step of steps) {
    if (!step || typeof step.id !== 'string') continue;
    declare(step.id, step.report);
    const listed = manifest.coverage?.reports?.[step.id];
    if (Array.isArray(listed)) for (const rel of listed) declare(step.id, rel);
  }
  const removedReports = [];
  for (const [rel, owners] of reportOwners) {
    if (!owners.has(rearmId) || owners.size > 1) continue;
    const full = join('prompts/preflight/uni', rel);
    if (!existsSync(full)) continue;
    removedReports.push(rel);
    if (!dryRun) unlinkSync(full);
  }

  const triage = manifest.coverage?.triage && typeof manifest.coverage.triage === 'object' ? manifest.coverage.triage : {};
  const rearmedFamilies = Object.entries(triage)
    .filter(([, owners]) => Array.isArray(owners) && owners.includes(rearmId))
    .map(([family]) => family);
  const stillOwned = new Set();
  for (const family of rearmedFamilies) {
    const owners = Array.isArray(triage[family]) ? triage[family] : [];
    const otherCompleted = owners.some(
      (owner) =>
        owner !== rearmId &&
        kept.some(
          (entry) =>
            entry &&
            entry.step_id === owner &&
            entry.status === 'completed' &&
            entry.branch === state.active_branch &&
            entry.version === state.target_version
        )
    );
    if (otherCompleted) stillOwned.add(family);
  }
  let triageLinesRemoved = 0;
  if (rearmedFamilies.length > 0 && existsSync(TRIAGE_PATH)) {
    const lines = readFileSync(TRIAGE_PATH, 'utf8').split('\n');
    const next = lines.filter((line) => {
      const family = line.trim().match(/^([A-Z][A-Z0-9-]*):/)?.[1];
      if (!family || !rearmedFamilies.includes(family) || stillOwned.has(family)) return true;
      triageLinesRemoved += 1;
      return false;
    });
    if (triageLinesRemoved > 0 && !dryRun) writeFileSync(TRIAGE_PATH, next.join('\n'), 'utf8');
  }

  const changed = cleared > 0 || removedReports.length > 0 || triageLinesRemoved > 0;
  if (!changed) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: 'rearm',
          step_id: rearmId,
          changed: false,
          note: 'Step has no completed entry for this branch and version and no report or triage line to clear; it is already armed.',
        },
        null,
        2
      )
    );
    process.exit(0);
  }
  if (cleared > 0 && !dryRun) writeState({ ...state, history: kept });
  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: 'rearm',
        step_id: rearmId,
        changed: true,
        cleared_entries: cleared,
        history_entries_kept: kept.length,
        reports_removed: removedReports,
        triage_lines_removed: triageLinesRemoved,
        dry_run: dryRun,
      },
      null,
      2
    )
  );
  process.exit(0);
}

// Reopen a phase without touching the branch or the launcher. This is the safe alternative to a
// full reset: history[] is preserved, so the record of what already ran survives, while the phase
// is armed to run again.
const reopenArg = getArg('--reopen-phase');
if (reopenArg) {
  const phase = reopenArg.trim().toUpperCase();
  if (phase !== 'A' && phase !== 'B') fail(`--reopen-phase expects A or B, got "${reopenArg}".`);
  const next = { ...state, resume_cursor: null, last_error: null };
  if (phase === 'A') {
    next.ai_studio_status = 'pending';
    next.ai_studio_completed_at = null;
    next.ai_studio_commit_sha = null;
    next.phase_a_scope_hash = null;
    next.improvement_log_anchor = null;
  } else {
    next.antigravity_status = 'pending';
    next.antigravity_completed_at = null;
  }
  if (!dryRun) writeState(next);
  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: 'reopen-phase',
        phase,
        changed: true,
        history_entries_preserved: next.history.length,
        resume_cursor: null,
        dry_run: dryRun,
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (args.includes('--clear-error')) {
  if (!dryRun) writeState({ ...state, last_error: null });
  console.log(JSON.stringify({ ok: true, mode: 'clear-error', previous: state.last_error ?? null, dry_run: dryRun }, null, 2));
  process.exit(0);
}

if (!branchArg && !versionArg) {
  console.error(
    'Usage: preflight-reset.mjs --full | --init --branch <name> --version <tag> | --branch <name> --version <tag> | --clear-error | --rearm <step_id> [--dry-run]'
  );
  process.exit(1);
}

const defaults = readConfigDefaults();
const nextBranch = branchArg ?? (defaults.branch && defaults.branch !== state.active_branch ? defaults.branch : state.active_branch);
const nextVersion = versionArg ?? state.target_version;
const unchanged = nextBranch === state.active_branch && nextVersion === state.target_version;

if (unchanged) {
  console.log(
    JSON.stringify({ ok: true, mode: 'branch-reset', changed: false, active_branch: nextBranch, target_version: nextVersion, note: 'Branch and version already match; history preserved.' }, null, 2)
  );
  process.exit(0);
}

const next = { ...state, active_branch: nextBranch, target_version: nextVersion };
for (const key of RESETTABLE) next[key] = null;
for (const key of RESETTABLE_STATUS) next[key] = 'pending';
next.last_error = null;
next.schema_version = 2;

if (!dryRun) writeState(next);
console.log(
  JSON.stringify(
    {
      ok: true,
      mode: 'branch-reset',
      changed: true,
      active_branch: next.active_branch,
      target_version: next.target_version,
      history_entries_preserved: next.history.length,
      phase_a_scoped_hash_cleared: true,
      dry_run: dryRun,
    },
    null,
    2
  )
);
