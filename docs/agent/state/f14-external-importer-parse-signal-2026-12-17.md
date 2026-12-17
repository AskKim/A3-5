SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F14 external importer render tests wait on the parse port and parsed preview (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F14 of `workorder-test-signals-and-fixtures` by chat `cf601bd` on branch
  `wo/f14-external-importer-parse-signal`, cut from fresh `origin/main` `e18cb4ad2`.
- **What F14 really is.** The store-row premise does not fit this file: `ExternalImporterPanel` keeps
  no store and writes no workspace row. When files are staged, `useExternalImporterBindings`
  (`src/components/external-importer/useExternalImporterBindings.tsx:534-570`) calls the app port
  `parseExternalImportOffThread(importer.id, stagedArchives, snapshot, runOptions)`, writes the
  resolved `PlatformImportPreview` (animals, conflicts, staged photos, warnings and their counts)
  into screen state with `setArchivePreview(parsed)` at line 537, and on failure writes
  `setPreviewParseError(...)` at lines 545-551. The rendered preview, counts, merge button and
  failure alert follow that state write, so waiting on rendered text alone could prove only the
  render.
- **What changed.** `src/components/__tests__/externalImporterPanel.render.test.tsx` gained
  `waitForParseSettled(callsBefore, expected)` and `waitForParseFailed(callsBefore)`. The five parse
  tests now wait on the parse port's recorded call and its settled promise before reading the
  screen: staging preview and merge, keeper-order receipt, native roster CSV seed, weight counts and
  the off-thread parse failure. The keeper-order test had no parse wait at all and now waits before
  clicking merge; the native CSV and weight tests used `findByRole`/`findByText` and now read after
  the settled promise; the staging test no longer waits on `Staged Export Archives (1)` or the merge
  button; the failure test waits on the rejected promise before reading the alert. Every rendered
  assertion stays in place. No assertion was loosened and no timeout was raised.
- **Proof.** Removing the `parseExternalImportOffThread(...)` call from the binding (replaced with a
  pending promise and no port call) failed all five changed tests at the parse-port wait with
  `AssertionError: expected 0 to be greater than 0` — not timeouts — and the two tests that do not
  parse passed. Restored, the focused file passed 7 of 7 in 1.69 s with the default 1 s `waitFor`
  timeout and none raised (test commit `220ab92a9`).
- **Files touched.** `src/components/__tests__/externalImporterPanel.render.test.tsx` (test commit
  `220ab92a9`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F14 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f14-external-importer-parse-signal` from fresh `origin/main` `e18cb4ad2`,
with test commit `220ab92a9`.

**Signal used.** `waitForParseSettled(callsBefore, expected)` waits with `waitFor` for
`parseExternalImportMock.mock.calls.length > callsBefore`, checks `mock.results.at(-1)?.type` is
`'return'`, then inside `act` awaits `expect(result.value).resolves.toBe(expected)`.
`waitForParseFailed(callsBefore)` does the same and awaits `.rejects.toThrow('Unreadable spreadsheet
table')`. The production call is
`void parseExternalImportOffThread(importer.id, stagedArchives, snapshot, runOptions)` at
`src/components/external-importer/useExternalImporterBindings.tsx:534`, chained to
`.then((parsed) => setArchivePreview(parsed))` at lines 536-539 and `.catch` writing
`setPreviewParseError(...)` at lines 545-551; the port is re-exported through
`src/app/ports/offThreadWorkerClient.ts` from `src/storage/offThreadWorkerClient.ts`, which the test
mocks. The five changed tests are the staging preview and merge test, the keeper-order receipt test,
the native roster CSV seed test, the weight counts test and the off-thread parse failure test.

**Remaining text waits in this file.** The mount test and the starter-template download test do not
stage or parse an import; the template test waits on its own `downloadTextFileMock` port call before
reading the status. The merge and receipt waits after `onCommitImport` and the receipt close check
check the commit flow, not a parse.

**Checks.** Focused file 7/7 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
