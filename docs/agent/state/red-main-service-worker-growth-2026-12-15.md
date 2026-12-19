SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: red main at 1f7e23b5e — service worker landing-shell pin after HIDE-GROWTH-1

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This page records the fix for the red unit test in Deploy to GitHub Pages run `49600031376`, job
`build`, step "Run domain unit tests" on `7a003bec9`, and in the newest run `49601127548` on tip
`1f7e23b5e` (`origin/main` had already moved on to `d1533fa3a` when this page was written). Both
runs fail the same single test:

`navigation — a shell for the app, a real 404 for everything else > answers a screen with the precached landing shell when its page is not precached`

The assertion was `expected 404 to be 200` at `src/__tests__/serviceWorker.test.ts:733`.

- **Cause.** HIDE-GROWTH-1 (commit `246bd3f0f`) set `growth` to `hidden` in `MODULE_STATUS`.
  `src/sw.ts` builds its emitted screen set from visible deep-linkable routes, so `/growth/` is now
  deliberately answered with the 404 document. The test still used `/growth/` as its example of a
  visible screen whose page is not precached.
- **Fix.** Test commit `615f5a4a0` repoints the example to the active `/herd/` screen and keeps every
  assertion, the 200 status and the landing-shell fallback. It also refreshes generated
  `KNOWLEDGE_BASE.md`, moving the test-line count from 206,943 to 206,944. No source code, gate,
  ceiling or budget changed.
- **Proof.** `npx vitest run src/__tests__/serviceWorker.test.ts` failed before (1 failed / 38 passed)
  and passes after (39 passed). Full `npx vitest run` on the branch: 748 test files passed, 1 skipped
  (749); 8067 tests passed, 3 skipped (8070). `npm run verify:gates` on the merged tree with
  `origin/main` `d1533fa3a` passed (exit 0).

## PART 2 — FOR AI / DEVELOPERS

**Test and change.** The failing test is in `src/__tests__/serviceWorker.test.ts` under
`describe('navigation — a shell for the app, a real 404 for everything else')`. Its cache stub
excludes the screen's own `/index.html` so only the cached landing shell can answer. It now excludes
`/herd/`, navigates to `/herd/`, and still expects status 200, the landing-shell body, a lookup of
`${SCOPE}herd/index.html` and a lookup of `${SCOPE}index.html`. Every assertion is unchanged except
the route name. `growth` is hidden by HIDE-GROWTH-1 (`src/app/moduleHiderIds.ts`), so the hidden
screen 404 path remains pinned by the existing
"keeps the shell away from a switched-off screen even when the landing shell is cached" test
(economics). The commit also refreshes generated `KNOWLEDGE_BASE.md`, moving the test-line count
from 206,943 to 206,944.

**Red and green runs.**

- Command: `npx vitest run src/__tests__/serviceWorker.test.ts`.
- Before `615f5a4a0`: 1 failed / 38 passed (39 tests). Failure: `AssertionError: expected 404 to be
  200` at line 733.
- After `615f5a4a0`: 1 file passed, 39 passed.
- Full suite `npx vitest run`: 748 test files passed, 1 skipped (749); 8067 tests passed, 3 skipped
  (8070); exit 0.
- Gates on the merged tree (with `origin/main` `d1533fa3a` merged): `npm run verify:gates` PASS —
  exit 0.

**Landing.** Landed in merge `cc361305a` (2026-12-15 17:35:25 UTC, `Merge remote-tracking branch
'origin/queue-1797356091415-cd52025'`) through the Merge Train (`npm run land`), with the state
page and `docs/README.md` row. Queue branch `queue-1797356091415-cd52025` (branch head `cd52025bd`)
landed after syncing `origin/main`, so the CI `Run domain unit tests` step (`bun run test`) ran on
the new tip at landing time. That step was later replaced by the CI gate in
`.github/workflows/deploy-pages.yml` (`Require CI to pass for this commit before deploying`).
