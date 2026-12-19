SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V3 bar re-proof — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Chat:** Freebuff (this chat; label `8dc5542`)
**Signed:** `8dc5542`
**Verdict:** Both V3 must-works on [`V3_TAG.md`](../V3_TAG.md) — CSV import, and breeding
records read back out of the month grid on the Breeding page — **MET** at 390×844 and 1280×900.
No defect was found on either bar, so nothing was fixed and no app code was changed.
No wire entry was written.

## PART 1 — FOR HUMANS

This is a read-only re-proof of the two things the V3 tag rests on, on today's fresh `main`.
Evans and Everbreed are not in this tag and were not walked. The tag decision belongs to Kim;
nothing on this page makes it.

### Build walked — live preview was older than `main`

The live preview was checked first, as the job asked:

| Live preview check (2026-12-15) | Value |
| --- | --- |
| URL | `https://askkim.github.io/A3-5/` |
| Published entry (`build.json`) | `assets/index-D2rcbpu9.js` |
| Published build time (`build.json`) | `2026-12-15T23:34:22.344Z` |
| Published commit (`build.json`) | `0aa97198` |
| HTML `last-modified` | `Tue, 15 Dec 2026 23:34:35 GMT` |
| `appVersion` / `dev` | `0.1.0-alpha.3` / `false` |

`origin/main` fetched fresh at **23:40Z** was
`3ec5f52e98f388f5cb8d7abdb0a1292ce1ab800f` (`2026-12-15T23:40:38Z`), seven commits ahead of the
live preview's `0aa97198`, including the code fix `09ee0df91` (BCS old-score labels). **The live
preview was therefore older than `main`.** Following the job rule, the build walked for every
recorded number and screenshot below is a local production build of fresh `main`
`3ec5f52e9`, not the stale live preview:

| Fresh-main local build | Value |
| --- | --- |
| Commit built | `3ec5f52e98f388f5cb8d7abdb0a1292ce1ab800f` (`3ec5f52e`) |
| Build command | `npm run build` in a clean detached worktree of that commit |
| Built entry (`dist/build.json`) | `assets/index-l11fCUVb.js` (379,522 B) |
| Built time (`dist/build.json`) | `2026-12-15T23:50:49.475Z` |
| `appVersion` / `dev` | `0.1.0-alpha.3` / `false` |
| Served by | `serveDist` (`scripts/browser-harness.ts`), local loopback only |
| Browser | Playwright Chromium via `launchBrowser`, fresh context per run, `serviceWorkers: 'block'` |
| Widths | 390×844 and 1280×900 |

`origin/main` moved again to `6f77f0f99` (`2026-12-15T23:49:34Z`) after that fetch; `3ec5f52e9`
is its ancestor. The diff after `3ec5f52e9` is comments, admin copy and stale Evans wording in
four files (`adminModuleReference.ts`, `herdBossSecondaryAndPhotos.ts`, `models.ts`,
`syncAndExports.ts`) plus docs; no runtime path for CSV import, the calendar dialog or the
Breeding calendar changed.

### CSV import — MET, in and out

The same 5-row file, `mixed-herd.csv`, was used in both directions at both widths. Its columns are
`Name,Tattoo,Species,Sex,Breed,DOB,Weight,Notes`; it holds two sample-herd Rabbit animals already
present (`Copper Creek Firestorm` / `NZR-201`, `Copper Creek Crimson Clover` / `NZR-202`), two new
animals (`V3 Fable` / `V3F-3`, `V3 Birch` / `V3B-4`), and one row with only `Rabbit` and no name or
ear tag.

| Run | Workspace before | Rows read | Matched | New | Skipped | Herd count after | Receipt |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| 1. Sample herd present + mixed CSV | Hub `293 animals · 3 breedings 1 species · 7 chores`; Herd `Active (11)`, `Archived (282)`, `Bucks (5)`, `Does (6)` | 4 (from a 5-row file) | 2 | 2 | 1 | Hub `4 animals · 0 breedings 1 species · 0 chores`; Herd `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)` | `Came in: 4 animal rows from a 5-row file.` / `Already in your herd: 2 matched existing animals.` / `New animals added: 2.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` / `Removed 325 of the app's own starter Rabbit records (sample data the app added, not your records).` |
| 2. Empty workspace + mixed CSV | Hub `0 animals · 0 breedings 1 species · 0 chores`; Herd `Active (0)`, `Archived (0)` | 4 (from a 5-row file) | 0 | 4 | 1 | Hub `4 animals · 0 breedings 1 species · 0 chores`; Herd `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)` | `Came in: 4 animal rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 4.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` |
| 3. Export, then re-import into a clean workspace | Source = Run 2 workspace (`0 → 4 animals`). Export `pedigree-export-2026-12-15.csv`, 1,079 B, 41 columns, 4 data rows. Clean target: Hub `0 animals · 0 breedings 1 species · 0 chores`; Herd `Active (0)`, `Archived (0)` | 4 (from a 4-row file) | 0 | 4 | 0 | Hub `4 animals · 0 breedings 1 species · 0 chores`; Herd `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)` | `Came in: 4 animal rows from a 4-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 4.` / `Left out: 0 rows — every row had an animal name or ear tag.` |

All numbers above were identical at **390×844** and **1280×900**. The merge button read
`Merge 4 Animals Into This App` in every case. Run 3 used the app's own
`Herd Records Spreadsheet (.CSV)` export in **01 · System Backup**, then the native
`Import Herd Roster (.CSV)` door in **02 · Imports** in a clean profile. The download feedback
read: `Saved pedigree-export-2026-12-15.csv to your browser's Downloads folder — 4 animal row(s)
as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a
.JSON or .ZIP backup for that.` The exported four rows were `Copper Creek Crimson Clover`
(`NZR-202`), `Copper Creek Firestorm` (`NZR-201`), `V3 Birch` (`V3B-4`) and `V3 Fable` (`V3F-3`).

**The sample-herd count move in Run 1 is intended sample replacement, not a defect.** Before the
merge, the preview itself warned: `Sample data will be replaced: importing Rabbit will replace 327
sample Rabbit records (293 sample animals plus 34 other sample records) with the 4 Rabbit animals
from this file.` The two matched sample animals were saved as keeper records, the two new animals
were added, and the 325 untouched sample records were removed (327 − 2 matched = 325), leaving the
four file animals. No user-owned record was lost.

**Screenshots per run**

- Run 1, sample herd present + mixed CSV: [390×844](./v3-bar-reproof-2026-12-15/390-run1-sample-mixed.png) · [1280×900](./v3-bar-reproof-2026-12-15/1280-run1-sample-mixed.png)
- Run 2, empty workspace + mixed CSV: [390×844](./v3-bar-reproof-2026-12-15/390-run2-empty-mixed.png) · [1280×900](./v3-bar-reproof-2026-12-15/1280-run2-empty-mixed.png)
- Run 3, exported CSV re-imported into a clean workspace: [390×844](./v3-bar-reproof-2026-12-15/390-run3-roundtrip.png) · [1280×900](./v3-bar-reproof-2026-12-15/1280-run3-roundtrip.png)

![Run 1 receipt at 390×844](./v3-bar-reproof-2026-12-15/390-run1-sample-mixed.png)

### Calendar import and Breeding page read-back — MET

A fresh Rabbit sample workspace was created; its species calendar code was blank, so `RAB` was
assigned in **Dashboard → Edit Rabbit Schedule, Weight Unit & Milestones → Calendar code (2–3
letters or numbers) → Save Livestock Schedule** (status: `Rabbit schedule saved.`). Then
`v3-readback.ics` was loaded through **Import / Export Hub → 02 · Imports → Review a Calendar
(.ICS) File**. It holds five VEVENTs:

| Date | Title | Dialog result |
| --- | --- | --- |
| 2026-12-15 | `RAB - bred Copper Creek Firestorm x Copper Creek Crimson Clover` | matched `Rabbit`; created |
| 2026-12-18 | `RAB - bred Copper Creek Blaze x Copper Creek Ruby Rose` | matched `Rabbit`; created |
| 2026-12-20 | `Bred - Copper Creek Blaze x Copper Creek Crimson Clover` | no species code; both animals in herd → resolved `Rabbit`; created |
| 2026-12-22 | `RAB - bred Copper Creek Firestorm x Dasey` | unknown animal; skipped |
| 2026-12-24 | `Bred - Copper Creek Firestorm x Mystery` | no species code and unknown animal; skipped |

**What the dialog said, in its own words (identical at both widths):**

- Header: `Import from a calendar file`.
- Count line: `5 entries in v3-readback.ics · 3 matched · 3 ready · 2 skipped`.
- Default list: 3 matched rows, including the no-species-code title, which reads
  `Bred - Copper Creek Blaze x Copper Creek Crimson Clover 2026-12-20 Rabbit Use an animal in the
  herd Create the animals the title names Skip ...` — a title with no species code still resolves
  when both animals are in the herd; its species line reads `Rabbit`.
- After ticking `Show every calendar entry`, the two skipped rows appear with their reasons:
  - **Unknown animal, prefixed title:** `RAB - bred Copper Creek Firestorm x Dasey 2026-12-22
    Rabbit · No Rabbit animal matches dam "Dasey". Use an animal in the herd Create the animals
    the title names Skip ...`
  - **No species code, unknown animal:** `Bred - Copper Creek Firestorm x Mystery 2026-12-24 No
    species assigned · "Mystery" matches no animal in your herd, so the species cannot be read
    from the title. Add a species code at the start. Use an animal in the herd Create the animals
    the title names Skip Skipped — counted at the end, never dropped.`
- Skipped list at the bottom: `Skipped RAB - bred Copper Creek Firestorm x Dasey — Choose both
  animals from your herd to save this pairing.` and `Skipped Bred - Copper Creek Firestorm x
  Mystery — "Mystery" matches no animal in your herd, so the species cannot be read from the
  title. Add a species code at the start.`
- Button: `Create 3 pairings`. After pressing it: `Created 3 breeding records. 2 entries skipped.`

**What the Breeding page showed, before and after a reload:**

The Breeding page's **Breeding Calendar** button opened the month-grid dialog
`Breeding Calendar — Rabbit`. Before the reload it showed the following; after `page.reload()` on
`/breeding/` and reopening **Breeding Calendar**, every count and every event cell was identical
(compared cell by cell in the DOM at both widths):

| Month | KPI strip | Pairings on the grid (1280×900 text / 390×844 pill) |
| --- | --- | --- |
| December 2026 | `Month Events: 8`, `Due: 1`, `Kindlings: 1`, `Chores: 3`, `Wean targets: 0`, `Bred: 3` | 15th: `Bred: Copper Creek Crimson Clover × Copper Creek Firestorm` / `Bred`, `aria-label` `Tue, 15 December 2026, 1 event`; 18th: `Bred: Copper Creek Ruby Rose × Copper Creek Blaze` / `Bred`, `Fri, 18 December 2026, 1 event`; 20th: `Bred: Copper Creek Crimson Clover × Copper Creek Blaze` / `Bred`, `Sun, 20 December 2026, 1 event` |
| January 2027 (**Next month**) | `Month Events: 12`, `Due: 3`, `Kindlings: 0`, `Chores: 8`, `Wean targets: 1`, `Bred: 0` | 15th: `Due (Kindling): Copper Creek Crimson Clover × Copper Creek Firestorm` / `Due` (plus `Place Nestbox: Copper Creek Ruby Rose × Copper Creek Blaze`), `Fri, 15 January 2027, 2 events`; 18th: `Due (Kindling): Copper Creek Ruby Rose × Copper Creek Blaze` / `Due` (plus holiday `MLK Day`), `Mon, 18 January 2027, 1 event`; 20th: `Due (Kindling): Copper Creek Crimson Clover × Copper Creek Blaze` / `Due`, `Wed, 20 January 2027, 1 event` |

Each pairing keeps the sire and dam names in the cell's full `title` / visible text (display order
is dam × sire), and its 31-day due date lands on 15, 18 and 20 January 2027. December's existing
`Due: 1` is the sample herd's own 3 breedings (due 2026-12-17), not one of these three imports.

**Screenshots**

- Import dialog, 1280×900: [matched view](./v3-bar-reproof-2026-12-15/1280-calendar-dialog-matched.png) · [every entry + skipped wording](./v3-bar-reproof-2026-12-15/1280-calendar-dialog-all.png) · [created status](./v3-bar-reproof-2026-12-15/1280-calendar-applied.png)
- Import dialog, 390×844: [matched view](./v3-bar-reproof-2026-12-15/390-calendar-dialog-matched.png) · [every entry + skipped wording](./v3-bar-reproof-2026-12-15/390-calendar-dialog-all.png) · [created status](./v3-bar-reproof-2026-12-15/390-calendar-applied.png)
- December 2026, before → after reload: 1280 [before](./v3-bar-reproof-2026-12-15/1280-calendar-dec-before-reload.png) · [after](./v3-bar-reproof-2026-12-15/1280-calendar-dec-after-reload.png); 390 [top before](./v3-bar-reproof-2026-12-15/390-calendar-dec-before-reload.png) · [grid before](./v3-bar-reproof-2026-12-15/390-calendar-dec-before-reload-grid.png) · [grid after](./v3-bar-reproof-2026-12-15/390-calendar-dec-after-reload-grid.png)
- January 2027, before → after reload: 1280 [before](./v3-bar-reproof-2026-12-15/1280-calendar-jan-before-reload.png) · [after](./v3-bar-reproof-2026-12-15/1280-calendar-jan-after-reload.png); 390 [top before](./v3-bar-reproof-2026-12-15/390-calendar-jan-before-reload.png) · [grid before](./v3-bar-reproof-2026-12-15/390-calendar-jan-before-reload-grid.png) · [grid after](./v3-bar-reproof-2026-12-15/390-calendar-jan-after-reload-grid.png)

![January 2027 calendar at 1280×900 before reload](./v3-bar-reproof-2026-12-15/1280-calendar-jan-before-reload.png)

### Defects

None on the two must-works. No console errors or page errors were recorded in any run at either
width (`console: []`, `page: []`). The Startup Recovery Guard card, which can appear after the
harness's own repeated full-page navigations, was avoided by marking boot stable after each
navigation as `docs/agent/memory-map/measure.mjs` does; it did not cover any recorded screen.

### Checks

- `npm run audit:docs -- --check` — PASS; see PART 2 for the exact output.
- `npm run verify:gates` — PASS; see PART 2 for the exact output.
- No code changed; no test suite was run for this docs-only proof, and no ceiling, budget, gate or
  deploy file was touched.
- No wire entry and nothing under `docs/agent/team/wire/` or `docs/agent/team/ask/` was touched.

— `8dc5542`

## PART 2 — FOR AI / DEVELOPERS

### Method and exact values

- Local build: detached worktree `/tmp/v3-proof/fresh-main-git` at `3ec5f52e9`, `node_modules`
  linked from the chat workspace, `npm run build` → `dist/`; build identity is
  `{"entry":"assets/index-l11fCUVb.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-15T23:50:49.475Z","commit":"3ec5f52e","dev":false}`.
  Served with `serveDist(dist, { port: 0 })` from `scripts/browser-harness.ts`; no external
  network was used for the recorded runs.
- Browser: `launchBrowser()`; fresh browser context per run and width with viewport `390×844` or
  `1280×900`; `serviceWorkers: 'block'`; init script restores `globalThis.__name` for the harness;
  page boot marked stable with `window.__PEDIGREE_MARK_BOOT_STABLE__?.()`.
- Scratch inputs (in `/tmp/v3-proof/`, not committed): `mixed-herd.csv` (5 data rows + header,
  columns `Name,Tattoo,Species,Sex,Breed,DOB,Weight,Notes`; rows Copper Creek Firestorm, Copper
  Creek Crimson Clover, V3 Fable, V3 Birch, species-only blank row) and `v3-readback.ics` (5
  VEVENTs as listed above).
- CSV selectors and flow: `setupEmpty` via `finishGettingStarted`; Home `Load a sample herd` →
  group `Choose a species to load sample data` → `Rabbit`; Import / Export Hub tab
  `02 · Imports`; external file input `#external-platform-importer input[type=file]`, then
  `Merge 4 Animals Into This App`; receipt read from `[aria-label="Import receipt"]` and
  `[role="status"]`; Herd counts read from `/herd/` option labels (`Active (n)`, `Archived (n)`,
  `Bucks (n)`, `Does (n)`). Export: tab `01 · System Backup`, button
  `Herd Records Spreadsheet (.CSV)` with `page.waitForEvent('download')`; re-import via tab
  `02 · Imports`, button `Import Herd Roster (.CSV)` with `filechooser`.
- Calendar selectors and flow: Dashboard `Edit Rabbit Schedule, Weight Unit & Milestones` →
  `input[id$="-calendar-code"]` ← `RAB` → `Save Livestock Schedule`; Import / Export Hub
  `02 · Imports` → `Review a Calendar (.ICS) File` → file input `#calendar-import-file`; count
  line `dialog.getByText(/\d+ entries? in v3-readback\.ics/)`; rows list `ul:not([aria-label="Skipped calendar entries"]) > li`;
  checkbox label `Show every calendar entry`; skipped list `[aria-label="Skipped calendar entries"]`;
  apply button `Create 3 pairings`, status `Created 3 breeding records. 2 entries skipped.`.
  Breeding page `/breeding/` → `Breeding Calendar` → heading `Breeding Calendar — Rabbit` →
  `section[aria-label="Rabbit Breeding Calendar"]`; KPI spans matched by prefix (`Month Events:`,
  `Due:`, `Kindlings:`, `Chores:`, `Wean targets:`, `Bred:`); day cells selected by
  `button[aria-description="YYYY-MM-DD"]`; event titles read from descendant `div[title]`.
  `Next month` advances December 2026 → January 2027. After `page.reload()` on `/breeding/`,
  modal reopened and compared: `decBeforeReload.eventCells === decAfterReload.eventCells` and
  `janBeforeReload.eventCells === janAfterReload.eventCells` both `true`, and KPI maps equal at
  both widths. Event-cell DOM equality includes all day cells with events in the month, not just
  the three imported pairing dates.
- Run results were identical at both widths and are stored in scratch JSON
  (`csv-results-{390,1280}.json`, `calendar-results-{390,1280}.json`) and in the 24 PNGs under
  [`docs/agent/state/v3-bar-reproof-2026-12-15/`](./v3-bar-reproof-2026-12-15/).

### Checks output

Run on the branch tip after the final edits, both exit 0:

```
$ npm run audit:docs -- --check
[audit:docs] OK — modules no README names
[audit:docs] OK — code files without the PART 1 / PART 2 header
[audit:docs] OK — index gaps
[audit:docs] OK — stale README citations
[audit:docs] OK — rendered copy telling a reader to push a tag (117 files)
[audit:docs] OK — documentation pages without both halves (348 pages)
[audit:docs] OK — wiring-guide references (8 sections)
[audit:docs] 3923 files scanned, 69 README(s), 0 finding(s).

$ npm run verify:gates
[verify:gates] PASS — every gate in this half is green.
[verify:gates] Coverage floor NOT run by this command: this half alone is not a full verification; the verify script runs it next, or run verify:coverage on its own.
```

`npm run knowledge:write` exited 0 and wrote `KNOWLEDGE_BASE.md` (1787 lines, 10 chapters,
92 decisions); it produced no diff. No test suite was run because no code or test changed.

This page changes docs only: `docs/agent/state/v3-bar-reproof-2026-12-15.md`, 24 PNGs in
`docs/agent/state/v3-bar-reproof-2026-12-15/`, the two proof cells in
[`TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md), and the index rows in
`docs/README.md` and `docs/agent/README.md`.

### Files untouched

No file under `src/`, `public/`, `scripts/`, `package*.json`, `vite.config.ts`, `tsconfig*.json`,
`.github/`, `docs/agent/team/wire/`, `docs/agent/team/ask/`, no test, no ceiling, budget or gate
file was changed. No fix branch was made because no defect was found; this branch carries the
proof and index/readiness edits only.
