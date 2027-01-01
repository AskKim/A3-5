/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Drives `drainQueue()` against throwaway local bare-origin + worktree repos without touching GitHub:
 * FIFO draining, regenerated-file conflicts, quarantine to `failed-*` on conflicts/gate failures, and
 * the green-run promises (already-landed retry not an empty commit, no `success` without the
 * `origin/main` proof, quarantined/lost branch never green).
 */

import { git, registerFixture } from './mergeTrainFixtures';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type CommitStatusUpdate,
  type PagesPublishUpdate,
  buildCheckSteps,
  drainQueue,
  fastCheckSteps,
  isNonBundlePath,
  needsExtractionCheck,
  retryTransient,
  selectMainCiRun,
  summariseRun,
  summariseTestBaselineFailure,
} from '../../../scripts/merge-train';

const ROOT = process.cwd();

// Every fixture repo sets its own user.name/user.email, so the host's system and global git config
// are never needed. Skipping them keeps the fixtures hermetic and stops each of the ~2,000 git
// child processes this file spawns from reading the host config on every start.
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
});

// Built once per test process: the seed origin bare repo plus pre-built dev and train clones.
// Each test copies these templates into its own temp directory and repoints each clone's origin at
// the copied bare repo, so the seed commit and clone setup are paid once per file, not per test.
interface FixtureTemplates {
  bare: string;
  dev: string;
  train: string;
}

let fixtureTemplates: FixtureTemplates | null = null;
function getFixtureTemplates(): FixtureTemplates {
  if (fixtureTemplates && existsSync(fixtureTemplates.bare)) return fixtureTemplates;
  const base = mkdtempSync(join(tmpdir(), 'merge-train-template-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const train = join(base, 'train');
  // An empty template skips the sample hooks git otherwise writes into every repo (42 files per
  // per-test fixture copy) while keeping the bare repo's hooks directory for the proof test's hook.
  const emptyTemplate = join(base, 'empty-template');
  mkdirSync(emptyTemplate);
  git(base, ['init', '--bare', '-q', '-b', 'main', `--template=${emptyTemplate}`, bare]);
  mkdirSync(join(bare, 'hooks'), { recursive: true });
  git(base, ['clone', '-q', `--template=${emptyTemplate}`, bare, dev]);
  git(dev, ['config', 'user.name', 'Test User']);
  git(dev, ['config', 'user.email', 'test@example.com']);
  git(dev, ['checkout', '-q', '-B', 'main']);
  writeFile(dev, 'MODULES.md', '# Modules\n');
  writeFile(dev, 'src/base.ts', 'export const base = 1;\n');
  writeFile(
    dev,
    'scripts/merge-integrity.json',
    JSON.stringify({ regeneratedPaths: ['^MODULES\\.md$'] }, null, 2) + '\n'
  );
  writeFile(
    dev,
    'docs/README.md',
    [
      '# Documentation Index',
      '',
      '| Document | What it answers |',
      '| --- | --- |',
      '| [`existing.md`](./existing.md) | Existing page. |',
      '',
    ].join('\n')
  );
  writeFile(
    dev,
    'docs/agent/README.md',
    [
      '# Agent pages',
      '',
      '| Page | What it holds |',
      '| --- | --- |',
      '| [`existing.md`](./state/existing.md) | Existing state page. |',
      '',
    ].join('\n')
  );
  git(dev, ['add', '-A']);
  git(dev, ['commit', '-q', '-m', 'init']);
  git(dev, ['push', '-q', '-u', 'origin', 'main']);
  git(base, ['clone', '-q', `--template=${emptyTemplate}`, bare, train]);
  git(train, ['config', 'user.name', 'Merge Train']);
  git(train, ['config', 'user.email', 'train@example.com']);
  fixtureTemplates = { bare, dev, train };
  return fixtureTemplates;
}

function writeFile(root: string, rel: string, content: string): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

interface RepoFixture {
  bare: string;
  train: string;
  dev: string;
  statuses: CommitStatusUpdate[];
}

function setupBareFixture(): RepoFixture {
  const base = mkdtempSync(join(tmpdir(), 'merge-train-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const train = join(base, 'train');
  const templates = getFixtureTemplates();

  // Copy the cached template repos instead of re-running the seed commit and three clones per test,
  // then point both working clones at this fixture's own bare origin.
  cpSync(templates.bare, bare, { recursive: true });
  cpSync(templates.dev, dev, { recursive: true });
  cpSync(templates.train, train, { recursive: true });
  for (const repo of [dev, train]) {
    const configPath = join(repo, '.git', 'config');
    writeFileSync(configPath, readFileSync(configPath, 'utf8').split(templates.bare).join(bare), 'utf8');
  }
  symlinkSync(join(ROOT, 'node_modules'), join(train, 'node_modules'), 'dir');
  registerFixture(dev, bare);
  registerFixture(train, bare);

  return { bare, train, dev, statuses: [] };
}

// The fixture git helpers live in ./mergeTrainFixtures.ts. They resolve simple reads, commits,
// checkouts, pushes, ls-remote and show against the fixture repos' own files instead of spawning
// one or more git child processes, and fall back to real git for anything unusual. The registration
// calls in setupBareFixture link each copied clone to its bare origin for the direct push path,
// while the fixture templates still seed and clone with real git, so their objects stay valid
// for every later real-git fetch, merge and push in the train.
describe('merge-train FIFO queue drainer', () => {
  it('drains two non-conflicting queue-* branches in FIFO order onto main', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/one.ts', 'export const one = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'one']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'b2', baseSha]);
    writeFile(fx.dev, 'src/two.ts', 'export const two = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'two']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(summary.processed.map((p) => p.branch)).toEqual([
      `queue-1000-${sha1.slice(0, 7)}`,
      `queue-2000-${sha2.slice(0, 7)}`,
    ]);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(existsSync(join(fx.train, 'src/one.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/two.ts'))).toBe(true);
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it('asks for one dev Pages publish per drain, on the commit main now holds', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/published.ts', 'export const published = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'published']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const publishes: PagesPublishUpdate[] = [];
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async () => {},
      publishPages: async (update) => {
        publishes.push(update);
      },
    });

    expect(summary.landed).toBe(1);
    expect(publishes).toHaveLength(1);
    expect(publishes[0].sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('asks for one publish for two landings in one drain, on the tip main ends at', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    for (const name of ['first', 'second']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${name === 'first' ? '1000' : '2000'}-${sha.slice(0, 7)}`]);
    }

    const publishes: PagesPublishUpdate[] = [];
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async () => {},
      publishPages: async (update) => {
        publishes.push(update);
      },
    });

    // Two landings, one request: the second landing's own build would cancel the first's.
    expect(summary.landed).toBe(2);
    expect(publishes).toHaveLength(1);
    expect(publishes[0].sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('keeps the landing and marks the commit when the dev Pages publish is refused', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'p1', baseSha]);
    writeFile(fx.dev, 'src/refused.ts', 'export const refused = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'refused']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      publishPages: async () => {
        throw new Error('the "run workflow" request for deploy-pages.yml was refused (HTTP 403)');
      },
    });

    expect(summary.landed).toBe(1);
    const publishStatus = fx.statuses.find((s) => s.context === 'merge-train-pages');
    expect(publishStatus?.state).toBe('error');
    expect(publishStatus?.sha).toBe(git(fx.bare, ['rev-parse', 'main']));
  });

  it('lands a branch whose only conflict is a regenerated render, keeping the merged copy', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'r1', baseSha]);
    writeFile(fx.dev, 'src/alpha.ts', 'export const alpha = 1;\n');
    writeFile(fx.dev, 'MODULES.md', '# Modules\n- alpha\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'alpha and its render']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'r2', baseSha]);
    writeFile(fx.dev, 'src/beta.ts', 'export const beta = 2;\n');
    writeFile(fx.dev, 'MODULES.md', '# Modules\n- beta\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'beta and its render']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(existsSync(join(fx.train, 'src/alpha.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/beta.ts'))).toBe(true);
    // The render is rebuilt from the registry, so the merged side's copy wins over the incoming one.
    const render = readFileSync(join(fx.train, 'MODULES.md'), 'utf8');
    expect(render).toContain('alpha');
    expect(render).not.toContain('beta');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it('quarantines a real source conflict to failed-* and still lands the clean branch behind it', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'k1', baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 100;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k1']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'k2', baseSha]);
    writeFile(fx.dev, 'src/base.ts', 'export const base = 200;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k2 conflict']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'k3', baseSha]);
    writeFile(fx.dev, 'src/clean.ts', 'export const clean = true;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'k3 clean']);
    const sha3 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha3}:refs/heads/queue-3000-${sha3.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[1].outcome).toBe('quarantined');
    expect(summary.processed[1].reason).toContain('src/base.ts');
    expect(summary.processed[1].failedBranch).toBe(`failed-2000-${sha2.slice(0, 7)}`);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-2000-${sha2.slice(0, 7)}`])).toContain(sha2);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(existsSync(join(fx.train, 'src/clean.ts'))).toBe(true);
    expect(fx.statuses.find((s) => s.sha === sha2)?.state).toBe('failure');
  });

  it('lands a retried commit that main already holds as already-landed, never as a failed commit', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'retry', baseSha]);
    writeFile(fx.dev, 'src/retry.ts', 'export const retry = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'retried landing']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);

    // An earlier run already merged this exact commit, so the branch cut before it has nothing to
    // merge: `git merge --no-ff --no-commit` answers "Already up to date" with no MERGE_HEAD, and
    // the commit after it used to fail with "nothing to commit, working tree clean".
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/main`]);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1797176974420-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.quarantined).toBe(0);
    expect(summary.lost).toEqual([]);
    expect(summary.landed).toBe(1);
    expect(summary.processed[0].outcome).toBe('already-landed');
    expect(summary.processed[0].landedSha).toBe(sha);
    // Nothing was quarantined and nothing failed: the branch is gone and main did not move.
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(sha);
    expect(fx.statuses.find((s) => s.state === 'success')?.description).toContain('Already on main');
    expect(summariseRun(summary).exitCode).toBe(0);
  });

  it('writes no success status when the origin/main proof cannot be fetched, and ends non-green', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'proof', baseSha]);
    writeFile(fx.dev, 'src/proof.ts', 'export const proof = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'proof']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    const branch = `queue-1000-${sha.slice(0, 7)}`;
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/${branch}`]);

    // The train's push lands, then its own proof fetch fails: the lost network read that the old
    // HEAD fallback turned into a "Landed on main" claim. A locked remote-tracking ref reproduces
    // it, and the hook only fires on the train's push to `main`, so the drain's own first fetch is
    // unaffected.
    const hookPath = join(fx.bare, 'hooks', 'post-receive');
    writeFileSync(
      hookPath,
      [
        '#!/bin/sh',
        'while read -r _old new ref; do',
        '  if [ "$ref" = "refs/heads/main" ]; then',
        `    touch "${join(fx.train, '.git', 'refs', 'remotes', 'origin', 'main.lock')}"`,
        '  fi',
        'done',
        'exit 0',
        '',
      ].join('\n'),
      'utf8'
    );
    chmodSync(hookPath, 0o755);

    // The failed proof retries `git fetch` with `sleep 2` between attempts; a no-op sleep on PATH
    // exercises the same retries without waiting four real seconds.
    const fakeBin = mkdtempSync(join(tmpdir(), 'merge-train-bin-'));
    writeFileSync(join(fakeBin, 'sleep'), '#!/bin/sh\nexit 0\n', 'utf8');
    chmodSync(join(fakeBin, 'sleep'), 0o755);
    const originalPath = process.env.PATH;
    process.env.PATH = `${fakeBin}${delimiter}${originalPath ?? ''}`;
    let summary: Awaited<ReturnType<typeof drainQueue>>;
    try {
      summary = await drainQueue({
        cwd: fx.train,
        skipNpmInstall: true,
        skipRulesLoad: true,
        runChecks: () => ({ ok: true, detail: 'ok' }),
        setCommitStatus: async (u) => {
          fx.statuses.push(u);
        },
      });
    } finally {
      process.env.PATH = originalPath;
      rmSync(fakeBin, { recursive: true, force: true });
    }

    expect(summary.landed).toBe(0);
    expect(summary.processed.some((item) => item.outcome === 'landed')).toBe(false);
    expect(summary.lost.map((item) => item.branch)).toEqual([branch]);
    // No success status at all: the commit was pushed, but nothing proved it on `main`.
    expect(fx.statuses.some((s) => s.state === 'success')).toBe(false);
    expect(fx.statuses.find((s) => s.state === 'error')?.description).toContain('not proved on main');
    // The branch is kept, so the next run re-drains it and reports it already landed.
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', branch])).toContain(sha);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    const verdict = summariseRun(summary);
    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain(branch);
  }, 20_000);

  it('reports a run that quarantined a branch as non-green, naming the branch and why', () => {
    const verdict = summariseRun({
      processed: [
        {
          branch: 'queue-1000-aaaaaaaa',
          incomingSha: 'aaaaaaaa',
          outcome: 'quarantined',
          failedBranch: 'failed-1000-aaaaaaaa',
          reason: 'lint: error TS1234',
        },
      ],
      landed: 0,
      quarantined: 1,
      lost: [],
    });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain('queue-1000-aaaaaaaa');
    expect(verdict.lines.join('\n')).toContain('lint: error TS1234');
  });

  it('reports a run that left a queue branch unlanded as non-green, naming the branch', () => {
    const branch = 'queue-1797177655275-4355cad';
    const lost = {
      branch,
      incomingSha: '4355cad',
      outcome: 'unverified' as const,
      reason: 'still waiting on the queue when the drain ended: not landed, not quarantined',
    };
    const verdict = summariseRun({ processed: [lost], landed: 0, quarantined: 0, lost: [lost] });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain(branch);
    expect(verdict.lines.join('\n')).toContain('not landed, not quarantined');
  });

  it('keeps a drain that landed every branch green', () => {
    const verdict = summariseRun({
      processed: [{ branch: 'queue-1000-bbbbbbbb', incomingSha: 'bbbbbbbb', outcome: 'landed', landedSha: 'cccccccc' }],
      landed: 1,
      quarantined: 0,
      lost: [],
    });

    expect(verdict.exitCode).toBe(0);
    expect(verdict.lines[0]).toBe('[merge-train] Done — 1 landed, 0 quarantined.');
    expect(verdict.lines.join('\n')).not.toContain('NOT GREEN');
  });

  it('marks a drain that held every branch as not green and names the held branch', () => {
    const heldItem = {
      branch: 'queue-1000-held',
      incomingSha: '11111111',
      outcome: 'held' as const,
      reason: 'held: main CI is red',
    };
    const verdict = summariseRun({
      processed: [heldItem],
      landed: 0,
      quarantined: 0,
      lost: [],
      held: true,
    });

    expect(verdict.exitCode).toBe(1);
    expect(verdict.lines.join('\n')).toContain('held 1 branch(es) while main CI is red: queue-1000-held');
  });

  it.each([
    {
      relPath: 'docs/README.md',
      rowA: '| [`a.md`](./a.md) | Row A from queue. |',
      rowB: '| [`b.md`](./b.md) | Row B from queue. |',
      existing: '| [`existing.md`](./existing.md) | Existing page. |',
    },
    {
      relPath: 'docs/agent/README.md',
      rowA: '| [`a.md`](./state/a.md) | Row A from queue. |',
      rowB: '| [`b.md`](./state/b.md) | Row B from queue. |',
      existing: '| [`existing.md`](./state/existing.md) | Existing state page. |',
    },
  ])('lands additive rows in $relPath from two queued branches', async ({ relPath, rowA, rowB, existing }) => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const original = readFileSync(join(fx.dev, relPath), 'utf8');
    const addRow = (row: string): string =>
      original.replace('| --- | --- |\n', `| --- | --- |\n${row}\n`);

    git(fx.dev, ['checkout', '-q', '-b', 'row-a', baseSha]);
    writeFile(fx.dev, relPath, addRow(rowA));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'queue row A']);
    const shaA = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${shaA}:refs/heads/queue-1000-${shaA.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'row-b', baseSha]);
    writeFile(fx.dev, relPath, addRow(rowB));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'queue row B']);
    const shaB = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${shaB}:refs/heads/queue-2000-${shaB.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(summary.lost).toEqual([]);
    const merged = git(fx.bare, ['show', `main:${relPath}`]);
    expect(merged).toContain(rowA);
    expect(merged).toContain(rowB);
    expect(merged).toContain(existing);
    expect(merged).not.toContain('<<<<<<<');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.every((s) => s.state === 'success')).toBe(true);
  });

  it.each([
    {
      label: 'edit',
      rows: '| [`b.md`](./b.md) | Row B. |\n| [`existing.md`](./existing.md) | Edited existing page. |',
      why: 'edit an existing line',
    },
    {
      label: 'delete',
      rows: '| [`b.md`](./b.md) | Row B. |',
      why: 'delete an existing line',
    },
  ])('quarantines an additive-row conflict that tries to $why', async ({ rows, why }) => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const original = readFileSync(join(fx.dev, 'docs/README.md'), 'utf8');

    git(fx.dev, ['checkout', '-q', 'main']);
    const mainContent = original.replace(
      '| --- | --- |\n',
      '| --- | --- |\n| [`a.md`](./a.md) | Row A from main. |\n'
    );
    writeFile(fx.dev, 'docs/README.md', mainContent);
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main adds row A']);
    const mainSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'bad-row', baseSha]);
    writeFile(
      fx.dev,
      'docs/README.md',
      original.replace('| --- | --- |\n| [`existing.md`](./existing.md) | Existing page. |', `| --- | --- |\n${rows}`)
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', `branch tries to ${why}`]);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const branch = `queue-1000-${badSha.slice(0, 7)}`;
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/${branch}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    const result = summary.processed[0];
    expect(result.outcome).toBe('quarantined');
    expect(result.reason).toContain('conflict in docs/README.md');
    expect(result.reason).not.toContain('<<<<<<<');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(mainSha);
    expect(git(fx.bare, ['show', 'main:docs/README.md'])).toContain('Row A from main.');
    expect(git(fx.bare, ['show', 'main:docs/README.md'])).not.toContain('Row B.');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-1000-${badSha.slice(0, 7)}`])).toContain(badSha);
    expect(fx.statuses.find((s) => s.sha === badSha)?.state).toBe('failure');
  });

  it.each([
    {
      label: 'non-row text',
      addition: 'This is prose, not a table row.',
    },
    {
      label: 'a malformed row',
      addition: '| [`b.md`](./b.md) | missing the closing pipe',
    },
  ])('quarantines a README conflict that adds $label', async ({ addition }) => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const original = readFileSync(join(fx.dev, 'docs/README.md'), 'utf8');

    git(fx.dev, ['checkout', '-q', 'main']);
    writeFile(
      fx.dev,
      'docs/README.md',
      original.replace('| --- | --- |\n', '| --- | --- |\n| [`a.md`](./a.md) | Row A from main. |\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main adds row A']);
    const mainSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'bad-addition', baseSha]);
    writeFile(fx.dev, 'docs/README.md', original.replace('| --- | --- |\n', `| --- | --- |\n${addition}\n`));
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'branch adds invalid content']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-1000-${badSha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[0].reason).toContain('conflict in docs/README.md');
    expect(git(fx.bare, ['rev-parse', 'main'])).toBe(mainSha);
  });

  it('leaves main untouched and quarantines a branch that fails a gate', async () => {
    const fx = setupBareFixture();
    const initialMain = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'g1', initialMain]);
    writeFile(fx.dev, 'src/bad.ts', 'export const bad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'bad gate']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: false, detail: 'lint: error TS1234' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.train, ['rev-parse', 'origin/main'])).toBe(initialMain);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-1000-${sha1.slice(0, 7)}`])).toContain(sha1);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses[0]?.state).toBe('failure');
    expect(fx.statuses[0]?.description).toContain('lint: error TS1234');
  });

  it('runs build checks once across multiple clean branches in a single pass and lands all of them', async () => {
    const fx = setupBareFixture();
    const initialMain = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'b1', initialMain]);
    writeFile(fx.dev, 'src/one.ts', 'export const one = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add one']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'b2', initialMain]);
    writeFile(fx.dev, 'src/two.ts', 'export const two = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add two']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    let fastCalls = 0;
    let buildCalls = 0;
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => {
        fastCalls += 1;
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(fastCalls).toBe(1);
    expect(buildCalls).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/one.ts'])).toContain('one = 1');
    expect(git(fx.bare, ['show', 'main:src/two.ts'])).toContain('two = 2');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('falls back one-by-one when combined build checks fail so clean branches land and only the failing branch is quarantined', async () => {
    const fx = setupBareFixture();
    const initialMain = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'good', initialMain]);
    writeFile(fx.dev, 'src/good.ts', 'export const good = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'good branch']);
    const goodSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${goodSha}:refs/heads/queue-1000-${goodSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'over-budget', initialMain]);
    writeFile(fx.dev, 'src/bloated.ts', 'export const bloated = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'bloated branch']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-2000-${badSha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      runBuildChecks: (cwd) => {
        if (existsSync(join(cwd, 'src/bloated.ts'))) {
          return { ok: false, detail: 'keeper (base /): largestChunk exceeds ceiling' };
        }
        return { ok: true, detail: 'ok' };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/good.ts'])).toContain('good = 1');
    expect(() => git(fx.bare, ['show', 'main:src/bloated.ts'])).toThrow();
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', `failed-2000-${badSha.slice(0, 7)}`])).toContain(badSha);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
    expect(fx.statuses.find((s) => s.sha === goodSha)?.state).toBe('success');
    expect(fx.statuses.find((s) => s.sha === badSha)?.state).toBe('failure');
  });

  it('skips build checks on strictly non-bundled docs diffs and runs them on src/ and prompts/ diffs', async () => {
    expect(isNonBundlePath('docs/user-terms/LANDING.md')).toBe(true);
    expect(isNonBundlePath('./docs/guide.md')).toBe(true);
    expect(isNonBundlePath('docs\\agent\\README.md')).toBe(true);
    expect(isNonBundlePath('README.md')).toBe(true);
    expect(isNonBundlePath('.github/copilot-instructions.md')).toBe(true);
    expect(isNonBundlePath('src/app/adminWorkflows.ts')).toBe(false);
    expect(isNonBundlePath('prompts/master_system_prompt.md')).toBe(false);
    expect(isNonBundlePath('scripts/merge-train.ts')).toBe(false);
    expect(isNonBundlePath('package.json')).toBe(false);
    expect(isNonBundlePath('vite.config.ts')).toBe(false);
    expect(isNonBundlePath('index.html')).toBe(false);
    expect(isNonBundlePath('public/manifest.json')).toBe(false);

    const fx = setupBareFixture();
    const initialMain = git(fx.dev, ['rev-parse', 'HEAD']);

    // Docs-only branch should skip runBuildChecks.
    git(fx.dev, ['checkout', '-q', '-b', 'docs-only', initialMain]);
    writeFile(fx.dev, 'docs/notes.md', '# Notes\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'docs only']);
    const docsSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${docsSha}:refs/heads/queue-1000-${docsSha.slice(0, 7)}`]);

    let buildCalls = 0;
    const docsSummary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });
    expect(docsSummary.landed).toBe(1);
    expect(buildCalls).toBe(0);

    // Prompts branch MUST run runBuildChecks (prompts/ is bundled into prompts-prose).
    git(fx.dev, ['fetch', '-q', 'origin', 'main']);
    git(fx.dev, ['checkout', '-q', '-b', 'prompt-change', 'origin/main']);
    writeFile(fx.dev, 'prompts/sample.md', '# Prompt\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'prompt change']);
    const promptSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${promptSha}:refs/heads/queue-2000-${promptSha.slice(0, 7)}`]);

    const promptSummary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      runBuildChecks: () => {
        buildCalls += 1;
        return { ok: true, detail: 'ok' };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });
    expect(promptSummary.landed).toBe(1);
    expect(buildCalls).toBe(1);
  });

  it('falls back one-by-one when batched fast gates fail so clean branches land and only the failing branch is quarantined', async () => {
    const fx = setupBareFixture();
    const initialMain = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'fg-good', initialMain]);
    writeFile(fx.dev, 'src/fg-good.ts', 'export const fgGood = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fg good']);
    const goodSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${goodSha}:refs/heads/queue-1000-${goodSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'fg-bad', initialMain]);
    writeFile(fx.dev, 'src/fg-bad.ts', 'export const fgBad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fg bad']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-2000-${badSha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: (cwd) => {
        if (existsSync(join(cwd, 'src/fg-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed.map((p) => p.outcome)).toEqual(['landed', 'quarantined']);
    expect(git(fx.bare, ['show', 'main:src/fg-good.ts'])).toContain('fgGood = 1');
    expect(() => git(fx.bare, ['show', 'main:src/fg-bad.ts'])).toThrow();
  });

  it('retries transient network errors and fails immediately on non-transient errors', async () => {
    let attempts = 0;
    const okResult = await retryTransient(
      'fetch',
      () => {
        attempts += 1;
        if (attempts < 3) throw new Error('fetch failed');
        return 'ok';
      },
      3,
      1
    );
    expect(okResult).toBe('ok');
    expect(attempts).toBe(3);

    let nonTransientAttempts = 0;
    await expect(
      retryTransient(
        'push',
        () => {
          nonTransientAttempts += 1;
          throw new Error('non-fast-forward');
        },
        3,
        1
      )
    ).rejects.toThrow('non-fast-forward');
    expect(nonTransientAttempts).toBe(1);
  });

  it('bisects a failing 4-branch batch so clean halves land together', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const files = ['src/bi-1.ts', 'src/bi-2.ts', 'src/bi-3-bad.ts', 'src/bi-4.ts'];
    files.forEach((file, idx) => {
      git(fx.dev, ['checkout', '-q', '-b', `bi-${idx}`, baseSha]);
      writeFileSync(join(fx.dev, file), `export const v${idx} = ${idx};\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', `bi ${idx}`]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${1000 + idx * 100}-${sha.slice(0, 7)}`]);
    });

    let checkRuns = 0;
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: (cwd) => {
        checkRuns += 1;
        if (existsSync(join(cwd, 'src/bi-3-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(3);
    expect(summary.quarantined).toBe(1);
    // Initial 4-branch batch fails -> left half [0,1] passes (1 run) -> right half [2,3] fails (1 run) -> [2] fails, [3] passes = 5 runs
    expect(checkRuns).toBe(5);
    expect(git(fx.bare, ['show', 'main:src/bi-1.ts'])).toContain('v0 = 0');
    expect(git(fx.bare, ['show', 'main:src/bi-2.ts'])).toContain('v1 = 1');
    expect(git(fx.bare, ['show', 'main:src/bi-4.ts'])).toContain('v3 = 3');
    expect(() => git(fx.bare, ['show', 'main:src/bi-3-bad.ts'])).toThrow();
  });

  it('deduplicates queue branches pointing at the same commit SHA', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['checkout', '-q', '-b', 'dup-b', baseSha]);
    writeFileSync(join(fx.dev, 'src/dup.ts'), 'export const dup = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'dup commit']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-2000-${sha.slice(0, 7)}`]);

    let checkRuns = 0;
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => {
        checkRuns += 1;
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(checkRuns).toBe(1);
    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('resolves a regenerated file deleted on main without crashing git checkout --ours', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    // Branch modifies MODULES.md (a regeneratedPath in the fixture)
    git(fx.dev, ['checkout', '-q', '-b', 'del-regen', baseSha]);
    writeFileSync(join(fx.dev, 'MODULES.md'), '# branch modified\n');
    writeFileSync(join(fx.dev, 'src/keep.ts'), 'export const keep = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'modify regenerated file']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    // Meanwhile main deletes MODULES.md
    git(fx.dev, ['checkout', '-q', 'main']);
    git(fx.dev, ['rm', '-q', 'MODULES.md']);
    git(fx.dev, ['commit', '-q', '-m', 'retire regenerated file']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(0);
    expect(git(fx.bare, ['show', 'main:src/keep.ts'])).toContain('keep = 1');
  });

  it('skips verify:extraction only when no extractable layer or config files changed', () => {
    expect(needsExtractionCheck(['src/components/HerdScreen.tsx', 'src/domain/models.ts', 'scripts/land.ts'])).toBe(false);
    expect(needsExtractionCheck(['src/hooks/useWorkspaceStore.ts', 'src/app/AppShell.tsx'])).toBe(false);
    expect(needsExtractionCheck(['src/engine/storage/adapter.ts'])).toBe(true);
    expect(needsExtractionCheck(['src/features/sync/peer.ts'])).toBe(true);
    expect(needsExtractionCheck(['src/utils/useKeyboardInset.ts'])).toBe(true);
    expect(needsExtractionCheck(['package.json'])).toBe(true);
    expect(needsExtractionCheck(['tsconfig.engine.json'])).toBe(true);
    expect(needsExtractionCheck(['scripts/rehearse-engine-extraction.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/extractionRehearsal.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/extraction-packages.ts'])).toBe(true);
    expect(needsExtractionCheck(['scripts/lib/framework-paths.ts'])).toBe(true);
    expect(needsExtractionCheck([])).toBe(true);
  });

  it('drains clean branches ahead of preflight-failing branches so clean batches land in one check', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'pf-bad', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-bad.ts'), 'export const bad = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf bad']);
    const badSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${badSha}:refs/heads/queue-1000-${badSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'pf-good-1', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-good-1.ts'), 'export const g1 = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf good 1']);
    const good1Sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${good1Sha}:refs/heads/queue-2000-${good1Sha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'pf-good-2', baseSha]);
    writeFileSync(join(fx.dev, 'src/pf-good-2.ts'), 'export const g2 = 2;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'pf good 2']);
    const good2Sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${good2Sha}:refs/heads/queue-3000-${good2Sha.slice(0, 7)}`]);

    let checkRuns = 0;
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      getPreflightState: async (sha) => (sha === badSha ? 'failure' : 'success'),
      runChecks: (cwd) => {
        checkRuns += 1;
        if (existsSync(join(cwd, 'src/pf-bad.ts'))) {
          return { ok: false, detail: 'verify:gates: FAIL lint' };
        }
        return { ok: true, detail: 'ok' };
      },
      runBuildChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    // Only 2 check runs total: 1 combined clean batch [good1, good2] + 1 isolated bad branch!
    expect(checkRuns).toBe(2);
    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/pf-good-1.ts'])).toContain('g1 = 1');
    expect(git(fx.bare, ['show', 'main:src/pf-good-2.ts'])).toContain('g2 = 2');
    expect(() => git(fx.bare, ['show', 'main:src/pf-bad.ts'])).toThrow();
  });
  it('holds the drain when main CI is red, leaving queue branches in place', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/held.ts', 'export const held = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'held']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 42 }),
      runRedMainCheck: () => ({ ok: false, detail: 'still failing: src/held.test.ts > held case' }),
    });

    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(42);
    expect(summary.landed).toBe(0);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).not.toBe('');
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).toBe('');
    const hold = fx.statuses.find((s) => s.sha === sha && s.context === 'merge-train');
    expect(hold?.description).toContain('held: main CI is red, run 42');
    expect(hold?.description).toContain('does not fix the red');
    expect(hold?.description).toContain('still failing');
  });

  it('lands a branch that clears the red tests on a red main and holds an unrelated branch', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'unrelated', baseSha]);
    writeFile(fx.dev, 'src/unrelated.ts', 'export const unrelated = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'unrelated']);
    const unrelatedSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${unrelatedSha}:refs/heads/queue-1000-${unrelatedSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'fix', baseSha]);
    writeFile(fx.dev, 'src/fix.ts', 'export const fix = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fix']);
    const fixSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${fixSha}:refs/heads/queue-2000-${fixSha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 43 }),
      runRedMainCheck: (cwd) =>
        existsSync(join(cwd, 'src/fix.ts'))
          ? { ok: true, detail: 'unit suite baseline passed' }
          : { ok: false, detail: 'still failing: src/unrelated.test.ts > unrelated case' },
    });

    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(43);
    expect(summary.landed).toBe(1);
    expect(git(fx.bare, ['show', 'main:src/fix.ts'])).toContain('fix = 1');
    expect(() => git(fx.bare, ['show', 'main:src/unrelated.ts'])).toThrow();
    const queueLeft = git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*']);
    expect(queueLeft).toContain(`queue-1000-${unrelatedSha.slice(0, 7)}`);
    expect(queueLeft).not.toContain(`queue-2000-${fixSha.slice(0, 7)}`);
    const unrelatedStatus = fx.statuses.find((s) => s.sha === unrelatedSha && s.context === 'merge-train');
    expect(unrelatedStatus?.description).toContain('does not fix the red');
    const fixStatus = fx.statuses.find((s) => s.sha === fixSha && s.state === 'success');
    expect(fixStatus).toBeDefined();
  });

  it('stops testing queue branches after 3 on a red main and holds the rest', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const shas: string[] = [];

    for (const name of ['alpha', 'beta', 'gamma', 'delta']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      shas.push(sha);
      const stamp = 1000 + shas.length * 1000;
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${stamp}-${sha.slice(0, 7)}`]);
    }

    let redChecks = 0;
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 45 }),
      runRedMainCheck: () => {
        redChecks += 1;
        return { ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' };
      },
    });

    expect(redChecks).toBe(3);
    expect(summary.held).toBe(true);
    expect(summary.mainCiRunId).toBe(45);
    expect(summary.landed).toBe(0);
    expect(summary.processed.filter((item) => item.outcome === 'held')).toHaveLength(4);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*']).split('\n')).toHaveLength(4);
    const deltaStatus = fx.statuses.find((s) => s.sha === shas[3] && s.context === 'merge-train');
    expect(deltaStatus?.description).toContain('held: main CI is red, run 45');
    expect(deltaStatus?.description).toContain('cap of 3 branches reached this pass');
  });

  it('rotates a branch the cap held behind branches already tested on a red main', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    const shas: string[] = [];

    for (const name of ['alpha', 'beta', 'gamma', 'delta']) {
      git(fx.dev, ['checkout', '-q', '-b', name, baseSha]);
      writeFile(fx.dev, `src/${name}.ts`, `export const ${name} = 1;\n`);
      git(fx.dev, ['add', '-A']);
      git(fx.dev, ['commit', '-q', '-m', name]);
      const sha = git(fx.dev, ['rev-parse', 'HEAD']);
      shas.push(sha);
      const stamp = 1000 + shas.length * 1000;
      git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-${stamp}-${sha.slice(0, 7)}`]);
    }

    const baseRun = {
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u: CommitStatusUpdate) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 46 }),
      runRedMainCheck: () => ({ ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' }),
    };
    await drainQueue(baseRun);
    expect(fx.statuses.find((s) => s.sha === shas[3])?.description).toContain('cap of 3 branches reached this pass');

    let redChecks = 0;
    const second = await drainQueue({
      ...baseRun,
      getMergeTrainStatusDescription: async (sha) =>
        [...fx.statuses].reverse().find((s) => s.sha === sha && s.context === 'merge-train')?.description ?? '',
      runRedMainCheck: () => {
        redChecks += 1;
        return { ok: false, detail: 'still failing: src/alpha.test.ts > alpha case' };
      },
    });

    expect(redChecks).toBe(3);
    expect(second.held).toBe(true);
    expect(second.processed.some((item) => item.branch.includes(shas[3].slice(0, 7)))).toBe(true);
    const deltaStatus = [...fx.statuses].reverse().find((s) => s.sha === shas[3] && s.context === 'merge-train');
    expect(deltaStatus?.description).toContain('does not fix the red');
  });

  it('quarantines a red-main fix branch whose own gates fail', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'fix-bad-gate', baseSha]);
    writeFile(fx.dev, 'src/fix.ts', 'export const fix = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'fix with a bad gate']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: false, detail: 'verify:gates: FAIL lint' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'failure', id: 44 }),
      runRedMainCheck: () => ({ ok: true, detail: 'unit suite baseline passed' }),
    });

    expect(summary.held).toBe(true);
    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(() => git(fx.bare, ['show', 'main:src/fix.ts'])).toThrow();
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'failed-*'])).not.toBe('');
  });

  it('proceeds normally when main CI is green', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    let seenTip = '';

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/green.ts', 'export const green = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'green']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async (tip) => {
        seenTip = tip ?? '';
        return { conclusion: 'success', id: 7 };
      },
    });

    expect(seenTip).toBe(baseSha);
    expect(summary.held).not.toBe(true);
    expect(summary.landed).toBe(1);
    expect(git(fx.train, ['ls-remote', '--heads', 'origin', 'queue-*'])).toBe('');
  });

  it('proceeds when there is no completed CI run on main', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'b1', baseSha]);
    writeFile(fx.dev, 'src/none.ts', 'export const none = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'none']);
    const sha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha}:refs/heads/queue-1000-${sha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: null, id: null }),
    });

    expect(summary.held).not.toBe(true);
    expect(summary.landed).toBe(1);
  });
});

describe('CI health helpers', () => {
  it('keeps fastCheckSteps strictly static and runs build/budget checks before verify:test-baseline', () => {
    expect(fastCheckSteps().map((step) => step.label)).toEqual([
      'verify:gates',
      'preflight:lint',
      'gen-preflight',
    ]);
    expect(fastCheckSteps({ docsOnly: true }).map((step) => step.label)).toEqual([
      'verify:gates',
      'preflight:lint',
      'gen-preflight',
    ]);
    expect(buildCheckSteps().map((step) => step.label)).toEqual([
      'verify:audit-budget',
      'verify:syntax-floor',
      'verify:bundle-budget',
      'verify:test-baseline',
    ]);
  });

  it('reads the CI run for the current main tip, not an older red or cancelled run', () => {
    const runs = [
      { name: 'CI', status: 'completed', conclusion: 'cancelled', id: 1, head_sha: 'oldtip' },
      { name: 'CI', status: 'in_progress', conclusion: null, id: 2, head_sha: 'newtip' },
      { name: 'deploy-pages', status: 'completed', conclusion: 'failure', id: 3, head_sha: 'newtip' },
    ];
    expect(selectMainCiRun(runs, 'newtip')).toEqual({ conclusion: null, id: null });
    expect(
      selectMainCiRun(
        [...runs, { name: 'CI', status: 'completed', conclusion: 'failure', id: 4, head_sha: 'newtip' }],
        'newtip'
      )
    ).toEqual({ conclusion: 'failure', id: 4 });
  });

  it('names the failing test id in the train failure line instead of only the count', () => {
    const line = summariseTestBaselineFailure(
      '[verify:test-baseline] FAIL — 1 failing test(s) are not on docs/agent/known-red-tests.json:\n  x src/example.test.ts > clear all asks once\n'
    );
    expect(line).toContain('src/example.test.ts > clear all asks once');
    expect(summariseTestBaselineFailure('[verify:test-baseline] BLOCKED — the vitest JSON report has no testResults')).toContain(
      'has no testResults'
    );
  });
});

describe('merge-train LIVE_DOCS.txt and docs-only fast lane', () => {
  it('resolves simultaneous pure additions in docs/agent/LIVE_DOCS.txt alongside docs/README.md', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'seed live docs']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);
    const seededSha = git(fx.dev, ['rev-parse', 'HEAD']);

    // Main adds one doc path and README row.
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\ndocs/from-main.md\n');
    writeFile(
      fx.dev,
      'docs/README.md',
      [
        '# Documentation Index',
        '',
        '| Document | What it answers |',
        '| --- | --- |',
        '| [`existing.md`](./existing.md) | Existing page. |',
        '| [`from-main.md`](./from-main.md) | Main page. |',
        '',
      ].join('\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'main doc']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    // Queue branch forked from seededSha adds another doc path + shared path + README row.
    git(fx.dev, ['checkout', '-q', '-b', 'doc-branch', seededSha]);
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\ndocs/from-branch.md\ndocs/from-main.md\n');
    writeFile(
      fx.dev,
      'docs/README.md',
      [
        '# Documentation Index',
        '',
        '| Document | What it answers |',
        '| --- | --- |',
        '| [`existing.md`](./existing.md) | Existing page. |',
        '| [`from-branch.md`](./from-branch.md) | Branch page. |',
        '',
      ].join('\n')
    );
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'branch doc']);
    const branchSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${branchSha}:refs/heads/queue-1000-${branchSha.slice(0, 7)}`]);

    expect(baseSha).not.toBe(seededSha);
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(1);
    expect(summary.quarantined).toBe(0);
    const mergedLiveDocs = readFileSync(join(fx.train, 'docs/agent/LIVE_DOCS.txt'), 'utf8');
    expect(mergedLiveDocs.match(/docs\/from-main\.md/g)?.length).toBe(1);
    expect(mergedLiveDocs).toContain('docs/from-branch.md');
    const mergedReadme = readFileSync(join(fx.train, 'docs/README.md'), 'utf8');
    expect(mergedReadme).toContain('from-main.md');
    expect(mergedReadme).toContain('from-branch.md');
  });

  it('quarantines non-additive edits to docs/agent/LIVE_DOCS.txt', async () => {
    const fx = setupBareFixture();
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'seed live docs']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);
    const seededSha = git(fx.dev, ['rev-parse', 'HEAD']);

    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing-renamed-main.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'main edit']);
    git(fx.dev, ['push', '-q', 'origin', 'main']);

    git(fx.dev, ['checkout', '-q', '-b', 'edit-branch', seededSha]);
    writeFile(fx.dev, 'docs/agent/LIVE_DOCS.txt', 'docs/existing-renamed-branch.md\n');
    git(fx.dev, ['add', 'docs/agent/LIVE_DOCS.txt']);
    git(fx.dev, ['commit', '-q', '-m', 'branch edit']);
    const branchSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${branchSha}:refs/heads/queue-1000-${branchSha.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: () => ({ ok: true, detail: 'ok' }),
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(0);
    expect(summary.quarantined).toBe(1);
    expect(summary.processed[0]?.reason).toContain('docs/agent/LIVE_DOCS.txt');
  });

  it('splits docs-only branches into their own fast-lane batch ahead of code branches', async () => {
    const fx = setupBareFixture();
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'code-b', baseSha]);
    writeFile(fx.dev, 'src/code.ts', 'export const code = 1;\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'code']);
    const codeSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${codeSha}:refs/heads/queue-1000-${codeSha.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'doc-b', baseSha]);
    writeFile(fx.dev, 'docs/note.md', '# Note\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'doc']);
    const docSha = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${docSha}:refs/heads/queue-2000-${docSha.slice(0, 7)}`]);

    const seenDocsOnly: boolean[] = [];
    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: (_cwd, context) => {
        seenDocsOnly.push(Boolean(context?.docsOnly));
        return { ok: true, detail: 'ok' };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
      getMainCiRun: async () => ({ conclusion: 'success', id: 1 }),
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(seenDocsOnly).toEqual([true, false]);
  });
});
