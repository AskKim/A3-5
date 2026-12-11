/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the single-writer merge train against throwaway local git
 * repositories: FIFO draining of `queue-*` branches, a branch whose only conflict is a regenerated
 * file landing on the merged copy while a concurrent non-overlapping branch lands behind it,
 * quarantine to `failed-*` on a real source conflict while keeping subsequent clean branches
 * flowing, and quarantine when a gate fails.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `drainQueue()` from `scripts/merge-train.ts` against temporary bare `origin` + worktree
 * repos without touching GitHub.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  type CommitStatusUpdate,
  type PagesPublishUpdate,
  drainQueue,
} from '../../../scripts/merge-train';

const ROOT = process.cwd();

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
  train: string;
  dev: string;
  statuses: CommitStatusUpdate[];
}

function setupBareFixture(): RepoFixture {
  const base = mkdtempSync(join(tmpdir(), 'merge-train-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const train = join(base, 'train');

  git(base, ['init', '--bare', '-q', '-b', 'main', bare]);
  git(base, ['clone', '-q', bare, dev]);
  git(dev, ['config', 'user.name', 'Test User']);
  git(dev, ['config', 'user.email', 'test@example.com']);
  git(dev, ['checkout', '-q', '-B', 'main']);

  writeFile(dev, 'MODULES.md', '# Modules\n');
  writeFile(dev, 'src/base.ts', 'export const base = 1;\n');
  // The train reads this list to tell a regenerated render apart from a real conflict.
  writeFile(
    dev,
    'scripts/merge-integrity.json',
    JSON.stringify({ regeneratedPaths: ['^MODULES\\.md$'] }, null, 2) + '\n'
  );

  git(dev, ['add', '-A']);
  git(dev, ['commit', '-q', '-m', 'init']);
  git(dev, ['push', '-q', '-u', 'origin', 'main']);

  git(base, ['clone', '-q', bare, train]);
  git(train, ['config', 'user.name', 'Merge Train']);
  git(train, ['config', 'user.email', 'train@example.com']);
  symlinkSync(join(ROOT, 'node_modules'), join(train, 'node_modules'), 'dir');

  return { bare, train, dev, statuses: [] };
}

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
});
