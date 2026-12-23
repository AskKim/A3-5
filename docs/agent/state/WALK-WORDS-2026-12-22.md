SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-WORDS-1 — cut backup text, wrong import name, two labels for No ID — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-WORDS-1`, three findings from the V3 gate rehearsal walk (chat 3a2afb67, turn ebad5445 section 2).
**Base:** fresh `origin/main` `aeaa87986` (contains the brief's `5ad4d8049`).
**Commit:** `0012d9279` (code and tests); docs commit carries this state page and the index rows. Landing through the Merge Train.

## PART 1 — FOR HUMANS

### The three problems, in the walk's own words

1. **W1 — Cut text on Import/Export, Local Backups.** "At 390 px each Backup Copy metadata line is cut with an ellipsis, e.g. `Local backup · v6 · 294 animals · 0 photo…`. The photo count, the size and the end of the line are hidden. Let the line wrap, or move the description onto its own line under the title. Prove it at 390 x 844: no ellipsis, full line readable, no sideways scroll, and measure the row height before and after."
2. **W2 — Wrong file name in the import toast and receipt.** "Importing the app's own Herd (.CSV) reports `Spreadsheet or backup file import complete` and `Import receipt — Spreadsheet or backup file`, while the review step correctly says `Herd Review · This app's own CSV`. Make the toast and the receipt say `Herd (.CSV)` when the own-CSV importer handled the file. Leave the other importers' wording as it is; do not rename them." Any keeper sentence added or changed goes to Bea for a read; if she is not available, this page says the read is open.
3. **W3 — One label for one thing.** "An animal with no ID shows `UNMARKED` on its record, while the save toast says `(No ID)`. Use `No ID` in both places, in the same casing style as the rest of that record line. No other copy change."

The Tag/Tattoo merge, the `tattoo agrees` line, the likely-match block and the choice labels are not touched.

### W1 measurements before

Measured in the dev app at 390 × 844 with the sample Rabbit herd and one saved Local Backup Copy (metadata line `Local backup · v6 · 293 animals · 1 photo · 15.5 KB · Scheduled 30-day automatic backup`). The metadata line had `overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`.

| Item | 390 × 844 before |
| --- | --- |
| Metadata line box | 284 px wide, 14.66 px high; content `scrollWidth` 574 px (cut) |
| Backup row box | 312 × 126.31 px |
| Page width | `scrollWidth` 380 = `clientWidth` 380 (no sideways scroll) |

### W2 before

| Surface | Before |
| --- | --- |
| Review heading | `Herd Review` · `This app's own CSV` |
| Import toast | `Spreadsheet or backup file import complete: …` |
| Receipt heading | `Import receipt — Spreadsheet or backup file` |
| Other importers | unchanged |

### W3 before

| Surface | Before |
| --- | --- |
| Animal record line | `UNMARKED · Rabbit · Active` |
| Save toast | `<name> (No ID) saved.` |

### W1 measurements after

Measured in the dev app at 390 × 844 with the same saved Local Backup Copy. The metadata line now wraps to two lines; no ellipsis is present.

| Item | 390 × 844 after |
| --- | --- |
| Metadata line box | 284 px wide, 29.31 px high; content `scrollWidth` 284 = `clientWidth` 284 (full line readable) |
| Backup row box | 312 × 140.97 px (was 126.31 px) |
| Page width | `scrollWidth` 380 = `clientWidth` 380 (no sideways scroll) |

### W2 after

| Surface | After |
| --- | --- |
| Review heading | `Herd Review` · `This app's own CSV` (unchanged) |
| Import toast | `Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. …` |
| Receipt heading | `Import receipt — Herd (.CSV)` |
| Hub line | `Import worked: 1 animal added from Herd (.CSV).` |
| Other importers | unchanged (`Import receipt — Universal Pedigree / Spreadsheet`, pinned by test) |

### W3 after

| Surface | After |
| --- | --- |
| Animal record line | `No ID · Rabbit · Active` |
| Save toast | `Walk Words NoId (No ID) saved.` (unchanged) |

### New sentences

- W2: `Herd (.CSV) import complete: …` in the import toast; `Import receipt — Herd (.CSV)` on the receipt; `Import worked: … added from Herd (.CSV).` in the hub line. Wording of other importers is unchanged.
- W3: record line shows `No ID` in place of `UNMARKED`; the save toast keeps `(No ID)`.

Bea's read is closed: `Herd (.CSV)` stays as written, and the other importers keep their own words; nothing changes.

### Checks and commit

- Focused tests: 4 files / 112 tests PASS (`externalImporterPanel.render`, `componentsModalBacklogResiduals`, `animalProfileView.render`, `platformImportApply`).
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS.
- `npm run verify:bundle-budget`: PASS both directions, no ceiling raised (measured on commit `0012d9279` before merge `992d2160e`).
  - Dev preview (base `/A3-5/`): 115 chunks / 673 edges / 134 entries / 4955 KiB precache, boot 23 chunks / 1203 KiB.
  - Keeper (base `/`): 107 chunks / 627 edges / 127 entries / 4642 KiB precache of the unchanged 4643 KiB ceiling (1 KiB under), boot 23 chunks / 1200 KiB. The base `aeaa87986` already measured 4642 KiB (4,752,503 B) before this landing; this landing adds 72 B exact precache bytes (no KiB change). No ceiling was raised.
- Code commit: `0012d9279`, with the docs commit carrying this page, the index rows and the wire entry.
- Browser checks: W1 at 390 × 844 shows the wrapped line with no ellipsis and no sideways scroll; W2 own-Herd import at 390 shows the toast and receipt `Herd (.CSV)`; W3 saved animal toast shows `(No ID)` and its record line shows `No ID · Rabbit · Active`.

## PART 2 — FOR AI / DEVELOPERS

- **W1 file:** `src/components/UnifiedBackupVaultPanel.tsx`, the OPFS backup metadata line drops `truncate` so it wraps; the row and page keep no horizontal overflow.
- **W2 files:** `src/components/external-importer/useExternalImporterBindings.tsx` uses the shared `isOwnHerdRosterExportPreview(preview, csvColumnMapping)` check before the mapping clears, and passes `platformName: 'Herd (.CSV)'` to the commit and receipt fallback only for that own-roster preview. The toast comes from the store using the preview name; the receipt comes from the summary name. No importer descriptor name changes.
- **W3 file:** `src/components/herd/AnimalProfileView.tsx`, the record identity line uses `activeAnimal.tattoo || 'No ID'`.
- **Not touched:** the Tag/Tattoo merge, `tattoo agrees`, `findLikelyNameMatch`, or the choice labels.
