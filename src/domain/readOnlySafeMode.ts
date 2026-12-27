/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers when the app is in Read-Only Safe Mode. The mode can be turned
 * on by its reason flag, or by opening a link that ends in `?safe=1`. It stays on across reload
 * until the keeper explicitly exits it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure flag/query contract for Read-Only Safe Mode. localStorage calls are wrapped in try/catch so
 * private browsing or a full quota never crashes boot; a session-only memory fallback keeps the
 * mode usable when storage itself refuses writes. URL detection is read on every query so a
 * recovery link works without boot-file changes. `clearSafeMode` strips `safe=1` from the address
 * bar and clears the stored reason, so an explicit exit is the only way out.
 */
export const READ_ONLY_SAFE_MODE_STORAGE_KEY = 'pedigree.readOnlySafeMode.reason.v1';
export const READ_ONLY_SAFE_MODE_MESSAGE =
  'Read-Only Safe Mode is on — export your data first before making changes.';

let memoryReason: string | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function safeStorage(): Storage | null {
  try {
    const g = globalThis as unknown as { window?: Window; localStorage?: Storage };
    return g.window?.localStorage ?? g.localStorage ?? null;
  } catch {
    // Blocked storage in private mode or a WebView: use the session fallback.
    return null;
  }
}

function readStoredReason(): string | null {
  const store = safeStorage();
  if (!store) return memoryReason;
  try {
    return store.getItem(READ_ONLY_SAFE_MODE_STORAGE_KEY)?.trim() || null;
  } catch {
    // Storage unavailable: fall back to the in-memory reason for this session.
    return memoryReason;
  }
}

function stripSafeParamFromUrl(): void {
  try {
    const win = (globalThis as unknown as { window?: Window }).window;
    if (!win || typeof win.history?.replaceState !== 'function') return;
    const url = new URL(win.location.href);
    if (url.searchParams.get('safe') !== '1') return;
    url.searchParams.delete('safe');
    win.history.replaceState(win.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // A history write can fail in a restricted WebView; the in-memory guard still blocks writes.
  }
}

/** True when the current URL asks for safe mode with `?safe=1`. */
export function isSafeModeUrlRequest(): boolean {
  try {
    const win = (globalThis as unknown as { window?: Window }).window;
    return new URLSearchParams(win?.location.search ?? '').get('safe') === '1';
  } catch {
    // A malformed or blocked location reads as no safe-mode request.
    return false;
  }
}

/** True while safe mode is active from the stored reason or a `?safe=1` link. */
export function isSafeModeActive(): boolean {
  return getSafeModeReason() !== null;
}

/** The stored reason, `'url'` for a recovery-link request, or `null` when off. */
export function getSafeModeReason(): string | null {
  return readStoredReason() ?? (isSafeModeUrlRequest() ? 'url' : null);
}

/** Turns safe mode on and remembers the reason. Never throws. */
export function setSafeModeReason(reason: string): void {
  const value = reason.trim() || 'keeper';
  memoryReason = value;
  const store = safeStorage();
  if (store) {
    try {
      store.setItem(READ_ONLY_SAFE_MODE_STORAGE_KEY, value);
    } catch {
      // Keep the session flag even when storage refuses the write.
    }
  }
  notify();
}

/** Explicitly exits safe mode, clears storage and strips `safe=1` from the URL. Never throws. */
export function clearSafeMode(): void {
  memoryReason = null;
  const store = safeStorage();
  if (store) {
    try {
      store.removeItem(READ_ONLY_SAFE_MODE_STORAGE_KEY);
    } catch {
      // Nothing else can be done when storage is blocked.
    }
  }
  stripSafeParamFromUrl();
  notify();
}

/** Subscribes React components to safe-mode changes. */
export function subscribeSafeMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
