SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — F10-7, the import sentence said `0 logs` while the weights landed

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff, F10-7 (import feedback, walk of 2026-12-14). **Branch:**
`freebuff/f10-7-import-counts`, cut from `origin/main` `b0774a1c6`. Not `main`: the owner sequences
landings.

### What the keeper met

Kim's walk, I8: a 5-rabbit spreadsheet whose `Weight` column holds `8 lb 4 oz`, `9 lb 1 oz` and so on.
The herd rows show the weights, and the toast said
`… import complete: 5 animals (6 parent links), 0 breedings, 0 logs.` The keeper then has to guess
whether a weight is a record or a one-off value, and `logs` is a word no screen uses.

### What the numbers were, measured before the fix

Run against `origin/main` `b0774a1c6`, the walk's own file
`docs/fixtures/import-samples/willow-lane-rabbits.csv`, through the real spreadsheet reader and the
real store write (`npx vitest run` on a throwaway measurement test, deleted after the numbers were
copied here):

| Number | Before the fix | Where it comes from |
| --- | --- | --- |
| Animals the file offers | 5 | `preview.animals.length` |
| Animals the write added | 5 | snapshot before/after |
| Animals now carrying a weight | 5 (`Maple` 3742 g, `Juniper` 4111 g, `Clover` 2325 g, `Cedar` 2438 g, `Hazel` 2240 g) | `animal.weightGrams`, written by `src/domain/importers/csvPedigreeImporter.ts:293-298` |
| Care logs the write added | 0 | the spreadsheet reader never pushes a `careLogs` row |
| Breedings, tasks, cages, shows added | 0, 0, 0, 0 | the same file |
| Weights named in the toast | **0** (the weights had no number at all) | `src/hooks/workspaceStore/useBackupFileTransfers.ts:368` before this change |
| The toast, word for word | `Spreadsheet & JSON Pedigree Importer import complete: 5 animals (6 parent links), 0 breedings, 0 logs.` | same line |
| The toast on a second import of the same file | the same `5 animals (6 parent links)` although nothing was added | `resolvedAnimals.length` and `preview.breedings.length` count the file's rows, not the write |

So three faults sat in one sentence: the weights that arrived were counted nowhere, `logs` was a
developer's word (the screen says `Weights, Show Legs & Care Journal`), and the animal count was the
file's row count, so a re-import claimed 5 animals while adding none.

### What the toast says now

`Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`

On a second import of the same file:
`… import complete: 0 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.`

Every number is counted from the two snapshots (what the herd gained), the weights that land on the
animals have their own number, and every zero names what it is zero of, in the words the screens use.

The hub's lasting sentence was the same defect one screen away — `Import worked: 5 animals and 0
records added` stayed on the page after the toast faded. It now names only what arrived:
`Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.`

## PART 2 — FOR AI / DEVELOPERS

### The failing test, written first

`src/hooks/__tests__/platformImportApply.test.tsx`:
`counts the weights that landed on the animals, not the care entries the file did not bring` and
`reports what the second import of one file actually added: nothing`. Both run the walk's own fixture
through `UniversalPedigreeImporter` and then the real store. On the old code they failed with
`Received: "Spreadsheet & JSON Pedigree Importer import complete: 5 animals (6 parent links), 0
breedings, 0 logs."` for the first and the same sentence for the second, where the herd gained
nothing.

### The fix

- `src/hooks/workspaceStore/useBackupFileTransfers.ts`
  - `countWeightsLanded` — animals whose weight the write filled in or changed.
  - `countParentLinks` / `countParentLinksLanded` — sire and dam links the herd holds now, less before.
  - `describePlatformImportComplete` (exported, pure) — the one sentence, with `new animals`,
    `weights saved on the animals`, `breedings` and `care journal entries`.
  - the summary the hub reads now carries `weightCount`, and `animalCount` is the added count, not the
    file's row count.
- `src/domain/importers/importerTypes.ts` — `PlatformImportApplySummary.weightCount`, documented as
  the animals whose weight the merge filled in or changed, counted apart from `recordCount`.
- `src/components/hub/HubImportsPanel.tsx` — `describeImportApplied` lists the counts that are above
  zero, so `0 records` can no longer stand beside weights that arrived, and the all-zero case keeps
  its plain sentence (`nothing new was added: every animal in … is already in your herd`).

### Proof

- New tests pass; the three older sentences in the same file were updated (they pinned the old words).
- `src/components/__tests__/importOutcomeMessages.test.tsx`: `names the weights a spreadsheet brought
  instead of a zero` (5 animals + 5 weights → `… 5 animals and 5 weights added from …`; 0 animals + 2
  weights → `… 2 weights added from …`).
- Walked in a browser on the dev server (Chromium, `import-export/`): a fresh workspace, the walk's
  CSV, `Merge 5 Animals & 0 Records Into Workspace`. The toast in the page read
  `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights
  saved on the animals, 0 breedings, 0 care journal entries.` A second import of the same file read
  `0 new animals (0 parent links), 0 weights saved on the animals, …` and the hub said
  `nothing new was added`. At 390 px the page did not scroll sideways (`scrollWidth` 380 of 390).
  Seen: the two sentences and the layout. Not seen: a phone, a real keeper's Everbreed or Evans file.

### Files touched

- `src/hooks/workspaceStore/useBackupFileTransfers.ts`
- `src/domain/importers/importerTypes.ts`
- `src/components/hub/HubImportsPanel.tsx`
- `src/hooks/__tests__/platformImportApply.test.tsx`
- `src/components/__tests__/importOutcomeMessages.test.tsx`
- `KNOWLEDGE_BASE.md` (regenerated by `npm run knowledge:write`)
- this page, and its rows in `docs/README.md` and `docs/agent/README.md`

### Branch state

- Tip `be72a8e46` (this page's own reading of “in flight” is updated by the commit after it). Pushed to
  `origin/freebuff/f10-7-import-counts`.
- `verify:gates` PASS, `audit:docs -- --check` PASS (0 findings, 2256 files), `tsc --noEmit` PASS, the
  two touched test files PASS, `npm run build` PASS, all on the tip below it.

### What is in flight, and what waits on whom

- Nothing in flight. **Waits on the owner** to sequence the landing onto `main`; no `npm run land` was
  run and `main` was not touched.
- **Waits on the owner, a decision:** the merge button itself still reads
  `Merge 5 Animals & 0 Records Into Workspace` for the same file, because a weight is not one of the
  hub's records (`src/components/external-importer/ImportCommitSection.tsx:133`). Say the word and the
  button can name the weights the file carries before the press.
- **Waits on the owner, a product question:** a spreadsheet weight is stored only as
  `animal.weightGrams`; it makes no dated entry in the weight history that `Weights, Show Legs & Care
  Journal` shows. The sentence no longer hides that, but a keeper who expects a dated list still will
  not find one. That is a data-shape change, not a wording one, and was not made here.

### Next exact step

Hand tip `be72a8e46` on `freebuff/f10-7-import-counts` to the owner for landing; nothing else is
needed from this chat.
