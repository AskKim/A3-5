SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 75 — offline defects fixed earlier re-run as fixed cases on the current build

## PART 1 — FOR HUMANS

Shape 75 re-ran offline defects fixed earlier on the current build. Four shape 71 update-chain cases are still open; the shape 47, tab-close, clock and file-name fixes hold.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, base `origin/main` `19d0a1a0d`
**Build walked:** production keeper build from `npm run build` (`dist/` served by `vite preview`), entry `assets/index-DLTW0I6L.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T04:29:46.730Z`, `commit` `19d0a1a0`, `dev: false`, base `/`, 121 precache entries, 4655.96 KiB.
**Device and screen:** Cloud preview browser, viewport 390 × 844 and 1280 × 900, service worker active and controlling, Manual Offline Mode OFF, sample Rabbit herd (327 animals, 11 active), one long-name animal (`Animal47` + 592 `A`, ear `Ear47` + 595 `E`, weight `99999999999999980000`) and a 600-character farm name on the layout cases.
**Scope:** docs only. No app code, finding page, test, budget or gate changed. This page records what was seen on the build above.

How each group was re-run:
- Shape 71 update-chain cases: service worker active; browser context set offline (`context.setOffline(true)`); each address opened in a new tab.
- Shape 47 layout cases: measured DOM boxes (`clientWidth`, `scrollWidth`, height, `title`) at 390 × 844 and 1280 × 900 with the worst values typed through the app.
- Tab-close cases: pending marks read from `localStorage` during each action; a closed-tab mark (dead `tabId`, no Web Lock held) was planted for the save, import and backup notices because the IndexedDB write completed before the tab close in this browser lane.
- Shape 62 clock and file-name cases: focused tests on the current tree plus one browser clock check (`America/Chicago`, fixed `2026-12-27T02:00:00.000Z`, service worker on) and code reads at each fixed site.

## Rows — one per case

| # | Case id | Fix meant to do | What I saw on the current build | Result |
| --- | --- | --- | --- | --- |
| 1 | `UPDATE-CHAIN-PRIVACY-OFFLINE-1` (shape 71) | Open `/privacy.html` offline from a cached page or plain sentence. | Offline navigation to `/privacy.html` failed with `net::ERR_INTERNET_DISCONNECTED`; no cached page and no plain sentence. Finding page still marks the row **OPEN**. | **REOPENED** |
| 2 | `UPDATE-CHAIN-NOTICES-OFFLINE-1` (shape 71) | Open `/THIRD_PARTY_NOTICES.txt` offline. | Offline navigation failed with `net::ERR_INTERNET_DISCONNECTED`; no cached file. Finding page still marks the row **OPEN**. | **REOPENED** |
| 3 | `UPDATE-CHAIN-PRINT-PAGE-OFFLINE-1` (shape 71) | Open `/desktop-print.html` offline. | Offline navigation failed with `net::ERR_INTERNET_DISCONNECTED`; `vite.config.ts` still ignores `desktop-print.html`. Finding page still marks the row **OPEN**. | **REOPENED** |
| 4 | `UPDATE-CHAIN-UNLINKED-STATIC-OFFLINE-1` (shape 71) | Open `/robots.txt`, `/llms.txt`, `/desktop-sandbox-chooser.html` offline. | All three failed with `net::ERR_INTERNET_DISCONNECTED`. Finding page still marks the row **OPEN**. (`/` opened offline from cache.) | **REOPENED** |
| 5 | `LONG-HOME-HEADING-47` (shape 47, fixed `e788f61ac`) | Wrap the Home heading with the full 600-character herd name. | At 390: `H2` 356 px wide, height 1,552 px, `scrollWidth` 356 = client, document `scrollWidth` 380 = client. At 1280: 672 px wide, height 1,124 px, `scrollWidth` 672 = client, document 1270 = client. | **HOLDS** |
| 6 | `LONG-HERD-ROW-47` (shape 47, fixed `e788f61ac`) | Drop the clamp for a long unbroken name; wrap and title the ear number inside the row. | At 390: row 266 × 961 px (`scrollWidth` 266); ear 214 × 336 px with 600-character `title`; no horizontal spill, document 380 = client. At 1280: row 1,132 px (`scrollWidth` 1,132), name/ear wrapped and titled; document 1270 = client. | **HOLDS** |
| 7 | `LONG-PROFILE-TEXT-47` (shape 47, fixed `e1383d4e0`) | Wrap the profile `H2`, ear line (with 600-character title) and `No breeding recorded` paragraph. | At 390: `H2` 322 × 1,088 px, ear 322 × 240 px with 600-character `title`, paragraph 322 × 272 px; all `scrollWidth` = client; document 380 = client. At 1280: `H2` 685 × 720 px, ear 685 × 112 px with title, paragraph 1,172 × 96 px; no horizontal overflow (document 1270 = client). | **HOLDS** |
| 8 | `LONG-PROFILE-WEIGHT-47` (shape 47, fixed `e1383d4e0`) | Wrap the 20-digit weight inside its fact box. | At 390: `99999999999999980000 lb 0 oz` wraps in 153 px box to 40 px tall (`scrollWidth` 153 = client); at 1280 it is 281 px × 20 px (`scrollWidth` 281 = client); document 380/1270 = client. | **HOLDS** |
| 9 | `LONG-SETTINGS-NAME-47` (shape 47, fixed `e1383d4e0`) | Keep both Settings name spans inside their boxes and add the 600-character `title`. | At 390: summary span 286 px inside 286 px parent, value span 130 px inside 152 px cell, both `title` 600 chars. At 1280: 523 px inside 523 px and 264 px inside 286 px, both `title` 600 chars; document 380/1270 = client. | **HOLDS** |
| 10 | `LONG-BENCH-NAME-47` (shape 47, fixed `e1383d4e0`) | Wrap Bench `H2`, ear number and queue name; keep the strip compact with a 600-character title. | At 390: `H2` 320 × 812 px with title, ear 320 × 224 px with title, queue name 280 × 304 px with title; `scrollWidth` = client; document 380 = client. At 1280: `H2` 1,170 × 320 px, ear 1,170 × 64 px, queue 1,138 × 80 px, all titled; document 1270 = client. | **HOLDS** |
| 11 | `LONG-BREEDING-NOTES-47` (shape 47, fixed `e788f61ac`) | Wrap the 600-character note in the ledger row; no sideways ledger scroll. | Logged a new pairing with `Breed47` + 593 `B`: at 390 the note is 292 × 288 px (`scrollWidth` 292 = client), row 292 px, document 380 = client. At 1280 the same note sits in the wide ledger row with no horizontal page overflow (document 1270 = client). | **HOLDS** |
| 12 | `LONG-PEDIGREE-HEADER-47` (shape 47, fixed `e1383d4e0`) | Wrap the `Subject (…)` header line inside its card. | Chose `Animal47…`: at 390 the `Subject` line is 316 × 264 px (`scrollWidth` 316 = client), card 316 px; at 1280 it is 1,029 × 88 px (`scrollWidth` 1,029 = client), card 1,029 px; document 380/1270 = client. | **HOLDS** |
| 13 | `TAB-CLOSE-NOTICE-HIDDEN-1` — animal save (fix `ab741ec53`) | A closed tab's save mark must show the interrupted save notice on reopen. | Mark written with `action: "save"`; planted with a dead `tabId` (lock free), reload showed `Your last save was cut off. Go back to the screen you were on and save again.`; mark cleared. | **HOLDS** |
| 14 | `TAB-CLOSE-NOTICE-HIDDEN-1` — CSV import (fix `ab741ec53`) | A closed tab's import mark must show the interrupted import notice. | Mark with `action: "import"` and the same old-state fingerprint, dead `tabId`: reload showed `Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.`; mark cleared. | **HOLDS** |
| 15 | `TAB-CLOSE-NOTICE-HIDDEN-1` — backup export (fix `ab741ec53`) | A closed tab's backup mark must show the interrupted backup notice. | Real backup click wrote `action: "backup"` with `beforeBackupSignature`; tab closed at once; dead-`tabId` mark planted with the same signature: reload showed `Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.`; mark cleared. | **HOLDS** |
| 16 | `TAB-CLOSE-FORM-NO-MARK-1` — breeding save (fix `ab741ec53`) | Write a pending save mark for a breeding save. | `Log Rabbit Breeding` logged the pairing and `localStorage` showed `pedigree.pendingKeeperAction.v1` with `action: "save"`, a `beforeFingerprint` and a `tabId` (no mark was written before the fix); mark cleared after save. Notice display follows row 13. | **HOLDS** |
| 17 | `TAB-CLOSE-FORM-NO-MARK-1` — care log save (fix `ab741ec53`) | Write a pending save mark for a care log save. | `Save Entry` added `Weights & Care Journal (1 entry)` and `localStorage` showed `pedigree.pendingKeeperAction.v1` with `action: "save"`, a `beforeFingerprint` and a `tabId`; mark cleared after save. Notice display follows row 13. | **HOLDS** |
| 18 | `LOCALE-PALPATION-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Save a palpation's default date from the local day, not the UTC timestamp slice. | `useBreeding.ts:524` still uses `localDayIso(ts)`; focused `breeding.test.ts` (56 tests) passes on the current tree at the UTC day boundary. Browser UI flow not re-run. | **HOLDS** |
| 19 | `LOCALE-MEMO-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Show the Memo `Last saved` day from the local day. | Browser at 390 × 844, `America/Chicago`, fixed clock `2026-12-27T02:00:00Z` (8 PM Dec 26), service worker controlling: Memo Pad footer read `Last saved Dec 26, 2026`. `SpeciesMemoScreen.tsx:670` still uses `localDayIso`. | **HOLDS** |
| 20 | `LOCALE-BINDER-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Print and export the Binder day from the local day. | `binder.ts:430` and `binderSections.ts:386,491` still use `localDayIso`; `localDate.test.ts` passes on the current tree. Full Binder print flow not re-run in the browser. | **HOLDS** |
| 21 | `LOCALE-VETDOCS-DUE-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Show the next reminder day from the local day. | `healthReference.ts:1132` still uses `localDayIso(nextDueAtIso)`; `localDate.test.ts` passes. Screen flow not re-run. | **HOLDS** |
| 22 | `LOCALE-FEED-PURGED-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Show and export the purged day from the local day. | `FeedLedgerInventoryTab.tsx:317` and `feedInventory.ts:695` still use `localDayIso`; `localDate.test.ts` passes. Screen flow not re-run. | **HOLDS** |
| 23 | `LOCALE-REPORTS-FALLBACK-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Report fallback dates come from the local day. | `stockReports.ts:316`, `incomeReports.ts:54,139,151,248`, `healthReports.ts:321`, `weightReports.ts:54` all still use `localDayIso`; `localDate.test.ts` passes. Full report print/CSV flow not re-run. | **HOLDS** |
| 24 | `LOCALE-IMPORT-FUTURE-UTC-DAY-1` (shape 62, fixed `38b5b6e7f`) | Compare the import future-birth warning against the local today. | `conflictResolver.ts:991` still uses `localDayIso(nowIsoUtc())`; `localDate.test.ts` passes. Import preview flow not re-run. | **HOLDS** |
| 25 | Shape 62 raw-clock row — sample calendar (`f8e7d262d`) | Date sample calendar events from the skew-adjusted local day. | `calendarImportSample.ts:79` still uses `todayDateIso()` + `addDaysIso`; `calendarImportSample.test.ts` (9 tests) passes on the current tree. | **HOLDS** |
| 26 | Shape 62 file-name row — pre-reset backup (`f8e7d262d`) | Name the pre-reset backup from the adjusted local clock, not a UTC ISO stamp. | `FactoryResetPanel.tsx:74` still uses `formatTimestampedBackupSlug()`; `factoryResetPanel.test.tsx` (8 tests) passes. | **HOLDS** |
| 27 | Shape 62 raw-clock row — Lost & Found seen day (`f8e7d262d`) | Use the skew-adjusted clock for the Admin Lost & Found day and 30-day window. | `lostAndFound.test.ts` (18 tests) passes on the current tree; the fix commit's adjusted-clock test is included. Admin screen not re-run in the keeper build. | **HOLDS** |

## Summary

- Shape 71: 4 of 4 **REOPENED** (still open on `main`; the finding page marks them OPEN — not a regression of a fixed case).
- Shape 47: 8 of 8 **HOLDS**.
- Tab-close notice and form marks: 5 of 5 **HOLDS** (save, import and backup notices shown for a closed-tab mark; breeding and care log now write the mark).
- Shape 62 clock and file-name fixes: 10 of 10 **HOLDS** (1 browser clock check, 5 focused test files with 94 passing tests, code sites read at the fix).

## Checks

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` and `git diff --check` PASS. Docs only.
