/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared git fixture templates, setup and default drain options for the Merge Train test suites.
 * This helper has no DOM setup of its own; each test file runs in the node test project.
 */
import { git, registerFixture } from './mergeTrainFixtures';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll } from 'vitest';
import { type CommitStatusUpdate, drainQueue } from '../../../scripts/merge-train';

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

export function writeFile(root: string, rel: string, content: string): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

export interface RepoFixture {
  bare: string;
  train: string;
  dev: string;
  statuses: CommitStatusUpdate[];
  baseSha: string;
}

export function setupBareFixture(): RepoFixture {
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

  const baseSha = git(dev, ['rev-parse', 'HEAD']);
  return { bare, train, dev, statuses: [], baseSha };
}

// The fixture git helpers live in ./mergeTrainFixtures.ts. They resolve simple reads, commits,
// checkouts, pushes, ls-remote and show against the fixture repos' own files instead of spawning
// one or more git child processes, and fall back to real git for anything unusual. The registration
// calls in setupBareFixture link each copied clone to its bare origin for the direct push path,
// while the fixture templates still seed and clone with real git, so their objects stay valid

/** Run a drain against the fixture with the common options every test shares. */
export function runDrain(
  fx: RepoFixture,
  overrides: Partial<Parameters<typeof drainQueue>[0]> = {}
) {
  return drainQueue({
    cwd: fx.train,
    skipNpmInstall: true,
    skipRulesLoad: true,
    runChecks: () => ({ ok: true, detail: 'ok' }),
    setCommitStatus: async (u) => {
      fx.statuses.push(u);
    },
    ...overrides,
  });
}
