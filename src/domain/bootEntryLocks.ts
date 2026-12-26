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
 * It moved here from the retired improvement registry so the lock outlives that registry.
 * Wiring: docs/WIRING_GUIDE.md § 1 — boot hands the shell its entry files; this lock guards them.
 */
export const BOOT_ENTRY_LOCK_CHECKSUMS: Readonly<Record<string, string>> = {
  'src/main.tsx': 'b77239b90e2ab0ca96469ccd8692531d17fddc73267cc9aab3a3638a49a663dc',
  // Re-pinned 2026-12-14 for `4ad9636b8` (fix(save): show a short save-failure line where the save
  // was made): that commit added one import of `SaveFailureLine` and one render of it in App.tsx.
  // Re-pinned 2026-12-15 for NAV-UNIFY-1 (with the owner's word): the shell Settings button no
  // longer turns into a green Back on Settings, so the screen's shared Back to All Species is the
  // one way back. 69,572 -> 69,380 bytes.
  // Re-pinned 2026-12-19 for `ddb546a1c` (chore(pre-birth): fold App alert classes to keep boot
  // inside its ceiling): that intended change folded repeated alert class strings into constants
  // with no visual or behavior change, to bring the keeper boot closure back under its ceiling.
  // Keeper boot after the relock: 23 chunks / 1,212 KiB against the unchanged 29 chunks / 1,213 KiB
  // ceiling. The lock itself is unchanged — same three files, still enforced; only the bytes moved.
  // Re-pinned 2026-12-20 for `bed0d2fd6` (fix(offline-banner): add no-connection sentence and Try
  // again): that intended change added the plain offline sentence and Try again button, and hoisted
  // the manual-offline and unreachable predicates. The lock itself is unchanged — same three files,
  // still enforced; only the bytes moved.
  // Re-pinned 2026-12-21 for HERD-BANNER-WORDS-1 (with the owner's explicit request): two visible
  // Herd banner labels became plain. No logic changed; same three files remain locked.
  // Re-pinned 2026-12-21 for `91d9c7ee8` (newer-database-guard change): that change moved the
  // App.tsx bytes. Only the pin moved; the same three files are still locked.
  // Re-pinned 2026-12-21 for `0f02ded32` (sanctioned HALF-WRITE boot trim): that commit moved the
  // half-write notice off the boot path into an existing lazy chunk and trimmed boot tokens. Only
  // the App.tsx pin moved; the same three files remain locked.
  // Re-pinned 2026-12-22 for `192392e5a` (fix(behavior): clear selected animal on Herd nav):
  // that commit added one line in handlePrimaryNavClick; same three files remain locked.
  // Re-pinned 2026-12-23 for `3eafda625` (fix: add error reasons, JSON guards and timer cleanup from audits 14/15/33/35/59): that commit added comments in App.tsx; same three files remain locked.
  // Re-pinned 2026-12-24 for the audit-79 home route error boundary; same three files remain locked.
  // Re-pinned 2026-12-26 for `631959afd` (feat(home): import Muse home redesign, fix gates and tests); same three files remain locked.
  'src/App.tsx': '6aadbb04ee2a049a0490accb9f06bd2aaed6f08bf150ee78118d997c8f230fc1',
  'index.html': 'f1315fbddec105706f5aa28cccb939499e606b475bc0e91fdda43d6b79f041c2',
};
