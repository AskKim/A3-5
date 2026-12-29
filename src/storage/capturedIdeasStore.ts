/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves captured ideas on the device, so a thought is not lost when the app closes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Offline-First Persistence Store for Captured Suggestion Ideas
 * (`src/storage/capturedIdeasStore.ts`).
 *
 * Storage Strategy & Invariants:
 * - Primary store: Dedicated IndexedDB database (`pedigree_ideas_v1`) with short,
 *   atomic `readonly` / `readwrite` transactions and `try/catch` VersionError protection.
 * - Secondary fallback / mirror: OPFS `/ideas/captured-ideas.json` (when supported) with
 *   deterministic `try/finally` `.close()` on writable streams, plus `localStorage` fallback.
 * - Quota defense: Catches `QuotaExceededError` on writes, purges OPFS `/tmp`, and retries once.
 * - Bounded growth: Enforces `MAX_CAPTURED_IDEAS_COUNT` (`500` entries).
 */

import { generateUuid, nowIsoUtc } from '../domain/models';
import {
  CapturedIdeaEntry,
  isValidCapturedIdeaEntry,
  MAX_CAPTURED_IDEAS_COUNT,
  sanitizeIdeaInput,
} from '../domain/suggestionsBacklog';
import { logDiagnosticEvent } from './crashLogger';
import {
  getOpfsRoot,
  isOpfsSupported,
  purgeOpfsTmp,
  writeFileToOpfsDir,
} from '@engine/storage/opfsStream';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  closeTrackedDb,
  trackActiveIdbConnection,
} from './storageProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import {
  capturedIdeasBackingStore,
  clearStorageFullKnown,
  configureCapturedIdeasBackingStore,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';
import { readBlobAsText } from '@utils/es2018Shims';
import { scopeStorageKey } from './storageNamespace';

const IDEAS_IDB_NAME = scopeStorageKey('pedigree_ideas_v1');
const IDEAS_IDB_VERSION = 1;
const IDEAS_STORE_NAME = 'captured_ideas';
const IDEAS_LOCAL_STORAGE_KEY = scopeStorageKey('pedigree.capturedIdeas.v1');
const IDEAS_OPFS_DIR = scopeStorageKey('ideas');
const IDEAS_OPFS_FILE = 'captured-ideas.json';
const MAX_CAPTURED_IDEAS_MIRROR_BYTES = 256 * 1024;

/**
 * Re-exported so a caller that configures this store keeps one import path; the slot itself lives in
 * `./storageProtection`, where boot can fill it without importing this module (see the comment there).
 */
export { configureCapturedIdeasBackingStore };

function sortIdeasNewestFirst(ideas: readonly CapturedIdeaEntry[]): CapturedIdeaEntry[] {
  return [...ideas].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

/**
 * `createdAtIso` is the only ordering key a captured idea carries, so two saves inside one
 * millisecond used to tie and `sort` kept whichever store answered first — green on a fast local
 * machine, newest-first inverted on a CI runner (`capturedIdeasStore` CI 46964412185, and again as
 * APK 46987741461 when a merge reverted this). A save that lands at or before the newest stored idea
 * is therefore stamped 1 ms after it: monotonic without changing the clock's meaning.
 */
function nextCapturedIdeaTimestamp(existing: readonly CapturedIdeaEntry[]): string {
  const now = nowIsoUtc();
  const newest = existing.reduce<string>((latest, idea) =>
    idea.createdAtIso > latest ? idea.createdAtIso : latest
  , '');
  if (!newest || now > newest) return now;
  const newestMs = Date.parse(newest);
  if (Number.isNaN(newestMs)) return now;
  return new Date(newestMs + 1).toISOString();
}

function parseIdeaList(raw: unknown): CapturedIdeaEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: CapturedIdeaEntry[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (!isValidCapturedIdeaEntry(item)) continue;
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    valid.push({
      id: item.id,
      text: item.text,
      createdAtIso: item.createdAtIso,
    });
  }
  return sortIdeasNewestFirst(valid).slice(0, MAX_CAPTURED_IDEAS_COUNT);
}

function readLocalFallback(): CapturedIdeaEntry[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(IDEAS_LOCAL_STORAGE_KEY);
    if (!raw) return [];
    return parseIdeaList(JSON.parse(raw));
  } catch {
    // Absence is the answer: unreadable or corrupt idea list returns empty.
    return [];
  }
}

function mirrorJsonBytes(text: string): number {
  return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : text.length;
}

function boundedMirrorIdeas(ideas: readonly CapturedIdeaEntry[]): CapturedIdeaEntry[] {
  const ordered = sortIdeasNewestFirst(ideas).slice(0, MAX_CAPTURED_IDEAS_COUNT);
  const kept: CapturedIdeaEntry[] = [];
  let bytes = 2;
  for (const entry of ordered) {
    const entryBytes = mirrorJsonBytes(JSON.stringify(entry)) + (kept.length > 0 ? 1 : 0);
    if (bytes + entryBytes > MAX_CAPTURED_IDEAS_MIRROR_BYTES) break;
    kept.push(entry);
    bytes += entryBytes;
  }
  return kept;
}

function writeLocalFallback(ideas: readonly CapturedIdeaEntry[]): boolean {
  const ls = getSafeLocalStorage();
  if (!ls) return false;
  try {
    ls.setItem(IDEAS_LOCAL_STORAGE_KEY, JSON.stringify(boundedMirrorIdeas(ideas)));
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      throw err;
    }
    return false;
  }
}

async function openIdeasIndexedDb(): Promise<IDBDatabase | null> {
  const idb = getSafeIndexedDb();
  if (!idb) return null;
  const dbName = IDEAS_IDB_NAME;
  try {
    return await new Promise<IDBDatabase | null>((resolve) => {
      let settled = false;
      const resolveCapturedIdeasDb = (db: IDBDatabase | null) => {
        if (!settled) {
          settled = true;
          resolve(db);
        }
      };
      try {
        const req = idb.open(dbName, IDEAS_IDB_VERSION);
        req.onupgradeneeded = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDEAS_STORE_NAME)) {
              db.createObjectStore(IDEAS_STORE_NAME, { keyPath: 'id' });
            }
          } catch {
            // Handled cleanly by onerror/fallback
          }
        };
        req.onsuccess = () => resolveCapturedIdeasDb(req.result);
        req.onerror = () => resolveCapturedIdeasDb(null);
        req.onblocked = () => resolveCapturedIdeasDb(null);
      } catch {
        // Capability probe: IDB open failure resolves null so fallback store runs.
        resolveCapturedIdeasDb(null);
      }
    });
  } catch {
    // Capability probe: IDB unavailable resolves null so fallback store runs.
    return null;
  }
}

async function readAllFromIdb(): Promise<CapturedIdeaEntry[] | null> {
  const db = await openIdeasIndexedDb();
  if (!db) return null;
  trackActiveIdbConnection(db);
  try {
    const rows = await runTrackedTx<unknown[]>(
      db,
      IDEAS_STORE_NAME,
      'readonly',
      (tx, resolve, reject) => {
        const req = tx.objectStore(IDEAS_STORE_NAME).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error || new Error('IndexedDB read failed.'));
      },
      'IndexedDB read aborted.'
    );
    return parseIdeaList(rows);
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Failed reading captured ideas from IndexedDB; falling back to local cache',
      error: err,
    });
    return null;
  } finally {
    closeTrackedDb(db);
  }
}

async function putEntryInIdb(entry: CapturedIdeaEntry): Promise<boolean> {
  const db = await openIdeasIndexedDb();
  if (!db) return false;
  trackActiveIdbConnection(db);
  try {
    await runTrackedTx<void>(
      db,
      IDEAS_STORE_NAME,
      'readwrite',
      (tx) => {
        tx.objectStore(IDEAS_STORE_NAME).put(entry);
      },
      'IndexedDB write aborted.',
      { errorMessage: 'IndexedDB write failed.' }
    );
    return true;
  } finally {
    closeTrackedDb(db);
  }
}

async function writeIdeasStore(mutate: (store: IDBObjectStore) => void, action: string): Promise<boolean> {
  const db = await openIdeasIndexedDb();
  if (!db) return false;
  trackActiveIdbConnection(db);
  try {
    await runTrackedTx<void>(
      db,
      IDEAS_STORE_NAME,
      'readwrite',
      (tx) => {
        mutate(tx.objectStore(IDEAS_STORE_NAME));
      },
      `IndexedDB ${action} aborted.`,
      { errorMessage: `IndexedDB ${action} failed.` }
    );
    return true;
  } finally {
    closeTrackedDb(db);
  }
}

async function deleteEntryInIdb(id: string): Promise<boolean> {
  return writeIdeasStore((store) => store.delete(id), 'delete');
}

async function clearAllInIdb(): Promise<boolean> {
  return writeIdeasStore((store) => store.clear(), 'clear');
}

async function writeIdeasToOpfs(ideas: readonly CapturedIdeaEntry[]): Promise<boolean> {
  if (!isOpfsSupported()) return false;
  const root = await getOpfsRoot();
  if (!root) return false;

  const ideasDir = await root.getDirectoryHandle(IDEAS_OPFS_DIR, { create: true });
  await writeFileToOpfsDir(ideasDir, IDEAS_OPFS_FILE, JSON.stringify(ideas, null, 2));
  return true;
}

async function readIdeasFromOpfs(): Promise<CapturedIdeaEntry[] | null> {
  if (!isOpfsSupported()) return null;
  const root = await getOpfsRoot();
  if (!root) return null;

  try {
    const ideasDir = await root.getDirectoryHandle(IDEAS_OPFS_DIR, { create: false });
    const fileHandle = await ideasDir.getFileHandle(IDEAS_OPFS_FILE, { create: false });
    const file = await fileHandle.getFile();
    const text = await readBlobAsText(file);
    if (!text.trim()) return [];
    return parseIdeaList(JSON.parse(text));
  } catch (error) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Captured ideas could not be read from OPFS',
      error,
    });
    return null;
  }
}

async function withQuotaRetry<T>(task: () => Promise<T>): Promise<T> {
  try {
    return await task();
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      throw err;
    }
    try {
      await purgeOpfsTmp();
    } catch {
      // Best-effort purge before retry
    }
    return task();
  }
}

/**
 * Loads all captured ideas from offline storage (IndexedDB primary, OPFS/localStorage fallback).
 */
export async function loadCapturedIdeas(): Promise<CapturedIdeaEntry[]> {
  const nativeBacking = capturedIdeasBackingStore();
  if (nativeBacking) {
    try {
      const raw = await nativeBacking.getItem(IDEAS_LOCAL_STORAGE_KEY);
      if (typeof raw === 'string' && raw.trim()) {
        return parseIdeaList(JSON.parse(raw));
      }
    } catch {
      // Fall through to browser stores if native backing store read fails
    }
  }

  const idbIdeas = await readAllFromIdb();
  if (idbIdeas !== null && idbIdeas.length > 0) {
    return idbIdeas;
  }

  const opfsIdeas = await readIdeasFromOpfs();
  if (opfsIdeas !== null && opfsIdeas.length > 0) {
    return opfsIdeas;
  }

  const localIdeas = readLocalFallback();
  if (localIdeas.length > 0) {
    return localIdeas;
  }

  return idbIdeas ?? opfsIdeas ?? [];
}

/**
 * Sanitizes raw user idea text, creates a timestamped entry, and persists it offline.
 */
export async function saveCapturedIdea(rawText: string): Promise<{
  entry: CapturedIdeaEntry;
  ideas: CapturedIdeaEntry[];
  truncated: boolean;
}> {
  const sanitized = sanitizeIdeaInput(rawText);
  if (!sanitized.ok) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Captured idea rejected: ${sanitized.error}`,
    });
    throw new Error('This idea could not be saved. Check the text and try again.');
  }

  const existing = await loadCapturedIdeas();
  if (existing.length >= MAX_CAPTURED_IDEAS_COUNT) {
    throw new Error(
      `Captured ideas limit (${MAX_CAPTURED_IDEAS_COUNT}) reached. Copy or export your pending ideas and clear older entries first.`
    );
  }

  const entry: CapturedIdeaEntry = {
    id: generateUuid(),
    text: sanitized.sanitizedText,
    createdAtIso: nextCapturedIdeaTimestamp(existing),
  };

  const nextIdeas = sortIdeasNewestFirst([entry, ...existing]).slice(0, MAX_CAPTURED_IDEAS_COUNT);

  try {
    await withQuotaRetry(async () => {
    let persistedAnywhere = false;
    let lastQuotaError: unknown = null;

    const nativeBacking = capturedIdeasBackingStore();
    if (nativeBacking) {
      try {
        await nativeBacking.setItem(IDEAS_LOCAL_STORAGE_KEY, JSON.stringify(nextIdeas));
        persistedAnywhere = true;
      } catch (err) {
        // Fallback: per-store save failure continues to next store; all-fail rejects below.
        if (isQuotaExceededError(err)) lastQuotaError = err;
      }
    }

    try {
      if (await putEntryInIdb(entry)) {
        persistedAnywhere = true;
      }
    } catch (err) {
      // Fallback: per-store save failure continues to next store; all-fail rejects below.
      if (isQuotaExceededError(err)) lastQuotaError = err;
    }

    try {
      if (await writeIdeasToOpfs(nextIdeas)) {
        persistedAnywhere = true;
      }
    } catch (err) {
      // Fallback: per-store save failure continues to next store; all-fail rejects below.
      if (isQuotaExceededError(err)) lastQuotaError = err;
    }

    try {
      if (writeLocalFallback(nextIdeas)) {
        persistedAnywhere = true;
      }
    } catch (err) {
      // Fallback: per-store save failure continues to next store; all-fail rejects below.
      if (isQuotaExceededError(err)) lastQuotaError = err;
    }

    if (!persistedAnywhere) {
      if (lastQuotaError) {
        throw lastQuotaError;
      }
      throw new Error('Could not persist captured idea to offline browser storage.');
    }
    });
  } catch (err) {
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save idea', err);
    throw err;
  }
  clearStorageFullKnown();

  return {
    entry,
    ideas: nextIdeas,
    truncated: sanitized.truncated,
  };
}

/**
 * Removes a single captured idea by ID across offline stores.
 */
export async function deleteCapturedIdea(id: string): Promise<CapturedIdeaEntry[]> {
  const existing = await loadCapturedIdeas();
  const nextIdeas = existing.filter((item) => item.id !== id);

  const nativeBacking = capturedIdeasBackingStore();
  if (nativeBacking) {
    try {
      await nativeBacking.setItem(IDEAS_LOCAL_STORAGE_KEY, JSON.stringify(nextIdeas));
    } catch {
      // Non-fatal fallback
    }
  }
  try {
    await deleteEntryInIdb(id);
  } catch {
    // Non-fatal fallback
  }
  try {
    await writeIdeasToOpfs(nextIdeas);
  } catch {
    // Non-fatal fallback
  }
  try {
    writeLocalFallback(nextIdeas);
  } catch {
    // Non-fatal fallback
  }
  clearStorageFullKnown();

  return nextIdeas;
}

/**
 * Clears all pending captured ideas after the user has exported or copied them.
 */
export async function clearCapturedIdeas(): Promise<CapturedIdeaEntry[]> {
  const nativeBacking = capturedIdeasBackingStore();
  if (nativeBacking) {
    try {
      await nativeBacking.setItem(IDEAS_LOCAL_STORAGE_KEY, '[]');
    } catch {
      // Non-fatal fallback
    }
  }
  try {
    await clearAllInIdb();
  } catch {
    // Non-fatal fallback
  }
  try {
    await writeIdeasToOpfs([]);
  } catch {
    // Non-fatal fallback
  }
  try {
    writeLocalFallback([]);
  } catch {
    // Non-fatal fallback
  }
  clearStorageFullKnown();
  return [];
}
