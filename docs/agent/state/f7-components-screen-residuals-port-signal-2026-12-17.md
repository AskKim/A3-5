SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F7 components screen residuals wait on their write ports and promises (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F7 of `workorder-test-signals-and-fixtures` by chat `c5168c4` on branch
  `freebuff/5168c47a8e28d3f7c5b0b825`, based on fresh `origin/main` `a600be17a`.
- **What F7 really is.** The row said "waits on text where a screen action writes; wait on the
  store row it writes." That premise is wrong for this file. No residual screen holds a store in
  these tests and none writes a store row. `SpeciesDashboardScreen` receives a store stub in the
  hub tests, but those tests only read the rendered launchers and photo map; they drive no write.
  Each write path in the file is a mock port whose returned promise drives the screen: `BenchScreen`
  awaits `onCommitEntry(draft)` and `onArchiveAnimal(animalId)`; `EconomicsLedgerScreen` awaits
  `downloadTextFile(...)` for the ledger and processing CSV exports, `optimizeImageFile(file,
  'compact')` for a receipt, and `onSaveYouthProjectBook(...)` for a 4-H book save;
  `SuggestionsBacklogScreen` awaits `load()`, `save()`, `remove(id)` and `clear()`;
  `ELegsScreen` awaits `optimizeImageFile(...)` for a pending certificate and `onSaveShow(...)` for
  a certificate save; `JournalScreen` awaits `onSaveJournalEntry(...)`.
- **What changed.** The test now has a `deferAnswer<T>()` helper. Twelve tests wait on each port's
  recorded call, check the returned promise is the deferred promise, resolve or reject it, await it,
  and only then read the next row, placed notice, refusal alert, closed dialog or upload panel, or
  kept journal editor. The receipt-pick test already waited on its optimizer call, and the lightbox
  read test already waited on `onLoadFullReceiptPhoto`. No assertion was loosened and no timeout was
  raised.
- **Proof.** With the port calls temporarily removed (the components use the settled answers
  directly), eleven changed tests failed at the port wait in one run — Bench archive and commit,
  both Economics CSV exports, the receipt refusal, the 4-H book save, the Suggestions save refusal
  and refused delete/clear, both E-Legs certificate saves and the Journal null save — each with
  `expected "vi.fn()" to have been called 1 times, but got 0 times`, not a timeout; the unchanged
  receipt-pick test also failed at its optimizer wait because that call was removed too. Removing
  only the E-Legs optimizer call failed both E-Legs tests at that upload-port wait, and removing
  only the Suggestions `load()` call failed the load-failure test at that load-port wait. Restored,
  the focused file passed 48 of 48 in 2.7 s of tests (4.3 s total) with the default 1 s `waitFor`
  timeout.
- **Files touched.** `src/components/__tests__/componentsScreenResiduals.test.tsx` (test commit
  `20d9bb3fa`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F7 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/5168c47a8e28d3f7c5b0b825` at `a600be17a`, with test commit
`20d9bb3fa`.

**Signal used.** `deferAnswer<T>()` returns `{ promise, resolve, reject }`. Each changed test passes
a mock port returning `answer.promise`, waits with `waitFor` for the port's recorded call, checks
`mock.results[0]?.value === answer.promise`, resolves or rejects the deferred answer, awaits the
port answer with `resolves` or `rejects`, and only then reads the screen. The calls are
`submitLock.runLocked(() => onCommitEntry(draft))`
(`src/components/BenchScreen.tsx:453`), `await onArchiveAnimal(activeAnimal.id)` (`:931`),
`await downloadTextFile(...)` (`src/components/EconomicsLedgerScreen.tsx:335`, `:347`),
`await getImageOptimizerPort().optimizeImageFile(file, 'compact')` (`:362`),
`projectSubmitLock.runLocked(() => onSaveYouthProjectBook({...}))` (`:493`),
`ideasBacklog.save(draftText)` / `remove(id)` / `clear()` and `ideasBacklog.load()`
(`src/components/SuggestionsBacklogScreen.tsx:137`, `:426`, `:442`, `:374`),
`await getImageOptimizerPort().optimizeImageFile(...)` and `await onSaveShow({...})`
(`src/components/ELegsScreen.tsx:264`, `:320`), and `await onSaveJournalEntry({...})`
(`src/components/JournalScreen.tsx:351`).

**Remaining text waits.** Calendar toggle and month-grid checks, the module-reference jump, the
admin doc backdrop close, Getting Started local species/mode state (its Finish test already waits
on the `onComplete` port call), the Reports mobile preview and print dialog, Economics editor
close/backdrop and the legacy 4-H draft helper, the Suggestions blank-idea sanitizer refusal,
E-Legs local show-date validation and panel open/close, Journal local formatting/preview/render,
and the read-only `SpeciesDashboardScreen` hub checks wait on local state or rendered text where no
write port call happens. The empty receipt-pick test already waits on `optimizeImageFile`, the
lightbox read test already waits on `onLoadFullReceiptPhoto`, and the hub tests pass a store stub
without driving a write.

**Landing note.** `docs/agent/state/REMAINING_WORK.md` is left at the merge base's version in the
landing commit so the Merge Train's `post-git-merge.sh` regenerates it with the F7 count after the
merge; the branch's own tree with `npm run plans:index -- --write` passed `verify:remaining-work`.
The README rows sit just after the F6 rows so later landings that append rows do not conflict.

**Checks.** Focused file 48/48 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
