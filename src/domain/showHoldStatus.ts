/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Show-hold flags. A keeper flags that an animal is entered in a show, so the
 * Pairing Logger can show a gentle warning before breeding it. The warning never blocks a save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-108. Pure TypeScript, zero DOM/React imports, no network. Date comparisons use strict
 * `YYYY-MM-DD` UTC calendar days via `parseIsoUtcMs`. Every list, record and date input is safe:
 * bad data returns no hold and never throws. Storage is optional localStorage, injected in tests,
 * and kept outside the saved workspace schema.
 */

import { YMD_DATE, parseIsoUtcMs } from './models';

export const SHOW_HOLD_STORAGE_KEY = 'pedigree.showHolds.v1';

export interface ShowHold {
  animalId: string;
  showName: string;
  /** Plain YYYY-MM-DD show date. */
  showDateIso: string;
}

export interface ShowHoldInput {
  animalId?: unknown;
  showName?: unknown;
  showDateIso?: unknown;
}

export type ShowHoldBuildResult =
  | { ok: true; hold: ShowHold }
  | { ok: false; reason: 'blank-animal-id' | 'blank-show-name' | 'blank-show-date' | 'bad-show-date' };

export interface ActiveShowHold {
  animalId: string;
  showName: string;
  showDateIso: string;
  /** MM/DD display date, e.g. 04/12. */
  displayDate: string;
  /** Plain sentence for the Pairing Logger warning. */
  message: string;
}

export type ShowHoldStoreLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidShowDate(value: string): boolean {
  return YMD_DATE.test(value) && parseIsoUtcMs(value) !== null;
}

/** Formats a valid YYYY-MM-DD date as MM/DD; returns '' when the date is not a real day. */
export function formatShowHoldDate(showDateIso: unknown): string {
  const raw = cleanText(showDateIso);
  if (!isValidShowDate(raw)) return '';
  const [, month, day] = raw.split('-');
  return `${month}/${day}`;
}

/**
 * Builds and validates one show-hold record. Rejects a blank animal id, blank show name, blank
 * show date, or a date that is not one real `YYYY-MM-DD` calendar day.
 */
export function buildShowHold(input?: ShowHoldInput | null): ShowHoldBuildResult {
  const animalId = cleanText(input?.animalId);
  if (!animalId) return { ok: false, reason: 'blank-animal-id' };
  const showName = cleanText(input?.showName);
  if (!showName) return { ok: false, reason: 'blank-show-name' };
  const showDateIso = cleanText(input?.showDateIso);
  if (!showDateIso) return { ok: false, reason: 'blank-show-date' };
  if (!isValidShowDate(showDateIso)) return { ok: false, reason: 'bad-show-date' };
  return { ok: true, hold: { animalId, showName, showDateIso } };
}

function toActiveHold(hold: ShowHold, todayMs: number): ActiveShowHold | null {
  const showMs = parseIsoUtcMs(hold.showDateIso);
  if (showMs === null) return null;
  if (showMs < todayMs) return null;
  const displayDate = formatShowHoldDate(hold.showDateIso);
  return {
    animalId: hold.animalId,
    showName: hold.showName,
    showDateIso: hold.showDateIso,
    displayDate,
    message: `Entered in ${hold.showName} on ${displayDate} — avoid breeding until after`,
  };
}

/** Normalises any list of raw records into valid show holds, skipping bad rows. */
function sanitizeHolds(holds: unknown): ShowHold[] {
  if (!Array.isArray(holds)) return [];
  const out: ShowHold[] = [];
  for (const raw of holds) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const record = raw as Record<string, unknown>;
    const built = buildShowHold({
      animalId: record.animalId,
      showName: record.showName,
      showDateIso: record.showDateIso,
    });
    if (built.ok) out.push(built.hold);
  }
  return out;
}

/**
 * Returns the active show hold for one animal on `todayIso`, or null when there is none.
 * A hold dated before today is not active; a hold dated today is still active. When several
 * active holds exist for the animal, the earliest upcoming one wins. Missing or bad data
 * returns null and never throws.
 */
export function getActiveShowHold(
  holds: readonly ShowHold[] | null | undefined,
  animalId: unknown,
  todayIso: unknown
): ActiveShowHold | null {
  const wantedId = cleanText(animalId);
  const todayMs = parseIsoUtcMs(cleanText(todayIso));
  if (!wantedId || todayMs === null || !Array.isArray(holds)) return null;
  let best: ActiveShowHold | null = null;
  let bestMs: number | null = null;
  for (const raw of holds) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Partial<ShowHold>;
    const built = buildShowHold({
      animalId: record.animalId,
      showName: record.showName,
      showDateIso: record.showDateIso,
    });
    if (!built.ok || built.hold.animalId !== wantedId) continue;
    const active = toActiveHold(built.hold, todayMs);
    if (!active) continue;
    const showMs = parseIsoUtcMs(active.showDateIso);
    if (showMs === null) continue;
    if (bestMs === null || showMs < bestMs) {
      best = active;
      bestMs = showMs;
    }
  }
  return best;
}

/**
 * Returns the active show holds for a list of animal ids, in the order given, for the logger to
 * show. Deduplicates ids. Safe for an empty or malformed list.
 */
export function getActiveShowHolds(
  holds: readonly ShowHold[] | null | undefined,
  animalIds: readonly string[] | null | undefined,
  todayIso: unknown
): ActiveShowHold[] {
  if (!Array.isArray(holds) || !Array.isArray(animalIds)) return [];
  const seen = new Set<string>();
  const out: ActiveShowHold[] = [];
  for (const rawId of animalIds) {
    const id = cleanText(rawId);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const active = getActiveShowHold(holds, id, todayIso);
    if (active) out.push(active);
  }
  return out;
}

function resolveStorage(storage?: ShowHoldStoreLike | null): ShowHoldStoreLike | null {
  if (storage !== undefined) {
    if (
      storage !== null &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function'
    ) {
      return storage;
    }
    return null;
  }
  try {
    const g = globalThis as unknown as { localStorage?: ShowHoldStoreLike };
    return g.localStorage ?? null;
  } catch {
    // Storage blocked (private mode or sandboxed frame): treat as unavailable.
    return null;
  }
}

/** Loads saved show holds safely; returns [] on missing, corrupt or blocked storage. */
export function loadShowHolds(storage?: ShowHoldStoreLike | null): ShowHold[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(SHOW_HOLD_STORAGE_KEY);
    if (typeof raw !== 'string' || raw.trim() === '') return [];
    return sanitizeHolds(JSON.parse(raw));
  } catch {
    // Storage read failed or the saved JSON is corrupt: treat as no holds.
    return [];
  }
}

/** Persists show holds safely; returns false when storage is blocked, full or holds are invalid. */
export function saveShowHolds(
  holds: readonly ShowHold[],
  storage?: ShowHoldStoreLike | null
): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.setItem(SHOW_HOLD_STORAGE_KEY, JSON.stringify(sanitizeHolds(holds)));
    return true;
  } catch {
    // Storage write failed (quota or private mode): report not saved, never throw.
    return false;
  }
}

/**
 * Validates one hold and saves it for its animal, replacing any earlier hold for that animal.
 * Returns the saved hold or the plain reason it was rejected.
 */
export function saveShowHold(
  input?: ShowHoldInput | null,
  storage?: ShowHoldStoreLike | null
): { ok: true; hold: ShowHold } | { ok: false; reason: string } {
  const built = buildShowHold(input);
  if (!built.ok) return built;
  const existing = loadShowHolds(storage).filter((hold) => hold.animalId !== built.hold.animalId);
  const saved = saveShowHolds([...existing, built.hold], storage);
  if (!saved) return { ok: false, reason: 'show-hold-save-failed' };
  return built;
}
