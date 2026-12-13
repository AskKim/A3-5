SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The friend-ready floor for the V3 tag

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

The V3 tag is not "the MVP is finished". It is the first build a friend can dogfood without wasting
their time on things an agent could have caught. So this page holds one thing only: the short list of
defects that would waste a friend's time, each marked **must be true before the tag** or **can wait**,
and each marked done once it is.

Every row comes from something already written down: the 26 findings of
[`KEEPER_WALK_2026-12-13.md`](./KEEPER_WALK_2026-12-13.md), the two proofs that walk did not take, and
the open register rows. Nothing here is a new requirement, and nothing here is a new feature.

**All ten musts are closed.** Seven were closed before this landing. The seventh, the three live
screens with no page, closed by Kim's ruling of 2026-12-13: Shows went out of sight, Tasks kept its place
as a real module with its own page, and E-Legs was switched off while the legs an animal earned stayed on
the animal. Three more came from the first-time keeper's walk
([`WALK_FIRST_TIME_KEEPER.md`](./WALK_FIRST_TIME_KEEPER.md)) and were fixed on 2026-12-13: the dead end
on home, the parent fields hidden behind a collapsed group, and a red ARBA card on a herd that never
asked for ARBA. One can-wait row (the first-run device card) is also closed.

The must list is short on purpose. Each must either misleads a friend about their own records, is a
dead end they cannot get out of, or was a promise nobody had exercised. The 21 can-waits are real and
still open: a friend loses seconds there, not trust.

## PART 2 — FOR AI / DEVELOPERS

The evidence column names the walk finding (`W1`…`W26`) or the "Not walked" proof it came from. A row
marked **can wait** is not a bug someone said was fine; it is a bug whose cost is seconds.

### Must be true before the tag (10 — all closed)

| # | What a friend would hit | Screen or path | How bad | State | Source |
| --- | --- | --- | --- | --- | --- |
| M1 | Records a kit as a breeding parent: the Sire and Dam pickers listed the litter | Breeding → `Sire (Buck)` / `Dam (Doe)` | High | **CLOSED** by `2ad0df8db`: parent pickers drop non-adults (the early-breeding warning stays a warning), with tests in `breedingScreen.deep.render.test.tsx` | W6 |
| M2 | Reads `Inbreeding: 0% means the parents are unrelated` on an animal whose parents are simply not recorded, and breeds on that 0% | Animal page → Wright COI block | — | **CLOSED** by this commit: when the pedigree is incomplete and the COI is zero, the sentence now reads "0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated." Seen in a browser at 390 and 1280 px on `2/14 3-gen (14%) · incomplete pedigree` | W10 |
| M3 | Types an acquisition cost, saves, and the number appears on no screen; the field is also two taps deep in a collapsed section | Animal editor → `More details (optional)` → cost | High | **CLOSED** by `18e46672d`: the cost field now sits inside `ModuleOwned moduleId="economics"`, and economics is hidden in this build, so the app stops asking for a number it never shows. The value an animal already holds is kept. Proved by `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` (2 of its 3 cases failed before the change) | W13 |
| M4 | Opens Tasks, Shows or E-Legs: each is switched on and each answers `This page is not here`; E-Legs keeps `/herd/` as its address, so it cannot be bookmarked or reloaded | `/tasks/`, `/shows/`, `/e-legs/` | High | **CLOSED** by `05e4a3b15` and `cc1c9ad12`. Shows is off (`05e4a3b15`: module hidden, hub card removed, the herd leg button moved to the hidden `leg-entry` stub). Tasks has its own page (`cc1c9ad12`: `tasks` is in `DEEP_LINKABLE_ROUTE_NAMES`, so the build writes `dist/tasks/index.html`, with its prerender copy, head sentence and Android route list). E-Legs is off (`cc1c9ad12`: module `hidden`, no `/e-legs/` page written, the certificate viewer behind `ModuleOwned moduleId="e-legs"`, the herd control inside the hidden `leg-entry` stub) and the legs stay on the animal. Seen in a browser on the built app: `/tasks/` reloads as `Tasks — Rabbit` at 390 and 1280 px with no sideways scroll; the herd screen shows no legs word or button at either width; `/e-legs/` answers the not-found page | W18 |
| M5 | Met the 404 page at phone width: it laid out at 980 px and every link pointed at `/Pedigree/…` while this build serves at `/` | The 404 document at any wrong address, 390 px | High | **CLOSED** by `2ad0df8db`: the page carries a viewport meta and follows Vite's resolved base (`%SITE_BASE%`) | W19 |
| M6 | Restores a backup they made earlier: `Confirm & Replace Workspace Data` was never pressed | Import / Export → `Restore / Replace (.JSON / .ZIP)` → inspector → confirm | Unproven | **CLOSED** — proven in a browser at 390 and 1280 px: the app's own `Complete Archive (.ZIP)` of 293 animals was restored over an emptied workspace, toast `Restored 293 animals & 1 photo from ZIP backup.` and `Restored archive "pedigree-archive-2026-12-13-112107.zip".`, workspace back to `293 animals · 3 breedings`, no sideways scroll | Walk, "Not walked" 1 |
| M8 | Lands after setup and cannot act: the screen says "Register your first animal when you are" with no button, the species card is 1,304 px down at 390, and the expanded device card fills the first screen at 1280 | Home, first screen after setup, 390 and 1280 | High | **CLOSED** by `6a70371f2`: an empty workspace opens with a "Register your first animal" card and button above the sample nudge and the device card — 179 px at 390, 155 px at 1280, inside the first screen. Seen in a browser at both widths | First-time walk row 1 |
| M9 | Adds a second animal as the first one's parent and finds no parent field: Sire and Dam sat inside "More details (optional) — pedigree, registry numbers and notes", collapsed and 1,048 px down the dialog, and the summary never said "parent" | Animal editor, 390 and 1280 | High | **CLOSED** by `49e9f1073`: the pickers sit on the open form under a heading that says **Parents** ("Parents (Rabbit Only)" as the label), the details group keeps genetics, registry numbers and notes. Seen at both widths with no details group opened, Flint selectable as the Sire | First-time walk row 5 |
| M10 | A herd of two meets a red "ARBA Registration Blockers Detected (15 3-gen nodes)" card and "Fill the red boxes to clear it": a rule the keeper never switched on, read as a fault | Pedigree, any young herd | High | **CLOSED** by `75412efa8`: the note is neutral, headed "ARBA registration readiness — N 3-gen nodes not filled", and says it is information about the tree, not an error. No `workspace-danger` class or child at 390 or 1280 | First-time walk row 11 |
| M7 | Reloads the app with no network | Any route, network cut, reload | Unproven | **CLOSED** — proven in a browser at 390 and 1280 px: with the worker active and the context offline, `/herd/` reloaded and showed the herd (`Active (11)`, `Archived (282)`), no sideways scroll | Walk, "Not walked" 3; register row `release-offline-reload` |

### Can wait (21 — 2 closed, 19 open)

Each of these costs a friend seconds, a tap or a sentence that reads wrong. None of them misleads a
record or strands a friend.

| # | What a friend would hit | Screen | How bad | State | Source |
| --- | --- | --- | --- | --- | --- |
| C1 | The first herd row starts ~770 px down; at 844 px tall no animal is on screen | Herd, 390 | Medium | open | W1 |
| C2 | `Bucks` and `Does` count the litter, and `Kits` counts it again | Herd chips | Medium | open | W2 |
| C3 | `Juniors (0)` drops to a second line by itself | Herd chips | Low | open | W3 |
| C4 | `Add Rabbit` and `Register First Rabbit` sit one above the other and open the same form | Herd, empty | Low | open | W4 |
| C5 | `Register First Rabbit` on the dashboard goes to `/herd/` and stops | Dashboard, empty workspace | Medium | open | W5 |
| C6 | `Turn on the Economics module…` names a switch that only Admin holds | Breeding, `Initial Status` | Medium | open | W7 |
| C7 | `+21d`, `+42d`, `+56d`, `Custom` sit under the date field with nothing saying they set the kindling date | Breeding → Log Kindling | Low | open | W8 |
| C8 | The record's own facts start ~430 px down; weight and inbreeding are cut by the bottom bar | Animal page, 390 | Medium | open | W9 |
| C9 | The wool panel asks for IAGARB scores on a New Zealand Red | Animal page below the care log | Low | open | W11 |
| C10 | `Earned Official Show Leg (+1 leg)` sits beside `Save Entry` with no sign whether it also saves | Animal page → Log Weight / Care | Low | open | W12 |
| C11 | The tree is below the fold; the chart starts at `Fit 31%` | Pedigree, 390 | Medium | open | W14 |
| C12 | `ARBA Registration Blockers Detected (15 3-gen nodes)` reads as an error on any young herd | Pedigree, no parents | Medium | **CLOSED** by `75412efa8` and raised to **M10**, because a friend reads it as a fault in their own records | W15 |
| C13 | The banner sends a friend to `Settings → Backups & Import` for the `.ZIP`, which lives in the hub — and prints that line on the hub itself | Backup banner, every screen | Medium | open | W16 |
| C14 | `Developer` under Quick Launchers does nothing | Settings, 390 | Medium | open | W17 |
| C15 | `Select Livestock Herd` opens over the setup card, so two headings stack | Setup, step 1 | Medium | open | W20 |
| C16 | The first read on a desktop was `Tier 5 · ~8 GB browser RAM · 4 CPU threads · 3586 MB` | Setup, 1280 | Medium | **CLOSED** by `2ad0df8db`: the card leads with plain words and keeps the measured numbers under `Measured here` | W21; register row `decision-first-run-device-card` |
| C17 | The marketing paragraph, the pre-alpha warning and the stats strip all come before `Your Livestock` | Home, landed | Low | open | W22 |
| C18 | A six-line `Backups & Portability` paragraph sits above a one-line memo | Memo | Low | open | W23 |
| C19 | `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort`, `All Sexes` carry no explanation | Growth & Survival Lab | Low | open | W24 |
| C20 | Body condition offers `1`–`5` and `Custom (e.g. 1–9)` under them: two scales in one control | Bench | Low | open | W25 |
| C21 | Bench, Growth, Memo and Import / Export are not in the top bar | Top navigation, 1280 | Low | open | W26 |

### What is left before the tag

Nothing on this list is open. Every must is closed with the commit or the browser run that closed it,
and the two unproven proofs are now proven at both widths. What is left before the tag is not a defect
on this page: it is the release steps. The 19 can-waits above stay open on purpose, because a friend
loses seconds there and no record is wrong afterwards.

### What this list does not do

- It adds no requirement the walk and the register did not already name.
- It marks a row closed only with the commit or the browser run that closed it, never because a later
  commit touched the same file.
- It keeps the two proofs (M6, M7) as musts until they were exercised, because a promise nobody
  exercised is not a passing promise.
