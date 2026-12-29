/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A release note must not offer a feature this build leaves out. This file holds
 * the words a changelog uses for each switchable module, and the rule that checks the changelog
 * against the module switch — both directions, so hiding a module also has to remove its line.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Changelog-side companion to the Module Hider (`src/app/moduleChangelog.ts`). Dependency-free on
 * purpose: `scripts/changelog-modules.ts` runs it from plain Node, and the rule is tested without a
 * build or a filesystem.
 *
 * The hide switch (`MODULE_STATUS`) is a one-word edit, and the changelog is prose, so the two drifted
 * the moment `ocr-parser` was hidden: the release still described the app as a whole while its
 * document scanner was silently absent. The gate reads both sides:
 *
 *   1. no shipping subsection of the newest release may mention a hidden module's terms;
 *   2. the newest release must say, under a "Not in this release"-style heading, that each hidden
 *      module is missing — and it must name the module id in backticks, so the note is machine-
 *      checkable and can be removed again when the module returns.
 *
 * A term list is required for every hidden id. `MODULE_CHANGELOG_COPY` is partial because a term set
 * is a judgement about wording; the gate fails with the missing id rather than guessing, so hiding a
 * new module cannot pass without saying how its changelog lines read.
 */

import type { AppModuleId } from './moduleHiderIds';

/** Caps text by whole characters so an emoji or accented pair is never cut in half. */
function capTextByCodePoints(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return Array.from(text).slice(0, maxChars).join('');
}

/** The words a release note uses for one module, plus the feature name a fixer writes back. */
interface ModuleChangelogCopy {
  /** The feature as a breeder would read it, e.g. `OCR document scanning`. */
  readonly label: string;
  /** Case-insensitive phrases that mean this feature; a whole-word match counts as a mention. */
  readonly terms: readonly string[];
}

/**
 * Changelog copy for modules that may be hidden.
 *
 * Only ids that can realistically appear in a release note need an entry; a hidden id without one
 * fails `verify:changelog-modules` so the gap is named rather than guessed. Keep terms specific: a
 * generic word ("sync", "export") would fail every release that mentions its neighbours.
 */
export const MODULE_CHANGELOG_COPY: Readonly<
  Partial<Record<AppModuleId, ModuleChangelogCopy>>
> = Object.freeze({
  'ocr-parser': {
    label: 'OCR document scanning',
    terms: ['OCR', 'tesseract'],
  },
  herdboss: {
    label: 'HerdBoss import and transfer bundle',
    terms: ['HerdBoss'],
  },
  evans: {
    label: 'Evans XML import and export',
    terms: ['Evans XML', 'Evans import', 'Evans export'],
  },
  'p2p-sync': {
    label: 'Local network (P2P) sync',
    terms: ['LAN sync', 'peer-to-peer'],
  },
  'cloud-sync': {
    label: 'Cloud folder sync',
    terms: ['cloud folder', 'folder sync'],
  },
  'report-dto': {
    label: 'Normalized report DTO export',
    terms: ['report DTO'],
  },
  'binder-export': {
    label: 'Printable binder export',
    terms: ['printable binder', 'binder export'],
  },
  'pedigree-cards': {
    label: 'Shareable pedigree card & breeder showcase',
    terms: ['shareable pedigree card', 'share card', 'breeder showcase', 'for-sale catalog', 'for-sale showcase'],
  },
  'cage-cards': {
    label: 'Cage, hutch & pen cards',
    terms: ['cage card', 'hutch card', 'cage tag', 'pen tag'],
  },
  'qr-codes': {
    label: 'QR codes & scannable cards',
    terms: ['QR code', 'QR card', 'scannable QR'],
  },
  reports: {
    label: 'Reports',
    terms: ['reports'],
  },
  binder: {
    label: 'Binder',
    terms: ['binder'],
  },
  feed: {
    label: 'Feed tracking',
    terms: ['feed tracking', 'feeding'],
  },
  growth: {
    label: 'Growth & Survival Lab',
    terms: ['Growth & Survival Lab', 'growth lab', 'growth chart', 'rate of gain', 'growth curves'],
  },
  healthReference: {
    label: 'Local wiki & vet PDF library',
    terms: ['wiki', 'vet PDF', 'health reference'],
  },
  economics: {
    label: 'Economics ledger',
    terms: ['economics', 'ledger', 'profitability'],
  },
  crm: {
    label: 'Client CRM & Waitlist',
    terms: ['CRM', 'waitlist'],
  },
  journal: {
    label: 'Journal',
    terms: ['journal'],
  },
  judge: {
    label: 'Show judging & the judge notebook',
    terms: ['judge notebook', 'judging', 'judge'],
  },
  shows: {
    label: 'Shows, legs & exhibitor entries',
    terms: ['show legs', 'show entries', 'show results'],
  },
  'e-legs': {
    label: 'E-Legs & the leg ledger',
    terms: ['E-Leg', 'E-Legs', 'leg ledger', 'show leg'],
  },
  calendar: {
    label: 'The calendar',
    terms: ['calendar', 'agenda'],
  },
  genetics: {
    label: 'Genetics panel',
    terms: ['genetics', 'genotype'],
  },
  'youth-4h-books': {
    label: '4-H project books',
    terms: ['4-H project book', '4-H book', '4-H'],
  },
  'youth-ffa-books': {
    label: 'FFA project books',
    terms: ['FFA project book', 'FFA book', 'FFA'],
  },
  wool: {
    label: 'Wool & fiber harvests and IAGARB scoring',
    terms: ['Wool / Fiber', 'Wool & Fiber', 'wool harvest', 'IAGARB', 'fiber harvest'],
  },
  'storage-forecast': {
    label: 'Storage Forecast',
    terms: ['Storage Forecast', 'fill up around', 'fill-up estimate'],
  },
  'rescue-bundle': {
    label: 'Rescue Bundle',
    terms: ['Rescue Bundle', 'Download Rescue Bundle', 'MANIFEST.txt'],
  },
  'withdrawal-poster': {
    label: 'Withdrawal Hold Poster',
    terms: ['Withdrawal Hold Board', 'Print Hold Board', 'CLEAR DATE MISSING — HOLD'],
  },
  cages: {
    label: 'Cages, pens & the facility board',
    terms: ['Cages & Pens', 'Cage Walkthrough', 'Cage / Pen Location', 'Cage Move', 'facility board'],
  },
  'scoped-cache-reset': {
    label: 'Scoped Cache Reset',
    terms: ['Scoped Cache Reset', 'Clear App Shell Cache', 'scoped cache reset'],
  },
  'vet-visit-packet': {
    label: 'Veterinary Visit Packet',
    terms: ['Vet Visit Packet', 'veterinary visit packet', 'vet visit packet'],
  },
  'linebreeding-map': {
    label: 'Linebreeding Map',
    terms: ['Linebreeding Map', 'linebreeding map', 'shared ancestor map'],
  },
  descendants: {
    label: 'Descendants',
    terms: ['Descendant Poster'],
  },
  ownership: {
    label: 'Ownership',
    terms: ['Co-Ownership', 'co-owned', 'stud service'],
  },
  // The Admin cluster. Hiding `admin` takes these four with it (`MODULE_OWNERS`), so each needs its
  // own words: a bare `workflow` would fire on every release note about CI, and `admin` alone would
  // miss the Prompts Directory line.
  admin: {
    label: 'Admin tools',
    terms: ['Admin tools', 'Admin page', 'Admin room'],
  },
  prompts: {
    label: 'Prompts Directory',
    terms: ['Prompts Directory', 'prompts directory'],
  },
  suggestions: {
    label: 'Suggestion Backlog',
    terms: ['Suggestion Backlog', 'suggestion backlog'],
  },
  'hider-helper': {
    label: 'Hide Module Helper',
    terms: ['Hide Module Helper', 'module hider'],
  },
  workflows: {
    label: 'Admin workflows',
    terms: ['Admin workflows', 'workflow list'],
  },
  documentation: {
    label: 'Documentation & Species Guides',
    terms: ['Documentation & Species Guides', 'species guides', 'Help Guides'],
  },
  'read-only-safe-mode': {
    label: 'Read-Only Safe Mode',
    terms: ['Read-Only Safe Mode', 'safe mode'],
  },
});

/** One hidden module as the rule needs it, with its copy already resolved. */
export interface HiddenModuleChangelogEntry {
  readonly id: string;
  readonly label: string;
  readonly terms: readonly string[];
}

/** One changelog line that advertises a hidden module. */
interface ChangelogAdvert {
  readonly moduleId: string;
  /** 1-based line number in the analyzed text. */
  readonly lineNumber: number;
  /** The line, trimmed and shortened for a gate message. */
  readonly line: string;
}

/** What the rule found in one changelog text. */
interface ChangelogAnalysis {
  /** Shipping-section lines that mention a hidden module. */
  readonly advertised: readonly ChangelogAdvert[];
  /** Hidden module ids the newest release never says are missing. */
  readonly undeclared: readonly string[];
  /** False when the newest release has no hidden-note heading at all. */
  readonly hasHiddenNoteSection: boolean;
}

/** A half-open line range to delete, `start` inclusive and `end` exclusive, both 0-based. */
interface LineRange {
  readonly start: number;
  readonly end: number;
}

const RELEASE_HEADING = /^##\s+\S/;
const SUBSECTION_HEADING = /^###\s+(.*)$/;
const BULLET = /^\s*[-*]\s+/;
const HIDDEN_NOTE_HEADING = /not in (this|the) (release|build)|hidden in this build|not included/i;

function isHiddenNoteHeading(heading: string): boolean {
  return HIDDEN_NOTE_HEADING.test(heading);
}

/** Whole-word, case-insensitive match, so `scan` does not fire on `scanner` by accident. */
function termPattern(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'i');
}

/**
 * Whether one line mentions any of these terms as a whole word.
 *
 * Exported because the Fastlane blurb is checked against the same list: two matchers would drift,
 * and a gate whose two halves disagree is worse than no gate.
 */
export function changelogLineMentionsTerms(line: string, terms: readonly string[]): boolean {
  return terms.some((term) => termPattern(term).test(line));
}

const lineMatchesTerms = changelogLineMentionsTerms;

/** Bounds of the newest release section, or `null` when the file has no `## ` heading. */
function newestReleaseBounds(lines: readonly string[]): { start: number; end: number } | null {
  const start = lines.findIndex((line) => RELEASE_HEADING.test(line));
  if (start === -1) return null;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (RELEASE_HEADING.test(lines[index])) {
      end = index;
      break;
    }
  }
  return { start, end };
}

/**
 * The whole changelog bullet a line belongs to.
 *
 * A bullet runs from its `- ` line to the next bullet, heading or blank line, because these notes
 * wrap over several lines. Removing a single wrapped line would leave an orphan sentence behind.
 */
function bulletRangeAt(lines: readonly string[], index: number, floor: number, ceiling: number): LineRange {
  let start = index;
  while (
    start > floor &&
    lines[start - 1].trim() !== '' &&
    !BULLET.test(lines[start - 1]) &&
    !SUBSECTION_HEADING.test(lines[start - 1]) &&
    !RELEASE_HEADING.test(lines[start - 1])
  ) {
    start -= 1;
  }
  let end = index + 1;
  while (
    end < ceiling &&
    lines[end].trim() !== '' &&
    !BULLET.test(lines[end]) &&
    !SUBSECTION_HEADING.test(lines[end]) &&
    !RELEASE_HEADING.test(lines[end])
  ) {
    end += 1;
  }
  return { start, end };
}

interface Subsection {
  readonly heading: string;
  readonly headingIndex: number;
  readonly end: number;
}

function subsectionsOf(lines: readonly string[], start: number, end: number): Subsection[] {
  const found: Subsection[] = [];
  for (let index = start + 1; index < end; index += 1) {
    const match = SUBSECTION_HEADING.exec(lines[index]);
    if (!match) continue;
    if (found.length > 0) {
      (found[found.length - 1] as { end: number }).end = index;
    }
    found.push({ heading: match[1].trim(), headingIndex: index, end });
  }
  return found;
}

/**
 * What the changelog gets wrong for the modules that are currently hidden.
 *
 * Reads every shipping subsection of the newest release only: history is allowed to describe a
 * feature that shipped then and is gone now.
 */
export function analyzeChangelog(
  text: string,
  hidden: readonly HiddenModuleChangelogEntry[]
): ChangelogAnalysis {
  const lines = text.split(/\r?\n/);
  const bounds = newestReleaseBounds(lines);
  const advertised: ChangelogAdvert[] = [];
  const undeclared: string[] = [];
  if (!bounds) {
    return { advertised, undeclared: hidden.map((entry) => entry.id), hasHiddenNoteSection: false };
  }

  const subsections = subsectionsOf(lines, bounds.start, bounds.end);
  const note = subsections.find((section) => isHiddenNoteHeading(section.heading));

  for (const section of subsections) {
    if (isHiddenNoteHeading(section.heading)) continue;
    for (let index = section.headingIndex + 1; index < section.end; index += 1) {
      const line = lines[index];
      if (line.trim() === '') continue;
      for (const entry of hidden) {
        if (!lineMatchesTerms(line, entry.terms)) continue;
        advertised.push({
          moduleId: entry.id,
          lineNumber: index + 1,
          line: capTextByCodePoints(line.trim(), 120),
        });
      }
    }
  }

  for (const entry of hidden) {
    const noteText = note ? lines.slice(note.headingIndex + 1, note.end).join('\n') : '';
    if (!noteText.includes('`' + entry.id + '`')) undeclared.push(entry.id);
  }

  return { advertised, undeclared, hasHiddenNoteSection: note !== undefined };
}

interface ChangelogFixResult {
  /** The repaired changelog text. */
  readonly text: string;
  /** Bullets removed because they advertised a hidden module. */
  readonly removedBullets: readonly string[];
  /** Module ids whose not-in-this-release note was added. */
  readonly notedModules: readonly string[];
}

/**
 * Repairs a changelog for the current hide list.
 *
 * Removes every bullet that advertises a hidden module from the newest release, then makes sure the
 * newest release carries one id-tagged note per hidden module. Also drops a note for a module that
 * is active again, so switching a module back on cannot leave a stale "not in this build" line.
 * Idempotent: a second run makes no change.
 *
 * @param text Current `CHANGELOG.md`
 * @param hidden Modules whose status is `hidden`
 * @param known Every module with changelog copy, hidden or not — used to retire stale notes
 */
export function applyChangelogFixes(
  text: string,
  hidden: readonly HiddenModuleChangelogEntry[],
  known: readonly HiddenModuleChangelogEntry[]
): ChangelogFixResult {
  const hiddenIds = new Set(hidden.map((entry) => entry.id));
  const lines = text.split(/\r?\n/);
  const bounds = newestReleaseBounds(lines);
  if (!bounds) return { text, removedBullets: [], notedModules: [] };

  const remove = new Set<number>();
  for (const section of subsectionsOf(lines, bounds.start, bounds.end)) {
    if (isHiddenNoteHeading(section.heading)) continue;
    for (let index = section.headingIndex + 1; index < section.end; index += 1) {
      const line = lines[index];
      if (line.trim() === '') continue;
      if (!hidden.some((entry) => lineMatchesTerms(line, entry.terms))) continue;
      const range = bulletRangeAt(lines, index, section.headingIndex + 1, section.end);
      for (let cursor = range.start; cursor < range.end; cursor += 1) remove.add(cursor);
    }
  }

  const removedBullets: string[] = [];
  const stripped: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (remove.has(index)) {
      const line = lines[index].trim();
      if (line !== '') removedBullets.push(capTextByCodePoints(line, 120));
      continue;
    }
    stripped.push(lines[index]);
  }

  // Removing a bullet can leave two blank lines behind; a release note keeps one between blocks.
  const strippedBounds = newestReleaseBounds(stripped);
  if (strippedBounds) {
    for (let index = strippedBounds.end - 1; index > strippedBounds.start; index -= 1) {
      if (stripped[index].trim() === '' && stripped[index - 1].trim() === '') {
        stripped.splice(index, 1);
      }
    }
  }

  // Re-read the stripped text: line numbers moved, and the note section may still need creating.
  const current = stripped.join('\n');
  const currentLines = current.split(/\r?\n/);
  const currentBounds = newestReleaseBounds(currentLines);
  if (!currentBounds) return { text: current, removedBullets, notedModules: [] };

  let next = currentLines;
  let note = subsectionsOf(next, currentBounds.start, currentBounds.end).find((section) =>
    isHiddenNoteHeading(section.heading)
  );

  const notedModules: string[] = [];
  if (!note && hidden.length > 0) {
    let insertAt = currentBounds.start + 1;
    for (let index = currentBounds.start + 1; index < currentBounds.end; index += 1) {
      if (next[index].trim() !== '') insertAt = index + 1;
    }
    const block = ['', '### Not in this release', ...hidden.map((entry) => noteBullet(entry)), ''];
    next = [...next.slice(0, insertAt), ...block, ...next.slice(insertAt)];
    for (const entry of hidden) notedModules.push(entry.id);
    note = subsectionsOf(next, currentBounds.start, newestReleaseBounds(next)?.end ?? next.length).find(
      (section) => isHiddenNoteHeading(section.heading)
    );
  }

  if (note) {
    const body = next.slice(note.headingIndex + 1, note.end);
    const keep = (line: string): boolean => {
      const id = backtickedId(line);
      if (id === null) return true;
      return hiddenIds.has(id) || !known.some((entry) => entry.id === id);
    };
    const stale = body.some((line) => !keep(line));
    const keptBody = body.filter(keep);
    while (keptBody.length > 0 && keptBody[0].trim() === '') keptBody.shift();
    while (keptBody.length > 0 && keptBody[keptBody.length - 1].trim() === '') keptBody.pop();
    const missing = hidden.filter(
      (entry) => !keptBody.some((line) => line.includes('`' + entry.id + '`'))
    );
    if (stale || missing.length > 0) {
      const additions = missing.map((entry) => noteBullet(entry));
      for (const entry of missing) notedModules.push(entry.id);
      next = [
        ...next.slice(0, note.headingIndex + 1),
        '',
        ...keptBody,
        ...additions,
        '',
        ...next.slice(note.end),
      ];
    }
  }

  return { text: next.join('\n'), removedBullets, notedModules };
}

/** The module id a note bullet tags, or `null` when the line carries no backticked id. */
function backtickedId(line: string): string | null {
  const match = /`([a-z][a-z0-9-]*)`/.exec(line);
  return match ? match[1] : null;
}

function noteBullet(entry: HiddenModuleChangelogEntry): string {
  return `- ${entry.label} is not in this build (\`${entry.id}\` is switched off for now).`;
}
