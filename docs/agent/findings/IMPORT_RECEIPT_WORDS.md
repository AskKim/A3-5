SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Import receipt words — does the keeper see a true account of what landed?

**Last-Edited Timestamp:** 2026-12-14

**The question the owner must answer before the tag:** after a spreadsheet import, does the keeper
see a TRUE and COMPLETE account of what landed?

**Short answer:** the two sentences shown after the write now tell the truth (F10-7). Three counts
on the same path still count one thing while their words name another. One of them shows `0` beside
the word `Weights` for a file full of weights — the exact fault F10-7 fixed in the toast, still on
screen before the press and on the animal page after it.

## PART 1 — FOR HUMANS

### The walk file

Five rabbits in one spreadsheet. The `Weight` column holds `8 lb 4 oz`, `9 lb 1 oz` and so on. The
file has no care journal rows and no dates for the weights. This is the file F10-7 used.

### What the keeper reads, in the order they read it

| Where | The exact words | What the number counts | What it leaves out |
| --- | --- | --- | --- |
| Preview card, before the press | `Weights & Care Logs` then a big `0`, under it `0 scheduled chores` | care journal rows in the file | the five weights in the file; chores are named but not added to the big number |
| Merge button, before the press | `Merge 5 Animals & 0 Records Into Workspace` | animals in the file, and breedings plus care journal rows | weights; chores, groups/locations and shows |
| Toast, after the write | `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` | what the herd gained, from the workspace before and after | chores, groups/locations and shows the file brought |
| Hub line, stays on the page | `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.` | the same gained numbers, and only the ones above zero | the kind of each "record"; chores, groups/locations and shows are folded into `records` |
| Animal page, after the write | `Weights, Show Legs & Care Journal (0)` | care journal rows for that animal | the weight itself, which is shown above it as `Weight 8 lb 4 oz` |

The toast and the hub line are true: a second import of the same file says `0 new animals`, `0
weights saved on the animals` and `nothing new was added`. That part is fixed and stays fixed.

### The three counts that still read wrong

1. **`Weights & Care Logs` with `0`.** The heading names weights. The number counts only care
   journal rows. For the walk file the card says `0` while five weights are about to land. This is
   the F10-7 shape, one screen earlier, and F10-7 did not touch it.
2. **`Merge 5 Animals & 0 Records Into Workspace`.** The number counts breedings and care journal
   rows. The word `Records` reads like everything the file brings. It also counts the file's rows,
   not the write: the same file imported twice says `Merge 5 Animals` both times.
3. **`Weights, Show Legs & Care Journal (0)`** on an imported animal that now has a weight. Same
   shape: the heading names weights, the number counts journal rows.

One more wrinkle: `Records` means two different things on the same path. The button counts
breedings and care journal rows. The hub line's `records` also counts chores, groups/locations and
shows. Two screens, one word, two totals.

### Question 1 — should the merge button name weights?

- **What the keeper sees now:** `Merge 5 Animals & 0 Records Into Workspace` for a file that brings
  five weights. A keeper can read that the file brings animals and nothing else.
- **What the alternative would show:** `Merge 5 Animals & 5 Weights Into Workspace`, or with the
  records clause kept, `Merge 5 Animals & 5 Weights & 0 Records Into Workspace`.
- **Smallest change:** one line, `src/components/external-importer/ImportCommitSection.tsx:131-133`.
  Two sizes:
  - **Cheap and true:** drop the `& N Records` part when it is zero, so the button reads `Merge 5
    Animals Into Workspace`. No new number, no new data, nothing false left on the button.
  - **Names weights:** add a weights term. The number must come from the preview, because nothing
    counts weights before the write. The cheapest source that needs no new field is the animals in
    the file that carry a weight; that number counts rows, not the gain, so a re-import would still
    say `5 Weights` while the toast says `0 weights saved`. An exact number needs a new count on
    `PlatformImportPreview`, set by each importer — more files, more bytes.
  - Cost: the button lives in the importer's own lazy screen, so the entry chunk that sits at its
    ceiling should not grow. **Not measured.**
- **Recommendation:** take the cheap and true change now, so no zero is printed as an account of
  what arrives. Add weights to the button only when the preview can give a number the write will
  honour; a `5 Weights` that lands as `0` would put the old fault back on a new line.

### Question 2 — should a spreadsheet weight also write a dated care-journal entry?

- **What the keeper sees now:** the weight is stored on the animal. The animal page shows `Weight 8
  lb 4 oz`, the herd list shows it, and the journal section on that animal says `(0)` with no dated
  row. A keeper who wants a weight history finds an empty list.
- **What the alternative would show:** five dated rows, `Weight Check — 8 lb 4 oz`, in the same
  list a typed weigh-in goes to.
- **Smallest change:** about twelve lines in the spreadsheet reader, one journal row per animal
  whose weight parsed, using the same deterministic id the Herd Boss reader already uses for its
  birth and weaning weights. Two facts make it more than a wording change:
  1. **The file carries no date for the weight.** No field on the animal or in the column mapping
     holds one. The row would be dated by the app, either with the animal's birth date or with the
     day of the import. That is a date the keeper did not write.
  2. **The receipt would then count one weigh-in twice.** The toast would read `5 weights saved on
     the animals, 5 care journal entries` for the same five numbers.
- **Recommendation:** do not do it before the tag. The receipt is true today because the weight is
  not a journal entry and the sentence does not call it one. If the owner wants the dated list, the
  date rule comes first (birth date or import day), then the reader change, then the sentence — as
  one job, not three.

### Not in the files

- Whether a keeper expects a dated weight list after a spreadsheet import. That is the owner's
  knowledge, not the code's.
- What a real Everbreed or Evans export puts in its weight column, and whether it carries a date.
- Whether the button change fits the bundle budget. Not measured; see Question 1.
- Any other screen that shows an import count: searched, none found.

## PART 2 — FOR AI / DEVELOPERS

### The path, one write

`ExternalImporterPanel` → `onApplyPlatformImport` → `applyPlatformImportPreview`
(`src/hooks/workspaceStore/useBackupFileTransfers.ts`). The write is one `replaceSnapshot` of a
merged snapshot (line 388). Every number below is either the file's preview or a diff of the two
snapshots.

### 1. Every place a count or number appears after (or beside) an import

| # | Where | File:line | Exact string / expression | Counts | Leaves out |
| --- | --- | --- | --- | --- | --- |
| 1 | Preview summary card, `Weights & Care Logs` | `src/components/external-importer/ImportPreviewSection.tsx:94-99` | heading `Weights & Care Logs`; big number `{preview.careLogs.length}`; sub-line `{preview.tasks.length} scheduled chores` | care journal rows in the file | weights entirely — the five `animal.weightGrams` values; the sub-line's chores are in the file but not in the big number |
| 2 | Preview summary card, `Animals & Ancestors` | `ImportPreviewSection.tsx:71-81` | `{preview.animals.length}`, sub-line `{preview.parentLinksResolved} parent links` and `· {preview.matchedExistingAnimalsCount} existing` | the file's animal rows, links the file resolved, animals already in the herd | the write's gain: a re-import shows the same number |
| 3 | Merge button | `src/components/external-importer/ImportCommitSection.tsx:131-133` | `` `Merge ${preview.animals.length} Animals${…conflicts…}${…photos…} & ${preview.breedings.length + preview.careLogs.length} Records Into Workspace` `` | the file's animal rows; breedings + care journal rows | weights; `preview.tasks`, `preview.cages`, `preview.shows` |
| 4 | Progress toast, before the write | `src/hooks/workspaceStore/useBackupFileTransfers.ts:385` | `` `Merging ${resolvedAnimals.length} ${preview.platformName} animals into the local database…` `` | the file's resolved animal rows | everything else; says `Merging`, so it is a pre-write statement, not a gain |
| 5 | Toast, after the write | `useBackupFileTransfers.ts:441`, sentence built by `describePlatformImportComplete` (`:165-178`) | `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` | `gained` (`:433-441`): `animalCount` = new ids; `parentLinks` = net links; `weights` = animals whose `weightGrams` changed; breedings and care logs = new ids | tasks, cages, shows — an importer that pushes chores shows `0 breedings, 0 care journal entries` and no chore count; a corrected sire link can net `0 parent links` while the pedigree changed |
| 6 | Hub line, persists | `src/components/hub/HubImportsPanel.tsx:77-95`, written at `src/components/ImportExportHubScreen.tsx:529-532` | `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.`; all-zero case `Import worked, but nothing new was added: every animal in <platform> is already in your herd.` | `summary.animalCount`, `summary.weightCount`, `summary.recordCount`, only when above zero (`:84-88`) | the kind of each record; `recordCount` (`useBackupFileTransfers.ts:102-115`, value at `:451`) = breedings + careLogs + tasks + cages + shows, a wider set than the button's `Records` |
| 7 | Herd lifecycle card (pre-write) | `src/components/external-importer/ImportReviewSection.tsx:78-84` | `Herd Lifecycle Classification: {active} Active · {archived} Non-Active / Archived` | the file's rows and the archive override | the write's gain |
| 8 | Animal page, after the write | `src/components/herd/AnimalProfileView.tsx:757-762` | `Weight` then `{formatWeight(activeAnimal.weightGrams, unit)}` | the stored value | no date, no history |
| 9 | Animal journal heading, after the write | `src/components/herd/HerdCareJournal.tsx:139` | `Weights, Show Legs &amp; Care Journal ({activeAnimalLogs.length})` | care journal rows for that animal | the `weightGrams` value shown one screen above; the list itself at `:488` prints `formatWeight(log.weightGrams, …)` per log |

Answer to ask 1 of the job: rows 5 and 6 are true and complete for the things they name; rows 1, 3
and 9 are the ones whose words name one thing and whose number counts another; row 6's `records`
is a wider set than row 3's `Records`.

### 2. The F10-7 shape, and every other count with that shape

The shape: **a number that counts one thing while the sentence reads like it counts another.** F10-7
fixed the toast (`0 logs` became `5 weights saved on the animals`) and the hub line (`0 records`
became `5 weights`). The shape survives in three places:

1. **`Weights & Care Logs` → `0`** (`ImportPreviewSection.tsx:94-99`). The strongest one: same
   walk file, same missing weights, still on the screen the keeper reads before pressing Merge. The
   heading is right; the number is `preview.careLogs.length`. The reader that would fill it pushes
   no care rows — `pedigreeImportEngine.ts:936` returns `careLogs: []` for this path.
2. **`& 0 Records` on the merge button** (`ImportCommitSection.tsx:133`). `Records` counts
   breedings + care journal rows only, so a file with five weights and five chores reads `0
   Records`. It also counts the file, not the gain, so the second import of one file says the same.
3. **`Weights, Show Legs & Care Journal (0)`** on an animal that has a weight
   (`HerdCareJournal.tsx:139`). The count is journal rows; the heading names weights.

Two related differences, not the same shape but the same word:

- `Records` (button) = breedings + careLogs. `recordCount` (hub) = breedings + careLogs + tasks +
  cages + shows. Same word, two totals, one path.
- `weights saved on the animals` counts animals whose `weightGrams` moved. For a Herd Boss import,
  the same weigh-ins also arrive as `Weight Check` care rows (`herdBossTables.ts:416-441`), so the
  toast names the same five numbers twice: `5 weights saved on the animals, 5 care journal
  entries`. Both are true; the reader is not told they are the same five.

What the true numbers leave out, measured from the code and not the screen:
`countParentLinksLanded` (`useBackupFileTransfers.ts:143-145`) is a net delta, so replacing a wrong
sire with the right one in the same write yields `0 parent links`. `countWeightsLanded`
(`:120-131`) counts a weight the import corrected as `saved`, and counts nothing when the file's
weight loses a conflict choice to the existing value — correct, but silent.

### 3. Question 1 in the code

- Today's string: `ImportCommitSection.tsx:131-133`. For the walk file:
  `Merge 5 Animals & 0 Records Into Workspace`. With conflicts and photos the same line inserts
  `({preview.conflicts.length} Conflict Choices Applied)` and `, {preview.stagedPhotos.length}
  Optimized Photos` before `& … Records`.
- The number that would name weights is not on `PlatformImportPreview`
  (`src/domain/importers/importerTypes.ts:216-247` holds `animals`, `breedings`, `tasks`,
  `careLogs`, `shows`, `cages`; no weight count). `PlatformImportApplySummary.weightCount`
  (`importerTypes.ts:203-214`) exists only after the write, from the diff.
- Cheapest true change: make the records clause conditional on being above zero (the hub already
  does this at `HubImportsPanel.tsx:84-88`). One expression, no new field.
- Cheapest weights change: count `preview.animals.filter((a) => a.weightGrams > 0).length` in the
  component. It is a file count, not a gain, so it can disagree with the toast after a re-import.
  Exact alternative: add `weightCount` to `PlatformImportPreview`, set where each importer builds
  `careLogs`/`breedings`, and read it in the button. More files; not measured for bytes.
- Nothing in `scripts/chunk-budget.json` moved for this finding, and no budget was measured.

### 4. Question 2 in the code

- A spreadsheet weight is stored only as `animal.weightGrams`:
  `src/domain/importers/csvPedigreeImporter.ts:361-363` reads it (`Weight_Grams` wins over
  `Weight`), `:402` writes it onto the animal. The shared preview assembly returns
  `careLogs: []` for this path (`pedigreeImportEngine.ts:936`).
- No date for the weight exists in the data: `Animal` has no weight-date field (searched for
  `weightDate`, `lastWeighed`, `weighedOn`: none), and `csvColumnMapper.ts:282-286` maps weight
  grams only.
- The app already writes a dated weigh-in for one importer:
  `herdBossTables.ts:416-441` pushes `type: 'Weight Check'` care rows titled `Birth Weight
  (HerdBoss)` and `Weaning Weight (HerdBoss)` with `dateIso: birthDateIso` (or the weaning date)
  and a `deterministicEntityId(...)` id.
- Smallest change if the owner says yes: copy that block into the spreadsheet reader for each row
  whose `weightGrams > 0`, with a deterministic id so a re-import does not double the row. The date
  must be chosen: `birthDateIso` (the animal's birth, not the weighing) or `todayDateIso()`
  (the import day). Either way the date is the app's, not the file's.
- Knock-on: the receipt would then read `5 weights saved on the animals, 5 care journal entries`
  for the same five weigh-ins (row 5 above), and `describePlatformImportComplete`
  (`useBackupFileTransfers.ts:165-178`) and `describeImportApplied` (`HubImportsPanel.tsx:77-95`)
  would need words for that.

### 5. Not established from the files

- No other screen shows an import count: searched `lastImport`, `importSummary`,
  `ImportSummaryCard` and found none.
- What a real Everbreed or Evans export puts in a weight column, and whether it carries a date:
  **not in the files**.
- The byte cost of either change: **not measured**.
- No browser walk was done for this page; every string above is read from source, and the walk
  strings match `docs/agent/state/fix-f10-7-import-counts.md`.

### Branch

`finding-import-receipt-words`, cut from `origin/main`. This page and its two README rows only; no
code, no gate, no ceiling, no deploy file touched.
