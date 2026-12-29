#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Reads and hashes the preflight state so the launcher can tell what is stale.
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/preflight-state.mjs — Schema v2 state evaluator, freshness check & Phase A-scope hashing
// Last Updated: 2026-11-28T08:30:00-08:00
//
// Usage:
//   node prompts/preflight/uni/scripts/preflight-state.mjs [--branch <name>] [--version <tag>]
//   node prompts/preflight/uni/scripts/preflight-state.mjs --write-hash
//   node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep
//
// `--require-sweep` is what the release track tells a person to run: it exits 1 with
// `sweep_incomplete` when any sweep step has no `completed` entry for this branch and version,
// using the same rule as the writer's RELEASE_BLOCKED guard.
//
// Prints one JSON object to stdout. Exit 0 = state readable and Phase A acceptable for Phase B,
// exit 1 = missing/invalid state or a hard stop (stale, delta, branch/version mismatch).

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { sweepStatus, trackOf } from './sweep-status.mjs';
import { anchorSummary, phaseAScopeHash } from './state-facts.mjs';

const STATE_PATH = 'docs/preflight-state.json';
const CONFIG_PATH = 'prompts/preflight/uni/preflight.config.json';
const MANIFEST_PATH = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const ANCHOR_FILE = 'CHANGELOG.md';
const DEFAULT_SCOPE = ['src/', 'public/', 'index.html', 'package.json', 'manifest*'];
const DEFAULT_STALE_HOURS = 24;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const args = process.argv.slice(2);
const getArg = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null;
};

function readJsonSafe(path) {
  if (!existsSync(path)) return { ok: false, error: 'missing', data: null };
  try {
    return { ok: true, error: null, data: JSON.parse(readFileSync(path, 'utf8')) };
  } catch (err) {
    return { ok: false, error: `invalid JSON: ${err instanceof Error ? err.message : String(err)}`, data: null };
  }
}

function git(argv) {
  try {
    return execFileSync('git', argv, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function validateState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') return ['state is not an object'];
  const required = [
    'schema_version',
    'active_branch',
    'target_version',
    'resume_cursor',
    'phase_a_scope_hash',
    'ai_studio_status',
    'ai_studio_completed_at',
    'ai_studio_commit_sha',
    'improvement_log_anchor',
    'antigravity_status',
    'antigravity_completed_at',
    'history',
    'last_error',
  ];
  for (const key of required) {
    if (!(key in state)) errors.push(`missing required field: ${key}`);
  }
  if (state.schema_version !== 2) errors.push(`schema_version must be 2, found ${String(state.schema_version)}`);
  for (const key of ['ai_studio_status', 'antigravity_status']) {
    if (key in state && !['pending', 'in_progress', 'completed'].includes(state[key])) {
      errors.push(`${key} must be pending|in_progress|completed`);
    }
  }
  for (const key of ['ai_studio_completed_at', 'antigravity_completed_at']) {
    const value = state[key];
    if (value !== null && value !== undefined && !ISO_UTC.test(String(value))) {
      errors.push(`${key} must be UTC ISO-8601 (YYYY-MM-DDTHH:MM:SSZ) or null`);
    }
  }
  if (!Array.isArray(state.history)) errors.push('history must be an array');
  return errors;
}

const scopeDeltaCache = new Map();
function changedPathsInScope(baseSha, scope) {
  if (!baseSha || baseSha === 'sandbox-uncommitted') return null;
  // Many history entries share one head_sha; diff that commit against HEAD only once per run.
  if (scopeDeltaCache.has(baseSha)) return scopeDeltaCache.get(baseSha);
  const out = git(['diff', '--name-only', `${baseSha}..HEAD`, '--', ...scope]);
  const result = out === null ? null : out ? out.split('\n').filter(Boolean) : [];
  scopeDeltaCache.set(baseSha, result);
  return result;
}

const stateResult = readJsonSafe(STATE_PATH);
const configResult = readJsonSafe(CONFIG_PATH);
const manifestResult = readJsonSafe(MANIFEST_PATH);

if (!stateResult.ok) {
  // A missing state file is a freshly rearmed launcher (preflight-reset --full deletes it and the
  // run reports): every sweep step is owed and nothing is recorded. Print the same summary shape as any other read, so
  // a caller that reads `sweep` and `blocked_reasons` (the release freshness check) sees the whole
  // list missing rather than a different object.
  const stepsForSweep = Array.isArray(manifestResult.data?.steps) ? manifestResult.data.steps : [];
  const sweep = sweepStatus({ active_branch: null, target_version: null, history: [] }, stepsForSweep);
  const firstSweepStep = stepsForSweep.find((step) => trackOf(step) === 'preflight') ?? null;
  const stateMissing = !existsSync(STATE_PATH);
  console.log(
    JSON.stringify(
      {
        ok: false,
        state_present: !stateMissing,
        error: `${STATE_PATH}: ${stateResult.error}`,
        sweep,
        blocked_reasons: stateMissing ? ['state_missing', 'phase_a_incomplete'] : ['state_invalid'],
        resume_cursor: null,
        resume_step_id: firstSweepStep?.id ?? null,
        resume_phase: firstSweepStep?.phase ?? null,
        validation_errors: [stateResult.error],
        next_action: 'Run the seed-handshake step to create the Schema v2 state file.',
      },
      null,
      2
    )
  );
  process.exit(1);
}

const state = stateResult.data;
const config = configResult.ok && configResult.data ? configResult.data : {};
const manifestSteps = Array.isArray(manifestResult.data?.steps) ? manifestResult.data.steps : [];
const scope = Array.isArray(config.phase_a_scope_paths) && config.phase_a_scope_paths.length
  ? config.phase_a_scope_paths
  : DEFAULT_SCOPE;
const staleHours = Number.isFinite(Number(config.stale_hours)) ? Number(config.stale_hours) : DEFAULT_STALE_HOURS;

const validationErrors = validateState(state);
// Resolve HEAD once for both the availability flag and the summary's head_sha.
const resolvedHead = git(['rev-parse', 'HEAD']);
const gitAvailable = resolvedHead !== null;
const headSha = resolvedHead ?? 'sandbox-uncommitted';
const branchArg = getArg('--branch');
const versionArg = getArg('--version');

if (args.includes('--write-hash')) {
  const hash = phaseAScopeHash();
  if (!hash) {
    console.log(JSON.stringify({ ok: false, error: 'git unavailable; cannot compute phase_a_scope_hash' }, null, 2));
    process.exit(1);
  }
  state.phase_a_scope_hash = hash;
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  writeFileSync(`${STATE_PATH}.tmp`, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  renameSync(`${STATE_PATH}.tmp`, STATE_PATH);
  console.log(JSON.stringify({ ok: true, wrote: 'phase_a_scope_hash', hash, head_sha: headSha }, null, 2));
  process.exit(0);
}

const completedAt = state.ai_studio_completed_at;
const elapsedHours = completedAt ? (Date.now() - Date.parse(completedAt)) / 3_600_000 : null;
const delta = changedPathsInScope(state.ai_studio_commit_sha, scope);
const currentAnchor = anchorSummary(ANCHOR_FILE);
const storedAnchor = state.improvement_log_anchor ?? null;

// Shared with the writer's release guard, never re-derived: a check that answers a different
// question than the gate it advertises is worse than no check at all.
const sweep = sweepStatus(state, manifestSteps);
const requireSweep = args.includes('--require-sweep');

const reasons = [];
if (validationErrors.length > 0) reasons.push('state_invalid');
if (requireSweep && sweep.missing.length > 0) reasons.push('sweep_incomplete');
if (state.ai_studio_status !== 'completed') reasons.push('phase_a_incomplete');
if (elapsedHours === null) reasons.push('phase_a_timestamp_missing');
else if (elapsedHours > staleHours) reasons.push('phase_a_stale');
if (Array.isArray(delta) && delta.length > 0) reasons.push('phase_a_scope_delta');
if (branchArg && branchArg !== state.active_branch) reasons.push('branch_mismatch');
if (versionArg && versionArg !== state.target_version) reasons.push('version_mismatch');
if (
  storedAnchor &&
  currentAnchor &&
  (storedAnchor.top_heading !== currentAnchor.top_heading || storedAnchor.line_count !== currentAnchor.line_count)
) {
  reasons.push('improvement_log_anchor_changed');
}

// A step logged at an older commit is not stale when nothing it audited has changed since. The
// exact-HEAD rule made every finished sweep read as unfinished the moment its own state file was
// committed, so a runner could never see a sweep as done. Scope is what a step actually checked,
// and `phase_a_scope_delta` above already reasons from the same notion.
const scopeUntouchedSince = (sha) => {
  if (sha === headSha) return true;
  const changed = changedPathsInScope(sha, scope);
  return Array.isArray(changed) && changed.length === 0;
};

const completedForRun = new Set(
  (Array.isArray(state.history) ? state.history : [])
    .filter(
      (entry) =>
        entry &&
        entry.status === 'completed' &&
        entry.branch === state.active_branch &&
        entry.version === state.target_version &&
        (entry.head_sha === 'sandbox-uncommitted' || scopeUntouchedSince(entry.head_sha))
    )
    .map((entry) => entry.step_id)
);

// Resume belongs to the sweep, and only to the sweep. Scanning every manifest step handed a runner
// `release-check-p1` as "next" the moment the sweep finished, which points it straight at release
// work that is opened deliberately when cutting a release. The HEAD-pinned
// freshness rule above is unchanged; only the step set is scoped here.
const sweepSteps = manifestSteps.filter((step) => trackOf(step) === 'preflight');
const nextStep = sweepSteps.find((step) => !completedForRun.has(step.id));

const summary = {
  ok: reasons.length === 0,
  state_present: true,
  git_available: gitAvailable,
  head_sha: headSha,
  active_branch: state.active_branch,
  target_version: state.target_version,
  ai_studio_status: state.ai_studio_status,
  antigravity_status: state.antigravity_status,
  ai_studio_completed_at: completedAt ?? null,
  elapsed_hours: elapsedHours === null ? null : Number(elapsedHours.toFixed(2)),
  stale_hours: staleHours,
  phase_a_scope_hash: state.phase_a_scope_hash ?? null,
  phase_a_scope_delta: delta,
  improvement_log_anchor: currentAnchor,
  sweep,
  resume_cursor: state.resume_cursor ?? null,
  resume_step_id: nextStep ? nextStep.id : null,
  // Phase comes from the manifest, never from a second hand-maintained list in this file.
  resume_phase: nextStep ? (nextStep.phase ?? 'B') : null,
  last_error: state.last_error ?? null,
  validation_errors: validationErrors,
  blocked_reasons: reasons,
  next_action:
    requireSweep && sweep.missing.length > 0
      ? `Sweep incomplete for ${state.active_branch} @ ${state.target_version}; run the sweep steps of pf-launcher.md to the end. Missing: ${sweep.missing.join(', ')}.`
      : nextStep
        ? `Run step ${nextStep.id} (${nextStep.file}).`
        : reasons.length === 0
          ? 'Sweep complete for this branch, version and HEAD. The release-track steps are in `prompts/preflight/uni/pf-launcher.md` and stay gated by this file with --require-sweep.'
          : 'Resolve blocked_reasons, run --write-hash after copying sandbox edits, then resume.',
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) process.exitCode = 1;
