SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One record among thousands: every search and filter route on the Herd screen

Build walked: production keeper build **2d24966b / index-CvWisp5l.js**, `builtAt`
`2026-12-29T11:36:53.321Z` (`dist/build.json`, `dev false`). The stamp applies to every
exact word quoted below.

## PART 1 — FOR HUMANS

I loaded the biggest sample herd the app offers: Getting Started with all 11 species
selected (`11 of 11 selected. At least one species is required.`) and
`Explore with a sample herd` (`3,440 sample animals · 3,810 sample records across 11 species.`),
then `Finish setup`; Home showed `Sample herd added.` and `Species 11`.

One record was chosen and found from the Herd screen by each route below:
**Suncrest Maverick**, ear/ID **DOG-103**, a Sample Male Golden Retriever,
`Male · Golden Retriever — Dark Golden · Active`, `2y 10m`, `65 lb 11 oz`, opened as
`DOG-103 · Dog · Active`. The Dog herd holds 324 animals: `Active (12)` and
`Archived (312)` (`Active hides 312 archived.`). The Herd screen opens on Rabbit
(293 animals: `Active (11)` and `Archived (282)`), so rows 1–2 and 7–15 assume the
Species choice in row 6; rows 3–5 work straight from the Rabbit screen.

Counting: one tap = one tap or click on a button, row or chip; one keystroke = one typed
character, Enter or `/`; one native dropdown choice = 2 taps (open, choose). The count runs
from the Herd screen to the animal record open.

1. **Herd search box — name.** Typed `Suncrest Maverick` with Dog selected. **2 taps +
   16 keystrokes** (tap the box, type, tap the `Suncrest Maverick` row). Found: **yes** —
   list showed `Select All Shown (1)` and `1 animal`, row `Suncrest Maverick` / `DOG-103`,
   opened `DOG-103 · Dog · Active`. From the Herd screen as it opens on Rabbit, the same
   words give `No rabbit animals match this filter. Change the search, or clear it to see
   all your rabbits.` and `Clear Search “Suncrest Maverick”`; the box covers only the
   selected species. **Fixed 2026-12-29 on 695c35a9 / index-DFxU0M7e.js:** the search
   no-match line keeps every old word and adds `This search looks at dogs only, and Quick
   jump search searches every species.` (shown on the Dog herd with `Zephyr Blue` at
   390 × 844: `No dog animals match this filter. Change the search, or clear it to see all
   your dogs. This search looks at dogs only, and Quick jump search searches every
   species.`); the `Clear Search “…”` button is unchanged.

2. **Herd search box — ear number.** Typed `DOG-103` with Dog selected. **2 taps +
   7 keystrokes**. Found: **yes** — `Select All Shown (1)`, opened the same record. The
   box's placeholder on Dog is `Name, ID, reg, breed…`; quick jump calls DOG-103
   `Ear #DOG-103`.

3. **Quick jump — name, from the default Rabbit screen.** Tapped `Quick jump search`,
   typed `Suncrest Maverick`, pressed Enter. **1 tap + 17 keystrokes**. Found: **yes** —
   dialog `Search animals, tasks, and screens`, `1 result shown`, `Suncrest Maverick`,
   `Sample`, `Switch to Dog`, `Dog · Active · Ear #DOG-103 · Sample`, footer `1 match`;
   Enter opened `DOG-103 · Dog · Active` and switched the herd to Dog.

4. **Quick jump — ear number, from the default Rabbit screen.** `Quick jump search`,
   `DOG-103`, Enter. **1 tap + 8 keystrokes**. Found: **yes** — `1 result shown`,
   `Suncrest Maverick`, `Sample`, `Switch to Dog`, `Dog · Active · Ear #DOG-103 · Sample`;
   opened the same record and switched to Dog.

5. **Quick jump — keyboard shortcut `/`.** From the Herd screen pressed `/`, typed
   `Suncrest Maverick`, pressed Enter. **0 taps + 18 keystrokes**. Found: **yes** — same
   dialog, `1 result shown`, `Suncrest Maverick`, `Dog · Active · Ear #DOG-103 · Sample`
   (no `Switch to Dog` because the herd was already on Dog); opened the same record. The
   `Keyboard Shortcuts & Navigation` dialog lists `Quick-Jump Finder` as `/ or Ctrl+K`;
   `/` was walked.

6. **Species selector.** From the Herd screen on Rabbit, chose `Dog` in the Species list
   and tapped the `Suncrest Maverick` row. **3 taps**. Found: **yes** — list
   `Select All Shown (12)`, row `Suncrest Maverick` / `DOG-103` / `Sample` /
   `Male · Golden Retriever — Dark Golden · Active`; opened `DOG-103 · Dog · Active`.
   `All Species — choose another…` leaves Herd for the All Species Home screen, not a
   record list.

7. **Herd Status.** Dog selected. `Archived (312)` showed `Select All Shown (312)` and no
   `Suncrest Maverick` row; `Active (12)` showed `Select All Shown (12)` with
   `Suncrest Maverick` first. **3 taps** (2 to choose, 1 for the row). Found: **yes** —
   Active is the default; Archived correctly excludes this Active record.

8. **Sex.** Dog selected, chose `Males (6)`, tapped the row. **3 taps**. Found: **yes** —
   `Select All Shown (6)`, `Suncrest Maverick` first.

9. **Age.** Dog selected, chose `Adults (8)`, tapped the row. **3 taps**. Found: **yes** —
   `Select All Shown (8)`, `Suncrest Maverick` first. The choices read `All ages`,
   `Adults (8)`, `Juniors (4)`, `Kits (0)`.

10. **Saved view.** On Dog, typed `Suncrest Maverick`, tapped `Save View`, typed the view
    name `Maverick`, ticked `Include search text ("Suncrest Maverick")` (unchecked by
    default), tapped `Save`: **3 taps + 24 keystrokes** to create it. From the clear Dog
    herd, tapped the `Maverick` chip next to `Save View` and the row: **2 taps**. Found:
    **yes** — the chip set the search box to `Suncrest Maverick`, list
    `Select All Shown (1)`, row opened. The view is per species: on Rabbit no `Maverick`
    chip is shown. A view saved without ticking `Include search text` kept only the other
    filters and still showed all 12 Active Dogs.

11. **Filter chip — `Sample only`.** Dog selected, tapped `Sample only (12)`, tapped the
    row. **2 taps**. Found: **yes** — `Select All Shown (12)`; the record is marked
    `Sample`.

12. **Filter chip — `No Photo Yet`.** Dog selected, tapped `No Photo Yet (11)`, tapped
    the row. **2 taps**. Found: **yes** — `Select All Shown (11)`, `Suncrest Maverick`
    first; the record is in the no-photo set.

13. **Breed view — `Golden Retriever`.** Dog selected, chose
    `Herd view: One breed at a time`, tapped `All breeds (12)`, chose
    `Golden Retriever (6)`, tapped the row. **5 taps**. Found: **yes** —
    `Select All Shown (6)`, chip `Golden Retriever (6)`, screen note
    `Not a herd boundary: every animal stays in this Dog herd.`; record first.

14. **Sort — `Sort: Name (A–Z)`.** Dog selected, chose `Sort: Name (A–Z)`, tapped the
    row. **3 taps**. Found: **yes**, but order only: `Select All Shown (12)` stayed
    12 rows and `Suncrest Maverick` was first (S before T). Sort does not search or
    filter.

15. **Browse the list — no search or filter.** Dog selected; `Select All Shown (12)`;
    `Suncrest Maverick` is the first row in the default order; **1 tap**. Found: **yes** —
    baseline only; from the default Rabbit Herd screen the record is not visible without
    choosing Dog.

### No-result case

Searched `Zephyr Blue`, a name not in the herd, on the Dog herd: the screen says
`No dog animals match this filter. Change the search, or clear it to see all your dogs.`
and shows `Clear Search “Zephyr Blue”`. It plainly says nothing matched: **yes**. On the
Rabbit herd the same search says `No rabbit animals match this filter. Change the search,
or clear it to see all your rabbits.`

Quick jump with `Zephyr Blue` says `No matches for 'Zephyr Blue'. Try an ear #, name, or
screen.` It plainly says nothing matched: **yes**. With no matches it shows no result
count; with matches it shows `1 result shown` or `25 results shown`.

### Count

- Numbered rows: **15**.
- Rows that found `Suncrest Maverick`: **15**.
- Rows that failed: **0**.
- From the Herd screen as it first opens on Rabbit, only Quick jump (rows 3–5) reaches
  the record without first choosing the species; the Species choice (row 6) opens rows
  1–2 and 7–15.
- Row 1 got one wording fix on 2026-12-29 (`695c35a9 / index-DFxU0M7e.js`), noted
  beside row 1.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production keeper build: `origin/main` was `2d24966b8` at fetch, `npm run build` gave
  `dist/build.json` entry `assets/index-CvWisp5l.js`, commit `2d24966b`, `builtAt`
  `2026-12-29T11:36:53.321Z`, `dev false`. Served with
  `npx vite preview --host 0.0.0.0 --port 3006 --strictPort` and the chat preview host.
- Fresh workspace in the chat browser: `Start Over with an Empty App` →
  `Confirm Start Over Empty` → Continue with farm `My Workspace`; Getting Started step 2
  ticked all 11 species (`11 of 11 selected. At least one species is required.`); step 3
  kept `Explore with a sample herd` and pressed `Finish setup`; Home showed
  `Sample herd added.` and `Species 11`. Then `/herd/`.
- Herd counts after the sample load: Rabbit `Active (11)`, `Archived (282)`,
  `Active hides 282 archived.` (293 total); Dog `Active (12)`, `Archived (312)`,
  `Active hides 312 archived.` (324 total). Getting Started step 3 stated the sample
  size: `3,440 sample animals · 3,810 sample records across 11 species.`
- Record walked: `Suncrest Maverick`, `DOG-103`, row `Male · Golden Retriever — Dark
  Golden · Active`, `2y 10m`, `65 lb 11 oz`; opened panel `DOG-103 · Dog · Active`,
  `Suncrest Maverick`, `Male · Golden Retriever — Dark Golden · Birth Date Feb 27, 2024`,
  `Breeder: Timberline Goldens · Owner: My Workspace`.
- Browser: the Herd screen, list, quick jump and no-result reads were taken at
  `innerWidth` 390 × 844; some later filter-control reads were at the browser's default
  1024 px. Width is not a variable in this job; no overflow or layout claims are made.
- Only browser state changed (one local workspace with the sample herd, plus the saved
  view `Maverick`; an earlier duplicate `Maverick` view was deleted through the `Delete`
  confirmation). No app code, tests, config, launch or deploy files were changed.

### Source anchors

- Getting Started sample option and estimates: `src/components/GettingStartedScreen.tsx`.
- Herd screen, list and animal profile panel: `src/components/HerdScreen.tsx`,
  `src/components/herd/herdScreenView/HerdFilterBar.tsx`,
  `src/components/herd/herdSelectors.ts`, `src/components/herd/HerdListCard.tsx`.
- Quick jump dialog and its `/` / `Ctrl+K` shortcut: `src/components/QuickJumpDialog.tsx`.
- Index row: `docs/README.md`; live-docs line: `docs/agent/LIVE_DOCS.txt`.

### Limits

- One record only (`Suncrest Maverick`, DOG-103, an Active Adult Male Dog). Archived
  records, other species and other records were not walked.
- One build walked (`2d24966b`). `origin/main` had moved to `5ab39fd4e` by the end of the
  walk, including `fix(herd): read row details and ear numbers to screen readers` on
  `src/components/herd/HerdListCard.tsx` and related herd files; that newer commit was
  not built or re-walked here.
- Routes are the controls visible on the Herd screen, plus Quick jump and its shortcut.
  Dashboard, Tasks, Bench, Memo Pad, Settings and Developer searches were not walked.
- No screenshots and no new automated test, per the job.
