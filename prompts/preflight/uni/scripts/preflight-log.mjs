#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Writes the preflight state file safely, with a lock so two runs cannot corrupt it.
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/preflight-log.mjs — Atomic Schema v2 state writer with lockfile guard
// Last Updated: 2026-11-28T09:50:00-08:00

import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
  unlinkSync,
  statSync,
} from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname } from 'node:path';
import {
  completedStepIds,
  nextMissingStepId,
  phaseStatus,
  planSteps,
  sweepStatus,
} from './sweep-status.mjs';
import { anchorSummary, phaseAScopeHash, retiredStepIds } from './state-facts.mjs';

const args = process.argv.slice(2);
const getArg = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : null;
};

const stepId = getArg('--step');
const status = getArg('--status') ?? 'completed';
// No default: guessing the runner is how a Freebuff run used to be filed as `antigravity`.
const PLATFORMS = ['ai-studio', 'antigravity', 'freebuff'];
const platform = getArg('--platform');
const filesCsv = getArg('--files') ?? '';
// Gates this step could not run (no shell, no toolchain) are recorded, not forgotten: Phase B's
// ci-guide reads them back out of history and runs them where a shell exists.
const deferredCsv = getArg('--deferred-gates') ?? '';
const errorMsg = getArg('--error');
// Unresolved findings this step leaves behind, by the severity it assigned them. Required on
// `completed`: the final report and its wart table are only trustworthy if no step can finish
// without saying what it left open, zeros included. `skipped` and `failed` may omit it.
const SEVERITY_KEYS = ['crit', 'high', 'med', 'low', 'info'];
const severityArg = getArg('--severity');
function parseSeverity(csv) {
  const out = {};
  for (const part of csv.split(',').map((s) => s.trim()).filter(Boolean)) {
    const match = part.match(/^([a-z]+)=(\d+)$/);
    if (!match || !SEVERITY_KEYS.includes(match[1])) {
      return { error: `--severity token "${part}" must look like crit=0 and use ${SEVERITY_KEYS.join('/')}` };
    }
    if (match[1] in out) return { error: `--severity names "${match[1]}" twice` };
    out[match[1]] = Number(match[2]);
  }
  const missing = SEVERITY_KEYS.filter((key) => !(key in out));
  if (missing.length > 0) {
    return { error: `--severity is missing ${missing.join(', ')}; state all five, zeros included` };
  }
  return { value: out };
}

const cleanError = errorMsg
  ? errorMsg.replace(/(\/Users\/|\/home\/|[A-Za-z]:\\Users\\)[^\s"'`]+/g, '<local-path>')
  : null;
const nextStep = getArg('--next');
// Phase comes from the manifest, never from a platform guess: freebuff legitimately runs both.
function manifestSteps() {
  try {
    const manifest = JSON.parse(
      readFileSync('prompts/preflight/uni/manifest/preflight.manifest.json', 'utf8')
    );
    return Array.isArray(manifest.steps) ? manifest.steps : [];
  } catch {
    return [];
  }
}
const manifestStep = (id) => manifestSteps().find((step) => step.id === id) ?? null;
const step = manifestStep(stepId);
const phase = getArg('--phase') ?? step?.phase ?? null;
// A step that carries a human gate cannot be closed by the runner that did the machine work, but
// it no longer stops the run either: logging it `completed` without --human-signoff records
// `awaiting_human` and moves on. The open work lives in `src/domain/humanAttentionRegister.ts`, the
// only owner queue, and `.github/workflows/release.yml` prints its open rows and cuts anyway. This
// exists because release-check-p2 was once filed complete with its human-assisted post-merge smoke
// never performed.
const humanSignoff = getArg('--human-signoff');
let effectiveStatus = status;
if (status === 'completed' && step?.human_signoff && !humanSignoff) {
  effectiveStatus = 'awaiting_human';
  console.log(
    `AWAITING_HUMAN [${stepId}]: this step declares a human gate. Recorded as awaiting_human and ` +
      'left open in src/domain/humanAttentionRegister.ts. Pass --human-signoff "<who/how>" only when the ' +
      'checks below were actually done in this run.'
  );
}

// Read-only planning half for a sweep that drives the launcher instead of previewing it: the
// remaining sweep-track steps in phase order, with the prompt and report each one owns. Writes
// nothing and takes no lock, so it can be re-read at any point in the run. `--dry-run` on
// preflight-run-context.mjs previews the environment; this previews the work.
const launcherPath = 'prompts/preflight/uni/pf-launcher-uni.md';

if (args.includes('--plan')) {
  const planPlatform = getArg('--platform') ?? 'freebuff';
  const state = (() => {
    try {
      return JSON.parse(readFileSync('docs/preflight-state.json', 'utf8'));
    } catch {
      return null;
    }
  })();
  const steps = manifestSteps();
  // Retirement lives in the launcher itself: a single-use step that already ran has its line
  // replaced with an AGENT_SKIP_LINE. Reading that marker is what keeps a plan from offering the
  // step again — a plan built from the ledger alone silently re-opens every retired step.
  const retired = retiredStepIds(launcherPath);
  const { ordered, remaining } = planSteps(state, steps, planPlatform, retired);
  // A plan is read-only, so it reports a foreign ledger instead of refusing: the caller needs to
  // know before it logs the first step, and the first logged step is where the refusal lives.
  const thisBranch = getArg('--branch') ?? currentBranch();
  const stateBranch = state?.active_branch ?? null;
  const branchMismatch = Boolean(stateBranch && thisBranch && stateBranch !== thisBranch);
  console.log(
    JSON.stringify(
      {
        ok: true,
        read_only: true,
        platform: planPlatform,
        branch: stateBranch,
        current_branch: thisBranch,
        branch_mismatch: branchMismatch,
        retired: [...retired].sort(),
        rearm_hint:
          retired.size > 0
            ? `${retired.size} single-use step(s) are retired by AGENT_SKIP_LINE markers. Copy prompts/preflight/uni/templates/pf-launcher-uni-clean.md over prompts/preflight/uni/pf-launcher-uni.md to rearm them.`
            : null,
        adopt_hint: branchMismatch
          ? `docs/preflight-state.json belongs to ${stateBranch}; this run is ${thisBranch}. Logging a step here refuses until you pass --adopt, and the other run's history stays in the file.`
          : null,
        version: state?.target_version ?? null,
        next: remaining[0]
          ? {
              id: remaining[0].id,
              phase: remaining[0].phase,
              file: `prompts/preflight/uni/${remaining[0].file}`,
              report: remaining[0].report ? `prompts/preflight/uni/${remaining[0].report}` : null,
            }
          : null,
        remaining: remaining.length,
        completed: ordered.length - remaining.length,
        total: ordered.length,
        steps: remaining.map((candidate) => ({
          id: candidate.id,
          phase: candidate.phase,
          file: `prompts/preflight/uni/${candidate.file}`,
          report: candidate.report ? `prompts/preflight/uni/${candidate.report}` : null,
        })),
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (!stepId || !['completed', 'failed', 'skipped'].includes(status) || !PLATFORMS.includes(platform)) {
  console.error(
    'Usage: node prompts/preflight/uni/scripts/preflight-log.mjs --step <id> --status completed|failed|skipped --platform ai-studio|antigravity|freebuff --severity crit=0,high=0,med=0,low=0,info=0 [--files a,b] [--error "<msg>"] [--next <id>] [--deferred-gates verify:layers,npm-test] [--human-signoff "<who/how>"]'
  );
  process.exit(1);
}

// A runner may only file a step its bracket names: Phase B is the local block, so an `ai-studio`
// run must not be able to record one as done (or as skipped) through the logger. The bracket in the
// launcher is advice to a person; this is the gate that makes it true for the ledger.
if (step && (step.runners ?? []).length > 0 && !step.runners.includes(platform)) {
  console.error(
    `PLATFORM_NOT_ALLOWED [${stepId}]: this step runs on ${step.runners.join(', ')}, not ${platform}. ` +
      'Phase A is the sandbox block and Phase B the local block; a run that is not in the bracket ' +
      'stops before it rather than logging it from the wrong platform.'
  );
  process.exit(1);
}

const severity = severityArg ? parseSeverity(severityArg) : null;
if (severity?.error) {
  console.error(`SEVERITY_INVALID: ${severity.error}`);
  process.exit(1);
}
if (status === 'completed' && !severity) {
  console.error(
    `SEVERITY_REQUIRED [${stepId}]: a completed step states what it leaves unresolved — ` +
      '--severity crit=<n>,high=<n>,med=<n>,low=<n>,info=<n>, zeros included. Without it the final ' +
      'report cannot tell a clean run from one nobody measured.'
  );
  process.exit(1);
}

const statePath = 'docs/preflight-state.json';
const lockPath = 'docs/.preflight-state.lock';
const anchorFile = 'CHANGELOG.md';
const wrapperPropertiesPath = 'android-wrapper/wrapper.properties';

function currentBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

function currentVersion() {
  try {
    const properties = readFileSync(wrapperPropertiesPath, 'utf8');
    const match = properties.match(/^pedigree\.wrapper\.versionName=(.+)$/m);
    return match ? match[1].trim() || null : null;
  } catch {
    return null;
  }
}
mkdirSync(dirname(statePath), { recursive: true });

// The release track is a tail, not a second sweep: it only runs on top of a sweep that finished
// for this branch and version. Filing a release step over an unfinished sweep is how a release
// gets cut on evidence nobody gathered, so this refuses before touching the lock or the state.
function sweepGap() {
  try {
    if (!existsSync(statePath)) return ['<docs/preflight-state.json missing>'];
    const current = JSON.parse(readFileSync(statePath, 'utf8'));
    const manifest = JSON.parse(
      readFileSync('prompts/preflight/uni/manifest/preflight.manifest.json', 'utf8')
    );
    // The guard answers for the run happening now: the working tree's branch and the version
    // anchored in wrapper.properties, not the branch and version last stamped in the ledger.
    const liveState = {
      ...current,
      active_branch: currentBranch() ?? current.active_branch,
      target_version: currentVersion() ?? current.target_version,
    };
    return sweepStatus(liveState, manifest.steps, retiredStepIds(launcherPath)).missing;
  } catch (err) {
    return [`<state unreadable: ${err instanceof Error ? err.message : String(err)}>`];
  }
}

if (step?.track === 'release') {
  const gap = sweepGap();
  if (gap.length > 0) {
    console.error(
      `RELEASE_BLOCKED [${stepId}]: the sweep is not complete for this branch and version. ` +
        `Missing: ${gap.join(', ')}. Run pf-launcher-uni.md to the end first; a release is not ` +
        'the place to discover an unfinished sweep.'
    );
    process.exit(1);
  }
}

if (existsSync(lockPath)) {
  const ageMs = Date.now() - statSync(lockPath).mtimeMs;
  if (ageMs < 60_000) {
    console.error('STEP_BLOCKED: Concurrent session lock active at docs/.preflight-state.lock.');
    process.exit(1);
  }
  unlinkSync(lockPath);
}

// A ledger stamped for another branch is that run's record. Re-pointing it silently is how one
// run's Phase A gets resumed by a different branch, so adopting it has to be said out loud.
{
  const plannedBranch = getArg('--branch') ?? currentBranch();
  let stamped = null;
  try {
    stamped = JSON.parse(readFileSync(statePath, 'utf8')).active_branch ?? null;
  } catch {
    // No ledger yet, or unreadable: nothing to protect.
  }
  if (stamped && plannedBranch && stamped !== plannedBranch && !args.includes('--adopt')) {
    console.error(
      `STATE_BRANCH_MISMATCH: docs/preflight-state.json is stamped for ${stamped}, and this run is ${plannedBranch}. ` +
        "That file is another run's record: re-pointing it would file this branch's steps under it and reset the other run's phase statuses. " +
        'Finish on its branch, or pass --adopt to start a fresh record here — the other history stays in the file and in its branch.'
    );
    process.exit(1);
  }
}

writeFileSync(lockPath, String(process.pid), 'utf8');
try {
  let head = 'sandbox-uncommitted';
  try {
    head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    // Ignore when git is unavailable
  }
  const nowUtc = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const touched = filesCsv
    ? filesCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const state = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, 'utf8'))
    : {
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

  // The branch and version are facts about this run, not fields to be hand-edited between runs.
  // When either differs from the state, the launcher's reset rule is applied here so a freebuff
  // run on its own branch is recorded under that branch instead of being filed under whatever
  // branch last wrote the file.
  const branch = getArg('--branch') ?? currentBranch() ?? state.active_branch;
  const versionTag = getArg('--version') ?? currentVersion() ?? state.target_version;
  if (state.active_branch !== branch || state.target_version !== versionTag) {
    state.active_branch = branch;
    state.target_version = versionTag;
    state.resume_cursor = null;
    state.phase_a_scope_hash = null;
    state.ai_studio_status = 'pending';
    state.ai_studio_completed_at = null;
    state.ai_studio_commit_sha = null;
    state.improvement_log_anchor = null;
    state.antigravity_status = 'pending';
    state.antigravity_completed_at = null;
    state.last_error = null;
    console.log(
      `PHASE_REARMED [${branch} @ ${versionTag}]: phase statuses reset for this run${
        args.includes('--adopt') ? ', adopted from the branch it was stamped for' : ''
      }.`
    );
  }

  const entry = {
    step_id: stepId,
    branch,
    version: versionTag,
    head_sha: head,
    platform,
    status: effectiveStatus,
    completed_at: nowUtc,
    touched_files: touched,
  };

  if (severity?.value) entry.severity = severity.value;
  if (humanSignoff) entry.signed_off_by = humanSignoff;
  if (cleanError) entry.error = cleanError;
  if (deferredCsv) {
    entry.deferred_gates = deferredCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  state.history = Array.isArray(state.history) ? state.history : [];
  state.history.push(entry);

  state.last_error = effectiveStatus === 'failed' ? (cleanError ?? `Step ${stepId} failed`) : null;
  // A human gate no longer holds the run. The step is recorded, its owner rows wait in
  // src/domain/humanAttentionRegister.ts, and the release workflow prints them without holding the build.
  if (nextStep) {
    state.resume_cursor = { phase, next_step_id: nextStep };
  }

  // The phase exits are derived from the manifest and this run's history, so the runner that did
  // the last Phase A step writes the exit itself. That is what makes the pass-through real: a
  // freebuff run is named in both brackets and continues into Phase B in the same run, and the next
  // run reads Phase A as complete instead of restarting at a retired first step.
  const steps = manifestSteps();
  const retired = retiredStepIds(launcherPath);
  const phaseA = phaseStatus(state, steps, 'A', retired);
  const phaseB = phaseStatus(state, steps, 'B', retired);
  if (phaseA.complete && state.ai_studio_status !== 'completed') {
    state.ai_studio_status = 'completed';
    state.ai_studio_completed_at = nowUtc;
    state.ai_studio_commit_sha = head;
    if (!state.improvement_log_anchor) state.improvement_log_anchor = anchorSummary(anchorFile);
    if (!state.phase_a_scope_hash) state.phase_a_scope_hash = phaseAScopeHash();
    const nextB = nextMissingStepId(state, steps, 'B', retired);
    if (nextB) state.resume_cursor = { phase: 'B', next_step_id: nextB };
    console.log(
      `PHASE_A_EXIT [${state.ai_studio_status}]: Phase A complete for ${branch} @ ${versionTag}. ` +
        (nextB ? `Continue into Phase B at ${nextB}.` : 'Phase B has no runnable step left.')
    );
  }
  if (phaseB.complete && state.antigravity_status !== 'completed') {
    state.antigravity_status = 'completed';
    state.antigravity_completed_at = nowUtc;
    state.resume_cursor = null;
    console.log(
      `PHASE_B_EXIT [completed]: Phase B complete for ${branch} @ ${versionTag}. Sweep finished; the release tail is pf-release-uni.md.`
    );
  }

  writeFileSync(`${statePath}.tmp`, JSON.stringify(state, null, 2) + '\n', 'utf8');
  renameSync(`${statePath}.tmp`, statePath);
  if (effectiveStatus === 'awaiting_human') {
    console.log(
      `OWNER_CHECK [${stepId}]: recorded awaiting_human and the run continues. Its rows wait in ` +
        'src/domain/humanAttentionRegister.ts; the release workflow prints them and builds anyway. ' +
        'Record a sign-off on the row there when the check happens.'
    );
  }
  const severityLine = severity?.value
    ? ` crit=${severity.value.crit} high=${severity.value.high} med=${severity.value.med} low=${severity.value.low} info=${severity.value.info}`
    : '';
  console.log(`OK [${stepId}] status=${effectiveStatus} files=${touched.length}${severityLine}`);

  // Screen output for a reader with no terminal of their own: where this step sits in its phase,
  // what comes next, and when the launcher itself is finished. It reads the same plan the sweep
  // uses, prints only, and changes none of the records above.
  {
    // Progress counts what this run may open, which is the plan: retired single-use steps belong
    // to an earlier run and are named in one note rather than folded into the totals.
    const plan = planSteps(state, steps, platform, new Set(retired));
    const recorded = new Set(
      (state.history ?? [])
        .filter((entry) => entry && entry.branch === branch && entry.version === versionTag)
        .map((entry) => entry.step_id)
    );
    const ofPhase = (phaseName) => {
      const ordered = plan.ordered.filter((candidate) => candidate.phase === phaseName);
      return { ordered: ordered.length, done: ordered.filter((candidate) => recorded.has(candidate.id)).length };
    };
    const own = ofPhase(phase);
    if (own.done === 1) {
      console.log(`PROGRESS PHASE ${phase} START (${own.ordered} steps)`);
      if (retired.size > 0) {
        console.log(
          `PROGRESS NOTE ${retired.size} single-use step(s) already retired (${[...retired].sort().join(', ')}); ` +
            'copy templates/pf-launcher-uni-clean.md into the launcher to rearm them'
        );
      }
    }
    const nextStep = plan.remaining.find((candidate) => !recorded.has(candidate.id))?.id ?? null;
    console.log(
      `PROGRESS [${phase} ${own.done}/${own.ordered}] ${stepId} ${effectiveStatus}` +
        (nextStep ? ` -> next: ${nextStep}` : ' -> no step left to open')
    );
    if (own.ordered > 0 && own.done === own.ordered) {
      console.log(`PROGRESS PHASE ${phase} COMPLETE (${own.ordered}/${own.ordered})`);
    }
    if (ofPhase('A').done === ofPhase('A').ordered && ofPhase('B').done === ofPhase('B').ordered) {
      console.log(
        `PROGRESS LAUNCHER COMPLETE (${plan.ordered.length}/${plan.ordered.length} sweep steps) — run preflight:report for the wart table`
      );
    }
  }
} finally {
  if (existsSync(lockPath)) unlinkSync(lockPath);
}