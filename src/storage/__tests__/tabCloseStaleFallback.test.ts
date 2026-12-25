/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A tab closed early in save B must not lose save A. Save A is committed and
 * reopened. Then save B starts and the tab closes before its first bytes reach the file. The next
 * open must show save A, the state before save B, and never an older copy.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression check for defect `TAB-CLOSE-STALE-FALLBACK-1` (`docs/agent/state/tab-close-mid-write-2026-12-19.md`).
 *
 * The real `WebSqliteAdapter`, real `databaseStore.ts` and real `opfsStream.ts` run against:
 *   - fake-indexeddb for the mirror, write epoch and fallback keys;
 *   - a fake OPFS `/db` whose `createWritable` closes an empty swap file on `close()`, the browser
 *     behaviour seen when pagehide releases an active writable before its first write.
 *
 * Sequence: restore baseline -> save A (late close) -> reopen (A) -> start save B and release the
 * open writable at its first write (early close) -> reopen. The reopened state must be A.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { resetDatabaseChangeForTests } from '../databaseChange';
import { resetDatabaseStoreForTests } from '../databaseStore';
import {
  releaseActiveOpfsHandles,
  resetPedigreeOpfsProbesForTests,
  setOpfsRootResolverForTest,
} from '../opfsTempStream';
import { WebSqliteAdapter } from '../webSqliteAdapter';

const dbFiles = new Map<string, Uint8Array>();
let holdNextWrite = false;
let onWriteStarted: (() => void) | null = null;
let rejectHeldWrite: ((error: Error) => void) | null = null;

function bytesOf(data: string | Uint8Array | ArrayBuffer | Blob): Uint8Array {
  if (typeof data === 'string') return new TextEncoder().encode(data);
  if (data instanceof Uint8Array) return new Uint8Array(data);
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return new Uint8Array(0);
}

function joinChunks(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function makeFileHandle(fileName: string) {
  return {
    kind: 'file' as const,
    name: fileName,
    async getFile(): Promise<Blob> {
      const bytes = new Uint8Array(dbFiles.get(fileName) ?? []);
      return new Blob([bytes.buffer]);
    },
    async createWritable() {
      let closed = false;
      const chunks: Uint8Array[] = [];
      return {
        async write(data: string | Uint8Array | ArrayBuffer | Blob): Promise<void> {
          if (holdNextWrite) {
            holdNextWrite = false;
            onWriteStarted?.();
            await new Promise<void>((_resolve, reject) => {
              rejectHeldWrite = reject;
            });
          }
          if (closed) throw new Error('tab closed before write committed');
          chunks.push(bytesOf(data));
        },
        async close(): Promise<void> {
          if (closed) return;
          closed = true;
          // The browser commits the empty swap file when the tab closes the open writable before
          // its first write. Save A's primary image is gone; the recovery copy must hold save A.
          dbFiles.set(fileName, joinChunks(chunks));
          const reject = rejectHeldWrite;
          rejectHeldWrite = null;
          if (reject) reject(new Error('tab closed before write committed'));
        },
        async abort(): Promise<void> {
          closed = true;
          const reject = rejectHeldWrite;
          rejectHeldWrite = null;
          if (reject) reject(new Error('writable aborted'));
        },
      };
    },
  };
}

function makeDirectory(dirName: string) {
  return {
    kind: 'directory' as const,
    name: dirName,
    async getDirectoryHandle(child: string) {
      return makeDirectory(`${dirName}/${child}`);
    },
    async getFileHandle(fileName: string, options?: { create?: boolean }) {
      if (!dbFiles.has(fileName) && !options?.create) throw new Error('NotFoundError');
      return makeFileHandle(fileName);
    },
    async removeEntry(name: string) {
      dbFiles.delete(name);
    },
  };
}

beforeEach(() => {
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  resetPedigreeOpfsProbesForTests();
  dbFiles.clear();
  holdNextWrite = false;
  onWriteStarted = null;
  rejectHeldWrite = null;
  setOpfsRootResolverForTest(async () => makeDirectory('root'));
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
    clear: () => undefined,
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('TAB-CLOSE-STALE-FALLBACK-1', () => {
  it('keeps save A when an early tab close interrupts a later save B', async () => {
    const baseline = makeEmptySnapshot();
    const juniper = makeAnimal('hor-animal-juniper', { name: 'Hollow Oak Juniper' });
    const baselineSnapshot: WorkspaceSnapshot = { ...baseline, animals: [juniper] };

    // Clean start with the small workspace baseline.
    const first = new WebSqliteAdapter('tab-close-baseline');
    await first.initialize({ initialSeed: 'empty' });
    await first.replaceSnapshot(baselineSnapshot);

    // Save A commits late (after the writable closed), then the tab reopens and shows A.
    await first.saveAnimal({ ...juniper, name: 'Hollow Oak Juniper TC-D1' });
    await releaseActiveOpfsHandles();

    resetDatabaseStoreForTests();
    resetDatabaseChangeForTests();
    const reopenedAfterA = new WebSqliteAdapter('tab-close-reopen-a');
    const snapshotAfterA = await reopenedAfterA.initialize({ initialSeed: 'empty' });
    expect(snapshotAfterA.animals.find((animal) => animal.id === 'hor-animal-juniper')?.name).toBe(
      'Hollow Oak Juniper TC-D1'
    );

    // Save B starts and the tab closes early at its first write, before any bytes are written.
    holdNextWrite = true;
    const writeStarted = new Promise<void>((resolve) => {
      onWriteStarted = resolve;
    });
    const saveB = reopenedAfterA
      .saveAnimal({ ...juniper, name: 'Hollow Oak Juniper TC-D2' })
      .catch(() => undefined);
    await writeStarted;
    await releaseActiveOpfsHandles();
    await saveB;

    // Final reopen: must keep save A (old state of save B), not the baseline and not save B.
    resetDatabaseStoreForTests();
    resetDatabaseChangeForTests();
    const finalAdapter = new WebSqliteAdapter('tab-close-final');
    const finalSnapshot = await finalAdapter.initialize({ initialSeed: 'empty' });

    expect(finalSnapshot.animals.find((animal) => animal.id === 'hor-animal-juniper')?.name).toBe(
      'Hollow Oak Juniper TC-D1'
    );
    expect(finalAdapter.getWipedRecoveryContext()).toBeNull();
  });
});
