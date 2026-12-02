/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A nudge, not a gate. The improvement log exists to explain decisions, not to
 * number every step of a refactor, so this module spots the two ways it quietly inflates — a cluster
 * of entries sharing the newest ledger day, and a new entry that is another slice of one already logged — and
 * `npm run verify:improvements` prints what it finds without ever failing the build. Bookkeeping is
 * not evidence of shared work: the registry part and the ledger itself are excluded, so two
 * unrelated entries no longer look like one series just because both logged their own bookkeeping.
 * PART 2 — FOR AI / DEVELOPERS: IMP-324, retuned by IMP-338. Pure by design: no `fs`, no clock
 * (`today` is passed in), no ledger writes. The append-only ledger is never rewritten here; the
 * advice is aimed at the entry that has not been written yet.
 */

import { DEFAULT_IMPROVEMENT_TOPIC, improvementTopicLabel } from './topics';
import type { ImprovementEntry, ImprovementTopicId } from './types';

/** One advisory note about how an entry was logged. Never a gate failure. */
export interface GranularityWarning {
  entryId: string;
  title: string;
  issue: string;
}

export interface GranularityOptions {
  /** Ledger day to report on (`YYYY-MM-DD`), normally today's UTC date. */
  today: string;
  /** Entries dated `today` above this count earn one "one outcome per entry" note. */
  maxEntriesPerDay?: number;
  /** Fraction of shared working files at which two entries count as one series. */
  overlapThreshold?: number;
  /** Shared working files two entries need before they can be called one series. */
  minSharedFiles?: number;
  /** Most warnings returned, so a busy day cannot flood the verify output. */
  maxWarnings?: number;
}

/** Advice for one ledger day: what was logged, and how much of it is probably one entry. */
export interface GranularityReport {
  today: string;
  todayCount: number;
  warnings: GranularityWarning[];
  /** Warnings found beyond `maxWarnings`; `0` when everything fit. */
  omitted: number;
}

export const GRANULARITY_DEFAULTS = {
  maxEntriesPerDay: 6,
  overlapThreshold: 0.5,
  maxWarnings: 5,
  minSharedFiles: 2,
} as const;

/**
 * Paths every entry tends to list without saying anything about its work: the registry part it was
 * written into, the generated ledger, the renders it refreshed, the manifests and the handoff state.
 *
 * They are excluded before any ratio is computed. Two unrelated legacy entries otherwise score 50%
 * on `registry-part-05.ts` plus `IMPROVEMENTS.md` alone, which is bookkeeping, not a shared series.
 */
export const IGNORED_OVERLAP_PATHS: readonly string[] = [
  'AGENTS.md',
  'GEMINI.md',
  'IMPROVEMENTS.md',
  'MODULES.md',
  'PROMPT_CHANGES.md',
  'EXTRACTION_INVENTORY.md',
  'package.json',
  'package-lock.json',
  'docs/handoff-state.json',
];

/** True for a pinned boilerplate path or anything inside the improvement registry's own bookkeeping. */
export function isIgnoredOverlapPath(filePath: string): boolean {
  const clean = filePath.trim().replace(/^\.?\//, '');
  return (
    IGNORED_OVERLAP_PATHS.includes(clean) ||
    /^src\/domain\/improvements\/(registry-part-\d+|entries\/index\.ts|entries\/README\.md|README\.md|claims\/)/.test(
      clean
    )
  );
}

/** Ledger order: by `decidedOn`, then by numeric id, so "newer" means what the ledger shows. */
function entryOrder(a: ImprovementEntry, b: ImprovementEntry): number {
  const byDate = (a.decidedOn ?? '').localeCompare(b.decidedOn ?? '');
  if (byDate !== 0) return byDate;
  return Number(a.id.replace(/\D+/g, '')) - Number(b.id.replace(/\D+/g, ''));
}

function normalizePath(filePath: string): string {
  return filePath.trim().replace(/^\.?\//, '');
}

/**
 * Where a thread of work lives on disk, most specific first.
 *
 * Order is the tie-break: an entry touching both `src/domain/improvements/` and a gate script is a
 * `ledger-registry` entry, because that is the work a reader would look for there. Bookkeeping paths
 * are already gone (`workingFiles`), so regenerating `IMPROVEMENTS.md` never classifies an entry.
 */
const TOPIC_PATH_RULES: readonly { topic: ImprovementTopicId; pattern: RegExp }[] = [
  {
    topic: 'ledger-registry',
    pattern:
      /^(?:src\/domain\/(?:improvements\/|improvementRegistry\.ts$|ledgerContract\.ts$|promptRegistry\.ts$)|scripts\/(?:regen-ledgers|verify-improvements|verify-prompts|verify-entries|registry-entries|improvement-id|prompt-registry)\b)/,
  },
  {
    topic: 'plan-protocol',
    pattern:
      /^(?:docs\/plans\/|docs\/handoff-state\.json$|scripts\/(?:verify-plans|plans-claim|handoff-sync|agent-rules)\b)/,
  },
  {
    topic: 'release-android',
    pattern:
      /^(?:android-wrapper\/|src\/domain\/upgradeGate\.ts$|public\/version\.json$|scripts\/verify-(?:versions|android)\b|\.github\/workflows\/build-android-apk)/,
  },
  {
    topic: 'build-bundle',
    pattern:
      /^(?:vite\.config\.ts$|index\.html$|scripts\/(?:chunk|verify-chunks|verify-hidden-omission|precache)\b|scripts\/chunk-budget\.json$)/,
  },
  {
    topic: 'storage-safety',
    pattern:
      /^(?:src\/engine\/storage\/|src\/storage\/|src\/features\/backup|src\/components\/.*[Ss]torage|src\/domain\/(?:schema|backup|.*[Bb]ackup).*\.ts$)/,
  },
  {
    topic: 'sync-diagnostics',
    pattern:
      /^(?:src\/domain\/syncAndExports\.ts$|src\/features\/sync|src\/components\/.*(?:Sync|Diagnostics))/,
  },
  {
    topic: 'plan-protocol',
    pattern: /^(?:prompts\/|docs\/agent\/)/,
  },
  {
    topic: 'data-import-export',
    pattern:
      /^(?:src\/domain\/.*(?:[Ii]mport|[Ee]xport)|src\/features\/.*(?:[Ii]mport|[Ee]xport)|src\/components\/.*(?:Export|Import)|(?:import|export)\/)/,
  },
  {
    topic: 'species-domain',
    pattern: /^(?:src\/domain\/(?:species|genetics|pedigree|models)\.ts$|src\/features\/species)/,
  },
  {
    topic: 'app-shell-ux',
    pattern: /^(?:src\/(?:App|main)\.tsx$|src\/components\/|src\/app\/|src\/hooks\/)/,
  },
];

/**
 * The thread an entry belongs to: its explicit `topic`, else where its working files live, else the
 * default for its category. Deterministic, so the ledger index and the advisory never disagree.
 */
export function resolveImprovementTopic(entry: ImprovementEntry): ImprovementTopicId {
  if (entry.topic) return entry.topic;

  const files = workingFiles(entry.files);
  let best: { topic: ImprovementTopicId; hits: number } | null = null;
  for (const rule of TOPIC_PATH_RULES) {
    const hits = files.filter((file) => rule.pattern.test(file)).length;
    if (hits === 0) continue;
    if (!best || hits > best.hits) best = { topic: rule.topic, hits };
  }
  return best?.topic ?? DEFAULT_IMPROVEMENT_TOPIC[entry.category];
}

/**
 * The paths an entry actually works on: its `files` plus every invariant `filePath`.
 *
 * The audit asks "is this another slice of that entry?", and two slices of one refactor often pin
 * the same invariant paths while listing slightly different `files` (a test file here, a fixture
 * there). Counting both sets is what makes the overlap answer match the invariants the gate checks.
 */
function entryPaths(entry: ImprovementEntry): string[] {
  return [...entry.files, ...entry.invariants.map((invariant) => invariant.filePath)];
}

/** Working files only: normalized, deduplicated, bookkeeping dropped. */
function workingFiles(paths: readonly string[]): string[] {
  return [...new Set(paths.map(normalizePath).filter(Boolean))].filter(
    (path) => !isIgnoredOverlapPath(path)
  );
}

/**
 * The working files two entries share, bookkeeping excluded.
 *
 * This is the part a reader is being asked to look at, so a series is only reported when at least
 * `minSharedFiles` of these line up — never on a shared ledger or registry part alone.
 */
export function sharedWorkingFiles(a: readonly string[], b: readonly string[]): string[] {
  const right = new Set(workingFiles(b));
  return workingFiles(a).filter((path) => right.has(path));
}

/**
 * Jaccard overlap of two entries' working files: shared paths over all working paths.
 *
 * Empty on either side is `0`, so a docs-only entry never looks like a slice of a code change just
 * because both lists are short.
 */
export function fileOverlapRatio(a: readonly string[], b: readonly string[]): number {
  const left = workingFiles(a);
  const right = workingFiles(b);
  if (left.length === 0 || right.length === 0) return 0;
  const shared = sharedWorkingFiles(a, b).length;
  return shared / (left.length + right.length - shared);
}

/**
 * Reports how the entries dated `today` were sliced.
 *
 * Three checks, all advisory: a day carrying more than `maxEntriesPerDay` entries; an entry whose
 * `files` overlap an entry of the same `category` by at least `overlapThreshold` — the signature of
 * one refactor logged as several entries; and a topic that already has an open entry, named so a
 * slice can extend it even when the files differ.
 *
 * The topic check is the widening: categories are seven broad areas, topics are the threads a reader
 * actually follows, and a thread that is still open is where another slice of the work belongs.
 * `superseded` and `reverted` entries are not offered as fold-in targets, since extending them would
 * revive a decision the log already closed.
 */
export function auditGranularity(
  entries: readonly ImprovementEntry[],
  options: GranularityOptions
): GranularityReport {
  const maxEntriesPerDay = options.maxEntriesPerDay ?? GRANULARITY_DEFAULTS.maxEntriesPerDay;
  const overlapThreshold = options.overlapThreshold ?? GRANULARITY_DEFAULTS.overlapThreshold;
  const maxWarnings = options.maxWarnings ?? GRANULARITY_DEFAULTS.maxWarnings;
  const minSharedFiles = options.minSharedFiles ?? GRANULARITY_DEFAULTS.minSharedFiles;

  const dated = entries
    .filter((entry) => typeof entry.decidedOn === 'string')
    .slice()
    .sort(entryOrder);
  // Audit the newest ledger day that exists. A quiet spell (no entry dated today) would otherwise
  // report nothing at all, and the day whose entries are newest is the day whose slicing is still
  // worth reviewing; the report names that day, never a fabricated one.
  const auditDay =
    dated.some((entry) => entry.decidedOn === options.today) || dated.length === 0
      ? options.today
      : (dated[dated.length - 1].decidedOn as string);
  const todays = dated.filter((entry) => entry.decidedOn === auditDay);

  if (todays.length === 0) {
    return { today: options.today, todayCount: 0, warnings: [], omitted: 0 };
  }

  const all: GranularityWarning[] = [];

  if (todays.length > maxEntriesPerDay) {
    const newest = todays[todays.length - 1];
    all.push({
      entryId: newest.id,
      title: newest.title,
      issue: `${todays.length} entries are dated ${auditDay}; log one entry per outcome (or one session entry for the small fixes) rather than one per step.`,
    });
  }

  const foldInTargets = dated.filter(
    (entry) => entry.status !== 'superseded' && entry.status !== 'reverted'
  );

  for (const entry of todays) {
    const entryTopic = resolveImprovementTopic(entry);
    let best: { other: ImprovementEntry; ratio: number } | null = null;
    let bestTopic: { other: ImprovementEntry; shared: number } | null = null;

    const entryPathsForAudit = entryPaths(entry);
    for (const other of foldInTargets) {
      // Only a strictly older entry is a fold-in target: the newer one is the entry to change.
      if (entryOrder(other, entry) >= 0) continue;
      const otherPaths = entryPaths(other);
      const shared = sharedWorkingFiles(entryPathsForAudit, otherPaths).length;
      if (shared === 0) continue;

      if (other.category === entry.category) {
        if (shared < minSharedFiles) continue;
        const ratio = fileOverlapRatio(entryPathsForAudit, otherPaths);
        if (ratio < overlapThreshold) continue;
        if (!best || ratio > best.ratio) best = { other, ratio };
        continue;
      }

      // A different category in the same topic is still one thread: a shared working file is the
      // evidence, and the category an earlier author picked is not what makes the work separate.
      if (resolveImprovementTopic(other) !== entryTopic) continue;
      if (!bestTopic || shared > bestTopic.shared) bestTopic = { other, shared };
    }

    if (best) {
      all.push({
        entryId: entry.id,
        title: entry.title,
        issue: `shares ${Math.round(best.ratio * 100)}% of its files with ${best.other.id} (${best.other.category}) — same series, so extend that entry instead of taking a new id.`,
      });
      continue;
    }

    if (!bestTopic) continue;
    all.push({
      entryId: entry.id,
      title: entry.title,
      issue: `shares ${bestTopic.shared} working file${
        bestTopic.shared === 1 ? '' : 's'
      } with ${bestTopic.other.id}, which sits in the same ${entryTopic} topic (${improvementTopicLabel(
        entryTopic
      )}) under another category — same thread, so extend that entry instead of taking a new id.`,
    });
  }

  return {
    today: auditDay,
    todayCount: todays.length,
    warnings: all.slice(0, maxWarnings),
    omitted: Math.max(0, all.length - maxWarnings),
  };
}
