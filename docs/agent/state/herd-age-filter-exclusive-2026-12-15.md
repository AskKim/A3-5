SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The herd age chips are a complete set — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `freebuff/717dd3f63fd2755e0cbc0c68` (landed through the Merge Train)

## PART 1 — FOR HUMANS

### What was asked

Kim ruled on 2026-12-14 18:49: ship Junior and Senior age bands only. The age chips must not
overlap and must add up to the Active total. The sex chips stay, but the row must read as two
facets, not one sum. Keep it compact at 390 wide, keep the click-to-filter behaviour, and leave
every other chip alone.

### What the row says now

At 390 × 844 the herd chip row reads:

```
[ Active (11) ]  Sex  Bucks (5)  Does (6)
Age  Kits (0)  Juniors (4)  Adults (7)
Flags  Sample
```

At 1280 × 900 it is one line. `Juniors (4) + Adults (7) = Active (11)`: the age group is the whole
scope, once. `Bucks (5) + Does (6)` is still 11, but it is the sex facet, under its own `Sex`
word, so nothing invites a keeper to add the two groups.

### The one age rule, in one place

`resolveHerdAgeGroup` in `src/components/herd/herdSelectors.ts` answers for every animal:

- `Junior` when the record's status is `Junior`. The app has no Junior-to-grown transition on its
  own: a keeper marks the animal Active when it is grown.
- `Kit` when the record's status is `Kit` and the animal is under the species' junior age.
- `Junior` for a `Kit` at or past that age — the same birthday-month line `resolveAgeStatus` and
  `promoteAgedKits` already use at every load, so a kit that crosses today counts as a Junior
  today, not after the next reload.
- `Adult` for everything else in the scope.

The age threshold comes from the species profile (`juniorAgeMonths`, defaulting to 6 months for a
rabbit and 4 for a cavy). No profile, or no usable birth date, keeps the status the keeper gave:
a `Kit` stays a `Kit`.

The chips and the list read the same function, so a chip's number is its row count. Nothing else
in the row changed: For Sale, Sample, Withdrawal, Needs Attention, Needs Fix and Conflicts keep
their counts, their colours and their click behaviour. The word `Filter:` became the three group
words `Sex`, `Age` and `Flags`.

### The label

`Adults (N)` — the one word that reads beside `Kits` and `Juniors`. `Senior` was allowed, but
`Adults` says the same thing in the same shape and needs no age-table knowledge.

## PART 2 — FOR AI / DEVELOPERS

### Changed

| File | Change |
| --- | --- |
| `src/components/herd/herdSelectors.ts` | Added `HerdAgeGroup` and `resolveHerdAgeGroup`. `countHerdFilterTabCounts` takes the species profile and today, adds `adultCount`, and counts kit/junior/adult through the helper. `filterAndSortHerdAnimals` filters `Kit`, `Junior` and the new `Adult` key through the same helper. `HerdFilterTab` gained `'Adult'`. |
| `src/components/HerdScreen.tsx` | Passes `speciesProfile` and `todayIso` to both calls. The chip array carries a group word; a small label is printed when the group changes. `Adults (${adultCount})` joins the age group. |
| `src/components/__tests__/herdSelectors.test.ts` | New test: every scoped animal is in one age chip, the three counts sum to `activeCount`, each chip's rows match its count, no id is in two lists, and the 4-month kit is a Kit for a rabbit and a Junior for a cavy. |
| `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` | Pins `Kits (0)`, `Juniors (2)`, `Adults (3)`; the old `Filter:` test became the group test: `Sex` before the sex chips, `Age` before the age chips, the age counts sum to the Active total, and no group word is a button. |

### Proof

- `npx tsc --noEmit` — clean.
- 115 tests passed in `herdSelectors.test.ts`, `herdScreenBulkAndFilters.render.test.tsx`,
  `herdRegistry.render.test.tsx`, `breeding.test.ts` and `cullCounts.test.ts`.
- `npm run verify:chunks` — PASS, entry chunk `index-*.js` 372 KiB, unchanged; the edit is in the
  lazy herd chunk, so the keeper entry ceiling was not raised and needed no room.
- Seen in the dev build at 390 × 844 and 1280 × 900 (screenshots
  [`shots-age-chips-390.png`](./shots-age-chips-390.png),
  [`shots-age-chips-1280.png`](./shots-age-chips-1280.png)), console clear. Clicking `Adults (7)`
  showed 7 rows, clicking it again showed 11, `Juniors (4)` showed 4.

### Not done, on purpose

No Intermediate, no weight classes, no pre-junior. No breed-level class rules. The `Junior`
status is the app's own; a junior is never auto-promoted to Adult by age here, because the app has
no such rule.
