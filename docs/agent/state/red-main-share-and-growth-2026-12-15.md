SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: red main at ad351e1b — share pin and animal-page gating

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This page records the fix for the two red unit tests in Deploy to GitHub Pages run
`49569063235`, job `build`, step "Run domain unit tests" on `origin/main` at `ad351e1b`.

- **Test 1 — iOS standalone share pin.** `src/storage/__tests__/photoHydrationAndWorker.test.ts:1033`
  expected `navigator.canShare` to be called once. Commit `05014aa6` (SHARE-ANDROID-1) made the
  share attempt the truth and stopped calling `canShare`. The code is right for iOS too: on iOS
  standalone the app still sends only `{ files: [file] }` to `navigator.share`; a false `canShare`
  probe no longer blocks the attempt; an `AbortError` stays a cancel; and a real share refusal
  still raises the visible iOS Home Screen error instead of saving silently. Fixed the test
  expectation in code commit `54d473ffb` — `canShare` is not called, the share payload is
  files-only, and the refusal case now makes `navigator.share` reject. The Android share-target
  path stays pinned by `webFileActionsBranches.test.ts` ("still calls navigator.share when
  canShare answers false") and the SHARE-ANDROID-1 case in `printPreviewModes.render.test.tsx`.
- **Test 2 — animal-page launcher.** `src/components/__tests__/moduleGating.render.test.tsx:407`
  hid `healthReference` while the suite's default hidden set also hid `breeding`. `MODULE_OWNERS`
  makes `growth` follow `breeding`, so the animal page correctly hid the switched-off Growth
  Chart. The code is right and the test setup was wrong. Commit `3a68d7bd5` (landed on `main` in
  `a7a5843b1`) keeps `breeding` on while checking that hiding `healthReference` leaves the Growth
  Chart neighbour visible, with the assertion unchanged. No source code changed for this test.
- **Extra stale pin found on the merged main.** Syncing to `origin/main` `a7a5843b1` brought
  `56b6e153e`, which makes the species shows card refuse a delete that would lose typed results.
  `componentsRoutesAndPanelsTailResiduals.test.tsx:124` still clicked `Remove` on a show with
  results and expected `onDeleteShow`. Commit `d6f6a2c5d` updates that pin to expect the refusal
  alert and no delete call, plus a one-press delete check for an empty show. No shows source was
  edited.
- **Proof.** At base `ad351e1b` both tests failed (2 failed / 56 passed across the two files); on
  the pre-fix tree at `a7a5843b1` test 1 failed (1 failed / 57 passed). After `54d473ffb` the five
  focused suites passed 253 tests. Full `bun run test`, `npx tsc --noEmit`, `npm run build`,
  `npm run verify:chunks` and `npm run verify:gates` are recorded in the `bo` wire entry and the
  `AskKim/buffy` `agent/team/LANDED.md` line for this landing (moved there in Batch 4
  `a1dc8c987`). No gate, ceiling or budget moved;
  generated `KNOWLEDGE_BASE.md` refreshed its test-line count (205,436 to 205,442 in
  `54d473ffb`, to 205,449 in `d6f6a2c5d`, and 205,578 to 205,591 in the landing merge
  `16b14adab`).

## PART 2 — FOR AI / DEVELOPERS

**Test 1 decision and change.** `tryShareFileViaWebShare` in `src/utils/webFileActions.ts` now
checks only that `navigator.share`, `navigator.canShare` and `File` exist, then calls
`navigator.share({ files: [file] })`. It never calls `canShare`, and a non-abort rejection goes
through `sharePayloadOrDownload` to the iOS Home Screen error on iOS standalone and to the save
fallback elsewhere. Commit `54d473ffb` updates the iOS standalone test in
`src/storage/__tests__/photoHydrationAndWorker.test.ts`: `canShareCalls` expects length 0, the
mock `canShare` answers false, the first case still requires a files-only share payload and no
anchor click, the AbortError case still returns `cancelled`, and the refusal case makes
`navigator.share` throw `Files are not supported` and checks the files-only payload plus the
`/iOS Home Screen/i` error. The Android share-target proofs are unchanged in
`src/utils/__tests__/webFileActionsBranches.test.ts` and
`src/components/__tests__/printPreviewModes.render.test.tsx` (SHARE-ANDROID-1).

**Test 2 decision and existing fix.** `MODULE_OWNERS.growth === 'breeding'` makes
`isRouteVisibleWithHidden` hide `growth` when `breeding` is hidden; `HerdCareJournal` renders
`Growth Chart` only under `isAppRouteEnabled('growth')`. The test's hoisted `HIDDEN_MODULES` starts
with `'breeding'`, so hiding `healthReference` left the Growth Chart correctly absent. Main commit
`3a68d7bd5` already deletes `HIDDEN_MODULE_ID` (`breeding`) for that case and restores it after,
keeping every assertion; `moduleGating.render.test.tsx` passed 39/39 on `a7a5843b1`.

**Red-first evidence.**

- Worktree `/tmp/red-base` at `ad351e1b`: `npx vitest run` on the two files gave 2 failed /
  56 passed; failures at `photoHydrationAndWorker.test.ts:1033` (`expected [] to have a length
  of 1 but got +0`) and `moduleGating.render.test.tsx:407` (`Unable to find an element with the
  text /growth chart/i`).
- Current branch before `54d473ffb` at `a7a5843b1`: the same two files gave 1 failed / 57 passed
  (test 1 only).
- After `54d473ffb`: `npx vitest run` on `photoHydrationAndWorker.test.ts`,
  `moduleGating.render.test.tsx`, `webFileActionsBranches.test.ts`,
  `printPreviewModes.render.test.tsx` and `utilsFeaturesAppResiduals.test.tsx` gave 5 files /
  253 tests passed.

**Checks and landing.** The full check results and base are in the wire entry signed `bo` and
`AskKim/buffy` `agent/team/LANDED.md` (moved there in Batch 4 `a1dc8c987`); the change landed in
merge `16b14adab` (2026-12-15 15:51:42 UTC, `Merge remote-tracking branch
'origin/queue-1797349852197-5990e3e'`) via queue branch `queue-1797349852197-5990e3e` (branch head
`5990e3e40`, merging `bafa7ada0`).
