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
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const LOG = join(ROOT, 'prompts/preflight/uni/scripts/preflight-log.mjs');
const STATE = join(ROOT, 'prompts/preflight/uni/scripts/preflight-state.mjs');
const MANIFEST_REL = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const LAUNCHER_REL = 'prompts/preflight/uni/pf-launcher.md';
const STATE_REL = 'docs/preflight-state.json';
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';

type Step = { id: string; phase?: string; track?: string };

const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST_REL), 'utf8')) as { steps: Step[] };
// The launcher never rewrites itself: every step line stays armed, and completion lives only in
// the ledger. These tests drive the real logger against a fixture that carries the real launcher.
const launcher = readFileSync(join(ROOT, LAUNCHER_REL), 'utf8');

const sweepSteps = manifest.steps.filter((step) => (step.track ?? 'preflight') === 'preflight');
const runnable = (phase: string) => sweepSteps.filter((step) => step.phase === phase);
const phaseA = runnable('A');
const phaseB = runnable('B');

const dirs: string[] = [];
let templateRoot: string | null = null;
let templateRepo: string | null = null;

// Every fixture repo sets its own user.name/user.email and commit.gpgsign, so the host's system
// and global git config are never needed. Skipping them keeps the fixtures hermetic and stops each
// git child process from reading the host config on every start.
const GIT_HERMETIC_ENV: Record<string, string> = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
};
const savedGitEnv: Record<string, string | undefined> = {};
beforeAll(() => {
  for (const [key, value] of Object.entries(GIT_HERMETIC_ENV)) {
    savedGitEnv[key] = process.env[key];
    process.env[key] = value;
  }
});
afterAll(() => {
  for (const [key, value] of Object.entries(savedGitEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  if (templateRoot) rmSync(templateRoot, { recursive: true, force: true });
});
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const git = (dir: string, args: string[]) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' });

// Built once per test process: an initialized repo with the fixture user config. Each test copies
// it into its own temp directory, so git init and the three config writes are paid once per file
// instead of once per test. An empty git template skips the sample hooks in every copy.
function getTemplateRepo(): string {
  if (templateRepo) return templateRepo;
  const base = mkdtempSync(join(tmpdir(), 'pf-phase-passthrough-template-'));
  templateRoot = base;
  const emptyTemplate = join(base, 'empty-template');
  mkdirSync(emptyTemplate);
  const dir = join(base, 'repo');
  mkdirSync(dir);
  git(dir, ['init', '-q', '-b', 'main', `--template=${emptyTemplate}`, '.']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'Test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  templateRepo = dir;
  return templateRepo;
}

/** A throwaway workspace with the real manifest and launcher, a seeded state and one commit. */
function fixture(overrides: Record<string, unknown> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-phase-passthrough-'));
  dirs.push(dir);
  cpSync(getTemplateRepo(), dir, { recursive: true });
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

/** Reads the current branch tip from the loose ref file instead of spawning git rev-parse. */
const headSha = (dir: string) => {
  const gitDir = join(dir, '.git');
  const head = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
  if (head.startsWith('ref: ')) {
    const refPath = join(gitDir, head.slice(5).trim());
    if (existsSync(refPath)) return readFileSync(refPath, 'utf8').trim();
  }
  return (git(dir, ['rev-parse', 'HEAD']).stdout ?? '').trim();
};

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

  it('counts every sweep step and resumes at the one still missing', () => {
    const dir = fixture();
    const missing = 'spaghetti-audit';
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const state = readState(dir);
    state.history = sweepSteps
      .filter((step) => step.id !== missing)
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
    expect(summary.sweep.total).toBe(sweepSteps.length);
    expect(summary.resume_step_id).toBe(missing);
  });
});
