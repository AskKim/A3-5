SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — CSV receipt and review name what a CSV leaves behind (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `CSV-RECEIPT-NAMES-1` from work order `plans/workorder-csv-receipt-names.yaml` (staging commit `dc6487735f`), shape 13 follow-up.
**Base:** `AskKim/A3-5` `origin/main` `75370b43c`.
**Outcome:** the Herd (.CSV) import receipt says in one plain sentence that a CSV file does not carry photos, breedings, the care journal or tasks, and the review panel marks `Photo_Count` and `Primary_Photo_File` as not imported by a CSV file. No count, column name or importer behaviour changed.

## PART 1 — FOR HUMANS

### New words

- **Receipt, Herd (.CSV) only:** `A CSV file does not carry photos, breedings, the care journal or tasks — use a .JSON or .ZIP backup to bring those too.` It sits after `Left out: …` (and after the sample-removed line when one exists) and before `Close receipt`. It reads on no other importer's receipt.
- **Review panel, `Photo_Count`:** `Not imported by a CSV file — photo records travel in a .ZIP or .JSON backup, so this count is rebuilt from your photos.`
- **Review panel, `Primary_Photo_File`:** `Not imported by a CSV file — a photo file travels in a .ZIP or .JSON backup, so this name is rebuilt from your photos.`

Counts, column names, badges and the importer read/write path are unchanged; the existing `Rebuilt by the app` badge and the rebuilt-column list stay as they were.

### Walk at 390 × 844 and 1280 × 900

Fresh keeper build (`npm run build`, base `/`; `dist/build.json` entry read at build time, precache 125 entries / 4,637.60 KiB, under the unchanged ceiling; the walk ran on commit `6f8b7d09a` before merge `69f2eb64f`) served from `dist/` at `http://127.0.0.1:3003/`. Each width used a fresh browser context, finished Getting Started with an empty Rabbit workspace, opened Import / Export, chose `proof/herd-roster-export.csv` (293 rows, 41 columns) at `Import Herd (.CSV)`, opened `View 41 columns`, and merged all 293 animals.

| Width | Receipt words after merge | Review photo rows | Page width | Console and page errors |
| --- | --- | --- | --- | --- |
| 390 × 844 | `Came in: 293 animal rows from a 293-row file.` … `Left out: 0 rows — every row had an animal name or ear tag.` then the new sentence | `Photo_Count` and `Primary_Photo_File` both show `Rebuilt by the app` and the new `Not imported by a CSV file` reason | 390 / 390 | 0 |
| 1280 × 900 | Same receipt lines and new sentence | Same two photo rows with their new reasons | 1280 / 1280 | 0 |

Screenshots (in `csv-receipt-names-2026-12-22/`):

![390 × 844: CSV review panel with Photo_Count and Primary_Photo_File marked not imported by a CSV file](./csv-receipt-names-2026-12-22/review-390.webp)

![390 × 844: Herd (.CSV) import receipt with the new sentence](./csv-receipt-names-2026-12-22/receipt-390.webp)

![1280 × 900: CSV review panel with Photo_Count and Primary_Photo_File marked not imported by a CSV file](./csv-receipt-names-2026-12-22/review-1280.webp)

![1280 × 900: Herd (.CSV) import receipt with the new sentence](./csv-receipt-names-2026-12-22/receipt-1280.webp)

## PART 2 — FOR AI / DEVELOPERS

### Changed files and lines

- `src/components/external-importer/useExternalImporterBindings.tsx`: `ExternalImportReceipt` now carries `ownHerdCsv: boolean`; `handleCommit` sets `ownHerdCsv: ownHerdExport` from the existing own-roster check. No count changed.
- `src/components/ExternalImporterPanel.tsx`: one conditional paragraph under the existing receipt lines renders the new sentence only when `importReceipt.ownHerdCsv` is true.
- `src/domain/importers/csvColumnMapper.ts`: `CSV_REBUILT_COLUMN_REASONS` entries for `photocount` and `primaryphotofile` now start `Not imported by a CSV file` and say the photo records travel in a .ZIP or .JSON backup. Column headers, mapping and rebuilt flags unchanged.
- `src/components/__tests__/externalImporterPanel.render.test.tsx`: existing Universal receipt test also pins that the CSV sentence is absent there; existing `W2` own-roster test pins the new sentence in the receipt.
- `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`: existing rebuilt-column rendering test now uses and pins the new `Photo_Count` reason, and checks the summary has no `Not imported:` unmapped line.
- No new test was added; the pinned sentences already had tests. No importer, domain merge, gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
- Docs rows added in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`; claim and release on the `chats` wire.

### Checks

- Focused tests: `npx vitest run src/components/__tests__/externalImporterPanel.render.test.tsx src/components/__tests__/externalImporterPanel.deep.render.test.tsx src/domain/__tests__/csvSelfExportRoundTrip.test.ts` — 3 files, 65 tests pass.
- `npm run verify:gates` — pass (see landing reply).
- `npm run build` — pass, keeper precache 125 entries / 4,637.60 KiB, no ceiling raised.
- `npm run verify:landing-tree` — pass (see landing reply).
- `verify:coverage` skipped (not requested; CI-owned).
