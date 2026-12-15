SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# First-screen crowding: C1 and C8 — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/first-screen-crowding-2026-12-15`
**Base:** `origin/main` at `fbad26270`, fetched fresh 2026-12-15
**Rows taken:** C1 and C8 in [`AUDIT_SWEEP_2026-12-14.md`](../AUDIT_SWEEP_2026-12-14.md)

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

The first row is visible already on the preview tip: 45 px of gap above the bottom bar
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

The bottom bar cuts the facts: the inbreeding explanation starts at 781 but the bar starts at
788 (81 px of 88 px under the bar), and Registration / GC and Show Legs / GC start at 885,
wholly below the bar. Weight itself is readable at 712–750; “the other core facts” are not.
Facts bottom 959 is 171 px under the bar top 788.

### What changed, in the keeper's terms

**Herd screen — the first animal is higher on the phone.** The backup banner stays where it is,
because a keeper who has not exported yet needs that reminder every visit. Below it the species
picker gets a tighter phone-only border fit, the gaps between search, filters, sort and the list
are a little smaller, and the list header's helper text says `Tap a row to open` on a phone instead
of wrapping the longer desktop sentence. Every control is still there, in the same order, one press
away. The first row moves up 32 px and now has 77 px of clear space above the bottom bar.

**Animal record — core facts come before the print and edit row on the phone.** The identity card
(name, sex, breed, DOB, breeder, owner) still comes first. Next come all the core facts — Weight,
COI and its completeness, Registration / GC, Show Legs / GC, and the full inbreeding explanation —
now full width below the four facts instead of squeezed into the narrow COI column. The record's
action buttons (Pedigree Tree, .HTM / PDF, Birth Cert, Edit) move below the facts on a phone, and
Back / Move to Archived / Move Species now fit on one row. Nothing is hidden behind a menu: every
control and fact is still present and one press away, and on a standard record all of them fit
above the bottom bar too. On desktop the identity sits left, actions right, and the four facts sit
in one row below, as before.

### After, measured at 390 × 844 on the built branch

Headless Chromium 159 on the local production build (`dist/` served through the preview), same
fresh workspace and same real rabbit:

- Name `Willow`, Doe, breed `New Zealand`, variety `Red`, DOB 2025-03-01, weight 10.5 lb.
- Reload `/herd/` so no toast remains; backup reminder showing.

Screenshots: [`390x844-after-herd.png`](first-screen-crowding-2026-12-15/390x844-after-herd.png)
and [`390x844-after-profile.png`](first-screen-crowding-2026-12-15/390x844-after-profile.png).

#### C1 — herd screen after, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 252 | 40 | 292 |
| Search field | 312 | 42 | 354 |
| Herd status select, sex/age selects and filter chips | 356 | 74 | 430 |
| Sort, breed view, Bench and Add Rabbit row | 432 | 134 | 566 |
| List card top | 568 | — | — |
| Select-all list header | 569 | 33 | 602 |
| **First animal row wrapper** | **602** | **109** | **711** |
| Phone bottom bar | 788 | 56 | 844 |

Gap above the bar: **77 px** (was 45 px). First row button interior 614–699. Width: `scrollWidth`
390, `bodyScrollWidth` 390.

#### C8 — animal record after, 390 × 844

| Block (top to bottom) | y | height | bottom |
| --- | ---: | ---: | ---: |
| Top header | 0 | 56 | 56 |
| Backup reminder banner | 76 | 156 | 232 |
| Species picker card | 252 | 40 | 292 |
| Top actions row: Back, Move to Archived, Move Species on one row | 312 | 44 | 356 |
| Record card top (phone padding `p-4`) | 364 | — | — |
| Name card identity | 381 | 98 | 479 |
| Core facts grid | 487 | 180 | 667 |
| Weight label | 487 | 16 | 503 |
| Wright COI label | 487 | 16 | 503 |
| Registration / GC label | 562 | 16 | 578 |
| Show Legs / GC label | 562 | 16 | 578 |
| Inbreeding explanation line (full width) | 623 | 44 | 667 |
| Record action buttons (Pedigree Tree / .HTM / PDF / Birth Cert / Edit) | 675 | 96 | 771 |
| Edit button (inside the action row) | 723 | 40 | 763 |
| Phone bottom bar | 788 | 56 | 844 |

All core facts end at **667**, **121 px above** the bar top at 788. The inbreeding explanation is
44 px tall over full width. All action buttons also remain above the bar (17 px gap). No horizontal
overflow (`scrollWidth` 380 within inner width 390).

### Desktop 1280 × 900, after

Screenshots:
[`1280x900-after-herd.png`](first-screen-crowding-2026-12-15/1280x900-after-herd.png) and
[`1280x900-after-profile.png`](first-screen-crowding-2026-12-15/1280x900-after-profile.png);
before captures are alongside as `1280x900-before-herd.png` and `1280x900-before-profile.png`.

- Herd: banner 76–140 (64 px), species card 160–220 (60 px), search/sort row y240–282,
facet bar 294–336, list card top 356, list header 357–402 (45 px), first row 402–470 (68 px).
Long helper hint visible (`Tap any animal row to open its full page`); short hint hidden.
`scrollWidth` 1280.
- Record: banner 76–140, species card 160–220, top actions row 240–284 (44 px), card top 300;
identity at x49 y325 height 102; actions at x792 y325 width 429 height 48 (side by side); facts
grid x49 y443 width 1172 height 83, bottom 527; inbreeding line x49 y512 width 1172 height 15.
No bottom bar; `scrollWidth` 1270 within inner width 1280 (scrollbar excluded).

### What still works — pressed in a browser

After the change, on the built branch at 390 × 844 with the same `Willow` workspace:

| Control pressed | Result |
| --- | --- |
| Status select → `Archived` | 0 rows, `No rabbit has been archived yet. Retired, archived, sold and deceased records show here.` |
| Status select → `Active` | `Willow` row returns |
| Sex select → `Male` / `Female` / `All` | 0 rows / `Willow` / `Willow` |
| Age select → `Junior` / `Adult` | 0 rows / `Willow` |
| Search `zzz` → `Clear Search` | 0 rows and `No rabbit records match this filter.` → `Willow` returns |
| Search `Willow` | `Willow` row |
| Sort select → `name`; Herd breed view → `by-breed` | values change (`name`, `by-breed`) and return; row stays |
| `Add Rabbit` | opens `Add Rabbit Record` dialog |
| `Willow` row → `Edit` | opens `Edit Willow` dialog |
| `Back` | returns to the herd with `Active` selected and `Willow` listed |

The `For Sale`, `Needs Attention`, `Withdrawal`, `Conflicts` and `Sample rabbits` chips are pressed
in the focused render suite (`HerdScreen filter tabs and live counts`), and the new phone-fit test
presses status, sex, age, `For Sale (1)` and search. Every record control and fact present before
is still rendered: Back, Move to Archived, Move Species, Pedigree Tree, .HTM / PDF, Birth Cert,
Edit, + Add Photos, Start a breeding, Log Weight / Care; Weight, Wright COI, Registration / GC,
Show Legs / GC and the full inbreeding explanation.

## PART 2 — FOR AI / DEVELOPERS

### Changed

| File | Change |
| --- | --- |
| `src/components/ActiveSpeciesSwitcher.tsx` | Phone card padding `py-0 sm:py-2.5` (was `py-1 sm:py-2.5`): species card 48 → 40 px at 390, desktop restored at `sm:` |
| `src/components/HerdScreen.tsx` | Phone root spacing `space-y-0.5 sm:space-y-5` (was `space-y-1`); toolbar `gap-0.5 lg:gap-3` (was `gap-1`); same controls and order |
| `src/components/herd/HerdListCard.tsx` | Phone helper text shortened to `Tap a row to open` (`sm:hidden`) while desktop keeps `Tap any animal row to open its full page` (`hidden sm:inline`); list header height 51 → 33 px at 390 |
| `src/components/herd/AnimalProfileView.tsx` | Phone root gap `space-y-2 sm:space-y-4`; top action row gap `gap-2 sm:gap-3` and action buttons `px-2 sm:px-3.5` so Back / Move to Archived / Move Species fit one row (96 → 44 px); card `p-4 sm:p-6 space-y-4 sm:space-y-6`; header + facts grid is now one grid: identity `order-1`, facts `order-2 md:order-3 md:col-span-2`, actions `order-3 md:order-2 md:col-start-2 md:row-start-1`; inbreeding explanation moved out of the COI cell to a `col-span-full` line while keeping the exact words |
| `src/components/__tests__/activeSpeciesSwitcher.render.test.tsx` | C1 class contract pins `py-0` |
| `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` | C1 contract pins `space-y-0.5`, `gap-0.5`, the two hint spans; new test presses status, sex, age, `For Sale (1)`, search |
| `src/components/__tests__/animalProfileView.render.test.tsx` | New C8 test pins identity/facts/actions order classes, full-width inbreeding line, phone padding, top-row spacing, all controls/facts and Edit handler |

No control, fact, screen, field, setting, module or behaviour was removed. No ceiling, budget,
gate, keep-off, workflow or deploy file was touched (`scripts/chunk-budget.json` unchanged).

### Red first

Tests were written before the code. On the branch base with the tests only:

- `npx vitest run src/components/__tests__/activeSpeciesSwitcher.render.test.tsx src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx src/components/__tests__/animalProfileView.render.test.tsx`
  — **3 failed / 79 passed** (one failed assertion in each file: missing `py-0`, missing
  `space-y-0.5`, missing `.order-1` identity wrapper).
- After the change: **82 passed / 82** across the same three files; `npx tsc --noEmit` exit 0.

### Room (branch before final merge)

Measured with `npm run build` on the keeper build, base `/`, ceiling unchanged at 380,928 B
(372 KiB):

| Build | Entry file | Bytes | Room under ceiling |
| --- | --- | ---: | ---: |
| Fresh `origin/main` `fbad26270` | `index-DMD8ZTt_.js` | 379,636 | 1,292 B |
| Branch after this fix | `index-B6_xnnxE.js` | 379,636 | 1,292 B |

The entry chunk added **0 B** (the class-length change in the switcher kept `py-1` → `py-0` the
same length). The touched `HerdScreen` chunk went from **138,948 B** to **139,238 B** (+290 B).
The user-quoted 1,210 B room was on an earlier main tip; on fresh main the measured room is
1,292 B. Final merged-tree figures and landing record follow after the landing merge.

### What this does not prove

- No real phone, touch tap or screen reader: headless Chromium at 390 × 844 and 1280 × 900.
- Browser measurement used one real rabbit with a one-line name and the standard backup banner.
- The backup banner itself was left unchanged; its phone height is still 156 px.
- Alerts above the record card (withdrawal, needs-attention, conflict, cold-store) still push
  everything down; they were not re-measured here.
- No ceiling, budget, gate or deploy file was changed; no push or deploy was run by hand.
