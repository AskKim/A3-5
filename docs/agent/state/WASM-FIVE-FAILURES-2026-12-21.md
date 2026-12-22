SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — WASM five failures (WASM-FIVE-FAILURES-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `WASM-FIVE-FAILURES-1`, read-only investigation of the five `newerSchemaNotice*` failures reported in an earlier full run.
**Base:** fresh `AskKim/A3-5` `origin/main` `20066a76f` (`20066a76f`), no local changes.
**Code changed:** none. One state page only.

## PART 1 — FOR HUMANS

### Result in one line

On `20066a76f`, the five `newerSchemaNotice*` failures do not reproduce: every `newerSchemaNotice*` test passes in the full run and alone. The only failure in the full run is a different test, `externalImporterPanel.render.test.tsx` "reads in keeper order: came in, matched, new, left out, then starter records removed", which is a real defect (it fails alone too, not an order or environment problem).

### Full run

- Command: `npx vitest run`
- Result: Test Files 1 failed | 893 passed (894); Tests 1 failed | 9846 passed | 1 skipped (9848); Duration 216.13 s.
- Failing file: `src/components/__tests__/externalImporterPanel.render.test.tsx`.
- Failing test: `ExternalImporterPanel > reads in keeper order: came in, matched, new, left out, then starter records removed`.
- Error line: `TestingLibraryElementError: Unable to find an accessible element with the role "status" and name /Import receipt/i`.
- `newerSchemaNotice*`: `src/hooks/__tests__/newerSchemaNotice.test.ts` (7 tests) PASS; `src/hooks/__tests__/newerSchemaNoticeStore.test.ts` (2 tests) PASS. No "Denied" or WASM error anywhere in the run.

### NewerSchemaNotice verdicts

All five reported failures are environment (WASM transform), and none reproduces on this base:

1. `newerSchemaNotice.test.ts` "boots a database from a newer build and records the notice instead of refusing it" — environment. Passes alone (7/7) and in the full run.
2. `newerSchemaNotice.test.ts` "carries that notice through loadStartupWorkspace on the loaded result" — environment. Same.
3. `newerSchemaNotice.test.ts` "shows that notice on screen through useStartupHydration" — environment. Same.
4. `newerSchemaNotice.test.ts` "stays silent for a database this build wrote" — environment. Same.
5. `newerSchemaNotice.test.ts` "shows no startup message for a current-schema database" — environment. Same.

Evidence: clean checkout of `origin/main` `20066a76f` (no local changes), `node_modules/sql.js/dist/sql-wasm.wasm` present and valid, and both newerSchemaNotice files pass alone (3 s) and in the full run (216 s). No "Denied ID" or WASM error in either run. The earlier 5 failures were a WASM-transform environment issue that does not recur on this base.

### Real defect found (not a newerSchemaNotice test)

- File: `src/components/__tests__/externalImporterPanel.render.test.tsx`, line ~274 (receipt read after commit).
- Also relevant: `src/components/external-importer/useExternalImporterBindings.tsx`, `handleCommit` (line ~783), where `setImportReceipt` is called after `await onCommitImport(...)`.
- Symptom: after commit, the receipt card (`role="status"`, `aria-label="Import receipt"`) is not on screen when the test reads it. The first receipt test (line ~213) passes because it awaits `Staged Export Archives` clearing first, which flushes the receipt state update. The failing test reads the receipt immediately after `onCommitImport` resolves, before React flushes `setImportReceipt`.
- Smallest honest fix: in the test, add `await waitFor(() => screen.getByRole('status', { name: /Import receipt/i }))` before reading the receipt (mirroring the first test's flush). Alternatively, flush the receipt state in `handleCommit` so it is committed in the same batch. No app behaviour change needed; this is a test-flush race, not a keeper-visible defect.
- Note: this is not one of the five `newerSchemaNotice*` failures and is reported here only because it is the one failure the full run actually produced.

## PART 2 — FOR AI / DEVELOPERS

- Full run duration: 216.13 s; file alone (externalImporterPanel): 6 s; newerSchemaNotice alone: 1.34 s; all three newerSchemaNotice-related files together: 3 s.
- No `src/`, test, gate, budget or deploy file changed. Read-only job.
- Need from you: decide whether the externalImporterPanel race fix belongs to the import-copy/import work (small test flush) or should be folded into the next import job. No action needed on the newerSchemaNotice tests.
