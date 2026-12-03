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
 * Four legs, configured by `scripts/merge-integrity.json`:
 *   1. every path in `mustExist` is present in the tree. Cheap, history-free, and it turns main red
 *      on the landing that drops one of them, even in a shallow CI checkout;
 *   2. no merge reachable from the checked ref but not from `cutoff` deleted a path its other side
 *      still had. A deletion is intended only when the merge base already lacked the path (one side
 *      removed it deliberately);
 *   3. no merge replaced its whole tree with one parent's while the other parent differed: the other
 *      side's edits inside files that still exist are gone, and no path vanished for leg 2 to see;
 *   4. no *normal* merge resolved a path to its merge-base blob while the other side had changed it
 *      after the fork, and left it that way at the checked ref. That is the `f437cb5d` shape: a
 *      fielded merge, not a whole-tree copy, so no file vanishes — only the other side's edits do.
 *      `allowedDrops` records every exception with the reason it was made. An entry excuses the
 *      paths it names and nothing else: a merge it covers still fails for any other path it drops,
 *      overwrites or reverts, which is how a single-path entry once hid a stale `moduleHiderIds.ts`
 *      behind a merge whose other loss was recorded.
 *
 * Legs 2–4 need real history. A shallow clone cannot answer them, so the gate prints a `SKIP` line
 * naming the shallow checkout rather than passing silently — and CI keeps leg 1, which is the leg
 * that catches the paths this guard exists for.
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
  /** The exact paths this entry excuses. Nothing else about the merge is excused. */
  paths: string[];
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

/**
 * The blob id of each of `paths` that exists in `commit`, read in one `cat-file --batch-check`.
 * Output lines answer the input lines in order but print the resolved object, not the input spec, so
 * the path has to come from the input list: matching on an echoed spec matched nothing and made the
 * three-way test below treat every deletion as a drop.
 */
function blobs(commit: string, paths: string[]): Map<string, string> {
  const found = new Map<string, string>();
  if (paths.length === 0) return found;
  const result = spawnSync('git', ['cat-file', '--batch-check'], {
    cwd: ROOT,
    encoding: 'utf8',
    input: `${paths.map((rel) => `${commit}:${rel}`).join('\n')}\n`,
    maxBuffer: 64 * 1024 * 1024,
  });
  const lines = (result.stdout ?? '').split('\n');
  paths.forEach((rel, index) => {
    const line = lines[index];
    if (!line || line.endsWith(' missing')) return;
    found.set(rel, line.split(' ')[0]);
  });
  return found;
}

/** Paths `to` changes or deletes relative to `from`, with git's raw status letter. */
function rawChanges(from: string, to: string): { path: string; status: string }[] {
  const result = spawnSync('git', ['diff', '--raw', '--no-renames', '-z', from, to], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if ((result.status ?? 1) !== 0) return [];
  const tokens = (result.stdout ?? '').split('\0');
  const changes: { path: string; status: string }[] = [];
  for (let i = 0; i + 1 < tokens.length; i += 2) {
    const meta = tokens[i];
    if (!meta.startsWith(':')) continue;
    changes.push({ path: tokens[i + 1], status: meta.slice(meta.lastIndexOf(' ') + 1) });
  }
  return changes;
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
  const allowed = new Map(config.allowedDrops.map((entry) => [entry.merge, new Set(entry.paths)]));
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
    const inFirst = blobs(first, candidates);
    const inSecond = blobs(second, candidates);
    const inBase = base ? blobs(base, candidates) : new Map<string, string>();
    const dropped = candidates.filter((rel) => {
      const firstHad = inFirst.has(rel);
      const secondHad = inSecond.has(rel);
      const baseHad = inBase.has(rel);
      // Both sides had it, or one side added it after the fork: either way the merge lost a file
      // nobody removed. A path absent from the merge base was removed on purpose by one side.
      return (firstHad && secondHad) || (!firstHad && !baseHad) || (!secondHad && !baseHad);
    });

    // Leg 4 — a normal merge can revert a file without deleting it: it resolves the path to the blob
    // it had before the fork while the other side had changed it since, so the file survives with
    // stale content and `git log` shows no deletion. A whole-tree copy is leg 3's report and already
    // names these paths, so this leg reads only merges that kept a mixed tree.
    const reverted: { path: string; side: string }[] = [];
    if (wholeCopyOf === null && base) {
      const seen = new Set<string>();
      for (const side of [second, first]) {
        const changed = rawChanges(base, side)
          .filter((change) => change.status === 'M')
          .map((change) => change.path)
          .filter((rel) => !ignorePrefixes.some((prefix) => rel.startsWith(prefix)));
        if (changed.length === 0) continue;
        const baseBlobs = blobs(base, changed);
        const mergeBlobs = blobs(merge, changed);
        const refBlobs = blobs(ref, changed);
        for (const rel of changed) {
          if (seen.has(rel)) continue;
          const atBase = baseBlobs.get(rel);
          // Still unrepaired: a path a later commit restored does not need an entry.
          if (atBase === undefined || mergeBlobs.get(rel) !== atBase) continue;
          if (refBlobs.get(rel) !== atBase) continue;
          seen.add(rel);
          reverted.push({ path: rel, side });
        }
      }
    }

    if (dropped.length === 0 && wholeCopyOf === null && reverted.length === 0) continue;

    // An entry excuses the paths it names, never the merge: every other drop, overwrite or revert in
    // the same merge still fails, so one recorded loss cannot cover a second one it did not mention.
    const excused = allowed.get(merge) ?? new Set<string>();
    if (allowed.has(merge) && (dropped.length > 0 || wholeCopyOf !== null || reverted.length > 0)) {
      usedAllowed.add(merge);
    }
    const unexcusedDrops = dropped.filter((rel) => !excused.has(rel));
    const unexcusedReverts = reverted.filter((entry) => !excused.has(entry.path));

    // Only the overwrites nothing has repaired yet are live losses; a path a later commit restored
    // does not need an entry. This is what keeps a merge's entry to the paths still at risk.
    let unexcusedOverwrites: string[] = [];
    let otherSide = '';
    if (wholeCopyOf !== null) {
      const kept = wholeCopyOf === first ? second : first;
      otherSide = kept;
      unexcusedOverwrites = git(['diff', '--name-only', '--diff-filter=M', kept, merge])
        .out.split('\n')
        .filter((rel) => rel && !ignorePrefixes.some((prefix) => rel.startsWith(prefix)))
        .filter((rel) => {
          if (excused.has(rel)) return false;
          const merged = git(['rev-parse', '--verify', '--quiet', `${merge}:${rel}`]).out;
          const current = git(['rev-parse', '--verify', '--quiet', `${ref}:${rel}`]).out;
          return merged !== '' && merged === current;
        });
    }
    if (
      unexcusedDrops.length === 0 &&
      unexcusedOverwrites.length === 0 &&
      unexcusedReverts.length === 0
    ) {
      continue;
    }

    const named = excused.size > 0 ? ` (its allowedDrops entry names only ${[...excused].join(', ')})` : '';

    if (unexcusedOverwrites.length > 0) {
      const listed = unexcusedOverwrites.slice(0, MAX_PATHS_REPORTED);
      problems.push(
        `merge ${merge.slice(0, 12)} replaced its whole tree with ${wholeCopyOf === first ? 'its first' : 'its second'} parent\u2019s, ` +
          `discarding ${unexcusedOverwrites.length} file(s) the other side had changed: ` +
          `${listed.join(', ')}${unexcusedOverwrites.length > listed.length ? `, and ${unexcusedOverwrites.length - listed.length} more` : ''}${named}\n` +
          `    ${subject(merge)}\n` +
          `    cause: a whole-tree copy keeps every path that still exists, so only the edits inside them are lost \u2014 a file that lost its content does not vanish from \`git log\`.\n` +
          `    restore them (\`git checkout ${otherSide} -- <paths>\`) and merge ${ref} again; if the loss was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in ${CONFIG_PATH}.`
      );
    }

    if (unexcusedDrops.length > 0) {
      const cause =
        tree === firstTree && firstTree !== secondTree
          ? 'the merge keeps its first parent\u2019s tree exactly while recording the other parent, the shape `git merge -s ours` (or resolving every path to one side) leaves. Nothing from the other side was integrated.'
          : tree === secondTree && firstTree !== secondTree
            ? 'the merge keeps its second parent\u2019s tree exactly while recording the first, so the branch\u2019s own work was discarded.'
            : 'the conflict resolution deleted them even though neither side had removed them.';
      const shown = unexcusedDrops.slice(0, MAX_PATHS_REPORTED);
      problems.push(
        `merge ${merge.slice(0, 12)} dropped ${unexcusedDrops.length} path(s) the other side still had: ` +
          `${shown.join(', ')}${unexcusedDrops.length > shown.length ? `, and ${unexcusedDrops.length - shown.length} more` : ''}${named}\n` +
          `    ${subject(merge)}\n` +
          `    cause: ${cause}\n` +
          `    restore them (\`git checkout ${merge}^2 -- <paths>\`) and merge ${ref} again; if the deletion was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in ${CONFIG_PATH}.`
      );
    }

    if (unexcusedReverts.length > 0) {
      const sides = new Set(unexcusedReverts.map((entry) => entry.side));
      const side = unexcusedReverts[0].side;
      const sideLabel =
        sides.size === 1
          ? `its ${side === second ? 'second' : 'first'} parent (${side.slice(0, 12)})`
          : 'a parent';
      const shown = unexcusedReverts.map((entry) => entry.path).slice(0, MAX_PATHS_REPORTED);
      problems.push(
        `merge ${merge.slice(0, 12)} reverted ${unexcusedReverts.length} file(s) to their merge-base content, ` +
          `discarding what ${sideLabel} had changed: ` +
          `${shown.join(', ')}${unexcusedReverts.length > shown.length ? `, and ${unexcusedReverts.length - shown.length} more` : ''}${named}\n` +
          `    ${subject(merge)}\n` +
          `    cause: a normal fielded merge resolved these paths to the content they had before the fork while the other side had changed them, so the file is still there with stale content and \`git log\` shows no deletion \u2014 only the other side\u2019s edits are gone.\n` +
          `    restore them (\`git checkout ${side} -- <paths>\`) and merge ${ref} again; if the revert was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in ${CONFIG_PATH}.`
      );
    }
  }

  for (const entry of config.allowedDrops) {
    if (usedAllowed.has(entry.merge)) continue;
    problems.push(
      `stale allowedDrops entry: ${entry.merge} is not a merge in the audited range that drops or overwrites anything. ` +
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
