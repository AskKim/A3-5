/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 * Remembers where the keeper was: which screen, which animal, how far down the page. It comes
 * back after a call, a camera switch or a dead battery. It forgets itself after one day, and it
 * never touches a herd record. Unfinished typing is kept by the form drafts, not by this file.
 *
 * PART 2 — FOR AI / DEVELOPERS
 * One versioned localStorage slot (`pedigree.sessionPosition`) holding the last route, animal id
 * and scroll offset, stamped when written. Anything older than 24 hours is absent, never guessed.
 * Every read and write is wrapped, so blocked storage or a full quota leaves the screen working.
 * Text drafts keep their own seven-day life in `formDrafts.ts`; the two never share a slot.
 */

import { isQuotaExceededError } from '@engine/storage/browserProbes';

interface PositionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const POSITION_KEY = 'pedigree.sessionPosition';

/** A day is long enough to cover a phone left in a truck overnight, and short enough to be stale-safe. */
export const SESSION_POSITION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface SessionPosition {
  /** Route the keeper was on, as the app names it (for example `herd`). */
  route: string;
  /** Animal the keeper had open, when the screen had one. */
  animalId?: string;
  /** How far down the page the keeper had scrolled, in whole pixels. */
  scrollTop: number;
  /** When it was written, in epoch milliseconds. */
  savedAt: number;
}

function defaultStorage(): PositionStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Blocked storage means no saved position, never a broken screen.
    return null;
  }
}

function isPosition(value: unknown): value is SessionPosition {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SessionPosition>;
  return (
    typeof candidate.route === 'string' &&
    candidate.route.trim().length > 0 &&
    typeof candidate.savedAt === 'number' &&
    Number.isFinite(candidate.savedAt) &&
    typeof candidate.scrollTop === 'number' &&
    Number.isFinite(candidate.scrollTop) &&
    (candidate.animalId === undefined || typeof candidate.animalId === 'string')
  );
}

/** Keeps the saved position on this device; a refused write is ignored on purpose. */
export function writeSessionPosition(
  position: Omit<SessionPosition, 'savedAt'>,
  storage: PositionStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): void {
  if (!storage) return;
  if (!position.route || !position.route.trim()) return;
  try {
    const record: SessionPosition = {
      route: position.route.trim(),
      ...(position.animalId ? { animalId: position.animalId } : {}),
      scrollTop: Math.max(0, Math.round(position.scrollTop)),
      savedAt: nowMs,
    };
    storage.setItem(POSITION_KEY, JSON.stringify({ v: 1, data: record }));
  } catch (err) {
    // A full phone must not stop the keeper from leaving the page.
    if (isQuotaExceededError(err)) return;
  }
}

/** The saved position when it is younger than a day, else `null`; a stale slot is cleared. */
export function readSessionPosition(
  storage: PositionStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): SessionPosition | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(POSITION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: unknown; data?: unknown };
    if (parsed.v !== 1 || !isPosition(parsed.data)) {
      storage.removeItem(POSITION_KEY);
      return null;
    }
    if (nowMs - parsed.data.savedAt > SESSION_POSITION_MAX_AGE_MS) {
      storage.removeItem(POSITION_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    try {
      storage.removeItem(POSITION_KEY);
    } catch {
      // Blocked storage: nothing to clean up.
    }
    return null;
  }
}

/** Forgets the saved position, after the ribbon is used or dismissed. */
export function clearSessionPosition(storage: PositionStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(POSITION_KEY);
  } catch {
    // Blocked storage: the stale slot is unreadable anyway.
  }
}

export interface SessionPositionFlushOptions {
  /** Reads the current position; called only when the page is going away or going quiet. */
  read: () => Omit<SessionPosition, 'savedAt'> | null;
  storage?: PositionStorage | null;
  /** Defaults to the document; passed in tests so the listener can be driven by hand. */
  target?: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'> | null;
}

/**
 * Saves the position on `pagehide` and on `visibilitychange` to hidden, which are the two events
 * mobile Safari and Android WebView both honour. `beforeunload` is never used: phones ignore it.
 * Returns a teardown for the caller.
 */
export function registerSessionPositionFlush({
  read,
  storage = defaultStorage(),
  target = typeof document === 'undefined' ? null : document,
}: SessionPositionFlushOptions): () => void {
  if (!target) return () => undefined;

  const flush = () => {
    const position = read();
    if (position) writeSessionPosition(position, storage);
  };
  const onVisibility = () => {
    const state = (target as { visibilityState?: DocumentVisibilityState }).visibilityState;
    if (state === 'hidden') flush();
  };

  try {
    target.addEventListener('pagehide', flush);
    target.addEventListener('visibilitychange', onVisibility);
  } catch {
    // A target that refuses listeners cannot be tracked; no position is saved.
    return () => undefined;
  }

  return () => {
    try {
      target.removeEventListener('pagehide', flush);
      target.removeEventListener('visibilitychange', onVisibility);
    } catch {
      // A listener that cannot be removed is harmless; the page is going away.
    }
  };
}
