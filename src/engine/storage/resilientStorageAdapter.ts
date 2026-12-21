/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The storage boss: it picks the best option available, notices when one fails, and can export or restore everything as one portable bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Resilient Storage Orchestrator & Portable Bundle Export/Restore (`@engine/storage/resilientStorageAdapter.ts`).
 */

import {
  STORAGE_WARNING_TEXT,
  reportStorageWarning,
} from './storageWatch';
import { base64ToBytesPure, bytesToBase64Pure, utf8StringToBytes } from '../binaryEncoding';
import { createPlatformBridge } from '../bridge/platformBridge';
import type { IPlatformBridge } from '../bridge/platformBridge.interface';
import { fnv1a64Hex, isSafeObjectKey, sha256HexPure } from '../primitives';
import {
  IndexedDbStorageAdapter,
  MemoryStorageAdapter,
  OpfsStorageAdapter,
} from './browserStorageAdapters';
import { NativeBridgeStorageAdapter } from './nativeBridgeStorageAdapter';
import { SqliteWasmStorageAdapter } from './sqliteWasmStorageAdapter';
import { hasStorageOperation, type IStorageAdapter } from './storageAdapter.interface';

export interface StorageResolutionOptions {
  namespace?: string;
  bridge?: IPlatformBridge;
  preferSqliteWasm?: boolean;
  allowMemoryFallback?: boolean;
}

export interface PortableStorageEntry {
  key: string;
  encoding: 'utf8' | 'base64';
  value: string;
}

/** Canonical portable-bundle format tag written and read by the engine. */
export const PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle' as const;
export type PortableStorageBundleFormat = typeof PORTABLE_STORAGE_BUNDLE_FORMAT;

export interface PortableStorageBundle {
  format: PortableStorageBundleFormat;
  schemaVersion: 1;
  exportedAtIso: string;
  driver: string;
  entryCount: number;
  checksumHex: string;
  /** Cryptographic SHA-256 digest of the canonical entries payload (paired with FNV-1a `checksumHex`). */
  sha256Hex?: string;
  /** Write epoch of the pool this bundle came from; used to decide which copy wins. */
  epoch?: number;
  /** Format version of the pool this bundle came from; a newer pool is never migrated downward. */
  formatVersion?: number;
  entries: PortableStorageEntry[];
}

/**
 * The canonical bytes both digests are computed over: a JSON array of `[key, encoding, value]`
 * triples. The previous `key:encoding:value` joined with newlines collided whenever a stored value
 * itself contained a newline and a colon pair, so a rebuilt bundle could carry the exported digest
 * and describe different entries.
 */
function canonicalEntriesBytes(entries: PortableStorageEntry[]): Uint8Array {
  const canonical = JSON.stringify(
    entries
      .slice()
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((e) => [e.key, e.encoding, e.value])
  );
  return utf8StringToBytes(canonical);
}

/**
 * The pre-fix canonical form. Bundles exported before the unambiguous encoding still carry digests
 * over these bytes, so a restore accepts them and says so rather than refusing a real backup.
 */
function legacyCanonicalEntriesBytes(entries: PortableStorageEntry[]): Uint8Array {
  const canonical = entries
    .slice()
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((e) => `${e.key}:${e.encoding}:${e.value}`)
    .join('\n');
  return utf8StringToBytes(canonical);
}

function computeEntriesChecksum(entries: PortableStorageEntry[]): string {
  return fnv1a64Hex(canonicalEntriesBytes(entries));
}

function computeEntriesSha256(entries: PortableStorageEntry[]): string {
  return sha256HexPure(canonicalEntriesBytes(entries));
}

/** Digests a legacy bundle would carry, so an already-exported backup still restores. */
function computeLegacyEntriesDigests(entries: PortableStorageEntry[]): {
  checksumHex: string;
  sha256Hex: string;
} {
  const bytes = legacyCanonicalEntriesBytes(entries);
  return { checksumHex: fnv1a64Hex(bytes), sha256Hex: sha256HexPure(bytes) };
}

/** An entry the restore loop can actually write; anything else is a corrupt bundle, not a skip. */
function isRestorableEntry(entry: PortableStorageEntry | undefined): entry is PortableStorageEntry {
  return Boolean(
    entry &&
      typeof entry.key === 'string' &&
      isSafeObjectKey(entry.key) &&
      typeof entry.value === 'string' &&
      (entry.encoding === 'utf8' || entry.encoding === 'base64')
  );
}

export async function createResilientStorageAdapter(
  options: StorageResolutionOptions = {}
): Promise<IStorageAdapter> {
  const namespace = options.namespace || 'app_core';
  const bridge = options.bridge ?? createPlatformBridge();
  const caps = await bridge.detectCapabilities();

  // iOS WKWebView MUST route persistence through native host storage to prevent 7-day WebKit eviction.
  if (caps.requiresIosStorageBridge) {
    if (typeof bridge.invokeStorageBridge === 'function') {
      const nativeAdapter = new NativeBridgeStorageAdapter(bridge, namespace);
      try {
        if (await nativeAdapter.isSupported()) {
          await nativeAdapter.initialize();
          return nativeAdapter;
        }
      } catch (err) {
        bridge.logDiagnostic(
          'error',
          'IOS_STORAGE_BRIDGE_INIT_FAILED',
          err instanceof Error ? err.message : 'Failed to initialize iOS native storage bridge'
        );
      }
    } else {
      bridge.logDiagnostic(
        'error',
        'IOS_STORAGE_BRIDGE_MISSING',
        'iOS WKWebView requires native SQLite storage bridge to avoid 7-day WebKit eviction'
      );
    }

    if (options.allowMemoryFallback === false) {
      throw new Error(
        'iOS WKWebView requires a working native SQLite storage bridge; refusing evictable browser storage fallback'
      );
    }
    const memory = new MemoryStorageAdapter();
    await memory.initialize();
    return memory;
  }

  const candidates: IStorageAdapter[] = [];

  if (caps.supportsOpfs) {
    const opfs = new OpfsStorageAdapter({ namespace });
    if (options.preferSqliteWasm && caps.supportsWebSqlite) {
      candidates.push(
        new SqliteWasmStorageAdapter({
          backingAdapter: opfs,
          backingKey: `${namespace}.sqlite`,
        })
      );
    }
    candidates.push(opfs);
  }

  if (caps.supportsIndexedDb) {
    const idb = new IndexedDbStorageAdapter({ dbName: `${namespace}_db` });
    if (options.preferSqliteWasm && caps.supportsWebSqlite) {
      candidates.push(
        new SqliteWasmStorageAdapter({
          backingAdapter: idb,
          backingKey: `${namespace}.sqlite`,
        })
      );
    }
    candidates.push(idb);
  }

  if (caps.hasNativeBridge && typeof bridge.invokeStorageBridge === 'function') {
    candidates.push(new NativeBridgeStorageAdapter(bridge, namespace));
  }

  for (const adapter of candidates) {
    try {
      if (await adapter.isSupported()) {
        await adapter.initialize();
        if (adapter instanceof SqliteWasmStorageAdapter && adapter.unreadableSnapshotKept) {
          bridge.logDiagnostic(
            'error',
            'STORAGE_SNAPSHOT_UNREADABLE',
            `The saved database could not be read; a copy is kept at ${adapter.unreadableCopyKey}`
          );
        }
        return adapter;
      }
    } catch (err) {
      // A driver that will not start means the app opens on a store that holds none of the
      // keeper's rows. Say so before they add more.
      if (adapter instanceof SqliteWasmStorageAdapter) {
        reportStorageWarning('driver-unavailable', STORAGE_WARNING_TEXT['driver-unavailable']);
      }
      bridge.logDiagnostic(
        'warn',
        'STORAGE_ADAPTER_FALLBACK',
        `Falling back from ${adapter.name}: ${err instanceof Error ? err.message : 'init failed'}`
      );
    }
  }

  if (options.allowMemoryFallback === false) {
    throw new Error('No persistent storage adapter is available in the current environment');
  }

  const memory = new MemoryStorageAdapter();
  await memory.initialize();
  return memory;
}

export async function exportPortableStorageBundle(
  adapter: IStorageAdapter,
  prefix?: string,
  options: { epoch?: number; formatVersion?: number } = {}
): Promise<PortableStorageBundle> {
  const keyList = await adapter.keys(prefix ? { prefix } : undefined);
  const entries: PortableStorageEntry[] = [];

  for (const key of keyList) {
    if (!isSafeObjectKey(key)) continue;
    const raw = await adapter.getItem(key);
    if (raw === null) continue;
    if (typeof raw === 'string') {
      entries.push({ key, encoding: 'utf8', value: raw });
    } else {
      entries.push({ key, encoding: 'base64', value: bytesToBase64Pure(raw) });
    }
  }

  entries.sort((a, b) => a.key.localeCompare(b.key));
  return {
    format: PORTABLE_STORAGE_BUNDLE_FORMAT,
    schemaVersion: 1,
    exportedAtIso: new Date().toISOString(),
    driver: adapter.capabilities.driver,
    epoch: options.epoch,
    formatVersion: options.formatVersion ?? 1,
    entryCount: entries.length,
    checksumHex: computeEntriesChecksum(entries),
    sha256Hex: computeEntriesSha256(entries),
    entries,
  };
}

export async function restorePortableStorageBundle(
  adapter: IStorageAdapter,
  bundleInput: PortableStorageBundle | string,
  options: { clearExisting?: boolean; currentEpoch?: number; currentFormatVersion?: number } = {}
): Promise<{ restoredCount: number }> {
  const parsed =
    typeof bundleInput === 'string'
      ? (JSON.parse(bundleInput) as PortableStorageBundle)
      : bundleInput;

  if (
    !parsed ||
    parsed.format !== PORTABLE_STORAGE_BUNDLE_FORMAT ||
    parsed.schemaVersion !== 1 ||
    !Array.isArray(parsed.entries)
  ) {
    throw new Error('Invalid portable storage bundle format');
  }

  const entries = parsed.entries;
  for (const entry of entries) {
    if (!isRestorableEntry(entry)) {
      throw new Error('Portable storage bundle holds an unreadable entry');
    }
  }
  if (typeof parsed.entryCount === 'number' && parsed.entryCount !== entries.length) {
    throw new Error('Portable storage bundle entry count does not match its entries');
  }

  // Epoch compare: a snapshot that is older than the pool it targets must not overwrite it.
  if (
    typeof options.currentEpoch === 'number' &&
    typeof parsed.epoch === 'number' &&
    parsed.epoch < options.currentEpoch
  ) {
    throw new Error('Portable storage bundle epoch is older than the current pool; refusing downgrade');
  }

  // Format version: a pool stamped with a newer format version is never migrated downward.
  const incomingFormatVersion =
    typeof parsed.formatVersion === 'number' ? parsed.formatVersion : 1;
  if (
    typeof options.currentFormatVersion === 'number' &&
    incomingFormatVersion < options.currentFormatVersion
  ) {
    throw new Error('Refusing to migrate a newer pool downward');
  }

  const legacyDigests = computeLegacyEntriesDigests(entries);
  const matchedLegacyForm =
    parsed.checksumHex === legacyDigests.checksumHex &&
    (typeof parsed.sha256Hex !== 'string' ||
      parsed.sha256Hex.length === 0 ||
      parsed.sha256Hex.toLowerCase() === legacyDigests.sha256Hex.toLowerCase());
  if (matchedLegacyForm) {
    // Restores a backup exported before the canonical encoding changed: the digests still bind the
    // exact entries, only the layout is the older one.
  } else {
    const expectedChecksum = computeEntriesChecksum(entries);
    if (parsed.checksumHex !== expectedChecksum) {
      throw new Error('Portable storage bundle checksum verification failed');
    }
    if (typeof parsed.sha256Hex === 'string' && parsed.sha256Hex.length > 0) {
      const expectedSha256 = computeEntriesSha256(entries);
      if (parsed.sha256Hex.toLowerCase() !== expectedSha256.toLowerCase()) {
        throw new Error('Portable storage bundle SHA-256 verification failed');
      }
    }
  }

  // A destructive restore snapshots what it is about to clear, so a mid-restore failure can put
  // the previous entries back instead of leaving the destination half-written.
  let priorEntries: Array<{ key: string; value: string | Uint8Array }> | null = null;
  if (options.clearExisting) {
    priorEntries = [];
    for (const key of await adapter.keys()) {
      const raw = await adapter.getItem(key);
      if (raw !== null) priorEntries.push({ key, value: raw });
    }
    await adapter.clear();
  }

  try {
    let restoredCount = 0;
    for (const entry of parsed.entries) {
      const decoded =
        entry.encoding === 'base64' ? base64ToBytesPure(entry.value) : entry.value;
      await adapter.setItem(entry.key, decoded);
      restoredCount += 1;
    }

    if (hasStorageOperation(adapter, 'flush')) {
      await adapter.flush?.();
    }

    return { restoredCount };
  } catch (err) {
    if (priorEntries) {
      try {
        await adapter.clear();
        for (const prior of priorEntries) {
          await adapter.setItem(prior.key, prior.value);
        }
        if (hasStorageOperation(adapter, 'flush')) {
          await adapter.flush?.();
        }
      } catch (rollbackErr) {
        const reason = err instanceof Error ? err.message : String(err);
        const rollbackReason =
          rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
        throw new Error(
          `Portable storage bundle restore failed (${reason}) and the previous entries could not be restored (${rollbackReason})`
        );
      }
    }
    throw err;
  }
}
