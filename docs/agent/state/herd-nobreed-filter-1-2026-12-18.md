SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `HERD-NOBREED-FILTER-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page: `HERD_NOBREED_FILTER_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/herd-nobreed-filter-1-2026-12-18.md.

Kim's no-breed rabbit showed in Herd but the breed filter could not narrow to it. The filter skipped
empty breed text, rejected any breed that did not match the chosen value, and hid the picker when
there was only one named breed.

The Herd breed view now has a `No breed (N)` option when at least one animal in the status scope has
no breed. Choosing it lists only those animals, and counts follow the status scope. The picker shows
when named breeds plus the no-breed group make more than one group, and its closed label shows
`No breed (N)` when chosen. Named breed grouping, sort order and `All breeds` stay the same.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `HERD-NOBREED-FILTER-1` (row and failing check in the findings page).
- **Code:** `HERD_NO_BREED_FILTER`, `countHerdNoBreedAnimals` and the no-breed filter branch in
  `src/components/herd/herdSelectors.ts`; picker visibility, `No breed (N)` option and closed label
  in `src/components/HerdScreen.tsx`.
- **Tests:** `src/components/__tests__/herdSelectors.test.ts` and
  `src/components/__tests__/herdRegistry.render.test.tsx`; red-first 4 new assertions failed before
  the fix, then 79/79 passed.
- **Checks:** focused 2 files / 79 tests passed; `npx tsc --noEmit`, `npm run verify:gates` and
  `npm run build` passed; wire entry in `docs/agent/team/wire/chats.md`.
- **No change:** live repo, gates, ceilings, budget, master prompt, named breed grouping, sort order,
  `All breeds` default or `BenchScreen`.
