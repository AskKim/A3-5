SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — CSV review wording fix (one commit button), 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `fix/csv-review-one-button-2026-12-16`
**Base:** fresh `origin/main` at `19ec79b5a` (`19ec79b5a6369b134bb235b1745b9bcf7e180060`), fetched 2026-12-16.
**Fix commit:** `daaadbb15d7b391744a15fa26e86f142c8a4ffc1` (`daaadbb15`).
**Scope:** apply Bea's 13:02 ruling on the CSV review wording. No receipt change, no new screen, no layout move.

## PART 1 — FOR HUMANS

- **Ruling applied (Option 1, one commit button).** Removed
  `Import N Animals From This Export` from the own-export block. The bottom
  `Merge N Animals Into This App` button (with its conflict suffix) is now the only commit button.
  The own-export sentence points to that button instead of saying `one press`:
  `This file is the app's own herd roster export. Use Merge N Animals Into This App below; the
  column list is still here if you want to check it.`
- **Warning wording.** All-matched, blank-fill and conflict reviews now show
  `No new animals will be added: all N animals in this file already match animals in this
  workspace.` above the one commit button. The old `Nothing new will be added: all N animals in
  this file are/is already in this workspace.` wording is gone.
- **Own-file review name.** When the staged file is the app's own export, the heading reads
  `Herd Records Spreadsheet Review` and the badge reads `This app's own CSV`. The other-programs
  summary and the 2B heading/description are hidden for that review. Other files keep
  `External Platform Importer` / `Other platforms · CSV · JSON`.
- **Blank-fields line left for after the tag.** `Blank fields on matched animals will be filled.`
  is not shown. The preview has no pre-commit blank-field tracking to tell whether a matched
  animal has a blank field the file will fill, so per Bea's ruling it is left out and noted on the
  findings page.
- **No receipt, screen or layout change.** Merge receipts still read the same lines; the same
  review panel and field order remain.
- **Tests.** Updated `externalImporterPanel.deep.render.test.tsx`,
  `hubImportsPanel.render.test.tsx` and `csvSelfExportRoundTrip.test.ts` so the old
  `Import … From This Export` button, the `one press` sentence and the old
  `Nothing new will be added` warning cannot come back. 23 CSV/importer test files passed
  **255 tests**; `npx tsc --noEmit` passed; `npm run build` passed.
- **Build and walk.** Built at fix commit `daaadbb15`: `dist/build.json` entry
  `assets/index-DYrCPT7D.js` (**378,394 B**), built `2026-12-16T19:29:20.705Z`, commit
  `daaadbb1`, `dev: false`. Served with `npx vite preview --host 0.0.0.0 --port 3016 --strictPort
  --bypass-lock` on the chat preview host. Walked in the cloud browser at **390 × 844** and
  **1280 × 900** in fresh Rabbit workspaces for six states: new animals from another program,
  app's own export adds 3 new, mixed add+update (3 matched + 1 new), blank-fill update (3
  matched), all matched (3 matched), and changed-value conflict (4 matched, 1 animal · 2 fields).
  Exact headings, badges, warnings, button labels and one-commit-button counts are in the table on
  `CSV_IMPORT_REVIEW_WORDING_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/csv-review-one-button-2026-12-16.md.
- **Errors.** 0 page errors and 0 app console errors. The preview host logged
  `manifest.webmanifest` 403 and a blocked Cloudflare beacon CSP message; every app asset returned
  200.
- **Screenshots.** 24 PNGs under
  [`docs/screenshots/csv-review-one-button-2026-12-16/`](../../screenshots/csv-review-one-button-2026-12-16/),
  one pair (top and review/button) per state per width.
- **TAG_READINESS.** Updated only rows 1 and 3 of
  [`TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md) with a dated pointer to this fix
  and walk; no other row, header or verdict changed.
- **Docs checks.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates` and `git diff --check` PASS.

## PART 2 — FOR AI / DEVELOPERS

- **Fix commit:** `daaadbb15d7b391744a15fa26e86f142c8a4ffc1` on branch
  `fix/csv-review-one-button-2026-12-16`, based on `19ec79b5a`.
- **Files changed (`src/`):** `src/components/external-importer/ownHerdRosterExport.ts` (new shared
  detector for the app's own roster export); `ExternalImporterHeader.tsx` (conditional heading,
  badge and hidden summary); `ImportMappingSection.tsx` (removed shortcut, own-export sentence
  points at the bottom button); `ImportPreviewSection.tsx` (stops passing commit props to the
  mapping section); `ExternalImporterPanel.tsx` (own-export state and `onOwnExportChange` callback);
  `externalImporterTypes.ts` (callback prop); `HubImportsPanel.tsx` (hides 2B heading/description
  for an own export); `ImportReviewSection.tsx` (sample-replacement warning filter matches the new
  wording); `src/domain/importers/pedigreeImportEngine.ts` (new `No new animals...` warning).
- **Tests changed:** `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`,
  `src/components/__tests__/hubImportsPanel.render.test.tsx`,
  `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`.
- **Test commands:** `npx vitest run src/domain/__tests__/csv*.test.ts
  src/domain/__tests__/*Importer*.test.ts src/domain/__tests__/duplicateTagCsvRoundTrip.test.ts
  src/features/csv-importer src/components/__tests__/externalImporter*.test.tsx
  src/components/__tests__/hubImportsPanel.render.test.tsx
  src/components/__tests__/importCommitSectionCounts.test.tsx` → 23 files, 255 tests pass;
  `npx tsc --noEmit` exit 0; `npm run build` exit 0.
- **Build identity:** `dist/build.json`: entry `assets/index-DYrCPT7D.js`, 378,394 B, builtAt
  `2026-12-16T19:29:20.705Z`, commit `daaadbb1`, `dev: false`.
- **Walk files:** invented CSVs generated with `exportAnimalsCsv`:
  `silverbrook-herd.csv` (1,045 B, 3 rows), `silverbrook-herd-fill.csv` (1,063 B, 3 rows),
  `silverbrook-herd-update.csv` (1,253 B, 4 rows), `silverbrook-herd-changed.csv` (1,254 B, 4 rows);
  `other-program.csv` (145 B, 6 columns, 2 rows). Screenshots are viewport captures; each state has
  `-top` and `-button` for 390 and 1280.
- **No wire signature.**
