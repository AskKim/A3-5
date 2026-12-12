/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of things that are easy to forget — the rare screens, dialogs and
 * error states nobody sees for months — so the owner can look at each one before a release and mark
 * it seen. This file holds the list and the date arithmetic; the page that draws it is
 * `src/components/LostAndFoundPage.tsx`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Lost & Found (`@domain/lostAndFound.ts`).
 *
 * One list, two kinds of door:
 * - `route` / `document` — the item has a real address, so the row is a plain link.
 * - `demo` — the item is a dialog or an error state with no address, so the page renders the real
 *   component (or runs the real reader) inside a panel on the same page. `LostAndFoundDemo` is a
 *   closed union because the page switches on it; a new id fails the typecheck until the page can
 *   draw it.
 *
 * Seen dates are kept in two places and never written here: `src/domain/adminSeenLog.json` is the
 * committed log an agent edits by hand (the page only reads it), and the browser's own log is a
 * `window.localStorage` key kept by the page. `mergeLatestEntries` is the one rule for combining
 * them — the newer date wins, per item — so the page, the summary line and the exported block can
 * never disagree.
 *
 * This module is dependency-free and DOM-free (`@domain` rule): no routes, no React, no storage
 * calls. A route id is a plain string here; the page resolves it against `ROUTES`.
 */

/** A panel the Lost & Found page can draw in place, for an item that has no address of its own. */
export type LostAndFoundDemo =
  | 'structured-data'
  | 'first-run'
  | 'sample-strip'
  | 'crash-app'
  | 'crash-route'
  | 'wiped-storage'
  | 'restore-failure'
  | 'import-refusals'
  | 'offline';

/** How a row is opened: a route, a real document, or a panel on the page. */
export type LostAndFoundDoor =
  | { readonly kind: 'route'; readonly route: string }
  | { readonly kind: 'document'; readonly href: string }
  | { readonly kind: 'demo'; readonly demo: LostAndFoundDemo };

/** One thing the owner should lay eyes on before a release. */
export interface LostAndFoundItem {
  /** Stable id: it keys the seen log, so it must never be renamed after a date exists for it. */
  readonly id: string;
  /** Short name, as it reads in the list. */
  readonly title: string;
  /** What the thing is, in one plain sentence. */
  readonly summary: string;
  /** When a real keeper meets it — the reason it is easy to forget. */
  readonly when: string;
  /** The door: a route, a document, or a panel. */
  readonly door: LostAndFoundDoor;
}

/**
 * Every row, in the order the page draws them: the invisible states first, then the rare screens.
 *
 * The list is the deliverable, so a row is only added when its door works: a route that exists in
 * `ROUTES`, a document that ships in `dist/`, or a demo the page can render for real. The test beside
 * this file holds that line against the route directory and the page's demo union.
 */
export const LOST_AND_FOUND_ITEMS: readonly LostAndFoundItem[] = Object.freeze([
  {
    id: 'structured-data',
    title: 'Page structured data',
    summary:
      'The JSON-LD blocks the built page serves to search engines, read straight from the page that answers.',
    when: 'Only a crawler reads it; nobody opens it in a normal day.',
    door: { kind: 'demo', demo: 'structured-data' },
  },
  {
    id: 'first-run',
    title: 'First-run setup',
    summary:
      'The three steps a new install shows before any screen opens: workspace name, species, records. Open Home to see what setup ends on.',
    when: 'A new browser, or one whose data was cleared.',
    door: { kind: 'route', route: 'home' },
  },
  {
    id: 'sample-strip',
    title: 'Sample data strip',
    summary:
      'How much sample data is left, and the menu that loads or removes it. It sits on Home, above the herd.',
    when: 'Right after someone explores the sample herd.',
    door: { kind: 'route', route: 'home' },
  },
  {
    id: 'crash-app',
    title: 'Crash recovery, whole app',
    summary:
      'The screen after an unexpected render crash: reload, recover, and send a support file with the records. The Development console shows the crash log it writes.',
    when: 'A bug no one can predict, so almost never.',
    door: { kind: 'route', route: 'development' },
  },
  {
    id: 'crash-route',
    title: 'Crash recovery, one screen',
    summary:
      'The same kind of fault held inside one screen, with a way back to Settings and Home.',
    when: 'A fault inside a developer or diagnostics screen.',
    door: { kind: 'route', route: 'development' },
  },
  {
    id: 'wiped-storage',
    title: 'Browser data wiped',
    summary:
      'Shown at startup when the records are empty but the app remembers earlier use: restore, import, or start over. Recovery and backups live in Settings.',
    when: 'The browser clears site data on its own.',
    door: { kind: 'route', route: 'settings' },
  },
  {
    id: 'restore-failure',
    title: 'A restore that fails',
    summary:
      'The same recovery dialog after a restore is refused: the message names which backup could not be read. The restore buttons are in Settings.',
    when: 'A corrupt, truncated or unreadable backup.',
    door: { kind: 'route', route: 'settings' },
  },
  {
    id: 'import-refusals',
    title: 'Import refusals',
    summary:
      'The warnings the real importers write for an empty file, a chart dropped on the wrong importer, and a file they do not read.',
    when: 'A wrong file dropped on the Files hub.',
    door: { kind: 'route', route: 'importExport' },
  },
  {
    id: 'offline',
    title: 'Offline',
    summary:
      'The app\u2019s own online and offline state, and why an installed copy keeps working with the network off.',
    when: 'A phone with no signal, which is the normal day for some keepers.',
    door: { kind: 'demo', demo: 'offline' },
  },
  {
    id: 'not-found',
    title: 'The 404 page',
    summary:
      'The document an unknown address gets, answered from the cache when the device is offline.',
    when: 'A mistyped link, or an old bookmark to a screen that moved.',
    door: { kind: 'document', href: '/404.html' },
  },
  {
    id: 'files-hub',
    title: 'Files hub',
    summary:
      'Every import and export door in one place: backups, spreadsheets, Evans charts and archives.',
    when: 'Now and then, at backup time.',
    door: { kind: 'route', route: 'importExport' },
  },
  {
    id: 'backups',
    title: 'Recovery and backups',
    summary:
      'The backup and restore cards in Settings \u2014 the place a full disk tells the keeper to go.',
    when: 'Storage is full, or a restore is needed.',
    door: { kind: 'route', route: 'settings' },
  },
  {
    id: 'development',
    title: 'Development console',
    summary:
      'Diagnostics, live storage and quota numbers, crash and support logs, and the reset tools.',
    when: 'Only when something looks wrong.',
    door: { kind: 'route', route: 'development' },
  },
  {
    id: 'hider-helper',
    title: 'Hide Module Helper',
    summary:
      'The module chart and the copyable switch list: every module, what hiding it removes, and the block to paste.',
    when: 'Before a release build.',
    door: { kind: 'route', route: 'hider-helper' },
  },
  {
    id: 'prompts',
    title: 'Prompts directory',
    summary: 'The system prompts and instructions this project keeps, with their status and purpose.',
    when: 'Rarely; when a prompt changes.',
    door: { kind: 'route', route: 'prompts' },
  },
]);

/** The ids the page draws, in page order. The seen log is pruned against this list. */
export const LOST_AND_FOUND_ITEM_IDS: readonly string[] = LOST_AND_FOUND_ITEMS.map(
  (item) => item.id
);

/** How far back the summary line counts. */
export const LOST_AND_FOUND_WINDOW_DAYS = 30;

/** A verdict an agent may record in the committed log. The owner's own marks are always `ok`. */
export type LostAndFoundVerdict = 'ok' | 'stale' | 'broken';

/** One "seen on" record: who looked, when, and what they found. */
export interface LostAndFoundSeenEntry {
  /** Item id from `LOST_AND_FOUND_ITEM_IDS`. */
  readonly id: string;
  /** Calendar day, `YYYY-MM-DD`. A day is the unit, so a reload cannot invent a new record. */
  readonly seenOn: string;
  /** `owner` for the browser log, or the agent label in the committed log. */
  readonly by: string;
  /** Only the agent log carries a verdict; absent means `ok`. */
  readonly verdict?: LostAndFoundVerdict;
}

/** The committed log file's shape. `schema` exists so a future change can be told apart. */
export interface LostAndFoundSeenLog {
  readonly schema: number;
  /** The day a person last merged a browser log into the file, or `null` when none. */
  readonly updatedOn?: string | null;
  readonly entries: readonly LostAndFoundSeenEntry[];
}

/** The calendar day of an instant, as `YYYY-MM-DD`, in the reader's own time zone. */
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear().toString().padStart(4, '0');
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Days since 1970-01-01 for a `YYYY-MM-DD` day, or `null` when the text is not a real day.
 *
 * Integer arithmetic on UTC days, so a daylight-saving change in the reader's zone cannot make two
 * identical dates compare as different, and no time of day can leak into a day count.
 */
function dayNumber(iso: unknown): number | null {
  if (typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const stamp = Date.UTC(year, month - 1, day);
  const check = new Date(stamp);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1) return null;
  if (check.getUTCDate() !== day) return null;
  return Math.round(stamp / 86_400_000);
}

const VERDICTS: readonly LostAndFoundVerdict[] = ['ok', 'stale', 'broken'];

function asVerdict(value: unknown): LostAndFoundVerdict | undefined {
  return VERDICTS.find((verdict) => verdict === value);
}

/**
 * Reads one entry, or `null` when it cannot be trusted.
 *
 * Tolerant on purpose: the committed file is hand-edited, and a typo must cost that one row, not the
 * page. An id the list no longer has is dropped by `mergeLatestEntries`, not here, so this reader
 * stays a pure shape check.
 */
function readEntry(raw: unknown): LostAndFoundSeenEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.id !== 'string' || record.id.length === 0) return null;
  if (dayNumber(record.seenOn) === null) return null;
  const by = typeof record.by === 'string' && record.by.length > 0 ? record.by : 'unknown';
  const verdict = asVerdict(record.verdict);
  return verdict ? { id: record.id, seenOn: record.seenOn as string, by, verdict } : { id: record.id, seenOn: record.seenOn as string, by };
}

/**
 * Parses a log document (the committed file, or a block pasted back in).
 *
 * Accepts either the wrapped shape or a bare array of entries, because the export button copies the
 * wrapped shape and a person may paste only the array. Every bad entry is skipped, never repaired.
 */
export function parseSeenLog(raw: string): readonly LostAndFoundSeenEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Absence is the answer: text that is not JSON reads as an empty log, never as a crash.
    return [];
  }
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { entries?: unknown }).entries)
      ? (parsed as { entries: unknown[] }).entries
      : [];
  const entries: LostAndFoundSeenEntry[] = [];
  for (const candidate of list) {
    const entry = readEntry(candidate);
    if (entry) entries.push(entry);
  }
  return entries;
}

/** True when `a` is a later day than `b`. An unreadable date is never later. */
function isLater(a: LostAndFoundSeenEntry, b: LostAndFoundSeenEntry): boolean {
  const left = dayNumber(a.seenOn);
  const right = dayNumber(b.seenOn);
  if (left === null) return false;
  if (right === null) return true;
  return left > right;
}

/**
 * Combines logs into one entry per item, newest wins.
 *
 * Later arguments win a tie, so `mergeLatestEntries(repoEntries, localEntries)` lets a mark made on
 * this device stand beside an agent's mark of the same day rather than being overwritten by it. Ids
 * the list no longer carries are dropped, which is also how a renamed row is cleaned up.
 *
 * @param lists Every log to combine, weakest first
 * @returns One entry per known item id, in id order
 */
export function mergeLatestEntries(
  ...lists: readonly (readonly LostAndFoundSeenEntry[])[]
): readonly LostAndFoundSeenEntry[] {
  const known = new Set(LOST_AND_FOUND_ITEM_IDS);
  const chosen = new Map<string, LostAndFoundSeenEntry>();
  for (const list of lists) {
    for (const entry of list) {
      if (!known.has(entry.id)) continue;
      const current = chosen.get(entry.id);
      if (!current || !isLater(current, entry)) chosen.set(entry.id, entry);
    }
  }
  return [...chosen.values()].sort(
    (a, b) => LOST_AND_FOUND_ITEM_IDS.indexOf(a.id) - LOST_AND_FOUND_ITEM_IDS.indexOf(b.id)
  );
}

/**
 * How many rows were seen inside the window that ends on `today`.
 *
 * The window is inclusive of `today` and of the day `days` before it, so "30 days" covers 31 calendar
 * days — the same reading as "seen in the last 30 days" in the page copy. A date in the future (a
 * clock change, or a hand-edited file) still counts, because it is certainly not stale.
 *
 * @param entries The merged log
 * @param today The day to measure back from, `YYYY-MM-DD`
 * @param days Window length; defaults to `LOST_AND_FOUND_WINDOW_DAYS`
 * @returns Count of distinct items seen in the window
 */
export function countSeenWithinDays(
  entries: readonly LostAndFoundSeenEntry[],
  today: string,
  days: number = LOST_AND_FOUND_WINDOW_DAYS
): number {
  const end = dayNumber(today);
  if (end === null) return 0;
  let count = 0;
  for (const entry of entries) {
    const day = dayNumber(entry.seenOn);
    if (day === null) continue;
    if (day >= end - days) count += 1;
  }
  return count;
}

/**
 * The block the Export button copies: the local log in the committed file's own shape.
 *
 * `updatedOn` is today, because that is the day the person is copying it out to commit. Entries are
 * sorted by day and then id so two exports of the same log are byte-identical and a diff stays small.
 */
export function exportSeenLog(
  entries: readonly LostAndFoundSeenEntry[],
  updatedOn: string = todayIso()
): string {
  const sorted = [...entries].sort((a, b) => {
    if (a.seenOn !== b.seenOn) return a.seenOn < b.seenOn ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return JSON.stringify({ schema: 1, updatedOn, entries: sorted }, null, 2);
}
