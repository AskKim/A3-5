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
  'src/App.tsx': '5bb915ab4d778d270bf16b7a5705ccab05b72ce1add9d415283bacdbfc90f14f',
  'index.html': 'f9fc6c707663f77b596eb662622991595ae10265cf658ea39be90b1259d4179a',
};
