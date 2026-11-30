/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A nudge, not a gate. The improvement log exists to explain decisions, not to
 * number every step of a refactor, so this module spots the two ways it quietly inflates — a cluster
 * of entries dated one day, and a new entry that is another slice of one already logged — and
 * `npm run verify:improvements` prints what it finds without ever failing the build. Bookkeeping is
 * not evidence of shared work: the registry part and the ledger itself are excluded, so two
 * unrelated entries no longer look like one series just because both logged their own bookkeeping.
 * PART 2 — FOR AI / DEVELOPERS: IMP-324, retuned by IMP-338. Pure by design: no `fs`, no clock
 * (`today` is passed in), no ledger writes. The append-only ledger is never rewritten here; the
 * advice is aimed at the entry that has not been written yet.
 */

import type { ImprovementEntry } from './types';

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
 * Two checks, both advisory: a day carrying more than `maxEntriesPerDay` entries, and an entry whose
 * `files` overlap an entry of the same `category` by at least `overlapThreshold` — the signature of
 * one refactor logged as several entries. `superseded` and `reverted` entries are not offered as
 * fold-in targets, since extending them would revive a decision the log already closed.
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
  const todays = dated.filter((entry) => entry.decidedOn === options.today);

  if (todays.length === 0) {
    return { today: options.today, todayCount: 0, warnings: [], omitted: 0 };
  }

  const all: GranularityWarning[] = [];

  if (todays.length > maxEntriesPerDay) {
    const newest = todays[todays.length - 1];
    all.push({
      entryId: newest.id,
      title: newest.title,
      issue: `${todays.length} entries are dated ${options.today}; log one entry per outcome (or one session entry for the small fixes) rather than one per step.`,
    });
  }

  const foldInTargets = dated.filter(
    (entry) => entry.status !== 'superseded' && entry.status !== 'reverted'
  );

  for (const entry of todays) {
    let best: { other: ImprovementEntry; ratio: number } | null = null;
    for (const other of foldInTargets) {
      // Only a strictly older entry is a fold-in target: the newer one is the entry to change.
      if (entryOrder(other, entry) >= 0 || other.category !== entry.category) continue;
      if (sharedWorkingFiles(entry.files, other.files).length < minSharedFiles) continue;
      const ratio = fileOverlapRatio(entry.files, other.files);
      if (ratio < overlapThreshold) continue;
      if (!best || ratio > best.ratio) best = { other, ratio };
    }
    if (!best) continue;

    all.push({
      entryId: entry.id,
      title: entry.title,
      issue: `shares ${Math.round(best.ratio * 100)}% of its files with ${best.other.id} (${best.other.category}) — same series, so extend that entry instead of taking a new id.`,
    });
  }

  return {
    today: options.today,
    todayCount: todays.length,
    warnings: all.slice(0, maxWarnings),
    omitted: Math.max(0, all.length - maxWarnings),
  };
}
