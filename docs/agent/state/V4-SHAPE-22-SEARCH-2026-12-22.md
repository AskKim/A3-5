SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V4 Shape 22 — Search routes through one record among 1,500 animals — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-22-SEARCH-ROUTES-1`, idle work shape 22 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "One record among thousands, by each way a keeper searches. Done when the tap count for each route is written, and the no-result search says so." Read-only look job in the app: one state page out, no app code change.
**Base:** fresh `AskKim/A3-5` `origin/main` `26ba4a3c6981ec7b19de760b3bca95a1d353af42` (fetched 2026-12-22; `git ls-remote origin refs/heads/main` matched).
**Build walked:** local keeper build (`npm run build`, base `/`), entry `assets/index-B47DhEmj.js`, `builtAt` `2026-12-22T16:26:04.416Z`, `commit` `26ba4a3c`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4638.53 KiB, served on loopback `http://127.0.0.1:3001/`. The published preview host was not used. The walk ran on commit `26ba4a3c` before merge `0deee8e66`.
**Herd searched:** **1,500 animals** (1,035 active, 465 archived; 408 breedings, 1,641 tasks) from the existing fixture `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` (Stonebridge Rabbitry, 3,716,286 B), loaded into a fresh browser profile with the seed shape from `docs/agent/memory-map/seed.mjs` (fixture JSON written to IndexedDB `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` with scripts blocked, then the keeper boot built its own SQLite image, no click and no app seam).
**Browser:** Playwright 1.65.2, headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport. Fresh persistent profile seeded per width; 0 app console errors or page errors during the walks (the 22 blocked-script `ERR_FAILED` lines were from the seeding step only, before measurement).
**Screenshots:** `docs/agent/state/V4-SHAPE-22-SEARCH-2026-12-22/` (22 files, one per width with `-390.webp` / `-1280.webp`).

## PART 1 — FOR HUMANS

### Result

**1,500 animals searched at both widths. Herd search is the only route that opens the animal record. It takes 3 taps and 12 keypresses by name, or 3 taps and 7 keypresses by Ear Number / ID. Every other animal picker lands somewhere else (the Pedigree chart, a breeding form field, or a parent slot) and does not offer a link to the record.**

**The worst route is the Pedigree picker (`Choose a rabbit`).** It is a native select with all **1,500 options** (1,035 Active Herd + 465 Archived / Pedigree Ancestors) and no search box. With a hardware keyboard it takes **2 taps and 33 keypresses** to jump to one animal; on a touch phone the native picker has to be scrolled through 1,500 rows. After choosing, it opens the animal's Pedigree chart, not the animal record.

### What each route does (1,500 animals, both widths gave the same counts)

| Route | Target | 390 × 844 | 1280 × 900 | Opens / lands on | Finds archived? | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Herd search by name | `Alder Breezy` → Stonebridge Rabbitry Alder Breezy (`SB-0205`, Active) | 3 taps + 12 keys | 3 taps + 12 keys | **Animal record open** | No (Active scope; archived hidden) | Home → Herd tap, search field tap, 12 characters, result row tap. |
| Herd search by Ear Number / ID | `SB-0205` | 3 taps + 7 keys | 3 taps + 7 keys | **Animal record open** | No (Active scope; archived hidden) | Same route, 7 characters. |
| Herd search, archived animal | `SB-0099` → Stonebridge Rabbitry Alder Cinder (`Archived`) | 5 taps + 7 keys | 5 taps + 7 keys | **Animal record open** | **Yes, after switching Herd status to Archived (465)** | Default Herd status is `Active (1035)`; active-scope search for `SB-0099` returns the no-result sentence. Switch Herd status (`Active` → `Archived`) adds 2 taps (open select + choose Archived). |
| Pedigree picker (`Choose a rabbit`) | `Stonebridge Rabbitry Alder Breezy` (`SB-0205`, Active) | 2 taps + 33 keys | 2 taps + 33 keys | Pedigree chart for the chosen animal (**not the record**) | No in this run; archived is in the same select | Native select with 1,500 options; no search box. Count uses keyboard typeahead; on touch, scroll the picker. |
| Pedigree picker, archived animal | `Stonebridge Rabbitry Alder Cinder` (`SB-0099`, Archived) | 2 taps + 33 keys | 2 taps + 33 keys | Pedigree chart for the chosen animal (**not the record**) | **Yes** (Archived / Pedigree Ancestors optgroup) | Same native select; typing the name selects the archived option and the chart shows `SB-0099 · Archived`. |
| Breeding form Sire picker (default) | `Stonebridge Rabbitry Alder Briar` (`SB-1140`, Active) | 2 taps + 32 keys | 2 taps + 32 keys | Sets the Sire field only (**no link to the record**) | **No** (active only; 396 active bucks + placeholder = 397 options) | Native select; keyboard typeahead used for the count. |
| Breeding form Dam picker (default) | `Stonebridge Rabbitry Alder Breezy` (`SB-0205`, Active) | 2 taps + 33 keys | 2 taps + 33 keys | Sets the Dam field only (**no link to the record**) | **No** (active only; 394 active does + placeholder = 395 options) | Native select; keyboard typeahead used for the count. |
| Breeding form Sire picker with `Include Archived (465)` | `SB-0099` → Alder Cinder (`Archived` male) | 4 taps + 7 keys | 4 taps + 7 keys | Sets the Sire field only (chip shows name, `SB-0099`, `Archived`) | **Yes** | Checking `Include Archived (465)` replaces the plain select with the searchable picker. Taps: Breeding nav, checkbox, search field, result option. |
| Breeding form Dam picker with `Include Archived (465)` | `SB-1192` → Alder Satin (`Archived` female) | 4 taps + 7 keys | 4 taps + 7 keys | Sets the Dam field only (chip shows name, `SB-1192`, `Archived`) | **Yes** | Same searchable picker. |
| Pedigree `Link missing Buck` dialog search (with `Include Archived`) | `SB-0099` → Alder Cinder (`Archived` male) | 5 taps + 7 keys | 5 taps + 7 keys | Assigns the parent slot and closes the dialog (**not the record**) | **Yes** (result marked `[Archived]`) | Search box appears only after `Include Archived` is checked; default dialog lists active candidates without a search box. Taps include tapping the result to assign. |
| Home / dashboard search | — | none | none | **No search control exists on Home / dashboard** | — | Main has 0 text/search inputs at both widths; only the species switcher (`select`) and doors. |
| Deep link / recent list | — | none | none | **No per-animal deep link and no recent-animals list** | — | `?route=herd` opens the Herd list only; `DEEP_LINKABLE_ROUTE_NAMES` lists screens only, and no animal parameter exists. `DEEP_LINKABLE_ROUTE_NAMES` has no animal deep link. |

Counting rules: cold start is a fresh load of `/` that lands on `/dashboard/` (Home). A tap is one pointer click/tap (a native select open + option choice counts as 2 taps). A keypress is one typed character; no Enter was needed for the native selects. Counts are identical at 390 × 844 and 1280 × 900.

### No-result searches: exact words on screen

Query used on every text search: `zzzznotarabbit` (matches 0 of 1,500 animals).

| Search control | Exact words shown | Buttons / other text shown |
| --- | --- | --- |
| Herd search, status `Active (1035)` | `No rabbit animals match this filter.` | Button `Clear Search “zzzznotarabbit”`; footer line `Active hides 465 archived.` |
| Herd search, status `Archived (465)` | `No rabbit animals match this filter.` | Buttons `Clear Search “zzzznotarabbit”` and `Reset Herd Filters` |
| Breeding form Sire picker, `Include Archived` on | `No matching sire (buck) found for “zzzznotarabbit”.` | The picker summary above the message still reads `None selected (524 available)` |
| Breeding form Dam picker, `Include Archived` on | `No matching dam (doe) found for “zzzznotarabbit”.` | The picker summary still reads `None selected (529 available)` |
| Pedigree `Link missing Buck` dialog, `Include Archived` on | `No matching rabbit candidates for "zzzznotarabbit". Check the spelling, or create a new parent below.` | Buttons `+ Create & Link New Buck` and `Cancel` |
| Pedigree picker (`Choose a rabbit`) | **No text search control** | It is a native select with 1,500 options; typing a prefix jumps or scrolls the list, and no no-result message exists. |
| Home / dashboard | **No search control** | — |

### Screenshots (any route over 3 steps, or a route that shows nothing helpful)

All files are in `docs/agent/state/V4-SHAPE-22-SEARCH-2026-12-22/`; each has a `-390.webp` and a `-1280.webp`.

| Files | Shows |
| --- | --- |
| `dashboard-no-search-390.webp`, `dashboard-no-search-1280.webp` | Home / dashboard with no search control. |
| `herd-noresult-active-390.webp`, `herd-noresult-active-1280.webp` | Herd no-result sentence `No rabbit animals match this filter.`, `Clear Search “zzzznotarabbit”`, and `Active hides 465 archived.` |
| `herd-noresult-archived-390.webp`, `herd-noresult-archived-1280.webp` | Herd Archived-scope no-result with `Reset Herd Filters`. |
| `herd-archived-result-390.webp`, `herd-archived-result-1280.webp` | Archived-scope Herd search (5 taps) returning Alder Cinder `SB-0099`. |
| `pedigree-picker-archived-selected-390.webp`, `pedigree-picker-archived-selected-1280.webp` | Pedigree picker after typing the archived animal's name (33 keys) showing `SB-0099` in the chart, not the record. |
| `breeding-sire-archived-selected-390.webp`, `breeding-sire-archived-selected-1280.webp` | Breeding Sire picker with `Include Archived (465)` (4 taps) showing Alder Cinder `SB-0099` with the `Archived` chip. |
| `breeding-dam-archived-selected-390.webp`, `breeding-dam-archived-selected-1280.webp` | Breeding Dam picker with `Include Archived (465)` showing Alder Satin `SB-1192` with the `Archived` chip. |
| `breeding-sire-noresult-390.webp`, `breeding-sire-noresult-1280.webp` | Exact no-result sentence for Sire search. |
| `breeding-dam-noresult-390.webp`, `breeding-dam-noresult-1280.webp` | Exact no-result sentence for Dam search. |
| `pedigree-link-archived-390.webp`, `pedigree-link-archived-1280.webp` | Link missing parent dialog after the archived parent is assigned (5 taps). |
| `pedigree-link-noresult-390.webp`, `pedigree-link-noresult-1280.webp` | Exact no-result sentence in the link-parent dialog. |

### Plain words for the owner

- **Herd search works well.** Name and ID take 3 taps; `SB-0205` is 7 keypresses and opens the record. A big herd does not slow the search.
- **Archived records take two extra taps in Herd.** The default scope is Active, and the screen itself says `Active hides 465 archived.` Switching to Archived then searching opens the record in 5 taps.
- **Pedigree and breeding pickers do not open the record.** They find the animal for a chart or a form field, but there is no door from those pickers to the animal's record. Only the Herd route opens the record.
- **The Pedigree picker has no search box.** It is a 1,500-option native select. A desktop keyboard can jump to a name with 33 keypresses; a touch phone must scroll.
- **Archived animals need `Include Archived` in the breeding form.** The default breeding Sire/Dam selects list active animals only. Checking `Include Archived (465)` gives the searchable picker that finds an archived sire or dam in 4 taps + 7 keys.
- **Home / dashboard has no search.** There is no recent-animals list and no deep link to one animal.

## PART 2 — FOR AI / DEVELOPERS

### Method and evidence anchors

- **Build:** `npm run build` on `HEAD` `26ba4a3c` (fresh `origin/main`), `dist/build.json` entry `assets/index-B47DhEmj.js`, sha256 prefix `9e2cc88bb7c6`, `builtAt` `2026-12-22T16:26:04.416Z`, `commit` `26ba4a3c`, `dev: false`.
- **Herd fixture:** `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json`; verified counts `animals: 1500`, `activeAnimals: 1035`, `archivedAnimals: 465` (statuses: Active 790, Junior 187, Kit 58, Archived 88, Retired 202, Sold 175; `isAnimalArchived` counts Archived/Retired/Sold as archived = 465). Fixture test anchor: `src/domain/__tests__/mockHerdsFixtures.test.ts`.
- **Seeding:** same record shape as `docs/agent/memory-map/seed.mjs` `writeSeedIntoStorage()` — `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` written while scripts were blocked, then the keeper build loaded and built its own SQLite image. Seeding wrote 1,500 animals / 3,716,286 B.
- **Run harness (scratch, not committed):** Playwright persistent Chromium profiles `/tmp/shape22-profile-390` and `/tmp/shape22-profile-1280`; each route began with `cold()` (`about:blank` → base `/` → wait for `/dashboard/`). Navigation helper chose the visible link or bottom-nav button by exact name; native selects used `focus()` then keyboard typeahead for deterministic selection (the count still includes one keeper tap on the select). Counts recorded in `/tmp/shape22-results-390.json` and `/tmp/shape22-results-1280.json`; all 12 route checks verified at both widths, 0 console/page errors after seeding.
- **No-result capture:** query `zzzznotarabbit` on each text search; exact `innerText` recorded at both widths (identical). Herd active lines: `["No rabbit animals match this filter.", "Clear Search “zzzznotarabbit”"]`; Herd archived adds `Reset Herd Filters`. Breeding messages come from `src/components/SearchableParentPicker.tsx:474` (`No matching {label.toLowerCase()} found for “{query.trim()}”.`, where labels are `Sire (Buck)` / `Dam (Doe)`). Link-parent message comes from `src/components/pedigree/PedigreeLinkParentDialog.tsx:153`.
- **Source behavior anchors:** Herd search input `src/components/HerdScreen.tsx:1448`, status select `:1471` (`Active` / `Archived` only), no-result sentences `src/components/herd/HerdListCard.tsx:107-113` and `Clear Search` button `:119`; Pedigree native select `src/components/pedigree/PedigreeControlsPanel.tsx:138-155` with `Active Herd` / `Archived / Pedigree Ancestors` optgroups and no text input; breeding default selects and `Include Archived (465)` toggle `src/components/breeding/PairingLoggerSection.tsx:224,308-375`; searchable picker `src/components/SearchableParentPicker.tsx`; link-parent search only rendered when `includeArchivedInLink` is checked `src/components/pedigree/PedigreeLinkParentDialog.tsx:135-165`; deep-link allowlist has screens only `src/domain/deepLinkRoutes.ts:16-32`.
- **Not touched:** no app source, no test, no plan status, no ceiling, no `prompts/master_system_prompt.md`, no `AskKim/Pedigree` change. Only this state page, its 22 screenshots, the `docs/README.md` row and the wire entry.

### Checks on the final branch tip

- `npm run rules:load` PASS (receipt written).
- `npm run build` PASS (keeper build walked: entry `assets/index-B47DhEmj.js`, precache 125 entries / 4638.53 KiB).
- Markdown-only gates: `npm run verify:gates` PASS (53 gates, including `verify:agent-config`, `verify:live-docs` and `verify:agent-index` after adding the agent README row and LIVE_DOCS line); `npm run preflight:lint` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS; `npm run verify:landing-tree` PASS; `npm run verify:wire` PASS; `npm run verify:wire-index` PASS; `npm run verify:agent-doc-links` PASS; `npm run audit:docs -- --check` PASS; `git diff --check` PASS.
- Browser walks: 12/12 route checks verified at 390 × 844 and 12/12 at 1280 × 900; 0 app console errors after seeding.

**Next job:** give the Pedigree `Choose a rabbit` picker a searchable control (or reuse the `SearchableParentPicker` pattern) so one animal among thousands can be chosen without scrolling a 1,500-option native select.
