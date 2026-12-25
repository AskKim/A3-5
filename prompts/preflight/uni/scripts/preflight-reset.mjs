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
// docs/preflight-state.json. --full restores the launcher from the pristine template and deletes
// the state log, so every step is armed as though the launcher had never run. --rearm <step_id>
// removes that step's completed history entries for the current branch and version, so it runs
// again on the next pass. Branch-local resets preserve history[].

import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';

const LAUNCHER = 'prompts/preflight/uni/pf-launcher-uni.md';
const TEMPLATE = 'prompts/preflight/uni/templates/pf-launcher-uni-clean.md';
const CONFIG = 'prompts/preflight/uni/preflight.config.json';
const STATE_PATH = 'docs/preflight-state.json';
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
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `/tmp/pf-launcher-uni.${stamp}.md`;
  // The state log is the only record of what has already run here, so it is copied aside before
  // the delete: a full reset for a fresh environment should not also destroy this one's history.
  const stateBackup = `/tmp/pf-preflight-state.${stamp}.json`;
  const statePresent = existsSync(STATE_PATH);
  if (!dryRun) {
    if (existsSync(LAUNCHER)) copyFileSync(LAUNCHER, backup);
    copyFileSync(TEMPLATE, LAUNCHER);
    if (statePresent) {
      copyFileSync(STATE_PATH, stateBackup);
      unlinkSync(STATE_PATH);
    }
  }
  clearRollbackRecord();
  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: 'full',
        launcher_restored_from: TEMPLATE,
        launcher_backup: existsSync(backup) ? backup : null,
        state_backup: existsSync(stateBackup) ? stateBackup : null,
        state_removed: statePresent && !dryRun,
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
  if (cleared === 0) {
    console.log(
      JSON.stringify(
        { ok: true, mode: 'rearm', step_id: rearmId, changed: false, note: 'Step has no completed entry for this branch and version; it is already armed.' },
        null,
        2
      )
    );
    process.exit(0);
  }
  if (!dryRun) writeState({ ...state, history: kept });
  console.log(
    JSON.stringify(
      { ok: true, mode: 'rearm', step_id: rearmId, changed: true, cleared_entries: cleared, history_entries_kept: kept.length, dry_run: dryRun },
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
