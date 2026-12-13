SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The friend-ready floor for the V3 tag

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

The V3 tag is not "the MVP is finished". It is the first build a friend can dogfood without wasting
their time on things an agent could have caught. So this page holds one thing only: the short list of
defects that would waste a friend's time, each marked **must be true before the tag** or **can wait**.

Every row comes from something already written down: the 26 findings of
[`KEEPER_WALK_2026-12-13.md`](./KEEPER_WALK_2026-12-13.md), the two proofs that walk did not take, and
the open register rows. Nothing here is a new requirement, and nothing here is a new feature.

**7 must, 21 can wait.** The must list is short on purpose. Each must either misleads a friend about
their own records, is a dead end they cannot get out of, or is an unproven promise the app's front page
makes for them. Everything else — a screen that needs a scroll, a sentence that reads wrong, a button
label — is real, and it can wait, because a friend loses seconds there, not trust.

None of the 7 is true today; each one is a fix or a ruling, never a feature. That is what makes the tag
reachable: the tag waits on five fixes and two proofs, and on no new screen.

Three of the seven already have a register row, so they need no new question to you:
`decision-keeper-money-visibility`, `decision-three-open-screens-without-a-page`, and
`decision-first-run-device-card`. **No new register row was added by this list** — nothing on it needs a
ruling you have not already been asked for.

## PART 2 — FOR AI / DEVELOPERS

The evidence column names the walk finding (`W1`…`W26`) or the "Not walked" proof it comes from. A row
marked **can wait** is not a bug someone said was fine; it is a bug whose cost is seconds.

### Must be true before the tag (7)

| # | What a friend would hit | Screen or path | How bad | Why it is not "can wait" | Source |
| --- | --- | --- | --- | --- | --- |
| M1 | Records a kit as a breeding parent: after a litter, the Sire and Dam pickers list the kits, so a kit can be logged as a buck or a doe | Breeding → `Sire (Buck)` / `Dam (Doe)` pickers | High | The friend's pedigree then holds a false parent, and nothing on screen says so | W6 |
| M2 | Reads `Inbreeding: 0% means the parents are unrelated` on a young animal whose parents are simply not recorded, and breeds on that 0% | Animal page → Wright COI block (sentence in `src/components/herd/AnimalProfileView.tsx:782`) | Medium by the walk's scale, High by its own definition | The walk calls a record-misleading sentence High; that sentence is what decides a pairing | W10 |
| M3 | Types an acquisition cost, saves, and the number appears on no screen; the field is also two taps deep in a collapsed section | Animal editor → `More details (optional)` → cost | High | Money in and never out is the trust defect the walk ranked second; the fix may be "stop asking", which is your ruling | W13 |
| M4 | Opens Tasks, Shows or E-Legs: each is switched on and each answers `This page is not here`; E-Legs keeps `/herd/` as its address, so it cannot be bookmarked or reloaded | `/tasks/`, `/shows/`, `/e-legs/` | High | A live door into a dead end. Either the page exists or the screen is switched off — both are small | W18 |
| M5 | Meets the 404 page at phone width: it lays out at 980 px, prints tiny text, and every link points at `/Pedigree/…` while this build serves at `/` | The 404 document at any wrong address, 390 px | High | It is the page a friend lands on when they mistype, and every escape it offers is wrong | W19 |
| M6 | Restores a backup they made earlier. The walk opened the inspector and read it; `Confirm & Replace Workspace Data` was never pressed | Import / Export → `Restore / Replace (.JSON / .ZIP)` → inspector → confirm | Unproven, not "Medium" | "Two is one, one is none" is the promise; a friend who cannot get their records back has lost them | Walk, "Not walked" 1 |
| M7 | Reloads the app with no network. No airplane-mode reload was ever taken in this pass | Any route, network cut, reload | Unproven, not "Medium" | Offline-first is the product's first sentence; the install and the deep-link answers are checked, the keeper's own reload is not | Walk, "Not walked" 3; register row `release-offline-reload` (soft) |

### Can wait (21)

Each of these costs a friend seconds, a tap or a sentence that reads wrong. None of them misleads a
record or strands a friend.

| # | What a friend would hit | Screen | How bad | Source |
| --- | --- | --- | --- | --- |
| C1 | The first herd row starts ~770 px down; at 844 px tall no animal is on screen | Herd, 390 | Medium | W1 |
| C2 | `Bucks` and `Does` count the litter, and `Kits` counts it again, so a friend cannot tell stock from young stock | Herd chips | Medium | W2 |
| C3 | `Juniors (0)` drops to a second line by itself | Herd chips | Low | W3 |
| C4 | `Add Rabbit` and `Register First Rabbit` sit one above the other and open the same form | Herd, empty | Low | W4 |
| C5 | `Register First Rabbit` on the dashboard goes to `/herd/` and stops; the same button there works | Dashboard, empty workspace | Medium | W5 |
| C6 | `Turn on the Economics module…` names a switch that only Admin holds, and this build ships no Admin | Breeding, `Initial Status` | Medium | W7 |
| C7 | `+21d`, `+42d`, `+56d`, `Custom` sit under the date field with nothing saying they set the kindling date | Breeding → Log Kindling | Low | W8 |
| C8 | The record's own facts start ~430 px down; weight and inbreeding are cut by the bottom bar | Animal page, 390 | Medium | W9 |
| C9 | The wool panel asks for IAGARB scores on a New Zealand Red | Animal page below the care log | Low | W11 |
| C10 | `Earned Official Show Leg (+1 leg)` sits beside `Save Entry` with no sign whether it also saves | Animal page → Log Weight / Care | Low | W12 |
| C11 | The tree is below the fold; the chart starts at `Fit 31%` | Pedigree, 390 | Medium | W14 |
| C12 | `ARBA Registration Blockers Detected (15 3-gen nodes)` reads as an error on any young herd | Pedigree, no parents | Medium | W15 |
| C13 | The banner sends a friend to `Settings → Backups & Import` for the `.ZIP`, which lives in section 1 of the Import / Export hub — and prints that line on the hub itself | Backup banner, every screen | Medium | W16 |
| C14 | `Developer` under Quick Launchers does nothing: no navigation, no dialog | Settings, 390 | Medium | W17 |
| C15 | `Select Livestock Herd` opens over the setup card, so two headings stack | Setup, step 1 | Medium | W20 |
| C16 | The first read on a desktop is `Tier 5 · ~8 GB browser RAM · 4 CPU threads · 3586 MB` | Setup, 1280 | Medium | W21; register row `decision-first-run-device-card` |
| C17 | The marketing paragraph, the pre-alpha warning and the stats strip all come before `Your Livestock` | Home, landed | Low | W22 |
| C18 | A six-line `Backups & Portability` paragraph sits above a one-line memo | Memo | Low | W23 |
| C19 | `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort`, `All Sexes` carry no explanation | Growth & Survival Lab | Low | W24 |
| C20 | Body condition offers `1`–`5` and `Custom (e.g. 1–9)` under them: two scales in one control | Bench | Low | W25 |
| C21 | Bench, Growth, Memo and Import / Export are not in the top bar; they are reachable only from dashboard cards or a Settings launcher | Top navigation, 1280 | Low | W26 |

### What this list does not do

- It adds no requirement the walk and the register did not already name.
- It does not mark a screen "can wait" because someone else said so; it marks it that way because a
  friend loses seconds there and no record is wrong afterwards.
- It keeps the two unproven proofs (M6, M7) as musts, because a promise nobody exercised is not a
  passing promise. If either is proven before the tag, it comes off this list with its evidence.
