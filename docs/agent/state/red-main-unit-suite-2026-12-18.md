SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — red main unit suite on 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and base.** Urgent fix on fresh `origin/main` `c71eb2497` (CI run `50243758033`, job
  "Test, Typecheck & Build" `154962307508`, step "Verify no unit test fails that is not on the
  known-red list", exit 1). Branch `fix/red-main`.
- **What failed.** The whole unit suite on `c71eb2497` had 6 failing tests in 5 files:
  `hiddenOmissionPlan.test.ts` (2), `modularLayerArchitecture.test.ts`, `utilsFeaturesAppResiduals.test.tsx`,
  `reportsJournalBench.render.test.tsx` and `storageBacklogResiduals.test.ts`.
- **Why each one failed, and the fix.**
  - **Hidden omission plan (2 tests, test-only).** `ADMIN-QUICK-ADD-1` added `AdminQuickAddPanel` to the
    `admin` mounted panels, so `hiddenBuildStubs(['admin'])` and the shipped stub list now carry it.
    Updated both exact expected lists in `src/app/__tests__/hiddenOmissionPlan.test.ts` and named the
    new panel in the comment.
  - **Boot-entry lock (test lock, real app edit).** `84b683d3d` changed `src/App.tsx` to show
    `pwaUpdate.applyError` and did not relock it. At `ca4598242`, `npm run relock:boot -- --write`
    pinned `src/App.tsx` `824b7d36…` in `src/domain/bootEntryLocks.ts` and the
    `EXTRACTION_INVENTORY.md` §0.2 line. That App pin was true at `ca4598242`; after `9eeb5ad8e`
    changed `src/App.tsx`, `src/domain/bootEntryLocks.ts:25` and `EXTRACTION_INVENTORY.md:17` hold
    `145a044b48c313c58cab6e5d728e6695db3a387fe316d470da7d007766fe387d`, so App now passes.
  - **Lazy-route diagnostic (test-only).** `aca0f01e4` made the chunk-reload diagnostic name the
    route: `Reloading for outdated chunk "Herd".` The test still expected the old `Reloading app once`.
    The test now expects the full new message.
  - **Reports header (test-only).** The report header shows the weight-unit short label
    `Pounds & Oz` (the no-slash display decision); the test still expected `lbs / oz`. The test now
    matches `28 reports · Unit: Pounds & Oz` and still rejects `lbs_oz`.
  - **Crash-log IndexedDB test (test fixture fault).** The test wrote an entry dated
    `2026-12-11T00:00:00.000Z`, which fell outside the 7-day retention window on 2026-12-18, so
    `listDiagnosticLogs()` filtered it out. The test now stamps that entry at `Date.now()`.
  - **Print-script tests (DOM cleanup fault, found after merging newer main).** Both
    `desktopPrintScript` test files put `<main id="print-root">` in `document.body` and left it
    behind, so `herdLightboxes.render.test.tsx` in the shared jsdom worker found a stray `<h1>Pedigree</h1>`
    when it asked for `queryByText(/./)`. Both files now clear `document.body` and `document.head` in
    `afterEach`.
- **Proof (measured at `c9a75c6d4`).** Before the edits the full suite found those 6 failures
  (`8811` tests, `6` failed, exit 1); the 5 focused files then passed `186/186`, and the full suite
  passed `8811` tests with `0` failed. `npm run verify:test-baseline -- --results
  coverage/vitest-report.json` passed.
- **What is still open (fresh tip `2b4a66046`, 2026-12-19).** `184ffd89a` (2026-12-19 07:11:09 UTC,
  "Use Task wording instead of Chore across keeper copy") changed `index.html` after `93aac205a`
  pinned it to `e16ac3f5…`, without relocking. The focused five files print `Test Files 1 failed |
  4 passed (5)` and `Tests 1 failed | 185 passed (186)`, exit 1:
  `modularLayerArchitecture.test.ts:199` expects `index.html`
  `e16ac3f57b66042e8f1ff5d718a4869020d8049e4f8305970f462b2db9d8ffd1` and receives
  `a05edcb972da94c16bd7fcf19fb46777ed28b37df269d22486e252f771dc351c`. `npm run relock:boot` exits 1
  (`src/main.tsx ok`, `src/App.tsx ok`, `index.html CHANGED`,
  `EXTRACTION_INVENTORY.md §0.2 is stale for: index.html`). The next step is
  `npm run relock:boot -- --write` and land the relock; this docs-only page does not change code.
- **Known-red list.** Not changed: `docs/agent/known-red-tests.json` stays `[]`; none of these was a
  flaky or accepted red test.
- **Never touched.** `docs/agent/known-red-tests.json`, `prompts/master_system_prompt.md`, the
  scorecard, deploy files, budgets, the keep-off list and `AskKim/Pedigree`.

## PART 2 — FOR AI / DEVELOPERS

**Failing tests on `c71eb2497` before the fix:**

- `src/app/__tests__/hiddenOmissionPlan.test.ts > hidden module stubs > follows an owner: hiding admin stubs its header button and no child panel of its own` — expected `[AdminHeaderButton]`, received `[AdminHeaderButton, AdminQuickAddPanel]`.
- same file > `names the stub the shipped build applies right now` — expected 24 export names, received 25 (extra `AdminQuickAddPanel`).
- `src/domain/__tests__/modularLayerArchitecture.test.ts > Modularity baseline… > enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html` — `src/App.tsx` actual `824b7d36754b59ba38493905c721432c31bc7c4928076442dc7f3273a3cd3327` vs registered `fdfb05ed7cbc87358c0dafcbb6e1ef27baaec6e2fee8defce283024d8472562a`.
- `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx > lazyRoute residuals > runs the before-reload hook and then reloads once` — expected message to contain `Reloading app once`, received `Reloading for outdated chunk "Herd".`.
- `src/components/__tests__/reportsJournalBench.render.test.tsx > ReportsScreen > lists the report catalog and switches species` — expected `/28 reports · Unit: lbs \/ oz/`, received `ReportsRabbit Only · 28 reports · Unit: Pounds & Oz…`.
- `src/storage/__tests__/storageBacklogResiduals.test.ts > the crash-log config, ring buffer and IndexedDB store > persists, lists and clears diagnostic entries through IndexedDB` — `expected false to be true` at line 1003; the entry's fixed timestamp was older than the 7-day cutoff.

**Files changed.** `src/app/__tests__/hiddenOmissionPlan.test.ts`,
`src/domain/__tests__/modularLayerArchitecture.test.ts` untouched, `src/domain/bootEntryLocks.ts`,
`EXTRACTION_INVENTORY.md`, `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx`,
`src/components/__tests__/reportsJournalBench.render.test.tsx`,
`src/storage/__tests__/storageBacklogResiduals.test.ts`,
`src/components/__tests__/desktopPrintScript.test.ts`,
`src/domain/__tests__/desktopPrintScript.test.ts`, `KNOWLEDGE_BASE.md` (regenerated), this state
page, README rows and the wire entry.

**Checks (measured at `c9a75c6d4`).** Focused 5 files `186/186`; full suite `8811` tests, `0` failed; `npm run verify:test-baseline -- --results coverage/vitest-report.json` PASS; `npx tsc --noEmit` exit 0; `npm run relock:boot` PASS; `npm run verify:gates` PASS (after the doc rows); CI step script `npm run verify:test-baseline` PASS. At fresh tip `2b4a66046` (2026-12-19), the focused five files are `185/186` (exit 1, `modularLayerArchitecture.test.ts:199` on the stale `index.html` lock after `184ffd89a`) and `npm run relock:boot` exits 1 (`index.html CHANGED`, registered `e16ac3f5…`, actual `a05edcb9…`, `EXTRACTION_INVENTORY.md §0.2` stale).
