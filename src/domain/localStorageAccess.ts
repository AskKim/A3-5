/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds the browser's saved settings box for the preference screens that keep
 * a small choice on this device; it answers "no box" when the browser blocks it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One shared probe for the domain preference helpers that read and write `localStorage` through a
 * small storage shape (`getItem` / `setItem`). Consolidates the eleven private copies the
 * `scan:duplicate-helpers` list named (2026-12-29 triage). Returns `null` when storage is missing
 * or probing it throws; every caller treats `null` and `undefined` alike.
 */

/** The storage shape the domain preference helpers read and write. */
export interface DomainPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  /** Present on real `localStorage` and on adapters that let a saved preference be cleared. */
  removeItem?(key: string): void;
}

/**
 * The host's `localStorage` when it exists and has both methods the preference helpers call,
 * otherwise `null`. Never throws.
 */
export function getDefaultLocalStorage(): DomainPreferenceStorage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const candidate = (globalThis as { localStorage?: unknown }).localStorage;
    if (
      !candidate ||
      typeof (candidate as DomainPreferenceStorage).getItem !== 'function' ||
      typeof (candidate as DomainPreferenceStorage).setItem !== 'function'
    ) {
      return null;
    }
    return candidate as DomainPreferenceStorage;
  } catch {
    // Storage probe: unavailable storage means the caller's default applies.
    return null;
  }
}
