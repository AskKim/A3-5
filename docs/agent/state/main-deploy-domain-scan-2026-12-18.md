SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — main Deploy red: feature test domain terms (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The Deploy to GitHub Pages run `50311016879` failed in its `build` job at the
"Run domain unit tests" step on `main` tip `dbc4bcb5b`. The test
`src/domain/__tests__/alpha3ModularWiring.test.ts` scans every file under
`@engine/*` and `@features/*` for livestock terms, and it found them in two
feature test files:

- `src/features/csv-importer/__tests__/csvImporterArms.test.ts` used `Goat` and
  `Sheep` as enum test values.
- `src/features/document-export/__tests__/htmlPrintPackageArms.test.ts` used
  `Herd Report` as a print title.

Both files are schema-agnostic feature tests, so they should not name livestock
terms. The tests now use neutral values (`Alpha`, `Beta`, `Group Report`). Every
assertion is kept.

The Deploy build on the later tip `ad80db677` also failed on real-frame timing
tests under full-suite load: two `syncConflictHarnessPanel` cases and the
`animalEditor` focus case. The root cause was in
`src/components/__tests__/desktopPrintScript.test.ts`, in the shared jsdom
worker: it called `vi.useFakeTimers()` before saving
`window.requestAnimationFrame`, so `afterEach` restored a fake-clock frame
function after the fake timers had been turned off. Later tests in that worker
waited for a frame that could never fire. That test now saves the real frame
function before fake timers start. The `syncConflictHarnessPanel` and
`animalEditor` tests also stub `requestAnimationFrame` to run its callback
synchronously and assert the stub was called; every focus, merge and `nextPaint`
assertion is kept, and the missing-global `requestAnimationFrame` fallback case
is still exercised.

## PART 2 — FOR AI / DEVELOPERS

- **Failing run:** Deploy to GitHub Pages run `50311016879`, job `155189185593`
  ("build"), step "Run domain unit tests", failed 14:06 UTC on `dbc4bcb5b`.
- **Failing check:** `alpha3ModularWiring.test.ts` line 124 domain-term scan
  over `@engine/primitives`, `@engine/storage`, `@engine/bridge` and all
  `@features/*`.
- **Changed files:** neutral test values in `csvImporterArms.test.ts` and
  `htmlPrintPackageArms.test.ts`; no rule, assertion, skip or allowlist changed.
- **Proof:** the two changed test files and `alpha3ModularWiring.test.ts` pass;
  the full suite no longer fails on the domain-term scan.
- **Branch:** `freebuff/main-deploy-domain-scan-2026-12-18`, committed and landed
  through the Merge Train.
