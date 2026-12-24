SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 22 — One record among thousands — 2026-12-23

**Last-Edited Timestamp:** 2026-12-24
**Job:** AR shape 22 look job from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "One record among thousands, by each way a keeper searches. Done when the tap count for each route is written, and the no-result search says so." Read-only look job: one state page and its screenshots out; no app code, test, gate, ceiling, sample herd file or deploy file change.
**Base:** fresh `AskKim/A3-5` `origin/main` `92cbf637b38b630ad6e326bdec6355edf4ec59d4` (fetched 2026-12-24; `git fetch origin main` matched local `HEAD` before the walk).
**Build walked:** keeper build from a clean tree (`npm run build`, base `/`) at `92cbf637b38b630ad6e326bdec6355edf4ec59d4`: entry `assets/index-CkY6Ps5d.js`, 378,687 B, sha256 `108d2bc873432efd6231a59f328cbecdabb7d434360eaa62f07c9ada96589a5c`, `builtAt` `2026-12-24T02:42:44.264Z`, `commit` `92cbf637`, `appVersion` `0.1.0-alpha.4`, `dev: false`, `sw.js` 39,838 B, PWA precache 124 entries / 4642.06 KiB. Served on loopback `http://127.0.0.1:3012/`.
**Herd searched:** **3,000 animals** in a fresh workspace (`Stonebridge and Willow Bend Rabbitry`): 2,070 active, 930 archived; 1,034 bucks and 1,036 does. Built for this walk from the 1,500-animal fixture `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` plus 1,500 renamed copies (`Willow Bend Rabbitry …`, tags `WB-NNNN`, ids `animal-wb-NNNN`, no parents); scratch seed file `/tmp/shape22-herd3000.json`, 4,793,477 B. No sample herd file was changed.
**Target:** `Stonebridge Rabbitry Rusty Breezy`, tag / Ear Number `SB-0225`, active adult Buck (male), breed `New Zealand Red — Red`, birth `2023-06-24`, in 2 breedings. Partial word a keeper would type: `Rusty` (132 active matches).
**Browser:** Playwright headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport. Fresh persistent browser profile seeded per width; 0 app console errors or page errors during both walks.
**Screenshots:** `docs/agent/state/SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/` (38 JPEG files, one per width per route, `-390.jpg` and `-1280.jpg`).

## PART 1 — FOR HUMANS

### Result

**NOT MET.** All six no-result searches say so plainly, with no empty list and no missing reason. The full-name search, Ear Number search, and Pedigree top picker reach the target in a small tap count. The default Herd list, partial-word search, Herd filters and sort, and the default Breeding Record Sire/Dam selects cost a keeper too many taps, scrolls or option navigation.

**Worst route: the default Breeding Record Sire select (`Sire (Buck)`).** It is a native select with **793 options** and no search box; the target is option **340** (`Stonebridge Rabbitry Rusty Breezy (SB-0225)`). A phone keeper must scroll past about 339 options; a desktop keyboard needs the full `Stonebridge Rabbitry…` prefix. The Dam select uses the same native control until `Include Archived (930)` is checked.

### Tap counts (first tap to target on screen)

Counting rules: cold load `/` lands on Home / Dashboard. One tap is one pointer click or tap. A native select open plus option choice counts as 2 taps. Typed characters are counted as keys. Scroll steps are counted separately as 600 px window scrolls (`× 600 px`). Where a route only lands on a field, chart, parent slot or document rather than the animal record, the next tap to the record is stated separately.

| Route | Query / setup | 390 × 844 | 1280 × 900 | Lands on / opens record | Screenshots |
| --- | --- | --- | --- | --- | --- |
| Home / Dashboard | — | 0 taps; no search input | 0 taps; no search input | No animal search input, no recent-animals list, no per-animal deep link | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/home-no-search-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/home-no-search-1280.jpg) |
| Herd list, default order | Herd nav only | 1 tap + **290** scrolls | 1 tap + **99** scrolls | Target is not on the first screen of 2,070 rows; +1 tap opens the animal record | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-list-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-list-1280.jpg) |
| Herd search, full name | `Stonebridge Rabbitry Rusty Breezy` | 2 taps + 33 keys; 1 result, target on first screen | 2 taps + 33 keys; 1 result, target on first screen | +1 tap opens the animal record (3 taps total) | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-full-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-full-1280.jpg) |
| Herd search, partial word | `Rusty` | 2 taps + 5 keys + **17** scrolls; 132 shown | 2 taps + 5 keys + **4** scrolls; 132 shown | Target is not on the first screen; +1 tap opens the record | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-partial-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-partial-1280.jpg) |
| Herd search, Ear Number | `SB-0225` | 2 taps + 7 keys; 1 result, target on first screen | 2 taps + 7 keys; 1 result, target on first screen | +1 tap opens the animal record (3 taps total) | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-ear-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-search-ear-1280.jpg) |
| Herd filters + Sort Ear Number | Sex Bucks, Age Adults, Herd view One breed at a time, breed New Zealand Red, Sort Ear Number | **11 taps** + 1 scroll; 76 shown, target row 3 | **11 taps** + 0 scroll; 76 shown, target row 3 | Target row on screen; +1 tap opens the record | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-filters-sort-ear-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-filters-sort-ear-1280.jpg) |
| Herd filters + Sort Name (A–Z) | Same filters, Sort Name (A–Z) | **11 taps** + **8** scrolls; 76 shown | **11 taps** + **4** scrolls; 76 shown | Target is not on the first screen; target row on screen after scrolling | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-filters-sort-name-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-filters-sort-name-1280.jpg) |
| Pedigree top picker (`Choose a rabbit`) | `SB-0225` (also tested `Rusty`: 11 options, target listed) | 3 taps + 7 keys | 3 taps + 7 keys | Pedigree chart for target (`Stonebridge Rabbitry Rusty Breezy · Target 4-Gen`); +1 tap `Edit Subject Fields` opens the animal record | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-picker-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-picker-1280.jpg) |
| Pedigree link-parent dialog (`Assign Sire (Buck)`) | Tap `Link missing Buck for slot 2-1`, check `Include Archived (456)`, type `SB-0225` | 4 taps + 7 keys | 4 taps + 7 keys | Target appears as candidate `Stonebridge Rabbitry Rusty Breezy` / `SB-0225`; +1 tap assigns the parent slot, **not the record** | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-link-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-link-1280.jpg) |
| Breeding Record default Sire select | Open `Sire (Buck)` native select and choose target option 340 of 793 | 2 taps if directly chosen; **793 options, no search box**, about 339 options to scroll | 2 taps if directly chosen; **793 options, no search box**; typeahead needs the `Stonebridge Rabbitry…` prefix | Sets the Sire field only, **not the record** | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-default-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-default-1280.jpg) |
| Breeding Record Sire with `Include Archived (930)` | Tick checkbox, type `SB-0225`, choose target | 4 taps + 7 keys | 4 taps + 7 keys | Sets the Sire field chip only, **not the record** | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-search-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-search-1280.jpg) |
| Breeding ledger filter | `Rusty Breezy` in `Filter breeding ledger` | 2 taps + 12 keys; 2 matching rows | 2 taps + 12 keys; 2 matching rows | Target appears as sire in both rows; **no animal record opens from here** | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-ledger-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-ledger-1280.jpg) |
| Breeding Certificate preview | From the filtered ledger row, `Breeding Certificate` | 3 taps + 12 keys total (search 2 taps + 12 keys, then +1 tap) | 3 taps + 12 keys total | Preview title `Breeding Certificate — Stonebridge Rabbitry Sage Creek × Stonebridge Rabbitry Rusty Breezy`; **no animal picker inside**; no record opens | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-certificate-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-certificate-1280.jpg) |

### No-result searches: exact words on screen

Query used on every text search: `zzzznotarabbit` (matches 0 records).

| Search control | Taps / keys | Exact words shown | Other words / buttons shown | Plain? | Screenshots |
| --- | --- | --- | --- | --- | --- |
| Herd search | 2 taps + 14 keys | `No rabbit animals match this filter.` | `Clear Search “zzzznotarabbit”`; footer `Active hides 930 archived.` | Yes, plain sentence | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/herd-noresult-1280.jpg) |
| Pedigree top picker | 2 taps + 14 keys | `No matching rabbit found for “zzzznotarabbit”.` | — | Yes, plain sentence | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-noresult-1280.jpg) |
| Pedigree link-parent dialog, `Include Archived (456)` on | 4 taps + 14 keys | `No matching rabbit candidates for "zzzznotarabbit". Check the spelling, or create a new parent below.` | `+ Create & Link New Buck`; `Cancel` | Yes, plain sentence with next step | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-link-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/pedigree-link-noresult-1280.jpg) |
| Breeding Record Sire search, `Include Archived (930)` on | 3 taps + 14 keys | `No matching sire (buck) found for “zzzznotarabbit”.` | `None selected (1048 available)` above the message | Yes, plain sentence | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-sire-noresult-1280.jpg) |
| Breeding Record Dam search, `Include Archived (930)` on | 3 taps + 14 keys | `No matching dam (doe) found for “zzzznotarabbit”.` | `None selected (1058 available)` above the message | Yes, plain sentence | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-dam-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-dam-noresult-1280.jpg) |
| Breeding ledger filter | 2 taps + 14 keys | `No rabbit breeding records matched your filter.` | `Reset Ledger Filter` button | Yes, plain sentence | [390](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-ledger-noresult-390.jpg), [1280](./SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/breeding-ledger-noresult-1280.jpg) |

### Ranked list of routes that cost too many taps or give no clear answer

1. **Breeding Record — default `Sire (Buck)` / `Dam (Doe)` select**
   - Exact words: `Sire (Buck)`, `Select a Buck…`, `Include Archived (930)`, target option `Stonebridge Rabbitry Rusty Breezy (SB-0225)`; default native select has **793 options**, target option **340**, no search box.
   - Cost: 2 taps if directly chosen, but about 339 option scrolls on a phone; desktop typeahead needs the `Stonebridge Rabbitry…` prefix. Sets the Sire field only, not the record.
   - Anchors: `src/components/SearchableParentPicker.tsx:90` (branch on `includeArchivedParents`), `src/components/SearchableParentPicker.tsx:110` (native `<select>`), `src/components/breeding/PairingLoggerSection.tsx:313` (Sire `ParentPicker`), `:367` (Dam `ParentPicker`), `:228` (`Include Archived ({archivedCount})`).
2. **Herd — default list**
   - Exact words: `Active (2070)`, `Active hides 930 archived.`, `Tap a row to open` (phone) / `Tap any animal row to open its full page` (desktop).
   - Cost: 1 tap + **290** × 600 px scrolls at 390, **99** at 1280; target is not on the first screen of 2,070 active rows.
   - Anchors: `src/components/herd/herdSelectors.ts:417` (`if (sortBy === 'default') return filtered;`, so the stored order is shown with no ranking), `src/components/herd/HerdListCard.tsx:168` (`Tap a row to open`), `src/components/HerdScreen.tsx:1569` (`Sort: Default Order`).
3. **Herd — partial-word search `Rusty`**
   - Exact words: `Select All Shown (132)`, `Tap a row to open`.
   - Cost: 2 taps + 5 keys + **17** × 600 px scrolls at 390, **4** at 1280; 132 matches and target is not on the first screen.
   - Anchors: `src/components/herd/herdSelectors.ts:406` (`a.name.toLowerCase().includes(q)`), `src/components/herd/HerdListCard.tsx:163` (`Select All Shown ({filteredAnimals.length})`), `:168`.
4. **Herd — filters + `Sort: Name (A–Z)`**
   - Exact words: `Sort: Name (A–Z)`, `Herd view: One breed at a time`, `Select All Shown (76)`.
   - Cost: **11 taps** (Herd nav, Sex Bucks 2, Age Adults 2, Herd view 2, breed menu + New Zealand Red 2, Sort Name 2) + **8** × 600 px scrolls at 390, **4** at 1280; 76 rows shown.
   - Anchors: `src/components/HerdScreen.tsx:1572` (`<option value="name">Sort: Name (A–Z)</option>`), `:1582` (`id="herd-breed-view-select"`), `:1603` (`Herd view: One breed at a time`), `src/components/herd/HerdListCard.tsx:163`.
5. **Herd — filters + `Sort: Ear Number`**
   - Exact words: `Sort: Ear Number`, `Select All Shown (76)`.
   - Cost: **11 taps** for the same filters plus Sort Ear Number, + 1 × 600 px scroll at 390; 76 rows shown, target row 3 of 76.
   - Anchors: `src/components/HerdScreen.tsx:1573` (`<option value="tattoo">Sort: {idLabels.shortLabel}</option>`), `:1563` (`id="herd-sort-select"`), `src/components/herd/HerdListCard.tsx:163`.

No no-result wording row is ranked: all six say so plainly and none shows an empty list with no reason. Routes that land on another surface (Pedigree chart, parent slot, breeding field, ledger, certificate) have clear target text but do not open the animal record; only Herd search rows and the Pedigree `Edit Subject Fields` button opened the record in this walk.

### Screenshot index

All 38 files are in `docs/agent/state/SHAPE-22-ONE-RECORD-AMONG-THOUSANDS-2026-12-23/`, named `<route>-390.jpg` and `<route>-1280.jpg` for the 19 route names: `home-no-search`, `herd-list`, `herd-search-full`, `herd-search-partial`, `herd-search-ear`, `herd-noresult`, `herd-filters-sort-ear`, `herd-filters-sort-name`, `pedigree-picker`, `pedigree-noresult`, `pedigree-link`, `pedigree-link-noresult`, `breeding-sire-default`, `breeding-sire-search`, `breeding-sire-noresult`, `breeding-dam-noresult`, `breeding-ledger-search`, `breeding-certificate`, `breeding-ledger-noresult`.

## PART 2 — FOR AI / DEVELOPERS

### Build and method evidence

- **Build:** `npm run build` on clean tree `HEAD` `92cbf637b38b630ad6e326bdec6355edf4ec59d4` (`origin/main` fetched first): `dist/build.json` entry `assets/index-CkY6Ps5d.js`, 378,687 B, sha256 `108d2bc873432efd6231a59f328cbecdabb7d434360eaa62f07c9ada96589a5c`, `builtAt` `2026-12-24T02:42:44.264Z`, `commit` `92cbf637`, `appVersion` `0.1.0-alpha.4`, `dev: false`; `sw.js` 39,838 B; PWA precache 124 entries / 4642.06 KiB.
- **Scratch herd:** `/tmp/shape22-herd3000.json` (4,793,477 B) made from `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` plus 1,500 renamed clones (`Willow Bend Rabbitry …`, `WB-NNNN`, `animal-wb-NNNN`, no parents). Fresh profiles `/tmp/shape22-profile-390` and `/tmp/shape22-profile-1280` seeded through IndexedDB `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` with scripts blocked, then loaded with the keeper build on loopback `http://127.0.0.1:3012/`. Counts seen in app: `Active (2070)`, `Archived (930)`, `Bucks (1034)`, `Does (1036)`.
- **Walk harness (scratch, not committed):** `/tmp/shape22-walk.mjs`, outputs `/tmp/shape22-walk-390.json` and `/tmp/shape22-walk-1280.json`; 19 routes at each width, 0 console/page errors. Native select choices counted as 2 taps; Herd row opening tested separately with `recordOpens: true`. Pedigree picker and no-result screenshots were recaptured at both widths to show the chart/message in view; no counts changed.
- **Herd list scroll:** the Herd list is a window-scrolled virtual list; 600 px steps reached the target only after 99 steps at 1280 and 290 at 390. The Herd search with `Rusty` reported `Select All Shown (132)`; target was off the first screen and needed 4 steps at 1280 / 17 at 390. Filters showed `Select All Shown (76)`; target row 3 with Sort Ear Number and off-screen with Sort Name (A–Z).
- **Pedigree picker:** `Choose a rabbit` is now `SearchableParentPicker` (`src/components/pedigree/PedigreeControlsPanel.tsx:140-149`), not a native select; typing `SB-0225` → 3 taps + 7 keys, typing `Rusty` → 11 options with target listed. Chart heading shows `Stonebridge Rabbitry Rusty Breezy · Target 4-Gen`; `Edit Subject Fields` opens the animal record.
- **No-result anchors:** Herd sentence `src/components/herd/HerdListCard.tsx:110` and Clear Search `:119`; searchable picker shared sentence `src/components/SearchableParentPicker.tsx:520` (used by Pedigree top picker, Sire and Dam search); link-parent dialog `src/components/pedigree/PedigreeLinkParentDialog.tsx:153`; ledger sentence `src/components/breeding/BreedingLedgerSection.tsx:138` and `Reset Ledger Filter` `:148`; Herd search input `src/components/HerdScreen.tsx:1448-1449`.
- **Other UI anchors:** Herd status/sex/age/sort/breed-view selects `src/components/HerdScreen.tsx:1472,1487,1500,1563,1582`; Herd default order `src/components/herd/herdSelectors.ts:417`; Herd query fields `:404-415`; list header/tap hint `src/components/herd/HerdListCard.tsx:163,166,168`; Breeding default ParentPicker calls `src/components/breeding/PairingLoggerSection.tsx:308-313,362-367`; `Include Archived` checkbox `:228`; native `<select>` fallback `src/components/SearchableParentPicker.tsx:110`; ledger filter `src/components/breeding/BreedingLedgerSection.tsx:99`; certificate title `src/components/BreedingScreen.tsx:416`.
- **Not touched:** no app source, no tests, no gates, no ceilings, no sample herd fixture, no deploy file, no `AGENTS.md`, no protected keeper word changed. Only this page, its 38 screenshots, the docs rows and the wire entry.

### Checks on the final branch tip

- `npm run rules:load` PASS (receipt written).
- `npm run build` PASS (keeper build walked; entry `assets/index-CkY6Ps5d.js`, 378,687 B, precache 124 entries / 4642.06 KiB).
- Browser walks: 19/19 routes captured at 390 × 844 and 19/19 at 1280 × 900; 0 console errors and 0 page errors.
- Docs-only gates run on the branch before landing: `npm run verify:gates`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:live-docs`, `npm run verify:agent-doc-links`, `npm run audit:docs -- --check`, `git diff --check` (results in the landing wire entry).
- No app code, test, gate, cap, ceiling, sample herd file or deploy file change; no new automated test.

**Verdict: NOT MET** — ranked list: 1. Breeding Record default `Sire (Buck)` / `Dam (Doe)` native select (793 options, target option 340, no search); 2. Herd default list (1 tap + 99/290 scrolls); 3. Herd partial search `Rusty` (132 matches, target off first screen, +4/17 scrolls); 4. Herd filters + `Sort: Name (A–Z)` (11 taps + 4/8 scrolls); 5. Herd filters + `Sort: Ear Number` (11 taps + 1 phone scroll).
