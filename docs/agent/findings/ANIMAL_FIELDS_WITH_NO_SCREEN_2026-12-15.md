SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Animal fields with no screen — the 2026-12-15 audit

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The animal editor, CSV importer, pedigree importer, CSV/PDF exporters and backup reader know
about more fields than the animal screen shows. I checked every field on the stored `Animal`
record against the screens a keeper can reach.

**What was actually wrong.** Two saved fields had no screen that showed them back:
`ownerName` (typed in the editor's More details) and `breederName` (typed just beside it).
Both were saved, imported and exported, but the animal profile showed neither. The field-owner
gate missed `breederName` because other components read `settings.breederName`, a different
field with the same name.

Two of the four fields named by the old register row were already visible and editable:
`cullKind` and `forSale` are shown on the animal profile through `getCullKind` and
`isAnimalAvailableForSale`, and existing tests cover both. The gate did not see those helper
reads, so they had been declared as unread by mistake.

**What changed.** The animal profile header now shows:

> **Breeder:** Hazel Grove Rabbitry · **Owner:** Meadowbrook Farm

Both show `Not recorded` when blank. Existing tests prove `cullKind` and `forSale` already show
on the profile, and the existing identity test proves the ARBA registration and Grand Champion
numbers stay visible with `shows` and `e-legs` hidden. The field-owner gate now follows the two
helpers, and its stale declarations are gone. The old row
`defect-animal-fields-with-no-screen` is closed.

**What waits on Kim.** No stored data was deleted. One question remains:

1. **`importShowName` and `importShowAward`** — two importer-only fields with no screen and no
   export. They look like dead weight, but restoring an old backup keeps both values invisible.
   The new row `decision-import-show-fields` asks whether to remove them; if they are removed
   from the schema and backup reader, restoring an old backup would drop those two values.

`purchaseCostCents` is settled: it stays behind the hidden Economics module, as Kim ruled on
2026-12-15. A backup restore keeps the value.

## PART 2 — FOR AI / DEVELOPERS

### Sources read

- `src/domain/models/herdRecords.ts` — the 51-field `Animal` schema.
- `src/app/animalCsvConfig.ts`, `src/domain/importers/importerTypes.ts`,
  `src/domain/importers/csvColumnMapper.ts`, `src/domain/importers/pedigreeImportEngine.ts`,
  `src/domain/importers/csvPedigreeImporter.ts` — CSV and pedigree importer fields (including
  importer-only metadata and non-stored aliases).
- `src/domain/csvExport.ts`, `src/domain/exporters/registry.ts` — roster CSV and external
  exporter fields (and derived columns).
- `src/domain/workspaceBackupParsing.ts`, `src/domain/backupVaultMerge.ts` — backup restore.
- `src/components/AnimalEditorModal.tsx`, `src/components/animalEditor/useAnimalEditorForm.ts`,
  `src/components/herd/AnimalEditorSections.tsx` — what a keeper can enter and the conditions.
- `src/components/herd/AnimalProfileView.tsx`, `src/components/herd/HerdListCard.tsx`,
  `src/components/herd/herdSelectors.ts` — what a keeper can see.
- `scripts/verify-field-owners.ts` — the saved-field gate and its declarations.

### Changes made

- `src/components/herd/AnimalProfileView.tsx` — added the Breeder / Owner line in the profile
  header, reading `activeAnimal.breederName` and `activeAnimal.ownerName` directly, outside
  every module gate.
- `src/components/__tests__/animalProfileView.render.test.tsx` — new tests for the recorded
  names and the `Not recorded` fallback. Red first: both failed; green after: the file is
  33/33 passing. Existing tests already assert `Listed For Sale`, `Soft cull (to sell)`,
  `Hard cull (terminal)` and both hidden-module ARBA identity numbers.
- `scripts/verify-field-owners.ts` — added `HELPER_SCREEN_READERS` so a field read through
  `getCullKind` or `isAnimalAvailableForSale` in a reachable screen counts as READ (the helper
  source must read the field and a screen must call the helper). Removed the declarations for
  `ownerName`, `cullKind` and `forSale`. `purchaseCostCents` remains declared in
  `scripts/verify-field-owners.ts`; the money row closed on 2026-12-15.
- `scripts/README.md` — documented the helper-reader rule.
- `src/domain/humanAttentionRegister.ts` — removed the finished
  `defect-animal-fields-with-no-screen` row and added `decision-import-show-fields` for the two
  importer-only show fields.

### Field table — all 51 stored `Animal` fields

Legend: **Schema** = on `Animal` in `herdRecords.ts`. **Enter** = a keeper can set it from a
screen or keeper action. **See** = a reachable screen shows it back. Conditions are stated
where a field only shows under its status or module. `System` means app-maintained metadata,
not a keeper data field and not dead weight.

| # | Field | Schema | Enter | See | Decision / where |
|---|-------|--------|-------|-----|------------------|
| 1 | `id` | Yes | No (system) | No (system) | System identity used by links and routes; no keeper screen needed. |
| 2 | `tattoo` | Yes | Yes | Yes | Animal editor and herd rows/profile. |
| 3 | `name` | Yes | Yes | Yes | Animal editor and herd rows/profile. |
| 4 | `species` | Yes | Yes (workspace/migration) | Yes | Locked to active species in the editor; shown on profile/list. |
| 5 | `breed` | Yes | Yes | Yes | Animal editor and profile/list. |
| 6 | `variety` | Yes | Yes | Yes | Animal editor and profile/list. |
| 7 | `sex` | Yes | Yes | Yes | Animal editor and profile/list/pickers. |
| 8 | `status` | Yes | Yes | Yes | Animal editor and profile/list. |
| 9 | `archived` | Yes | Yes | Yes | Editor toggle/status; shown by archive control, header and Archived list. |
| 10 | `deletedAtIso` | Yes | No (system delete action) | No (system) | Tombstone keeps lineage links; system-managed, no screen row needed. |
| 11 | `needsAttention` | Yes | Yes | Yes | Editor toggle; profile banner and herd/list badges. |
| 12 | `ignoredConflicts` | Yes | Yes (Ignore Conflict action) | Yes | Soft warning line and Re-enable Alert action on profile. |
| 13 | `needsFixLater` | Yes | Yes (Add anyway action) | Yes | "Ear # to fix" badge on `HerdListCard`. |
| 14 | `birthDateIso` | Yes | Yes | Yes | Animal editor and profile/list. |
| 15 | `weightGrams` | Yes | Yes | Yes | Weight input/unit selector; profile metric and weight journal. |
| 16 | `genotype` | Yes | Yes (derived from `genotypeRaw`) | Yes (genetics module) | Parsed genotype display on profile and genetics panel. |
| 17 | `genotypeRaw` | Yes | Yes (genetics module) | Yes (genetics module) | Editor genetics section; profile genetics panel. |
| 18 | `rufusLevel` | Yes | Yes (genetics module) | Yes (genetics module) | Editor genetics section; profile genetics panel and herd line. |
| 19 | `suspectedCarrierOf` | Yes | Yes (genetics module) | Yes (genetics module) | Genetics section/panel; carrier field owned by genetics module. |
| 20 | `confirmedCarrierOf` | Yes | Yes (genetics module) | Yes (genetics module) | Genetics section/panel; carrier field owned by genetics module. |
| 21 | `clearedCarrierOf` | Yes | Yes (genetics module) | Yes (genetics module) | Genetics section/panel; carrier field owned by genetics module. |
| 22 | `registrationNumber` | Yes | Yes | Yes | Editor More details; profile metrics row, ungated — identity field. |
| 23 | `grandChampionNumber` | Yes | Yes | Yes | Editor More details; profile metrics and Show Honors, ungated — identity field. |
| 24 | `legsCount` | Yes | Yes | Yes | Editor and profile Show Legs/GC metric. |
| 25 | `cageLocation` | Yes | Yes | Yes | Editor species fields; profile header, herd rows, facility screens. |
| 26 | `breederName` | Yes | Yes | **Yes (fixed)** | Was not shown; added to profile header next to Owner. |
| 27 | `ownerName` | Yes | Yes | **Yes (fixed)** | Was not shown; added to profile header next to Breeder. |
| 28 | `ownershipType` | Yes | Yes | Yes | Editor ownership buttons; profile header and herd row when not Owned. |
| 29 | `culled` | Yes | Yes | Yes | Editor Cull panel; profile cull line and Cull list/list card. |
| 30 | `cullKind` | Yes | Yes (when culled) | Yes | Editor radio buttons; profile header and cull line via `getCullKind`. |
| 31 | `cullDateIso` | Yes | Yes (when culled) | Yes | Editor Cull panel; profile cull line when culled. |
| 32 | `cullReason` | Yes | Yes (when culled) | Yes | Editor Cull panel; profile cull line when culled. |
| 33 | `deceasedDateIso` | Yes | Yes (status Deceased) | Yes (status Deceased) | Editor Loss Details; profile Deceased line. |
| 34 | `deathCause` | Yes | Yes (status Deceased) | Yes (status Deceased) | Editor Loss Details; profile Deceased line. |
| 35 | `soldDateIso` | Yes | Yes (status Sold) | Yes (status Sold) | Editor Sold Stock Details; profile Sold line. |
| 36 | `salePriceCents` | Yes | Yes (status Sold) | Yes (status Sold) | Editor Sold Stock Details; profile Sold line. |
| 37 | `purchaseCostCents` | Yes | **No** (hidden economics) | **No** (hidden economics) | Declared in `scripts/verify-field-owners.ts`; hidden with economics. Kim ruled on 2026-12-15 that money fields stay with the hidden economics module. |
| 38 | `buyerName` | Yes | Yes (status Sold) | Yes (status Sold) | Editor Sold Stock Details; profile Sold line. |
| 39 | `forSale` | Yes | Yes (available animal) | Yes | Editor Showcase panel; profile `Listed For Sale` via `isAnimalAvailableForSale` and herd rows. |
| 40 | `askingPriceCents` | Yes | Yes (for-sale panel) | Yes (when listed for sale) | Editor Showcase panel; profile `Listed For Sale` line. |
| 41 | `saleNotes` | Yes | Yes (for-sale panel) | Yes (when listed for sale) | Editor Showcase panel; profile `Listed For Sale` line. |
| 42 | `sireId` | Yes | Yes | Yes | Parent picker; profile Direct Lineage link. |
| 43 | `damId` | Yes | Yes | Yes | Parent picker; profile Direct Lineage link. |
| 44 | `notes` | Yes | Yes | Yes | Editor Animal Notes; profile Notes block. |
| 45 | `importShowName` | Yes | **No** | **No** | Dead-weight candidate for Kim; importer/backup only; row `decision-import-show-fields`. |
| 46 | `importShowAward` | Yes | **No** | **No** | Dead-weight candidate for Kim; importer/backup only; row `decision-import-show-fields`. |
| 47 | `offloadedColdKey` | Yes | Yes (retirement offload flow) | Yes | Profile cold-store stub; app manages the key. |
| 48 | `offloadedAtIso` | Yes | Yes (retirement offload flow) | Yes | Profile cold-store stub date; app manages the stamp. |
| 49 | `_rev` | Yes | No (system) | No (system) | Optimistic-concurrency revision; no screen needed. |
| 50 | `createdAt` | Yes | No (system) | No (system) | Creation timestamp; no keeper screen needed. |
| 51 | `updatedAt` | Yes | No (system) | No (system) | Last-update timestamp; export and merge metadata, no screen needed. |

### Fields that fail enter or see, named

- **Fixed by this audit:** `ownerName` and `breederName` — schema yes, enter yes, see was no;
  now shown on the animal profile. These are ownership/pedigree identity data, not dead weight.
- **Settled — hidden module:** `purchaseCostCents` — schema yes, enter no, see no because
  Economics is hidden. Kim ruled on 2026-12-15 that money fields stay with the hidden economics
  module; the money row is closed and no screen was added.
- **Waiting on Kim — dead weight case:** `importShowName` and `importShowAward` — schema yes,
  enter no, see no. See the case below.
- **System-only fields (not keeper data, not failures):** `id`, `deletedAtIso`, `_rev`,
  `createdAt`, `updatedAt`. They are maintained by storage/delete/concurrency code and do not
  need a keeper screen.
- **No other stored field fails:** `ignoredConflicts`, `needsFixLater`, `offloadedColdKey` and
  `offloadedAtIso` have keeper actions and visible feedback; `cullKind` and `forSale` were
  already shown on the profile through helpers, and their tests already covered them.

### `importShowName` / `importShowAward` — the dead-weight case for Kim

- **Model:** optional strings on `Animal`
  (`src/domain/models/herdRecords.ts:87-88`).
- **Producer:** `pedigreeImportEngine.ts` merges and stores them from a chart row
  (`resolveOrInsertAnimal`, lines 703-704, 987-991). Their own comment says they are the chart
  text saved before the importer turned it into a `ShowEvent`, and they never count as a leg or
  show.
- **Backup restore:** `workspaceBackupParsing.ts:523-524` reads both and keeps them. A restored
  old backup therefore carries both strings back into the database with no screen showing them.
- **Exports:** neither field appears in `animalCsvConfig.ts`, `csvExport.ts`,
  `exporters/registry.ts`, the PDF/certificate generators or any screen. They are not in the
  CSV target list either.
- **If removed without a migration:** deleting them from `Animal` and the backup reader would
  make an old backup restore drop both stored strings (the values would be ignored). Removing
  only the UI or importer writer would leave old restored values in storage, still invisible.
  Either direction needs Kim's answer because it is stored data; no deletion is made here.
- **Recommendation:** remove both fields from the schema, importer merge and backup reader in
  one change, and record in the finding that old backup restore drops them; the show itself is
  already in a `ShowEvent`, so no useful keeper data is expected to be lost. Kim may instead ask
  for them to be displayed, but they would duplicate `ShowEvent` data.

### Import/export fields that are not separate stored fields

- CSV importer keys `weight` and `weightUnit` map to stored `weightGrams`; the editor's weight
  input and unit selector show both in practice.
- Ancestor keys (`sire`, `dam`, `pgs` through `ddd`) are pedigree links/placeholder ancestors,
  not `Animal` columns; they resolve through `sireId`/`damId` and the pedigree records.
- Exporter columns such as Sire/Dam names, carrier summary text, lineage-potential text, photo
  count, formatted weight/sex and derived registration display are built from stored fields and
  related collections; there is no separate stored field to screen.

### Identity check (Kim's rule)

`registrationNumber` and `grandChampionNumber` are schema fields, editable in the editor's
always-present More details section (not behind a module), and shown in the profile's
`Registration / GC` metric row outside every module gate. The existing test
`keeps both ARBA identity numbers on the profile while shows and e-legs are hidden, and changes
nothing stored` passes; no identity field is hidden, dropped or removed.

### Branch and proof

- Branch `freebuff/f6e1b03d26c55a9dc75e563c`; not landed and not queued. `origin/main` tip is
  `cc52f53d7`, red in Deploy to GitHub Pages run `49459519459` at the domain unit tests step.
- Proof: `npx vitest run src/components/__tests__/animalProfileView.render.test.tsx` (33/33),
  `npm run verify:field-owners` (37 saved fields: 31 read, 6 declared, 0 neither; PASS),
  `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks`, `npm run verify:gates` — see the
  run report on the branch commit.
