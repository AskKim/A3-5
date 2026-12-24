/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Release-track guard tests: a release step may not be logged unless the sweep is finished for the
 * same branch and version, and the self-check the release runner points at must answer that same
 * question. Both drive the real scripts against a temporary state file, because the guard's whole
 * value is that it runs in the CLI a person actually calls.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const LOG = join(ROOT, 'prompts/preflight/uni/scripts/preflight-log.mjs');
const STATE = join(ROOT, 'prompts/preflight/uni/scripts/preflight-state.mjs');
const MANIFEST_REL = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const STATE_REL = 'docs/preflight-state.json';
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';
const NOW = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST_REL), 'utf8')) as {
  steps: { id: string; track?: string }[];
};
const sweepIds = manifest.steps
  .filter((step) => (step.track ?? 'preflight') === 'preflight')
  .map((step) => step.id);

/** A throwaway workspace whose sweep is complete except for `missing`. */
function fixture(missing: string[] = []): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-release-guard-'));
  mkdirSync(join(dir, 'prompts/preflight/uni/manifest'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(join(dir, MANIFEST_REL), JSON.stringify(manifest, null, 2));
  const history = sweepIds
    .filter((id) => !missing.includes(id))
    .map((id) => ({
      step_id: id,
      branch: BRANCH,
      version: VERSION,
      head_sha: 'sandbox-uncommitted',
      platform: 'freebuff',
      status: 'completed',
      completed_at: NOW,
      touched_files: [],
    }));
  writeFileSync(
    join(dir, STATE_REL),
    JSON.stringify(
      {
        schema_version: 2,
        active_branch: BRANCH,
        target_version: VERSION,
        resume_cursor: null,
        phase_a_scope_hash: null,
        ai_studio_status: 'completed',
        ai_studio_completed_at: NOW,
        ai_studio_commit_sha: null,
        improvement_log_anchor: null,
        antigravity_status: 'completed',
        antigravity_completed_at: NOW,
        history,
        last_error: null,
      },
      null,
      2
    )
  );
  return dir;
}

const run = (dir: string, script: string, args: string[]) =>
  spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });

const historyLength = (dir: string) =>
  (JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as { history: unknown[] }).history.length;

describe('release track precondition', () => {
  it('refuses a release step while a sweep step is unfinished, and writes nothing', () => {
    const dir = fixture(['modularity-check']);
    const before = historyLength(dir);

    const res = run(dir, LOG, [
      '--step',
      'release-plan',
      '--status',
      'failed',
      '--platform',
      'freebuff',
      '--error',
      'fixture',
    ]);

    expect(res.status).toBe(1);
    expect(res.stderr).toContain('RELEASE_BLOCKED');
    expect(res.stderr).toContain('modularity-check');
    expect(historyLength(dir)).toBe(before);
    // The refusal happens before the lock is taken, so it cannot block the next honest run.
    expect(existsSync(join(dir, 'docs/.preflight-state.lock'))).toBe(false);
  });

  it('accepts a release step once the sweep is complete', () => {
    const dir = fixture();
    const before = historyLength(dir);

    const res = run(dir, LOG, [
      '--step',
      'release-plan',
      '--status',
      'failed',
      '--platform',
      'freebuff',
      '--error',
      'fixture',
    ]);

    expect(res.status).toBe(0);
    expect(historyLength(dir)).toBe(before + 1);
  });

  it('reads the branch and version from the working tree, not the ledger stamp', () => {
    const dir = fixture();
    const state = JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as Record<string, unknown>;
    state.active_branch = 'old-branch';
    state.target_version = '0.0.0-old';
    writeFileSync(join(dir, STATE_REL), JSON.stringify(state, null, 2));
    mkdirSync(join(dir, 'android-wrapper'), { recursive: true });
    writeFileSync(
      join(dir, 'android-wrapper/wrapper.properties'),
      `pedigree.wrapper.versionName=${VERSION}\n`
    );
    spawnSync('git', ['init', '-q'], { cwd: dir });
    spawnSync('git', ['checkout', '-q', '-b', BRANCH], { cwd: dir });
    spawnSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
    spawnSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
    spawnSync('git', ['add', '-A'], { cwd: dir });
    spawnSync('git', ['commit', '-q', '-m', 'fixture'], { cwd: dir });

    const res = run(dir, LOG, [
      '--step',
      'release-plan',
      '--status',
      'failed',
      '--platform',
      'freebuff',
      '--adopt',
      '--error',
      'fixture',
    ]);

    expect(res.status, res.stderr).toBe(0);
  });

  it('does not block a sweep step: the precondition belongs to the release track only', () => {
    const dir = fixture(['modularity-check']);
    const res = run(dir, LOG, [
      '--step',
      'ci-guide',
      '--status',
      'failed',
      '--platform',
      'freebuff',
      '--error',
      'fixture',
    ]);
    expect(res.status).toBe(0);
  });
});

describe('severity accounting', () => {
  it('refuses a completed step that reports no counts, and writes nothing', () => {
    const dir = fixture();
    const before = historyLength(dir);

    const res = run(dir, LOG, ['--step', 'ci-guide', '--status', 'completed', '--platform', 'freebuff']);

    expect(res.status).toBe(1);
    expect(res.stderr).toContain('SEVERITY_REQUIRED');
    expect(historyLength(dir)).toBe(before);
  });

  it('records the counts on the entry and prints them in the OK line', () => {
    const dir = fixture();

    const res = run(dir, LOG, [
      '--step',
      'ci-guide',
      '--status',
      'completed',
      '--platform',
      'freebuff',
      '--severity',
      'crit=0,high=2,med=1,low=0,info=0',
    ]);

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('high=2');
    const state = JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as {
      history: { step_id: string; severity?: Record<string, number> }[];
    };
    expect(state.history[state.history.length - 1]?.severity).toEqual({
      crit: 0,
      high: 2,
      med: 1,
      low: 0,
      info: 0,
    });
  });
});

describe('human gate survives a finished sweep', () => {
  it('records a completed release step as awaiting_human without --human-signoff', () => {
    const dir = fixture();
    const res = run(dir, LOG, [
      '--step',
      'release-plan',
      '--status',
      'completed',
      '--platform',
      'freebuff',
      '--severity',
      'crit=0,high=0,med=0,low=0,info=0',
    ]);

    expect(res.status).toBe(0);
    const state = JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as {
      history: { status: string; signed_off_by?: string }[];
      resume_cursor: { next_step_id: string } | null;
    };
    const last = state.history[state.history.length - 1];
    expect(last.status).toBe('awaiting_human');
    expect(last.signed_off_by).toBeUndefined();
    // The gate no longer holds the run: the step is recorded, its rows stay open in
    // src/domain/humanAttentionRegister.ts, and the release workflow prints them without blocking.
    expect(state.resume_cursor).toBeNull();
  });
});

describe('preflight-state --require-sweep self-check', () => {
  it('never resumes a finished sweep into the release tail', () => {
    const dir = fixture();
    const res = run(dir, STATE, ['--require-sweep']);

    expect(res.status).toBe(0);
    const summary = JSON.parse(res.stdout) as {
      resume_step_id: string | null;
      next_action: string;
    };
    // Release steps are not completed in this fixture, so an unscoped scan would answer
    // `release-check-p1` here and point a runner at the tail.
    expect(summary.resume_step_id).toBeNull();
    expect(summary.next_action).toContain('pf-release-uni.md');
  });

  it('exits 1 with sweep_incomplete when the sweep is unfinished', () => {
    const dir = fixture(['backup-check']);
    const res = run(dir, STATE, ['--require-sweep']);

    expect(res.status).toBe(1);
    const summary = JSON.parse(res.stdout) as {
      sweep: { missing: string[] };
      blocked_reasons: string[];
    };
    expect(summary.blocked_reasons).toContain('sweep_incomplete');
    expect(summary.sweep.missing).toEqual(['backup-check']);
  });

  it('exits 0 when the sweep is complete', () => {
    const dir = fixture();
    const res = run(dir, STATE, ['--require-sweep']);

    expect(res.status).toBe(0);
    const summary = JSON.parse(res.stdout) as { sweep: { missing: string[] } };
    expect(summary.sweep.missing).toEqual([]);
  });
});
