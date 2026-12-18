SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-2 and MESSY-3 on the live preview — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `check/messy-2-3-live-2026-12-16`
**Base:** `origin/main` at `1c4d5444f`
**Live site:** `https://askkim.github.io/A3-5/` serving `assets/index-DTzKmmMa.js` (379,436 B; live
`build.json` `commit: f354143f`, `builtAt: 2026-12-16T18:14:45.194Z`, `dev: false`)
**Defects:** MESSY-2 and MESSY-3 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Earlier live proof:** [`messy-fixes-live-preview-2026-12-16.md`](./messy-fixes-live-preview-2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** live-preview proof only. No plan file was claimed. I walked MESSY-2
  (`duplicate-tags.csv`) and MESSY-3 (`calendar-defects.ics`) on `https://askkim.github.io/A3-5/`
  at 390 × 844 and 1280 × 900. I also walked the other CSV edge-case samples in the same fresh herd
  where possible. No `TAG_READINESS` edit and no verdict change were made.
- **Live bundle moved during the pass:** at the first check the live `build.json` read
  `commit: 8adb18b6`, entry `assets/index-Bs57v6Jn.js` (379,436 B), matching the brief. The live site
  then moved to `commit: 92bd74f3`, entry `assets/index-BCgEnb8S.js` (379,436 B), built
  `2026-12-16T18:08:42.371Z`, and then to `commit: f354143f`, entry `assets/index-DTzKmmMa.js`
  (379,436 B), built `2026-12-16T18:14:45.194Z`. The final recorded walks at both widths loaded
  `assets/index-DTzKmmMa.js` with HTTP 200, and `build.json` before and after read `f354143f`. The
  old `index-Bs57v6Jn.js` now returns 404.
- **Done — MESSY-2 passes at both widths:** fresh Rabbit sample herd (293 animals),
  `duplicate-tags.csv` through the External Platform Importer. The review read
  `Isolated Species Detected: Rabbit` (not Cat),
  `Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
  animals plus 34 other sample records) with the 2 Rabbit animals from this file.`,
  `All 6 columns are mapped.`, `2 rows · 6 columns: 6 mapped`, `Samples: Dup One · Dup Two`,
  `Samples: DUP-7`, `Samples: First invented row with tag DUP-7 · Second invented row with tag DUP-7`,
  `Detected 2 record(s) with duplicate ID/tattoo. Importing will succeed and flag these profiles &
  pedigrees for attention so you can locate, review, or ignore them in Herd.`,
  `Herd Lifecycle Classification: 2 animals · 2 active · 0 archived`,
  `Two animals have the ear tag DUP-7, so both were kept — check which one you meant.`, and
  `Merge 2 Animals Into This App`. No Cat species and no custom species appeared.
- **MESSY-2 receipt and herd:** receipt read
  `Import receipt — Spreadsheet & JSON Pedigree Importer`,
  `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`,
  `Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).`,
  `Import completed with 2 record(s) needing review (2 with duplicate ID/tattoo). Profiles &
  pedigrees were flagged for attention.`, with `Dup One (DUP-7) · Rabbit` and
  `Dup Two (DUP-7) · Rabbit`. The toast read
  `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.` Hub read
  `2 animals · 0 breedings` and `1 species · 0 chores`. Herd read `Species: Rabbit`, `Active (2)`,
  `Bucks (1)`, `Does (1)`, `Viewing 1–2 of 2`, with `Import Conflict Alert (2 flagged records)`, and
  rows `Dup One` / `DUP-7` / `Doe · New Zealand Red · Active` and `Dup Two` / `DUP-7` /
  `Buck · New Zealand Red · Active`, both marked `Needs Attention` and `Conflict Alert`.
- **Extra CSV edge-case samples walked in the same fresh herd, both widths:**
  - `blank-name.csv`: review `In "blank-name.csv", 1 rows named no animal and were skipped.`,
    `2 rows · 6 columns: 6 mapped`, `Merge 1 Animals Into This App`; receipt
    `Import worked: 1 animal added from Spreadsheet & JSON Pedigree Importer.`,
    `Came in: 1 animal row from a 2-row file.`,
    `Already in your herd: 0 matched existing animals.`,
    `Left out: 1 row — no animal name or ear tag, so it was skipped.`
  - `mixed-dates.csv`: review
    `In "mixed-dates.csv", 2 birth dates could be day or month first and were read month first.`,
    `3 rows · 5 columns: 5 mapped`, `Merge 3 Animals Into This App`; receipt
    `Came in: 3 animal rows from a 3-row file.`,
    `Already in your herd: 0 matched existing animals.`, `New animals added: 3.`,
    `Left out: 0 rows — every row had an animal name or ear tag.`
  - `number-as-word.csv`: review
    `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`,
    `1 row · 5 columns: 5 mapped`, `Merge 1 Animals Into This App`; receipt
    `Came in: 1 animal row from a 1-row file.`,
    `Already in your herd: 0 matched existing animals.`,
    `Left out: 0 rows — every row had an animal name or ear tag.`
  - `everbreed-shape.csv`: review `Not imported: Rabbit ID, Date Acquired.`,
    `4 rows · 11 columns: 9 mapped, 2 not imported`, `Merge 4 Animals Into This App`; receipt
    `Came in: 4 animal rows from a 4-row file.`,
    `Already in your herd: 0 matched existing animals.`, `New animals added: 4.`,
    `Left out: 0 rows — every row had an animal name or ear tag.`
  - `evans-shape.XPEDX`: review
    `Skipped unsupported file(s) (evans-shape.XPEDX). Save Excel sheets as CSV; export other
    programs' pedigrees as CSV.`; `Merge 0 Animals Into This App` was disabled and nothing was
    written.
  - **Not walked this round:** `same-name-no-tag.csv` was not re-walked; it was already
    live-proven at both widths in the earlier state page. All other CSV edge-case sample files in
    the findings page were walked this round.
- **Done — MESSY-3 passes at both widths:** with `Show every calendar entry` checked, the review of
  `calendar-defects.ics` read
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`
  and `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`. All five in-window
  rows were listed: `Bred - Copper Creek Firestorm x Copper Creek Rabbitry Tansy` on `2026-12-20`
  with six chores; `Bred - Firestorm x Ember Cross` on `2026-12-22` with six chores;
  `Vet visit, hoof trim; Dec 20` on `2026-12-21` with
  `No species assigned · No species code and pairing in this title — left for you to read.` and
  `Skipped — counted at the end, never dropped.`; `Entry with no title` on `2026-12-23` with
  `No species assigned · This calendar entry has no title, so there is nothing to save.`; and the
  recovered unclosed `Bred - Firestorm x Tansy` on `2026-12-24` with six chores. The skipped lines
  at the bottom read `Skipped Vet visit, hoof trim; Dec 20 — This title is not a pairing, so there
  is nothing to save.` and `Skipped Entry with no title — This calendar entry has no title, so
  there is nothing to save.` The `Create 3 pairings` button reported
  `Created 3 breeding records. 2 entries skipped.` After import the review read
  `Read 2 entries in calendar-defects.ics — no breeding pairings ready.`,
  `1 calendar entry has no title and stays skipped.`,
  `1 title is not a pairing (chores, shows and notes) and stay skipped.`, `Create 0 pairings`, and
  both skipped lines remained. All six VEVENTs were accounted for: five in-window rows plus the one
  unreadable date; no entry silently disappeared.
- **Superseded:** The older MESSY-3 figures in this PART 1 are kept as history; the Follow-up section below has the current figures.
- **Page errors:** no page errors on either walk at either width. MESSY-2 and the extra CSV walks
  had no console errors. MESSY-3 at 1280 × 900 had no console errors. MESSY-3 at 390 × 844 logged
  two console errors: `Failed to load resource: the server responded with a status of 503 ()`; all
  calendar actions still completed.
- **Files touched:** this page, screenshots under `docs/screenshots/messy-2-3-live-2026-12-16/`, and
  the two README index rows. No app code, no findings verdict, no `TAG_READINESS` edit and no wire
  entry was touched.
- **Next exact step:** none. MESSY-2 and MESSY-3 work on the live preview at both widths.

## PART 2 — FOR AI / DEVELOPERS

- **Live bundle check:** `curl` of `https://askkim.github.io/A3-5/build.json` before and after the
  final run returned `entry: assets/index-DTzKmmMa.js`, `appVersion: 0.1.0-alpha.3`, `builtAt:
  2026-12-16T18:14:45.194Z`, `commit: f354143f`, `dev: false`; the bundle returned HTTP 200 with
  379,436 bytes. The live site moved during the pass from `8adb18b6` / `assets/index-Bs57v6Jn.js`
  to `92bd74f3` / `assets/index-BCgEnb8S.js` and then to `f354143f` / `assets/index-DTzKmmMa.js`.
  Every final walk context loaded `assets/index-DTzKmmMa.js` with HTTP 200.
- **Walk setup:** Playwright Chromium on `https://askkim.github.io/A3-5/`, fresh context per width
  and per walk, service workers blocked, onboarding org `Messy Live 2` or `Messy Live 3`, sample
  mode, fresh Rabbit sample herd. MESSY-2 used `/import-export/`, `02 · Imports`,
  `#external-platform-importer input[type="file"]` set to
  `docs/fixtures/import-samples/messy-2026-12-16/duplicate-tags.csv`, then
  `Merge 2 Animals Into This App`, `Close Receipt`, Hub and Herd. MESSY-3 used
  `Review a Calendar (.ICS) File` and `#calendar-import-file` set to
  `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`, then
  `Show every calendar entry` and `Create 3 pairings`.
- **Exact live wording (same at both widths):** MESSY-2 review `Isolated Species Detected: Rabbit`,
  `Merge 2 Animals Into This App`, receipt `Came in: 2 animal rows from a 2-row file.` /
  `Already in your herd: 0 matched existing animals.` / `New animals added: 2.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`, herd `Species: Rabbit`,
  `Dup One` / `Dup Two` (`DUP-7`), `Doe` / `Buck`; MESSY-3 review
  `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`,
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`,
  `Entry with no title` on `2026-12-23`, recovered `Bred - Firestorm x Tansy` on `2026-12-24`, and
  `Created 3 breeding records. 2 entries skipped.`
- **Superseded:** The older MESSY-3 figures in this PART 2 are kept as history; the Follow-up section below has the current figures.
- **Screenshots (390 × 844 and 1280 × 900):**
  - [`m2-review-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-review-390.png),
    [`m2-review-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-review-1280.png)
  - [`m2-review-merge-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-review-merge-390.png),
    [`m2-review-merge-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-review-merge-1280.png)
  - [`m2-receipt-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-receipt-390.png),
    [`m2-receipt-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-receipt-1280.png)
  - [`m2-hub-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-hub-390.png),
    [`m2-hub-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-hub-1280.png)
  - [`m2-herd-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-herd-390.png),
    [`m2-herd-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m2-herd-1280.png)
  - [`m3-review-top-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-top-390.png),
    [`m3-review-top-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-top-1280.png)
  - [`m3-review-untitled-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-untitled-390.png),
    [`m3-review-untitled-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-untitled-1280.png)
  - [`m3-review-recovered-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-recovered-390.png),
    [`m3-review-recovered-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-review-recovered-1280.png)
  - [`m3-created-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-created-390.png),
    [`m3-created-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-created-1280.png)
  - [`extra-mixed-dates-review-390.png`](../../screenshots/messy-2-3-live-2026-12-16/extra-mixed-dates-review-390.png),
    [`extra-mixed-dates-review-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/extra-mixed-dates-review-1280.png)
  - [`extra-mixed-dates-receipt-390.png`](../../screenshots/messy-2-3-live-2026-12-16/extra-mixed-dates-receipt-390.png),
    [`extra-mixed-dates-receipt-1280.png`](../../screenshots/messy-2-3-live-2026-12-16/extra-mixed-dates-receipt-1280.png)
- **Checks:** docs checks recorded in the landing handoff for this branch. No prompt, scorecard,
  deploy file, budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.

## Follow-up — MESSY-3 390×844 503 re-check (2026-12-16)

- **Live build:** `build.json` before and after both re-walks read
  `entry: assets/index-WStSQ5C-.js`, `commit: 043ca745`, `builtAt: 2026-12-16T18:34:52.705Z`,
  `dev: false`. Each re-walk loaded `assets/index-WStSQ5C-.js` with HTTP 200.
- **Walk 1 (18:41:38.802Z–18:41:46.202Z):** fresh context at 390×844, org `Messy 3 Recheck 1`,
  sample mode, `calendar-defects.ics` through `Review a Calendar (.ICS) File` and
  `#calendar-import-file`. Review read `The date window left out no entries.` and
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`; the bad-date row now
  reads `Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be read,
  so there is nothing to save.` After `Create 3 pairings`, the receipt read
  `Created 3 breeding records. 3 entries skipped.` (this is the MESSY-6 fix now on live; no verdict
  change). Console errors: none. Page errors: none. Failed responses: none. Failed requests: none.
  Walk 1 logged two console warnings (count).
- **Walk 2 (18:41:56.516Z–18:42:03.575Z):** fresh context at 390×844, org `Messy 3 Recheck 2`,
  sample mode, same fixture and flow. Same review counts and wording, and the same
  `Created 3 breeding records. 3 entries skipped.` Console errors: none. Page errors: none. Failed
  responses: none. Failed requests: none. The two console warnings were both
  `Service Worker registration blocked by Playwright` (from our service-worker block). The network
  log had no response with status 400 or higher; `assets/index-WStSQ5C-.js` and `build.json` both
  returned 200.
- **503 result:** the 503 did not come back. It was seen once on the earlier `f354143f` /
  `index-DTzKmmMa.js` walk at 390×844, and was not reproduced on either re-walk on `043ca745` /
  `index-WStSQ5C-.js` at 18:41:38Z or 18:41:56Z. The earlier log recorded only the console text, not
  the failed request URL, so I cannot name the request from that walk. Both re-walk network logs
  show no failed request.
- **Screenshots:**
  [`m3-recheck-run1-review-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-recheck-run1-review-390.png),
  [`m3-recheck-run1-created-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-recheck-run1-created-390.png),
  [`m3-recheck-run2-review-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-recheck-run2-review-390.png),
  [`m3-recheck-run2-created-390.png`](../../screenshots/messy-2-3-live-2026-12-16/m3-recheck-run2-created-390.png).
- **No edits:** no `TAG_READINESS` edit, no verdict change and no wire entry.
