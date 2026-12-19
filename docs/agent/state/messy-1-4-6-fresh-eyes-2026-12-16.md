SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — MESSY-1, MESSY-4 and MESSY-6 fresh-eyes check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/messy-1-4-6-fresh-eyes-2026-12-16`
**Base:** fresh `origin/main` `6da6b5985`
**Defects:** MESSY-1, MESSY-4 and MESSY-6 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Fixing / proof pages compared:** [`messy-fixes-live-preview-2026-12-16.md`](./messy-fixes-live-preview-2026-12-16.md),
[`messy-4-timed-calendar-entry-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-4-timed-calendar-entry-2026-12-16.md),
[`messy-6-impossible-calendar-date-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-6-impossible-calendar-date-2026-12-16.md),
[`messy-1-6-followup-2026-12-16.md`](./messy-1-6-followup-2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** fresh-eyes check only. No plan file was claimed. I built the keeper app from
  fresh `origin/main` `6da6b5985` and walked MESSY-1, MESSY-4 and MESSY-6 at 390 × 844 and
  1280 × 900. Each walk started from its own fresh Rabbit sample herd in a fresh browser context.
- **2026-12-16 reconciliation:** [`messy-1-6-followup-2026-12-16.md`](./messy-1-6-followup-2026-12-16.md) and the MESSY-3, MESSY-4 and MESSY-6 sections of `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md now mark their older-build figures as superseded in commit `f1b7ebbd0`.
- **Build:** `npm run build` passed. `dist/build.json` read
  `entry: assets/index-ymHARH9j.js`, `appVersion: 0.1.0-alpha.3`,
  `builtAt: 2026-12-16T19:33:24.675Z`, `commit: 6da6b598`, `dev: false`; entry size
  **378,394 B**. Both widths loaded `assets/index-ymHARH9j.js` and `build.json` with HTTP 200.
- **MESSY-1 — matches the fixing chat's page at both widths (passes):** fresh Rabbit sample herd
  (Hub before: `293 animals · 3 breedings` / `1 species · 7 chores`), `same-name-no-tag.csv`
  through the External Platform Importer. The review read `Animals & Ancestors` / `2` /
  `0 parent links`, `Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit
  records (293 sample animals plus 34 other sample records) with the 2 Rabbit animals from this
  file.`, `2 rows · 6 columns: 6 mapped`, `Samples: Echo`,
  `Samples: First invented Echo with no tag · Second invented Echo with no tag`,
  `Herd Lifecycle Classification: 2 animals · 2 active · 0 archived`, and
  `Merge 2 Animals Into This App`. **Exact review warning:** none — no warning line appeared on
  the review at either width. After `Merge 2 Animals Into This App`, the top toast read
  `Spreadsheet & JSON Pedigree Importer import complete: 2 new animals (0 parent links), 0 weights
  saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter
  Rabbit records (sample data the app added, not your records).` The inline notice read
  `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.` The receipt read
  `Import receipt — Spreadsheet & JSON Pedigree Importer`,
  `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`, and
  `Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).`
  Hub after import read `2 animals · 0 breedings` and `1 species · 0 chores`.
- **MESSY-1 herd rows (both widths):** Herd read `Species: Rabbit`, `Active (2)`, `Bucks (0)`,
  `Does (2)`, and `Viewing 1–2 of 2`. Both rows stayed as two animals named `Echo`, each
  `Doe · New Zealand Red · Active` with `Unweighed` and `COI 0.0% · 0/14`. Opening the second
  `Echo` record showed `Echo` / `Doe · New Zealand Red · DOB Jul 2, 2023`.
- **MESSY-4 — timed entry, ledger, Hub and chores match; surrounding calendar counts differ from
  the fixing chat's pages, so I do not call MESSY-4 fixed:** fresh Rabbit sample herd, Hub before
  `293 animals · 3 breedings` / `1 species · 7 chores`, `calendar-defects.ics` through
  `Review a Calendar (.ICS) File`. The review read
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` and
  `The date window left out no entries.` The timed row read
  `Bred - Firestorm x Ember Cross` on `2026-12-22`, with `Rabbit`,
  `Adds 6 chores: Palpation Check: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)
  (2027-01-05), Place Nestbox: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)
  (2027-01-19), Expected Kindling Check & Kit Count: Copper Creek Rabbitry Ember Cross (× Copper
  Creek Firestorm) (2027-01-22), Remove & Clean Nestbox: Copper Creek Rabbitry Ember Cross (×
  Copper Creek Firestorm) (2027-02-12), Rebreed Readiness Check: Copper Creek Rabbitry Ember Cross
  (2027-02-19), Wean Kits: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)
  (2027-03-05)`, and
  `Rabbit: Copper Creek Firestorm · NZR-201 × Copper Creek Rabbitry Ember Cross · NZR-405`.
  `Create 3 pairings` reported `Created 3 breeding records. 3 entries skipped.` The remaining
  review read `Read 3 entries in calendar-defects.ics — no breeding pairings ready.`,
  `1 calendar entry has no title and stays skipped.`,
  `1 calendar entry has a date that could not be read and stays skipped.`,
  `1 title is not a pairing (chores, shows and notes) and stay skipped.`, and
  `Create 0 pairings`. Hub after import read `293 animals · 6 breedings` and
  `1 species · 25 chores`. The Breeding ledger read
  `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` /
  `Bred Dec 22, 2026 · Due Jan 22, 2027` / `Imported from the calendar (Rabbit)` under
  `Rabbit Breeding & Kindling Ledger (6)`. Tasks read `Tasks — Rabbit` / `23 open · 2 done.` and
  listed all six Ember Cross chores exactly as follows:
  - `Palpation Check: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)` — `Due Jan 5, 2027` — `Copper Creek Rabbitry Ember Cross`
  - `Place Nestbox: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)` — `Due Jan 19, 2027` — `Copper Creek Rabbitry Ember Cross`
  - `Expected Kindling Check & Kit Count: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)` — `Due Jan 22, 2027` — `Copper Creek Rabbitry Ember Cross`
  - `Remove & Clean Nestbox: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)` — `Due Feb 12, 2027` — `Copper Creek Rabbitry Ember Cross`
  - `Rebreed Readiness Check: Copper Creek Rabbitry Ember Cross` — `Due Feb 19, 2027` — `Copper Creek Rabbitry Ember Cross`
  - `Wean Kits: Copper Creek Rabbitry Ember Cross (× Copper Creek Firestorm)` — `Due Mar 5, 2027` — `Copper Creek Rabbitry Ember Cross`
- **MESSY-4 difference from the fixing chat's pages:** the live-preview page and the MESSY-4 page
  recorded `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped`,
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`,
  and `Created 3 breeding records. 2 entries skipped.` What I saw on fresh main was
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`,
  `The date window left out no entries.`, and `Created 3 breeding records. 3 entries skipped.`
  The timed entry's date, six chores, ledger wording (`Bred Dec 22, 2026 · Due Jan 22, 2027`),
  Hub counts (`293 animals · 6 breedings` / `1 species · 25 chores`) and all six Tasks chores
  match the fixing pages. Because the review and skipped counts differ from those pages, I do not
  call MESSY-4 fixed.
- **MESSY-6 — date-window line, skipped row and created/skipped counts:** the same
  `calendar-defects.ics` review read `The date window left out no entries.` and
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`. With
  `Show every calendar entry` ticked, the bad-date row read `Bred - Firestorm x Tansy` on
  `2026-12-32`, with `No species assigned · This calendar entry has a date that could not be read,
  so there is nothing to save.`, the `Skip` radio selected, and
  `Skipped — counted at the end, never dropped.` The skipped list read
  `Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be read, so
  there is nothing to save.` alongside
  `Skipped Vet visit, hoof trim; Dec 20 — This title is not a pairing, so there is nothing to save.`
  and `Skipped Entry with no title — This calendar entry has no title, so there is nothing to save.`
  The created/skipped result was `Created 3 breeding records. 3 entries skipped.` (3 created,
  3 skipped). After create the review counted `1 calendar entry has no title and stays skipped.`,
  `1 calendar entry has a date that could not be read and stays skipped.` and
  `1 title is not a pairing (chores, shows and notes) and stay skipped.`
- **MESSY-6 difference from the fixing chat's pages:** fresh main matches the dedicated MESSY-6
  page (`6 entries ... 3 skipped`, `The date window left out no entries.`, the
  `2026-12-32` row and its reason, and the skipped line). It differs from the earlier live-preview
  page and the MESSY-1/6 follow-up page, which read
  `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` and
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`
  Because those fixing-chat proof pages differ from what I saw, I do not call MESSY-6 fixed.
- **Errors:** no page errors and no app console errors at either width in either walk. One
  `static.cloudflareinsights.com` CSP message from the preview host was ignored. Both widths
  loaded `assets/index-ymHARH9j.js` with HTTP 200.
- **Files touched:** this page, 27 screenshots under
  `docs/screenshots/messy-1-4-6-fresh-eyes-2026-12-16/`, and the two README index rows. No app
  code, no wording, no verdict and no `TAG_READINESS` file was changed. No wire entry was signed.
- **Next exact step:** none for this check; the MESSY-4 and MESSY-6 page differences above stay
  recorded for a follow-up decision.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on fresh `origin/main` `6da6b5985` exited 0. `dist/build.json`:
  `{"entry":"assets/index-ymHARH9j.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T19:33:24.675Z","commit":"6da6b598","dev":false}`.
  `stat` reported 378,394 bytes for `dist/assets/index-ymHARH9j.js`. The build served from the
  local Vite preview on port 3012 at
  `https://pv-9d193ec95c1d-agent37-e57db99f-ab14-41c9-9169-5c77624f7e75.freebuff.site/`.
  Both widths loaded `assets/index-ymHARH9j.js` (HTTP 200; later SPA navigations 304) and
  `build.json` (HTTP 200).
- **Walk setup:** Playwright Chromium, fresh
  `browser.newContext({ viewport, serviceWorkers: 'block', storageState })` per walk per width;
  `storageState` carried only the preview cookie, so app storage started empty. Onboarding was
  `Use My Workspace` → `Use Rabbit` → `Use sample herd`. MESSY-1 used `/import-export/`,
  `#external-platform-importer input[type="file"]` set to
  `docs/fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv`, then
  `Merge 2 Animals Into This App`, `Close Receipt`, Hub and `/herd/`. The calendar walk used
  `Review a Calendar (.ICS) File`, `#calendar-import-file` set to
  `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`,
  `Show every calendar entry`, `Create 3 pairings`, `/breeding/` and `/tasks/`.
- **MESSY-1 exact values (same at both widths):** review `same-name-no-tag.csv`,
  `Animals & Ancestors`, `2`, `0 parent links`, `2 rows · 6 columns: 6 mapped`,
  `Samples: Echo`,
  `Samples: First invented Echo with no tag · Second invented Echo with no tag`,
  `Herd Lifecycle Classification: 2 animals · 2 active · 0 archived`,
  `Merge 2 Animals Into This App`; no warning line; toast
  `Spreadsheet & JSON Pedigree Importer import complete: 2 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).`
  plus inline `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.`;
  receipt `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.`; Hub
  `293 animals · 3 breedings` / `1 species · 7 chores` before and
  `2 animals · 0 breedings` / `1 species · 0 chores` after; Herd `Species: Rabbit`,
  `Active (2)`, `Bucks (0)`, `Does (2)`, two `Echo` rows each
  `Doe · New Zealand Red · Active`, `COI 0.0% · 0/14`, `Viewing 1–2 of 2`; second `Echo`
  record `Doe · New Zealand Red · DOB Jul 2, 2023`. `pageErrors: []`; app `consoleErrors: []`.
- **MESSY-4 exact values (same at both widths):** Hub before
  `293 animals · 3 breedings` / `1 species · 7 chores`; review
  `The date window left out no entries.`,
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`; timed row
  `Bred - Firestorm x Ember Cross`, `2026-12-22`, six chores with `2027-01-05`, `2027-01-19`,
  `2027-01-22`, `2027-02-12`, `2027-02-19`, `2027-03-05`, and
  `Rabbit: Copper Creek Firestorm · NZR-201 × Copper Creek Rabbitry Ember Cross · NZR-405`;
  after create `Created 3 breeding records. 3 entries skipped.`, then
  `Read 3 entries in calendar-defects.ics — no breeding pairings ready.`; Hub after
  `293 animals · 6 breedings` / `1 species · 25 chores`; ledger row
  `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` /
  `Bred Dec 22, 2026 · Due Jan 22, 2027`; Tasks `Tasks — Rabbit`, `23 open · 2 done.` with the
  six exact chore titles and due dates in PART 1. `pageErrors: []`; app `consoleErrors: []`.
- **MESSY-6 exact values (same at both widths):** review
  `The date window left out no entries.`,
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`; bad-date row
  `Bred - Firestorm x Tansy` / `2026-12-32` /
  `No species assigned · This calendar entry has a date that could not be read, so there is nothing to save.`
  / selected `Skip`; skipped line
  `Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be read, so there is nothing to save.`;
  created/skipped `Created 3 breeding records. 3 entries skipped.`; remaining review
  `1 calendar entry has no title and stays skipped.`,
  `1 calendar entry has a date that could not be read and stays skipped.`,
  `1 title is not a pairing (chores, shows and notes) and stay skipped.`, `Create 0 pairings`.
  `pageErrors: []`; app `consoleErrors: []`.
- **Differences from fixing / proof pages:** build identity differs from every fixing page
  (fresh build commit `6da6b598`, entry `assets/index-ymHARH9j.js`, 378,394 B, built
  `2026-12-16T19:33:24.675Z`). MESSY-1 matches the live-preview and fix pages. MESSY-4 timed
  entry, ledger, Hub and Tasks match the fixing pages, but the review and after-create counts
  differ: fresh `6 entries ... 3 skipped` / `Created 3 breeding records. 3 entries skipped.` versus
  fixing pages `5 entries ... 2 skipped` / `Created 3 breeding records. 2 entries skipped.`, and
  fresh has no `1 entry has a date that could not be read. It was left out.` sentence. MESSY-6
  matches the dedicated MESSY-6 fix page but differs from the live-preview and follow-up pages
  which read `5 entries ... 2 skipped` and
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`;
  fresh lists `2026-12-32` as a skipped row with its reason and says only
  `The date window left out no entries.` Do not call MESSY-4 or MESSY-6 fixed.
- **Screenshots (390 × 844 and 1280 × 900):**
  - MESSY-1 review top/bottom:
    [`m1-390-review-top.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-review-top.png),
    [`m1-390-review.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-review.png),
    [`m1-1280-review.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-1280-review.png)
  - MESSY-1 toast:
    [`m1-390-toast.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-toast.png),
    [`m1-1280-toast.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-1280-toast.png)
  - MESSY-1 receipt:
    [`m1-390-receipt.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-receipt.png),
    [`m1-1280-receipt.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-1280-receipt.png)
  - MESSY-1 Hub:
    [`m1-390-hub.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-hub.png),
    [`m1-1280-hub.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-1280-hub.png)
  - MESSY-1 herd:
    [`m1-390-herd.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-390-herd.png),
    [`m1-1280-herd.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m1-1280-herd.png)
  - Calendar Hub before:
    [`m146-390-hub-before.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-390-hub-before.png),
    [`m146-1280-hub-before.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-1280-hub-before.png)
  - MESSY-4 timed review row:
    [`m4-390-review-timed.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-390-review-timed.png),
    [`m4-1280-review-timed.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-1280-review-timed.png)
  - MESSY-6 all-rows review and skipped list:
    [`m6-390-review-all.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m6-390-review-all.png),
    [`m6-1280-review-all.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m6-1280-review-all.png),
    [`m6-390-review-skipped.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m6-390-review-skipped.png),
    [`m6-1280-review-skipped.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m6-1280-review-skipped.png)
  - Calendar created result:
    [`m146-390-created.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-390-created.png),
    [`m146-1280-created.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-1280-created.png)
  - Calendar Hub after:
    [`m146-390-hub-after.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-390-hub-after.png),
    [`m146-1280-hub-after.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m146-1280-hub-after.png)
  - MESSY-4 ledger and chores:
    [`m4-390-ledger.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-390-ledger.png),
    [`m4-1280-ledger.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-1280-ledger.png),
    [`m4-390-chores.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-390-chores.png),
    [`m4-1280-chores.png`](../../screenshots/messy-1-4-6-fresh-eyes-2026-12-16/m4-1280-chores.png)
- **Checks:** `npm run verify:decisions`, `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:landing-tree`,
  `npm run verify:gates`, and `git diff --check` all passed.
- **Files touched:** `docs/agent/state/messy-1-4-6-fresh-eyes-2026-12-16.md`, 27 PNGs under
  `docs/screenshots/messy-1-4-6-fresh-eyes-2026-12-16/`, and rows in `docs/README.md` and
  `docs/agent/README.md`. No app code, test, gate, deploy file, decision row, verdict or
  `TAG_READINESS` file changed; no wire entry signed.
