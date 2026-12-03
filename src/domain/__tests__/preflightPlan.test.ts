/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `--plan` is the read half of a launcher run: a sweep asks what the launcher still owes its runner
 * before it opens a prompt. These tests drive the real script against a throwaway workspace and pin
 * the four things that make that answer trustworthy — phase order, no release-track step, nothing
 * written, and a runner never offered a step its bracket excludes. The last case pins the gate that
 * keeps an `ai-studio` run out of Phase B, which is the whole reason the two phases exist.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'prompts/preflight/uni/scripts/preflight-log.mjs');
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';

const step = (
  id: string,
  phase: 'A' | 'B',
  runners: string[],
  track: 'preflight' | 'release' = 'preflight'
): Record<string, unknown> => ({
  id,
  file: `run/${id}.md`,
  type: 'REUSABLE',
  phase,
  runners,
  track,
  instruction: `${id} check`,
  description: `${id} description`,
  report: `reports/${id}.md`,
});

/** A throwaway launcher workspace: one manifest, one valid ledger with Phase A's first step done. */
function fixture(history: Record<string, unknown>[] = [done('a1')]): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-plan-'));
  mkdirSync(join(dir, 'prompts/preflight/uni/manifest'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(
    join(dir, 'prompts/preflight/uni/manifest/preflight.manifest.json'),
    JSON.stringify({
      steps: [
        step('a1', 'A', ['ai-studio', 'freebuff']),
        step('a2', 'A', ['freebuff']),
        step('rel-a', 'A', ['freebuff'], 'release'),
        step('b1', 'B', ['antigravity', 'freebuff']),
        step('b2', 'B', ['freebuff']),
        step('rel-b', 'B', ['freebuff'], 'release'),
      ],
    })
  );
  writeFileSync(
    join(dir, 'docs/handoff-state.json'),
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
        history,
        last_error: null,
      },
      null,
      2
    )
  );
  return dir;
}

function done(stepId: string, branch = BRANCH): Record<string, unknown> {
  return {
    step_id: stepId,
    branch,
    version: VERSION,
    head_sha: 'sandbox-uncommitted',
    platform: 'freebuff',
    status: 'completed',
    completed_at: '2026-12-03T00:00:00Z',
    touched_files: [],
    severity: { crit: 0, high: 0, med: 0, low: 0, info: 0 },
  };
}

/** Every file under the fixture with its bytes, so "writes nothing" is checked, not assumed. */
function snapshot(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) out[relative(dir, full)] = readFileSync(full, 'utf8');
    }
  };
  walk(dir);
  return out;
}

function plan(dir: string, platform: string): { ids: string[]; phases: string[]; json: Record<string, unknown> } {
  const run = spawnSync(process.execPath, [SCRIPT, '--plan', '--platform', platform], {
    cwd: dir,
    encoding: 'utf8',
  });
  expect(run.status, run.stderr).toBe(0);
  const json = JSON.parse(run.stdout) as {
    steps: { id: string; phase: string }[];
    total: number;
    remaining: number;
  };
  return { ids: json.steps.map((entry) => entry.id), phases: json.steps.map((entry) => entry.phase), json };
}

describe('preflight-log --plan', () => {
  it('orders Phase A before Phase B and drops what this branch already completed', () => {
    const dir = fixture();
    const { ids, phases } = plan(dir, 'freebuff');

    expect(ids).toEqual(['a2', 'b1', 'b2']);
    expect(phases).toEqual(['A', 'B', 'B']);
  });

  it('counts a completion from another branch as outstanding', () => {
    const dir = fixture([done('a1', 'someone-elses-branch')]);
    const { ids } = plan(dir, 'freebuff');

    expect(ids).toContain('a1');
  });

  it('never offers a release-track step to a sweep', () => {
    const dir = fixture([]);
    const { ids, json } = plan(dir, 'freebuff');

    expect(ids).not.toContain('rel-a');
    expect(ids).not.toContain('rel-b');
    expect(json.total).toBe(4);
  });

  it('writes nothing: same bytes, no lock, no new file', () => {
    const dir = fixture();
    const before = snapshot(dir);

    plan(dir, 'freebuff');

    expect(snapshot(dir)).toEqual(before);
    expect(existsSync(join(dir, 'docs/.handoff.lock'))).toBe(false);
  });

  it('shows ai-studio only its own phase, and antigravity only the local block', () => {
    const dir = fixture([]);

    // a1 and b1 are the only steps bracketed for those runners in this fixture; the freebuff-only
    // a2/b2 must not leak into either list.
    expect(plan(dir, 'ai-studio').ids).toEqual(['a1']);
    expect(plan(dir, 'antigravity').ids).toEqual(['b1']);
  });

  it('refuses to log a Phase B step from ai-studio', () => {
    const dir = fixture();
    const statePath = join(dir, 'docs/handoff-state.json');
    const before = readFileSync(statePath, 'utf8');

    const run = spawnSync(
      process.execPath,
      [
        SCRIPT,
        '--step',
        'b1',
        '--status',
        'completed',
        '--platform',
        'ai-studio',
        '--severity',
        'crit=0,high=0,med=0,low=0,info=0',
      ],
      { cwd: dir, encoding: 'utf8' }
    );

    expect(run.status).toBe(1);
    expect(run.stderr).toContain('PLATFORM_NOT_ALLOWED [b1]');
    expect(run.stderr).toContain('Phase A is the sandbox block');
    expect(readFileSync(statePath, 'utf8')).toBe(before);
  });
});
