SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — one record among thousands, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18
**Job:** fresh-eyes look, Shape 22 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, from Bea, 2026-12-18 21:42 CST.
**Chat / branch:** Freebuff chat, branch `freebuff/3a0b14d148bcebe28c38d70a`.
**Base:** fresh `origin/main` at `375059b8fd949ff1ca254c260f262fddc59299dd` (`375059b8f`) when fetched on 2026-12-18 UTC. The job named tip `8a644844e`; `origin/main` already stood at `375059b8f`. `origin/main` moved to `6ff65a28b` (27 files, including docs and source commits) during the walk; this docs commit was rebased onto `6ff65a28b` before landing. The walked build is `375059b8f`.
**Build walked:** `npm run build` on HEAD `375059b8f`; `dist/` copied to `/tmp/one-record-dist` and served there; cloud browser at 390 × 844, Chrome/158 user agent.

## PART 1 — FOR HUMANS

Shape 22 asks: on a herd of several thousand animals, pick one record and find it by each way a keeper searches, then say how many taps each route takes and what the screen says when a search finds nothing. This walk used one Rabbit workspace with **3,000 active animals** on the production keeper build. **No app code changed.** Only docs, README rows and one wire entry changed.

### Seed in one paragraph

The throwaway workspace was `One Record Walk`, one species Rabbit, seeded from the tracked fixture `scratch/bulk-3000.csv` (first 3,000 data rows) in a copy under `/tmp/one-record-seed`. Rows 1–1500 were New Zealand / Standard and rows 1501–3000 Californian / Broken; sex split 1,500 Does and 1,500 Bucks; every 7th row (except target row 1500) was made Junior with DOB 2026-08-01 and every 23rd row (Kit applied last) was made a Kit with DOB 2026-11-20. That gave Adults 2460, Juniors 410, Kits 130. The seed was written into the cloud browser IndexedDB record `pedigree_local_db → sqlite_files → pedigree_fallback_json`; the keeper build built its own SQLite store and showed `Active (3000)`.

**Target:** row 1500 — `Bulk Rabbit 1500`, ear tattoo / ID `R-1500`, registration `REG-B-1500`, Doe, New Zealand Standard, Adult, Active, DOB Jan 16, 2024, `8 lb 6 oz`, cage `Hutch A-21`, breeder `Bulk Importer`, owner `Not recorded`, internal id `univ-rabbit-1r9j4vu`.

Two other rows were seeded for link routes:

- Task `Check Bulk Rabbit 1500 condition`, linked to the target, due 2026-12-18.
- Rabbit memo note: `Show note: Bulk Rabbit 1500 is due for a weight check. The memo pad keeps text only and has no animal link.`

### Build walked

| Item | Value |
| --- | --- |
| Commit built | `375059b8fd949ff1ca254c260f262fddc59299dd` (`375059b8f`, fresh `origin/main`) |
| Command | `npm run build` (keeper, `dev: false`), exit 0 |
| `dist/build.json` | `entry: assets/index-BpbbTwni.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-19T03:45:22.686Z`, `commit: 375059b8`, `dev: false` |
| Entry sha256 | `12fb8f2a1d46647c855adfa6f8b663e9b02a4495affd54de029c7fae666a08a2` |
| Service worker | precache 127 entries, 4585.12 KiB |
| Server | local Python SPA server on port 3006 serving `/tmp/one-record-dist`; shown with `cloud_show_dev_server(3006)` |
| Browser | cloud browser (Playwright), Chrome/158 UA, viewport **390 × 844** for every route |
| Workspace state | `Active (3000)`, `Archived (0)`, Sex `All / Bucks (1500) / Does (1500)`, Age `Adults (2460) / Juniors (410) / Kits (130)` |

### How taps are counted

One tap is one press on a visible button, link, select control or result row; typing is counted separately in keystrokes. A choice from a native select is counted as one tap on the control (a real phone picker sheet adds the option press). Opening the animal record is counted as one row tap. Every route starts from a cold open of `/` (Home, All Species) unless the route says otherwise.

### Route results

| Route | Taps and typing from cold open | Found? | What an empty search says |
| --- | --- | --- | --- |
| Herd search — name `Bulk Rabbit 1500` | **3 taps** + 16 keystrokes to the record: tap `Herd` (1), tap the search box (2), type; first row is target; tap the row (3) to open the record. 2 taps + typing to the matching row. | **Yes**, first row; footer `Viewing 1–1 of 1`; record shows `Bulk Rabbit 1500`, `R-1500 · Rabbit · Active`, `Doe · New Zealand Standard · DOB Jan 16, 2024`. | Search `zzz-no-such-rabbit` (18 keystrokes): `No rabbit records match this filter.` and button `Clear Search “zzz-no-such-rabbit”`. |
| Herd search — ear tattoo / ID `R-1500` | **3 taps** + 6 keystrokes to the record; 2 taps + typing to the matching row. | **Yes**, first row; `Viewing 1–1 of 1`. | Same `No rabbit records match this filter.` line and `Clear Search` button. |
| Herd search — registration `REG-B-1500` (extra keeper-visible ID) | **3 taps** + 10 keystrokes to the record; 2 taps + typing to the matching row. | **Yes**, first row; `Viewing 1–1 of 1`. | Same `No rabbit records match this filter.` line and `Clear Search` button. |
| Herd **breed filter** — choose `New Zealand (1500)` | 4th tap fails. `Herd` (1); `Herd breed view` select → `One breed at a time` (2); tap the breed picker button (3); tap `New Zealand (1500)` (4) lands on the fixed bottom nav `Dashboard` button, not the breed option. | **No.** The route is blocked at 390 × 844. The target is not found. | No no-result message is reached, because the breed option cannot be chosen. See failure 1 below. |
| Herd **sex filter** — `Does (1500)` + search `Bulk Rabbit 1500` | **4 taps** + 16 keystrokes to the record: `Herd` (1), `Sex` select → `Does (1500)` (2), search box (3), type; row (4). 3 taps + typing to the matching row. | **Yes**, first row; `Viewing 1–1 of 1`. | With `Bucks (1500)` + search `Bulk Rabbit 1500`: `No rabbit records match this filter.` and button `Clear Search “Bulk Rabbit 1500”`. `Clear Search` clears only the text, not the sex filter. |
| Herd **age filter** — `Adults (2460)` + search `Bulk Rabbit 1500` | **4 taps** + 16 keystrokes to the record: `Herd` (1), `Age` select → `Adults (2460)` (2; this is already the default), search box (3), type; row (4). 3 taps + typing to the matching row. | **Yes**, first row; `Viewing 1–1 of 1`. | With `Juniors (410)` + search `Bulk Rabbit 1500`: `No rabbit records match this filter.` and button `Clear Search “Bulk Rabbit 1500”`. Also see failure 3 for an active Junior hidden by the default `Adults` filter. |
| Herd **sort orders** (all 7) | **4 taps** + 16 keystrokes to the record per order: `Herd` (1), `Sort herd list` select (2), choose order, search box (3), type; row (4). 3 taps + typing to the matching row. | **Yes** for every order; `Viewing 1–1 of 1` after the search. Sort alone never put the target first; first unfiltered row: Default `Bulk Rabbit 1`; Conflicts First `Bulk Rabbit 1`; Withdrawal Clear Date `Bulk Rabbit 1`; Name (A–Z) `Bulk Rabbit 1`; Ear Tattoo / ID `Bulk Rabbit 1`; Newest DOB `Bulk Rabbit 107`; Breed (A–Z) `Bulk Rabbit 1501`. | Same `No rabbit records match this filter.` line and `Clear Search` button; tested with `zzz-no-such-rabbit`. |
| **Bench lookup** — Quick Jump / Filter `Bulk Rabbit 1500` | **4 taps** + 16 keystrokes to the record: `Herd` (1), `Bench` button (2), tap `Filter by name or ear tattoo / id...` (3), type; then `Open Profile` (4). 3 taps + typing to the `Working on` row. | **Yes**; bench shows `Bench Queue: 1 animal`, `Working on Bulk Rabbit 1500 · #1 of 1`; `Open Profile` opens the target record. | Search `zzz-no-such-rabbit`: heading `No Rabbit Animals Match This Bench Filter`; hint `Try switching back to All animals, clearing your search filter, or picking All breeds.`; button `Reset Bench Filters`. |
| **Task link** — task `Check Bulk Rabbit 1500 condition` | **2 taps** to the record: Home `Do Tasks` (1); task row button `Bulk Rabbit 1500` (2) opens the target record. | **Yes**, target record opens. No search box on this route. | Not applicable — no search and no empty-result state on the task link. |
| **Memo note** — `Open Pad` | **1 tap** to open `/memo/` Rabbit Memo Pad; 0 taps to an animal because none exists. | **No animal link.** The note text contains `Bulk Rabbit 1500`, but the memo pad is a plain text area with no link or button to the animal. | Not applicable — memo has no search. The keeper must use Herd search instead (2 more taps + typing). See failure 2. |

### What failed or lost the animal

1. **Breed filter blocked by the fixed bottom nav at 390 × 844.** On Herd, the breed picker is not shown until `Herd breed view` is changed from `All breeds together` to `One breed at a time`. With that view selected and the page at its maximum scroll, tapping the breed picker opens a menu with `All breeds (3000)`, `Californian (1500)` and `New Zealand (1500)`. At 390 × 844 the fixed bottom navigation covers rows 788–844. The `New Zealand (1500)` option sits at rows 795–831, fully under that bar; its centre point hit-tests as the nav button `Dashboard`, and a tap on it times out or opens Dashboard. **Keeper sees:** the Herd breed menu, with the target breed option under the bottom nav; a tap there leaves Herd for Dashboard. No no-result message is shown because the breed cannot be selected. `All breeds (3000)` and `Californian (1500)` centres are above the bar, but the target breed is New Zealand.
2. **Memo pad has no link back to the animal.** `Open Pad` goes to `/memo/`, `Rabbit Memo Pad`. The note is visible in the text area and footer says `107 / 50,000 chars · Plain text only (scripts disabled)`. There is no clickable `Bulk Rabbit 1500` link or button. **Keeper sees:** the note words only; must remember the name, go to Herd and search.
3. **Default Herd age filter hides active Juniors and Kits.** Herd status shows `Active (3000)`, but the default Age filter is `Adults (2460)` and the bulk control says `Select All Shown (2460)`. Searching the active Junior `R-0007` under the default filter showed `No rabbit records match this filter.` + `Clear Search “R-0007”`; switching `Age` to `Juniors (410)` found `Bulk Rabbit 7`, footer `Viewing 1–1 of 1`. The chosen target is an Adult, so the target routes above were not affected, but a keeper searching for an active Junior or Kit by name or ID is told no record matches until the Age filter is changed.

### Other screen observations (not fixed here)

- The Herd search box's accessible name is `Search Rabbit by name, Ear Tattoo, breed, variety` and its placeholder is `Name, ID, breed…`; neither mentions registration, yet `REG-B-1500` finds the target.
- The Herd no-result line says `No rabbit records match this filter.` even when only search text is set; `Clear Search` clears the text only and leaves sex/age/sort settings as they were.
- Bench's empty-state hint says `Try switching back to All animals, clearing your search filter, or picking All breeds.` In the default Herd view `All breeds together`, no Bench breed picker was visible at 390 × 844. The empty state still says plainly that nothing matched, and `Reset Bench Filters` is offered.
- The Herd list footer says `Viewing 1–1 of 1` and the empty state says `No rabbit records match this filter.`; both are clear. Task and Bench routes found the target; only the breed filter and memo link failed as search routes.

### Files changed

- Added this state page: `docs/agent/state/one-record-among-thousands-2026-12-18.md`.
- Added one row to `docs/README.md` and one row to `docs/agent/README.md`.
- Appended one wire entry with `npm run wire:append -- --author chats --chat "freebuff/3a0b14d148bcebe28c38d70a" ...` to `docs/agent/team/wire/chats.md`, which rebuilds `docs/agent/team/wire/INDEX.md`.
- No file under `src/`, no test, gate, ceiling, budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` was touched.

### Housekeeping

- Removed the throwaway seed, build script, server script, copied `dist/` and server log/pid under `/tmp/one-record-*`; stopped the local server; cleared the seeded IndexedDB origin in the cloud browser.
- Kept the chat branch `freebuff/3a0b14d148bcebe28c38d70a` with the docs commits. The Merge Train queue branch is a remote-only landing branch and is removed by the train when it merges; no local queue branch or worktree was created.
- Kept the existing tracked fixture `scratch/bulk-3000.csv`; it was only copied to `/tmp`, never edited.
- No shelfable test data was exported; the seeded workspace was thrown away after the walk.

## PART 2 — FOR AI / DEVELOPERS

- **Seed chain:** copy of `scratch/bulk-3000.csv` (first 3,000 data rows) → throwaway script `/tmp/one-record-seed/build-seed.ts` using the app's importer/backup builder with only the Rabbit species profile, workspace `One Record Walk`, rows 1–1500 New Zealand/Standard, 1501–3000 Californian/Broken, target row 1500 left Adult/Active/Doe with `R-1500`, `REG-B-1500`, `univ-rabbit-1r9j4vu`, one task linked to the target, and Rabbit memo text → seed backup JSON written into cloud browser IndexedDB `pedigree_local_db → sqlite_files → pedigree_fallback_json` after clearing the origin → keeper build booted it and built SQLite itself. The build script's seed JSON is in `/tmp/one-record-seed/seed-backup.json`; both were deleted after the walk.
- **Server and browser:** Python SPA server `/tmp/one-record-seed/serve.py` on port `3006`, serving `/tmp/one-record-dist` copied from repo `dist/`; `cloud_show_dev_server(3006)` gave the preview origin; `preview_playwright` set `page.setViewportSize({ width: 390, height: 844 })` at the start of each call and used default timeout 5000–6000 ms. User agent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36`.
- **Selectors used:** Herd nav button `button:visible` with text `Herd`; Herd search `input[aria-label^="Search Rabbit by"]`; herd row `button[aria-label="Open Bulk Rabbit 1500"]`; sort `select[aria-label="Sort herd list"]`; breed view `select[aria-label="Herd breed view"]`; age select `select[aria-label="Age"]`; Herd action `Bench`; Bench search placeholder `Filter by name or ear tattoo / id...`; Bench action `Open Profile`; Home `Do Tasks` and `Open Pad`.
- **Breed geometry measured at 390 × 844:** page maximum scroll `556` (`scrollHeight 1400`); after opening the breed menu on `One breed at a time`, options were `All breeds (3000)` at top/bottom `723/759`, `Californian (1500)` at `759/795`, `New Zealand (1500)` at `795/831`; fixed bottom nav `nav[aria-label="Mobile Bottom Navigation"]` occupied `788–844`. `document.elementFromPoint` at the centre of `New Zealand (1500)` resolved to a nav button labelled `Dashboard` inside the bottom nav. Playwright's normal click on that option timed out because the nav intercepts pointer events.
- **Sort values:** `default`, `conflicts_first`, `withdrawal_soonest`, `name`, `tattoo`, `newest_dob`, `breed`; labels `Sort: Default Order`, `Sort: Conflicts First`, `Sort: Withdrawal Clear Date`, `Sort: Name (A–Z)`, `Sort: Ear Tattoo / ID`, `Sort: Newest DOB`, `Sort: Breed (A–Z)`. With each applied, searching `Bulk Rabbit 1500` returned one row and `Viewing 1–1 of 1`; unfiltered first row by aria-label was `Open Bulk Rabbit 1` for the first five, `Open Bulk Rabbit 107` for Newest DOB, and `Open Bulk Rabbit 1501` for Breed (A–Z).
- **Exact empty-state strings:** Herd search/filter: `No rabbit records match this filter.` and `Clear Search “<term>”`. Bench: heading `No Rabbit Animals Match This Bench Filter`; body `Try switching back to All animals, clearing your search filter, or picking All breeds.`; action `Reset Bench Filters`. Task and memo have no search box.
- **Memo storage/display:** note text is in a `<textarea>` (not `main.innerText`); accessible page heading is `Rabbit Memo Pad`; footer `107 / 50,000 chars · Plain text only (scripts disabled)`; no anchor or button inside `main` contains `Bulk Rabbit` or `1500`.
- **Checks run before landing:** `npm run audit:docs -- --check` PASS (4,930 files scanned, 72 READMEs, 0 findings); `npm run verify:landing-tree` PASS; `npm run verify:gates` PASS (every gate in the static half is green; coverage floor not run by that command). Docs only; no build, test, gate, ceiling, budget, prompt or live-repo change.
- **Landing:** one docs commit rebased onto `origin/main` `6ff65a28b` and pushed as a Merge Train queue branch (`queue-<epoch_ms>-<shortsha>`) through `cloud_git`; the train merges it to `origin/main` and deletes the queue branch. The chat branch is kept.
