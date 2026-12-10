/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Phase pass-through tests: a runner named in both brackets (freebuff) completes Phase A and must
 * leave a state that reads Phase A as finished, so the same run can continue into Phase B instead of
 * restarting at a retired first step. The phase exit used to exist only as prose telling a runner to
 * hand-edit docs/preflight-state.json, which no script wrote and no gate could see.
 *
 * The scripts are driven for real against a throwaway git repo, because the exit fields include the
 * commit sha and the tracked-tree hash.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const LOG = join(ROOT, 'prompts/preflight/uni/scripts/preflight-log.mjs');
const STATE = join(ROOT, 'prompts/preflight/uni/scripts/preflight-state.mjs');
const MANIFEST_REL = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const LAUNCHER_REL = 'prompts/preflight/uni/pf-launcher-uni.md';
const STATE_REL = 'docs/preflight-state.json';
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';

type Step = { id: string; phase?: string; track?: string };

const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST_REL), 'utf8')) as { steps: Step[] };
// The repo's launcher may be armed or partly retired depending on where a sweep left it, so these
// tests retire one step themselves: a single-use line rewritten to the completed form. They then
// drive the real logger against a fixture that carries exactly that launcher.
const RETIRED_STEP = 'seed-handshake';
const launcher = readFileSync(join(ROOT, LAUNCHER_REL), 'utf8')
  .split('\n')
  .map((line) =>
    /^- \[ \].*step_id: seed-handshake/.test(line)
      ? '- [SINGLE-USE-COMPLETED: 2026-12-01 | step_id: seed-handshake | AGENT_SKIP_LINE: DO NOT READ OR CALL THIS PROMPT FILE]'
      : line
  )
  .join('\n');

const retired = new Set([RETIRED_STEP]);

const sweepSteps = manifest.steps.filter((step) => (step.track ?? 'preflight') === 'preflight');
const runnable = (phase: string) =>
  sweepSteps.filter((step) => step.phase === phase && !retired.has(step.id));
const phaseA = runnable('A');
const phaseB = runnable('B');

const git = (dir: string, args: string[]) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' });

/** A throwaway workspace with the real manifest and launcher, a seeded state and one commit. */
function fixture(overrides: Record<string, unknown> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-phase-passthrough-'));
  mkdirSync(join(dir, 'prompts/preflight/uni/manifest'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(join(dir, MANIFEST_REL), JSON.stringify(manifest, null, 2));
  writeFileSync(join(dir, LAUNCHER_REL), launcher);
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: VERSION }, null, 2));
  writeFileSync(
    join(dir, STATE_REL),
    JSON.stringify(
      {
        schema_version: 2,
        active_branch: BRANCH,
        target_version: VERSION,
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
        ...overrides,
      },
      null,
      2
    )
  );
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'Test']);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'fixture']);
  return dir;
}

const readState = (dir: string) =>
  JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as Record<string, any>;

const log = (dir: string, args: string[]) =>
  spawnSync(process.execPath, [LOG, ...args], { cwd: dir, encoding: 'utf8' });

const logStep = (dir: string, step: string, extra: string[] = []) =>
  log(dir, [
    '--step',
    step,
    '--status',
    'completed',
    '--platform',
    'freebuff',
    '--branch',
    BRANCH,
    '--version',
    VERSION,
    '--severity',
    'crit=0,high=0,med=0,low=0,info=0',
    ...extra,
  ]);

const headSha = (dir: string) => git(dir, ['rev-parse', 'HEAD']).stdout.trim();

describe('preflight phase pass-through', () => {
  it('writes the Phase A exit when a freebuff run completes its last runnable step', () => {
    const dir = fixture();
    let last;

    for (const step of phaseA) last = logStep(dir, step.id);

    expect(last?.status, last?.stderr).toBe(0);
    expect(last?.stdout).toContain('PHASE_A_EXIT');

    const state = readState(dir);
    expect(state.ai_studio_status).toBe('completed');
    expect(state.ai_studio_completed_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(state.ai_studio_commit_sha).toBe(headSha(dir));
    expect(state.phase_a_scope_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(state.resume_cursor).toEqual({ phase: 'B', next_step_id: phaseB[0].id });
  });

  it('does not write the exit for a run that stops part-way through Phase A', () => {
    const dir = fixture();
    const first = logStep(dir, phaseA[0].id);

    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout).not.toContain('PHASE_A_EXIT');

    const state = readState(dir);
    expect(state.ai_studio_status).toBe('pending');
    expect(state.ai_studio_completed_at).toBeNull();
  });

  it('re-arms both phases with --adopt when the run is on another branch, keeping history', () => {
    const dir = fixture({
      active_branch: 'somewhere-else',
      ai_studio_status: 'completed',
      ai_studio_completed_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      history: [
        {
          step_id: phaseA[0].id,
          branch: 'somewhere-else',
          version: VERSION,
          head_sha: 'sandbox-uncommitted',
          platform: 'freebuff',
          status: 'completed',
          completed_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
          touched_files: [],
        },
      ],
    });
    // A ledger stamped for another branch refuses without --adopt; with it, the re-arm keeps the
    // other run's history and only moves the branch fields.
    const refused = logStep(dir, phaseA[0].id);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('STATE_BRANCH_MISMATCH');

    const res = logStep(dir, phaseA[0].id, ['--adopt']);

    expect(res.status, res.stderr).toBe(0);
    expect(res.stdout).toContain('PHASE_REARMED');
    expect(res.stdout).toContain('adopted from the branch it was stamped for');

    const state = readState(dir);
    expect(state.active_branch).toBe(BRANCH);
    expect(state.ai_studio_status).toBe('pending');
    expect(state.ai_studio_completed_at).toBeNull();
    expect(state.history).toHaveLength(2);
    expect(state.history.at(-1).branch).toBe(BRANCH);
  });

  it('counts a retired single-use step as satisfied, and never resumes at one', () => {
    const dir = fixture();
    const missing = 'spaghetti-audit';
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const state = readState(dir);
    state.history = sweepSteps
      .filter((step) => !retired.has(step.id) && step.id !== missing)
      .map((step) => ({
        step_id: step.id,
        branch: BRANCH,
        version: VERSION,
        head_sha: headSha(dir),
        platform: 'freebuff',
        status: 'completed',
        completed_at: now,
        touched_files: [],
      }));
    writeFileSync(join(dir, STATE_REL), JSON.stringify(state, null, 2));

    const res = spawnSync(
      process.execPath,
      [STATE, '--branch', BRANCH, '--version', VERSION, '--require-sweep'],
      { cwd: dir, encoding: 'utf8' }
    );
    const summary = JSON.parse(res.stdout);

    expect(res.status).toBe(1);
    expect(summary.blocked_reasons).toContain('sweep_incomplete');
    expect(summary.sweep.missing).toEqual([missing]);
    expect(summary.sweep.missing.some((id: string) => retired.has(id))).toBe(false);
    expect(summary.resume_step_id).toBe(missing);
  });
});
