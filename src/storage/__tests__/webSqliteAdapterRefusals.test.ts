/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what a raw database file import says when the browser cannot start SQLite at
 * all — a blocked download, lockdown mode, a private window with no worker. The keeper gets one plain
 * message and the app keeps running on its JSON copy.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S1 of `workorder-coverage-repo-sweep-3`. The row asked for the six dark `catch` blocks, which
 * need module mocks of the OPFS and IndexedDB helpers and cannot be reached from a public call; that
 * half is now its own row (S1b) with the mock shape named. This file takes the part that needs no
 * mocks: the two engine-absence throws in the raw-byte entry points, reached with `sql.js` refusing
 * to load and no IndexedDB, the same session `webSqliteAdapterDarkPaths.test.ts` uses.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js', () => ({
  // The loader answers with nothing at all, the way a locked-down browser leaves the adapter with
  // no engine object. A rejection would travel out of the loader instead of the adapter's own guard.
  default: () => Promise.resolve(undefined),
}));

import { WebSqliteAdapter } from '../webSqliteAdapter';

/** A 100-byte file that carries the SQLite magic, so the header check passes. */
function sqliteHeaderBytes(): Uint8Array {
  const bytes = new Uint8Array(100);
  bytes.set(new TextEncoder().encode('SQLite format 3\u0000'), 0);
  return bytes;
}

let adapter: WebSqliteAdapter;

beforeEach(async () => {
  vi.stubGlobal('indexedDB', undefined);
  adapter = new WebSqliteAdapter('s1-refusals');
  await adapter.initialize();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('raw database files without an engine', () => {
  it('inspects a real database file only after the engine loads, and says so when it cannot', async () => {
    await expect(adapter.inspectRawSqliteBytes(sqliteHeaderBytes())).rejects.toThrow(
      /engine is not available/
    );
  });

  it('refuses to import a database file for the same reason', async () => {
    await expect(adapter.importRawSqliteBytes(new Uint8Array([1, 2, 3, 4]))).rejects.toThrow(
      /engine is not available/
    );
  });

  it('keeps the workspace usable while the engine is absent', async () => {
    const snapshot = await adapter.loadSnapshot();
    // The adapter answers with a snapshot rather than throwing, so the app still opens.
    expect(snapshot).toBeTruthy();
    expect(Array.isArray(snapshot.animals)).toBe(true);
  });
});
