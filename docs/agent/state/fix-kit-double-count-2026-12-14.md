SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The herd chips and the kit double count — 2026-12-14

**Last-Edited Timestamp:** 2026-12-14
**Branch:** `fix/kit-double-count` (not landed)

## PART 1 — FOR HUMANS

### What was asked

Kim's call: `Bucks` and `Does` are the breeding stock — grown animals, not kits. `Kits` is the
young. The herd total is bucks + does + kits, with no animal counted twice. If the code or a
keeper-facing page uses the words differently, stop and say what the real meaning is.

### What I found, and why I stopped

The words mean something else on this screen, so I stopped before writing the test or the fix.

- **`Bucks` and `Does` are the herd's sex words, not a stock word.** The chips are built from
  the species' own labels: `speciesProfile.maleLabel` and `femaleLabel`, which for Rabbit are
  `Buck` and `Doe` (see `src/domain/models/speciesPresets.ts`). The app uses the same two words
  for sex everywhere: `Sire (Buck)`, `Select a Buck…`, and the `Buck` / `Doe` buttons in the
  animal editor. A Buck in this app is any male, of any age.
- **The chips are filters, not a breakdown.** Clicking `Bucks` shows every male row, kits
  included; `Kits` shows every kit, both sexes; `Juniors` shows every junior. They overlap on
  purpose, in the same way `For Sale` and `Withdrawal` overlap with `Does`. The only true
  partition on the screen is the status box (`Active` / `Cull list` / `Archived`), and the code
  says so in a comment (`animalInHerdScope`).
- **Nothing on any screen adds the three chips together.** The totals that do exist count each
  animal once, from `animals.length` or `activeCount` (see PART 2).

So her version would need the chips to stop being sex filters, which is a bigger change than
"how the counters add up": the number on a chip and the rows under it would disagree.

### What I saw at 390 px, herd of five

Built the app from this branch's base (`7d5b3fb19`), dev server on 3006, Chromium, 390×844. Herd:
`Flint` (Buck, Active), `Juniper` (Doe, Active), and three kits — `Kit 1` (Doe, Kit),
`Kit 2` (Buck, Kit), `Kit 3` (Doe, Kit), all born 2026-11-20.

The chip row wrapped onto two lines:

```
[ Active (5) ]  Bucks (2)  Does (3)
Kits (3)  Juniors (0)
```

- Add the three chips and you get **8** on a herd of **5**. That is the double count, and at this
  width `Kits (3)` sits on its own line right under `Does (3)`, so it reads as a fourth pile.
- The true total is on screen twice and is right both times: `Active (5)` in the status box, and
  the list footer `Viewing 1–5 of 5`. The dashboard reads `Rabbit Herd 5 (5 active)`.

Screenshot: [`shots-kit-count-herd-390.png`](./shots-kit-count-herd-390.png).

### The hole in her arithmetic

A junior is young in this app too. `isAnimalNonAdult` returns true for `Junior`, and
`promoteAgedKits` turns a Kit into a Junior at the species' junior age (6 months for a rabbit).
So "Bucks and Does are grown animals" gives `bucks + does + kits` a smaller number than the herd
as soon as one junior exists — unless juniors are counted in `Bucks` and `Does`, and then a
junior is in two chips again.

### Three ways forward — Kim's call

1. **Words only.** Leave the counting alone (every chip is a filter and each number is true) and
   stop the row reading as a breakdown at phone width — one label or a divider that says these
   are filters. Smallest change, no test churn.
2. **Her version, fully.** `Bucks` and `Does` select and count grown animals only, and `Kits`
   holds all the young (which then has to include juniors, or the total still misses them).
   Every kit leaves the `Bucks` / `Does` chips, the render test that pins `Bucks (1)` →
   `['Cedar']` and `Does (4)` → five rows changes, and a keeper looking for a young male finds
   him under `Kits`, not `Bucks`.
3. **Nothing.** Record that the chips overlap by design, like `For Sale` and `Withdrawal`.

### Kim's decision: option 1, words only

Kim took option 1 and said the counts are right: the chips are filters that match their rows, no
screen adds them, and there is no double count to fix. The defect is only what a keeper reads.

- **The words added:** one `Filter:` label, between the status box and the first chip, in the
  app's own voice — "filter" is the word the Herd empty state already uses ("No rabbit records
  match this filter."). It is a plain word, not a developer word.
- **Why it helps:** `Active (5)` stays the only total on the row and `Viewing 1–5 of 5` the only
  total under it, so the chips can no longer read as a breakdown a keeper would add up.
- **What did not change:** every count, every predicate, and what each chip shows when pressed.
  No selector, no `herdSelectors.ts` line, no chip membership.
- **The wrap at 390 px is still there**, because the chips plus the status box do not fit 356 px
  of row. The label makes the second line read as the same filter row instead of a new pile.

Seen at 390×844 after the change (five rabbits: one buck, one doe, three kits):

```
[ Active (5) ]  Filter:  Bucks (2)  Does (3)
Kits (3)  Juniors (0)
```

At 1280×900 all of it sits on one line, and `Viewing 1–5 of 5` is below the list.
Screenshots: [`shots-kit-count-herd-390.png`](./shots-kit-count-herd-390.png) and
[`shots-kit-count-herd-1280.png`](./shots-kit-count-herd-1280.png).

## PART 2 — FOR AI / DEVELOPERS

### Where the finding really lives

There is no `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` in this tree (it now lives in `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`) and no row `C2`. The finding is
[`../reports/WALK_FINDINGS.md`](../reports/WALK_FINDINGS.md) row **2** (same text archived at
`docs/archive/agent/KEEPER_WALK_2026-12-13.md` row 2): *"`Bucks (2)` is Flint plus Kit #2; `Does
(3)` is Juniper plus two doe kits; `Kits (3)` counts the same three."* It is a `Medium`, and it is
**not** one of the three rows in `src/domain/humanAttentionRegister.ts`, so no owner row blocks a
fix.

### The code it names

`src/components/herd/herdSelectors.ts`, `countHerdFilterTabCounts` (lines 88–140). The three
lines are 122–126:

```
if (a.sex === 'Male') male++;
else if (a.sex === 'Female') female++;
if (a.status === 'Kit') kit++;
if (a.status === 'Junior') junior++;
```

`male` / `female` count sex across every age; `kit` / `junior` count status. They are not
mutually exclusive, and the header comment on the function says every category total must use
"the same predicates the list uses", which is exactly what makes them agree with the rows.

### One true count, one screen

`countHerdFilterTabCounts` has exactly **one** production caller: `src/components/HerdScreen.tsx`
line 642, whose result feeds the chip row at lines 1199–1201:

```
['Male', `${speciesProfile.maleLabel}s (${maleCount})`],
['Female', `${speciesProfile.femaleLabel}s (${femaleCount})`],
['Kit', `Kits (${kitCount})`],
```

Screens checked for a second copy of these counters, and what each reads:

| Screen | What it shows | Source |
| --- | --- | --- |
| Herd (`/herd/`) | `Active (N)`, `Bucks (N)`, `Does (N)`, `Kits (N)`, `Juniors (N)` | `countHerdFilterTabCounts` (the one true count) |
| Herd status box | `Active (N)`, `Cull list (N)`, `Archived (N)` | `activeCount` / `cullCount` / `archivedCount` from the same function; the three partition the herd |
| Herd list footer | `Viewing 1–5 of 5` | `filteredAnimals.length` |
| Dashboard / species hub | `Rabbit Herd 5 (5 active)` | `animals.length`, `activeHerdCount` (`SpeciesPulseStrip`) |
| Binder cover | `Animals in Binder 5 (5 Active · 0 Archived)` | `includedAnimals.length`, `activeAnimals.length` |
| Reports (`stockReports`) | `Total Non-Adults`, `Males / Females` (non-adults only) | its own rows; no Bucks/Does/Kits chips |

No screen prints `bucks + does + kits`, so no total is wrong today; the risk is a keeper adding
the chips.

### Tests that pin the present contract

- `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` — `Does (4)` and
  `Bucks (1)` on a five-row herd, and `Does (4)` narrows to five rows (juniors stay in `Does`).
- `src/components/__tests__/herdSelectors.test.ts` — the whole `HerdFilterTabCounts` object.
- `src/hooks/__tests__/breeding.test.ts` — `kitCount` follows a saved litter and the later
  promotion to `Junior`.

No test was written on 2026-12-14 for the meaning question: the failing test Kim first asked for
would have encoded a meaning the code contradicts, which is the case she asked me to stop on.

The words-only change adds one test: `marks the chip row as filters, so no chip reads as a
breakdown total` in `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`. It pins
the `Filter:` label inside the same row as `Active (5)` and the four chips, and pins that the
label is not a pressable button.

### The change, in files and bytes

One file of app code: `src/components/HerdScreen.tsx`, a `<span>` with `Filter:` between the
status `<select>` and the chip array. No other line moved.

Measured with `npm run build` and `npm run verify:chunks` (base `/`, keeper direction):

| Measure | Before | After |
| --- | --- | --- |
| Entry chunk `index-*.js` | 382,028 B (373.07 KiB) | 382,028 B (373.07 KiB) |
| `HerdScreen-*.js` chunk | 130,177 B | 130,298 B (+121 B) |
| `verify:chunks` | PASS | PASS — 110 chunks, 629 edges, largest code chunk 374 KiB, boot 26 chunks / 1,190 KiB |

`HerdScreen.tsx` is not in the entry chunk: it builds to its own `HerdScreen-*.js`, so the entry
chunk did not grow at all. The 121 B is in the boot set and fits under `boot.maxKiB` 1,213 and
the 374 KiB `largestChunkKiB`; no budget, ceiling or gate file was changed.

The three named tests stay green, run together: 76 tests passed in
`herdScreenBulkAndFilters.render.test.tsx`, `herdSelectors.test.ts` and `breeding.test.ts`.

### Bounds kept

`src/components/HerdScreen.tsx` and one test file changed; no count, predicate, predicate
argument or chip membership did. No budget, ceiling or gate file moved. `verify:chunks` PASS. The
first commit on this branch was docs-only and ran no build. `ImportPreviewSection.tsx`,
`ImportCommitSection.tsx` and `HerdCareJournal.tsx` were not opened for edit. Nothing was written
to `docs/agent/team/wire/` or `docs/agent/team/ask/`. No deploy file was touched. Not landed.
