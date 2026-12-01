// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When an old local backup rolls off because storage is full, the app has to
 * say so on screen — and it must not repeat a warning from yesterday as if it just happened. This
 * proves the stored warning is read back safely (garbage reads as nothing), counts up while the same
 * problem continues, and that "flush my backups to the sync folder" reports honestly when no folder
 * is connected.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS prune warning + backup flush (`src/storage/__tests__/opfsStoragePruneWarning.test.ts`).
 *
 * Exercises `readOpfsPruneSyncWarning` (missing key, corrupt JSON, a row with no file name, reason
 * normalisation, the `retained` fallback and an explicit flag), `clearOpfsPruneSyncWarning`, the
 * `recordOpfsPruneSyncWarning` path reached by a real prune with no sync folder connected (count
 * accumulation across two prunes, `retained: false`, the roll-off sentence) and
 * `flushOpfsBackupsToSyncFolder` (no backups folder, an index entry whose file is gone, and a folder
 * that is not connected). OPFS is the in-memory directory tree; no browser storage is touched.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  clearOpfsPruneSyncWarning,
  flushOpfsBackupsToSyncFolder,
  readOpfsPruneSyncWarning,
  resetOpfsProbesForTests,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
} from '../opfsStorage';

const WARNING_KEY = 'pedigree.opfsPruneWarning.v1';
const SAMPLE = buildFullPredefinedSampleSnapshot();

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
  return store;
}

afterEach(() => {
  installLocalStorageShim();
  clearOpfsPruneSyncWarning();
  setOpfsRootResolverForTest(null);
  resetOpfsProbesForTests();
});

describe('opfsStorage prune warning storage', () => {
  it('reads nothing from a missing key, corrupt JSON or a row with no file name', () => {
    const store = installLocalStorageShim();
    expect(readOpfsPruneSyncWarning()).toBeNull();

    store.set(WARNING_KEY, '{not json');
    expect(readOpfsPruneSyncWarning()).toBeNull();

    store.set(WARNING_KEY, JSON.stringify({ count: 3, reason: 'write_failed' }));
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });

  it('normalises an unknown reason, defaults the count and kind, and derives retained from the reason', () => {
    const store = installLocalStorageShim();

    store.set(
      WARNING_KEY,
      JSON.stringify({ lastFileName: 'manual-vault-1.json', reason: 'something_new' })
    );
    expect(readOpfsPruneSyncWarning()).toEqual({
      count: 1,
      lastFileName: 'manual-vault-1.json',
      kind: 'manual',
      reason: 'not_configured',
      retained: false,
      timestampIso: '',
      message: '',
    });

    store.set(
      WARNING_KEY,
      JSON.stringify({ lastFileName: 'pre-upgrade-1.json', reason: 'permission_required', count: 4 })
    );
    const retained = readOpfsPruneSyncWarning();
    expect(retained?.reason).toBe('permission_required');
    expect(retained?.retained).toBe(true);
    expect(retained?.count).toBe(4);

    store.set(
      WARNING_KEY,
      JSON.stringify({
        lastFileName: 'pre-upgrade-1.json',
        reason: 'write_failed',
        retained: false,
        kind: 'pre_upgrade',
      })
    );
    const explicit = readOpfsPruneSyncWarning();
    expect(explicit?.retained).toBe(false);
    expect(explicit?.kind).toBe('pre_upgrade');
  });

  it('clears the warning and tolerates clearing when nothing is stored', () => {
    const store = installLocalStorageShim();
    store.set(WARNING_KEY, JSON.stringify({ lastFileName: 'x.json', reason: 'not_configured' }));
    clearOpfsPruneSyncWarning();
    expect(store.has(WARNING_KEY)).toBe(false);
    clearOpfsPruneSyncWarning();
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });
});

describe('opfsStorage pruning with no sync folder connected', () => {
  it('records the roll-off, then adds to the same warning when the next prune fails the same way', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const policyOverride = { manualCap: 1 };

    expect(await saveOpfsVaultBackup(SAMPLE, { kind: 'manual', policyOverride })).not.toBeNull();
    await saveOpfsVaultBackup(SAMPLE, { kind: 'manual', policyOverride });
    const first = readOpfsPruneSyncWarning();
    expect(first).not.toBeNull();
    expect(first?.reason).toBe('unsupported');
    expect(first?.retained).toBe(false);
    expect(first?.count).toBe(1);
    expect(first?.message).toContain('rolled off storage without an off-device sync copy');
    expect(first?.message).toContain('This browser cannot persist folder sync handles');

    await saveOpfsVaultBackup(SAMPLE, { kind: 'manual', policyOverride });
    const second = readOpfsPruneSyncWarning();
    expect(second?.count).toBe(2);
    expect(second?.reason).toBe('unsupported');
    expect(second?.message).toContain('2 aging local backup(s)');
  });

  it('reports an unconnected folder honestly from a flush and skips a backup whose file is gone', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    const empty = await flushOpfsBackupsToSyncFolder();
    expect(empty).toEqual({ pushed: 0, failed: 0 });

    await saveOpfsVaultBackup(SAMPLE, { kind: 'manual' });
    const notConnected = await flushOpfsBackupsToSyncFolder();
    expect(notConnected.pushed).toBe(0);
    expect(notConnected.failed).toBe(1);
    expect(notConnected.skippedReason).toBe('unsupported');

    const indexEntry = mock.rootNode.dirs.get('backups')?.files.get('vault-index.json');
    expect(indexEntry).toBeTruthy();
    const rows = JSON.parse(new TextDecoder().decode(indexEntry!.bytes)) as Array<{
      fileName: string;
    }>;
    mock.rootNode.dirs.get('backups')?.files.delete(rows[0].fileName);

    const skipped = await flushOpfsBackupsToSyncFolder();
    expect(skipped).toEqual({ pushed: 0, failed: 0 });
  });
});
