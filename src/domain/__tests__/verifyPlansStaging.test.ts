/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staging plan checks: plans that live outside A3-5 are read-only, so the retired `handoff-`/`plan-`
 * prefix there is history, a `claimed_by:` marker is reported once with its removal command instead
 * of failing the daily job, and the claim file in `docs/plans/claims/` is the claim. A3-5's own
 * `docs/plans/` still fails a marker with no claim file.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = join(ROOT, 'node_modules/tsx/dist/cli.mjs');
const SCRIPT = join(ROOT, 'scripts/verify-plans.ts');
const scratchDirs: string[] = [];

const plan = (extra = '') =>
  `goal: fixture plan\n${extra}status:\n  - [TODO] src/a.ts | do the work\nconstraints:\n  - none\n`;

function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'plan-staging-'));
  scratchDirs.push(dir);
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  writeFileSync(join(dir, 'scripts/legacy-plan-files.json'), '[]\n');
  mkdirSync(join(dir, 'docs/plans/claims'), { recursive: true });
  for (const [relative, content] of Object.entries(files)) {
    const target = join(dir, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return dir;
}

function run(dir: string, extraEnv: Record<string, string> = {}) {
  const env = { ...process.env };
  delete env.PLANS_ROOT;
  return spawnSync(process.execPath, [TSX, SCRIPT], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...env, ...extraEnv },
  });
}

const claim = (name: string) =>
  `${JSON.stringify(
    {
      plan: name,
      label: 'owner-laptop',
      claimedAt: new Date().toISOString(),
      heartbeatAt: new Date().toISOString(),
      kind: 'project',
    },
    null,
    2
  )}\n`;

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('verify:plans on staging plans', () => {
  it('does not fail a retired handoff- name that lives in staging', () => {
    const dir = fixture({ 'staging/plans/handoff-old.yaml': plan() });
    const res = run(dir, { PLANS_ROOT: 'staging/plans' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('PLANS mine=none');
    expect(res.stderr).not.toContain('retired');
  });

  it('reports a staging claimed_by marker once with the exact removal command and does not fail', () => {
    const dir = fixture({ 'staging/plans/workorder-x.yaml': plan('claimed_by: c24f845\n') });
    const res = run(dir, { PLANS_ROOT: 'staging/plans' });
    expect(res.status).toBe(0);
    expect(res.stdout.match(/STAGING-MARKER/g)).toHaveLength(1);
    expect(res.stdout).toContain("sed -i '/^claimed_by:/d'");
    expect(res.stdout).toContain(join(dir, 'staging/plans/workorder-x.yaml'));
    expect(res.stdout).toContain('claimed=0');
  });

  it('treats the claim file as the claim for a staging plan with no marker', () => {
    const dir = fixture({
      'staging/plans/workorder-x.yaml': plan(),
      'docs/plans/claims/workorder-x.json': claim('workorder-x'),
    });
    const res = run(dir, { PLANS_ROOT: 'staging/plans' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('claimed=1');
  });

  it('names the plans folder it read when a claim file has no plan there', () => {
    const dir = fixture({
      'staging/plans/workorder-x.yaml': plan(),
      'docs/plans/claims/workorder-gone.json': claim('workorder-gone'),
    });
    const res = run(dir, { PLANS_ROOT: 'staging/plans' });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('claims/workorder-gone.json names no plan file in staging/plans');
  });
});

describe('verify:plans on A3-5 plans', () => {
  it('still fails a claimed_by marker with no claim file and names docs/plans', () => {
    const dir = fixture({ 'docs/plans/workorder-x.yaml': plan('claimed_by: c24f845\n') });
    const res = run(dir);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(
      'docs/plans/workorder-x.yaml is claimed_by: c24f845 with no claim file in docs/plans/claims/'
    );
  });

  it('still fails a retired handoff- name inside A3-5 docs/plans', () => {
    const dir = fixture({ 'docs/plans/handoff-old.yaml': plan() });
    const res = run(dir);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('uses the retired `handoff-`/`plan-` prefix');
  });
});
