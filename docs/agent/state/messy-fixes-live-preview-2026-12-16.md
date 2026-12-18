SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-1, MESSY-4 and MESSY-6 on the live preview — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `check/messy-fixes-live-2026-12-16`
**Base:** `origin/main` at `bf15e7007`
**Live site:** `https://askkim.github.io/A3-5/` serving `assets/index-C_QVaAx8.js` (379,436 B; live
`build.json` commit `982ac448`, built `2026-12-16T17:33:03.535Z`, `dev: false`)
**Defects:** MESSY-1, MESSY-4 and MESSY-6 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Earlier local checks:** [`messy-fix-check-2026-12-16.md`](./messy-fix-check-2026-12-16.md) and
[`messy-1-6-followup-2026-12-16.md`](./messy-1-6-followup-2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** live-preview proof only. No plan file was claimed. I recorded the bundle the
  live site serves, checked that it carries the fixes, and walked MESSY-1, MESSY-4 and MESSY-6 on
  `https://askkim.github.io/A3-5/` at 390 × 844 and 1280 × 900.
- **Done — live bundle:** the live HTML references `assets/index-C_QVaAx8.js` (379,436 B, HTTP 200),
  and the live `build.json` reads commit `982ac448`, built `2026-12-16T17:33:03.535Z`, `dev: false`.
  Commit `982ac448` includes the MESSY-1 and MESSY-6 fix `93e65e2e6` and the MESSY-4 fix
  `7a9b9cde9`. The live chunks carry the fix strings (`calendarImportWrite-BgzSf4T8.js` has
  `The date window left out no entries.`, `1 entry has a date that could not be read.` and
  `The date in this entry could not be read`; `ImportExportHubScreen-DideiLB6.js` has
  `New animals added`). Both live walk contexts loaded `assets/index-C_QVaAx8.js` with status 200.
- **Done — MESSY-1 passes at both widths:** fresh Rabbit sample herd, `same-name-no-tag.csv` through
  the External Platform Importer. The review read `Animals & Ancestors 2`,
  `Merge 2 Animals Into This App`,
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
  `COI 0.0% · 0/14`, and `Viewing 1–2 of 2`.
- **Done — MESSY-4 passes at both widths:** on the same live site with `calendar-defects.ics`, the
  review read `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`. The timed row
  `Bred - Firestorm x Ember Cross` showed `2026-12-22` and `Adds 6 chores: ...` from Jan 5 through
  Mar 5, 2027. `Create 3 pairings` gave `Created 3 breeding records. 2 entries skipped.` Hub read
  `293 animals · 6 breedings` and `1 species · 25 chores`. The Breeding ledger read
  `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` with
  `Bred Dec 22, 2026 · Due Jan 22, 2027`. Tasks listed all six Ember Cross chores: Jan 5, Jan 19,
  Jan 22, Feb 12, Feb 19 and Mar 5, 2027.
- **Done — MESSY-6 passes at both widths:** the same live review read
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`
  The old sentence `The date window left out 1 entry.` was gone.
- **Page errors:** none. Both widths had `errs: []` for the import walk and the calendar walk.
- **Files touched:** this page, 20 screenshots under `docs/screenshots/messy-fixes-live-2026-12-16/`,
  and the two README index rows. No app code, no findings verdict and no `TAG_READINESS` file was
  changed. No wire entry was signed.
- **Next exact step:** none. The live preview shows MESSY-1, MESSY-4 and MESSY-6 working at both
  widths.
- **Follow-up (2026-12-16):** added to `TAG_READINESS_2026-12-14.md` row 2 (CSV import) and row 5
  (calendar) as dated live proof lines; no verdict changed.

## PART 2 — FOR AI / DEVELOPERS

- **Live bundle check:** `curl` of `https://askkim.github.io/A3-5/` returned HTTP 200, `last-modified:
  Wed, 16 Dec 2026 17:33:21 GMT`, and referenced `assets/index-C_QVaAx8.js`; the bundle returned
  HTTP 200 with 379,436 bytes. `https://askkim.github.io/A3-5/build.json` read
  `entry: assets/index-C_QVaAx8.js`, `appVersion: 0.1.0-alpha.3`, `builtAt:
  2026-12-16T17:33:03.535Z`, `commit: 982ac448`, `dev: false`. `git merge-base --is-ancestor
  6cd288c4e 982ac448d` exited 0.
- **Walk setup:** Playwright Chromium on `https://askkim.github.io/A3-5/`, fresh context per width
  and per walk, service workers blocked, onboarding org `Messy Live Check 1` (import) or
  `Messy Live Check 2` (calendar), sample mode, fresh Rabbit sample herd. MESSY-1 used
  `/import-export/`, `02 · Imports`, `#external-platform-importer input[type="file"]` set to
  `docs/fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv`, then
  `Merge 2 Animals Into This App`, `Close Receipt`, and Herd. The calendar walk used
  `Review a Calendar (.ICS) File` and `#calendar-import-file` set to
  `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`.
- **Exact live wording (same at both widths):** review `Animals & Ancestors 2` and
  `Merge 2 Animals Into This App`; receipt `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`; herd `Active (2)`, `Does (2)`,
  two `Echo` rows, `Viewing 1–2 of 2`; timed row `Bred - Firestorm x Ember Cross` / `2026-12-22`
  with six chores; ledger `Bred Dec 22, 2026 · Due Jan 22, 2027`; MESSY-6 sentence
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`
  Both `m1_errs` and `cal_errs` were `[]` at both widths.
- **Screenshots (390 × 844 and 1280 × 900):**
  - [`m1-review-390.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-review-390.png),
    [`m1-review-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-review-1280.png)
  - [`m1-review-merge-390.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-review-merge-390.png),
    [`m1-review-merge-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-review-merge-1280.png)
  - [`m1-receipt-390.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-receipt-390.png),
    [`m1-receipt-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-receipt-1280.png)
  - [`m1-herd-390.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-herd-390.png),
    [`m1-herd-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/m1-herd-1280.png)
  - [`calendar-review-top-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-review-top-390.png),
    [`calendar-review-top-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-review-top-1280.png)
  - [`calendar-review-timed-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-review-timed-390.png),
    [`calendar-review-timed-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-review-timed-1280.png)
  - [`calendar-created-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-created-390.png),
    [`calendar-created-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-created-1280.png)
  - [`calendar-hub-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-hub-390.png),
    [`calendar-hub-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-hub-1280.png)
  - [`calendar-ledger-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-ledger-390.png),
    [`calendar-ledger-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-ledger-1280.png)
  - [`calendar-chores-390.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-chores-390.png),
    [`calendar-chores-1280.png`](../../screenshots/messy-fixes-live-2026-12-16/calendar-chores-1280.png)
- **Checks:** docs checks recorded in the landing handoff for this branch. No prompt, scorecard,
  deploy file, budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
