SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F13 external importer deep tests wait on the parse port and parsed preview (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F13 of `workorder-test-signals-and-fixtures` by chat `c097d89` on branch
  `freebuff/097d8934fb3f33eb6ffa77e3`, cut from fresh `origin/main` `29ca2c79a`.
- **What F13 really is.** The store-row premise does not fit this file: `ExternalImporterPanel` keeps
  no store and writes no workspace row. When files are staged, `useExternalImporterBindings`
  (`src/components/external-importer/useExternalImporterBindings.tsx:505-570`) calls the app port
  `parseExternalImportOffThread(importer.id, stagedArchives, snapshot, runOptions)` at line 534, writes
  the resolved `PlatformImportPreview` (animals, conflicts, staged photos, warnings and their counts)
  into screen state with `setArchivePreview(parsed)` at line 537, and clears `isParsingArchive`. The
  rendered preview and its counts follow that state write, so waiting on the rendered text alone
  could prove only the render. The test mock `parseExternalImportMock` is that port, and its returned
  promise resolves to `nextPreview`.
- **What changed.** `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` gained
  `waitForParseSettled(callsBefore)`. It waits for the next `parseExternalImportMock` port call (more
  than `callsBefore` calls), checks the result is the returned promise, awaits that promise's settled
  preview inside `act`, and checks it equals `nextPreview`. `stageAndPreview` no longer waits for the
  rendered `Merge …` button; the empty-file staging test and the background-worker banner test wait
  on the port call and its deferred promise instead of the rendered button; and the four re-parse
  tests (column mapping, unresolved sire placeholder, deferred media filenames, species schedule
  edits) wait on each new parse call and its settled preview before checking `lastParseOptions()`.
  Every rendered text assertion stays in place. No assertion was loosened and no timeout was raised.
- **Proof.** Removing the `parseExternalImportOffThread(...)` call from the binding (replaced with an
  unresolved promise and no port call) failed all 22 changed tests at the parse-port wait with
  assertion errors (`expected 0 to be greater than 0` or `expected "vi.fn()" to be called 1 times,
  but got 0 times`), not timeouts; the unchanged same-named-file staging test also failed at its
  existing parse-call-arguments wait. Removing only the `setArchivePreview(parsed)` state write failed
  all 22 changed tests at their rendered screen assertions (`TestingLibraryElementError: Unable to
  find ...`). Restored, the focused file passed 32 of 32 in 1.84 s with the default 1 s `waitFor`
  timeout and none raised (test commit `ecf716a9a`).
- **Files touched.** `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` (test
  commit `ecf716a9a`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F13 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/097d8934fb3f33eb6ffa77e3` from fresh `origin/main` `29ca2c79a`, with
test commit `ecf716a9a`.

**Signal used.** `waitForParseSettled(callsBefore)` waits with `waitFor` for
`parseExternalImportMock.mock.calls.length > callsBefore`, checks `mock.results.at(-1)?.type` is
`'return'`, then inside `act` awaits `expect(result.value).resolves.toBe(nextPreview)`. The production
call is `void parseExternalImportOffThread(importer.id, stagedArchives, snapshot, runOptions)` at
`src/components/external-importer/useExternalImporterBindings.tsx:534`, chained to
`.then((parsed) => setArchivePreview(parsed))` at lines 536-539; the port is re-exported through
`src/app/ports/offThreadWorkerClient.ts` from `src/storage/offThreadWorkerClient.ts`, which the test
mocks. The 22 changed tests are the helper's callers plus the empty-file staging test, the
background-worker banner test, and the re-parse tests in spreadsheet review (column mapping,
unresolved sire placeholder, deferred media filenames, species schedule edits).

**Remaining text waits in this file.** The staging-guard refusal alerts and the staging notices
(count cap, oversized files, empty files, similar names, unreadable file, staging tray and its
remove action), the species combobox and starter-template download, the staged OCR scan, and the
commit/diagnostic waits already check their own ports (`onCommitImport`, `optimizeBatchMock`,
`optimizeImageFile`, `copyTextMock`, `downloadTextFileMock`) or local staging state where no parse
result is read.

**Checks.** Focused file 32/32 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
