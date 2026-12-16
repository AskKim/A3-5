SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: red Deploy to GitHub Pages suite, 2026-12-15-b

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `fix/red-deploy-suite-2026-12-15-b`, cut from fresh `origin/main` `3c367f33b`
(2026-12-16T00:17:19Z).
**Code commits:** `6e1876e66` (pin the judge notebook `upcoming` fixture date) and `a4e151aeb`
(read `BASE_URL` directly so the whole Vite env object stays out of boot).

## PART 1 — FOR HUMANS

### The red suite and the stale preview

The owner reported the Pages deploy red and the live preview stale. The live manifest at
`https://askkim.github.io/A3-5/build.json` still served `assets/index-D2rcbpu9.js` from commit
`0aa97198` (built `2026-12-15T23:34:22.344Z`), while `main` was at `3c367f33b`.

The Deploy to GitHub Pages failures had **two independent causes**, not one:

1. **Unit test red after UTC midnight.** On fresh `origin/main` `3c367f33b`, the full `bun run test`
   failed exactly one test of 8274:
   `src/components/__tests__/judgeNotebook.render.test.tsx` > `JudgeNotebookScreen activation and
   overview` > `filters the show pipeline by search, bid, contract and timeframe`. The assertion at
   baseline line 268, `expect(screen.getByText('Tri-County Spring')).toBeTruthy()`, raised
   `TestingLibraryElementError: Unable to find an element with the text: Tri-County Spring.` after
   the test chose the `upcoming` timeframe. This same single failure is what CI run `49681641780`
   on `e8427cc85` saw at the step **Run domain unit tests**, and the same test failed on
   `dab4ad789` and `3c367f33b`. It is not flaky: the focused file failed identically alone (1
   failed / 8 passed) as it did in the full suite. **Verdict: stale wall-clock fixture, not a
   regression.** The fixture show `Tri-County Spring` has `showDateIso: '2026-12-15'`;
   `filterJudgeAssignments` in `src/domain/judgeNotebook.ts` defaults `today` to `todayDateIso()`
   and the `upcoming` branch rejects `end < today`. The sandbox and CI clock had passed UTC midnight
   into 2026-12-16, so the show correctly turned past. BCS (`09ee0df91`), Evans wording
   (`31e92b57a`) and Home order (`0aaa0863d`) were checked first and do not touch this test or
   filter. `6e1876e66` pins `Date` to `2026-12-15T12:00:00.000Z` in this test only and restores
   timers in `finally`; every assertion and all source behavior are unchanged. Focused file: 9
   passed.

2. **Build red before midnight at `verify:chunks`.** CI runs `49676488309` on `3ec5f52e9` and
   `49677885508` on `6f77f0f99` passed the unit tests (8271 passed, 3 skipped) and failed in the
   build step **Build subpath-safe production bundle (Bun CLI --base)** at `bun run verify:chunks`:
   `boot closure size: 1218KiB exceeds the 1217KiB budget — biggest file: index-zNd2n20B.js
   (372 KiB)` (and `index-Dqq7b95O.js` on `6f77f0f99`). Reproduced locally with the deploy env
   including `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, the boot closure sum was **1,246,332 B**
   against the unchanged **1,246,208 B** cap (1217 KiB, keeper 1213 KiB + the owner's 4 KiB dev
   preview allowance) — **124 B over**, and 384 B heavier than the last passing deploy build
   (`0aa97198`, same env, 1,245,948 B). The growth came from the BCS `09ee0df91` landings (schema
   v18 mapper/writer/SQL strings in `storage-sqlite`, the allowlisted `bodyConditionScale` sync
   field in `inputSanitization`, and the new lazy `bodyConditionScale` chunk path in the entry).
   **Verdict: real bundle regression, fixed in source; no ceiling was raised.** The specific
   waste was in `src/engine/storage/storageNamespace.ts`: `readRuntimeBaseUrl()` read
   `(import.meta as unknown as { env?: ... })?.env`, which prevented Vite's static replacement and
   embedded the entire env object — including the public OAuth client ID — in the boot
   `offThreadWorkerClient` chunk (84,545 B). Commit `a4e151aeb` reads
   `import.meta.env.BASE_URL` directly as the other storage modules do. `offThreadWorkerClient`
   dropped to 84,287 B; boot closure dropped 258 B to **1,246,074 B**, 134 B under the cap.
   `scripts/chunk-budget.json` and `deploy-pages.yml` were not touched.

### Proof on the branch

- Full `bun run test` on this branch: PASS — 762 test files passed (762), 8274 tests passed
  (8274), duration 237.04 s. The one baseline failure is gone and no other test failed.
- Deploy-env build (`BASE_PATH=/A3-5/ NODE_ENV=production GITHUB_PAGES=true
  GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5
  VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID=... bun run build --base="$BASE_PATH" && bun run
  verify:chunks`): PASS — 115 chunks, 672 static edges, 131 precache entries / 4395 KiB, boot 25
  chunks / 1217 KiB, boot bytes 1,246,074 B vs 1,246,208 B cap.
- `bun run verify:bundle-budget`: PASS — dev preview 1217 KiB boot, keeper 1212 KiB boot (book
  ceiling unchanged).
- `bun run lint:code`: PASS, 0 errors (842 existing warnings).
- `bun run verify:engine`: PASS. `bun run verify:extraction`: PASS (52 files / 656 tests).
- `bun run verify:gates`, `bun run audit:docs -- --check`: recorded after the state page is indexed.

### Landing and deploy watch

The branch lands through the merge train. The Deploy to GitHub Pages run for the landed commit and
the refreshed `build.json` entry/commit are recorded here once the run finishes.

## PART 2 — FOR AI / DEVELOPERS

**Failing test record (fresh `3c367f33b`):**

- Command: `bun run test` (same as CI `Run domain unit tests`).
- Result: `Test Files 1 failed | 761 passed (762)`, `Tests 1 failed | 8273 passed (8274)`.
- File/test: `src/components/__tests__/judgeNotebook.render.test.tsx` >
  `JudgeNotebookScreen activation and overview` > `filters the show pipeline by search, bid,
  contract and timeframe`.
- Assertion: `TestingLibraryElementError: Unable to find an element with the text: Tri-County
  Spring.` from `expect(screen.getByText('Tri-County Spring')).toBeTruthy()` (baseline line 268)
  after setting `Filter by timeframe` to `upcoming`.
- Focused before fix: `npx vitest run src/components/__tests__/judgeNotebook.render.test.tsx` — 1
  failed / 8 passed (9); focused after `6e1876e66`: 9 passed.
- Relevant code: `src/domain/judgeNotebook.ts:557` (`const today = filter.todayIso ||
  todayDateIso()`), `:574-577` (`timeframe === 'upcoming'`, rejects `end < today` or
  Completed/Declined/Cancelled); fixture `showDateIso: '2026-12-15'` in the test.
- CI evidence: run `49681641780` on `e8427cc85` failed at `Run domain unit tests` with this test;
  runs `49680540893` (`dab4ad789`) and `49682246809` (`3c367f33b`) failed the same step and test.
  Runs `49676488309` (`3ec5f52e9`) and `49677885508` (`6f77f0f99`) passed unit tests and failed in
  `Build subpath-safe production bundle (Bun CLI --base)` at `verify:chunks` with
  `boot closure size: 1218KiB exceeds the 1217KiB budget — biggest file: index-zNd2n20B.js
  (372 KiB)` / `index-Dqq7b95O.js`.

**Build and bundle record:**

- Reproduced deploy env boot sum before fix: 1,246,332 B; cap `1217 * 1024 = 1,246,208 B`; over by
  124 B (`verify:chunks` FAIL, boot 1218 KiB after ceil). Prior passing `0aa97198` with the same env
  measured 1,245,948 B (260 B under cap).
- Cause: `src/engine/storage/storageNamespace.ts` `readRuntimeBaseUrl()` used a cast instead of
  direct `import.meta.env` access; Vite left an object literal with every env key, including
  `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, in every chunk importing the shared storage namespace.
  The boot occurrence was in `offThreadWorkerClient-*.js` (84,545 B → 84,287 B with `a4e151aeb`).
  Fix commit `a4e151aeb`: `return import.meta.env.BASE_URL || '/';`. No budget, allowlist,
  ceiling or deploy workflow change.
- After fix with the deploy env: boot sum 1,246,074 B (134 B under cap), 25 boot chunks / 1217 KiB,
  `verify:chunks` PASS; `verify:bundle-budget` PASS both directions (dev preview 1217 KiB, keeper
  1212 KiB).

**State page bookkeeping:** rows added to `docs/README.md` and `docs/agent/README.md`. No wire
entry or signature was made for this job.
