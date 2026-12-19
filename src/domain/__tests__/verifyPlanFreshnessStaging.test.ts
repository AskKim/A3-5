/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staging plan freshness: the staging repo holds only the copied plans folder, so its own tree at
 * the copy commit has no `src/` path. The DONE-path check must use the plan's first commit in A3-5
 * (`docs/plans/<file>`), or every moved plan falsely fails on a path it recorded as deleted.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = join(ROOT, 'node_modules/tsx/dist/cli.mjs');
const SCRIPT = join(ROOT, 'scripts/verify-plan-freshness.ts');
const scratchDirs: string[] = [];

const budget = {
  chunkCount: 100,
  staticEdges: 50,
  boot: { maxChunks: 10, maxKiB: 900 },
  precacheEntries: 20,
  precacheKiB: 500,
  largestChunkKiB: 200,
};

function git(cwd: string, args: string[]): void {
  execFileSync('git', args, { cwd, stdio: 'ignore' });
}

function fixture(planName: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'plan-fresh-staging-'));
  scratchDirs.push(dir);
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  mkdirSync(join(dir, 'docs/plans'), { recursive: true });
  mkdirSync(join(dir, 'staging/plans'), { recursive: true });
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'scripts/chunk-budget.json'), `${JSON.stringify(budget)}\n`);
  writeFileSync(join(dir, 'scripts/chunk-cycle-allowlist.json'), '[]\n');
  const plan = `goal: fixture\nstatus:\n  - [DONE] src/gone.ts | finished work\n`;
  writeFileSync(join(dir, 'docs/plans', `${planName}.yaml`), plan);
  writeFileSync(join(dir, 'src/gone.ts'), 'export {};\n');
  writeFileSync(join(dir, 'staging/plans', `${planName}.yaml`), plan);
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'Test']);
  git(dir, ['add', 'scripts', 'docs/plans', 'src']);
  git(dir, ['commit', '-qm', 'first']);
  rmSync(join(dir, 'src/gone.ts'));
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'delete the finished path']);
  return dir;
}

function run(dir: string) {
  const env = { ...process.env, PLANS_ROOT: 'staging/plans' };
  return spawnSync(process.execPath, [TSX, SCRIPT], { cwd: dir, encoding: 'utf8', env });
}

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('verify:plan-freshness on staging plans', () => {
  it('uses the A3-5 first commit for a moved plan and passes a DONE deletion row', () => {
    const res = run(fixture('workorder-x'));
    expect(res.stderr).toBe('');
    expect(res.stdout).toContain('[verify:plan-freshness] PASS');
    expect(res.stdout).not.toContain('stale plan claim');
  });

  it('skips the DONE-path check with advice for a staging-only plan with no A3-5 history', () => {
    const dir = fixture('workorder-x');
    writeFileSync(
      join(dir, 'staging/plans/workorder-new.yaml'),
      'goal: new\nstatus:\n  - [DONE] src/gone.ts | finished work\n'
    );
    const res = run(dir);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('the DONE-path check was skipped');
  });
});
