// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests build real throwaway git repositories and prove the fast
 * landing-merge check fails when a merge deletes a file one parent had or restores an older copy,
 * and passes a clean merge.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/merge-integrity-landing.ts` (`analyzeLandingMerge`) with real temporary git
 * repositories and commits. No module mock.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { analyzeLandingMerge, type LandingMergeConfig } from '../merge-integrity-landing';

const repos: string[] = [];
const sharedDirs: string[] = [];
const fixtures = new Map<string, string>();
let templateRoot: string | null = null;
let templateRepo: string | null = null;

// Every fixture repo sets its own user.name/user.email and commit.gpgsign, so the host's system
// and global git config are never needed. Skipping them keeps the fixtures hermetic and stops each
// git child process from reading the host config on every start.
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
  if (templateRoot) fs.rmSync(templateRoot, { recursive: true, force: true });
  for (const dir of sharedDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, args: string[]): string {
  const run = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  if ((run.status ?? 1) !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${(run.stderr ?? '').trim()}`);
  }
  return (run.stdout ?? '').trim();
}

// Built once per test process: an initialized repo with the fixture user config. Each test copies
// it into its own temp directory, so git init and the three config writes are paid once per file
// instead of once per test. An empty git template skips the sample hooks in every copy.
function getTemplateRepo(): string {
  if (templateRepo) return templateRepo;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-merge-template-'));
  templateRoot = base;
  const emptyTemplate = path.join(base, 'empty-template');
  fs.mkdirSync(emptyTemplate);
  const dir = path.join(base, 'repo');
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  git(dir, ['init', '-q', '-b', 'main', `--template=${emptyTemplate}`, '.']);
  git(dir, ['config', 'user.email', 'probe@example.com']);
  git(dir, ['config', 'user.name', 'Probe']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  templateRepo = dir;
  return templateRepo;
}

function repoFrom(source: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-merge-'));
  repos.push(dir);
  fs.cpSync(source, dir, { recursive: true });
  return dir;
}

function repo(): string {
  return repoFrom(getTemplateRepo());
}

/** Builds a fixture shape once per file; each test copies the built repo before using it. */
function sharedRepo(key: string, build: (dir: string) => void): string {
  let built = fixtures.get(key);
  if (!built) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `landing-merge-shared-${key}-`));
    sharedDirs.push(dir);
    fs.cpSync(getTemplateRepo(), dir, { recursive: true });
    build(dir);
    built = dir;
    fixtures.set(key, built);
  }
  return repoFrom(built);
}

/** Reads the current branch tip from the loose ref file instead of spawning git rev-parse. */
function headSha(dir: string): string {
  const gitDir = path.join(dir, '.git');
  const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
  if (head.startsWith('ref: ')) {
    const refPath = path.join(gitDir, head.slice(5).trim());
    if (fs.existsSync(refPath)) return fs.readFileSync(refPath, 'utf8').trim();
  }
  return git(dir, ['rev-parse', 'HEAD']);
}

function write(dir: string, file: string, body: string): void {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), body);
}

function gitMayFail(dir: string, args: string[]): void {
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
}

function commitAll(dir: string, message: string): void {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', message]);
}

/** Base shared.ts, branch work, a file main added, then a merge taking the branch tree. */
function buildOursMerge(dir: string): void {
  write(dir, 'src/shared.ts', 'export const shared = 1;\n');
  commitAll(dir, 'base');
  git(dir, ['checkout', '-qb', 'branch']);
  write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
  commitAll(dir, 'branch work');
  git(dir, ['checkout', '-q', 'main']);
  write(dir, 'src/mainonly.ts', 'export const main = 1;\n');
  commitAll(dir, 'main adds a file');
  git(dir, ['checkout', '-q', 'branch']);
  git(dir, ['merge', '-q', '-s', 'ours', '--no-ff', '-m', 'merge main taking ours', 'main']);
}

function config(dir: string, allowedDrops: LandingMergeConfig['allowedDrops'] = []): LandingMergeConfig {
  void dir;
  return { mustExist: [], regeneratedPaths: [], ignorePathPrefixes: [], allowedDrops };
}

afterEach(() => {
  for (const dir of repos.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('cheap landing-merge integrity check', () => {
  it('passes a clean landing merge', () => {
    const dir = repo();
    write(dir, 'src/a.ts', 'export const a = 1;\n');
    write(dir, 'src/b.ts', 'export const b = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/a.ts', 'export const a = 2;\n');
    commitAll(dir, 'branch changes a');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/b.ts', 'export const b = 2;\n');
    commitAll(dir, 'main changes b');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '--no-edit', 'main']);

    const { problems, notes } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems).toEqual([]);
    expect(notes).toEqual([]);
  });

  it('fails when the landing merge deletes a file main added after the fork', () => {
    const dir = sharedRepo('ours-merge', buildOursMerge);

    const { problems } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('dropped 1 path(s)');
    expect(text).toContain('src/mainonly.ts');
    expect(text).toContain('git checkout');
  });

  it('fails when the landing merge deletes a file both parents had', () => {
    const dir = repo();
    write(dir, 'src/both.ts', 'export const both = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
    commitAll(dir, 'branch work');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    commitAll(dir, 'main work');
    git(dir, ['checkout', '-q', 'branch']);
    gitMayFail(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['rm', '-q', 'src/both.ts']);
    git(dir, ['commit', '-qm', 'merge main and drop both.ts']);

    const { problems } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('dropped 1 path(s)');
    expect(text).toContain('src/both.ts');
  });

  it('fails when the landing merge restores an older copy over the newer one', () => {
    const dir = repo();
    write(dir, 'src/guard.ts', 'export const guard = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'fix']);
    write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fixed = true;\n');
    commitAll(dir, 'land the fix');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    commitAll(dir, 'unrelated work on main');
    git(dir, ['checkout', '-q', 'fix']);
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['checkout', 'main', '--', 'src/guard.ts']);
    git(dir, ['commit', '-qm', 'merge main keeping the old guard']);

    const { problems } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('restored an older copy');
    expect(text).toContain('src/guard.ts');
  });

  it('accepts a resolution edit that keeps the side change and adds a line', () => {
    const dir = repo();
    write(dir, 'src/guard.ts', 'export const guard = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fixed = true;\n');
    commitAll(dir, 'branch fixes guard');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    commitAll(dir, 'main changes other');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    write(
      dir,
      'src/guard.ts',
      'export const guard = 1;\nexport const fixed = true;\nexport const fromBranch = true;\n'
    );
    commitAll(dir, 'merge main with a resolution edit');

    const { problems } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems).toEqual([]);
  });

  it('audits the landing merge under a single auto-claim commit', () => {
    const dir = sharedRepo('ours-merge', buildOursMerge);
    write(dir, 'docs/render.md', '# render\n');
    commitAll(dir, 'auto-claim render');

    const { problems } = analyzeLandingMerge({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems.join('\n')).toContain('src/mainonly.ts');
  });

  it('excuses a drop only when the allowedDrops entry names that exact path', () => {
    const dir = sharedRepo('ours-merge', buildOursMerge);
    const merge = headSha(dir);

    const excused = analyzeLandingMerge({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [{ merge, paths: ['src/mainonly.ts'], reason: 'probe: intended deletion' }]),
    });
    expect(excused.problems).toEqual([]);

    const partial = analyzeLandingMerge({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [{ merge, paths: ['src/other.ts'], reason: 'probe: wrong path' }]),
    });
    expect(partial.problems.join('\n')).toContain('src/mainonly.ts');
  });
});
