/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A throwaway in-memory `localStorage`, so storage suites that only need to
 * remember a few strings run in Vitest's fast `node` environment instead of booting jsdom.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Implements the six `Storage` members the production code uses. Install it with
 * `vi.stubGlobal('localStorage', createMemoryLocalStorage())`; `vi.unstubAllGlobals()` removes it.
 */
export function createMemoryLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}
