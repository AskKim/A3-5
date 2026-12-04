/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the single-writer merge train against throwaway local git
 * repositories: FIFO draining of `queue-*` branches, automatic renumbering + claiming when two
 * branches collide on the same `IMP-NNN`, quarantine to `failed-*` on a real source conflict while
 * keeping subsequent clean branches flowing, and quarantine when a gate fails.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `drainQueue()` from `scripts/merge-train.ts` against temporary bare `origin` + worktree
 * repos without touching GitHub.
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { type CommitStatusUpdate, drainQueue } from '../../../scripts/merge-train';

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

function setupBareFixture(withRegistryScripts = false): RepoFixture {
  const base = mkdtempSync(join(tmpdir(), 'merge-train-'));
  const bare = join(base, 'origin.git');
  const dev = join(base, 'dev');
  const train = join(base, 'train');

  git(base, ['init', '--bare', '-q', '-b', 'main', bare]);
  git(base, ['clone', '-q', bare, dev]);
  git(dev, ['config', 'user.name', 'Test User']);
  git(dev, ['config', 'user.email', 'test@example.com']);
  git(dev, ['checkout', '-q', '-B', 'main']);

  writeFile(dev, '.gitattributes', 'IMPROVEMENTS.md merge=ours\n');
  writeFile(dev, 'IMPROVEMENTS.md', '# Improvements\n');
  writeFile(dev, 'src/base.ts', 'export const base = 1;\n');
  writeFile(
    dev,
    'scripts/merge-integrity.json',
    JSON.stringify({ regeneratedPaths: ['^IMPROVEMENTS\\.md$'] }, null, 2) + '\n'
  );

  if (withRegistryScripts) {
    cpSync(join(ROOT, 'scripts/registry-entries.ts'), join(dev, 'scripts/registry-entries.ts'));
    writeFile(dev, 'src/domain/improvements/entries/index.ts', 'export const NEW_ENTRIES = [];\n');
    writeFile(dev, 'src/domain/improvements/entries/README.md', '# Entries\n');
    writeFile(dev, 'src/domain/improvements/prose/index.ts', 'export const IMPROVEMENTS_PROSE = {};\n');
    writeFile(dev, 'src/domain/improvements/prose/README.md', '# Prose\n');
    writeFile(dev, 'src/domain/improvements/rationales.ts', 'export const INVARIANT_RATIONALES = {};\n');
    writeFile(dev, 'src/domain/improvements/claims/.gitkeep', '');
  } else {
    // Minimal no-op registry-entries stub so drainQueue runs cleanly without full registry files.
    writeFile(dev, 'scripts/registry-entries.ts', 'process.exit(0);\n');
  }

  git(dev, ['add', '-A']);
  git(dev, ['commit', '-q', '-m', 'init']);
  git(dev, ['push', '-q', '-u', 'origin', 'main']);

  git(base, ['clone', '-q', bare, train]);
  git(train, ['config', 'user.name', 'Merge Train']);
  git(train, ['config', 'user.email', 'train@example.com']);
  git(train, ['config', 'merge.ours.driver', 'true']);
  symlinkSync(join(ROOT, 'node_modules'), join(train, 'node_modules'), 'dir');

  return { bare, train, dev, statuses: [] };
}

function makeEntryFiles(root: string, num: number, title: string): void {
  const pad = String(num).padStart(3, '0');
  writeFile(
    root,
    `src/domain/improvements/entries/imp-${pad}.ts`,
    `import type { ImprovementEntry } from '../types';\nexport const IMP_${pad}: ImprovementEntry = {\n  id: 'IMP-${pad}',\n  title: '${title}',\n  category: 'ci-tooling',\n  release: 'post-alpha.3',\n  source: 'session',\n  files: ['src/base.ts'],\n  invariants: [],\n};\n`
  );
  writeFile(
    root,
    `src/domain/improvements/prose/imp-${pad}.ts`,
    `import type { ImprovementProse } from '../types';\nexport const PROSE_IMP_${pad}: ImprovementProse = {\n  summary: '${title}',\n  userIntent: '${title}',\n  restorePlaybook: ['keep'],\n};\n`
  );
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

  it('auto-renumbers and auto-claims two colliding IMP-NNN branches cleanly', async () => {
    const fx = setupBareFixture(true);
    const baseSha = git(fx.dev, ['rev-parse', 'HEAD']);

    git(fx.dev, ['checkout', '-q', '-b', 'c1', baseSha]);
    makeEntryFiles(fx.dev, 700, 'First colliding entry');
    writeFile(fx.dev, 'IMPROVEMENTS.md', '# Improvements\n- IMP-700\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add imp-700 first']);
    const sha1 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha1}:refs/heads/queue-1000-${sha1.slice(0, 7)}`]);

    git(fx.dev, ['checkout', '-q', '-b', 'c2', baseSha]);
    makeEntryFiles(fx.dev, 700, 'Second colliding entry');
    writeFile(fx.dev, 'IMPROVEMENTS.md', '# Improvements\n- IMP-700 second\n');
    git(fx.dev, ['add', '-A']);
    git(fx.dev, ['commit', '-q', '-m', 'add imp-700 second']);
    const sha2 = git(fx.dev, ['rev-parse', 'HEAD']);
    git(fx.dev, ['push', '-q', 'origin', `${sha2}:refs/heads/queue-2000-${sha2.slice(0, 7)}`]);

    const summary = await drainQueue({
      cwd: fx.train,
      skipNpmInstall: true,
      skipRulesLoad: true,
      runChecks: (cwd) => {
        const res = spawnSync('npx', ['tsx', 'scripts/registry-entries.ts', '--check'], {
          cwd,
          encoding: 'utf8',
        });
        return { ok: res.status === 0, detail: res.stderr || res.stdout };
      },
      setCommitStatus: async (u) => {
        fx.statuses.push(u);
      },
    });

    expect(summary.landed).toBe(2);
    expect(summary.quarantined).toBe(0);
    expect(existsSync(join(fx.train, 'src/domain/improvements/entries/imp-700.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/domain/improvements/entries/imp-701.ts'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/domain/improvements/claims/IMP-700.json'))).toBe(true);
    expect(existsSync(join(fx.train, 'src/domain/improvements/claims/IMP-701.json'))).toBe(true);
    expect(readFileSync(join(fx.train, 'src/domain/improvements/entries/index.ts'), 'utf8')).toContain('IMP_701');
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
