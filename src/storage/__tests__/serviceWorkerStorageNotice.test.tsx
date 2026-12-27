// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The page-side bridge for service-worker cache quota failures: the lazy startup module listens
 * for the worker's message, routes it through the one storage-failure reporter, and clears any
 * dismissal so the full-storage banner shows again.
 */
import 'fake-indexeddb/auto';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import {
  isStorageFullBannerDismissed,
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  writeStorageFullKnown,
} from '../storageProtection';

let messageHandler: ((event: MessageEvent) => void) | undefined;

beforeAll(async () => {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      addEventListener: (type: string, handler: (event: MessageEvent) => void) => {
        if (type === 'message') messageHandler = handler;
      },
    },
  });
  await import('../coldStoreMigration');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('service-worker storage notice', () => {
  it('shows the full-storage sentence and clears dismissal when the worker reports quota', async () => {
    window.localStorage.clear();
    writeStorageFullKnown();
    const hook = renderHook(() =>
      useWorkspaceStore({ storageAdapter: createMemoryStorageAdapter(makeEmptySnapshot()) })
    );
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false), { timeout: 10_000 });

    hook.result.current.clearErrorMessage();
    expect(isStorageFullBannerDismissed()).toBe(true);

    messageHandler?.(
      new MessageEvent('message', {
        data: {
          type: 'PEDIGREE_STORAGE_WRITE',
          actionLabel: 'save offline files',
          message: 'The quota has been exceeded.',
        },
      })
    );

    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    expect(readStorageFullKnown()).toBe(true);
    expect(isStorageFullBannerDismissed()).toBe(false);
    hook.unmount();
  });
});
