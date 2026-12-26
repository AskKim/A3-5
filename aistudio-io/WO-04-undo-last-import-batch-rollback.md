# WO-04: "Undo Last Import" Batch Rollback History

- **Brainstorm ID:** `#98` (Rank #4 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — `csv-importer` is `active`)
- **Slices:** 2 small slices (keep Slice A pure logic before touching UI!)

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Stamp newly imported records from external spreadsheets with a lightweight `importBatchId` and add a safe **Undo This Import** button inside the Import Receipt (plus recent batch history) so a keeper can reverse a messy test import or double-import in one tap — without deleting animals that were later edited by hand unless explicitly confirmed.

## Read first only
1. `src/components/ExternalImporterPanel.tsx` (full file, 110 lines)
2. `src/domain/importers/importerTypes.ts` (search `receipt`, `Receipt`, `Batch`, `Animal`)
3. `src/domain/importers/csvPedigreeImporter.ts` (search where imported records are returned — read only matching window)
4. `src/hooks/workspaceStore/` — grep `importReceipt` to find the exact action that commits an import.

## Do NOT Touch
- Do NOT modify hidden importers (`src/domain/importers/herdBoss*`, `src/domain/importers/evans/*`, `ocr-parser`).
- Do NOT break existing workspace backup/JSON schema validation — `importBatchId` MUST be **optional** (`importBatchId?: string`).

## Design (copy exactly)

### 1. Optional Provenance Field & Batch Record (`src/domain/importers/importBatchHistory.ts`)
- Add optional `importBatchId?: string` on imported animal records (and preserve it cleanly in snapshots — NO destructive migration needed!).
- Store compact recent-batch log (keep last **10** batches, metadata only — tiny footprint!):
```ts
export interface ImportBatchSummary {
  batchId: string;           // e.g. `imp_${Date.now()}_${shortRand}`
  species: string;           // Strict species isolation!
  platformName: string;
  importedAt: string;        // ISO timestamp
  addedAnimalIds: string[];  // ONLY IDs newly created by this batch (NOT matched/existing!)
  rowsAdded: number;
  rowsMatched: number;
  undoneAt?: string;
}
```
Storage key: `'pedigree.importBatches.v1'` (safe `try/catch` around `localStorage`).

### 2. Safety Rules for Rollback (DO NOT violate these!)
Pure planner function: `planImportBatchRollback(snapshot, batch)` returning:
```ts
export interface ImportRollbackPlan {
  removableAnimalIds: string[];    // Still exist in same species, no later manual links
  keptBecauseReferenced: Array<{ id: string; name: string; reason: string }>;
}
```
- **NEVER** delete a record that was only *matched* (already existed before import).
- **NEVER** silently delete an imported animal if another animal now references it as `sireId`/`damId` OR it has post-import breedings/litters/show legs/care logs! Put those in `keptBecauseReferenced` with a plain-English reason so the keeper sees exactly what stayed safe.
- Always create a safety **pre-rollback snapshot / backup copy** if the workspace helper already provides one (`backupCopy` / `BackupService`), OR clearly inform the user before committing.
- Species guard: only remove records matching `batch.species`.

### 3. UI in `ExternalImporterPanel.tsx`
- Inside the existing **Import receipt** region (`aria-label="Import receipt"`), when `rowsAdded > 0` and not yet undone:
  - Add button: **`Undo This Import`** (`min-h-11`).
  - Clicking opens an inline confirmation card (NO `window.confirm`!) showing: *"Remove X newly added animal(s) from `<platformName>`?"* and, if `keptBecauseReferenced.length > 0`, lists them clearly: *"These Y animal(s) will be kept because they now have links or records."*
  - Confirm button: **`Yes, remove X animal(s)`** + **`Cancel`**.
- Below the receipt, a collapsible **Recent Imports (last 10)** list showing date, platform, rows added, and status (`Active` / `Undone`) with **Undo** available for non-undone batches.

## Slices

### Slice A — Pure `importBatchHistory.ts` + Optional Field + Unit Tests
1. Add optional `importBatchId?: string` where animal records are typed.
2. Create `src/domain/importers/importBatchHistory.ts` (`createImportBatchId`, `loadImportBatches`, `recordImportBatch`, `markBatchUndone`, `planImportBatchRollback`).
3. Unit test: never touches pre-existing matched rows, protects animals with offspring/breedings, isolates by species, caps history at 10.

### Slice B — Stamp on Commit + Receipt Undo UI
1. In the import commit action (found via `grep importReceipt`), generate `batchId`, stamp `importBatchId` on **newly added** records only, and call `recordImportBatch`.
2. Add rollback action removing only `plan.removableAnimalIds` and marking batch `undoneAt`.
3. Add inline **Undo This Import** + **Recent Imports** UI in `ExternalImporterPanel.tsx`.

## A11y (plus WO-COMMON baseline)
- Every button (`Undo This Import`, `Yes, remove`, `Cancel`, `Recent Imports` toggle): `min-h-11`.
- Inline confirm panel uses `role="region"` / `role="alertdialog"` with `aria-labelledby`, Escape cancels, focus moves cleanly to `Cancel` (safe default!).
- Status badge uses text (`Undone` / `Active`), never color alone.
- Live status update via `role="status"` `aria-live="polite"`: *"Removed 4 animals from import."*
- Check `check:schema-change-bump` — note `importBatchId` is purely optional; do NOT bump schema destructively!

## Verify
```bash
npm run verify:fast && npm run check:schema-change-bump && npm run verify:a11y-targets && npm run verify:layers && npm run verify:silent-catches && npm run build
```
Visual check: import a 3-row CSV at **360px** and **1280px**, verify receipt shows **Undo This Import**, cancel once, then confirm Undo removes only those 3 rows while leaving existing animals untouched.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, rollback safety test result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** import batches landed — merge doors now take gated safety copies, future timestamps clamped, sample-parent import guard with keeper choice, same-name CSV identity namespaced. Rollback must compose: never remove sample-managed or keeper-chosen-kept animals silently; pre-rollback safety copy is mandatory (abort if it fails, per safety-backup gating), not 'if helper exists'.
- **Edge cases:** batch partially undone then re-undone (idempotent); imported animal since edited (kept, listed); imported animal now a parent (kept); batch log in localStorage but records restored from older backup (ids absent → plan shows 0 removable, no error).
- **Acceptance:** [ ] matched rows untouched [ ] safety copy failure aborts rollback [ ] kept-because-referenced list accurate [ ] species isolation.
- **Stop if:** commit path stamps ids differently than assumed — trace actual commit action before writing UI.
