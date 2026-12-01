// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The warning has to reach the screen the app actually renders — the mounted store
 * that the shell reads — and Dismiss has to get it out of the way without hiding anything else.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * End-to-end at the store boundary: a real `sql.js` database stamped `SQLITE_SCHEMA_VERSION + 1` is
 * booted through `WebSqliteAdapter` into `useWorkspaceStore`, and the store's public `errorMessage` —
 * the value `App.tsx` renders in its single error/notice banner — must carry the warning and go null
 * when `clearErrorMessage` (the banner's Dismiss button) is pressed. The precedence rules live in
 * `startupSchemaNotice.test.ts`; this file proves the wiring into the store's public surface.
 */

import 'fake-indexeddb/auto';
import path from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { SQLITE_SCHEMA_VERSION } from '../../storage/webSqliteAdapter';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { bootAdapter } from './support/newerSchemaDatabase';

const NEWER_VERSION = SQLITE_SCHEMA_VERSION + 1;

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(userVersion: number) {
  const adapter = await bootAdapter(userVersion, `store-notice-${userVersion}`);
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 20_000 });
  return view;
}

describe('useWorkspaceStore — newer-schema boot notice', () => {
  it('shows the notice as the store error message and clears it when Dismiss is pressed', async () => {
    const view = await bootStore(NEWER_VERSION);

    expect(view.result.current.errorMessage).toContain('newer version of the app');
    expect(view.result.current.errorMessage).toContain(`SQLite schema v${NEWER_VERSION}`);

    act(() => {
      view.result.current.clearErrorMessage();
    });

    await waitFor(() => expect(view.result.current.errorMessage).toBeNull());
  });

  it('leaves the banner empty for a database this build wrote', async () => {
    const view = await bootStore(SQLITE_SCHEMA_VERSION);

    expect(view.result.current.errorMessage).toBeNull();
    expect(view.result.current.snapshot?.speciesProfiles.length ?? 0).toBeGreaterThan(0);
  });
});
