// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: With Manual Offline Mode on, the browser still checks the offline helper
 * once. When that download happens, the app records it and tells the keeper a newer offline helper
 * was downloaded.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect OFFLINE-SW-BROWSER-UPDATE-1. While the switch is on `initPwaUpdater` does not register the
 * worker, so the browser's own `/sw.js` check never reached the update notice. The app now watches
 * the existing registration and reads the worker's cache marker, so a download seen at any point
 * sets `offlineHelperDownloaded` and the shell shows the sentence.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPwaUpdateState, initPwaUpdater, resetPwaUpdateManagerForTests } from '../pwaUpdateManager';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';

interface FakeRegistration {
  controller: null;
  installing: { state: string; addEventListener: (type: string, fn: () => void) => void } | null;
  waiting: null;
  update: ReturnType<typeof vi.fn>;
  addEventListener: (type: string, fn: () => void) => void;
}

function installServiceWorker(registration: FakeRegistration | null) {
  vi.stubGlobal('navigator', {
    serviceWorker: {
      controller: null,
      addEventListener: vi.fn(),
      getRegistration: vi.fn(async () => registration),
    },
  });
}

function createRegistration(): {
  registration: FakeRegistration;
  fireUpdateFound: () => void;
  hasUpdateFoundListener: () => boolean;
} {
  let updateFoundHandler: (() => void) | null = null;
  const registration: FakeRegistration = {
    controller: null,
    installing: null,
    waiting: null,
    update: vi.fn(async () => undefined),
    addEventListener: (type, fn) => {
      if (type === 'updatefound') updateFoundHandler = fn;
    },
  };
  return {
    registration,
    fireUpdateFound: () => updateFoundHandler?.(),
    hasUpdateFoundListener: () => updateFoundHandler !== null,
  };
}

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('browser-owned offline helper download under Manual Offline Mode (OFFLINE-SW-BROWSER-UPDATE-1)', () => {
  it('notes a newer offline helper downloaded while the switch is on and does not register a worker', async () => {
    setManualOfflineMode(true);
    const { registration, fireUpdateFound, hasUpdateFoundListener } = createRegistration();
    installServiceWorker(registration);
    const register = vi.fn();

    initPwaUpdater(register);
    expect(register).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(hasUpdateFoundListener()).toBe(true));

    registration.installing = { state: 'installing', addEventListener: vi.fn() };
    fireUpdateFound();

    expect(getPwaUpdateState().offlineHelperDownloaded).toBe(true);
  });

  it('shows the note after a reload when the worker already left its marker in cache', async () => {
    setManualOfflineMode(true);
    const marker = new URL('__offline-helper-downloaded', document.baseURI).toString();
    const match = vi.fn(async (key: RequestInfo | URL) =>
      String(key) === marker ? new Response('1') : undefined
    );
    vi.stubGlobal('caches', { match });
    installServiceWorker(null);

    initPwaUpdater(vi.fn());

    await vi.waitFor(() => expect(getPwaUpdateState().offlineHelperDownloaded).toBe(true));
    expect(match).toHaveBeenCalledWith(
      marker,
      expect.objectContaining({ cacheName: 'pedigree-manual-offline' })
    );
  });
});
