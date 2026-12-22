// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the phone says it is online but its requests fail, a save stays on the
 * device and is not sent. The toast must say that, and the screen must show the not-connected state
 * that drives the offline banner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A failed request while `navigator.onLine` stays true must mark connectivity unreachable, and the
 * care-log save notice must tell the truth: saved on this device only, not sent. Before this, the
 * failed request was swallowed, no offline banner appeared, and the toast still said
 * `Weight Check logged.`.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  getConnectivitySnapshot,
  resetConnectivityStateForTests,
} from '../../storage/storageProtection';
import { checkForPwaUpdateNow } from '../../storage/pwaUpdateManager';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
});

describe('a save while requests fail but navigator.onLine stays true', () => {
  it('marks the app unreachable and says the work is on this device only and was not sent', async () => {
    resetConnectivityStateForTests();
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

    const adapter = createMemoryStorageAdapter(
      makeEmptySnapshot({ animals: [makeAnimal('animal-1', { weightGrams: 3000 })] })
    );
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });

    await act(async () => {
      await checkForPwaUpdateNow();
    });

    const connectivity = getConnectivitySnapshot();
    expect(connectivity.navigatorOnline).toBe(true);
    expect(connectivity.isEffectivelyOnline).toBe(false);
    expect(connectivity.reason).toBe('captive_or_unreachable');

    let ok = false;
    await act(async () => {
      ok = await view.result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'animal-1',
        dateIso: '2026-12-21',
        type: 'Weight Check',
        title: 'Offline weigh-in',
        weightGrams: 3200,
        showLegEarned: false,
        notes: '',
      });
    });

    expect(ok).toBe(true);
    expect(view.result.current.statusMessage).toBe(
      'Weight Check saved on this device only. Not sent.'
    );
    expect(view.result.current.statusMessage ?? '').not.toMatch(/logged\./i);
    expect(view.result.current.snapshot?.careLogs).toHaveLength(1);
  });
});
