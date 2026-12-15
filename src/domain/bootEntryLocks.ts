/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three files that make the app start — the page, the React entry and the
 * app shell — are fingerprinted here, so an accidental edit is caught instead of shipping a boot that
 * no longer matches what was tested.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `BOOT_ENTRY_LOCK_CHECKSUMS` — SHA-256 of every boot/entry file, keyed by repo-relative POSIX path.
 * Enforced by `src/domain/__tests__/modularLayerArchitecture.test.ts`; a sanctioned boot edit pins the
 * new hash with `npm run relock:boot -- --write`, which rewrites this file only.
 *
 * It moved here from `src/domain/improvementRegistry.ts` so the lock outlives that registry.
 * Wiring: docs/WIRING_GUIDE.md § 1 — boot hands the shell its entry files; this lock guards them.
 */
export const BOOT_ENTRY_LOCK_CHECKSUMS: Readonly<Record<string, string>> = {
  'src/main.tsx': 'b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc',
  // Re-pinned 2026-12-14 for `4ad9636b8` (fix(save): show a short save-failure line where the save
  // was made): that commit added one import of `SaveFailureLine` and one render of it in App.tsx.
  // The lock itself is unchanged — same three files, still enforced; only the bytes moved.
  'src/App.tsx': '954f7d4351f480d545d89bbb42e0bb206354c9e535b963b353485d9c61b86c8e',
  'index.html': 'ad0d834cb2b4cc05c23554e939322a468e8d460613b459c817b7cd716e705b83',
};
