SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — MESSY-2 and MESSY-3 fresh-eyes check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/messy-2-3-fresh-eyes-2026-12-16`
**Base:** fresh `origin/main` `76de8508c`
**Defects:** MESSY-2 and MESSY-3 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Fixing chat page:** [`messy-2-3-live-preview-2026-12-16.md`](./messy-2-3-live-preview-2026-12-16.md)

## PART 1 — FOR HUMANS

- **Chat and plan:** fresh-eyes check only. No plan file was claimed. I built the keeper app from
  fresh `origin/main` `76de8508c` and walked MESSY-2 (`duplicate-tags.csv`) and MESSY-3
  (`calendar-defects.ics`) at 390 × 844 and 1280 × 900. Each walk started from its own fresh
  Rabbit sample herd in a fresh browser context.
- **2026-12-16 reconciliation:** [`messy-2-3-live-preview-2026-12-16.md`](./messy-2-3-live-preview-2026-12-16.md) now marks its older PART 1 and PART 2 MESSY-3 figures as superseded by the Follow-up section in commit `50a318279`.
- **Build:** `npm run build` passed. `dist/build.json` read
  `entry: assets/index-DtK69-lU.js`, `appVersion: 0.1.0-alpha.3`,
  `builtAt: 2026-12-16T18:54:26.466Z`, `commit: 76de8508`, `dev: false`; entry size
  **378,394 B**.
- **Done — MESSY-2 matches the fixing chat's page at both widths:** fresh Rabbit sample herd,
  `duplicate-tags.csv` through the External Platform Importer. The review read
  `Isolated Species Detected: Rabbit` (never Cat or a custom species),
  `Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
  animals plus 34 other sample records) with the 2 Rabbit animals from this file.`,
  `All 6 columns are mapped.`, `2 rows · 6 columns: 6 mapped`,
  `Conflict Review Notice (Import Allowed Without Data Loss)`,
  `Detected 2 record(s) with duplicate ID/tattoo. Importing will succeed and flag these profiles &
  pedigrees for attention so you can locate, review, or ignore them in Herd.`,
  `Herd Lifecycle Classification: 2 animals · 2 active · 0 archived`,
  `Two animals have the ear tag DUP-7, so both were kept — check which one you meant.`, and
  `Merge 2 Animals Into This App`. The word “cat” inside `duplicate-tags.csv` did not turn the
  Rabbit rows into Cat.
- **MESSY-2 receipt and counts:** receipt read
  `Import receipt — Spreadsheet & JSON Pedigree Importer`,
  `Came in: 2 animal rows from a 2-row file.`,
  `Already in your herd: 0 matched existing animals.`, `New animals added: 2.`,
  `Left out: 0 rows — every row had an animal name or ear tag.` and
  `Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).`
  The top toast read
  `Spreadsheet & JSON Pedigree Importer import complete: 2 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records). Two animals have the ear tag DUP-7, so both were kept — check which one you meant. Import completed with 2 record(s) needing review (2 with duplicate ID/tattoo). Profiles & pedigrees were flagged for attention.`
  The inline notice read `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.`
  The conflict alert read `Import Conflict Alert (2 flagged records)` /
  `Import completed with 2 record(s) needing review (2 with duplicate ID/tattoo). Profiles &
  pedigrees were flagged for attention.` with `Dup One (DUP-7) · Rabbit` and
  `Dup Two (DUP-7) · Rabbit`. Hub read `2 animals · 0 breedings` and `1 species · 0 chores`.
- **MESSY-2 herd rows:** Herd read `Species: Rabbit`, `Active (2)`, `Bucks (1)`, `Does (1)`,
  `Needs Attention (2)`, `Conflicts (2)`, `Viewing 1–2 of 2`. Rows:
  `Dup One` / `DUP-7 · Needs Attention` / `Conflict Alert` /
  `Doe · New Zealand Red · Active`, and `Dup Two` / `DUP-7 · Needs Attention` /
  `Conflict Alert` / `Buck · New Zealand Red · Active`. Both animals stayed Rabbits.
- **MESSY-3 — all six VEVENTs are accounted for; it matches the fixing page's later follow-up
  but differs from its original PART 1 counts, so I do not call it fixed:** with a fresh Rabbit
  sample herd, Hub before import read `293 animals · 3 breedings` / `1 species · 7 chores`. After
  choosing `calendar-defects.ics`, the review read `The date window left out no entries.` and
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` (the fixing chat's page
  original PART 1 read `5 entries ... 2 skipped` and `The date window left out no entries. 1 entry
  has a date that could not be read. It was left out.`; its later Follow-up section records
  `6 entries ... 3 skipped` and `Created 3 breeding records. 3 entries skipped.` on live build
  `043ca745`, matching this walk). Before ticking `Show every calendar entry`, the review
  listed the three ready rows:
  `Bred - Copper Creek Firestorm x Copper Creek Rabbitry Tansy` on `2026-12-20`,
  `Bred - Firestorm x Ember Cross` on `2026-12-22`, and the recovered unclosed
  `Bred - Firestorm x Tansy` on `2026-12-24`, each with `Adds 6 chores: ...`; the three skipped
  lines were at the bottom. After ticking `Show every calendar entry`, all six rows were listed: the
  three ready rows plus `Vet visit, hoof trim; Dec 20` on `2026-12-21`,
  `Bred - Firestorm x Tansy` on `2026-12-32` with
  `No species assigned · This calendar entry has a date that could not be read, so there is nothing to save.`,
  and `Entry with no title` on `2026-12-23` with
  `No species assigned · This calendar entry has no title, so there is nothing to save.`
- **MESSY-3 skipped lines and after import:** the review's skipped lines read
  `Skipped Vet visit, hoof trim; Dec 20 — This title is not a pairing, so there is nothing to save.`,
  `Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be read, so there is nothing to save.`,
  and `Skipped Entry with no title — This calendar entry has no title, so there is nothing to save.`
  `Create 3 pairings` reported `Created 3 breeding records. 3 entries skipped.` (the fixing chat's
  page original PART 1 read `Created 3 breeding records. 2 entries skipped.`; its later Follow-up
  section records `Created 3 breeding records. 3 entries skipped.`). The remaining review read
  `Read 3 entries in calendar-defects.ics — no breeding pairings ready.`,
  `1 calendar entry has no title and stays skipped.`,
  `1 calendar entry has a date that could not be read and stays skipped.`,
  `1 title is not a pairing (chores, shows and notes) and stay skipped.`, `Create 0 pairings`, and
  the same three skipped lines. Hub after import read `293 animals · 6 breedings` and
  `1 species · 25 chores`. Count: 3 created rows + 3 skipped rows = all 6 VEVENTs; no entry
  silently disappears.
- **Errors:** no page errors and no app console errors at either width in either walk. One
  `static.cloudflareinsights.com` CSP message from the preview host was ignored. Both widths loaded
  `assets/index-DtK69-lU.js` with HTTP 200.
- **Files touched:** this page, 20 screenshots under
  `docs/screenshots/messy-2-3-fresh-eyes-2026-12-16/`, and the two README index rows. No app code,
  no wording, no verdict and no `TAG_READINESS` file was changed. No wire entry was signed.
- **Next exact step:** none.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` on fresh `origin/main` `76de8508c` exited 0. `dist/build.json`:
  `{"entry":"assets/index-DtK69-lU.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T18:54:26.466Z","commit":"76de8508","dev":false}`.
  `wc -c dist/assets/index-DtK69-lU.js` reported `378394`. Local preview served on port 3012 at
  `https://pv-9d193ec95c1d-agent37-e57db99f-ab14-41c9-9169-5c77624f7e75.freebuff.site/`; curl of
  `build.json` showed the same entry and `assets/index-DtK69-lU.js` returned HTTP 200 with
  378,394 bytes.
- **Walk setup:** Playwright Chromium, fresh `browser.newContext({ viewport, serviceWorkers: 'block', storageState })`
  per walk per width; `storageState` carried only the preview cookie. Onboarding was
  `Use My Workspace` → `Use Rabbit` → `Use sample herd`; Home then read
  `Sample data: 327 records across 1 species` and
  `293 sample animals. These are demo records, not your own — remove them whenever you like.`
  MESSY-2 used `/import-export/`, `#external-platform-importer input[type="file"]` set to
  `docs/fixtures/import-samples/messy-2026-12-16/duplicate-tags.csv`, then
  `Merge 2 Animals Into This App`, `Close Receipt`, Hub and Herd. MESSY-3 used
  `/import-export/`, `Review a Calendar (.ICS) File`, `#calendar-import-file` set to
  `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`,
  `Show every calendar entry` and `Create 3 pairings`.
- **MESSY-2 exact values (same at both widths):** review `Isolated Species Detected: Rabbit`;
  `Isolated Species Detected: Cat` false; `"Cat" isn't in your configured species yet` false;
  warning `Two animals have the ear tag DUP-7, so both were kept — check which one you meant.`;
  button `Merge 2 Animals Into This App`; toast and receipt lines as quoted above; Hub
  `2 animals · 0 breedings` / `1 species · 0 chores`; Herd `Species: Rabbit`, `Bucks (1)`,
  `Does (1)`, `Needs Attention (2)`, `Conflicts (2)`, `Viewing 1–2 of 2`, with `Dup One`
  (`Dup One (DUP-7) · Rabbit`, `Doe · New Zealand Red · Active`) and `Dup Two`
  (`Dup Two (DUP-7) · Rabbit`, `Buck · New Zealand Red · Active`). `pageErrors: []`;
  app `consoleErrors: []`.
- **MESSY-3 exact values (same at both widths):** Hub before `293 animals · 3 breedings` /
  `1 species · 7 chores`; review `The date window left out no entries.` /
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped`; checkbox
  `Show every calendar entry` was unchecked before the tick; before tick only the three ready rows
  were listed (3 matches with 6 chores each), after tick all six rows were listed; skipped lines,
  after-import lines and `Created 3 breeding records. 3 entries skipped.` as quoted above; Hub
  after `293 animals · 6 breedings` / `1 species · 25 chores`; the after-import toast/inline line
  read `Logged Copper Creek Firestorm × Copper Creek Rabbitry Tansy and cascaded 6 chores.`;
  `pageErrors: []`; app `consoleErrors: []`.
- **Differences from the fixing chat's page:** the fixing page recorded live build commit
  `f354143f`, entry `assets/index-DTzKmmMa.js`, 379,436 B, built
  `2026-12-16T18:14:45.194Z`; this fresh-main build is later (`76de8508c`,
  `assets/index-DtK69-lU.js`, 378,394 B, built `2026-12-16T18:54:26.466Z`). MESSY-2 matches the
  fixing page on every stated value; this build also shows the longer top toast above the inline
  `Import worked: 2 animals added from Spreadsheet & JSON Pedigree Importer.` line the fixing page
  recorded. MESSY-3 differs from the fixing page's original PART 1: that section read
  `5 entries ... 2 skipped`,
  `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`,
  `Created 3 breeding records. 2 entries skipped.` and `Read 2 entries ...`; this fresh-main build
  reads `6 entries ... 3 skipped`, shows the unreadable date `2026-12-32` as a skipped row with
  `No species assigned · This calendar entry has a date that could not be read, so there is nothing to save.`,
  reads `Created 3 breeding records. 3 entries skipped.` and `Read 3 entries ...`, and counts the
  bad date among the skipped lines. The fixing page's later Follow-up section (commit `63e879261`,
  landed after this branch's base) records the same `6 entries ... 3 skipped` and
  `Created 3 breeding records. 3 entries skipped.` on live build `043ca745`, so this walk matches
  the follow-up but not the original PART 1. All six VEVENTs are accounted for, but because the
  original fixing page differs from what I saw I do not call MESSY-3 fixed.
- **Screenshots (390 × 844 and 1280 × 900):**
  - [`m2-390-review.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-390-review.png),
    [`m2-1280-review.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-1280-review.png)
  - [`m2-390-toast.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-390-toast.png),
    [`m2-1280-toast.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-1280-toast.png)
  - [`m2-390-receipt.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-390-receipt.png),
    [`m2-1280-receipt.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-1280-receipt.png)
  - [`m2-390-hub.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-390-hub.png),
    [`m2-1280-hub.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-1280-hub.png)
  - [`m2-390-herd.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-390-herd.png),
    [`m2-1280-herd.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m2-1280-herd.png)
  - [`m3-390-hub-before.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-390-hub-before.png),
    [`m3-1280-hub-before.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-1280-hub-before.png)
  - [`m3-390-review.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-390-review.png),
    [`m3-1280-review.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-1280-review.png)
  - [`m3-390-review-all.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-390-review-all.png),
    [`m3-1280-review-all.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-1280-review-all.png)
  - [`m3-390-created.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-390-created.png),
    [`m3-1280-created.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-1280-created.png)
  - [`m3-390-hub-after.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-390-hub-after.png),
    [`m3-1280-hub-after.png`](../../screenshots/messy-2-3-fresh-eyes-2026-12-16/m3-1280-hub-after.png)
- **Checks:** `npm run verify:decisions`, `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:landing-tree`,
  `npm run verify:gates`, and `git diff --check` all passed.
- **Files touched:** `docs/agent/state/messy-2-3-fresh-eyes-2026-12-16.md`, 20 PNGs under
  `docs/screenshots/messy-2-3-fresh-eyes-2026-12-16/`, and rows in `docs/README.md` and
  `docs/agent/README.md`. No app code, test, gate, deploy file, decision row, verdict or
  `TAG_READINESS` file changed; no wire entry signed.
