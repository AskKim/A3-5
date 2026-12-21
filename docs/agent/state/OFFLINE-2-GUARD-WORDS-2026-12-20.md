SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Startup Recovery Guard offline words (2026-12-20)

**Last-Edited Timestamp:** 2026-12-21
**Job:** OFFLINE-2-GUARD-WORDS-1, from Bea on 2026-12-20: make the Startup Recovery Guard card tell an offline keeper to reconnect before pressing Reload Clean App.
**Base:** fresh `origin/main` `9685059ff` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

Before this change, the Startup Recovery Guard card showed the same footer online and offline:

> Next step: Reload now, or open **?emergency_reset=true** anytime you need a clean cache reset.

Offline, Reload Clean App cannot fetch the clean files the card just purged, so that sentence sent the keeper round a loop.

Now the card reads the network at the point it is built, using the same check as the file already uses at line 374: `typeof navigator !== 'undefined' && navigator.onLine === false`.

- **Offline:** `You are offline. Clean files need the network. Reconnect, then press Reload Clean App.`
- **Online:** unchanged — `<strong>Next step:</strong> Reload now, or open <strong>?emergency_reset=true</strong> anytime you need a clean cache reset.`

The `?emergency_reset=true` sentence is dropped offline on purpose. That path still clears Service Worker scripts and caches offline, but its own card then says fresh scripts can load and offers **Launch Fresh App**. Offline, clean files still cannot be fetched, so that card would send the keeper back to the same wall. The offline footer therefore gives only the reconnect step.

The badge, title, both bullets, button label `Reload Clean App`, reload action and `__PEDIGREE_PREFLIGHT__` shape are unchanged.

## PART 2 — FOR AI / DEVELOPERS

**Change.** `public/boot/guard.js` now sets `var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;` inside the `recentCrashes.length >= MAX_CRASHES` branch, then picks the crash-loop card's `footerHtml` with `isOffline ? offline : online`.

**Budget trim.** The new sentence first pushed the dev preview precache from 4957 KiB to 4958 KiB, over the 4957 KiB ceiling. No ceiling was raised. The same file was trimmed with no behaviour change: `parseTsList` and `filterRecentTs` now use `Array.filter`, `purgeSwAndCachesPreservingDb` uses `map` and `Promise.all(tasks).then(onDone, onDone)`, `renderNoticeCard` builds bullets with `map` and `join`, and the offline footer is plain text. Measured result: dev preview boot 1215 KiB before and after, keeper boot 1212 KiB before and after; dev preview precache 4957 KiB before and after, keeper precache 4605 KiB before and after.

**Test.** New `src/storage/__tests__/bootGuardOfflineCard.test.ts` follows the classic-script harness in `src/storage/__tests__/bootGuardNetworkGainLoss.test.ts`: it loads `public/boot/guard.js` with three recent crash timestamps, renders the card, and checks both network states. Red first on current main: offline test failed (received the old `Next step: Reload now...` footer), online test passed. After the fix both pass and online never shows the offline sentence.

**Checks.**

- New test plus `src/storage/__tests__/bootGuardNetworkGainLoss.test.ts` and `src/app/__tests__/launchIntroGuard.test.ts`: PASS — 3 files, 6 tests.
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS — every gate green.
- `npm run verify:bundle-budget`: PASS — no ceiling raised; dev preview 115 chunks / 674 edges / 136 entries / 4957 KiB, boot 23 chunks / 1215 KiB; keeper 107 chunks / 619 edges / 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB.
- `git diff --check`: clean.
- `verify:android`: not run (not needed for this guard-only change; no Android wrapper file touched).

**Browser look.** Card opened at 390 × 844 and 1280 × 900, online and offline: offline footer read the reconnect sentence, online footer read the original `Next step: Reload now...` sentence; badge, title, bullets and button matched in all four views; no sideways scroll at either width (card width 358 at 390, 560 at 1280).

**Files changed.** `public/boot/guard.js`, `src/storage/__tests__/bootGuardOfflineCard.test.ts`, `docs/agent/state/OFFLINE-2-GUARD-WORDS-2026-12-20.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and regenerated `KNOWLEDGE_BASE.md`.
