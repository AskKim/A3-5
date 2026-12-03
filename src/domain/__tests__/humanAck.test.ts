/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Owner-check tests: a human-gated step records `awaiting_human` and lets the run finish, its items
 * are queued from the prompt modules into `docs/HUMAN_ACK.md`, and the release workflow's gate is
 * the `human-ack.mjs --check` that the button actually runs.
 *
 * The scripts are driven for real against a throwaway workspace, because the whole value of the
 * split is that the gate runs in the workflow rather than in prose.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const ACK = join(ROOT, 'prompts/preflight/uni/scripts/human-ack.mjs');
const LOG = join(ROOT, 'prompts/preflight/uni/scripts/preflight-log.mjs');
const MANIFEST_REL = 'prompts/preflight/uni/manifest/preflight.manifest.json';
const STATE_REL = 'docs/handoff-state.json';
const DOC_REL = 'docs/HUMAN_ACK.md';
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';
const NOW = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

const manifest = {
  steps: [
    {
      id: 'release-check-p2',
      phase: 'B',
      track: 'release',
      type: 'REUSABLE',
      runners: ['freebuff'],
      file: 'run/release-check.md',
      instruction: 'fixture',
      human_signoff: true,
    },
    {
      id: 'release-plan',
      phase: 'B',
      track: 'release',
      type: 'REUSABLE',
      runners: ['freebuff'],
      file: 'run/release-plan.md',
      instruction: 'fixture',
      human_signoff: true,
    },
  ],
};

const modules: Record<string, string> = {
  'run/release-check.md':
    '# fixture\n\n<!-- HUMAN_ITEMS_START -->\n- [ ] HUM-1 — smoke the live site in a fresh window\n- [ ] HUM-2 — reload in airplane mode\n<!-- HUMAN_ITEMS_END -->\n',
  'run/release-plan.md':
    '# fixture\n\n<!-- HUMAN_ITEMS_START -->\n- [ ] HUM-3 — install the APK on the phone\n- [ ] HUM-4 — final go/no-go on publishing\n<!-- HUMAN_ITEMS_END -->\n',
};

/** A throwaway workspace whose named gated steps have already been logged `awaiting_human`. */
function fixture(queued: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-human-ack-'));
  mkdirSync(join(dir, 'prompts/preflight/uni/manifest'), { recursive: true });
  mkdirSync(join(dir, 'prompts/preflight/uni/run'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(join(dir, MANIFEST_REL), JSON.stringify(manifest, null, 2));
  for (const [relPath, body] of Object.entries(modules)) {
    writeFileSync(join(dir, 'prompts/preflight/uni', relPath), body);
  }
  const history = queued.map((stepId) => ({
    step_id: stepId,
    branch: BRANCH,
    version: VERSION,
    head_sha: 'sandbox-uncommitted',
    platform: 'freebuff',
    status: 'awaiting_human',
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

describe('owner-check queue', () => {
  it('prints the open queue and never blocks the release', () => {
    const dir = fixture(['release-plan']);

    const check = run(dir, ACK, ['--check']);
    expect(check.status).toBe(0);
    expect(check.stdout).toContain('HUMAN_ACK_OPEN');
    expect(check.stdout).toContain('HUM-3');
    // A step this run never reached is not the owner's problem yet.
    expect(check.stdout).not.toContain('HUM-1');
    expect(check.stdout).toContain('owner checks are a checklist, not a gate');
  });

  it('signs one item, re-renders its row, and reports the rest as still open', () => {
    const dir = fixture(['release-plan']);

    const sign = run(dir, ACK, ['sign', 'HUM-3', '--note', 'checked on my phone']);
    expect(sign.status).toBe(0);
    expect(sign.stdout).toContain('HUMAN_ACK_SIGNED [HUM-3]');

    const doc = readFileSync(join(dir, DOC_REL), 'utf8');
    expect(doc).toContain('- [x] **HUM-3**');
    expect(doc).toContain('- [ ] **HUM-4**');

    // One of the two items is still open: it is reported, and the release is not stopped.
    const stillOpen = run(dir, ACK, ['--check']);
    expect(stillOpen.status).toBe(0);
    expect(stillOpen.stdout).toContain('HUMAN_ACK_OPEN');
    expect(stillOpen.stdout).toContain('HUM-4');

    run(dir, ACK, ['sign', 'HUM-4', '--note', 'go']);
    const cleared = run(dir, ACK, ['--check']);
    expect(cleared.status).toBe(0);
    expect(cleared.stdout).toContain('HUMAN_ACK_OK');
  });

  it('holds the committed checklist to a fresh render and rejects an unknown id', () => {
    const dir = fixture(['release-plan']);
    run(dir, ACK, ['--render']);

    expect(run(dir, ACK, ['--verify']).status).toBe(0);

    const doc = readFileSync(join(dir, DOC_REL), 'utf8');
    writeFileSync(join(dir, DOC_REL), doc.replace('- [ ] **HUM-4**', '- [x] **HUM-4**'));
    const stale = run(dir, ACK, ['--verify']);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('HUMAN_ACK_STALE');

    const unknown = run(dir, ACK, ['sign', 'HUM-99']);
    expect(unknown.status).toBe(1);
    expect(unknown.stderr).toContain('HUMAN_ACK_UNKNOWN');
  });

  it('lets a gated step finish the run instead of holding the resume cursor', () => {
    const dir = fixture([]);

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
    expect(res.stdout).toContain('OWNER_CHECK [release-plan]');

    const state = JSON.parse(readFileSync(join(dir, STATE_REL), 'utf8')) as {
      history: { step_id: string; status: string }[];
      resume_cursor: unknown;
      antigravity_status: string;
    };
    expect(state.history[state.history.length - 1]?.status).toBe('awaiting_human');
    // The old behaviour parked the cursor on the gated step, so no run could ever complete.
    expect(state.resume_cursor).toBeNull();
  });
});
