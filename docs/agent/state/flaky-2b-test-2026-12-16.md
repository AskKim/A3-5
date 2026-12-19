SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Flaky 2B test fix, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `fix/flaky-2b-test-2026-12-16`
**Base:** fresh `origin/main` `efcc0965006b312d18c3241fc896cf562b3490ad` (`efcc09650`)
**Verdict page checked (not edited):** [`../TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md)

## PART 1 — FOR HUMANS

**Result: the flaky 2B test is fixed. The cause was a missing wait in the test, not an app race. The file passed 10 of 10 isolated runs after the fix, the CSV/importer tests passed 52 files and 581 tests, and the full suite passed 764 files and 8,306 tests.**

### Cause

`ExternalImporterPanel` renders the `Herd Records Spreadsheet Review` heading in the same commit where `isOwnExport` becomes true. Its `useEffect` then calls `onOwnExportChange(true)`. `HubImportsPanel` receives that call, sets `ownExportStaged`, and hides the 2B lines on the next render.

The test waited only for the heading, then checked the 2B heading synchronously. When the effect had not yet flushed, the 2B heading was still in the page. This is a test-only timing gap. The app hides the 2B lines after the effect runs, and the earlier fresh-eyes browser walk already confirmed that the 2B lines are hidden for the app's own file.

### Before the fix

Ran `npx vitest run src/components/__tests__/hubImportsPanel.render.test.tsx` alone 10 times on fresh `origin/main` `efcc09650`:

- **6 passed, 4 failed.**
- Every failure was the same assertion at line 208:

```text
FAIL src/components/__tests__/hubImportsPanel.render.test.tsx > HubImportsPanel > hides the 2B lines when the staged file is the app’s own roster CSV
AssertionError: expected <div …(1)></div> to be null

- Expected:
null

+ Received:
<div
  class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-terracotta)]"
>
  2B · Other Platform Spreadsheets & JSON
</div>

 ❯ src/components/__tests__/hubImportsPanel.render.test.tsx:208:69
```

### Fix

Changed only `src/components/__tests__/hubImportsPanel.render.test.tsx`:

- The own-file test now waits for both 2B lines to be absent after it sees the `Herd Records Spreadsheet Review` heading. It still asserts the own-file badge, no `External Platform Importer` heading, no other-programs summary and no `one press` wording. No sleep and no loosened assertion.
- Added `otherProgramPreview()` and a new test, `shows the 2B lines when the staged file is another program’s CSV`. It stages a HerdBoss CSV through the 2B input, waits for the staged file's Remove button, then asserts the `External Platform Importer` heading, the 2B heading and the 2B description are shown, and the own-file badge is absent.

### After the fix

| Check | Result |
| --- | --- |
| `npx vitest run src/components/__tests__/hubImportsPanel.render.test.tsx` alone, 10 runs in a row | **10 passed, 0 failed** |
| One verbose run of the same file | **9 tests passed** (8 existing + 1 new) |
| CSV/importer tests (52 files) | **52 files passed, 581 tests passed** (was 580; the new test adds 1) |
| Full suite (`npx vitest run`) | **764 files passed, 8,306 tests passed**, 242.66 s, exit 0 |
| `npx tsc --noEmit` | exit 0 |

### Independent review — 2026-12-16

Reviewed fresh `origin/main` `1909ebfbe` read-only on code. Checked commit `2d2a2ee75` and merge `1909ebfbe` against its first parent: both show the same five files and `+144 / -3`; the merge adds no other code change.

- **Own-file wait:** the two 2B assertions moved from synchronous checks to `waitFor` with the same `queryByText` null matchers. The file has no `setTimeout`, `setInterval`, `sleep`, timeout option, delay or timer advance. No assertion was removed or weakened. The test still checks the own-file badge, no `External Platform Importer` heading, no other-programs summary and no `one press` wording.
- **Other-program test:** it finds the 2B HerdBoss input (`accept=".zip,.csv,.tsv,.json"`), stages `other-program.csv` with `Name,Species\nClover,Rabbit\n`, waits for `Remove other-program.csv`, then checks the `External Platform Importer` heading, the 2B heading and the 2B description are shown, and the own-file badge is absent. It proves the lines are shown for another program's CSV.
- **Runs on fresh `origin/main` `1909ebfbe`:** `hubImportsPanel.render.test.tsx` alone, 5 runs: **5 passed, 0 failed**. CSV/importer set once: **52 files passed, 581 tests passed**.
- **Finding:** nothing is off. The fix is test-only, and the added wait tests the 2B lines themselves.

This review added only this section. No code, test, README, verdict or `TAG_READINESS` changed; no wire entry was signed.

### Files touched and scope

This page, the test file `src/components/__tests__/hubImportsPanel.render.test.tsx`, the two README index rows, and the generated `KNOWLEDGE_BASE.md` test line count (`214,680` → `214,741` lines). No app code changed. `docs/agent/known-red-tests.json` stays empty. `docs/agent/TAG_READINESS_2026-12-14.md` was not edited and no verdict was changed. No wire entry was signed.

## PART 2 — FOR AI / DEVELOPERS

- **Base and branch:** branch cut from fresh `origin/main` `efcc0965006b312d18c3241fc896cf562b3490ad` (`efcc09650`).
- **Cause detail:** `src/components/ExternalImporterPanel.tsx` computes `isOwnExport = isOwnHerdRosterExportPreview(preview, csvColumnMapping)` and calls `onOwnExportChange?.(isOwnExport)` in a `useEffect`. `src/components/hub/HubImportsPanel.tsx` stores that value in `ownExportStaged` and hides the 2B heading and description when it is true. The heading appears before the passive effect updates the parent. The test's `waitFor` on the heading resolved before that parent update in 4 of 10 isolated runs.
- **Test change:** `src/components/__tests__/hubImportsPanel.render.test.tsx`:
  - Added `otherProgramPreview()` with two columns (`Name`, `Species`) so `isOwnHerdRosterExportPreview` returns false.
  - Own-file test now awaits `screen.queryByText(/2B · Other Platform Spreadsheets/i)` being null and `screen.queryByText(/Other programs’ spreadsheets and JSON pedigrees/i)` being null.
  - New test stages `other-program.csv` through the HerdBoss input (`accept=".zip,.csv,.tsv,.json"`), waits for `Remove other-program.csv`, then checks the 2B heading and description are shown and the own-file badge is absent.
- **Run counts:** before fix 6 pass / 4 fail in 10 isolated runs; after fix 10 pass / 0 fail in 10 isolated runs; CSV/importer 52 files / 581 tests passed; full suite 764 files / 8,306 tests passed in 242.66 s; `npx tsc --noEmit` exit 0.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:decisions`, `npm run verify:gates` and `git diff --check` all passed. `npm run verify:gates` first failed on `verify:knowledge-base`; `npm run knowledge:write` updated the generated test line count in `KNOWLEDGE_BASE.md` from `214,680` to `214,741`.
- **Files touched:** `src/components/__tests__/hubImportsPanel.render.test.tsx`, `docs/agent/state/flaky-2b-test-2026-12-16.md`, `docs/README.md`, `docs/agent/README.md`, `KNOWLEDGE_BASE.md`. No app code, gate, deploy file, decision row, verdict or `TAG_READINESS` file changed; no wire entry signed.
- **Next exact step:** none.
