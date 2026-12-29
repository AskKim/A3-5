/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small guarded helpers that read and write this browser's saved storage keys without ever throwing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Safe localStorage read/write helpers shared by the storage protection concerns under
 * `src/storage/storageProtection/`. Split unchanged out of `storageProtection.ts`, which re-exports
 * every public symbol.
 */

import { getSafeLocalStorage } from '../storageProbes';

export function readStored(key: string): string | null {
  try {
    const ls = getSafeLocalStorage();
    return ls ? ls.getItem(key) : null;
  } catch {
    // Blocked storage reads mean no stored value; callers fall back to their default.
    return null;
  }
}

export function writeStored(key: string, value?: string): void {
  try {
    const ls = getSafeLocalStorage();
    if (ls) {
      if (value === undefined) ls.removeItem(key);
      else ls.setItem(key, value);
    }
  } catch {
    // Blocked storage keeps the change in memory for this load only.
  }
}
