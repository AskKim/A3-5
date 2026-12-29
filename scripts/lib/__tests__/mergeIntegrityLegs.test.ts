// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests build real throwaway git repositories and prove each leg of the
 * merge-integrity gate answers both ways: a clean merge passes, a whole-tree copy is named, a
 * single stale file is named, a path drop is named, and an `allowedDrops` entry that no longer
 * excuses anything is named as stale.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row M7 X3 of `workorder-coverage-repo-sweep-3`. Drives `scripts/lib/merge-integrity.ts`
 * (`analyzeMergeIntegrity`) with the real module; every stand-in is a temporary git repository and
 * its commits. No module mock.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { analyzeMergeIntegrity, type MergeIntegrityConfig } from '../merge-integrity';

const repos: string[] = [];
let shallowCloneSeq = 0;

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
let templateRoot: string | null = null;
let templateRepo: string | null = null;
function getTemplateRepo(): string {
  if (templateRepo) return templateRepo;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-integrity-legs-template-'));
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

function repo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-integrity-legs-'));
  repos.push(dir);
  fs.cpSync(getTemplateRepo(), dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  return dir;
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

const rootShas = new Map<string, string>();
function rootSha(dir: string): string {
  const cached = rootShas.get(dir);
  if (cached) return cached;
  const sha = git(dir, ['rev-list', '--max-parents=0', 'HEAD']);
  rootShas.set(dir, sha);
  return sha;
}

function write(dir: string, file: string, body: string): void {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), body);
}

/** Runs a git command that is allowed to exit non-zero, such as a merge left for resolution. */
function gitMayFail(dir: string, args: string[]): void {
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
}

function commitAll(dir: string, message: string): void {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', message]);
  if (!rootShas.has(dir)) rootShas.set(dir, headSha(dir));
}

function config(
  dir: string,
  allowedDrops: MergeIntegrityConfig['allowedDrops'] = [],
  over: Partial<MergeIntegrityConfig> = {}
): MergeIntegrityConfig {
  return {
    cutoff: rootSha(dir),
    mustExist: [],
    regeneratedPaths: [],
    ignorePathPrefixes: [],
    allowedDrops,
    ...over,
  };
}

/**
 * Base with `src/shared.ts` at v1 and `src/both.ts`. Branch (first parent) and main (second parent)
 * diverge: main changes `shared.ts`, branch adds `src/feature.ts`. The merge resolution keeps the
 * second parent's tree exactly, so both the branch's new file and its edit to shared are lost.
 */
function secondParentTreeMerge(dir: string): string {
  write(dir, 'src/shared.ts', 'export const shared = 1;\n');
  commitAll(dir, 'base');
  git(dir, ['checkout', '-qb', 'branch']);
  write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromBranch = true;\n');
  write(dir, 'src/feature.ts', 'export const feature = true;\n');
  commitAll(dir, 'branch edits shared and adds feature');
  git(dir, ['checkout', '-q', 'main']);
  write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromMain = true;\n');
  commitAll(dir, 'main edits shared');
  git(dir, ['checkout', '-q', 'branch']);
  gitMayFail(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
  git(dir, ['read-tree', '--reset', '-u', 'main']);
  git(dir, ['commit', '-qm', 'merge main keeping second parent tree']);
  return headSha(dir);
}

afterEach(() => {
  for (const dir of repos.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('merge-integrity detection legs', () => {
  it('skips leg 2 with a note when no ref is given', () => {
    const dir = repo();
    write(dir, 'src/kept.ts', 'export const kept = 1;\n');
    commitAll(dir, 'base');

    const { problems, notes } = analyzeMergeIntegrity({
      root: dir,
      config: { cutoff: headSha(dir), mustExist: [], allowedDrops: [] },
    });

    expect(problems).toEqual([]);
    expect(notes.join('\n')).toContain('SKIP — no HEAD, origin/main or FETCH_HEAD commit');
  });

  it('skips leg 2 with a note in a shallow clone', () => {
    const origin = repo();
    write(origin, 'src/kept.ts', 'export const kept = 1;\n');
    commitAll(origin, 'base');
    shallowCloneSeq += 1;
    const clone = path.join(os.tmpdir(), `merge-integrity-shallow-${process.pid}-${shallowCloneSeq}`);
    repos.push(clone);
    const cloned = spawnSync('git', ['clone', '-q', '--depth', '1', `file://${origin}`, clone], {
      encoding: 'utf8',
    });
    expect(cloned.status).toBe(0);

    const { problems, notes } = analyzeMergeIntegrity({
      root: clone,
      ref: 'HEAD',
      config: {
        cutoff: headSha(origin),
        mustExist: [],
        allowedDrops: [],
      },
    });

    expect(problems).toEqual([]);
    expect(notes.join('\n')).toContain('SKIP — shallow clone');
  });

  it('flags a regenerated path when the repository has no .gitattributes', () => {
    const dir = repo();
    write(dir, 'src/render.md', '# render\n');
    commitAll(dir, 'base');

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { regeneratedPaths: ['^src/render\\.md$'] }),
    });

    expect(problems.join('\n')).toContain('have no `merge=<driver>` line in .gitattributes');
    expect(problems.join('\n')).toContain('src/render.md');
  });

  it('accepts a clean merge without regeneratedPaths or ignorePathPrefixes configured', () => {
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

    const { problems, notes } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: {
        cutoff: rootSha(dir),
        mustExist: [],
        allowedDrops: [],
      },
    });

    expect(problems).toEqual([]);
    expect(notes).toEqual([]);
    expect(fs.readFileSync(path.join(dir, 'src/a.ts'), 'utf8')).toContain('a = 2');
    expect(fs.readFileSync(path.join(dir, 'src/b.ts'), 'utf8')).toContain('b = 2');
  });

  it('accepts a resolution edit to an existing file that keeps the side change and adds a line', () => {
    const dir = repo();
    write(dir, 'src/guard.ts', 'export const guard = 1;\n');
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fixed = true;\n');
    commitAll(dir, 'branch fixes guard');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 2;\n');
    commitAll(dir, 'main changes other');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    write(
      dir,
      'src/guard.ts',
      'export const guard = 1;\nexport const fixed = true;\nexport const fromBranch = true;\n'
    );
    commitAll(dir, 'merge main with a resolution edit on an existing file');

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems).toEqual([]);
  });

  it('names a whole-tree copy that keeps its first parent tree', () => {
    const dir = repo();
    write(dir, 'src/shared.ts', 'export const shared = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
    commitAll(dir, 'branch work');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromMain = true;\n');
    commitAll(dir, 'main edits shared');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '-s', 'ours', '--no-ff', '-m', 'merge main taking ours', 'main']);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('replaced its whole tree with its first parent');
    expect(text).toContain('discarding 1 file(s)');
    expect(text).toContain('src/shared.ts');
    expect(text).toContain('a whole-tree copy keeps every path that still exists');
  });

  it('names a whole-tree copy that keeps its second parent tree', () => {
    const dir = repo();
    const merge = secondParentTreeMerge(dir);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain(merge.slice(0, 12));
    expect(text).toContain('dropped 1 path(s)');
    expect(text).toContain('src/feature.ts');
    expect(text).toContain('keeps its second parent’s tree exactly');
  });

  it('names a whole-tree copy of the second parent tree when no path vanished', () => {
    const dir = repo();
    write(dir, 'src/shared.ts', 'export const shared = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromBranch = true;\n');
    commitAll(dir, 'branch edits shared');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromMain = true;\n');
    commitAll(dir, 'main edits shared');
    git(dir, ['checkout', '-q', 'branch']);
    gitMayFail(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['read-tree', '--reset', '-u', 'main']);
    git(dir, ['commit', '-qm', 'merge main keeping second parent tree']);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('replaced its whole tree with its second parent');
    expect(text).toContain('discarding 1 file(s)');
    expect(text).toContain('src/shared.ts');
    expect(text).toContain('a whole-tree copy keeps every path that still exists');
  });

  it('excuses a whole-tree copy when its allowedDrops entry names the overwritten file', () => {
    const dir = repo();
    write(dir, 'src/shared.ts', 'export const shared = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
    commitAll(dir, 'branch work');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/shared.ts', 'export const shared = 1;\nexport const fromMain = true;\n');
    commitAll(dir, 'main edits shared');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '-s', 'ours', '--no-ff', '-m', 'merge main taking ours', 'main']);
    const merge = headSha(dir);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [
        { merge, paths: ['src/shared.ts'], reason: 'probe: the rollback was intended' },
      ]),
    });

    expect(problems).toEqual([]);
  });

  it('names a merge that deletes paths added by each side and notes an entry that names only one', () => {
    const dir = repo();
    write(dir, 'src/both.ts', 'export const both = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/first.ts', 'export const first = 1;\n');
    commitAll(dir, 'branch adds first');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/second.ts', 'export const second = 1;\n');
    commitAll(dir, 'main adds second');
    git(dir, ['checkout', '-q', 'branch']);
    gitMayFail(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['rm', '-qf', 'src/both.ts', 'src/first.ts', 'src/second.ts']);
    git(dir, ['commit', '-qm', 'merge main and drop three paths']);
    const merge = headSha(dir);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [
        { merge, paths: ['src/both.ts'], reason: 'probe: only one dropped path is excused' },
      ]),
    });
    const text = problems.join('\n');

    expect(text).toContain('dropped 2 path(s) the other side still had');
    expect(text).toContain('src/first.ts');
    expect(text).toContain('src/second.ts');
    expect(text).not.toContain('had: src/both.ts');
    expect(text).toContain('its allowedDrops entry names only src/both.ts');
    expect(text).toContain('git checkout');
    expect(text).toMatch(/\^1 or [0-9a-f]{40}\^2 -- <paths>/);
    expect(text).toContain('the conflict resolution deleted them even though neither side had removed them');
  });

  it('names a single-side path drop and restores from that side', () => {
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
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['rm', '-q', 'src/both.ts']);
    git(dir, ['commit', '-qm', 'merge main and drop both.ts']);
    const merge = headSha(dir);
    const first = git(dir, ['rev-parse', `${merge}^1`]);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { ignorePathPrefixes: ['docs/plans/'] }),
    });
    const text = problems.join('\n');

    expect(text).toContain('dropped 1 path(s)');
    expect(text).toContain('src/both.ts');
    expect(text).toContain(`git checkout ${first} -- <paths>`);
  });

  it('ignores a dropped path under an ignored prefix', () => {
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
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['rm', '-q', 'src/both.ts']);
    git(dir, ['commit', '-qm', 'merge main and drop both.ts']);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { ignorePathPrefixes: ['src/'] }),
    });

    expect(problems).toEqual([]);
  });

  it('truncates more than 20 dropped paths and says how many more', () => {
    const dir = repo();
    for (let index = 0; index < 21; index += 1) {
      write(dir, `src/dropped-${String(index).padStart(2, '0')}.ts`, `export const n = ${index};\n`);
    }
    commitAll(dir, 'base with 21 files');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
    commitAll(dir, 'branch work');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    commitAll(dir, 'main work');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    const dropped = fs
      .readdirSync(path.join(dir, 'src'))
      .filter((name) => name.startsWith('dropped-'))
      .map((name) => `src/${name}`);
    git(dir, ['rm', '-q', ...dropped]);
    git(dir, ['commit', '-qm', 'merge main and drop 21 files']);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('dropped 21 path(s)');
    expect(text).toContain('and 1 more');
    expect(text.match(/src\/dropped-\d\d\.ts/g)?.length).toBe(20);
  });

  it('calls an allowedDrops entry stale when a later commit restored the dropped change', () => {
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
    commitAll(dir, 'merge main keeping stale guard');
    const merge = headSha(dir);
    write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fixed = true;\n');
    commitAll(dir, 'restore the fixed guard');

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [
        { merge, paths: ['src/guard.ts'], reason: 'probe: the loss was repaired later' },
      ]),
    });

    expect(problems.join('\n')).toContain(`stale allowedDrops entry: ${merge}`);
  });

  it('names a first-parent whole-tree copy drop with the first-parent cause', () => {
    const dir = repo();
    write(dir, 'src/shared.ts', 'export const shared = 1;\n');
    commitAll(dir, 'base');
    git(dir, ['checkout', '-qb', 'branch']);
    write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
    commitAll(dir, 'branch work');
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/mainonly.ts', 'export const main = 1;\n');
    commitAll(dir, 'main adds a new file');
    git(dir, ['checkout', '-q', 'branch']);
    git(dir, ['merge', '-q', '-s', 'ours', '--no-ff', '-m', 'merge main taking ours', 'main']);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });
    const text = problems.join('\n');

    expect(text).toContain('dropped 1 path(s)');
    expect(text).toContain('src/mainonly.ts');
    expect(text).toContain('keeps its first parent’s tree exactly');
  });

  it('ignores a path drop that a later landing restored', () => {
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
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['rm', '-q', 'src/both.ts']);
    git(dir, ['commit', '-qm', 'merge main and drop both.ts']);
    write(dir, 'src/both.ts', 'export const both = 1;\n');
    commitAll(dir, 'restore both.ts');

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems).toEqual([]);
  });

  it('reads a merge of unrelated histories where no merge base exists', () => {
    const dir = repo();
    write(dir, 'src/shared.ts', 'export const shared = 1;\n');
    commitAll(dir, 'base on main');
    const cutoff = headSha(dir);
    git(dir, ['checkout', '--orphan', 'other']);
    git(dir, ['rm', '-rf', '--cached', '.']);
    fs.rmSync(path.join(dir, 'src/shared.ts'));
    write(dir, 'src/shared.ts', 'export const shared = 2;\n');
    commitAll(dir, 'orphan other root');
    git(dir, ['checkout', '-q', 'main']);
    git(dir, [
      'merge',
      '-q',
      '-s',
      'ours',
      '--allow-unrelated-histories',
      '--no-ff',
      '-m',
      'merge unrelated histories keeping first tree',
      'other',
    ]);
    const merge = headSha(dir);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { cutoff }),
    });
    const text = problems.join('\n');

    expect(text).toContain(merge.slice(0, 12));
    expect(text).toContain('replaced its whole tree with its first parent');
    expect(text).toContain('src/shared.ts');
  });
});
