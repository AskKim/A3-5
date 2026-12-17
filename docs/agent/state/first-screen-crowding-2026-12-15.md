SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# First-screen crowding: C1 and C8 — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/first-screen-crowding-2026-12-15`
**Base:** `origin/main` at `fbad26270`, fetched fresh 2026-12-15; fresh main moved to
`19fa886ad` while this branch was open and was merged in `97a1155a9`, then fresh main
`15ddf3ece` (docs and a `herdRegistry` test only, no layout change) was merged in `64bf8dbf5`
**Rows taken:** C1 and C8 in [`audits/AUDIT_SWEEP_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/AUDIT_SWEEP_2026-12-14.md)

## PART 1 — FOR HUMANS

### Before, measured on the live preview build

The live preview at `https://askkim.github.io/A3-5/` served `assets/index-Bfev9FVs.js` (the
21:01 UTC build from `8de7475e`). Headless Chromium 159 was opened at 390 × 844 with a fresh
workspace (Rabbit, empty start), one real rabbit added through the UI:

- Name `Willow`, Doe, breed `New Zealand`, variety `Red`, DOB 2025-03-01, weight 10.5 lb.
- Reload `/herd/` so no toast remains. The backup reminder is showing (no export yet).

Screenshots: [`390x844-before-herd.png`](first-screen-crowding-2026-12-15/390x844-before-herd.png)
and [`390x844-before-profile.png`](first-screen-crowding-2026-12-15/390x844-before-profile.png).

#### C1 — herd screen before, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 252 | 48 | 300 |
| Search field | 320 | 42 | 362 |
| Herd status select, sex/age selects and filter chips | 366 | 74 | 440 |
| Sort, breed view, Bench and Add Rabbit row | 444 | 134 | 578 |
| List card top | 582 | — | — |
| Select-all list header | 583 | 51 | 634 |
| **First animal row wrapper** | **634** | **109** | **743** |
| Phone bottom bar | 788 | 56 | 844 |

The first row was visible already on the preview tip: 45 px of gap above the bottom bar
(`788 − 743`). It holds one rabbit and no archived hint ("Active hides N retired." is absent
because there are no retired records).

#### C8 — animal record before, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 252 | 48 | 300 |
| Top actions row: Back (y 320–364), Move to Archived / Move Species (y 376–416) | 320 | 96 | 416 |
| Record card top (padding `p-6`) | 432 | — | — |
| Name card header: identity + Pedigree Tree / .HTM / PDF / Birth Cert / Edit actions | 457 | 231 | 688 |
| Core facts grid | 712 | 247 | 959 |
| Weight label | 712 | 16 | 728 |
| Wright COI label | 712 | 16 | 728 |
| Inbreeding explanation line inside COI cell | 781 | 88 | 869 |
| Registration / GC label | 885 | 16 | 901 |
| Show Legs / GC label | 885 | 16 | 901 |
| Phone bottom bar | 788 | 56 | 844 |

The bottom bar cut the facts: the inbreeding explanation started at 781 but the bar starts at
788 (81 px of 88 px under the bar), and Registration / GC and Show Legs / GC started at 885,
wholly below the bar. Weight itself was readable at 712–750; “the other core facts” were not.
Facts bottom 959 was 171 px under the bar top 788.

### What changed, in the keeper's terms

**Herd screen — the first animal is high on the phone.** The backup banner stays where it is,
because a keeper who has not exported yet needs that reminder every visit. Below it the species
picker gets a tighter phone-only border fit, the gaps between search, filters and the list are a
little smaller, and the list header's helper text says `Tap a row to open` on a phone instead of
wrapping the longer desktop sentence. Fresh main also landed its own `HERD-FIRST-ROW-FAR-1`
order while this branch was open: on a phone the list now comes before the sort and herd-view row
(which sit below the list, still above the bottom bar), and the species card tucks up one
negative margin. We kept that order and layered this branch's phone spacing on top. Every control
is still present, one press or one scroll away, and the first row has **281 px** of clear space
above the bottom bar.

**Animal record — core facts come before the print and edit row on the phone.** The identity card
(name, sex, breed, DOB, breeder, owner) still comes first. Next come all the core facts — Weight,
COI and its completeness, Registration / GC, Show Legs / GC, and the full inbreeding explanation —
now full width below the four facts instead of squeezed into the narrow COI column. The record's
action buttons (Pedigree Tree, .HTM / PDF, Birth Cert, Edit) move below the facts on a phone, and
Back / Move to Archived / Move Species share one 44 px row (fresh main's shared top row, kept with
a 4 px gap so all three fit at 390). Nothing is hidden behind a menu: every control and fact is
still present and one press away, and on a standard record all of them fit above the bottom bar
too. On desktop the identity sits left, actions right, and the four facts sit in one row below, as
before.

### After, measured at 390 × 844 on the merged tree

Headless Chromium 159 on the final local production build (`dist/` served through the preview),
same fresh workspace and same real rabbit:

- Name `Willow`, Doe, breed `New Zealand`, variety `Red`, DOB 2025-03-01, weight 10.5 lb.
- Reload `/herd/` so no toast remains; backup reminder showing.

Screenshots: [`390x844-after-herd.png`](first-screen-crowding-2026-12-15/390x844-after-herd.png)
and [`390x844-after-profile.png`](first-screen-crowding-2026-12-15/390x844-after-profile.png).

#### C1 — herd screen after, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 234 | 44 | 278 |
| Search field | 280 | 42 | 322 |
| Herd status select, sex/age selects and filter chips | 324 | 46 | 370 |
| List card top | 372 | — | — |
| Select-all list header (`Tap a row to open` short hint) | 373 | 25 | 398 |
| **First animal row wrapper** | **398** | **109** | **507** |
| Sort, breed view, Bench and Add Rabbit row (below list on phone) | 547 | 134 | 681 |
| Phone bottom bar | 788 | 56 | 844 |

Gap above the bar: **281 px** (before 45 px). First row button interior 410–495. Width:
`scrollWidth` 390, `bodyScrollWidth` 390. The long desktop helper hint is hidden on phone and the
short hint is visible; both remain in the DOM.

#### C8 — animal record after, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 234 | 44 | 278 |
| Top actions row: Back, Move to Archived, Move Species on one row | 280 | 44 | 324 |
| Record card top (phone padding `p-4`) | 332 | — | — |
| Name card identity | 345 | 92 | 437 |
| Core facts grid | 445 | 180 | 625 |
| Weight label | 445 | 16 | 461 |
| Wright COI label | 445 | 16 | 461 |
| Registration / GC label | 520 | 16 | 536 |
| Show Legs / GC label | 520 | 16 | 536 |
| Inbreeding explanation line (full width) | 581 | 44 | 625 |
| Record action buttons (Pedigree Tree / .HTM / PDF / Birth Cert / Edit) | 633 | 104 | 737 |
| Edit button (inside the action row) | 685 | 44 | 729 |
| Phone bottom bar | 788 | 56 | 844 |

All core facts end at **625**, **163 px above** the bar top at 788. The inbreeding explanation is
44 px tall over full width. All action buttons also remain above the bar (51 px gap). No horizontal
overflow (`scrollWidth` 380 within inner width 390).

### Desktop 1280 × 900, after

Screenshots:
[`1280x900-after-herd.png`](first-screen-crowding-2026-12-15/1280x900-after-herd.png) and
[`1280x900-after-profile.png`](first-screen-crowding-2026-12-15/1280x900-after-profile.png);
before captures are alongside as `1280x900-before-herd.png` and `1280x900-before-profile.png`.

- Herd: banner 76–140 (64 px), species card 160–220 (60 px), search y240–282 with sort row
  y240–282 beside it, facet bar 294–336, list card top 356, list header 357–402 (45 px), first row
  402–470 (68 px). Long helper hint visible (`Tap any animal row to open its full page`); short
  hint hidden. `scrollWidth` 1280.
- Record: banner 76–140, species card 160–220, top actions row 240–284 (44 px), card top 300;
  identity at x49 y325 height 102; actions at x792 y325 width 429 height 52 (side by side); facts
  grid x49 y443 width 1172 height 83, bottom 527; inbreeding line x49 y512 width 1172 height 15.
  No bottom bar; `scrollWidth` 1270 within inner width 1280 (scrollbar excluded).

### What still works — pressed in a browser

After the merge, on the built branch at 390 × 844 with the same `Willow` workspace:

| Control pressed | Result |
| --- | --- |
| Status select → `Archived` | 0 rows, `No rabbit has been archived yet. Retired, archived, sold and deceased records show here.` |
| Status select → `Active` | `Willow` row returns |
| Sex select → `Male` / `Female` / `All` | 0 rows / `Willow` / `Willow` |
| Age select → `Junior` / `Adult` | 0 rows / `Willow` |
| Search `zzz` → `Clear Search` | 0 rows and `No rabbit records match this filter.` → `Willow` returns |
| Search `Willow` | `Willow` row |
| Sort select → `name`; Herd breed view → `by-breed` | values change (`name`, `by-breed`); row stays |
| `Add Rabbit` | opens `Add Rabbit Record` dialog |
| `Willow` row → `Edit` | opens `Edit Willow` dialog |
| `Back` | returns to the herd with `Active` selected and `Willow` listed |

The `For Sale`, `Needs Attention`, `Withdrawal`, `Conflicts` and `Sample rabbits` chips are pressed
in the focused render suite (`HerdScreen filter tabs and live counts`), and the phone-fit test
presses status, sex, age, `For Sale (1)` and search. Every record control and fact present before
is still rendered: Back, Move to Archived, Move Species, Pedigree Tree, .HTM / PDF, Birth Cert,
Edit, + Add Photos, Start a breeding, Log Weight / Care; Weight, Wright COI, Registration / GC,
Show Legs / GC and the full inbreeding explanation.

## PART 2 — FOR AI / DEVELOPERS

### Changed

| File | Change |
| --- | --- |
| `src/components/ActiveSpeciesSwitcher.tsx` | Phone card padding `py-0 sm:py-2.5` (was `py-1 sm:py-2.5`); merged with fresh main's `route === 'herd' ? ' max-sm:-mt-[18px] max-sm:py-0.5' : ''` |
| `src/components/HerdScreen.tsx` | Phone root spacing `space-y-0.5 sm:space-y-5` (was `space-y-1` with main's phone flex/negative margin); toolbar `max-sm:contents` and `gap-0.5 lg:gap-3`; same controls and order, main's list-before-sort phone order kept |
| `src/components/herd/HerdListCard.tsx` | Phone helper text shortened to `Tap a row to open` (`sm:hidden`) while desktop keeps `Tap any animal row to open its full page` (`hidden sm:inline`); merged with main's `max-sm:order-4` / hint order and hidden long-hint wrapper |
| `src/components/herd/AnimalProfileView.tsx` | Phone root gap `space-y-2 sm:space-y-4`; shared top row from fresh main (`Back`, `Move to Archived`, `Move Species` direct children, 44 px buttons) with `gap-1 sm:gap-2` so all three fit one 44 px row at 390; card `p-4 pt-3 sm:p-6 space-y-4 sm:space-y-6`; header + facts grid is one grid: identity `order-1`, facts `order-2 md:order-3 md:col-span-2`, actions `order-3 md:order-2 md:col-start-2 md:row-start-1`; inbreeding explanation moved out of the COI cell to a `col-span-full` line with the exact words |
| `src/components/__tests__/activeSpeciesSwitcher.render.test.tsx` | C1 class contract pins `py-0` |
| `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` | C1 contract pins `space-y-0.5`, `gap-0.5`, the two hint spans; presses status, sex, age, `For Sale (1)` and search; fresh main's `HERD-FIRST-ROW-FAR-1` test kept |
| `src/components/__tests__/animalProfileView.render.test.tsx` | C8 test pins identity/facts/actions order classes, full-width inbreeding line, phone padding, one-row 44 px top controls, all controls/facts and Edit handler; fresh main's shared top row test kept |

No control, fact, screen, field, setting, module or behaviour was removed. No ceiling, budget,
gate, keep-off, workflow or deploy file was touched (`scripts/chunk-budget.json` unchanged).

### Red first

Tests were written before the code. On the branch base with the tests only:

- `npx vitest run src/components/__tests__/activeSpeciesSwitcher.render.test.tsx src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx src/components/__tests__/animalProfileView.render.test.tsx`
  — **3 failed / 79 passed** (one failed assertion in each file: missing `py-0`, missing
  `space-y-0.5`, missing `.order-1` identity wrapper).
- After the change, before the merge: **82 passed / 82** across the same three files.
- On the merged tree with fresh main's two added tests: **84 passed / 84** across the same three
  files; adding fresh main's `herdRegistry` suite gave **124 passed / 124** across 4 focused files;
  `npx tsc --noEmit` exit 0 on the final tree with both merges.

### Room (keeper build, base `/`, ceiling unchanged at 380,928 B)

Measured with `npm run build` / `npm run verify:bundle-budget`; entry is the keeper build at base
`/`:

| Build | Entry file | Bytes | Room under ceiling |
| --- | --- | ---: | ---: |
| Branch base, fresh `origin/main` `fbad26270` | `index-DMD8ZTt_.js` | 379,636 | 1,292 B |
| Branch after this fix, before merge | `index-B6_xnnxE.js` | 379,636 | 1,292 B |
| Final merged tree (fresh main `19fa886ad` merge `97a1155a9`; `15ddf3ece` merge `64bf8dbf5` adds no layout or source change) | `index-DwJcjc6b.js` (keeper build) | 379,477 | 1,451 B |

The entry chunk added **0 B** from this branch (the class-length change in the switcher kept
`py-1` → `py-0` the same length). The touched `HerdScreen` chunk (which also carries the profile
view) was **138,948 B** on the branch base, **139,238 B** after this fix (+290 B), and **139,617 B**
on the final merged tree with fresh main's edits. `npm run verify:chunks` PASS on the final tree
(keeper: 107 chunks, 626 static edges, 0 cycles, largest code chunk 371 KiB, precache 128 entries /
4,388 KiB, boot 25 chunks / 1,211 KiB); `npm run verify:bundle-budget` PASS for both keeper and
 dev preview directions. The user-quoted 1,210 B room was on an earlier main tip; fresh main
`19fa886ad` carries more room, and this branch leaves that room intact.

### What this does not prove

- No real phone, touch tap or screen reader: headless Chromium at 390 × 844 and 1280 × 900.
- Browser measurement used one real rabbit with a one-line name and the standard backup banner.
- The backup banner itself was left unchanged; its phone height is still 156 px.
- Alerts above the record card (withdrawal, needs-attention, conflict, cold-store) still push
  everything down; they were not re-measured here.
- No ceiling, budget, gate or deploy file was changed; no push or deploy was run by hand.
