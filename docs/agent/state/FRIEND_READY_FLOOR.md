SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The friend-ready floor for the V3 tag

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The V3 tag is not "the MVP is finished". It is the first build a friend can dogfood without wasting
their time on things an agent could have caught. So this page holds one thing only: the short list of
defects that would waste a friend's time, each marked **must be true before the tag** or **can wait**,
and each marked done once it is.

Every row comes from something already written down: the 26 findings of
[`KEEPER_WALK_2026-12-13.md`](../reports/WALK_FINDINGS.md) (archived source: `AskKim/buffy`
`archive/agent/KEEPER_WALK_2026-12-13.md`), the two proofs that walk did not take, and
the open register rows. Nothing here is a new requirement, and nothing here is a new feature.

**The tag gate, Kim's, 2026-12-14:** a friend imports their own herd through the CSV path, uses the app
for a day without a dead end, and gets their data out and in whole. The Evans and Everbreed imports are
not part of this floor: they land after V3 and before V4, and the gap between V3 and V4 is to be kept
short. The whole ruling, with the sentence that no such import is claimed until a real export proves
it, is in [`team/STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md).

**All ten musts are closed.** The seventh, three live screens with no page, closed by Kim's ruling of
2026-12-13: Shows went out of sight, Tasks kept its place as a real module with its own page, and E-Legs
was switched off while the legs an animal earned stayed on the animal. The last three (M8, M9, M10) were
the worst findings of the first-time keeper's walk
([`WALK_FIRST_TIME_KEEPER.md`](../reports/WALK_FINDINGS.md), archived source `AskKim/buffy`
`archive/agent/WALK_FIRST_TIME_KEEPER.md`): the dead end on home, the parent fields
hidden behind a collapsed group, and a red ARBA card on a herd that never asked for ARBA. Each was seen
in a browser at 390 and 1280 px through `scripts/reachability.ts`, and each closed in the commit that
landed it. Fourteen can-wait rows are also closed: the first-run device card, the ARBA wording, the
Economics sentence, the two herd-chip rows (C2 and C3, fixed by `c79eb9eda` and `0f209f9a5`), the
kindling-date quick buttons (C7, a misread — the buttons are the labelled Litter Weight-Gain
Milestones presets), the backup banner (C13, `25880e461`), the Developer launcher (C14, seen
working in the 2026-12-14 release walk at 390 and 1280 px), the two `Register First Rabbit` doors
(C4 and C5, fixed by `020c15f5e` and `5058efa40` and seen in a browser at 390 and 1280 px), the
show-leg button note (C10, first worded by `f57495f1a` and reworked for SHOW-LEG-SAVES-1 with the
count, saved/refused notice and double-tap guard, seen in a browser at 390 × 844 and 1280 px), the
body-condition two-scale row (C20, fixed by this commit: one 1–9 scale with `1 = thin,
5 = ideal, 9 = obese` on Bench and the animal record, seen in a browser at 390 × 844 and
1280 × 900), the old-score scale-tag row (C22, fixed by this commit (BCS-OLD-SCORES-1): old
untagged scores read `BCS 3/5` with a quiet line, new scores read `BCS 7/9`, stored numbers
untouched, seen in a browser at 390 × 844 and 1280 × 900), and the record facts far down the animal page (C8, fixed by this commit, seen in a
browser at 390 × 844 and 1280 × 900: name y 301 → 227 and identifying facts y 281 → 209 at 390, with
every top/header action button 44 px tall and reachable).

The must list is short on purpose. Each must either misleads a friend about their own records, is a
dead end they cannot get out of, or was a promise nobody had exercised. Of the 22 can-waits, 8 are real
and still open: a friend loses seconds there, not trust.

## PART 2 — FOR AI / DEVELOPERS

The evidence column names the walk finding (`W1`…`W26`) or the "Not walked" proof it came from. A row
marked **can wait** is not a bug someone said was fine; it is a bug whose cost is seconds.

### How a floor row is proved

A row closes on its goal in the running app, never because its rows are ticked (`AGENTS.md` §5.4). Its
State cell carries the commit and one of two proofs:

- the commit is on `main` — not on a branch, and not in a `queue-*` branch the Merge Train still
  holds — and the named gate printed its `PASS` on that landed tip; or
- the screen was seen in a browser at a phone width and a desktop width, with both widths written in
  the cell (for example "390 and 1280") and what was seen named.

"Proven" with no commit, gate or width beside it is not a proof: leave the row open.

### Must be true before the tag (10 — 10 closed)

| # | What a friend would hit | Screen or path | How bad | State | Source |
| --- | --- | --- | --- | --- | --- |
| M1 | Records a kit as a breeding parent: the Sire and Dam pickers listed the litter | Breeding → `Sire (Buck)` / `Dam (Doe)` | High | **CLOSED** by `2ad0df8db`: parent pickers drop non-adults (the early-breeding warning stays a warning), with tests in `breedingScreen.deep.render.test.tsx` | W6 |
| M2 | Reads `Inbreeding: 0% means the parents are unrelated` on an animal whose parents are simply not recorded, and breeds on that 0% | Animal page → Wright COI block | — | **CLOSED** by this commit: when the pedigree is incomplete and the COI is zero, the sentence now reads "0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated." Seen in a browser at 390 and 1280 px on `2/14 3-gen (14%) · incomplete pedigree` | W10 |
| M3 | Types an acquisition cost, saves, and the number appears on no screen; the field is also two taps deep in a collapsed section | Animal editor → `More details (optional)` → cost | High | **CLOSED** by `18e46672d`: the cost field now sits inside `ModuleOwned moduleId="economics"`, and economics is hidden in this build, so the app stops asking for a number it never shows. The value an animal already holds is kept. Proved by `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` (2 of its 3 cases failed before the change) | W13 |
| M4 | Opens Tasks, Shows or E-Legs: each is switched on and each answers `This page is not here`; E-Legs keeps `/herd/` as its address, so it cannot be bookmarked or reloaded | `/tasks/`, `/shows/`, `/e-legs/` | High | **CLOSED** by `05e4a3b15` and `cc1c9ad12`. Shows is off (`05e4a3b15`: module hidden, hub card removed, the herd leg button moved to the hidden `leg-entry` stub). Tasks has its own page (`cc1c9ad12`: `tasks` is in `DEEP_LINKABLE_ROUTE_NAMES`, so the build writes `dist/tasks/index.html`, with its prerender copy, head sentence and Android route list). E-Legs is off (`cc1c9ad12`: module `hidden`, no `/e-legs/` page written, the certificate viewer behind `ModuleOwned moduleId="e-legs"`, the herd control inside the hidden `leg-entry` stub) and the legs stay on the animal. Seen in a browser on the built app: `/tasks/` reloads as `Tasks — Rabbit` at 390 and 1280 px with no sideways scroll; the herd screen shows no legs word or button at either width; `/e-legs/` answers the not-found page | W18 |
| M5 | Met the 404 page at phone width: it laid out at 980 px and every link pointed at `/Pedigree/…` while this build serves at `/` | The 404 document at any wrong address, 390 px | High | **CLOSED** by `2ad0df8db`: the page carries a viewport meta and follows Vite's resolved base (`%SITE_BASE%`) | W19 |
| M6 | Restores a backup they made earlier: `Confirm & Replace Workspace Data` was never pressed | Import / Export → `Restore / Replace (.JSON / .ZIP)` → inspector → confirm | Unproven | **CLOSED** — proven in a browser at 390 and 1280 px: the app's own `Complete Archive (.ZIP)` of 293 animals was restored over an emptied workspace, toast `Restored 293 animals & 1 photo from ZIP backup.` and `Restored archive "pedigree-archive-2026-12-13-112107.zip".`, workspace back to `293 animals · 3 breedings`, no sideways scroll | Walk, "Not walked" 1 |
| M7 | Reloads the app with no network | Any route, network cut, reload | Unproven | **CLOSED** — proven in a browser at 390 and 1280 px: with the worker active and the context offline, `/herd/` reloaded and showed the herd (`Active (11)`, `Archived (282)`), no sideways scroll | Walk, "Not walked" 3; register row `release-offline-reload` |
| M8 | Lands after setup and cannot act: the screen says "Register your first animal when you are" with no button, the species card is 1,304 px down at 390, and the expanded device card fills the first screen at 1280 | Home, first screen after setup, 390 and 1280 | High | **CLOSED** — fixed by `b0d9ea3dc`, landed in this commit. Reachability probe at 390 px: the button is at y 219, inside the first screen; at 1280 px: y 195, inside the first screen | First-time walk row 1 |
| M9 | Adds a second animal as the first one's parent and finds no parent field: Sire and Dam sat inside "More details (optional) — pedigree, registry numbers and notes", collapsed and 1,048 px down the dialog, and the summary never said "parent" | Animal editor, 390 and 1280 | High | **CLOSED** — fixed by `c822702f4`, landed in this commit. Reachability probe: the `Parents` heading is at y 1061 px at 390 and y 554 at 1280, with 0 of 2 details groups opened | First-time walk row 5 |
| M10 | A herd of two meets a red "ARBA Registration Blockers Detected (15 3-gen nodes)" card and "Fill the red boxes to clear it": a rule the keeper never switched on, read as a fault | Pedigree, any young herd | High | **CLOSED** — fixed by `a9994c64f`, landed in this commit. Reachability probe: the readiness note is at y 647 at 390 and y 371 at 1280, no `workspace-danger` class, and the text calls it information | First-time walk row 11 |

### Can wait (22 — 14 closed, 8 open)

Each of these costs a friend seconds, a tap or a sentence that reads wrong. None of them misleads a
record or strands a friend.

| # | What a friend would hit | Screen | How bad | State | Source |
| --- | --- | --- | --- | --- | --- |
| C1 | The first herd row starts ~770 px down; at 844 px tall no animal is on screen | Herd, 390 | Medium | open | W1 |
| C2 | `Bucks` and `Does` are the sex filters and `Kits` the age filter, with nothing saying the chips are filters | Herd chips | Medium | **CLOSED** by `c79eb9eda` with the `Filter:` label, then by `0f209f9a5` which grouped the row as `Sex` / `Age` / `Flags` facets and added `Adults`; no count changed; seen in the dev build at 390 and 1280 px ([state page](./herd-age-filter-exclusive-2026-12-15.md)) | W2 |
| C3 | `Juniors (0)` drops to a second line by itself | Herd chips | Low | **CLOSED** by `0f209f9a5`: the age chips are one labelled facet under `Sex` / `Age` / `Flags`; at 390 × 844 the row read `Age Kits (0) Juniors (4) Adults (7)` on one line, also seen at 1280; screenshots `shots-age-chips-390.png` and `shots-age-chips-1280.png` ([state page](./herd-age-filter-exclusive-2026-12-15.md)) | W3 |
| C4 | `Add Rabbit` and `Register First Rabbit` sit one above the other and open the same form | Herd, empty | Low | **CLOSED** by `020c15f5e`: the empty herd has no toolbar `Add Rabbit`, only the empty card's `Register First Rabbit` (`src/components/HerdScreen.tsx:1389`), pinned by `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` › `keeps one add door on an empty herd: no toolbar Add button beside Register First` (failed before, passes after). Reachability on the built app at 390 and 1280 px: `Register First Rabbit` found 1 and REACHABLE (y 695 / 509); `Add Rabbit` found 0 at both widths | W4 |
| C5 | `Register First Rabbit` on the dashboard goes to `/herd/` and stops | Dashboard, empty workspace | Medium | **CLOSED** by `5058efa40`: the dashboard button writes the one-shot `app.firstAnimalDoor.v1` ask before opening the herd, and `HerdScreen` opens the register form on arrival (`src/components/SpeciesDashboardScreen.tsx:769`), pinned by `src/components/__tests__/speciesDashboardHub.render.test.tsx` › `asks the herd for the add form before it opens the herd` (failed before, passes after). Reachability on the built app at 390 and 1280 px: pressing `Register First Rabbit` on `/dashboard/` opened the `Add Rabbit Record` dialog at both widths | W5 |
| C6 | `Turn on the Economics module…` names a switch that only Admin holds | Breeding, `Initial Status` | Medium | **CLOSED** by this change: the sentence is gone, because economics is hidden in this build and no keeper can reach a switch. The fee controls stay behind the module, and a fee typed before it was hidden still posts | W7 |
| C7 | `+21d`, `+42d`, `+56d`, `Custom` sit under the date field with nothing saying they set the kindling date | Breeding → Log Kindling | Low | **CLOSED** — stale, not a defect: the date field and its messages end at `src/components/breeding/LitterOutcomeModal.tsx:224-263` with no offset row under it; those buttons are the labelled `Litter Weight-Gain Milestones` card at `:516-574`, and the milestone section is what `+21d` in the test drives | W8 |
| C8 | The record's own facts start ~430 px down; weight and inbreeding are cut by the bottom bar | Animal page, 390 | Medium | **CLOSED** by this commit: the top row puts the shared `Back` and the two move buttons on one 44 px line, the profile card's phone top padding drops to 12 px and the identity gaps tighten; on the built app at 390 × 844 with the sample herd `Copper Creek Firestorm`, the name heading moved from y 301 to y 227 and the identifying-facts block from y 281 (height 98) to y 209 (height 92), so the tattoo/status line, name, and sex/breed/DOB line end at y 280 inside the top third (844 / 3 = 281), and the metrics block moved from y 536 to y 466; at 1280 × 900 the name is at y 261 and facts at y 241; red-first test `keeps Back and the two record moves on one 44 px row above the identifying facts` in `src/components/__tests__/animalProfileView.render.test.tsx`; every top/header action button is 44 px tall and reachable | W9 |
| C9 | The wool panel asks for IAGARB scores on a New Zealand Red | Animal page below the care log | Low | open | W11 |
| C10 | `Earned Official Show Leg (+1 leg)` sits beside `Save Entry` with no sign whether it also saves | Animal page → Log Weight / Care | Low | **CLOSED** by `f57495f1a`, reworked for SHOW-LEG-SAVES-1: the care panel now carries the 44 px tall `Earned Official Show Leg (+1 leg)` button with `N legs now` beside it. One tap records a `Show / Leg` entry, shows the shared `ActionNotice` `Show leg recorded. <name> now has <N> legs.` for its 6 s minimum, refuses in the same place with the reason and `The leg was not added.` when the animal has no breed or storage refuses, and disables while saving so a double tap adds one leg; red-first tests in `src/components/__tests__/herdRegistry.render.test.tsx` cover the saved, refused, missing-breed and double-tap cases; the button, count, heading text and `Show / Leg` care type follow Shows only, so they hide when Shows is off even if E-Legs is on while stored `+1 Leg` rows stay, proved in `herdRegistry.render.test.tsx` and `animalProfileView.render.test.tsx`; seen in the built app at 390 × 844 and 1280 px on `Copper Creek Ruby Rose` (count 1 → 2, notice beside the button, no sideways scroll) | W12 |
| C11 | The tree is below the fold; the chart starts at `Fit 31%` | Pedigree, 390 | Medium | open | W14 |
| C12 | `ARBA Registration Blockers Detected (15 3-gen nodes)` reads as an error on any young herd | Pedigree, no parents | Medium | **CLOSED** — tracked as M10, fixed by `a9994c64f`: the card is a neutral readiness note that says it is information about the tree, not an error | W15 |
| C13 | The banner sends a friend to `Settings → Backups & Import` for the `.ZIP`, which lives in the hub — and prints that line on the hub itself | Backup banner, every screen | Medium | **CLOSED** by `25880e461`: `src/domain/backupStatus.ts:456,480` now names `Import / Export Hub → Complete Archive (.ZIP)`; checked by `src/domain/__tests__/backupStatus.test.ts`; seen at 390 px on the banner and hub ([state page](./fix-backup-directions-2026-12-14.md)) | W16 |
| C14 | `Developer` under Quick Launchers does nothing | Settings, 390 | Medium | **CLOSED** — seen in a browser at 390 and 1280 px in the 2026-12-14 release walk (`step7`, tip `e09c6fa82`, landed `1beac618c`): Settings → Developer → Open All Sections → Enable Manual Offline Mode; the button is wired at `src/components/settings-sync/SettingsOverviewPanel.tsx:231-243` ([release walk](../RELEASE_WALK_2026-12-14.md)) | W17 |
| C15 | `Select Livestock Herd` opens over the setup card, so two headings stack | Setup, step 1 | Medium | open | W20 |
| C16 | The first read on a desktop was `Tier 5 · ~8 GB browser RAM · 4 CPU threads · 3586 MB` | Setup, 1280 | Medium | **CLOSED** by `2ad0df8db`: the card leads with plain words and keeps the measured numbers under `Measured here` | W21; register row `decision-first-run-device-card` |
| C17 | The marketing paragraph, the pre-alpha warning and the stats strip all come before `Your Livestock` | Home, landed | Low | open | W22 |
| C18 | A six-line `Backups & Portability` paragraph sits above a one-line memo | Memo | Low | **CLOSED** by `451587a24`: the long paragraph was already gone on fresh main; the short aside `Notes are saved on this device. Keep your own backup copy: Open Backup Hub.` now sits below the memo editor and its door still lands `/import-export/` on `01 · System Backup`; red-first test failed on the ordering assertion then 30/30 focused passed, browser at 390 × 844 and 1280 × 900 ([state page](./device-words-and-memo-2026-12-15.md)) | W23 |
| C19 | `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort`, `All Sexes` carry no explanation | Growth & Survival Lab (module hidden by HIDE-GROWTH-1, 2026-12-15) | Low | moot while hidden | W24 |
| C20 | Body condition offers `1`–`5` and `Custom (e.g. 1–9)` under them: two scales in one control | Bench | Low | **CLOSED** by this commit (BODY-CONDITION-TWO-SCALES-1): one 1–9 scale on Bench and the animal record, with `1–9 scale: 1 = thin, 5 = ideal, 9 = obese` beside the input, quick buttons 1–9 and stored scores shown on their own scale (`x/9` for new scores; `x/5` for old untagged scores by C22); red-first tests in `benchScreenFlows.render.test.tsx` and `herdRegistry.render.test.tsx`; seen in the built app at 390 × 844 and 1280 × 900 | W25 |
| C21 | Bench, Memo and Import / Export are not in the top bar (Growth is hidden by HIDE-GROWTH-1, 2026-12-15) | Top navigation, 1280 | Low | open | W26 |
| C22 | Body-condition scores saved before the two-scale change read back on the wrong scale: an old 3 showed as 3/9 | Animal record, Bench latest and queue row, reports/export | High | **CLOSED** by this commit (BCS-OLD-SCORES-1): each care-log score carries its own scale tag (new entries 9; untagged old entries read as 5); every display labels `BCS 3/5` or `BCS 7/9` (report rows `3.5/5` / `7.0/9`, averages split by scale); an old editable score shows `Saved on the old 1–5 scale. Enter a new score to move it to 1–9.`; stored numbers are never converted or rewritten; SQLite schema v18 adds `body_condition_scale` with default 0; red-first tests in `herdRegistry.render.test.tsx`, `benchScreenFlows.render.test.tsx`, `bench.test.ts`, `careAndBreedingWritesResiduals.test.ts`, `reportGenerators.test.ts`, `bcsOldScores.test.ts`, `snapshotRestoreRoundTrip.test.ts`, `schemaMigrations.test.ts`; seen in the built app at 390 × 844 and 1280 × 900 (old imported untagged 3 reads 3/5, new 7 reads 7/9, reload persists both; [state page](./bcs-old-scores-2026-12-15.md)) | BCS-OLD-SCORES-1 |

### What is left before the tag

No must is open. M8, M9 and M10 were fixed on a branch, seen in a browser at 390 and 1280 px through
`scripts/reachability.ts`, and marked closed in the commit that landed them — a local commit is not a
landing. The other seven musts are closed with the commit or the browser run that closed them, and the
two unproven proofs are proven at both widths. The 8 open can-waits above stay open on purpose, because
a friend loses seconds there and no record is wrong afterwards.

### What this list does not do

- It adds no requirement the walk and the register did not already name.
- It marks a row closed only with the commit or the browser run that closed it, never because a later
  commit touched the same file.
- It keeps the two proofs (M6, M7) as musts until they were exercised, because a promise nobody
  exercised is not a passing promise.
