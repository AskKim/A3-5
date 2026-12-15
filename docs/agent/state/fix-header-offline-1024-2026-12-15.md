SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Header at 1024 with the Manual Offline pill: keep Settings pressable

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/header-offline-1024`
**Base:** `origin/main` at `faf21cbb8186a8c2735f7717cf27cdb7d98d7e78`, fetched fresh on 2026-12-15; merged fresh `origin/main` `699868bab343641050ca203ee97907080bcd7456` before landing.

## PART 1 — FOR HUMANS

This is the follow-up to C21 in [`TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md),
named as an open risk in [`row-fix-h-2026-12-14.md`](./row-fix-h-2026-12-14.md). C21 added
`Bench`, `Growth` and `Memo` to the top bar from 1024 px up. With Manual Offline on at 1024, the
right zone grows and pushes the Settings button off the screen.

**Measured before on current `main` (`faf21cbb8`), built app at 1024 × 768**

| State | Header scroll / client | Right-zone width | Right-zone span | Settings span | Settings visible width | Result |
| --- | --- | ---: | --- | --- | ---: | --- |
| Pill hidden (online) | 1024 / 1024 | 151 px | 849–1000 | 901–1000 | 99 px | Fully visible |
| Pill showing (Manual Offline) | **1205 / 1024** | **391 px** | 814–1205 | 1106–1205 | **0 px** | Off-screen; header scrolls |

The Manual Offline pill reads `Manual Offline — work saved here` and is 232 px wide. The earlier
70 px reading was the shorter `Offline Ready` pill (right zone 280 px); the real Manual Offline
pill makes the right zone 391 px and clips the header by 181 px.

**Measured before on current `main`, built app at 1280 × 900**

| State | Header scroll / client | Right-zone width | Right-zone span | Settings span | Settings visible width | Result |
| --- | --- | ---: | --- | --- | ---: | --- |
| Pill hidden (online) | 1280 / 1280 | 151 px | 1105–1256 | 1157–1256 | 99 px | Fully visible |
| Pill showing (Manual Offline) | 1280 / 1280 | 391 px | 865–1256 | 1157–1256 | 99 px | Fully visible |

**What I gave up at 1024.** The three C21 links now start at 1280 (`xl`). At 1024 the top bar keeps
its old five links: `All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`. At 1024, Bench,
Growth and Memo are again two presses through their cards or the Herd page; Import / Export stays
two presses through Settings. The old five links alone were still 8 px too wide at 1024 with the
Manual Offline pill because the right zone is 391 px, not 280 px. I also changed the nav gap below
1280 from 20 px to 10 px (`lg:gap-5` → `xl:gap-5`), so the five links take 342 px instead of 382 px
and fit in the 374 px available. At 1280 the gap is still 20 px and all eight links still show.

**Measured after on this branch, built app at 1024 × 768**

| State | Header scroll / client | Right-zone width | Right-zone span | Settings span | Settings visible width | Links shown | Overlap |
| --- | --- | ---: | --- | --- | ---: | --- | --- |
| Pill hidden (online) | 1024 / 1024 | 151 px | 849–1000 | 901–1000 | 99 px | 5 old links | None |
| Pill showing (Manual Offline) | 1024 / 1024 | 391 px | 609–1000 | 901–1000 | 99 px | 5 old links | None |

At 1024 with Manual Offline on, the nav spans 227–569 px, the pill 609–841 px, help 849–885 px and
Settings 901–1000 px. Every shown link and Settings hit their own centre point
(`document.elementFromPoint`), and pressing Settings opened `/settings/`. The pill's words and title
are unchanged: `Manual Offline — work saved here`, `Manual Offline — manage in Development`.

**Measured after at 1280 × 900**

| State | Header scroll / client | Right-zone width | Right-zone span | Settings span | Settings visible width | Links shown | Overlap |
| --- | --- | ---: | --- | --- | ---: | --- | --- |
| Pill hidden (online) | 1280 / 1280 | 151 px | 1105–1256 | 1157–1256 | 99 px | 8 links | None |
| Pill showing (Manual Offline) | 1280 / 1280 | 391 px | 865–1256 | 1157–1256 | 99 px | 8 links | None |

At 1280 in Manual Offline, `Bench`, `Growth` and `Memo` all hit their centre point and open
`/bench/`, `/growth/` and `/memo/`. The phone bar is unchanged: the 390 × 844 before/after PNGs are
byte-identical (SHA-256 `6e068a950a2040ae51f515ddef8eda05db98dfa94aaf8f49352d69961a2c2019`).

Before, at 1024 × 768 with Manual Offline on (Settings off-screen and the pill clipped):

![1024 Manual Offline before: Settings is pushed off the right edge](../../screenshots/header-offline-1024-2026-12-15/before-1024-manual-offline.png)

After, at 1024 × 768 with Manual Offline on (five old links, pill, help and Settings all visible):

![1024 Manual Offline after: five links, pill, help and Settings fit](../../screenshots/header-offline-1024-2026-12-15/after-1024-manual-offline.png)

The same look was checked at 1024 online (`after-1024-online.png`), 1280 online and Manual Offline
(`after-1280-online.png`, `after-1280-manual-offline.png`) and 390 (`after-390.png`) in the same
folder.

## PART 2 — FOR AI / DEVELOPERS

### The change

One source file changed: `src/components/PrimaryNav.tsx`.

- The nav gap class changed from `md:gap-2.5 lg:gap-5` to `md:gap-2.5 xl:gap-5`, so the 10 px gap
  continues through 1024–1279 and the 20 px gap returns at 1280.
- `Bench`, `Growth` and `Memo` now all carry `hidden xl:inline-block`; before, `Bench` was always
  visible and `Growth`/`Memo` appeared from `lg`. At 1024 only the five original links show; at 1280
  all eight show.
- No `src/App.tsx`, shell, header, offline pill, route, card or phone-bar code changed. No budget
  or ceiling file changed.

### Red-first test

Added first to `src/components/__tests__/navBars.render.test.tsx`:

**Test name:** `nav bars — one track per rendered button › keeps Settings pressable in the 1024 header with the Manual Offline pill showing (C21 follow-up)`

It pins the measured fit rule: the nav uses `md:gap-2.5` and `xl:gap-5` (not `lg:gap-5`), the five
original links have no `hidden` class, and `Bench`, `Growth` and `Memo` carry
`hidden xl:inline-block`. Before the fix it failed 1 of 7 tests:

```
AssertionError: expected 'hidden md:flex items-center md:gap-2.…' not to contain 'lg:gap-5'
```

After the fix the file passes 7 of 7 tests; the focused run with `navigationLandmarks.test.tsx` and
`moduleGating.render.test.tsx` passes 3 files, 48 tests.

### Entry-chunk bytes (keeper build, base `/`, `npm run build`)

| Tree | Entry chunk | Bytes | Room under 372 KiB (380,928 B) |
| --- | --- | ---: | ---: |
| `origin/main` `faf21cbb8` (start of this branch) | `index-e91qSRih.js` | 380,661 B | 267 B |
| merged `origin/main` `699868bab` (includes C18's 4,578 B saving) | — | 376,083 B | 4,845 B |
| `fix/header-offline-1024` on merged main | `index-194803ap.js` | 376,096 B | 4,832 B |

Cost: **+13 B**; net against the start of this branch **−4,565 B** because main's C18 change
merged in. `npm run verify:chunks`: PASS — 108 chunks, 622 static edges, 0 cycles, largest
code chunk 368 KiB (`index-194803ap.js`), precache 128 entries / 4419 KiB, boot 25 chunks /
1202 KiB. The budget file was not changed.

### Checks and limits

- `npx vitest run src/components/__tests__/navBars.render.test.tsx src/components/__tests__/navigationLandmarks.test.tsx src/components/__tests__/moduleGating.render.test.tsx` — 48/48 passed.
- `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks` PASS; `npm run verify:gates` PASS; `npm run audit:docs -- --check` 0 findings; `npm run verify:knowledge-base` PASS.
- Walked built app in headless Chromium at 1024 × 768 and 1280 × 900, online and Manual Offline, and at 390 × 844. No real phone, touch tap or screen reader was used.
- At 1024 the C21 one-press links for Bench, Growth and Memo are deliberately given up; they return
  at 1280. This is option 3 of the request. No boot-locked file, shell or offline pill was touched.
- `docs/agent/TAG_READINESS_2026-12-14.md` was not edited. Nothing was written under
  `docs/agent/team/wire/` or `docs/agent/team/ask/`.
