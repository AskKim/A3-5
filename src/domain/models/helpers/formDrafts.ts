/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Local form-draft storage: versioned slots, expiry, listing, write, clear and sweep.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them. The storage-full handler state lives beside its readers and writers.
 */

import { isQuotaExceededError } from '@engine/storage/browserProbes';

/**
 * Form drafts: a half-typed form kept on this device so a call, dead battery or refresh does
 * not throw the entry away. One versioned, stamped localStorage slot per form key; drafts older
 * than seven days, oversized or unreadable are absent, never guessed. Cleared on save/discard.
 */
interface FormDraftStorage {
  readonly length?: number;
  key?(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const DRAFT_PREFIX = 'pedigree.formDraft.';

const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const DRAFT_MAX_BYTES = 64 * 1024;

export function defaultStorage(): FormDraftStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Blocked storage means no draft, never a broken form.
    return null;
  }
}

let formDraftStorageFullHandler: ((err: unknown | null) => void) | null = null;

/** Lets the storage layer register the shared full-storage reporter and success clearer. */
export function setFormDraftStorageFullHandler(handler: ((err: unknown | null) => void) | null): void {
  formDraftStorageFullHandler = handler;
}

/** Reads a live draft for `key`, or `null` when absent, expired or unreadable. */
export function readFormDraft<T>(
  key: string,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown; data?: unknown };
    if (parsed.v !== 1 || typeof parsed.at !== 'number' || nowMs - parsed.at > DRAFT_MAX_AGE_MS) {
      storage.removeItem(DRAFT_PREFIX + key);
      return null;
    }
    return (parsed.data ?? null) as T | null;
  } catch {
    try {
      storage.removeItem(DRAFT_PREFIX + key);
    } catch {
      // Blocked storage: nothing to clean up.
    }
    return null;
  }
}

/** Keys an animal editor draft to the dataset restore stamp, species and animal id. */
export function animalEditorDraftKey(
  restoreAtIso: string | undefined,
  speciesName: string,
  animalId: string
): string {
  return `animal-editor:${restoreAtIso?.trim() || 'initial'}|${speciesName}|${animalId}`;
}

export interface StoredFormDraft<T> {
  key: string;
  data: T;
  savedAt: number;
}

/** Lists live drafts whose key starts with `keyPrefix`, newest first; bad or expired entries are dropped. */
export function listFormDrafts<T>(
  keyPrefix: string,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): StoredFormDraft<T>[] {
  if (!storage) return [];
  const prefix = DRAFT_PREFIX + keyPrefix;
  const drafts: StoredFormDraft<T>[] = [];
  try {
    const count = typeof storage.length === 'number' ? storage.length : 0;
    const fullKeys: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const key = storage.key?.(i);
      if (key && key.startsWith(prefix)) fullKeys.push(key);
    }
    for (const fullKey of fullKeys) {
      try {
        const raw = storage.getItem(fullKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown; data?: unknown };
        if (
          parsed.v !== 1 ||
          typeof parsed.at !== 'number' ||
          nowMs - parsed.at > DRAFT_MAX_AGE_MS
        ) {
          storage.removeItem(fullKey);
          continue;
        }
        drafts.push({
          key: fullKey.slice(DRAFT_PREFIX.length),
          data: (parsed.data ?? null) as T,
          savedAt: parsed.at,
        });
      } catch {
        try {
          storage.removeItem(fullKey);
        } catch {
          // Blocked storage: skip this draft.
        }
      }
    }
  } catch {
    // Unreadable storage: no drafts can be listed.
    return [];
  }
  return drafts.sort((a, b) => b.savedAt - a.savedAt);
}

/** Persists `data` as the draft for `key`; oversized or unwritable drafts are skipped. */
export function writeFormDraft(
  key: string,
  data: unknown,
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): void {
  if (!storage) return;
  try {
    const raw = JSON.stringify({ v: 1, at: nowMs, data });
    if (raw.length > DRAFT_MAX_BYTES) return;
    storage.setItem(DRAFT_PREFIX + key, raw);
    formDraftStorageFullHandler?.(null);
  } catch (err) {
    // A full or blocked store must never break typing in the form.
    if (isQuotaExceededError(err)) formDraftStorageFullHandler?.(err);
  }
}

/** Drops the draft for `key` (after a save, or when the keeper discards it). */
export function clearFormDraft(
  key: string,
  storage: FormDraftStorage | null = defaultStorage()
): void {
  try {
    storage?.removeItem(DRAFT_PREFIX + key);
  } catch {
    // Blocked storage: the draft simply stays unreadable.
  }
}

/** Removes every stored form draft past the same age limit as `readFormDraft`; never throws. */
export function sweepExpiredFormDrafts(
  storage: FormDraftStorage | null = defaultStorage(),
  nowMs: number = Date.now()
): number {
  if (!storage) return 0;
  let removed = 0;
  try {
    const keys: string[] = [];
    const count = typeof storage.length === 'number' ? storage.length : 0;
    for (let i = 0; i < count; i += 1) {
      const key = storage.key?.(i);
      if (key && key.startsWith(DRAFT_PREFIX)) keys.push(key);
    }
    for (const fullKey of keys) {
      try {
        const raw = storage.getItem(fullKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { v?: unknown; at?: unknown };
        if (parsed.v === 1 && typeof parsed.at === 'number' && nowMs - parsed.at <= DRAFT_MAX_AGE_MS) {
          continue;
        }
        storage.removeItem(fullKey);
        removed += 1;
      } catch {
        try {
          storage.removeItem(fullKey);
          removed += 1;
        } catch {
          // Blocked storage: skip this draft; the sweep must not block boot.
        }
      }
    }
  } catch {
    // A sweep failure must never block boot; stale drafts are harmless until read.
  }
  return removed;
}
