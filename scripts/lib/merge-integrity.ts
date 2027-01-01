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
 * `docs/agent/rules/BROWSER_EVIDENCE.md` kept landing and then vanishing. Full account:
 * `docs/user-terms/LANDING.md`.
 *
 * Two legs, configured by `scripts/merge-integrity.json`:
 *   1. every path in `mustExist` is present in the tree. Cheap, history-free, and it turns main red
 *      on the landing that drops one of them, even in a shallow CI checkout;
 *   2. no merge reachable from the checked ref but not from `cutoff` deleted a path its other side
 *      still had, and no merge kept a copy that lost the lines one side had written. A deletion is
 *      intended only when the merge base already lacked the path (one side removed it
 *      deliberately); `allowedDrops` records the exception with the reason it was made.
 *
 *      The content leg judges a merge against both parents: a file that changed on one side only is
 *      a drop when the merge kept a copy that lacks the lines that side added. A resolution edit —
 *      keep the other side's file, add your own code on top — has all of them and passes. An exact
 *      blob comparison could not tell the two apart, and the 2026-12-13 merge of `main` into
 *      `v3-blockers` is what exposed it: re-applying a fix inside the merge commit read as a lost
 *      edit in nine files, none of which had lost anything.
 *      An entry excuses the paths it names and nothing else: a merge it covers still fails for any
 *      other path it drops or overwrites, which is how a single-path entry once hid a stale
 *      `moduleHiderIds.ts` behind a merge whose other loss was recorded.
 *
 * Leg 2 needs real history. A shallow clone cannot answer it, so the gate prints a `SKIP` line naming
 * the shallow checkout rather than passing silently — and CI keeps leg 1, which is the leg that
 * catches the paths this guard exists for.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './processCommand';

// HEAD first: the landings a push is about to carry exist only on this branch, so auditing
// origin/main alone would check every merge except the ones being landed.




interface AnalyzeMergeIntegrityOptions {
  /** Repository root the git commands run in. */
  root: string;
  /** Environment for git children; defaults to `process.env`. */
  env?: NodeJS.ProcessEnv;
  /** The commit the audit is asked about: HEAD, origin/main or a fetched tip. */
  ref?: string;
  /**
   * Optional lower-bound ref (e.g. `origin/main` inside the Merge Train). When set and an ancestor
   * of `ref`, only merges in `since..ref` are audited instead of re-scanning all history since
   * `config.cutoff`, and historical `allowedDrops` staleness checks are skipped.
   */
  since?: string;
  config: MergeIntegrityConfig;
}

interface MergeIntegrityOutcome {
  problems: string[];
  notes: string[];
}

interface AllowedDrop {
  merge: string;
  /** The exact paths this entry excuses. Nothing else about the merge is excused. */
  paths: string[];
  reason: string;
}

export interface MergeIntegrityConfig {
  cutoff: string;
  mustExist: string[];
  /** Paths whose deletion is a lifecycle event, not a lost landing (plans die with their run). */
  ignorePathPrefixes?: string[];
  /**
   * Renders and indexes a merge is expected to rebuild rather than carry verbatim. Each entry is a
   * regular-expression source matched against the full path; `merge=ours` in `.gitattributes` is read
   * separately, so naming a file there is enough to exempt it here too.
   */
  regeneratedPaths?: string[];
  allowedDrops: AllowedDrop[];
}

interface AuditContext {
  root: string;
  env: NodeJS.ProcessEnv;
}

function git(ctx: AuditContext, argv: string[], input?: string): { ok: boolean; out: string } {
  const result = spawnSync('git', argv, {
    cwd: ctx.root,
    env: ctx.env,
    encoding: 'utf8',
    input,
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  return {
    ok: (result.status ?? 1) === 0,
    // Parse stdout only: a warning on stderr must not become a path or a revision.
    out: (result.stdout ?? '').trim(),
  };
}

/** Paths a commit has that `other` does not, as reported by a deletion diff. */
function deletedPaths(ctx: AuditContext, commit: string, other: string): string[] {
  const result = spawnSync('git', ['diff', '--name-only', '--diff-filter=D', '-z', other, commit], {
    cwd: ctx.root,
    env: ctx.env,
    encoding: 'utf8',
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  });
  if ((result.status ?? 1) !== 0) return [];
  return (result.stdout ?? '').split('\0').filter(Boolean);
}

/**
 * Which of `paths` exist in `commit`, asked in one `cat-file --batch-check`.
 *
 * The output echoes the *object* — `<sha> blob <size>`, or `<spec> missing` — not the input spec, so
 * lines are matched to the inputs by position. Reading the output for the `<commit>:` prefix instead
 * matched nothing, which quietly turned every leg that asks this question into a no-op.
 */
function presentPaths(ctx: AuditContext, commit: string, paths: string[]): Set<string> {
  const present = new Set<string>();
  if (paths.length === 0) return present;
  const result = spawnSync('git', ['cat-file', '--batch-check'], {
    cwd: ctx.root,
    env: ctx.env,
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

function subject(ctx: AuditContext, commit: string): string {
  return git(ctx, ['log', '-1', '--format=%s', commit]).out;
}

/** Paths `.gitattributes` marks `merge=ours`: the branch copy is the intended result by definition. */
function oursMergedPaths(ctx: AuditContext): Set<string> {
  const names = new Set<string>();
  const file = path.join(ctx.root, '.gitattributes');
  if (!fs.existsSync(file)) return names;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const [name, ...rest] = line.trim().split(/\s+/);
    if (name && !name.startsWith('#') && rest.includes('merge=ours')) names.add(name);
  }
  return names;
}

/** Paths `.gitattributes` gives any merge driver, so a merge never lands as a textual conflict. */
function strategyPaths(ctx: AuditContext): Set<string> {
  const names = new Set<string>();
  const file = path.join(ctx.root, '.gitattributes');
  if (!fs.existsSync(file)) return names;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const [name, ...rest] = line.trim().split(/\s+/);
    if (name && !name.startsWith('#') && rest.some((attr) => attr.startsWith('merge='))) names.add(name);
  }
  return names;
}

/**
 * Every path `regeneratedPaths` exempts is a render, so `.gitattributes` has to name a merge driver for
 * it too. A landing that drops the line makes the exemption inert and the next merge conflicts on a
 * document nobody should hand-resolve: `KNOWLEDGE_BASE.md` lost its `merge=ours` line that way and
 * conflicted on every merge after it.
 */
function regeneratedWithoutStrategy(ctx: AuditContext, patterns: string[]): string[] {
  if (patterns.length === 0) return [];
  const regexes = patterns.map((source) => new RegExp(source));
  const strategised = strategyPaths(ctx);
  return git(ctx, ['ls-files', '-z'])
    .out.split('\0')
    .filter((rel) => rel !== '')
    .filter((rel) => regexes.some((pattern) => pattern.test(rel)) && !strategised.has(rel));
}

/**
 * Files that changed on exactly one side since the fork, which the merge therefore has no reason to
 * resolve: it must carry that side's blob. A file both sides touched is a real conflict and is left
 * to the person who resolved it.
 */
function unilateralChanges(
  ctx: AuditContext,
  base: string,
  first: string,
  second: string
): { firstOnly: string[]; secondOnly: string[] } {
  // `-z`: without it git C-quotes a non-ASCII path (`"src/g\303\244rd.ts"`), and every later
  // `-- <path>` or `<commit>:<path>` lookup then asks about a file that does not exist, so a reverted
  // fix in such a path was invisible to this leg.
  const namesOf = (ref: string): Set<string> =>
    new Set(git(ctx, ['diff', '--name-only', '--no-renames', '-z', base, ref]).out.split('\0').filter(Boolean));
  const firstChanged = namesOf(first);
  const secondChanged = namesOf(second);
  return {
    firstOnly: [...firstChanged].filter((rel) => !secondChanged.has(rel)),
    secondOnly: [...secondChanged].filter((rel) => !firstChanged.has(rel)),
  };
}

/** The lines of `commit`'s copy of `rel`, or null when that commit has no copy of it. */
function fileLines(ctx: AuditContext, commit: string, rel: string): string[] | null {
  const result = spawnSync('git', ['show', `${commit}:${rel}`], {
    cwd: ctx.root,
    env: ctx.env,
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

/**
 * True when `merge` still carries the change `side` made to `rel` since the fork.
 *
 * An exact blob comparison called a resolution edit a lost edit: a resolver who keeps the other
 * side's file and adds their own code on top has a copy that matches neither parent byte for byte,
 * yet nothing the other side wrote is gone. What a loss actually removes is the side's own new
 * lines, so the test asks that every line the side added since the fork is still in the merge. A
 * file the side created counts as carried while the merge has any copy of it: a missing file is a
 * path drop, and the deletion leg already names that.
 */
function sideChangeCarried(
  ctx: AuditContext,
  merge: string,
  side: string,
  base: string | null,
  rel: string
): boolean {
  const sideLines = fileLines(ctx, side, rel);
  if (sideLines === null) return true;
  const mergeLines = fileLines(ctx, merge, rel);
  if (mergeLines === null) return false;
  const baseLines = base ? fileLines(ctx, base, rel) : null;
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
 * Which of `paths` the merge does not carry from `side`.
 *
 * `git diff` has no `--pathspec-from-file` (only `commit`/`checkout`/`restore`/`add` do), and an
 * unsupported option exits non-zero with empty output — which would read as "no drops" and turn this
 * leg into a silent pass. So the paths go on the command line in chunks, and a failing `git diff`
 * throws instead of answering empty.
 */
function notCarriedFrom(ctx: AuditContext, merge: string, side: string, paths: string[]): Set<string> {
  const changed = new Set<string>();
  const CHUNK = 200;
  for (let index = 0; index < paths.length; index += CHUNK) {
    const chunk = paths.slice(index, index + CHUNK);
    const result = spawnSync(
      'git',
      ['diff', '--name-only', '--no-renames', '-z', side, merge, '--', ...chunk],
      { cwd: ctx.root, env: ctx.env, encoding: 'utf8', maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES }
    );
    if ((result.status ?? 1) !== 0) {
      throw new Error(`git diff ${side.slice(0, 7)}..${merge.slice(0, 7)} failed: ${(result.stderr ?? '').trim()}`);
    }
    for (const line of (result.stdout ?? '').split('\0')) if (line) changed.add(line);
  }
  return changed;
}

export function analyzeMergeIntegrity(
  options: AnalyzeMergeIntegrityOptions
): MergeIntegrityOutcome {
  const ctx: AuditContext = { root: options.root, env: options.env ?? process.env };
  const MAX_PATHS_REPORTED = 20;
  const problems: string[] = [];
const notes: string[] = [];

// Leg 1 — the paths a landing has already dropped once must still be in the tree.
for (const rel of options.config.mustExist) {
  if (fs.existsSync(path.join(ctx.root, rel))) continue;
  problems.push(
    `restored path is missing from the tree: ${rel}\n` +
      `    a landing merge dropped it again; find that merge with \`git log --full-history --all -- ${rel}\` and restore the file from the parent that still has it`
  );
}

// Leg 2 — no merge may delete a path its other side still had.
const ref = options.ref;
// The ref is an input now, so a typo, a pruned branch or a ref that was never fetched would leave
// `git rev-list` empty and the audit reading as a clean pass over zero merges: name it instead.
const refResolves = ref !== undefined && git(ctx, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).ok;
const shallow = git(ctx, ['rev-parse', '--is-shallow-repository']).out === 'true';
const incrementalBase =
  options.since &&
  refResolves &&
  git(ctx, ['rev-parse', '--verify', '--quiet', `${options.since}^{commit}`]).ok &&
  git(ctx, ['merge-base', '--is-ancestor', options.since, ref!]).ok
    ? options.since
    : null;
if (!ref) {
  notes.push('SKIP — no HEAD, origin/main or FETCH_HEAD commit to read, so no merge could be audited.');
} else if (!refResolves) {
  notes.push(
    `SKIP — ${ref} is not a commit in this clone, so no merge could be audited; pass a ref that resolves (HEAD, origin/main or a fetched tip).`
  );
} else if (shallow) {
  notes.push(
    'SKIP — shallow clone: the merge history is not here, so leg 1 above is the whole audit in this checkout.'
  );
} else if (!incrementalBase && !git(ctx, ['cat-file', '-e', `${options.config.cutoff}^{commit}`]).ok) {
  // The shallow branch above already took the checkout where a missing cutoff is expected, so this
  // clone is full and the commit is simply not here: the configuration is wrong, and skipping it
  // reported a green audit that never ran (observed at 3398de7b: no problems, one SKIP note, exit 0).
  problems.push(
    `configured cutoff ${options.config.cutoff.slice(0, 12)} is not a commit in this clone, so the merge audit never ran: ` +
      'fix `cutoff` in scripts/merge-integrity.json. A full clone holds every committed id; only a shallow checkout may skip leg 2, and it says so.'
  );
} else if (!incrementalBase && !git(ctx, ['merge-base', '--is-ancestor', options.config.cutoff, ref]).ok) {
  // A cutoff that is not an ancestor of the ref means the merge range cannot be read: the caller is
  // asking about a ref that predates it (or a diverged history). Reading it anyway left the range empty
  // and then called every `allowedDrops` entry stale — advice that deletes a live exemption and re-arms
  // the loss it records (observed at 21b074ae).
  notes.push(
    `SKIP — the configured cutoff ${options.config.cutoff.slice(0, 12)} is not an ancestor of ${ref}, so no merge range can be read here and no allowedDrops entry is stale.`
  );
} else {
  const lowerBound = incrementalBase ?? options.config.cutoff;
  const merges = git(ctx, ['rev-list', '--merges', ref, `^${lowerBound}`])
    .out.split('\n')
    .filter(Boolean);
  const allowed = new Map(options.config.allowedDrops.map((entry) => [entry.merge, new Set(entry.paths)]));
  const ignorePrefixes = options.config.ignorePathPrefixes ?? [];
  const regenerated = (options.config.regeneratedPaths ?? []).map((source) => new RegExp(source));
  const oursMerged = oursMergedPaths(ctx);
  const exempt = (rel: string): boolean =>
    ignorePrefixes.some((prefix) => rel.startsWith(prefix)) ||
    oursMerged.has(rel) ||
    regenerated.some((pattern) => pattern.test(rel));
  const usedAllowed = new Set<string>();

  for (const merge of merges) {
    const parents = git(ctx, ['rev-parse', `${merge}^1`, `${merge}^2`]).out.split('\n').filter(Boolean);
    if (parents.length !== 2) continue;
    const [first, second] = parents;
    const base = git(ctx, ['merge-base', first, second]).out.split('\n')[0];
    const candidates = [
      ...new Set([...deletedPaths(ctx, merge, first), ...deletedPaths(ctx, merge, second)]),
    ].filter((rel) => !ignorePrefixes.some((prefix) => rel.startsWith(prefix)));
    const tree = git(ctx, ['rev-parse', `${merge}^{tree}`]).out;
    const firstTree = git(ctx, ['rev-parse', `${first}^{tree}`]).out;
    const secondTree = git(ctx, ['rev-parse', `${second}^{tree}`]).out;
    // A whole-tree copy discards the other side's edits inside files that still exist, which the
    // deletion scan below cannot see: without this the merge passes as long as no file vanished.
    const wholeCopyOf =
      tree === firstTree && firstTree !== secondTree
        ? first
        : tree === secondTree && firstTree !== secondTree
          ? second
          : null;
    // Content drops: a file that changed on one side only, which the merge kept at the other side's
    // copy. The whole-tree check above sees this only when the merge copied *everything*, and the
    // deletion scan cannot see it at all — the file still exists, so it never appears in a delete diff
    // and `git log -- <path>` shows nothing. That is how a landed commit carried a stale copy of a file
    // its own commit had changed, and how main kept losing work nobody asked to lose.
    const unilateral = base ? unilateralChanges(ctx, base, first, second) : { firstOnly: [], secondOnly: [] };
    // Only files the side still has: a path the merged side deleted is a deletion, and leg 2 (or a
    // deliberate retirement) owns it. Treating it as a stale copy would report a restore hint that
    // deletes the file.
    const secondPresent = presentPaths(ctx, second, unilateral.secondOnly.filter((rel) => !exempt(rel)));
    const firstPresent = presentPaths(ctx, first, unilateral.firstOnly.filter((rel) => !exempt(rel)));
    const contentDrops = [
      ...[...notCarriedFrom(ctx, merge, second, [...secondPresent])].map((rel) => ({ rel, from: second })),
      ...[...notCarriedFrom(ctx, merge, first, [...firstPresent])].map((rel) => ({ rel, from: first })),
    ]
      // A copy that differs from the side's blob is only a loss when the side's own new lines are
      // gone with it. A resolution edit keeps them and adds more, so it passes here.
      .filter((drop) => !sideChangeCarried(ctx, merge, drop.from, base, drop.rel))
      .filter((drop) => {
      // Only a loss still in the tree is red: a later landing that restored the side's content has
      // already repaired it, and re-reporting repaired history buries the live loss.
      const merged = git(ctx, ['rev-parse', '--verify', '--quiet', `${merge}:${drop.rel}`]).out;
      const current = git(ctx, ['rev-parse', '--verify', '--quiet', `${ref}:${drop.rel}`]).out;
      return merged !== '' && merged === current;
    });

    if (candidates.length === 0 && wholeCopyOf === null && contentDrops.length === 0) continue;

    const inFirst = presentPaths(ctx, first, candidates);
    const inSecond = presentPaths(ctx, second, candidates);
    const inBase = base ? presentPaths(ctx, base, candidates) : new Set<string>();
    const dropped = candidates.filter((rel) => {
      const firstHad = inFirst.has(rel);
      const secondHad = inSecond.has(rel);
      const baseHad = inBase.has(rel);
      // Both sides had it, or one side added it after the fork: either way the merge lost a file
      // nobody removed. A path absent from the merge base was removed on purpose by one side.
      return (firstHad && secondHad) || (!firstHad && !baseHad) || (!secondHad && !baseHad);
    });
    // A drop that a later landing restored is history, not a live loss: reporting it forever buries
    // the ones still missing and forces an `allowedDrops` entry for a file the tree already has. Only
    // paths absent from the audited tree are red, so an entry is needed only when the deletion is
    // intended and the path is meant to stay gone.
    const stillMissing = presentPaths(ctx, ref, dropped);
    const liveDropped = dropped.filter((rel) => !stillMissing.has(rel));

    if (liveDropped.length === 0 && wholeCopyOf === null && contentDrops.length === 0) continue;

    // An entry excuses the paths it names, never the merge: every other drop or overwrite in the
    // same merge still fails, so one recorded loss cannot cover a second one it did not mention.
    const excused = allowed.get(merge) ?? new Set<string>();
    let liveOverwrites: string[] = [];
    const unexcusedDrops = liveDropped.filter((rel) => !excused.has(rel));
    const unexcusedContent = contentDrops.filter((drop) => !excused.has(drop.rel));
    const reportContentDrops = (): void => {
      if (unexcusedContent.length === 0) return;
      const live = unexcusedContent.slice(0, MAX_PATHS_REPORTED);
      const otherSide = [...new Set(unexcusedContent.map((drop) => drop.from))].join(' ');
      problems.push(
        `merge ${merge.slice(0, 12)} kept its own copy of ${unexcusedContent.length} file(s) the other side had changed: ` +
          `${live.map((drop) => drop.rel).join(', ')}${unexcusedContent.length > live.length ? `, and ${unexcusedContent.length - live.length} more` : ''}${named}\n` +
          `    ${subject(ctx, merge)}\n` +
          `    cause: the file changed on one side only, so the merge had one correct answer and kept the other side's copy instead \u2014 the file still exists, ` +
          'so nothing shows the loss in `git log -- <path>` and the next landing inherits the stale copy.\n' +
          `    restore them (\`git checkout ${otherSide} -- <paths>\`); if the rollback was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in scripts/merge-integrity.json.`
      );
    };

    // Only the overwrites nothing has repaired yet are live losses; a path a later commit restored
    // does not need an entry. This is what keeps a merge's entry to the paths still at risk.
    let unexcusedOverwrites: string[] = [];
    let otherSide = '';
    if (wholeCopyOf !== null) {
      const kept = wholeCopyOf === first ? second : first;
      otherSide = kept;
      // A whole-tree copy can only lose what the kept side changed since the merge base: a path the
      // kept side never touched cannot be missing from the merge, and an exempt render is rebuilt on
      // purpose. Without this, merging a `main` whose only new commit is a regenerated document reads
      // as a whole-tree copy that discarded the branch's own edits. `dda8b389` reverted this block by
      // merging from a base before it, which is the loss this gate exists to name.
      const keptChanged = base
        ? git(ctx, ['diff', '--name-only', '--no-renames', '-z', base, kept]).out.split('\0').filter(Boolean)
        : git(ctx, ['diff', '--name-only', '--diff-filter=M', '-z', kept, merge]).out.split('\0').filter(Boolean);
      liveOverwrites = keptChanged
        .filter((rel) => !ignorePrefixes.some((prefix) => rel.startsWith(prefix)) && !exempt(rel))
        .filter((rel) => {
          const merged = git(ctx, ['rev-parse', '--verify', '--quiet', `${merge}:${rel}`]).out;
          const current = git(ctx, ['rev-parse', '--verify', '--quiet', `${ref}:${rel}`]).out;
          const keptBlob = git(ctx, ['rev-parse', '--verify', '--quiet', `${kept}:${rel}`]).out;
          return merged !== '' && merged === current && merged !== keptBlob;
        });
      unexcusedOverwrites = liveOverwrites.filter((rel) => !excused.has(rel));
    }
    // An entry is only in use while something it could excuse is still live: a repaired drop, or a
    // whole-tree copy whose every overwritten file was restored, leaves nothing for it to excuse, and
    // the stale-entry check below should then ask for its removal.
    if (
      allowed.has(merge) &&
      (liveDropped.length > 0 || liveOverwrites.length > 0 || contentDrops.length > 0)
    ) {
      usedAllowed.add(merge);
    }
    if (unexcusedDrops.length === 0 && unexcusedOverwrites.length === 0 && unexcusedContent.length === 0) {
      continue;
    }

    const named = excused.size > 0 ? ` (its allowedDrops entry names only ${[...excused].join(', ')})` : '';

    if (unexcusedDrops.length === 0) {
      if (unexcusedOverwrites.length > 0) {
        const listed = unexcusedOverwrites.slice(0, MAX_PATHS_REPORTED);
        problems.push(
          `merge ${merge.slice(0, 12)} replaced its whole tree with ${wholeCopyOf === first ? 'its first' : 'its second'} parent\u2019s, ` +
            `discarding ${unexcusedOverwrites.length} file(s) the other side had changed: ` +
            `${listed.join(', ')}${unexcusedOverwrites.length > listed.length ? `, and ${unexcusedOverwrites.length - listed.length} more` : ''}${named}\n` +
            `    ${subject(ctx, merge)}\n` +
            `    cause: a whole-tree copy keeps every path that still exists, so only the edits inside them are lost \u2014 a file that lost its content does not vanish from \`git log\`.\n` +
            `    restore them (\`git checkout ${otherSide} -- <paths>\`) and merge ${ref} again; if the loss was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in scripts/merge-integrity.json.`
        );
      }
      reportContentDrops();
      continue;
    }

    reportContentDrops();

    const cause =
      tree === firstTree && firstTree !== secondTree
        ? 'the merge keeps its first parent\u2019s tree exactly while recording the other parent, the shape `git merge -s ours` (or resolving every path to one side) leaves. Nothing from the other side was integrated.'
        : tree === secondTree && firstTree !== secondTree
          ? 'the merge keeps its second parent\u2019s tree exactly while recording the first, so the branch\u2019s own work was discarded.'
          : 'the conflict resolution deleted them even though neither side had removed them.';
    const shown = unexcusedDrops.slice(0, MAX_PATHS_REPORTED);
    // Name the parent that actually had the paths: a drop can come from either side, and a hint
    // pinned to `^2` sends the repair at a parent that may not contain the file at all.
    const dropSides = [...new Set(unexcusedDrops.map((rel) => (inFirst.has(rel) ? first : second)))];
    const dropSource = dropSides.length === 1 ? dropSides[0] : `${merge}^1 or ${merge}^2`;
    problems.push(
      `merge ${merge.slice(0, 12)} dropped ${unexcusedDrops.length} path(s) the other side still had: ` +
        `${shown.join(', ')}${unexcusedDrops.length > shown.length ? `, and ${unexcusedDrops.length - shown.length} more` : ''}${named}\n` +
        `    ${subject(ctx, merge)}\n` +
        `    cause: ${cause}\n` +
        `    restore them (\`git checkout ${dropSource} -- <paths>\`) and merge ${ref} again; if the deletion was intended, add these exact paths to the merge\u2019s \`allowedDrops\` entry in scripts/merge-integrity.json.`
    );
  }

  const unguarded = regeneratedWithoutStrategy(ctx, options.config.regeneratedPaths ?? []);
  if (unguarded.length > 0) {
    problems.push(
      `${unguarded.length} generated path(s) have no \`merge=<driver>\` line in .gitattributes: ${unguarded.join(', ')}. ` +
        'The generated-path exemption only holds while the attribute is there; restore the line so the next merge does not conflict on a render.'
    );
  }

  if (!incrementalBase) {
    for (const entry of options.config.allowedDrops) {
      if (usedAllowed.has(entry.merge)) continue;
      problems.push(
        `stale allowedDrops entry: ${entry.merge} is not a merge in the audited range that drops or overwrites anything. ` +
          'Remove the entry (the list may shrink, never grow without a real drop behind it).'
      );
    }
  }
}

  return { problems, notes };
}
