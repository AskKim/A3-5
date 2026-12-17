// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Offline reloads and tab returns must not trip the crash-loop guard on a
 * clean startup. The guard writes its mark-stable callback first; the app's crash logger later
 * replaces that window callback, so the guard's clearing behaviour has to survive the replacement.
 * PART 2 — FOR AI / DEVELOPERS:
 * Red-first test for NETWORK-GAIN-LOSS-1-D. Loads `public/boot/guard.js` as a classic script,
 * overwrites the same callback the way `installGlobalCrashHandlers` does, then calls it and
 * expects the stale boot markers to be cleared.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

type GuardWindow = Window & {
  __PEDIGREE_MARK_BOOT_STABLE__?: () => void;
};

function loadBootGuard(): GuardWindow {
  const source = fs.readFileSync(path.resolve(process.cwd(), 'public/boot/guard.js'), 'utf8');
  // The guard is a classic IIFE; running it with the jsdom globals mirrors index.html load order.
  new Function('window', 'document', 'navigator', source)(window, document, navigator);
  return window as unknown as GuardWindow;
}

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
  delete (window as unknown as GuardWindow).__PEDIGREE_MARK_BOOT_STABLE__;
});

describe('boot guard — crash-loop markers after crash logger takes over mark-stable', () => {
  it('clears pending, crash and pre-reload markers when the replaced callback runs (NETWORK-GAIN-LOSS-1-D)', () => {
    vi.useFakeTimers();
    const guardWindow = loadBootGuard();
    expect(typeof guardWindow.__PEDIGREE_MARK_BOOT_STABLE__).toBe('function');

    sessionStorage.setItem('pedigree_pending_boot_ts', String(Date.now()));
    sessionStorage.setItem('pedigree_boot_crash_ts', JSON.stringify([Date.now()]));
    sessionStorage.setItem('pedigree_preboot_reload_ts', String(Date.now()));

    // Same shape as src/storage/crashLogger.ts installGlobalCrashHandlers().
    guardWindow.__PEDIGREE_MARK_BOOT_STABLE__ = () => {};

    guardWindow.__PEDIGREE_MARK_BOOT_STABLE__();

    expect(sessionStorage.getItem('pedigree_pending_boot_ts')).toBeNull();
    expect(sessionStorage.getItem('pedigree_boot_crash_ts')).toBeNull();
    expect(sessionStorage.getItem('pedigree_preboot_reload_ts')).toBeNull();
  });
});
