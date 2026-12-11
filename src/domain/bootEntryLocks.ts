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
  'src/App.tsx': 'd285bde2fabf9b649e585c58e20c8f775b60d019fee0a8657028f74461862aa2',
  'index.html': '6d7b40449eaf65f6f8c70d8b8c86dbabddeea908dbf5912e2aa46787506bb02a',
};
