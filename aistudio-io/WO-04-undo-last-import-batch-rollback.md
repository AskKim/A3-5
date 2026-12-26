# WO-04: "Undo Last Import" Batch Rollback History

- **Bucket:** `Now` (keeper build — `csv-importer` is `active`) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Stamp newly imported spreadsheet records with optional `importBatchId` and add **Undo This Import** (plus last-10 batch history) in the Import Receipt so keepers can reverse a bad import without touching matched or post-import-edited animals.

## Read first
1. `src/components/ExternalImporterPanel.tsx` (full file)
2. `src/domain/importers/importerTypes.ts` (grep `receipt` / `Receipt` / `Batch` / `Animal`)
3. `src/domain/importers/csvPedigreeImporter.ts` (grep where imported records return — matching window only)
4. `src/hooks/workspaceStore/` (grep `importReceipt` — exact commit action)

## Do NOT
- Do NOT touch hidden importers (`herdBoss*`, `evans/*`, `ocr-parser`).
- Do NOT bump schema destructively (`importBatchId?: string` is strictly optional).
- Do NOT delete matched (pre-existing), sample-managed, keeper-chosen-kept, edited, or referenced animals silently.

## Spec
- **Pure module `src/domain/importers/importBatchHistory.ts`** (zero React/DOM imports):
  ```ts
  export interface ImportBatchSummary {
    batchId: string; species: string; platformName: string; importedAt: string;
    addedAnimalIds: string[]; rowsAdded: number; rowsMatched: number; undoneAt?: string;
  }
  export interface ImportRollbackPlan {
    removableAnimalIds: string[];
    keptBecauseReferenced: Array<{ id: string; name: string; reason: string }>;
  }
  ```
  - Key `'pedigree.importBatches.v1'` (cap 10 batches). Functions: `createImportBatchId`, `loadImportBatches`, `recordImportBatch`, `markBatchUndone`, `planImportBatchRollback(snapshot, batch)`.
- **Rollback safety rules:**
  - Species guard: only consider animals in `batch.species` whose ID is in `batch.addedAnimalIds`.
  - Put in `keptBecauseReferenced` (with plain reason) any animal that: is referenced as `sireId`/`damId`, has post-import breedings/litters/show legs/care logs, was manually edited after import, or is sample-managed/keeper-chosen-kept.
  - **Mandatory pre-rollback safety copy:** take a gated safety backup before removing records; **abort rollback** if safety copy fails.
  - Idempotent: re-undoing a partially/already undone batch or a batch whose IDs were removed by an older restore yields 0 removable with no error.
- **UI (`ExternalImporterPanel.tsx`):**
  - Inside `aria-label="Import receipt"` when `rowsAdded > 0` and not undone: **`Undo This Import`** → inline confirm (`"Remove X newly added animal(s) from <platformName>?"`, lists `keptBecauseReferenced` if any, **`Yes, remove X animal(s)`** + **`Cancel`**).
  - Collapsible **Recent Imports (last 10)**: date, platform, rows added, `Active`/`Undone` text badge, **Undo** action.

## Slices
- **Slice A:** Add optional `importBatchId?: string` on animal type + create `src/domain/importers/importBatchHistory.ts` + Vitest tests (matched untouched, offspring/edit/sample protection, species isolation, cap 10, idempotent/missing IDs).
- **Slice B:** Stamp `importBatchId` on newly added records in commit action + mandatory safety-copy rollback action + receipt/history UI in `ExternalImporterPanel.tsx`.

## A11y (delta from WO-COMMON)
- Inline confirm: `role="alertdialog"` `aria-labelledby`, focus `Cancel`, `Escape` cancels.
- Status badge uses text (`Active`/`Undone`). Live announcement: `"Removed X animals from import."`

## Verify & Acceptance
`npm run verify:fast && npm run check:schema-change-bump && npm run verify:a11y-targets && npm run verify:layers && npm run verify:silent-catches && npm run build`
Browser (`360px` + `1280px`): import 3-row CSV, cancel Undo once, then confirm Undo removes only those 3 rows.
- [ ] Matched rows untouched  [ ] Safety-copy failure aborts rollback  [ ] Kept-because-referenced accurate  [ ] Species isolation.

## Stop if
Commit path stamps IDs differently than assumed — trace actual commit action first; do not guess.
