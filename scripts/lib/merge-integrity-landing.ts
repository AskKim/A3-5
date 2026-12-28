/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A landing merge can record `main` as a parent and still keep the branch's own
 * old tree, which silently deletes files main had or restores an older copy of a file. This check
 * looks only at the landing merge commit and its two parents. It is fast enough to run on every
 * landing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cheap landing-merge integrity check (`npm run verify:landing-merge`).
 *
 * This proves the same fact as the history scan in `scripts/lib/merge-integrity.ts`, on the landing
 * merge itself instead of every merge since a cutoff:
 *   - a path the merge deletes is a drop when both parents had it, or when one parent added it after
 *     the merge base (the other parent never had it and the base did not either);
 *   - a path changed on exactly one side since the merge base and still present on that side must
 *     carry every line that side added; a merge that kept the older copy (or dropped a line) fails.
 *
 * Only the landing merge and its two parents are read, plus the merge base needed to tell an older
 * copy from a newer one. No `rev-list` walk over history runs here. `scripts/verify-merge-integrity.ts`
 * stays available as the deep audit over all merges since `cutoff`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './processCommand';

export interface LandingMergeConfig {
  mustExist: string[];
  ignorePathPrefixes?: string[];
  regeneratedPaths?: string[];
  allowedDrops: Array<{ merge: string; paths: string[]; reason: string }>;
}

export interface LandingMergeOutcome {
  problems: string[];
  notes: string[];
}

export interface AnalyzeLandingMergeOptions {
  root: string;
  /** Commit to read. Defaults to HEAD. */
  ref?: string;
  config: LandingMergeConfig;
}

let activeRoot = process.cwd();

function git(argv: string[], input?: string): { ok: boolean; out: string } {
  const result = spawnSync('git', argv, {
    cwd: activeRoot,
    encoding: 'utf8',
    input,
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  return {
    ok: (result.status ?? 1) === 0,
    out: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(),
  };
}

function gitStdout(argv: string[]): string {
  const result = spawnSync('git', argv, {
    cwd: activeRoot,
    encoding: 'utf8',
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  return result.status === 0 ? (result.stdout ?? '') : '';
}

function parentsOf(commit: string): string[] {
  return gitStdout(['rev-list', '--parents', '-n', '1', commit])
    .trim()
    .split(/\s+/)
    .slice(1)
    .filter(Boolean);
}

/** Paths a commit has that `other` does not, as reported by a deletion diff. */
function deletedPaths(commit: string, other: string): string[] {
  const result = spawnSync('git', ['diff', '--name-only', '--diff-filter=D', '-z', other, commit], {
    cwd: activeRoot,
    encoding: 'utf8',
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  if ((result.status ?? 1) !== 0) return [];
  return (result.stdout ?? '').split('\0').filter(Boolean);
}

/** Which of `paths` exist in `commit`, asked in one `git cat-file --batch-check`. */
function presentPaths(commit: string, paths: string[]): Set<string> {
  const present = new Set<string>();
  if (paths.length === 0) return present;
  const result = spawnSync('git', ['cat-file', '--batch-check'], {
    cwd: activeRoot,
    encoding: 'utf8',
    input: `${paths.map((rel) => `${commit}:${rel}`).join('\n')}\n`,
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  const lines = (result.stdout ?? '').split('\n');
  paths.forEach((rel, index) => {
    const line = lines[index] ?? '';
    if (line && !line.endsWith(' missing')) present.add(rel);
  });
  return present;
}

function subject(commit: string): string {
  return git(['log', '-1', '--format=%s', commit]).out;
}

/** Paths `.gitattributes` marks `merge=ours`: the branch copy is the intended result by definition. */
function oursMergedPaths(): Set<string> {
  const names = new Set<string>();
  const file = path.join(activeRoot, '.gitattributes');
  if (!fs.existsSync(file)) return names;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const [name, ...rest] = line.trim().split(/\s+/);
    if (name && !name.startsWith('#') && rest.includes('merge=ours')) names.add(name);
  }
  return names;
}

function changedOnSide(base: string | null, side: string): Set<string> {
  if (base === null) {
    // Unrelated histories have no fork point: every path on the side counts as changed.
    return new Set(gitStdout(['ls-tree', '-r', '--name-only', '-z', side]).split('\0').filter(Boolean));
  }
  return new Set(
    gitStdout(['diff', '--name-only', '--no-renames', '-z', base, side]).split('\0').filter(Boolean)
  );
}

function fileLines(commit: string, rel: string): string[] | null {
  const result = spawnSync('git', ['show', `${commit}:${rel}`], {
    cwd: activeRoot,
    encoding: 'utf8',
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  return (result.status ?? 1) === 0 ? (result.stdout ?? '').split('\n') : null;
}

function lineCounts(lines: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const line of lines) counts.set(line, (counts.get(line) ?? 0) + 1);
  return counts;
}

/** True when `merge` still carries every line `side` added to `rel` since the fork. */
function sideChangeCarried(
  merge: string,
  side: string,
  base: string | null,
  rel: string
): boolean {
  const sideLines = fileLines(side, rel);
  if (sideLines === null) return true;
  const mergeLines = fileLines(merge, rel);
  if (mergeLines === null) return true; // A missing file is owned by the deletion leg.
  const baseLines = base ? fileLines(base, rel) : null;
  if (baseLines === null) return true;
  const baseCount = lineCounts(baseLines);
  const sideCount = lineCounts(sideLines);
  const mergeCount = lineCounts(mergeLines);
  for (const [line, count] of sideCount) {
    const added = count - (baseCount.get(line) ?? 0);
    if (added <= 0) continue;
    if ((mergeCount.get(line) ?? 0) < added) return false;
  }
  return true;
}

/**
 * Find the landing merge in bounded steps: the ref itself when it is a merge commit, or its first
 * parent when a single landing commit (such as the train's auto-claim commit) sits on top of it.
 * Never walks history.
 */
function findLandingMerge(ref: string): { merge: string | null; note?: string } {
  const resolved = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  if (!resolved.ok || resolved.out === '') {
    return { merge: null, note: `SKIP — ${ref} is not a commit in this clone, so no landing merge could be audited.` };
  }
  const commit = resolved.out;
  const refParents = parentsOf(commit);
  if (refParents.length === 2) return { merge: commit };
  if (refParents.length === 1) {
    const parent = refParents[0];
    if (parentsOf(parent).length === 2) return { merge: parent };
  }
  return {
    merge: null,
    note: `SKIP — ${ref} is not a landing merge and has no landing merge as its first parent, so there is no merge commit and two parents to compare.`,
  };
}

export function analyzeLandingMerge(options: AnalyzeLandingMergeOptions): LandingMergeOutcome {
  activeRoot = options.root;
  const MAX_PATHS_REPORTED = 20;
  const problems: string[] = [];
  const notes: string[] = [];
  const ref = options.ref ?? 'HEAD';
  const { merge, note } = findLandingMerge(ref);
  if (merge === null) {
    if (note) notes.push(note);
    return { problems, notes };
  }

  const parents = parentsOf(merge);
  if (parents.length !== 2) {
    notes.push(`SKIP — ${merge.slice(0, 12)} has ${parents.length} parent(s), not the two of a landing merge.`);
    return { problems, notes };
  }
  const [first, second] = parents;
  const baseOut = git(['merge-base', first, second]).out.split('\n')[0] ?? '';
  const base = baseOut !== '' ? baseOut : null;
  const ignorePrefixes = options.config.ignorePathPrefixes ?? [];
  const regenerated = (options.config.regeneratedPaths ?? []).map((source) => new RegExp(source));
  const oursMerged = oursMergedPaths();
  const exempt = (rel: string): boolean =>
    ignorePrefixes.some((prefix) => rel.startsWith(prefix)) ||
    oursMerged.has(rel) ||
    regenerated.some((pattern) => pattern.test(rel));
  const excused = new Set(
    (options.config.allowedDrops.find((entry) => entry.merge === merge)?.paths ?? [])
  );

  // Deletion leg: compare the merged tree with both parents (and the fork point).
  const candidates = [
    ...new Set([...deletedPaths(merge, first), ...deletedPaths(merge, second)]),
  ].filter((rel) => !ignorePrefixes.some((prefix) => rel.startsWith(prefix)));
  const inFirst = presentPaths(first, candidates);
  const inSecond = presentPaths(second, candidates);
  const inBase = base ? presentPaths(base, candidates) : new Set<string>();
  const dropped = candidates.filter((rel) => {
    const firstHad = inFirst.has(rel);
    const secondHad = inSecond.has(rel);
    const baseHad = inBase.has(rel);
    return (firstHad && secondHad) || (!firstHad && !baseHad) || (!secondHad && !baseHad);
  });
  const unexcusedDrops = dropped.filter((rel) => !excused.has(rel));

  if (unexcusedDrops.length > 0) {
    const shown = unexcusedDrops.slice(0, MAX_PATHS_REPORTED);
    const dropSides = [...new Set(unexcusedDrops.map((rel) => (inFirst.has(rel) ? first : second)))];
    const dropSource = dropSides.length === 1 ? dropSides[0] : `${merge}^1 or ${merge}^2`;
    problems.push(
      `landing merge ${merge.slice(0, 12)} dropped ${unexcusedDrops.length} path(s) the other side still had: ` +
        `${shown.join(', ')}${unexcusedDrops.length > shown.length ? `, and ${unexcusedDrops.length - shown.length} more` : ''}\n` +
        `    ${subject(merge)}\n` +
        `    cause: the merge deleted it even though a parent still had it and neither side removed it before the fork.\n` +
        `    restore them (\`git checkout ${dropSource} -- <paths>\`) and merge again; if the deletion was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in scripts/merge-integrity.json.`
    );
  }

  // Content leg: a path changed on one side only since the fork must keep every line that side added.
  const firstChanged = changedOnSide(base, first);
  const secondChanged = changedOnSide(base, second);
  const firstOnly = [...firstChanged].filter((rel) => !secondChanged.has(rel)).filter((rel) => !exempt(rel));
  const secondOnly = [...secondChanged].filter((rel) => !firstChanged.has(rel)).filter((rel) => !exempt(rel));
  const contentDrops: Array<{ rel: string; from: string }> = [];
  const checkSide = (side: string, paths: string[]): void => {
    if (paths.length === 0) return;
    const present = presentPaths(side, paths);
    const mergedPresent = presentPaths(merge, paths);
    for (const rel of paths) {
      if (!present.has(rel) || !mergedPresent.has(rel)) continue;
      if (!sideChangeCarried(merge, side, base, rel)) contentDrops.push({ rel, from: side });
    }
  };
  checkSide(first, firstOnly);
  checkSide(second, secondOnly);
  const unexcusedContent = contentDrops.filter((drop) => !excused.has(drop.rel));

  if (unexcusedContent.length > 0) {
    const shown = unexcusedContent.slice(0, MAX_PATHS_REPORTED);
    const otherSide = [...new Set(unexcusedContent.map((drop) => drop.from))].join(' ');
    problems.push(
      `landing merge ${merge.slice(0, 12)} restored an older copy of ${unexcusedContent.length} file(s) the other side had changed: ` +
        `${shown.map((drop) => drop.rel).join(', ')}${unexcusedContent.length > shown.length ? `, and ${unexcusedContent.length - shown.length} more` : ''}\n` +
        `    ${subject(merge)}\n` +
        `    cause: the file changed on one side only, so the merge had one correct answer and kept an older copy instead.\n` +
        `    restore them (\`git checkout ${otherSide} -- <paths>\`); if the rollback was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in scripts/merge-integrity.json.`
    );
  }

  return { problems, notes };
}
