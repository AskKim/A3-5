// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: With Manual Offline Mode on, the app tells the offline helper (the service
 * worker) about the switch when the page starts and when the keeper flips it, so the worker can
 * serve the saved page without asking the server.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect OFFLINE-NET-1. The service worker cannot read the page's `localStorage` switch, so the
 * page sends `{ type: 'OFFLINE', on }` to the controlling worker at boot and on every toggle.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function stubController(postMessage: ReturnType<typeof vi.fn>): void {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { controller: { postMessage } },
  });
}

beforeEach(() => {
  vi.resetModules();
  localStorage.removeItem('pedigree_manual_offline_v1');
});

afterEach(() => {
  vi.resetModules();
  localStorage.removeItem('pedigree_manual_offline_v1');
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.restoreAllMocks();
});

describe('Manual Offline Mode tells the service worker (OFFLINE-NET-1)', () => {
  it('posts the switch state to the worker when the keeper flips it', async () => {
    const postMessage = vi.fn();
    stubController(postMessage);
    const { setManualOfflineMode } = await import('../storageProtection');
    postMessage.mockClear();

    setManualOfflineMode(true);
    setManualOfflineMode(false);

    expect(postMessage).toHaveBeenNthCalledWith(1, { type: 'OFFLINE', on: true });
    expect(postMessage).toHaveBeenNthCalledWith(2, { type: 'OFFLINE', on: false });
  });

  it('posts the stored switch state to the worker at page boot', async () => {
    localStorage.setItem('pedigree_manual_offline_v1', 'true');
    const postMessage = vi.fn();
    stubController(postMessage);

    await import('../storageProtection');

    expect(postMessage).toHaveBeenCalledWith({ type: 'OFFLINE', on: true });
  });

  it('does not fail when there is no controlling worker', async () => {
    const { setManualOfflineMode } = await import('../storageProtection');

    expect(() => setManualOfflineMode(true)).not.toThrow();
  });
});
