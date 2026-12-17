/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the daily report-only failed-branch unmerged refresh against throwaway
 * local git repositories: an unmerged branch is listed with its age, old-branch note and failed
 * gate, the three needs-a-call branches are noted without marking anything for deletion, a merged
 * branch is not listed and is never deleted, a clean case produces one short line, the failed gate
 * is read from the merge-train status description, and the rolling issue number is found by search
 * without ever creating an issue.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `reportFailedBranches()`, `formatUnmergedReport()`, `extractFailedGate()` and
 * `findRollingIssueNumber()` from `scripts/report-failed-branches.ts` against temporary bare
 * `origin` + worktree repos without touching GitHub, following `cleanupFailedBranches.test.ts`.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  type GhRunner,
  type UnmergedReport,
  NEEDS_A_CALL_FAILED_BRANCHES,
  OLD_BRANCH_HOURS,
  REPORT_MARKER,
  extractFailedGate,
  findRollingIssueNumber,
  formatAge,
  formatUnmergedReport,
  reportFailedBranches,
} from '../../../scripts/report-failed-branches';

function git(cwd: string, args: string[]): string {
  const res = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} in ${cwd} failed: ${res.stderr || res.stdout}`);
  }
  return (res.stdout ?? '').trim();
}

function writeFile(root: string, rel: string, content: string): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

interface RepoFixture {
  bare: string;
  dev: string;
  work: string;
  baseSha: string;
  baseTime: number;
}

function setupFixture(): RepoFixture {
  const base = mkdtempSync(join(tmpdir(), 'failed-report-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const work = join(base, 'work');

  git(base, ['init', '--bare', '-q', '-b', 'main', bare]);
  git(base, ['clone', '-q', bare, dev]);
  git(dev, ['config', 'user.name', 'Test User']);
  git(dev, ['config', 'user.email', 'test@example.com']);
  git(dev, ['checkout', '-q', '-B', 'main']);

  writeFile(dev, 'src/base.ts', 'export const base = 1;\n');
  git(dev, ['add', '-A']);
  git(dev, ['commit', '-q', '-m', 'init']);
  git(dev, ['push', '-q', '-u', 'origin', 'main']);
  const baseSha = git(dev, ['rev-parse', 'HEAD']);
  const baseTime = Number(git(dev, ['show', '-s', '--format=%ct', baseSha]));

  git(base, ['clone', '-q', bare, work]);
  git(work, ['config', 'user.name', 'Report']);
  git(work, ['config', 'user.email', 'report@example.com']);

  return { bare, dev, work, baseSha, baseTime };
}

function advanceMain(fx: RepoFixture, rel: string, content: string, message: string): string {
  git(fx.dev, ['checkout', '-q', '-B', 'main', 'origin/main']);
  writeFile(fx.dev, rel, content);
  git(fx.dev, ['add', '-A']);
  git(fx.dev, ['commit', '-q', '-m', message]);
  const sha = git(fx.dev, ['rev-parse', 'HEAD']);
  git(fx.dev, ['push', '-q', 'origin', 'main']);
  return sha;
}

function pushFailedBranch(fx: RepoFixture, branch: string, sha: string): void {
  git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/${branch}`]);
}

function branchExists(fx: RepoFixture, branch: string): boolean {
  const out = spawnSync('git', ['ls-remote', '--heads', 'origin', `refs/heads/${branch}`], {
    cwd: fx.dev,
    encoding: 'utf8',
  });
  return out.status === 0 && out.stdout.trim().length > 0;
}

async function runReport(
  fx: RepoFixture,
  overrides: Parameters<typeof reportFailedBranches>[0] extends infer T ? Partial<T> : never = {}
) {
  const reports: UnmergedReport[] = [];
  const bodies: string[] = [];
  const report = await reportFailedBranches({
    cwd: fx.work,
    now: fx.baseTime + 100 * 3600,
    lookupFailedGate: () => undefined,
    publishReport: (value, markdown) => {
      reports.push(value);
      bodies.push(markdown);
    },
    ...overrides,
  });
  return { report, reports, bodies };
}

describe('report-failed-branches', () => {
  it('lists an unmerged branch with age, failed gate and needs-a-call note, and never deletes', async () => {
    const fx = setupFixture();
    const oldBase = fx.baseSha;
    advanceMain(fx, 'src/main.ts', 'export const main = 1;\n', 'main advances');

    // A branch whose tip is an older commit on main is merged, so it is not unmerged and stays.
    pushFailedBranch(fx, 'failed-9000-merged', oldBase);

    const needsCall = NEEDS_A_CALL_FAILED_BRANCHES[0];
    git(fx.dev, ['checkout', '-q', '-b', 'unique', 'origin/main']);
    writeFile(fx.dev, 'src/unique.ts', 'export const unique = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'work not on main']);
    const uniqueSha = git(fx.dev, ['rev-parse', 'HEAD']);
    pushFailedBranch(fx, needsCall, uniqueSha);

    const { report, reports, bodies } = await runReport(fx, {
      lookupFailedGate: (branch) => (branch === needsCall ? 'verify:bundle-budget' : undefined),
    });

    expect(report.unmerged.map((item) => item.branch)).toEqual([needsCall]);
    const item = report.unmerged[0];
    expect(item.tip).toBe(uniqueSha);
    expect(item.ageHours).toBeGreaterThanOrEqual(OLD_BRANCH_HOURS);
    expect(item.olderThanThreshold).toBe(true);
    expect(item.needsACall).toBe(true);
    expect(item.failedGate).toBe('verify:bundle-budget');
    expect(branchExists(fx, needsCall)).toBe(true);
    expect(branchExists(fx, 'failed-9000-merged')).toBe(true);
    expect(reports).toHaveLength(1);
    expect(bodies).toHaveLength(1);

    const body = bodies[0];
    expect(body.startsWith(REPORT_MARKER)).toBe(true);
    expect(body).toContain('Failed-branch unmerged report');
    expect(body).toContain('Fresh fetch of `origin/main` and origin `failed-*` heads.');
    expect(body).toContain(`\`${needsCall}\``);
    expect(body).toContain('`verify:bundle-budget`');
    expect(body).toContain('older than 3 days');
    expect(body).toContain('Needs a call (kept, never marked for deletion)');
    expect(body).toContain('Report only — no branch is marked for deletion.');
    expect(body).not.toContain('failed-9000-merged');
    expect(body).not.toMatch(/should delete|delete branch/i);
    expect(formatAge(item.ageHours)).toMatch(/^\d+d/);
  });

  it('reports a clean case as one short line and still deletes nothing', async () => {
    const fx = setupFixture();
    const oldBase = fx.baseSha;
    advanceMain(fx, 'src/main.ts', 'export const main = 1;\n', 'main advances');
    pushFailedBranch(fx, 'failed-9000-merged', oldBase);

    const { report, bodies } = await runReport(fx);

    expect(report.unmerged).toEqual([]);
    expect(branchExists(fx, 'failed-9000-merged')).toBe(true);
    const lines = bodies[0].trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(REPORT_MARKER);
    expect(lines[1]).toMatch(/^No unmerged `failed-\*` branches as of .* Report only — no branch is deleted\.$/);
  });

  it('extracts the failed gate from merge-train commit status descriptions', () => {
    expect(
      extractFailedGate(
        'failed-1797117143000-baf844964: verify:bundle-budget: [verify:chunks] FAIL — 2 bundle budget failure(s):'
      )
    ).toBe('verify:bundle-budget');
    expect(extractFailedGate('failed-1-abc: verify:gates: FAIL')).toBe('verify:gates');
    expect(extractFailedGate('failed-1-abc: preflight:lint: error')).toBe('preflight:lint');
    expect(extractFailedGate('failed-1-abc: conflict in docs/README.md, docs/agent/README.md')).toBe(
      'merge conflict'
    );
    expect(extractFailedGate('Landed on main as abc1234')).toBeUndefined();
  });

  it('finds the existing rolling issue by search and marker without creating one', () => {
    const calls: string[][] = [];
    const runner: GhRunner = (args) => {
      calls.push(args);
      return {
        status: 0,
        stdout: JSON.stringify([
          { number: 77, body: 'other issue' },
          { number: 44, body: '<!-- failed-branch-cleanup -->\n# Failed branch cleanup' },
        ]),
        stderr: '',
      };
    };

    expect(findRollingIssueNumber('AskKim/A3-5', 'token', runner)).toBe('44');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('issue');
    expect(calls[0]).toContain('list');
    expect(calls[0].join(' ')).toContain('failed-branch-cleanup in:body');
    expect(calls[0]).not.toContain('create');

    expect(() =>
      findRollingIssueNumber('AskKim/A3-5', 'token', () => ({
        status: 0,
        stdout: JSON.stringify([{ number: 77, body: 'other issue' }]),
        stderr: '',
      }))
    ).toThrow(/refusing to open a new issue/i);
  });

  it('keeps the clean report format stable for an empty report value', () => {
    const body = formatUnmergedReport({
      baseBranch: 'main',
      baseTip: '1234567890abcdef',
      finishedAt: '2026-12-17T08:47:00Z',
      oldBranchHours: OLD_BRANCH_HOURS,
      unmerged: [],
      errors: [],
    });
    expect(body).toBe(
      `${REPORT_MARKER}\nNo unmerged \`failed-*\` branches as of 2026-12-17T08:47:00Z (\`origin/main\` at \`1234567\`). Report only — no branch is deleted.\n`
    );
  });
});
