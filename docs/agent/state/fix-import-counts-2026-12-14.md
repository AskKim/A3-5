SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — three import-path counts that counted one thing and named another

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `fix/import-counts-true`, cut from `main` `1762f1b55`.
**Not landed:** the owner sequences the landing.

### What the keeper met

Kim's walk found three keeper-facing counts on the import path that count one thing while the words
name another:

1. The import preview card read `Weights & Care Logs` and then a big `0` for the walk's own
   spreadsheet, because the number was `preview.careLogs.length` and a spreadsheet's `Weight` column
   becomes `animal.weightGrams` — it never adds a care row. A file bringing five weights read as
   `0` before the keeper pressed merge.
2. The merge button read `Merge 5 Animals & 0 Records Into Workspace`. `Records` there means the
   breedings and care rows in the file, not what the write will add, and the zero read as if nothing
   were coming.
3. The animal page read `Weights, Show Legs & Care Journal (0)` on an animal that carries a weight,
   because the bracket counted `activeAnimalLogs.length` and an imported weight is no dated entry.

### Before and after, word for word

| Where | Before | After |
| --- | --- | --- |
| `ImportPreviewSection.tsx` card | `Weights & Care Logs` / `0` / `0 scheduled chores` | `Weights & Care Logs` / `5` / `0 care logs · 0 scheduled chores` |
| `ImportCommitSection.tsx` button | `Merge 5 Animals & 0 Records Into Workspace` | `Merge 5 Animals Into Workspace` |
| `HerdCareJournal.tsx` heading | `Weights, Show Legs & Care Journal (0)` | `Weights, Show Legs & Care Journal (0 entries)` |

Every number now comes from the screen's own data. The card's big number is
`preview.animals.filter((animal) => animal.weightGrams > 0).length` — the weights the preview
really holds — and the care rows keep their own number under it, so neither is lost and no weight
is counted twice in one number. The button prints the records clause only when the file brings
breedings or care rows, so it prints no zero and names no total the run will not honour. The
heading names its unit: `entries`, which is the word the empty state already uses (`No care or
weight entries yet`). The animal's own weight still shows above the journal (`Weight 8 lb 4 oz`),
so nothing is hidden by the new wording.

### What was deliberately not done

- A spreadsheet import does **not** write a dated care-journal entry. The file has no weight date,
  so the app would invent one, and the import receipt would count each weigh-in twice. That is the
  owner's question, not this fix's.
- The button does not name weights (`ImportCommitSection.tsx:133` naming weights is out of scope
  for this job and stays as it was).
- Nothing was added: no screen, field, setting or module; no budget, ceiling or gate file was
  touched (`scripts/chunk-budget.json` unchanged); no deploy file touched; nothing written to
  `docs/agent/team/wire/` or `docs/agent/team/ask/`.

### The browser look at 390 px

The dev server on this VM (`npx vite --host 0.0.0.0 --port 3005`), the walk's own file
`docs/fixtures/import-samples/willow-lane-rabbits.csv`.

- **Import / Export Hub**, 390 px: the card read `Weights & Care Logs` / `5` /
  `0 care logs · 0 scheduled chores` (screenshot: `/tmp/import-390.png`). The merge button read
  `Merge 5 Animals Into Workspace`, 306 × 44 px, one line (screenshot:
  `/tmp/import-button-390b.png`). `document.documentElement.scrollWidth` 380 of 380: no sideways
  scroll.
- **Animal page**, 390 px, Maple after the merge: heading `Weights, Show Legs & Care Journal
  (0 entries)`, with `Weight 8 lb 4 oz` above it and the empty line `No care or weight entries
  yet` below (screenshot: `/tmp/journal-390.png`). No sideways scroll (380 of 380). The heading
  wraps to two lines over the two buttons, and the buttons keep their own row.
- Seen: the three sentences, their numbers and both layouts. **Not seen:** a phone, a real
  keeper's Everbreed or Evans file, or the merge of a file that does bring breedings and care
  rows (the positive branch is covered by a test, not by the walk).

## PART 2 — FOR AI / DEVELOPERS

### The failing tests, written first

Each one was run against the old code and failed on the wrong words before the fix:

- `src/components/__tests__/externalImporterPanel.render.test.tsx` →
  `counts the weights the preview carries under Weights & Care Logs, not a care-log zero`.
  Two animals carrying `weightGrams` and no care rows rendered `Weights & Care Logs` / `0`; the
  test asked for `2` inside that card and for the `0 care logs` line. Red:
  `Unable to find an element with the text: 2`.
- `src/components/__tests__/importCommitSectionCounts.test.tsx` →
  `leaves out the records clause when the file brings no breedings or care rows` and
  `still names the records the file does bring`. Red on the first:
  `expected 'Merge 2 Animals & 0 Records Into Work…' to be 'Merge 2 Animals Into Workspace'`.
- `src/components/__tests__/animalProfileView.render.test.tsx` →
  `counts entries, so an animal that carries a weight does not read as a bare zero` and
  `names a single entry, not '1 entries'`. Red on the old heading `… Care Journal (0)`.
- The existing assertion in `externalImporterPanel.render.test.tsx` that pinned
  `Records Into Workspace` was updated to the new sentence, because it pinned the zero clause.

### The fix

- `src/components/external-importer/ImportPreviewSection.tsx` — the card's big number is the
  weight count the preview holds; the sub-line adds the care-row count beside the chore count.
- `src/components/external-importer/ImportCommitSection.tsx` — `fileRecordCount` is the file's
  breedings plus care rows; the `& N Records` clause is printed only when it is above zero.
- `src/components/herd/HerdCareJournal.tsx` — `journalEntryLabel` is `N entry` / `N entries`, and
  the heading prints it.

### Checks, on this branch

- `npx tsc --noEmit` PASS.
- The six touched/related test files PASS (59 tests): `importCommitSectionCounts`,
  `externalImporterPanel.render`, `animalProfileView.render`, `platformImportApply` (the F10-7
  tests, unchanged and green), `importOutcomeMessages` and `saveFailureNotice.herdProfile`.
- `npm run build` PASS.
- `npm run verify:chunks` PASS; `npm run verify:bundle-budget` PASS in both directions (dev
  preview base `/A3-5/` and keeper base `/`), with `scripts/chunk-budget.json` unchanged. The
  changed code sits in the lazy importer and herd chunks, not the entry chunk.
- `npm run verify:gates` PASS; `npm run audit:docs -- --check` PASS.

### What waits on the owner

- **The landing.** The branch is pushed and not landed.
- **The product question, unchanged from F10-7:** a spreadsheet weight is stored only as
  `animal.weightGrams`; it makes no dated entry in `Weights, Show Legs & Care Journal`, so a
  keeper who expects a dated list still will not find one. The heading now says what it counts
  instead of promising otherwise. Writing a dated entry from a spreadsheet needs a date the file
  does not carry, so it stays the owner's decision.
