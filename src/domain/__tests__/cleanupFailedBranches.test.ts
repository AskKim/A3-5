/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the automatic `failed-*` branch cleanup against throwaway local git
 * repositories: a merged branch is deleted; a patch-equivalent or merge-only branch whose changes
 * are all on main is deleted; an unmerged branch, a branch with a unique patch, a merge-only branch
 * with an unlanded line and the two named branches are kept; every other prefix is untouched; a dry
 * run deletes nothing; the grace period keeps a young branch; and the report lists the kept-unmerged
 * branches.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `cleanupFailedBranches()` from `scripts/cleanup-failed-branches.ts` against temporary bare
 * `origin` + worktree repos without touching GitHub, following `mergeTrain.test.ts`.
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  type CleanupSummary,
  PROTECTED_FAILED_BRANCHES,
  cleanupFailedBranches,
  extractFailedGate,
  formatAge,
  formatCleanupReport,
  summariseCleanup,
} from '../../../scripts/cleanup-failed-branches';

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
}

const emptyGlobalConfig = join(mkdtempSync(join(tmpdir(), 'failed-cleanup-gitcfg-')), 'gitconfig');
const emptyEnvTemplate = mkdtempSync(join(tmpdir(), 'failed-cleanup-gittemplate-'));
writeFileSync(emptyGlobalConfig, '');
const savedEnv: Record<string, string | undefined> = {};
const hermeticEnv: Record<string, string> = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: emptyGlobalConfig,
  GIT_TEMPLATE_DIR: emptyEnvTemplate,
};
const liveTempDirs: string[] = [];

function resolveRefFile(gitDir: string, ref: string): string | undefined {
  const loose = join(gitDir, ref);
  if (existsSync(loose)) return readFileSync(loose, 'utf8').trim();
  const packed = join(gitDir, 'packed-refs');
  if (!existsSync(packed)) return undefined;
  for (const line of readFileSync(packed, 'utf8').split('\n')) {
    const [sha, name] = line.split(' ');
    if (name === ref) return sha;
  }
  return undefined;
}

function readRef(repoDir: string, ref: string): string {
  const sha = resolveRefFile(join(repoDir, '.git'), ref);
  if (!sha) throw new Error(`ref ${ref} not found in ${repoDir}`);
  return sha;
}

function headSha(repoDir: string): string {
  const head = readFileSync(join(repoDir, '.git', 'HEAD'), 'utf8').trim();
  if (head.startsWith('ref: ')) return readRef(repoDir, head.slice(5));
  return head;
}

function listRemoteHeads(gitDir: string): string[] {
  const heads = new Set<string>();
  const walk = (dir: string, prefix: string) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else heads.add(rel);
    }
  };
  walk(join(gitDir, 'refs', 'heads'), '');
  const packed = join(gitDir, 'packed-refs');
  if (existsSync(packed)) {
    for (const line of readFileSync(packed, 'utf8').split('\n')) {
      const [sha, name] = line.split(' ');
      if (!sha || !name?.startsWith('refs/heads/')) continue;
      heads.add(name.slice('refs/heads/'.length));
    }
  }
  return [...heads];
}

beforeAll(() => {
  for (const [key, value] of Object.entries(hermeticEnv)) {
    savedEnv[key] = process.env[key];
    process.env[key] = value;
  }
});

afterEach(() => {
  for (const dir of liveTempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

afterAll(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  if (fixtureTemplates) rmSync(dirname(fixtureTemplates.bare), { recursive: true, force: true });
  rmSync(dirname(emptyGlobalConfig), { recursive: true, force: true });
  rmSync(emptyEnvTemplate, { recursive: true, force: true });
});

// Built once per test process: the seed bare origin plus dev and work clones. Each test copies
// these templates into its own temp directory and repoints the clones' origin at the copied bare
// repo, so the seed commit and clone setup are paid once per file instead of once per test.
let fixtureTemplates: RepoFixture | null = null;
function getFixtureTemplates(): RepoFixture {
  if (fixtureTemplates && existsSync(fixtureTemplates.bare)) return fixtureTemplates;
  const base = mkdtempSync(join(tmpdir(), 'failed-cleanup-template-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const work = join(base, 'work');
  // An empty template skips the sample hooks git writes into every repo while keeping the bare
  // repo's hooks directory for the cleanup worktree's own commands.
  const emptyTemplate = join(base, 'empty-template');
  mkdirSync(emptyTemplate);

  git(base, ['init', '--bare', '-q', '-b', 'main', `--template=${emptyTemplate}`, bare]);
  mkdirSync(join(bare, 'hooks'), { recursive: true });
  git(base, ['clone', '-q', `--template=${emptyTemplate}`, bare, dev]);
  git(dev, ['config', 'user.name', 'Test User']);
  git(dev, ['config', 'user.email', 'test@example.com']);
  git(dev, ['checkout', '-q', '-B', 'main']);

  writeFile(dev, 'src/base.ts', 'export const base = 1;\n');
  git(dev, ['add', '-A']);
  git(dev, ['commit', '-q', '-m', 'init']);
  git(dev, ['push', '-q', '-u', 'origin', 'main']);

  git(base, ['clone', '-q', `--template=${emptyTemplate}`, bare, work]);
  git(work, ['config', 'user.name', 'Cleanup']);
  git(work, ['config', 'user.email', 'cleanup@example.com']);

  fixtureTemplates = { bare, dev, work, baseSha: headSha(dev) };
  return fixtureTemplates;
}

function setupFixture(): RepoFixture {
  const base = mkdtempSync(join(tmpdir(), 'failed-cleanup-'));
  liveTempDirs.push(base);
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const work = join(base, 'work');
  const templates = getFixtureTemplates();

  cpSync(templates.bare, bare, { recursive: true });
  cpSync(templates.dev, dev, { recursive: true });
  cpSync(templates.work, work, { recursive: true });
  for (const repo of [dev, work]) {
    const configPath = join(repo, '.git', 'config');
    writeFileSync(configPath, readFileSync(configPath, 'utf8').split(templates.bare).join(bare), 'utf8');
  }

  return { bare, dev, work, baseSha: templates.baseSha };
}

/** Advance `main` with one commit, so older base commits become ancestors of current main. */
function advanceMain(fx: RepoFixture, rel: string, content: string, message: string): string {
  git(fx.dev, ['checkout', '-q', '-B', 'main', 'origin/main']);
  writeFile(fx.dev, rel, content);
  git(fx.dev, ['add', '-A']);
  git(fx.dev, ['commit', '-q', '-m', message]);
  const sha = headSha(fx.dev);
  git(fx.dev, ['push', '-q', 'origin', 'main']);
  return sha;
}

function pushFailedBranch(fx: RepoFixture, branch: string, sha: string): void {
  git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/${branch}`]);
}

function branchExists(fx: RepoFixture, branch: string): boolean {
  return resolveRefFile(fx.bare, `refs/heads/${branch}`) !== undefined;
}

/** Read every remote head from the bare copy's ref files, with no git child process. */
function remoteHeads(fx: RepoFixture): Set<string> {
  return new Set(listRemoteHeads(fx.bare));
}

async function runCleanup(fx: RepoFixture, overrides: Parameters<typeof cleanupFailedBranches>[0] extends infer T ? Partial<T> : never = {}) {
  const reports: CleanupSummary[] = [];
  const summary = await cleanupFailedBranches({
    cwd: fx.work,
    minAgeHours: 0,
    publishReport: (report) => {
      reports.push(report);
    },
    ...overrides,
  });
  return { summary, reports };
}

describe('cleanup-failed-branches', () => {
  it('deletes a merged failed-* branch and leaves every other prefix untouched', async () => {
    const fx = setupFixture();
    const oldBase = fx.baseSha;
    advanceMain(fx, 'src/main.ts', 'export const main = 1;\n', 'main advances');

    // A failed branch whose tip is an older commit on main is fully merged.
    pushFailedBranch(fx, 'failed-1000-merged', oldBase);
    // Non-failed prefixes must never be listed or deleted, even when their tips are on main.
    const otherBranches = ['queue-1000-waiting', 'backup/state', 'release', 'docs/note', 'fix/other'];
    git(fx.dev, ['push', '-q', 'origin', ...otherBranches.map((other) => `${oldBase}:refs/heads/${other}`)]);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(1);
    expect(summary.processed.map((item) => item.branch)).toEqual(['failed-1000-merged']);
    const heads = remoteHeads(fx);
    expect(heads.has('failed-1000-merged')).toBe(false);
    for (const other of ['main', ...otherBranches]) {
      expect(heads.has(other), other).toBe(true);
    }
  });

  it('keeps an unmerged failed-* branch and lists it in the report', async () => {
    const fx = setupFixture();
    git(fx.dev, ['checkout', '-q', '-b', 'unique', fx.baseSha]);
    writeFile(fx.dev, 'src/unique.ts', 'export const unique = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'unique work']);
    const uniqueSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-2000-uniq', uniqueSha);

    const { summary, reports } = await runCleanup(fx);

    expect(summary.deleted).toBe(0);
    expect(summary.unmerged.map((item) => item.branch)).toEqual(['failed-2000-uniq']);
    expect(summary.processed[0].outcome).toBe('kept-unmerged');
    expect(summary.processed[0].unlandedCommits).toBeGreaterThan(0);
    expect(branchExists(fx, 'failed-2000-uniq')).toBe(true);
    expect(reports).toHaveLength(1);
    const body = formatCleanupReport(summary);
    expect(body).toContain('Kept because unmerged: 1');
    expect(body).toContain('failed-2000-uniq');
    expect(summariseCleanup(summary).join('\n')).toContain('failed-2000-uniq');
  });

  it('keeps a failed-* branch with a unique patch even when another commit is on main', async () => {
    const fx = setupFixture();
    const branchStart = advanceMain(fx, 'src/on-main.ts', 'export const onMain = 1;\n', 'on main');
    git(fx.dev, ['checkout', '-q', '-b', 'mixed', branchStart]);
    writeFile(fx.dev, 'src/not-on-main.ts', 'export const missing = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'work not on main']);
    const mixedSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-3000-mixed', mixedSha);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(0);
    expect(summary.unmerged.map((item) => item.branch)).toEqual(['failed-3000-mixed']);
    expect(branchExists(fx, 'failed-3000-mixed')).toBe(true);
  });

  it('deletes a merge-only failed-* branch whose changes are all already on main', async () => {
    const fx = setupFixture();
    const baseSha = fx.baseSha;
    const mainWithPatch = advanceMain(fx, 'src/same-patch.ts', 'export const same = 1;\n', 'add same patch');

    // A true merge-only branch: its only commit not on main is a merge whose parent commit is on
    // main, so its content is all on main. `git cherry` shows no `+` line and the tip is not an
    // ancestor of main, which the old rule kept forever.
    git(fx.dev, ['checkout', '-q', '-b', 'merge-only', baseSha]);
    git(fx.dev, ['merge', '-q', '--no-ff', mainWithPatch, '-m', 'merge main feature into branch']);
    const mergeOnlySha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-4000-mergeonly', mergeOnlySha);
    git(fx.work, ['fetch', '-q', 'origin']);
    const cherry = git(fx.work, ['cherry', 'origin/main', 'origin/failed-4000-mergeonly']);
    expect(cherry.split('\n').filter((line) => line.startsWith('+'))).toHaveLength(0);
    expect(
      spawnSync('git', ['merge-base', '--is-ancestor', mergeOnlySha, readRef(fx.work, 'refs/remotes/origin/main')], {
        cwd: fx.work,
      }).status
    ).toBe(1);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(1);
    expect(summary.unmerged).toEqual([]);
    expect(summary.processed[0].outcome).toBe('deleted');
    expect(summary.processed[0].ancestor).toBe(false);
    expect(summary.processed[0].unlandedCommits).toBe(0);
    expect(summary.processed[0].reason).toContain('patch-equivalent or merge-only');
    expect(branchExists(fx, 'failed-4000-mergeonly')).toBe(false);
  });

  it('keeps a merge-only failed-* branch with an unlanded line', async () => {
    const fx = setupFixture();
    const mainWithPatch = advanceMain(fx, 'src/same-patch.ts', 'export const same = 1;\n', 'add same patch');

    // A merge branch with one commit whose line is not on main: `git cherry` shows a `+` line.
    git(fx.dev, ['checkout', '-q', '-b', 'merge-only-unlanded', fx.baseSha]);
    writeFile(fx.dev, 'src/not-on-main.ts', 'export const missing = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'line not on main']);
    git(fx.dev, ['merge', '-q', '--no-ff', mainWithPatch, '-m', 'merge main into unlanded branch']);
    const unlandedSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-4100-unlanded', unlandedSha);
    git(fx.work, ['fetch', '-q', 'origin']);
    const cherry = git(fx.work, ['cherry', 'origin/main', 'origin/failed-4100-unlanded']);
    expect(cherry.split('\n').filter((line) => line.startsWith('+'))).toHaveLength(1);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(0);
    expect(summary.unmerged.map((item) => item.branch)).toEqual(['failed-4100-unlanded']);
    expect(summary.processed[0].outcome).toBe('kept-unmerged');
    expect(summary.processed[0].unlandedCommits).toBe(1);
    expect(branchExists(fx, 'failed-4100-unlanded')).toBe(true);
  });

  it('never deletes the two named protected failed-* branches, even when their tips are merged', async () => {
    const fx = setupFixture();
    advanceMain(fx, 'src/main2.ts', 'export const main2 = 1;\n', 'main advances again');
    const mainTip = readRef(fx.dev, 'refs/heads/main');

    git(fx.dev, [
      'push',
      '-q',
      'origin',
      ...[...PROTECTED_FAILED_BRANCHES, 'failed-5000-merged'].map((branch) => `${mainTip}:refs/heads/${branch}`),
    ]);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(1);
    const heads = remoteHeads(fx);
    for (const protectedBranch of PROTECTED_FAILED_BRANCHES) {
      expect(heads.has(protectedBranch), protectedBranch).toBe(true);
      expect(summary.processed.find((item) => item.branch === protectedBranch)?.outcome).toBe('kept-protected');
    }
    expect(heads.has('failed-5000-merged')).toBe(false);
  });

  it('dry run reports what it would delete and deletes nothing', async () => {
    const fx = setupFixture();
    advanceMain(fx, 'src/main3.ts', 'export const main3 = 1;\n', 'main advances once more');
    pushFailedBranch(fx, 'failed-6000-merged', fx.baseSha);

    const { summary, reports } = await runCleanup(fx, { dryRun: true });

    expect(summary.deleted).toBe(0);
    expect(summary.wouldDelete).toBe(1);
    expect(summary.processed[0].outcome).toBe('would-delete');
    expect(branchExists(fx, 'failed-6000-merged')).toBe(true);
    expect(reports).toHaveLength(1);
  });

  it('keeps a merged branch that is younger than the grace period', async () => {
    const fx = setupFixture();
    advanceMain(fx, 'src/main4.ts', 'export const main4 = 1;\n', 'recent main');
    pushFailedBranch(fx, 'failed-7000-recent', fx.baseSha);

    const { summary } = await runCleanup(fx, { minAgeHours: 24 });

    expect(summary.deleted).toBe(0);
    expect(summary.processed[0].outcome).toBe('kept-too-recent');
    expect(branchExists(fx, 'failed-7000-recent')).toBe(true);
    const body = formatCleanupReport(summary);
    expect(body).toContain('## Kept because too recent');
    expect(body).not.toContain('## Kept for another reason');
  });

  it('keeps every branch when the remote cannot be read, on any doubt', async () => {
    const fx = setupFixture();
    advanceMain(fx, 'src/main5.ts', 'export const main5 = 1;\n', 'main before break');
    pushFailedBranch(fx, 'failed-8000-merged', fx.baseSha);
    git(fx.work, ['remote', 'set-url', 'origin', join(fx.work, 'missing-origin.git')]);

    const { summary } = await runCleanup(fx);

    expect(summary.deleted).toBe(0);
    expect(branchExists(fx, 'failed-8000-merged')).toBe(true);
  });

  it('rescues a clean unmerged failed-* branch onto a queue-* branch and skips re-queuing on rerun', async () => {
    const fx = setupFixture();
    git(fx.dev, ['checkout', '-q', '-b', 'rescue-work', fx.baseSha]);
    writeFile(fx.dev, 'src/rescued.ts', 'export const rescued = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'rescued feature']);
    const rescueSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-9000-rescue', rescueSha);
    advanceMain(fx, 'src/other.ts', 'export const other = 1;\n', 'main moves ahead');

    const { summary } = await runCleanup(fx, {
      rescue: true,
      now: Math.floor(Date.now() / 1000) + 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.rescued).toBe(1);
    expect(summary.unmerged).toHaveLength(0);
    const rescuedItem = summary.processed.find((item) => item.branch === 'failed-9000-rescue');
    expect(rescuedItem?.outcome).toBe('rescued');
    expect(rescuedItem?.queuedBranch).toMatch(/^queue-\d+-[0-9a-f]{7}$/);
    expect(branchExists(fx, rescuedItem!.queuedBranch!)).toBe(true);
    expect(formatCleanupReport(summary)).toContain('Rescued and queued');

    // Second run sees the existing queue-* branch with Rescued-From and does not push a duplicate.
    const { summary: rerun } = await runCleanup(fx, {
      rescue: true,
      now: Math.floor(Date.now() / 1000) + 7200,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });
    expect(rerun.rescued).toBe(0);
    expect(rerun.unmerged[0]?.reason).toContain('rescue already queued');
  });

  it('deletes an unresolvable unmerged branch older than maxAgeHours while keeping protected branches', async () => {
    const fx = setupFixture();
    git(fx.dev, ['checkout', '-q', '-b', 'conflict-branch', fx.baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 99;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'conflicting edit']);
    const conflictSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-9100-conflict', conflictSha);
    pushFailedBranch(fx, PROTECTED_FAILED_BRANCHES[0], conflictSha);
    advanceMain(fx, 'src/base.ts', 'export const base = 2;\n', 'conflicting main edit');

    const tipTime = Number(git(fx.dev, ['show', '-s', '--format=%ct', conflictSha]));
    const { summary } = await runCleanup(fx, {
      rescue: true,
      maxAgeHours: 72,
      now: tipTime + 73 * 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.deletedStale).toBe(1);
    const heads = remoteHeads(fx);
    expect(heads.has('failed-9100-conflict')).toBe(false);
    expect(heads.has(PROTECTED_FAILED_BRANCHES[0])).toBe(true);
    expect(formatCleanupReport(summary)).toContain('Deleted (stale unresolvable)');
  });

  it('does not let merge conflicts starve maxRescuePerRun or stale-delete skipped branches', async () => {
    const fx = setupFixture();
    git(fx.dev, ['checkout', '-q', '-b', 'conflict-first', fx.baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 42;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'conflicting edit']);
    const conflictSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-9200-a-conflict', conflictSha);

    git(fx.dev, ['checkout', '-q', '-b', 'clean-after', fx.baseSha]);
    writeFile(fx.dev, 'src/after.ts', 'export const after = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'clean edit after conflict']);
    const cleanSha = headSha(fx.dev);
    pushFailedBranch(fx, 'failed-9200-b-clean', cleanSha);

    advanceMain(fx, 'src/base.ts', 'export const base = 7;\n', 'main conflict edit');
    const tipTime = Number(git(fx.dev, ['show', '-s', '--format=%ct', cleanSha]));

    // With maxRescuePerRun=0, nothing is attempted and nothing is stale-deleted.
    const { summary: skipped } = await runCleanup(fx, {
      rescue: true,
      maxRescuePerRun: 0,
      maxAgeHours: 72,
      now: tipTime + 100 * 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });
    expect(skipped.rescued).toBe(0);
    expect(skipped.deletedStale).toBe(0);
    const skippedHeads = remoteHeads(fx);
    expect(skippedHeads.has('failed-9200-a-conflict')).toBe(true);
    expect(skippedHeads.has('failed-9200-b-clean')).toBe(true);

    // With maxRescuePerRun=1, the instant conflict does NOT consume the slot, so the clean branch IS rescued.
    const { summary: rescued } = await runCleanup(fx, {
      rescue: true,
      maxRescuePerRun: 1,
      maxAgeHours: 72,
      now: tipTime + 100 * 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });
    expect(rescued.rescued).toBe(1);
    expect(rescued.deletedStale).toBe(1);
    const rescuedHeads = remoteHeads(fx);
    expect(rescuedHeads.has('failed-9200-a-conflict')).toBe(false);
    expect(rescuedHeads.has('failed-9200-b-clean')).toBe(true);
  });

  it('rescues a branch with strictly additive conflicts in docs/README.md and docs/agent/LIVE_DOCS.txt', async () => {
    const fx = setupFixture();
    writeFile(fx.dev, 'docs/README.md', '| Doc | Purpose |\n| --- | --- |\n| `a.md` | base |\n');
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/a.md\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'seed doc indexes']);
    const seededSha = headSha(fx.dev);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    // Incoming branch adds row b
    git(fx.dev, ['checkout', '-q', '-b', 'doc-theirs', seededSha]);
    writeFile(fx.dev, 'docs/README.md', '| Doc | Purpose |\n| --- | --- |\n| `a.md` | base |\n| `b.md` | theirs |\n');
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/a.md\ndocs/b.md\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add b doc']);
    pushFailedBranch(fx, 'failed-9300-doc-index', headSha(fx.dev));

    // Main adds row c at the exact same spot
    git(fx.dev, ['checkout', '-q', '-B', 'main', seededSha]);
    writeFile(fx.dev, 'docs/README.md', '| Doc | Purpose |\n| --- | --- |\n| `a.md` | base |\n| `c.md` | main |\n');
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/a.md\ndocs/c.md\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add c doc']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    const { summary } = await runCleanup(fx, {
      rescue: true,
      now: Math.floor(Date.now() / 1000) + 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.rescued).toBe(1);
    const rescued = summary.processed.find((item) => item.branch === 'failed-9300-doc-index');
    expect(rescued?.outcome).toBe('rescued');
    expect(branchExists(fx, rescued!.queuedBranch!)).toBe(true);
    git(fx.work, ['fetch', '-q', 'origin', rescued!.queuedBranch!]);
    const readme = git(fx.work, ['show', `origin/${rescued!.queuedBranch!}:docs/README.md`]);
    expect(readme).toContain('| `c.md` | main |');
    expect(readme).toContain('| `b.md` | theirs |');
    const liveDocs = git(fx.work, ['show', `origin/${rescued!.queuedBranch!}:docs/agent/LIVE_DOCS.txt`]);
    expect(liveDocs).toContain('docs/c.md');
    expect(liveDocs).toContain('docs/b.md');
  });

  it('rescues a branch with a conflicted test file by keeping origin/main for the test', async () => {
    const fx = setupFixture();
    writeFile(fx.dev, 'src/__tests__/sample.test.ts', 'export const v = "base";\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add test']);
    const seededSha = headSha(fx.dev);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    // Incoming branch edits both a source file and the test file
    git(fx.dev, ['checkout', '-q', '-b', 'src-plus-test', seededSha]);
    writeFile(fx.dev, 'src/rescuedFeature.ts', 'export const feature = true;\n');
    writeFile(fx.dev, 'src/__tests__/sample.test.ts', 'export const v = "theirs";\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'feature and conflicting test']);
    pushFailedBranch(fx, 'failed-9400-test-conflict', headSha(fx.dev));

    // Main edits the test file
    git(fx.dev, ['checkout', '-q', '-B', 'main', seededSha]);
    writeFile(fx.dev, 'src/__tests__/sample.test.ts', 'export const v = "main";\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main updates test']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    const { summary } = await runCleanup(fx, {
      rescue: true,
      now: Math.floor(Date.now() / 1000) + 3600,
      runRescueChecks: () => ({ ok: true, detail: 'ok' }),
    });

    expect(summary.rescued).toBe(1);
    const rescued = summary.processed.find((item) => item.branch === 'failed-9400-test-conflict');
    expect(rescued?.outcome).toBe('rescued');
    git(fx.work, ['fetch', '-q', 'origin', rescued!.queuedBranch!]);
    expect(git(fx.work, ['show', `origin/${rescued!.queuedBranch!}:src/rescuedFeature.ts`])).toContain('feature = true');
    expect(git(fx.work, ['show', `origin/${rescued!.queuedBranch!}:src/__tests__/sample.test.ts`])).toContain('v = "main"');
  });

  it('extracts failed gate names and formats ages', () => {
    expect(extractFailedGate('failed-1-abc: verify:gates: [verify:gates] FAIL verify:wire')).toBe('verify:wire');
    expect(extractFailedGate('failed-1-abc: dev precache: 10 > 5')).toBe('verify:bundle-budget');
    expect(extractFailedGate('conflict in src/app.ts')).toBe('merge conflict');
    expect(formatAge(5)).toBe('5h');
    expect(formatAge(50)).toBe('2d 2h');
  });
});
