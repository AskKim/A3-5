SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-1 and MESSY-6 fresh-eyes follow-up — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `check/messy-1-6-followup-2026-12-16`
**Base:** `origin/main` at `d2f73f963` (includes `6cd288c4e` and fix `93e65e2e6`)
**Defects:** MESSY-1 and MESSY-6 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Earlier check:** [`messy-fix-check-2026-12-16.md`](./messy-fix-check-2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** follow-up to the earlier fresh-eyes check. No plan file was claimed. Fresh
  `origin/main` `d2f73f963` includes `6cd288c4e` (`93e65e2e6`), so I built the keeper app and walked
  MESSY-1 and MESSY-6 at 390 × 844 and 1280 × 900.
- **Done — MESSY-1 passes at both widths:** fresh build `assets/index-BuXpJ-qX.js`, 378,394 B,
  `commit: d2f73f96`, `dev: false`; fresh Rabbit sample herd (293 animals); fixture
  `same-name-no-tag.csv` through the External Platform Importer. The review read
  `Animals & Ancestors 2` (0 parent links), `Merge 2 Animals Into This App`,
  `Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
  animals plus 34 other sample records) with the 2 Rabbit animals from this file.`,
  `2 rows · 6 columns: 6 mapped`, `Samples: Echo`, and
  `Samples: First invented Echo with no tag · Second invented Echo with no tag`. The receipt read
  `Import receipt — Spreadsheet & JSON Pedigree Importer`,
  `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`, and
  `Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).`
  The toast read `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.` Herd
  read `Active (2)`, `Does (2)`, two `Echo` rows each `Doe · New Zealand Red · Active` with
  `COI 0.0% · 0/14`, and `Viewing 1–2 of 2`. No page errors.
- **Done — MESSY-6 passes at both widths:** the same fresh build and `calendar-defects.ics` review
  read `The date window left out no entries. 1 entry has a date that could not be read. It was left
  out.` The old sentence `The date window left out 1 entry.` is gone. Review counts stayed
  `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`. No page errors.
- **Older-build figures, superseded:** the MESSY-6 figures above are from build `d2f73f963` and are kept as history. Fresh main reads `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` with `The date window left out no entries.` and lists `2026-12-32` as a skipped row; see [`messy-1-4-6-fresh-eyes-2026-12-16.md`](./messy-1-4-6-fresh-eyes-2026-12-16.md) and the MESSY-6 fix section in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md.
- **Tests:** `npx vitest run` on seven files passed 7 files, 98 tests:
  `importMessyFiles.test.ts` (18), `calendarImportModal.render.test.tsx` (20),
  `calendarImportMessy4.test.ts` (2), `icsReader.test.ts` (8),
  `calendarImportMatching.test.ts` (32), `calendarImportApply.test.ts` (10) and
  `calendarImportTasks.test.ts` (8).
- **Files touched:** this follow-up page, 10 screenshots under
  `docs/screenshots/messy-1-6-followup-2026-12-16/`, a link in the earlier state page, and the two
  README index rows. No app code, no findings verdict and no `TAG_READINESS` file was changed. No
  wire entry was signed.
- **Next exact step:** none. MESSY-1, MESSY-4 and MESSY-6 are verified on fresh main.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on `d2f73f963` passed; `dist/build.json` read
  `entry: assets/index-BuXpJ-qX.js`, `commit: d2f73f96`, `builtAt: 2026-12-16T17:20:58.411Z`,
  `dev: false`; entry size 378,394 B. Preview served at `http://127.0.0.1:3025/` with
  `npx vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock`.
- **Walk setup:** Playwright Chromium, fresh context per width and per defect, service workers
  blocked, onboarding org `Messy Fix Check 1` or `Messy Fix Check 6`, sample mode. MESSY-1 used
  `/import-export/`, `02 · Imports`, `#external-platform-importer input[type="file"]` set to
  `docs/fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv`, then
  `Merge 2 Animals Into This App`, `Close Receipt`, and Herd. MESSY-6 used
  `Review a Calendar (.ICS) File` and `#calendar-import-file` set to
  `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`.
- **MESSY-1 exact text (same at both widths):** review `Animals & Ancestors 2` /
  `Merge 2 Animals Into This App`; receipt `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`; herd `Active (2)`, `Does (2)`,
  two `Echo` rows, `Viewing 1–2 of 2`. `errs` was `[]` at both widths.
- **MESSY-6 exact sentence (same at both widths):**
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`
  `errs` was `[]` at both widths.
- **Older-build figures, superseded:** this exact sentence was recorded on build `d2f73f963`; fresh main reads `The date window left out no entries.` with the 6-entry wording (`6 entries ... 3 skipped`) and the `2026-12-32` skipped row in [`messy-1-4-6-fresh-eyes-2026-12-16.md`](./messy-1-4-6-fresh-eyes-2026-12-16.md) and the MESSY-6 section in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md.
- **Screenshots (390 × 844 and 1280 × 900):**
  - [`m1-review-390.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-review-390.png),
    [`m1-review-1280.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-review-1280.png)
  - [`m1-review-merge-390.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-review-merge-390.png),
    [`m1-review-merge-1280.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-review-merge-1280.png)
  - [`m1-receipt-390.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-receipt-390.png),
    [`m1-receipt-1280.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-receipt-1280.png)
  - [`m1-herd-390.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-herd-390.png),
    [`m1-herd-1280.png`](../../screenshots/messy-1-6-followup-2026-12-16/m1-herd-1280.png)
  - [`m6-review-390.png`](../../screenshots/messy-1-6-followup-2026-12-16/m6-review-390.png),
    [`m6-review-1280.png`](../../screenshots/messy-1-6-followup-2026-12-16/m6-review-1280.png)
- **Checks:** docs checks recorded in the landing handoff for this branch. No prompt, scorecard,
  deploy file, budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
