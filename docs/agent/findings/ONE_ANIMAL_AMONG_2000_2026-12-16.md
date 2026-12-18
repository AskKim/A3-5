SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One animal among 2,000 — by tag, by name and by tattoo, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 22 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *One animal among 2,000, by tag, by name and by
tattoo. Done when the tap count for each route is written, and the no-result search says so.*

**Tier A, look-and-record. I changed no code, no gate, no ceiling, no count and no keeper-facing
word.** Only this page, the state page, the 46 screenshots, two `docs/README.md` rows and a wire
entry were added, on a fresh `origin/main` at `10664298f` (2026-12-16).

### The short answer

- **All three routes found the right animal at both widths, and the right animal was the first
  row** (the only row) in every run. The footer said `Viewing 1–1 of 1` each time.
- **Taps: 2 taps plus the typing reach the animal's row on screen; 3 taps plus the typing open its
  record page.** One tap opens `Herd`; one tap puts the cursor in the search box; typing filters the
  list live; one more tap on the row opens the record. The counts are identical at 390 × 844 and
  1280 × 900. Typing is counted separately as keystrokes, not as taps.
- **Worst route first: by name.** `Bulk Rabbit 1500` is 16 keystrokes (including 2 spaces; 3 words),
  against 6 keystrokes (1 word) for the tag or tattoo (`R-1500`) and 10 keystrokes (1 word) for the
  registration number (`REG-B-1500`). All routes tie on taps.
- **Tag and tattoo are the same stored field (`animal.tattoo`), so this app has two identifier
  routes here, not three.** The only other keeper-visible identifier that finds the animal is the
  registration number. I searched both `R-1500` and lowercase `r-1500`; both found the same one
  animal (matching is case-insensitive).
- **How long it took by eye:** from a cold browser launch to the matching row on screen took
  **1.86–2.10 s** at both widths. That number includes the browser's start (0.46–0.60 s to the page
  title), 0.55 s of scripted settle waits, and the typed term. The search's own response was much
  faster: **first keystroke to row on screen 95–162 ms**, and **last keystroke to row on screen
  7–28 ms**. These are harness wall-clock measurements, not a human stopwatch.
- **Yes, the search has a plain no-result line at both widths.** Its exact words are
  `No rabbit records match this filter.` In the same card, below it, is one button:
  `Clear Search “zzz-no-such-rabbit”` (curly quotes). The line says "filter", not "search" or "no
  result".
- **Nothing pauses over half a second while the 2,000-animal search runs.** The list redraws in
  place on each keystroke: no spinner, no loading line, no blank list. Every run recorded 0 long
  tasks and 0 frame gaps over 500 ms; the widest frame gap seen was 16.8 ms. **The worst search I
  measured** was the 18-character no-match term `zzz-no-such-rabbit` at 1280 wide: **225.5 ms**
  from first keystroke to final list change (at 390 it was 202.2 ms). The worst route term was
  `Bulk Rabbit 1500` at 1280: **153.6 ms**. Both are well under half a second.

### The three routes, worst first, at both widths

A tap is one deliberate press (a click or a touch on one control). Typing is not counted as taps:
the search box is tapped once (one tap) and the term is typed; keystrokes are listed separately. A
cold open is a fresh browser launch on the seeded 2,000-animal workspace, landing at `/`
(`One Among 2000 — All Species`); no animal is on that screen.

| Route (worst first) | Width | Search term typed | Keystrokes | Right animal found? | Right result the first row? | By eye: cold launch → row on screen | By eye: first keystroke → row on screen | Cold open → row on screen | → record page |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1. By name (worst)** | 390 × 844 | `Bulk Rabbit 1500` | **16** (3 words) | Yes | Yes (only row) | **2.057 s** | **133 ms** | **2 taps + typing** | **3 taps + typing** |
| **1. By name (worst)** | 1280 × 900 | `Bulk Rabbit 1500` | **16** (3 words) | Yes | Yes (only row) | **2.095 s** | **162 ms** | **2 taps + typing** | **3 taps + typing** |
| **2. By tag** | 390 × 844 | `R-1500` | **6** (1 word) | Yes | Yes (only row) | 1.886 s | 104 ms | **2 taps + typing** | **3 taps + typing** |
| **2. By tag** | 1280 × 900 | `R-1500` | **6** (1 word) | Yes | Yes (only row) | 1.963 s | 144 ms | **2 taps + typing** | **3 taps + typing** |
| **3. By tattoo** (same stored field as tag) | 390 × 844 | `r-1500` | **6** (1 word) | Yes | Yes (only row) | 1.973 s | 130 ms | **2 taps + typing** | **3 taps + typing** |
| **3. By tattoo** (same stored field as tag) | 1280 × 900 | `r-1500` | **6** (1 word) | Yes | Yes (only row) | 1.863 s | 110 ms | **2 taps + typing** | **3 taps + typing** |
| *Extra: by registration number* | 390 × 844 | `REG-B-1500` | 10 (1 word) | Yes | Yes (only row) | 1.963 s | 114 ms | 2 taps + typing | 3 taps + typing |
| *Extra: by registration number* | 1280 × 900 | `REG-B-1500` | 10 (1 word) | Yes | Yes (only row) | 1.972 s | 95 ms | 2 taps + typing | 3 taps + typing |

**What "by eye" means here:** the "cold launch → row on screen" column is wall-clock time from
starting the browser to the matching row being visible, measured by the harness. It includes the
browser start (0.46–0.60 s), a 0.3 s pause after the page title, a 0.25 s pause after `Herd` opens,
a 0.15 s pause after tapping the search box, and the time to type the term. The "first keystroke →
row on screen" column is the search's own delay from the first key to the matching row visible.
No route felt slow: the row was there with the last keypress.

The 2 taps, in order, at both widths:

1. **Tap `Herd`.** At 390 it is the `Herd` button in the bottom bar (`Mobile Bottom Navigation`,
   78 × 55 px at y 789); at 1280 it is the `Herd` link in the top bar (`Primary Navigation`, 33 ×
   30 px at y 12.5). The Herd screen opens directly on Rabbit because this workspace holds one
   species, and lists the herd (`Active (2000)`).
2. **Tap the search box.** Its visible hint is `Name, ID, breed…`; its accessible name is
   `Search Rabbit by name, Ear Tattoo, breed, variety`; it has no visible label. At 390 the box is
   at y 280–322; at 1280 at y 240–282, on screen without scrolling.
3. **Type the term** (not a tap). The list filters live. The one row reads
   `Bulk Rabbit 1500 R-1500 Doe · New Zealand Standard · Active 8 lb 6 oz COI 0.0% · 0/14`, with
   `Select All Shown (1)` above and `Viewing 1–1 of 1` below. At 390 the row sits at y 456–557,
   above the bottom bar at y 789; at 1280 it sits at y 414–458. No scrolling is needed to see the
   search box or the row (`scrollY` stayed 0; the page did not scroll sideways).
4. **Tap the row** (one more tap, 3 in all) and that animal's record fills the Herd route (the URL
   stays `/herd/`). Its header reads `R-1500 · Rabbit · Active` and `Bulk Rabbit 1500`, with
   `Registration / GC REG-B-1500`, `Doe · New Zealand Standard`, `Weight 8 lb 6 oz`, and buttons
   `Pedigree Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`.

Screenshots for each route (cold open, Herd, focused search, result, record at both widths) are in
[`docs/agent/state/one-animal-among-2000-2026-12-16/`](../state/one-animal-among-2000-2026-12-16/):

- By tag: [390 result](../state/one-animal-among-2000-2026-12-16/390-01-result.png) ·
  [390 record](../state/one-animal-among-2000-2026-12-16/390-01-record.png) ·
  [1280 result](../state/one-animal-among-2000-2026-12-16/1280-01-result.png) ·
  [1280 record](../state/one-animal-among-2000-2026-12-16/1280-01-record.png)
- By name: [390 result](../state/one-animal-among-2000-2026-12-16/390-02-result.png) ·
  [390 record](../state/one-animal-among-2000-2026-12-16/390-02-record.png) ·
  [1280 result](../state/one-animal-among-2000-2026-12-16/1280-02-result.png) ·
  [1280 record](../state/one-animal-among-2000-2026-12-16/1280-02-record.png)
- By tattoo: [390 result](../state/one-animal-among-2000-2026-12-16/390-03-result.png) ·
  [390 record](../state/one-animal-among-2000-2026-12-16/390-03-record.png) ·
  [1280 result](../state/one-animal-among-2000-2026-12-16/1280-03-result.png) ·
  [1280 record](../state/one-animal-among-2000-2026-12-16/1280-03-record.png)
- Extra registration route: [390 result](../state/one-animal-among-2000-2026-12-16/390-04-result.png) ·
  [390 record](../state/one-animal-among-2000-2026-12-16/390-04-record.png) ·
  [1280 result](../state/one-animal-among-2000-2026-12-16/1280-04-result.png) ·
  [1280 record](../state/one-animal-among-2000-2026-12-16/1280-04-record.png)

### The no-result search

Typed `zzz-no-such-rabbit` (1 word / 18 keystrokes) at both widths. The list card replaces the rows
and says exactly:

> No rabbit records match this filter.

and beneath it is one button:

> Clear Search “zzz-no-such-rabbit”

The `Viewing …` footer and the rows are gone; `Active (2000)` stays; the search box keeps the text
and shows its X (`Clear herd search`). The same sentence is used when a chip filter empties the
list, and `Clear Search` clears only the text. First keystroke to the no-result card was 202.2 ms at
390 and 225.5 ms at 1280. Screenshots:
[390 no result](../state/one-animal-among-2000-2026-12-16/390-10-no-result.png) ·
[1280 no result](../state/one-animal-among-2000-2026-12-16/1280-10-no-result.png).

### What a keeper sees while the search runs

No spinner, no loading line, no blank list and no dialog. Every keystroke redraws the list in place
and moves the footer count:

- Before typing: `Viewing 1–13 of 2000` at 390, `Viewing 1–18 of 2000` at 1280.
- After `b`: `Viewing 1–16 of 2000` at 390, `Viewing 1–17 of 2000` at 1280.
- After `Bulk Rabbit 15`: `Viewing 1–13 of 111` at 390, `Viewing 1–18 of 111` at 1280.
- On `1500` or a full unique term: `Viewing 1–1 of 1` at both widths.
- On `zzz-no-such-rabbit`: no footer, and the card sentence above.

**No pause over half a second.** Across all 8 route searches and all 16 extra searches (no-result
plus the sweep at both widths): **0 long tasks, 0 frame gaps over 500 ms**. The widest frame gap was
16.8 ms. **Worst case named:** the 18-keystroke no-match term at 1280, **225.5 ms** from first
keystroke to final list change (worst single keystroke 16.1 ms). The worst route search was
`Bulk Rabbit 1500` at 1280, **153.6 ms** (worst single keystroke 16.3 ms). At 390 the worst route
search was `Bulk Rabbit 1500`, **123.6 ms**.

| Sweep term | Width | Rows after | Footer / state | First keystroke → last list change |
| --- | --- | --- | --- | --- |
| `b` | 390 | 16 | `Viewing 1–16 of 2000` | 18.6 ms |
| `b` | 1280 | 17 | `Viewing 1–17 of 2000` | 8.2 ms |
| `R-15` | 390 | 13 | `Viewing 1–13 of 100` | 74.8 ms |
| `R-15` | 1280 | 18 | `Viewing 1–18 of 100` | 33.2 ms |
| `1500` | 390 | 1 | `Viewing 1–1 of 1` | 63.2 ms |
| `1500` | 1280 | 1 | `Viewing 1–1 of 1` | 80.2 ms |
| `Bulk Rabbit 15` | 390 | 13 | `Viewing 1–13 of 111` | 108.3 ms |
| `Bulk Rabbit 15` | 1280 | 18 | `Viewing 1–18 of 111` | 141.3 ms |
| `Bulk Rabbit 1500` | 390 | 1 | `Viewing 1–1 of 1` | 150.5 ms |
| `Bulk Rabbit 1500` | 1280 | 1 | `Viewing 1–1 of 1` | 129.1 ms |
| `R-1500` | 390 | 1 | `Viewing 1–1 of 1` | 77.8 ms |
| `R-1500` | 1280 | 1 | `Viewing 1–1 of 1` | 82.3 ms |
| `REG-B-1500` | 390 | 1 | `Viewing 1–1 of 1` | 115.4 ms |
| `REG-B-1500` | 1280 | 1 | `Viewing 1–1 of 1` | 65.6 ms |
| `zzz-no-such-rabbit` | 390 | 0 | `No rabbit records match this filter.` | 202.2 ms |
| `zzz-no-such-rabbit` | 1280 | 0 | `No rabbit records match this filter.` | **225.5 ms** |

Screenshots:
[390 after `b`](../state/one-animal-among-2000-2026-12-16/390-11-search-b-all-2000.png) ·
[1280 after `b`](../state/one-animal-among-2000-2026-12-16/1280-11-search-b-all-2000.png) ·
[390 after `Bulk Rabbit 15`](../state/one-animal-among-2000-2026-12-16/390-12-search-bulk-rabbit-15.png) ·
[1280 after `Bulk Rabbit 15`](../state/one-animal-among-2000-2026-12-16/1280-12-search-bulk-rabbit-15.png).

### What failed, and open rows (nothing fixed here)

**No route failed.** Every route found the right animal at both widths, the right animal was the
first row every time, and no search paused over half a second. Console errors and page errors: 0 on
every run. Three keeper-facing observations stand and are left for Kim:

1. **Open — no separate ear-tag field; "by tag" and "by tattoo" are one route.** The one stored
   identifier is `animal.tattoo`. The keeper meets it as `Ear Tattoo / Tag ID` (add/edit form),
   `Sort: Ear Tattoo / ID` (Herd sort), `Ear Tattoo` (the search's accessible name) and `Tattoo / ID`
   (print/export). Recorded as pair 5 in
   [`ONE_THING_TWO_NAMES_2026-12-15.md`](./ONE_THING_TWO_NAMES_2026-12-15.md). Left as found.
2. **Open — the search hint and accessible name omit a field the search matches.** The hint says
   `Name, ID, breed…` and the accessible name says `Search Rabbit by name, Ear Tattoo, breed,
   variety`; neither names the registration number, yet `REG-B-1500` finds the animal. The search
   box also has no visible label. Register row `decision-herd-search-copy`; left as found.
3. **Open — the no-match sentence says "filter", not "search", and `Clear Search` clears text
   only.** `No rabbit records match this filter.` appears for a search miss and for a chip-empty
   list; a pressed chip can keep the list empty after `Clear Search`. Register row
   `decision-herd-search-copy`; left as found.

### How the 2,000-animal herd was made

- The repo's existing dev seed (`docs/agent/memory-map/seed.mjs` with `seed-backup.ts`) builds a
  **427-animal** herd (300 Active). The Storage Stress presets are **300 / 1,500 / 5,000 /
  20,000** animals, and the Admin page that holds them is hidden on the keeper build. Neither is
  exactly 2,000.
- `scratch/bulk-3000.csv` is the tracked fixture with **3,000** Rabbit rows. I took its **first
  2,000 data rows** into a scratch CSV in `/tmp`, read that through the app's own
  `UniversalPedigreeImporter.parse`, wrote it with `exportWorkspaceBackupJson` (the same path as
  `docs/agent/memory-map/seed-backup.ts`), then wrote the 1,493,434-byte backup into the app's own
  fallback record `pedigree_local_db → sqlite_files → pedigree_fallback_json` with scripts blocked,
  as `docs/agent/memory-map/seed.mjs` does, and let the keeper build boot and build its own SQLite
  image. **No new fixture was added.**
- Result: one species (Rabbit), workspace name `One Among 2000`, **2,000 Active** animals, Herd
  showing `Active (2000)` at both widths.
- The chosen animal is row 1500 of that slice: name `Bulk Rabbit 1500`, tattoo / ear tag `R-1500`,
  registration `REG-B-1500`, cage `Hutch A-21`, Doe, New Zealand Standard, Active, `8 lb 6 oz`,
  breeder `Bulk Importer`. Its internal record id was not used by any route.

### What was not measured

- A real phone, touch scrolling, the on-screen keyboard or a phone CPU: this is headless Chromium
  159 on a shared Linux host, unthrottled.
- Other species, hidden modules, or a herd larger than 2,000.
- Backspacing, pasting or clearing timings; voice input; screen reader output.
- A human with a stopwatch: the "by eye" numbers are harness wall-clock measurements of the row
  being visible on screen.

## PART 2 — FOR AI / DEVELOPERS

### Build walked

| Item | Value |
| --- | --- |
| Base | Fresh `origin/main` at `10664298f0367e1d92480b1fcd16d07f74de29af` (`10664298f`), fetched 2026-12-16 |
| Branch | `job-22-one-among-2000` |
| Build | `npm run build` (keeper, base `/`, `dev: false`); exit 0 |
| `dist/build.json` | `entry: assets/index-B49vioCb.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T07:09:12.602Z`, `commit: 10664298`, `dev: false` |
| Entry hash | `node scripts/check-bundle-hash.mjs` → `entry assets/index-B49vioCb.js sha256 5a1efdd386ad` |
| Service worker | precache 128 entries, 4388.43 KiB |
| Server | `npx vite preview --port 3199 --strictPort --host 127.0.0.1` serving `dist/`; HTTP 200 |
| Browser | Playwright 1.65.2 headless Chromium `159.0.8154.6`, rootless libs from `scripts/setup-browser-libs.sh`; persistent profiles `/tmp/bo-profile-390` and `/tmp/bo-profile-1280`; 390 × 844 with `isMobile`/`hasTouch`, 1280 × 900 without; `serviceWorkers: 'block'`; fresh browser launch per route and per extra run |
| Errors | Console and page errors: 0 in every route and extra run |

### Seed details

Scratch script `/tmp/bo-one2000` + `.scratch` (removed before landing; not committed):

- Read `scratch/bulk-3000.csv`; kept header + first 2,000 data rows; wrote
  `/tmp/bo-one2000/herd-2000.csv`.
- `buildFullPredefinedSampleSnapshot()` as the empty base; `speciesProfiles` filtered to the one
  Rabbit profile (`species-rabbit`); `settings.workspaceName = 'One Among 2000'` and
  `workspaceNameOnboarded = true`; all other collections emptied, same shape as
  `docs/agent/memory-map/seed-backup.ts`.
- `UniversalPedigreeImporter.parse([{ fileName: 'herd-2000.csv', bytes }], emptyBase,
  { fallbackSpeciesName: 'Rabbit' })` → 2,000 animals, all Active; target row
  `{ id: 'univ-rabbit-1r9j4vu', name: 'Bulk Rabbit 1500', tattoo: 'R-1500', registrationNumber:
  'REG-B-1500', cageLocation: 'Hutch A-21', breed: 'New Zealand', variety: 'Standard', sex:
  'Female', status: 'Active' }`.
- `exportWorkspaceBackupJson(snapshot)` → 1,493,434 bytes. Written into IndexedDB
  `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` with all scripts aborted on `/`;
  then the app loaded normally, waited 12 s, and the keeper build built its own SQLite store. The
  seeder checked `/herd/` reads `Active (2000)` with no `Select Livestock Herd` picker.
- Verified target row 1500 in the seeder printed above; the 2,000-animal slice is deterministic.

### Walk method

- Locate `Herd` among visible `a, button` with exact trimmed text `Herd`; click once; wait for
  `/Viewing 1–\d+ of 2000/` in `main`.
- Click the single visible `input[aria-label^="Search Rabbit by"]`; type the term with
  `page.keyboard.type(term, { delay: 0 })`; wait for the row button named `/Bulk Rabbit 1500/`
  inside `[role="region"][aria-label$="herd list"]` to be visible; read the region and input state.
- Click that row; wait for `/Registration \/ GC/` in `main`; read the record view.
- Extra run: same, type `zzz-no-such-rabbit`, wait for the no-match sentence; then sweep `b`,
  `R-15`, `1500`, `Bulk Rabbit 15`, `Bulk Rabbit 1500`, `R-1500`, `REG-B-1500`, clearing with
  `Control+A`, `Backspace` between terms.
- Every route/extra run uses a fresh `chromium.launchPersistentContext` on the seeded profile.
- Screenshots are written directly to `docs/agent/state/one-animal-among-2000-2026-12-16/` by the
  driver (46 PNGs: 4 routes × 5 steps × 2 widths = 40, plus 3 extra × 2 widths = 6).

### Probe and timing method

Before typing, the driver installs on the page: an `input` listener on the search box that records
`performance.now()` per input event; a `MutationObserver` on `main` recording mutation timestamps; a
`requestAnimationFrame` loop recording frame timestamps; and a `PerformanceObserver` for
`longtask`. After typing, it waits for the row to be visible, waits 650 ms, then stops the probe and
computes first input → first/last mutation, last input → next frame, worst per-character input →
next frame, widest frame gap, gaps over 500 ms, and long-task counts. Node wall-clock times are
recorded around browser launch, page title, Herd tap, typing (`Date.now()`), and row/record
visibility; the "by eye" cold-launch → row numbers include the deliberate waits noted in PART 1.

### Route timings and state

| Route | Term | Width | Cold launch → title (ms) | Herd tap → list ready (ms) | Typed wall (ms) | First key → row visible (ms) | Last key → row visible (ms) | Launch → row visible (ms) | First input → last mutation (ms) | Worst char → next frame (ms) | Widest frame gap (ms) | Row rect top–bottom (px) | Search top (px) | Record open (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| By name (worst) | `Bulk Rabbit 1500` | 390 | 571 | 399 | 124 | 133 | 9 | 2057 | 123.6 | 15.8 | 16.8 | 456–557 | 280 | 99 |
| By name (worst) | `Bulk Rabbit 1500` | 1280 | 595 | 385 | 153 | 162 | 9 | 2095 | 153.6 | 16.3 | 16.8 | 414–458 | 240 | 88 |
| By tag | `R-1500` | 390 | 522 | 379 | 89 | 104 | 15 | 1886 | 92.1 | 13.6 | 16.8 | 456–557 | 280 | 64 |
| By tag | `R-1500` | 1280 | 455 | 404 | 129 | 144 | 15 | 1963 | 121.7 | 14.8 | 16.8 | 414–458 | 240 | 58 |
| By tattoo | `r-1500` | 390 | 541 | 369 | 102 | 130 | 28 | 1973 | 103.6 | 11.7 | 16.8 | 456–557 | 280 | 90 |
| By tattoo | `r-1500` | 1280 | 468 | 363 | 103 | 110 | 7 | 1863 | 109.8 | 7.9 | 16.7 | 414–458 | 240 | 56 |
| Registration | `REG-B-1500` | 390 | 520 | 428 | 106 | 114 | 8 | 1963 | 110.6 | 10.3 | 16.8 | 456–557 | 280 | 82 |
| Registration | `REG-B-1500` | 1280 | 566 | 366 | 88 | 95 | 7 | 1972 | 99.7 | 13.2 | 16.8 | 414–458 | 240 | 64 |

All route runs: 1 row after typing (`Bulk Rabbit 1500` `R-1500`, `Doe · New Zealand Standard ·
Active`, `8 lb 6 oz`, `COI 0.0% · 0/14`), footer `Viewing 1–1 of 1`, `firstRowIsTarget = true`,
`firstRowVisible = true`, search input visible, `scrollY = 0`, `scrollWidth = innerWidth`,
`recordOpen` measured to the record DOM text containing `Registration / GC`; the record view
contains `R-1500`, `Bulk Rabbit 1500`, `REG-B-1500` and an `Edit` button. Every run: 0 long tasks,
0 gaps over 500 ms, 0 console/page errors. `inputEvents` equalled the keystroke count in every run
(6 / 16 / 6 / 10).

### Sweep timings

| Term | Width | Keystrokes | First input → last mutation (ms) | Worst char → next frame (ms) | Widest frame gap (ms) | Gaps > 500 ms | Long tasks | Rows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `zzz-no-such-rabbit` | 390 | 18 | 202.2 | 16.3 | 16.8 | 0 | 0 | 0 |
| `zzz-no-such-rabbit` | 1280 | 18 | 225.5 | 16.1 | 16.8 | 0 | 0 | 0 |
| `b` | 390 | 1 | 18.6 | 13.2 | 16.8 | 0 | 0 | 16 |
| `b` | 1280 | 1 | 8.2 | 3.4 | 16.8 | 0 | 0 | 17 |
| `R-15` | 390 | 4 | 74.8 | 10.0 | 16.8 | 0 | 0 | 13 |
| `R-15` | 1280 | 4 | 33.2 | 10.8 | 16.8 | 0 | 0 | 18 |
| `1500` | 390 | 4 | 63.2 | 9.0 | 16.8 | 0 | 0 | 1 |
| `1500` | 1280 | 4 | 80.2 | 9.0 | 16.8 | 0 | 0 | 1 |
| `Bulk Rabbit 15` | 390 | 14 | 108.3 | 13.7 | 16.8 | 0 | 0 | 13 |
| `Bulk Rabbit 15` | 1280 | 14 | 141.3 | 16.7 | 16.8 | 0 | 0 | 18 |
| `Bulk Rabbit 1500` | 390 | 16 | 150.5 | 15.4 | 16.8 | 0 | 0 | 1 |
| `Bulk Rabbit 1500` | 1280 | 16 | 129.1 | 16.2 | 16.8 | 0 | 0 | 1 |
| `R-1500` | 390 | 6 | 77.8 | 12.0 | 16.8 | 0 | 0 | 1 |
| `R-1500` | 1280 | 6 | 82.3 | 16.1 | 16.7 | 0 | 0 | 1 |
| `REG-B-1500` | 390 | 10 | 115.4 | 13.0 | 16.8 | 0 | 0 | 1 |
| `REG-B-1500` | 1280 | 10 | 65.6 | 16.4 | 16.8 | 0 | 0 | 1 |

No `longtask` entry of any duration was reported in any route or extra search.

### Exact keeper-facing words observed

- Cold open: document title `All Species — The Free Pedigree Project`; `#page-title`
  `One Among 2000 — All Species`.
- Herd toolbar: `Species:` `Rabbit`; search placeholder `Name, ID, breed…`; aria-label
  `Search Rabbit by name, Ear Tattoo, breed, variety`; `Active (2000)`, `All`, `Adults (2000)`;
  `Sort: Default Order`; `Herd view: All breeds together`; `Bench`; `Add Rabbit`;
  `Select All Shown (2000)`. At 390 the row header says `Tap a row to open`; at 1280 it says
  `Tap any animal row to open its full page`. Before typing: `Viewing 1–13 of 2000` (390) /
  `Viewing 1–18 of 2000` (1280).
- Result row: `Bulk Rabbit 1500` `R-1500`, `Doe · New Zealand Standard · Active`,
  `8 lb 6 oz`, `COI 0.0% · 0/14`; `Select All Shown (1)`; `Viewing 1–1 of 1`.
- Record view: `R-1500 · Rabbit · Active`, `Bulk Rabbit 1500`, `Doe · New Zealand Standard · DOB
  Jan 16, 2024`, `Breeder: Bulk Importer · Owner: Not recorded`, `Weight 8 lb 6 oz`,
  `Wright COI 0.00% (Outcross)`, `Registration / GC REG-B-1500`, `Show Legs / GC 0`, `Pedigree
  Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`, `Back`, `Move to Archived`, `Move Species`.
- No result: `No rabbit records match this filter.` and `Clear Search “zzz-no-such-rabbit”`.
- Source anchors: the matcher is `filterAndSortHerdAnimals` in
  `src/components/herd/herdSelectors.ts` (matches `name`, `id`, `tattoo`, `registrationNumber`,
  `grandChampionNumber`, `breed`, `variety`, and `cageLocation` when `cages` is enabled); the
  empty-state copy is in `src/components/herd/HerdListCard.tsx`; the search input is in
  `src/components/HerdScreen.tsx`; identifier labels are in `src/domain/models/helpers.ts`
  (`getSpeciesIdentifierLabels`: `Ear Tattoo / Tag ID`, `Ear Tattoo / ID`); open rows are
  `decision-herd-search-copy` in `src/domain/humanAttentionRegister.ts` and pair 5 in
  `ONE_THING_TWO_NAMES_2026-12-15.md`.

### Screenshots

Under [`docs/agent/state/one-animal-among-2000-2026-12-16/`](../state/one-animal-among-2000-2026-12-16/),
46 files, regenerated on this build:

- Routes 01–04 (01 tag, 02 name, 03 tattoo, 04 registration):
  `{390,1280}-0N-{cold-open,herd,search-focused,result,record}.png`.
- Extra: `{390,1280}-10-no-result.png`, `{390,1280}-11-search-b-all-2000.png`,
  `{390,1280}-12-search-bulk-rabbit-15.png`.

### Checks and landing

This is a docs-and-screenshots change only: no file under `src/`, no gate, ceiling, count or
keeper-facing word changed. On the branch tip:

- `npm run audit:docs -- --check` → PASS (0 findings; 4144 files scanned, 69 READMEs).
- `npm run verify:gates` → PASS (every gate in the static half is green; the coverage floor was
  not run by this command).

**Not landed: `origin/main` is red at `10664298f`.** Its `Test, Typecheck & Build` check failed at
step 54, `Verify every screen reflows at 400% and 200% zoom` (run 49712005183, job 153138113496);
the other main checks passed. Per the job rule, the commits stay on branch
`job-22-one-among-2000` (findings commit `b3692d3b2`, wire commit `9526b22f8`) and no Merge Train
landing was made. The wire entry signed `bo` records the same.
