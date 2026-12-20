// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The merge-integrity gate is the only thing that notices a landing merge quietly
 * keeping an old copy of a file whose fix had already landed. This suite proves it does notice, in a
 * throwaway repository, so the arm cannot be refactored away while the gate stays green.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `analyzeMergeIntegrity` is exercised against real merges built with git: the revert shape (first
 * parent carries the fix, the merge keeps the second parent's copy), the same merge excused by an
 * `allowedDrops` entry, and a merge that carries the fix (the clean shape).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { analyzeMergeIntegrity } from '../../../scripts/lib/merge-integrity';

const repos: string[] = [];

function git(dir: string, args: string[]): string {
  const run = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  if ((run.status ?? 1) !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${(run.stderr ?? '').trim()}`);
  }
  return (run.stdout ?? '').trim();
}

function repo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-integrity-'));
  repos.push(dir);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  git(dir, ['init', '-q', '-b', 'main', '.']);
  git(dir, ['config', 'user.email', 'probe@example.com']);
  git(dir, ['config', 'user.name', 'Probe']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  return dir;
}

function write(dir: string, file: string, body: string): void {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), body);
}

/**
 * The shape this campaign actually hit: `main` never touched the file, the branch's fix did, and the
 * merge resolution kept `main`'s pre-fix copy. Returns the merge commit.
 */
function revertMerge(dir: string, options: { keepFix: boolean }): string {
  write(dir, 'src/guard.ts', 'export const guard = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'base']);

  git(dir, ['checkout', '-qb', 'fix']);
  write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fixed = true;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'land the fix']);

  git(dir, ['checkout', '-q', 'main']);
  write(dir, 'src/other.ts', 'export const other = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'unrelated work on main']);

  git(dir, ['checkout', '-q', 'fix']);
  git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
  if (!options.keepFix) git(dir, ['checkout', 'main', '--', 'src/guard.ts']);
  git(dir, ['commit', '-qm', 'merge main']);
  return git(dir, ['rev-parse', 'HEAD']);
}

function config(
  dir: string,
  allowedDrops: { merge: string; paths: string[]; reason: string }[] = [],
  over: Partial<{
    cutoff: string;
    mustExist: string[];
    regeneratedPaths: string[];
    ignorePathPrefixes: string[];
  }> = {}
) {
  return {
    cutoff: git(dir, ['rev-list', '--max-parents=0', 'HEAD']),
    mustExist: [] as string[],
    regeneratedPaths: [] as string[],
    ignorePathPrefixes: [] as string[],
    allowedDrops,
    ...over,
  };
}

/**
 * The shape a resolver leaves when they keep the other side's file and add their own code on top:
 * the merged copy matches neither parent, and nothing the other side wrote is gone.
 */
function resolutionEditMerge(dir: string): string {
  write(dir, 'src/other.ts', 'export const other = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'base']);

  git(dir, ['checkout', '-qb', 'branch']);
  write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'branch work']);

  git(dir, ['checkout', '-q', 'main']);
  write(dir, 'src/feature.ts', 'export const a = 1;\nexport const b = 2;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'main adds the feature']);

  git(dir, ['checkout', '-q', 'branch']);
  git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
  write(dir, 'src/feature.ts', 'export const a = 1;\nexport const b = 2;\nexport const fromBranch = true;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'merge main with a resolution edit']);
  return git(dir, ['rev-parse', 'HEAD']);
}

/**
 * The shape of a real loss: the merge keeps the other side's file but leaves out one line that side
 * added, so the file exists and `git log -- <path>` shows nothing.
 */
function droppedLineMerge(dir: string): string {
  write(dir, 'src/guard.ts', 'export const guard = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'base']);

  git(dir, ['checkout', '-qb', 'branch']);
  write(dir, 'src/branchwork.ts', 'export const branch = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'branch work']);

  git(dir, ['checkout', '-q', 'main']);
  write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fromMainA = true;\nexport const fromMainB = true;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'main widens the guard']);

  git(dir, ['checkout', '-q', 'branch']);
  git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
  write(dir, 'src/guard.ts', 'export const guard = 1;\nexport const fromMainA = true;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'merge main, one line lost']);
  return git(dir, ['rev-parse', 'HEAD']);
}

afterEach(() => {
  for (const dir of repos.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('merge-integrity content drops', () => {
  it('names a restored path that went missing again', () => {
    const dir = repo();
    write(dir, 'src/kept.ts', 'export const kept = 1;\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { mustExist: ['src/kept.ts', 'src/lost.ts'] }),
    });

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('restored path is missing from the tree: src/lost.ts');
    expect(problems.join('\n')).not.toContain('src/kept.ts');
  });

  it('refuses a configured cutoff that is not a commit in this clone', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: true });

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { cutoff: 'a'.repeat(40) }),
    });

    expect(problems.join('\n')).toContain('is not a commit in this clone');
    expect(problems.join('\n')).toContain('scripts/merge-integrity.json');
  });

  it('asks for a stale allowedDrops entry to be removed', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: true });

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [
        { merge: 'b'.repeat(40), paths: ['src/guard.ts'], reason: 'probe: never a merge here' },
      ]),
    });

    expect(problems.join('\n')).toContain('stale allowedDrops entry');
  });

  it('refuses a generated path whose merge driver line is gone, then accepts it once restored', () => {
    const dir = repo();
    const merge = revertMerge(dir, { keepFix: false });
    write(dir, '.gitattributes', 'src/another.ts merge=ours\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'attributes']);

    const without = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { regeneratedPaths: ['^src/guard\\.ts$'] }),
    });
    expect(without.problems.join('\n')).toContain('have no `merge=<driver>` line in .gitattributes');
    expect(without.problems.join('\n')).toContain('src/guard.ts');

    write(dir, '.gitattributes', 'src/guard.ts merge=ours\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'guard is a render']);

    const withLine = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { regeneratedPaths: ['^src/guard\\.ts$'] }),
    });
    expect(withLine.problems).toEqual([]);
    expect(merge).toBeTruthy();
  });

  it('ignores every path under an ignored prefix', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: false });

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [], { ignorePathPrefixes: ['src/'] }),
    });

    expect(problems).toEqual([]);
  });

  it('names a merge that kept the other side of a file one side had fixed', () => {
    const dir = repo();
    const merge = revertMerge(dir, { keepFix: false });

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems.join('\n')).toContain(merge.slice(0, 12));
    expect(problems.join('\n')).toContain('src/guard.ts');
    expect(problems.join('\n')).toContain('kept its own copy');
  });

  it('accepts the same merge when its allowedDrops entry names the path, and does not call it stale', () => {
    const dir = repo();
    const merge = revertMerge(dir, { keepFix: false });

    const { problems } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: config(dir, [
        { merge, paths: ['src/guard.ts'], reason: 'probe: the resolution is the intended one' },
      ]),
    });

    expect(problems).toEqual([]);
  });

  it('stays quiet when a merge keeps the other side\u2019s file and adds a resolution edit on top', () => {
    const dir = repo();
    const merge = resolutionEditMerge(dir);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(merge).toBeTruthy();
    expect(problems).toEqual([]);
  });

  it('names a merge that keeps the other side\u2019s file but drops a line it added', () => {
    const dir = repo();
    const merge = droppedLineMerge(dir);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems.join('\n')).toContain(merge.slice(0, 12));
    expect(problems.join('\n')).toContain('src/guard.ts');
    expect(problems.join('\n')).toContain('kept its own copy');
  });

  it('stays quiet when the merge carries the fixed copy', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: true });

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems).toEqual([]);
  });

  it('names an unauditable ref instead of reporting a clean pass over zero merges', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: true });

    const { problems, notes } = analyzeMergeIntegrity({ root: dir, ref: 'no-such-ref', config: config(dir) });

    expect(problems).toEqual([]);
    expect(notes.join('\n')).toContain('no-such-ref');
    expect(notes.join('\n')).toContain('no merge could be audited');
  });

  it('sees a reverted fix in a path whose name is not ASCII', () => {
    const dir = repo();
    const file = 'src/gärd.ts';
    write(dir, file, 'export const guard = 1;\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);
    git(dir, ['checkout', '-qb', 'fix']);
    write(dir, file, 'export const guard = 1;\nexport const fixed = true;\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'land the fix']);
    git(dir, ['checkout', '-q', 'main']);
    write(dir, 'src/other.ts', 'export const other = 1;\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'unrelated work on main']);
    git(dir, ['checkout', '-q', 'fix']);
    git(dir, ['merge', '-q', '--no-commit', '--no-ff', 'main']);
    git(dir, ['checkout', 'main', '--', file]);
    git(dir, ['commit', '-qm', 'merge main']);
    const merge = git(dir, ['rev-parse', 'HEAD']);

    const { problems } = analyzeMergeIntegrity({ root: dir, ref: 'HEAD', config: config(dir) });

    expect(problems.join('\n')).toContain(merge.slice(0, 12));
    expect(problems.join('\n')).toContain(file);
  });

  it('does not call an allowedDrops entry stale when the audited ref predates the cutoff', () => {
    const dir = repo();
    const merge = revertMerge(dir, { keepFix: true });
    const older = git(dir, ['rev-parse', 'HEAD^1']);
    write(dir, 'src/later.ts', 'export const later = 1;\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'after the merge']);
    const tip = git(dir, ['rev-parse', 'HEAD']);

    const { problems, notes } = analyzeMergeIntegrity({
      root: dir,
      ref: older,
      config: { ...config(dir), cutoff: tip, allowedDrops: [{ merge, paths: ['src/guard.ts'], reason: 'probe' }] },
    });

    expect(problems).toEqual([]);
    expect(notes.join('\n')).toContain('ancestor');
  });

  it('fails a full clone whose configured cutoff does not resolve instead of skipping to a pass', () => {
    const dir = repo();
    revertMerge(dir, { keepFix: true });

    const { problems, notes } = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      config: { ...config(dir), cutoff: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' },
    });

    expect(git(dir, ['rev-parse', '--is-shallow-repository'])).toBe('false');
    expect(problems.join('\n')).toContain('deadbeefdead');
    expect(problems.join('\n')).toContain('scripts/merge-integrity.json');
    expect(notes.join('\n')).not.toContain('SKIP');
  });

  it('audits only since..ref in incremental mode without flagging older allowedDrops as stale', () => {
    const dir = repo();
    const badMerge = revertMerge(dir, { keepFix: false });
    const baseBeforeMerge = git(dir, ['rev-parse', `${badMerge}^1`]);

    // When `since` is before the bad merge, the bad merge IS caught and older allowedDrops are not flagged stale.
    const caught = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      since: baseBeforeMerge,
      config: {
        ...config(dir),
        allowedDrops: [{ merge: '1111111111111111111111111111111111111111', paths: ['src/old.ts'], reason: 'historical' }],
      },
    });
    expect(caught.problems.some((p) => p.includes(badMerge.slice(0, 12)))).toBe(true);
    expect(caught.problems.some((p) => p.includes('stale allowedDrops'))).toBe(false);

    // When `since` is HEAD itself, no new merges exist in HEAD..HEAD, so it passes cleanly.
    const clean = analyzeMergeIntegrity({
      root: dir,
      ref: 'HEAD',
      since: 'HEAD',
      config: {
        ...config(dir),
        allowedDrops: [{ merge: '1111111111111111111111111111111111111111', paths: ['src/old.ts'], reason: 'historical' }],
      },
    });
    expect(clean.problems).toEqual([]);
  });
});
