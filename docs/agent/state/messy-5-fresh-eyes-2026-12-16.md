SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — MESSY-5 fresh-eyes check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/messy-5-fresh-eyes-2026-12-16`
**Base:** fresh `origin/main` `d7842a062` (contains fix `8d7e279a4` and landing `8adb18b61`)
**Defect:** MESSY-5 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Fixing chat page:** [`messy-5-live-preview-2026-12-16.md`](./messy-5-live-preview-2026-12-16.md)
**Earlier local proof:** [`messy-5-sex-warning-2026-12-16.md`](./messy-5-sex-warning-2026-12-16.md)

## PART 1 — FOR HUMANS

**Result: PASS on fresh main at 390 × 844 and 1280 × 900. The MESSY-5 wording and saved record match the fixing chat's page at both widths.**

### Build

| Item | Value |
| --- | --- |
| Fresh `origin/main` at fetch and build | `d7842a062` |
| Keeper build | `npm run build` passed; `dist/build.json` entry `assets/index-D8c0dNFy.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T18:26:08.212Z`, `commit: d7842a06`, `dev: false` |
| Entry bytes | 378,394 B |
| Walk | fresh browser context per width, fresh empty Rabbit workspace (0 animals, 1 species, 0 chores), fixture `docs/fixtures/import-samples/messy-2026-12-16/number-as-word.csv` through 2A `Import Herd Roster (.CSV)` |

### What the fresh walk showed

- **Review warning (exact, both widths):**
  `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
  The review showed the warning once and offered `Merge 1 Animals Into This App` once.
- **Toast after Merge (exact, both widths):**
  `Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
- **Receipt (exact, both widths):**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 1 animal row from a 1-row file.` /
  `Already in your herd: 0 matched existing animals.` /
  `New animal added: 1.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
- **Row kept and saved as `Unknown` (both widths):** Herd shows `Active (1)` and
  `Viewing 1–1 of 1`, with `Number Sex` / `NUM-1` /
  `Unknown · New Zealand Red · Active` / `Unweighed` / `COI 0.0% · 0/14`.
- **Saved animal record shows `Unknown` (both widths):** the record header reads
  `NUM-1 · Rabbit · Active`, the name is `Number Sex`, and the line below reads
  `Unknown · New Zealand Red · DOB Oct 5, 2023`.
- **Errors:** `pageErrors: []` and no app console errors at both widths. One
  `static.cloudflareinsights.com` CSP message from the preview host was ignored. The loaded
  `assets/index-D8c0dNFy.js` returned HTTP 200 at both widths.

### Difference from the fixing chat's page

The fixing chat's page recorded the live preview build at commit `8adb18b6`, entry
`assets/index-Bs57v6Jn.js`, 379,436 B, built `2026-12-16T17:55:11.566Z`. This fresh-eyes check
built fresh `origin/main` `d7842a062` (which contains `8d7e279a4` and `8adb18b61`): entry
`assets/index-D8c0dNFy.js`, 378,394 B, built `2026-12-16T18:26:08.212Z`. That build identity is
the only difference. Every MESSY-5 sentence, the kept row saved as `Unknown`, the saved record's
`Unknown` sex, the receipt wording and the error counts match the fixing chat's page at both
widths. No MESSY-5 behaviour difference was seen.

### Screenshots

| View | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Review warning | [`390-review.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/390-review.png) | [`1280-review.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/1280-review.png) |
| Toast after Merge | [`390-toast.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/390-toast.png) | [`1280-toast.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/1280-toast.png) |
| Receipt | [`390-receipt.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/390-receipt.png) | [`1280-receipt.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/1280-receipt.png) |
| Herd row | [`390-herd.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/390-herd.png) | [`1280-herd.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/1280-herd.png) |
| Saved record | [`390-record.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/390-record.png) | [`1280-record.png`](../../screenshots/messy-5-fresh-eyes-2026-12-16/1280-record.png) |

### Files touched and scope

This page, 10 screenshots under `docs/screenshots/messy-5-fresh-eyes-2026-12-16/`, and the two
README index rows. No app code, test, wording, verdict or `TAG_READINESS` file was changed. No
wire entry was signed.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on fresh `origin/main` `d7842a062` exited 0. `dist/build.json`:
  `{"entry":"assets/index-D8c0dNFy.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T18:26:08.212Z","commit":"d7842a06","dev":false}`.
  `wc -c dist/assets/index-D8c0dNFy.js` reported `378394`. The build served from the local Vite
  preview on port 3012 at
  `https://pv-9d193ec95c1d-agent37-e57db99f-ab14-41c9-9169-5c77624f7e75.freebuff.site/import-export/`.
  Both widths loaded `assets/index-D8c0dNFy.js` (HTTP 200) and `build.json` (HTTP 200). Both
  `8d7e279a4` and `8adb18b61` are ancestors of `d7842a062`.
- **Walk setup:** Playwright Chromium, fresh `browser.newContext({ viewport, serviceWorkers: 'block', storageState })`
  per width; `storageState` carried only the preview cookie, so app storage started empty. Onboarding
  was `Use My Workspace` → `Use Rabbit` → `Import my records` → `Finish and open Import`. Then 2A
  `Import Herd Roster (.CSV)` file chooser was set to
  `docs/fixtures/import-samples/messy-2026-12-16/number-as-word.csv`. Review warning, merge,
  receipt, Herd and the record drawer were read from `body.innerText`; screenshots were taken at
  each step.
- **Exact values (both widths):** review warning
  `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`; toast
  `Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`;
  receipt `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 1 animal row from a 1-row file.` /
  `Already in your herd: 0 matched existing animals.` /
  `New animal added: 1.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`; Herd row
  `Number Sex` / `NUM-1` / `Unknown · New Zealand Red · Active` / `Unweighed` /
  `COI 0.0% · 0/14`, `Viewing 1–1 of 1`; saved record
  `NUM-1 · Rabbit · Active` / `Number Sex` /
  `Unknown · New Zealand Red · DOB Oct 5, 2023`. `pageErrors: []`; app `consoleErrors: []`.
- **CSV importer tests:** `npx vitest run` on 16 CSV/importer test files passed:
  `Test Files 16 passed (16)`, `Tests 141 passed (141)`. Per file:
  `csvImportMessyFiles.test.ts` (20), `csvSelfExportRoundTrip.test.ts` (12),
  `duplicateTagCsvRoundTrip.test.ts` (3), `csvNoNameColumnSentence.test.ts` (2),
  `csvBirthDateWarnings.test.ts` (5), `csvWeightUnitHint.test.ts` (4),
  `csvZipPhotoStaging.test.ts` (3), `csvExport.test.ts` (7), `importMessyFiles.test.ts` (18),
  `domainImportersTailResiduals.test.ts` (18), `csvRealKeeperFiles.test.ts` (11),
  `csvImportQuotingAndNumbers.test.ts` (5), `csvNumericAndTruncation.test.ts` (12),
  `archiveAndCsvUtilsBranches.test.ts` (13), `archiveAndCsvUtilsRefusals.test.ts` (5), and
  `kindlingCsvImportCard.test.ts` (3).
- **Checks:** `npm run verify:decisions`, `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:landing-tree`,
  `npm run verify:gates`, and `git diff --check` all passed.
- **Files touched:** `docs/agent/state/messy-5-fresh-eyes-2026-12-16.md`, 10 PNGs under
  `docs/screenshots/messy-5-fresh-eyes-2026-12-16/`, and rows in `docs/README.md` and
  `docs/agent/README.md`. No app code, test, gate, deploy file, decision row, verdict or
  `TAG_READINESS` file changed; no wire entry signed.
- **Next exact step:** none.
