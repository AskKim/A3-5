/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds journal entries from the same calendar day in earlier years, so a
 * keeper can compare last year's lambing, feeding or health notes with today. It also keeps one
 * optional barn or weather photo per journal entry in safe storage that never crashes when blocked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript helper for WO-111 Slice A. Zero DOM/React/network imports. All date math uses
 * pure `YYYY-MM-DD` UTC calendar dates. A leap-day entry (Feb 29) matches only earlier leap years,
 * and an invalid or non-leap-year Feb 29 date returns an empty result instead of throwing. Photo
 * attachment reads and writes go through an optional injected storage adapter (or a guarded
 * `globalThis.localStorage` lookup) and every storage call sits inside try/catch. The On-This-Day
 * query never writes storage and never mutates its inputs.
 */

import type { JournalEntry } from './models';

export const JOURNAL_ON_THIS_DAY_EMPTY_MESSAGE =
  'No journal entries from this day in earlier years yet.';

export const JOURNAL_PHOTO_STORAGE_KEY_PREFIX = 'pedigree.journalPhotos.v1.';

export const JOURNAL_PHOTO_MAX_DATA_URL_LENGTH = 4_000_000;

export const JOURNAL_PHOTO_MAX_CAPTION_LENGTH = 200;

export const JOURNAL_PHOTO_MAX_FILE_NAME_LENGTH = 120;

export interface JournalPhotoAttachment {
  readonly entryId: string;
  readonly dataUrl: string;
  readonly fileName: string;
  readonly caption: string;
  readonly addedAtIso: string;
}

export interface JournalPhotoAttachmentInput {
  readonly dataUrl?: unknown;
  readonly fileName?: unknown;
  readonly caption?: unknown;
  readonly addedAtIso?: unknown;
}

export interface JournalPhotoStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface JournalOnThisDayItem {
  readonly id: string;
  readonly entryDateIso: string;
  readonly year: number;
  readonly yearsAgo: number;
  readonly title: string;
  readonly body: string;
  readonly starRating: number;
  readonly tags: readonly string[];
  readonly linkedAnimalIds: readonly string[];
  readonly photoAttachment: JournalPhotoAttachment | null;
}

export interface JournalOnThisDayGroup {
  readonly year: number;
  readonly yearsAgo: number;
  readonly label: string;
  readonly entries: readonly JournalOnThisDayItem[];
}

export interface JournalOnThisDayResult {
  readonly todayIso: string;
  readonly monthDay: string;
  readonly leapDay: boolean;
  readonly groups: readonly JournalOnThisDayGroup[];
  readonly items: readonly JournalOnThisDayItem[];
  readonly count: number;
  readonly isEmpty: boolean;
  readonly emptyMessage: string;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const WHITESPACE_RE = /\s+/g;

interface ParsedIsoDate {
  iso: string;
  year: number;
  month: number;
  day: number;
}

function getDefaultPhotoStorage(): JournalPhotoStorageLike | null {
  try {
    const g = globalThis as unknown as { localStorage?: JournalPhotoStorageLike };
    const storage = g.localStorage;
    return storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function'
      ? storage
      : null;
  } catch {
    // Storage access blocked (private mode or sandboxed frame): treat as unavailable.
    return null;
  }
}

function toPhotoStorage(
  storage?: JournalPhotoStorageLike | null
): JournalPhotoStorageLike | null {
  if (storage === undefined) return getDefaultPhotoStorage();
  if (storage === null) return null;
  if (typeof storage !== 'object') return null;
  try {
    return typeof storage.getItem === 'function' && typeof storage.setItem === 'function'
      ? storage
      : null;
  } catch {
    // Hostile or blocked storage object: treat as unavailable.
    return null;
  }
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(WHITESPACE_RE, ' ') : '';
}

/** Reads a real UTC calendar date (`YYYY-MM-DD`, optional trailing time) or returns null. */
function parseIsoDate(value: unknown): ParsedIsoDate | null {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const paddedMonth = String(month).padStart(2, '0');
  const paddedDay = String(day).padStart(2, '0');
  return {
    iso: `${match[1]}-${paddedMonth}-${paddedDay}`,
    year,
    month,
    day,
  };
}

function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value) {
    const text = cleanText(raw);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out;
}

function normalizeStarRating(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(5, Math.max(0, Math.round(value)));
}

function yearGroupLabel(yearsAgo: number): string {
  return yearsAgo === 1 ? 'Last year' : `${yearsAgo} years ago`;
}

/** Returns the storage key for one journal entry's photo attachment. */
export function getJournalPhotoStorageKey(entryId: unknown): string {
  const id = typeof entryId === 'string' ? entryId.trim() : '';
  return id ? `${JOURNAL_PHOTO_STORAGE_KEY_PREFIX}${id}` : '';
}

/**
 * Validates and normalizes one photo attachment without touching storage. Returns null when the
 * entry id or image data URL is missing or not an image data URL.
 */
export function normalizeJournalPhotoAttachment(
  entryId: unknown,
  input: JournalPhotoAttachmentInput | null | undefined
): JournalPhotoAttachment | null {
  const key = getJournalPhotoStorageKey(entryId);
  if (!key || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  const dataUrlRaw = (input as JournalPhotoAttachmentInput).dataUrl;
  if (typeof dataUrlRaw !== 'string') return null;
  const dataUrl = dataUrlRaw.trim();
  if (!/^data:image\/[a-z0-9.+-]+;/i.test(dataUrl)) return null;
  if (dataUrl.length > JOURNAL_PHOTO_MAX_DATA_URL_LENGTH) return null;
  const fileName = cleanText((input as JournalPhotoAttachmentInput).fileName).slice(
    0,
    JOURNAL_PHOTO_MAX_FILE_NAME_LENGTH
  );
  const caption = cleanText((input as JournalPhotoAttachmentInput).caption).slice(
    0,
    JOURNAL_PHOTO_MAX_CAPTION_LENGTH
  );
  const addedRaw = (input as JournalPhotoAttachmentInput).addedAtIso;
  const addedAtIso =
    typeof addedRaw === 'string' && addedRaw.trim() && !Number.isNaN(Date.parse(addedRaw))
      ? addedRaw.trim()
      : '';
  const id = typeof entryId === 'string' ? entryId.trim() : '';
  return { entryId: id, dataUrl, fileName, caption, addedAtIso };
}

/**
 * Reads one entry's photo attachment safely. Returns null on missing, corrupt, invalid or blocked
 * storage. Pass `null` to skip all storage access.
 */
export function loadJournalPhotoAttachment(
  entryId: unknown,
  storage?: JournalPhotoStorageLike | null
): JournalPhotoAttachment | null {
  const key = getJournalPhotoStorageKey(entryId);
  if (!key) return null;
  const store = toPhotoStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (typeof raw !== 'string' || raw.trim() === '') return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Corrupt JSON: treat as no photo instead of crashing the journal.
      return null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    const normalized = normalizeJournalPhotoAttachment(entryId, {
      dataUrl: record.dataUrl,
      fileName: record.fileName,
      caption: record.caption,
      addedAtIso: record.addedAtIso,
    });
    if (!normalized) return null;
    if (typeof record.entryId === 'string' && record.entryId.trim() !== normalized.entryId) {
      return null;
    }
    return normalized;
  } catch {
    // Storage read blocked or failed: treat as no photo.
    return null;
  }
}

/**
 * Saves one entry's photo attachment safely. Returns false when the attachment is invalid or when
 * storage is blocked or full. Pass `null` to skip all storage access.
 */
export function saveJournalPhotoAttachment(
  entryId: unknown,
  attachment: JournalPhotoAttachmentInput | null | undefined,
  storage?: JournalPhotoStorageLike | null
): boolean {
  const key = getJournalPhotoStorageKey(entryId);
  if (!key) return false;
  const normalized = normalizeJournalPhotoAttachment(entryId, attachment);
  if (!normalized) return false;
  const store = toPhotoStorage(storage);
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(normalized));
    return true;
  } catch {
    // Storage write blocked (quota or private mode): report not saved, never throw.
    return false;
  }
}

/**
 * Removes one entry's photo attachment safely. Returns false when storage is blocked or the write
 * fails. Pass `null` to skip all storage access.
 */
export function removeJournalPhotoAttachment(
  entryId: unknown,
  storage?: JournalPhotoStorageLike | null
): boolean {
  const key = getJournalPhotoStorageKey(entryId);
  if (!key) return false;
  const store = toPhotoStorage(storage);
  if (!store) return false;
  try {
    if (typeof store.removeItem === 'function') store.removeItem(key);
    else store.setItem(key, '');
    return true;
  } catch {
    // Storage write blocked (quota or private mode): report not removed, never throw.
    return false;
  }
}

function emptyResult(
  todayIso: string,
  monthDay: string,
  leapDay: boolean
): JournalOnThisDayResult {
  return {
    todayIso,
    monthDay,
    leapDay,
    groups: [],
    items: [],
    count: 0,
    isEmpty: true,
    emptyMessage: JOURNAL_ON_THIS_DAY_EMPTY_MESSAGE,
  };
}

interface Candidate {
  readonly item: JournalOnThisDayItem;
  readonly order: number;
}

/**
 * Finds journal entries from the same month and day in earlier years. Accepts the journal entries
 * list and a `YYYY-MM-DD` UTC date for "today". Entries from the current year, from other dates,
 * or with bad records are skipped, never thrown. Results group by year, newest past year first.
 */
export function buildJournalOnThisDay(
  entries: readonly (JournalEntry | null | undefined)[] | null | undefined,
  todayIso: string,
  photoStorage?: JournalPhotoStorageLike | null
): JournalOnThisDayResult {
  const today = parseIsoDate(todayIso);
  if (!today) return emptyResult('', '', false);
  const monthDay = `${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
  const leapDay = today.month === 2 && today.day === 29;
  if (!Array.isArray(entries) || entries.length === 0) {
    return emptyResult(today.iso, monthDay, leapDay);
  }

  const candidates: Candidate[] = [];
  for (let index = 0; index < entries.length; index++) {
    const raw = entries[index] as Partial<JournalEntry> | null | undefined;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const id = cleanText(raw.id);
    if (!id) continue;
    const entryDate = parseIsoDate(raw.entryDateIso);
    if (!entryDate) continue;
    if (entryDate.year >= today.year) continue;
    if (entryDate.month !== today.month || entryDate.day !== today.day) continue;
    const body = typeof raw.body === 'string' ? raw.body : '';
    const title = cleanText(raw.title) || 'Journal Entry';
    const photoAttachment =
      photoStorage === null ? null : loadJournalPhotoAttachment(id, photoStorage ?? undefined);
    candidates.push({
      item: {
        id,
        entryDateIso: entryDate.iso,
        year: entryDate.year,
        yearsAgo: today.year - entryDate.year,
        title,
        body,
        starRating: normalizeStarRating(raw.starRating),
        tags: cleanList(raw.tags),
        linkedAnimalIds: cleanList(raw.linkedAnimalIds),
        photoAttachment,
      },
      order: index,
    });
  }

  candidates.sort(
    (left, right) => right.item.year - left.item.year || left.order - right.order
  );

  const groups: JournalOnThisDayGroup[] = [];
  const items: JournalOnThisDayItem[] = [];
  for (const candidate of candidates) {
    const item = candidate.item;
    items.push(item);
    const last = groups[groups.length - 1];
    if (last && last.year === item.year) {
      (last.entries as JournalOnThisDayItem[]).push(item);
    } else {
      groups.push({
        year: item.year,
        yearsAgo: item.yearsAgo,
        label: yearGroupLabel(item.yearsAgo),
        entries: [item],
      });
    }
  }

  if (items.length === 0) return emptyResult(today.iso, monthDay, leapDay);

  return {
    todayIso: today.iso,
    monthDay,
    leapDay,
    groups,
    items,
    count: items.length,
    isEmpty: false,
    emptyMessage: JOURNAL_ON_THIS_DAY_EMPTY_MESSAGE,
  };
}
