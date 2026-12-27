// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Startup Recovery Guard card must not tell an offline keeper to reload
 * when clean files need the network. Offline it says to reconnect first; online its words stay
 * exactly as before.
 * PART 2 — FOR AI / DEVELOPERS:
 * Red-first test for OFFLINE-2-GUARD-WORDS-1. Loads `public/boot/guard.js` as a classic script with
 * three recent crash markers so the crash-loop card renders, then reads its footer in both network
 * states.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

type GuardWindow = Window & {
  __PEDIGREE_PREFLIGHT__?: {
    passed: boolean;
    wasmSupported: boolean;
    blockedReasons: string[];
  };
  __PEDIGREE_PREFLIGHT_BLOCKED__?: boolean;
  __PEDIGREE_RECORD_BOOT_CRASH__?: () => void;
  __PEDIGREE_MARK_BOOT_STABLE__?: () => void;
};

const GUARD_SOURCE = fs.readFileSync(path.resolve(process.cwd(), 'public/boot/guard.js'), 'utf8');
const OFFLINE_FOOTER =
  'You are offline. Clean files need the network. Reconnect, then press Reload Clean App.';
const ONLINE_FOOTER =
  'Next step: Reload now, or open ?emergency_reset=true anytime you need a clean cache reset.';
const EMERGENCY_ONLINE_FOOTER =
  'Ready when you are: Click below to launch The Free Pedigree Project with clean browser caches.';
const EMERGENCY_OFFLINE_FOOTER =
  'You are offline. The network is needed for this reset. Reconnect, then open the ?emergency_reset=true link again.';

type EmergencyResetMocks = {
  getRegistrations: ReturnType<typeof vi.fn>;
  unregister: ReturnType<typeof vi.fn>;
  cacheKeys: ReturnType<typeof vi.fn>;
  cacheDelete: ReturnType<typeof vi.fn>;
};

function loadCrashLoopCard(online: boolean): GuardWindow {
  document.body.innerHTML = [
    '<div id="root"></div>',
    '<div id="pedigree-preflight-guard"></div>',
  ].join('\n');
  const now = Date.now();
  sessionStorage.setItem(
    'pedigree_boot_crash_ts',
    JSON.stringify([now - 1000, now - 2000, now - 3000])
  );
  const fakeNavigator = { onLine: online };
  // The guard is a classic IIFE; running it with the jsdom globals mirrors index.html load order.
  new Function('window', 'document', 'navigator', GUARD_SOURCE)(
    window,
    document,
    fakeNavigator
  );
  return window as unknown as GuardWindow;
}

function loadEmergencyResetCard(online: boolean): EmergencyResetMocks {
  document.body.innerHTML = [
    '<div id="root"></div>',
    '<div id="pedigree-preflight-guard"></div>',
  ].join('\n');
  window.history.replaceState({}, '', '/?emergency_reset=true');
  const unregister = vi.fn().mockResolvedValue(true);
  const getRegistrations = vi.fn().mockResolvedValue([
    { scope: `${window.location.origin}/`, unregister },
  ]);
  const cacheKeys = vi
    .fn()
    .mockResolvedValue([`workbox-precache-v2-${window.location.origin}/`]);
  const cacheDelete = vi.fn().mockResolvedValue(true);
  Object.defineProperty(window, 'caches', {
    configurable: true,
    value: { keys: cacheKeys, delete: cacheDelete, open: vi.fn() },
  });
  const fakeNavigator = { onLine: online, serviceWorker: { getRegistrations } };
  new Function('window', 'document', 'navigator', GUARD_SOURCE)(
    window,
    document,
    fakeNavigator
  );
  return { getRegistrations, unregister, cacheKeys, cacheDelete };
}

function cardFooterText(): string {
  const paragraphs = Array.from(
    document.querySelectorAll('#pedigree-preflight-guard .pedigree-preflight-text')
  );
  const footer = paragraphs[paragraphs.length - 1];
  if (!footer) throw new Error('Startup Recovery Guard footer not found');
  return (footer.textContent ?? '').replace(/\s+/g, ' ').trim();
}

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  delete (window as unknown as { caches?: unknown }).caches;
  document.body.innerHTML = '';
  const guardWindow = window as unknown as GuardWindow;
  delete guardWindow.__PEDIGREE_PREFLIGHT__;
  delete guardWindow.__PEDIGREE_PREFLIGHT_BLOCKED__;
  delete guardWindow.__PEDIGREE_RECORD_BOOT_CRASH__;
  delete guardWindow.__PEDIGREE_MARK_BOOT_STABLE__;
});

describe('boot guard — Startup Recovery Guard card network words', () => {
  it('offline tells the keeper to reconnect before pressing Reload Clean App', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    const guardWindow = loadCrashLoopCard(false);

    expect(guardWindow.__PEDIGREE_PREFLIGHT__?.blockedReasons).toEqual([
      'Startup crash-loop circuit breaker tripped (3 crashes in 60s)',
    ]);
    expect(cardFooterText()).toBe(OFFLINE_FOOTER);
    expect(cardFooterText()).not.toContain('Reload now');
    expect(cardFooterText()).not.toContain('?emergency_reset=true');
  });

  it('online keeps the today footer and never shows the offline sentence', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    loadCrashLoopCard(true);

    expect(cardFooterText()).toBe(ONLINE_FOOTER);
    expect(cardFooterText()).not.toContain('You are offline.');
    expect(cardFooterText()).not.toContain('Reconnect, then press Reload Clean App.');
  });
});

describe('boot guard — Emergency Cache Reset card offline and online', () => {
  it('offline emergency reset renders the network notice without purging or unregistering', () => {
    const mocks = loadEmergencyResetCard(false);

    expect(document.querySelector('#pedigree-preflight-guard .pedigree-preflight-card')).not.toBeNull();
    expect(mocks.getRegistrations).not.toHaveBeenCalled();
    expect(mocks.unregister).not.toHaveBeenCalled();
    expect(mocks.cacheKeys).not.toHaveBeenCalled();
    expect(mocks.cacheDelete).not.toHaveBeenCalled();
    expect(cardFooterText()).toBe(EMERGENCY_OFFLINE_FOOTER);
    expect(cardFooterText()).toContain('network');
    expect(cardFooterText()).toContain('Reconnect');
    expect(document.querySelector('#pedigree-preflight-action-btn')).toBeNull();
    expect(window.location.search).toBe('?emergency_reset=true');
  });

  it('online emergency reset still purges and keeps today footer and Launch Fresh App', async () => {
    const mocks = loadEmergencyResetCard(true);

    await vi.waitFor(() => expect(mocks.cacheDelete).toHaveBeenCalledTimes(1));
    expect(mocks.getRegistrations).toHaveBeenCalledTimes(1);
    expect(mocks.unregister).toHaveBeenCalledTimes(1);
    expect(cardFooterText()).toBe(EMERGENCY_ONLINE_FOOTER);
    expect(document.querySelector('#pedigree-preflight-action-btn')?.textContent).toBe(
      'Launch Fresh App'
    );
  });
});
