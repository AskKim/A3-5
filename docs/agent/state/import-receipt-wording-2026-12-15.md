SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Import receipt wording — keeper proof and fix, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Chat:** Freebuff (this chat)
**Branch:** `fix/import-receipt-wording-2026-12-15`, cut from `origin/main` at
`8de7475e92c98d9210f5dd7118ec61f1c41ed491` (fetched fresh on 2026-12-15).
**Landed:** `d3edc0d9a` (`fix(import): state the herd CSV receipt in keeper order`) on `main`, by
merge `f0704d8bf` (`Merge remote-tracking branch 'origin/queue-1797370616908-d3edc0d'`; parents
`290f23fbb` and `d3edc0d9a`). `git merge-base --is-ancestor d3edc0d9a origin/main` exits 0. The fix
and proof are complete; no owner question is open.

## PART 1 — FOR HUMANS

The owner saw a one-press herd CSV import return three lines that read as contradictions:
`Rows added: 0 · Rows matched: 293`, `0 new animals`, and `Removed 34 sample Rabbit records`.
I reproduced the import against the Rabbit starter herd and walked the fixed app at **390 × 844**
and **1280 × 900**. All three numbers were true. The fault was the words: they mixed file rows,
animals already in the herd, new animal records, and leftover starter records without saying which
was which.

### What the import really did, one line at a time

The Rabbit starter herd holds **327** sample records: **293** sample animals plus **34** other sample
records (3 breedings, 7 chores, 8 care logs, 13 cages, 2 shows, 1 photo).

| Line | Real number | What it counted |
| --- | --- | --- |
| File rows | **293** | Animal rows the CSV held; 293 were read as animals. |
| Matched an existing animal | **293** | Every row matched a Rabbit already in the workspace (the 293 starter animals). |
| New animals | **0** | No new animal record was created; the 293 matched animals were saved in place. |
| Rows skipped | **0** | Every row carried an animal name or ear tag. |
| Starter records removed | **34** | The app's own leftover Rabbit starter records after the 293 matched animals were saved. They are sample data, not the keeper's records. |

**No number was wrong, so no number was changed.** The old label `Rows added` was really "new
animals added", and `Removed 34 sample Rabbit records` counted only the leftover starter rows, not
the 293 matched rabbits.

### What the receipt says now, in keeper order

The fixed receipt shows, in order:

- `Came in: 293 animal rows from a 293-row file.`
- `Already in your herd: 293 matched existing animals.`
- `New animals added: 0.`
- `Left out: 0 rows — every row had an animal name or ear tag.`
- `Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).`

The status line after the same import now reads:
`Spreadsheet & JSON Pedigree Importer import complete: 293 rows matched to animals already in your herd; no new animals added. Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).`

### What the three real imports showed (same words at both widths)

1. **Mixed known and unknown animals (390 and 1280).** A 2-animal real herd already held `Maple`
   and `Juniper`. The one-press `mixed-herd.csv` import had 5 rows: 2 known (`Maple`, `Juniper`),
   2 new (`Clover`, `Birch`), and 1 row with only a species and no name or ear tag. The receipt
   read:
   - `Came in: 4 animal rows from a 5-row file.`
   - `Already in your herd: 2 matched existing animals.`
   - `New animals added: 2.`
   - `Left out: 1 row — no animal name or ear tag, so it was skipped.`
   No starter-removal line appeared.
2. **Empty herd (390 and 1280).** `empty-herd.csv` had 3 rows, all new. The receipt read:
   - `Came in: 3 animal rows from a 3-row file.`
   - `Already in your herd: 0 matched existing animals.`
   - `New animals added: 3.`
   - `Left out: 0 rows — every row had an animal name or ear tag.`
   No starter-removal line appeared.
3. **Starter records still present (390 and 1280).** Loaded the Rabbit starter herd from the empty
   Home card (`Load a sample herd` → `Rabbit`; `Sample data: 327 records across 1 species`), then
   used the app's one-press `Import 293 Animals From This Export` action on a 293-row CSV of the
   starter Rabbit names and tags. The receipt read:
   - `Came in: 293 animal rows from a 293-row file.`
   - `Already in your herd: 293 matched existing animals.`
   - `New animals added: 0.`
   - `Left out: 0 rows — every row had an animal name or ear tag.`
   - `Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).`

There were 0 console errors and 0 page errors in every run at both widths.

### Screenshots

Six screenshots sit in [`import-receipt-wording-2026-12-15/`](./import-receipt-wording-2026-12-15/):
`390-mixed-receipt.png`, `1280-mixed-receipt.png`, `390-empty-receipt.png`,
`1280-empty-receipt.png`, `390-starter-receipt.png`, `1280-starter-receipt.png`.

Phone view of the starter-present case:

![390 starter-present receipt](./import-receipt-wording-2026-12-15/390-starter-receipt.png)

Desktop starter-present case:

![1280 starter-present receipt](./import-receipt-wording-2026-12-15/1280-starter-receipt.png)

Phone mixed known/unknown case:

![390 mixed receipt](./import-receipt-wording-2026-12-15/390-mixed-receipt.png)

## PART 2 — FOR AI / DEVELOPERS

### Reproduction from code and real run

- The starter Rabbit herd is `293` animals plus `34` other sample records = `327` total. `34` is
  `3` breedings + `7` tasks + `8` care logs + `13` cages + `2` shows + `1` photo. In the old toast
  it printed as `Removed 34 sample Rabbit records.`; in the old receipt card it was absent, and the
  card showed `Rows added: 0 · Rows matched: 293 · Rows skipped: 0`.
- Reproduction CSV: the Rabbit rows from `exportAnimalsCsv(..., 'Rabbit', [])` with the
  `Updated_At_UTC` cell left blank. `csvPedigreeImporter` then stamps `updatedAt` with import time.
  All 293 rows match existing sample rabbits by tag/name/ID; `mergeWorkspaceSnapshots` writes all
  293 incoming copies because their timestamp is newer than the sample seed, so
  `isSampleRecordAnimal` becomes false for those 293. `purgeImportedSpeciesSamplesPure` then removes
  the remaining 34 untouched starter records for Rabbit. `countPlatformImportGained` reports
  `animals: 0`, all other gains `0`; `preview.matchedExistingAnimalsCount` is `293`; diagnostics are
  `rowCount: 293`, `animalsRead: 293`; skipped = `0`.
- Caveat found while reproducing: `proof/herd-roster-export.csv` carries older `2026-12-14`
  timestamps. Imported into a fresh sample Rabbit herd created later, the local sample timestamps
  win the merge, the 293 animals still look like untouched sample records, and the purge removes
  `327` instead of `34`. The owner's observed `34` is the case where the matched animals are saved
  above the sample timestamps (blank/stamped import time), which is what the reproduction and walk
  used. No number or purge rule was changed for this; recorded here so a cold reader does not use
  the older fixture and expect `34`.

### Code changes

| File | Change |
| --- | --- |
| `src/components/ExternalImporterPanel.tsx` | Receipt now renders order: came in, matched, new, left out with reason, then a separate starter-records-removed paragraph when count > 0. Old `Rows added/matched/skipped` line and separate `Every row in this file already exists in your herd.` paragraph removed. |
| `src/components/external-importer/useExternalImporterBindings.tsx` | `ExternalImportReceipt` carries `fileRows`, `rowsRead`, `rowsAdded`, `rowsMatched`, `rowsSkipped`, `sampleRemovedNote`; added `countImportFileRows` / `countImportRowsRead`; `countSkippedImportRows` is `fileRows - rowsRead`; commit stores the trimmed summary note. |
| `src/domain/sampleDataPurge.ts` | `purgeImportedSpeciesSamplesPure`'s note now says `Removed N of the app's own starter <Species> record(s) (sample data the app added, not your records).` |
| `src/domain/importers/importerTypes.ts` | `PlatformImportApplySummary` gains optional `sampleRemovedNote`. |
| `src/domain/syncAndExports.ts` | `describePlatformImportComplete` accepts optional `matchedExisting`; when `animals === 0 && matchedExisting > 0` it says `N rows matched to animals already in your herd; no new animals added` and keeps any nonzero parent/weight/breeding/care counts. |
| `src/hooks/workspaceStore/useBackupFileTransfers.ts` | Passes `preview.matchedExistingAnimalsCount` into the toast helper and returns the existing `removedSampleNote` in the apply summary (`sampleRemovedNote`) so the receipt can print it without re-parsing. |

Tests updated/added:
`src/components/__tests__/externalImporterPanel.render.test.tsx` (new keeper-order receipt test
including matched/skipped/starter removal), `src/hooks/__tests__/backupTransfersResiduals.test.ts`
(new starter-removal note), `src/domain/__tests__/platformImportGained.test.ts` (matched-existing
wording). Focused run: 3 files / 28 tests passed; `npx tsc --noEmit` exit 0.

### Build, bytes and browser method

| Item | Value |
| --- | --- |
| Base | `origin/main` `8de7475e9` (`chore(registry): auto-claim, renumber, and rebuild renders`) |
| Branch | `fix/import-receipt-wording-2026-12-15` |
| Build | `npm run build` on the branch; keeper build base `/`, entry `index-C7wcKOeY.js` **380,084 B** (371.18 KiB), lazy `ImportExportHubScreen-Bnyk0Zxm.js` 199.81 kB, precache 128 entries / 4362 KiB |
| Entry room | Ceiling unchanged: `372 KiB` = 380,928 B. Baseline at this branch's `origin/main` entry `index-CZfkrmBz.js` was 380,034 B; change added **+50 B**; remaining room **844 B** |
| Server | `npx vite preview --host 127.0.0.1 --port 3017 --strictPort` serving `dist/` |
| Browser | Playwright Chromium via `scripts/browser-harness.ts` `launchBrowser`; fresh context per scenario and width, `serviceWorkers: 'block'`, viewports `390×844` and `1280×900` |
| CSV inputs | Scratch files in `/tmp/receipt-proof/` (not committed): `base-herd.csv` (2 rows), `mixed-herd.csv` (5 rows: 2 known, 2 new, 1 species-only blank), `empty-herd.csv` (3 rows), `sample-match-293.csv` (293 sample Rabbit rows, `Updated_At_UTC` blank) |
| Method | Finish Getting Started empty; import setup/test files through `#external-platform-importer input[type=file]` and press the one-pass merge/export button; for starter case load Home `Load a sample herd` → `Rabbit` before opening Import / Export Hub; read the `role="status"` receipt and screenshot `docs/agent/state/import-receipt-wording-2026-12-15/` |

### Exact new receipt strings observed (both widths)

Mixed: `Came in: 4 animal rows from a 5-row file.` / `Already in your herd: 2 matched existing animals.` / `New animals added: 2.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.`
Empty: `Came in: 3 animal rows from a 3-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 3.` / `Left out: 0 rows — every row had an animal name or ear tag.`
Starter: `Came in: 293 animal rows from a 293-row file.` / `Already in your herd: 293 matched existing animals.` / `New animals added: 0.` / `Left out: 0 rows — every row had an animal name or ear tag.` / `Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).`

Observed status line in starter run:
`Spreadsheet & JSON Pedigree Importer import complete: 293 rows matched to animals already in your herd; no new animals added. Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).`
Hub line remains: `Import worked. Every row in this file already exists in your herd.`

### Checks

All green on this branch:

- `npm run verify:gates` — PASS (56 of 56 gates after `npm run knowledge:write` refreshed the
  generated `KNOWLEDGE_BASE.md` inventory block).
- `npm run audit:docs -- --check` — PASS, 3,741 files scanned, 0 findings.
- `npm run verify:chunks` — PASS, keeper build 108 chunks / 628 edges, entry `index-C7wcKOeY.js`,
  largest 372 KiB, precache 128 entries / 4362 KiB, boot 25 chunks / 1212 KiB.
- `npm run verify:bundle-budget` — PASS both directions: keeper base `/` and dev preview base
  `/A3-5/` under every unchanged ceiling (dev preview boot 1217 KiB on the 1213 + 4 allowance,
  entry 372 KiB). No ceiling was raised.

No deploy file, master prompt, decision row, wire entry, or another person's file was touched.
