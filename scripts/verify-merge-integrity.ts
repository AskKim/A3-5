/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A landing can record that it merged `main` and still keep its own tree, which
 * silently deletes every file main gained in the meantime. This gate reads the landing merges and
 * names the files that vanished, so the next update restores them instead of carrying the loss on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Merge-integrity gate (`npm run verify:merge-integrity`).
 *
 * `main` is advanced by pushing a chat branch's tip. Three landing merges on 2026-12-02 (`8956134b`,
 * `4e191c53`, `87b67eee`) recorded `origin/main` as their second parent while their tree was
 * byte-identical to the first parent: the merge integrated nothing, so every path main had added
 * since the fork disappeared from main's tree. `git log -- <path>` then hides the loss behind history
 * simplification, and the next chat's real merge applies main's deletion because neither side
 * touched the path — which is how the dev HMR stub, the deep-link notice and
 * `docs/agent/BROWSER_GATES_ROOTLESS.md` kept landing and then vanishing. Full account:
 * `docs/agent/MERGE_INTEGRITY.md`.
 *
 * Two legs, configured by `scripts/merge-integrity.json`:
 *   1. every path in `mustExist` is present in the tree. Cheap, history-free, and it turns main red
 *      on the landing that drops one of them, even in a shallow CI checkout;
 *   2. no merge reachable from the checked ref but not from `cutoff` deleted a path its other side
 *      still had. A deletion is intended only when the merge base already lacked the path (one side
 *      removed it deliberately); `allowedDrops` records the exception with the reason it was made.
 *
 * Leg 2 needs real history. A shallow clone cannot answer it, so the gate prints a `SKIP` line naming
 * the shallow checkout rather than passing silently — and CI keeps leg 1, which is the leg that
 * catches the paths this guard exists for.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CONFIG_PATH = 'scripts/merge-integrity.json';
// HEAD first: the landings a push is about to carry exist only on this branch, so auditing
// origin/main alone would check every merge except the ones being landed.
const REFS = ['HEAD', 'origin/main', 'FETCH_HEAD'];
const MAX_PATHS_REPORTED = 20;

interface AllowedDrop {
  merge: string;
  reason: string;
}

interface MergeIntegrityConfig {
  cutoff: string;
  mustExist: string[];
  /** Paths whose deletion is a lifecycle event, not a lost landing (plans die with their run). */
  ignorePathPrefixes?: string[];
  allowedDrops: AllowedDrop[];
}

function git(argv: string[], input?: string): { ok: boolean; out: string } {
  const result = spawnSync('git', argv, {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    ok: (result.status ?? 1) === 0,
    out: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(),
  };
}

/** Paths a commit has that `other` does not, as reported by a deletion diff. */
function deletedPaths(commit: string, other: string): string[] {
  const result = spawnSync('git', ['diff', '--name-only', '--diff-filter=D', '-z', other, commit], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if ((result.status ?? 1) !== 0) return [];
  return (result.stdout ?? '').split('\0').filter(Boolean);
}

/** Which of `paths` exist in `commit`, asked in one `cat-file --batch-check`. */
function presentPaths(commit: string, paths: string[]): Set<string> {
  const present = new Set<string>();
  if (paths.length === 0) return present;
  const result = spawnSync('git', ['cat-file', '--batch-check'], {
    cwd: ROOT,
    encoding: 'utf8',
    input: `${paths.map((rel) => `${commit}:${rel}`).join('\n')}\n`,
    maxBuffer: 64 * 1024 * 1024,
  });
  const prefix = `${commit}:`;
  for (const line of (result.stdout ?? '').split('\n')) {
    if (!line || line.endsWith(' missing')) continue;
    const spec = line.replace(/ [a-z]+ \d+$/, '');
    if (spec.startsWith(prefix)) present.add(spec.slice(prefix.length));
  }
  return present;
}

function subject(commit: string): string {
  return git(['log', '-1', '--format=%s', commit]).out;
}

const config = JSON.parse(
  fs.readFileSync(path.join(ROOT, CONFIG_PATH), 'utf8')
) as MergeIntegrityConfig;
const problems: string[] = [];
const notes: string[] = [];

// Leg 1 — the paths a landing has already dropped once must still be in the tree.
for (const rel of config.mustExist) {
  if (fs.existsSync(path.join(ROOT, rel))) continue;
  problems.push(
    `restored path is missing from the tree: ${rel}\n` +
      `    a landing merge dropped it again; restore it with \`git checkout <merge>^2 -- ${rel}\``
  );
}

// Leg 2 — no merge may delete a path its other side still had.
const ref = REFS.find((candidate) => git(['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`]).ok);
const shallow = git(['rev-parse', '--is-shallow-repository']).out === 'true';
if (!ref) {
  notes.push(    'SKIP — no HEAD, origin/main or FETCH_HEAD commit to read, so no merge could be audited.');
} else if (shallow) {
  notes.push(
    'SKIP — shallow clone: the merge history is not here, so leg 1 above is the whole audit in this checkout.'
  );
} else if (!git(['cat-file', '-e', `${config.cutoff}^{commit}`]).ok) {
  notes.push(
    `SKIP — cutoff ${config.cutoff.slice(0, 12)} is not in this clone, so there is no starting point to audit from.`
  );
} else {
  const merges = git(['rev-list', '--merges', ref, `^${config.cutoff}`])
    .out.split('\n')
    .filter(Boolean);
  const allowed = new Map(config.allowedDrops.map((entry) => [entry.merge, entry.reason]));
  const ignorePrefixes = config.ignorePathPrefixes ?? [];
  const usedAllowed = new Set<string>();

  for (const merge of merges) {
    const parents = git(['rev-parse', `${merge}^1`, `${merge}^2`]).out.split('\n').filter(Boolean);
    if (parents.length !== 2) continue;
    const [first, second] = parents;
    const base = git(['merge-base', first, second]).out.split('\n')[0];
    const candidates = [
      ...new Set([...deletedPaths(merge, first), ...deletedPaths(merge, second)]),
    ].filter((rel) => !ignorePrefixes.some((prefix) => rel.startsWith(prefix)));
    const tree = git(['rev-parse', `${merge}^{tree}`]).out;
    const firstTree = git(['rev-parse', `${first}^{tree}`]).out;
    const secondTree = git(['rev-parse', `${second}^{tree}`]).out;
    // A whole-tree copy discards the other side's edits inside files that still exist, which the
    // deletion scan below cannot see: without this the merge passes as long as no file vanished.
    const wholeCopyOf =
      tree === firstTree && firstTree !== secondTree
        ? first
        : tree === secondTree && firstTree !== secondTree
          ? second
          : null;
    if (candidates.length === 0 && wholeCopyOf === null) continue;

    const inFirst = presentPaths(first, candidates);
    const inSecond = presentPaths(second, candidates);
    const inBase = base ? presentPaths(base, candidates) : new Set<string>();
    const dropped = candidates.filter((rel) => {
      const firstHad = inFirst.has(rel);
      const secondHad = inSecond.has(rel);
      const baseHad = inBase.has(rel);
      // Both sides had it, or one side added it after the fork: either way the merge lost a file
      // nobody removed. A path absent from the merge base was removed on purpose by one side.
      return (firstHad && secondHad) || (!firstHad && !baseHad) || (!secondHad && !baseHad);
    });
    if (dropped.length === 0 && wholeCopyOf === null) continue;
    if (allowed.has(merge)) {
      usedAllowed.add(merge);
      continue;
    }

    if (dropped.length === 0) {
      const kept = wholeCopyOf === first ? second : first;
      const overwritten = git(['diff', '--name-only', '--diff-filter=M', kept, merge])
        .out.split('\n')
        .filter((rel) => rel && !ignorePrefixes.some((prefix) => rel.startsWith(prefix)));
      if (overwritten.length === 0) continue;
      const listed = overwritten.slice(0, MAX_PATHS_REPORTED);
      problems.push(
        `merge ${merge.slice(0, 12)} replaced its whole tree with ${wholeCopyOf === first ? 'its first' : 'its second'} parent\u2019s, ` +
          `discarding ${overwritten.length} file(s) the other side had changed: ` +
          `${listed.join(', ')}${overwritten.length > listed.length ? `, and ${overwritten.length - listed.length} more` : ''}\n` +
          `    ${subject(merge)}\n` +
          `    cause: a whole-tree copy keeps every path that still exists, so only the edits inside them are lost \u2014 a file that lost its content does not vanish from \`git log\`.\n` +
          `    restore them (\`git checkout ${wholeCopyOf} -- <paths>\`) and merge ${ref} again; if the loss was intended, list the merge in ${CONFIG_PATH} \`allowedDrops\` with the reason.`
      );
      continue;
    }

    const cause =
      tree === firstTree && firstTree !== secondTree
        ? 'the merge keeps its first parent\u2019s tree exactly while recording the other parent, the shape `git merge -s ours` (or resolving every path to one side) leaves. Nothing from the other side was integrated.'
        : tree === secondTree && firstTree !== secondTree
          ? 'the merge keeps its second parent\u2019s tree exactly while recording the first, so the branch\u2019s own work was discarded.'
          : 'the conflict resolution deleted them even though neither side had removed them.';
    const shown = dropped.slice(0, MAX_PATHS_REPORTED);
    problems.push(
      `merge ${merge.slice(0, 12)} dropped ${dropped.length} path(s) the other side still had: ` +
        `${shown.join(', ')}${dropped.length > shown.length ? `, and ${dropped.length - shown.length} more` : ''}\n` +
        `    ${subject(merge)}\n` +
        `    cause: ${cause}\n` +
        `    restore them (\`git checkout ${merge}^2 -- <paths>\`) and merge ${ref} again; if the deletion was intended, list the merge in ${CONFIG_PATH} \`allowedDrops\` with the reason.`
    );
  }

  for (const entry of config.allowedDrops) {
    if (usedAllowed.has(entry.merge)) continue;
    problems.push(
      `stale allowedDrops entry: ${entry.merge} is not a merge in the audited range that drops anything. ` +
        'Remove the entry (the list may shrink, never grow without a real drop behind it).'
    );
  }
}

for (const note of notes) process.stdout.write(`[verify:merge-integrity] ${note}\n`);
if (problems.length > 0) {
  process.stdout.write(
    `[verify:merge-integrity] FAIL — a landing lost files or edits that had already landed:\n${problems
      .map((problem) => `  - ${problem}`)
      .join('\n')}\n`
  );
  process.exit(1);
}
process.stdout.write(
  '[verify:merge-integrity] PASS — every restored path is in the tree, and no audited merge dropped a path or overwrote the other side\u2019s edits.\n'
);
