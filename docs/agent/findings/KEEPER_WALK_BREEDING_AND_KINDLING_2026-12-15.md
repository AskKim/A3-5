SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Breeding and kindling

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked breeding and kindling as a keeper at phone width (390 × 844) and desktop width
(1280 × 900). The walk ran on the dev preview at `https://askkim.github.io/A3-5/`, whose Settings
page read `v0.1.0-alpha.3 · build B2xagrF_ · fffa874a · built 2026-12-15 07:07`; that build
includes the local `main` tip `cab132ddd` plus the later queue merge `fffa874a`, so the preview was
not older than main. I used a fresh workspace named `Breeding Walk` with Rabbit as the only
species, then added Briar (`BW-001`, Doe), Atlas (`BW-002`, Buck), and later Clover (`BW-003`) and
Daisy (`BW-004`). The local date was 2026-12-15. I fixed two copy-truth defects with red-first
tests; everything else below is a finding for Kim.

### Findings, most important first

1. **Fixed `02379da63` — the doe's record now has a door to start a breeding and see her breeding.**
   Screen: Herd → animal record (Briar), at 390 and 1280. The record offers `Pedigree Tree`,
   `.HTM / PDF`, `Birth Cert`, `Edit`, `+ Add Photos`, `Growth Chart`, `Log Weight / Care` — and
   nothing about breeding or kindling. There is no `Log breeding` / `Start a breeding` control,
   no line naming her Bred status, due date, or kindling date, and no way to open her pairing from
   her own page. A keeper must leave the record, open `Breeding` (top bar on desktop, bottom bar on
   a phone) and pick the doe again from the `Dam (Doe)` dropdown. After kindling, the record adds
   `Recorded Kits (4): Briar Kit #1 (BW-001-K1) · …` under `Direct Lineage`, but still names no
   breeding, due date, kindling date, or litter. The brief's first step, "open a doe's record,
   start a breeding", cannot be done from the record.
2. **Fixed `02379da63` — reopening an already-kindled litter and pressing `Save Outcome` updates its kits, not a second set.** Screens: `Update Kindling: Briar × Atlas` and Herd, at 390 (the code path has no
   width branch). Briar × Atlas was kindled with 4 live kits; Herd showed `Active (6)` with four
   kits. I opened `Log Kindling / Counts` again and pressed `Save Outcome` without changing a
   field. The modal closed with the toast `Litter updated & 4 kit records created.` and Herd grew
   from `Active (6)` / `Viewing 1–6 of 6` to `Active (10)` / `Viewing 1–10 of 10`, listing
   `Briar Kit #1`, `Briar Kit #1-2`, `Briar Kit #2`, `Briar Kit #2-2`, `Briar Kit #3`,
   `Briar Kit #3-2`, `Briar Kit #4`, `Briar Kit #4-2`. The reopened form also showed the checkbox
   ticked and the line `4 kit records will be added to your herd.` even though those four records
   already existed. Separately, when I changed Live Born from 4 to 0 and back to 4 on the reopened
   litter, saving showed `Duplicate Ear Tattoo / ID detected for same sex within Rabbit` for Rows
   #1–#4, each matching the same litter's own kit (`Briar Kit #1 (BW-001-K1)` and so on), with
   `Type override to allow duplicate Ear Tattoo / ID(s)` as the only way past it.
3. **Fixed `02379da63` — a future kindling date is refused with one plain sentence.**
   Screens: `Update Kindling` modal, `Rabbit Breeding & Kindling Ledger`, Herd and the kit record,
   at 390 and 1280. With today 2026-12-15 and the expected kindling at 2027-01-15, I typed
   `2027-01-25` (41 days after today). The only response was a status line,
   `Jan 25, 2027 is 10 days after the due date (Jan 15, 2027).` Pressing `Save Outcome` succeeded:
   toast `Litter updated & 4 kit records created (shifted 3 post-birth chores to 2027-01-25).`;
   the ledger row read `Bred Dec 15, 2026 · Due Jan 15, 2027 · Kindling: Jan 25, 2027 · 4 live /
   0 stillborn / 0 weaned`; and four kit records were created with `DOB Jan 25, 2027`, a future
   birth date. The app already refuses a kindling before the bred date
   (`Kindling cannot come before the breeding date.`); it has no guard against a date after today.
4. **Fixed `02379da63` — the empty-date refusal prints once, beside the field.**
   Screen: `Update Kindling` modal, at 390 and 1280. Clicking `Save Outcome` with `Kindled`, Live
   Born `4` and an empty `Actual Kindling Date` leaves the modal open and shows
   `Pick the actual kindling date before saving.` three times: the muted helper already under the
   date before any click, a red alert under the same date field, and a second red alert inside the
   `Review Kit Names, Ear Tattoo / IDs & Sex` block. The field also has no `aria-invalid` for the
   empty date. With an empty date and 0 live / 0 stillborn, the first response is the zero-kit
   confirmation, whose second line says `Nothing has been saved yet. It will be recorded as
   Kindled with 0 live and 0 stillborn.` — yet `Yes, no kits — save it` cannot save while the date
   is blank; the date refusal appears instead.
5. **Open, low — the four count inputs fall out of line at 390.**
   Screen: `Update Kindling` modal at 390 (not at 1280). The row uses four equal columns; at 390
   each input is 73 px wide and the labels wrap. `Fostered (kits, +in/−out)` wraps to three lines
   and pushes its input 22 px below `Live Born`, `Stillborn` and `Weaned`. At 1280 all four sit on
   one baseline and read cleanly.
6. **Open, low — a re-edited litter can hide its counts while its kits stay.**
   Screen: `Rabbit Breeding & Kindling Ledger` at 390 (code path width-independent). Daisy × Atlas
   was kindled at the future date with 2 live kits, giving the ledger line
   `Daisy × Atlas · Kindled · COI 0.00%` / `Bred Dec 15, 2026 · Due Jan 15, 2027 · Kindling:
   Jan 25, 2027 · 2 live / 0 stillborn / 0 weaned`. I reopened it, set Live Born and Stillborn to
   0, and confirmed `Yes, no kits — save it`. The ledger row then showed only `Bred Dec 15, 2026 ·
   Due Jan 15, 2027 · Kindling: Jan 25, 2027` with no counts at all, because the line prints counts
   only when live or stillborn is above zero (`BreedingLedgerSection.tsx:168`). The outcome save
   only creates kit records and never removes any, so the two kits made a minute earlier stay in
   the Herd while the litter reads 0 live / 0 stillborn.
7. **Open, low — the pairing logger keeps both parents and the date after a save.**
   Screen: `Rabbit Pairing & Cage-Side Logger` at 390 and 1280. After `Log Rabbit Breeding`
   succeeded, the toast read `Logged Atlas × Briar and cascaded 6 chores.`, the form still showed
   `Atlas (BW-002)` and `Briar (BW-001)` selected, the auto-cascade preview still listed all six
   chores, and `Log Rabbit Breeding` stayed enabled; a second press would log the same pairing
   again. After a full reload the form opened blank (`Select a Buck…`, `Select a Doe…`).
8. **Open, low — `Upcoming Kindlings & Active Pairings` keeps listing a Kindled litter.**
   Screen: Species hub, at 390 and 1280. After kindling, the pulse strip said `Kindlings
   1 active` and the `Upcoming Kindlings & Active Pairings` block showed `Briar × Atlas ·
   Kindled · COI 0.00%` / `Bred Dec 15, 2026 · Kindling: Jan 25, 2027 · 4 live Kits`. A finished
   kindling sits under an "Upcoming" heading. If a nursing litter is meant to stay active until
   weaned, the heading and status need to say so.
9. **Fixed `41e014e2e` — the kit record said "Parents are missing" beside both named parents.**
   Screen: Herd → kit record, at 390 and 1280. Every kit read `Wright COI 0.00% (Outcross)` /
   `2/14 3-gen (14%) · incomplete pedigree`, then `Inbreeding: 0% only means no shared ancestor was
   found in the generations this herd records. Parents are missing, so this is not proof they are
   unrelated.` — directly above `Direct Lineage` which named `Sire (Buck) Atlas (BW-002)` and
   `Dam (Doe) Briar (BW-001)`. Both parents were recorded; the grandparents were not. It now says
   `Earlier generations are missing, …` when both parents are recorded and keeps `Parents are
   missing, …` when they are not.
10. **Fixed `41e014e2e` — the kindling dialog promised "in the dam's hutch" for every dam and
    species.** Screen: `Update Kindling` modal, kit draft list, at 390 and 1280. The old line read
    `Each kit joins the Herd as Kit on the birth date, in the dam's hutch, and becomes Junior at
    6 months for Rabbit (set per species in Settings).` Briar had no cage or pen recorded and her
    kits were created with no location; the app copies the dam's location only when she has one
    (`cageLocation: dam?.cageLocation || ''`), and the screen works for species that have no hutch.
    It now reads `… on the birth date, in the dam's cage or pen when one is recorded, and becomes
    Junior at 6 months for Rabbit (set per species in Settings).`

### Doors and exact words

- The doe's record is reached from `Herd` → tap the row `Briar` / `BW-001` / `Doe · · Active`; its
  own controls are `Back to Rabbit Herd`, `Move to Archived`, `Move Species`, `Pedigree Tree`,
  `.HTM / PDF`, `Birth Cert`, `Edit`, `+ Add Photos`, `Growth Chart` and `Log Weight / Care`.
- Breeding is reached from `Breeding` in the top bar (desktop) or bottom bar (phone), from the hub
  button `Open Breeding Lab` or its pairings block, and from the keyboard shortcut `B`. The screen
  is headed `Rabbit Pairing & Cage-Side Logger` and says `Select or quick-type a Buck and Doe to log
  the pairing and auto-schedule workspace tasks.`
- With the pair picked the checkbox reads `Auto-cascade 6 Master Task List chores (Expected
  Kindling: Jan 15, 2027)` and lists `Palpation Check: Briar (× Atlas)` (Dec 29, 2026),
  `Place Nestbox: Briar (× Atlas)` (Jan 12, 2027), `Expected Kindling Check & Kit Count: Briar
  (× Atlas)` (Jan 15, 2027), `Remove & Clean Nestbox: Briar (× Atlas)` (Feb 5, 2027),
  `Rebreed Readiness Check: Briar` (Feb 12, 2027) and `Wean Kits: Briar (× Atlas)` (Feb 26, 2027).
  The submit button is `Log Rabbit Breeding`.
- After saving, the ledger is `Rabbit Breeding & Kindling Ledger (1)`; its row reads
  `Briar × Atlas · Bred · COI 0.00%` / `Bred Dec 15, 2026 · Due Jan 15, 2027` with buttons
  `Log Kindling / Counts` and `Breeding Cert`.
- The hub says `Rabbit Herd 2 (2 active)`, `Kindlings 1 active`, `Open Chores 6`; its block
  `Upcoming Kindlings & Active Pairings` says `Calculated from 31-day Rabbit gestation`, has
  `Open Breeding Lab`, and lists `Briar × Atlas` / `Bred · COI 0.00%` / `Bred Dec 15, 2026 ·
  Expected Kindling: Jan 15, 2027`.
- Tasks (`Open Chores` on the hub) says `6 open · 0 done. Overdue chores first; tick one off or
  link it to an animal.` and lists the same six cascade chores with their dates.
- `Breeding Calendar` opens `Breeding Calendar — Rabbit` / `Rabbit Breeding & Moon Calendar`.
  December 2026 read `Month Events: 2 / Due: 0 / Kindlings: 0 / Chores: 1 / Wean targets: 0 /
  Bred: 1`, marked Dec 15 `Bred` and Dec 29 `Palp`, and the selected-day panel said
  `WORKSPACE SCHEDULE (1) / Bred: Briar × Atlas / Status: Bred`.
- `Log Kindling / Counts` opens the dialog `Update Kindling: Briar × Atlas`. It asks, in order:
  `Status` (default `Kindled`), `Actual Kindling Date` (blank, with the helper `Pick the actual
  kindling date before saving.`), `Live Born (kits)`, `Stillborn (kits)`,
  `Fostered (kits, +in/−out)`, `Weaned (kits)` (all `0`), a folded `Ultrasound Confirmation
  (Optional)` (closed for Rabbit), `Stud / Service Fee` (`No Service Fee`), `Litter Weight-Gain
  Milestones (lbs)` with `+21d`, `+42d`, `+56d`, `Custom`, the ticked checkbox
  `Add these kits to the herd as animals` with `0 kit records will be added to your herd.`,
  then (once live kits are above zero) `Review Kit Names, Ear Tattoo / IDs & Sex`, a notes box,
  and the buttons `Breeding Cert`, `Cancel`, `Save Outcome`.

### What each step did

1. **Start a breeding.** I opened Briar's record; it had no breeding control. I used `Breeding`
   instead, picked `Atlas (BW-002)` and `Briar (BW-001)`; the Breeding Date defaulted to today
   (`12/15/2026`) and Initial Status to `Bred Today / Confirmed Fall-Offs`; `Log Rabbit Breeding`
   was disabled until both parents were chosen. On save the toast read `Logged Atlas × Briar and
   cascaded 6 chores.` and the ledger showed the row. The form kept both parents after the save.
2. **Where the breeding is listed and how due shows.** After a reload the ledger still showed
   `Briar × Atlas · Bred · COI 0.00% / Bred Dec 15, 2026 · Due Jan 15, 2027`. The hub block showed
   `Expected Kindling: Jan 15, 2027` and the pulse strip showed `Kindlings 1 active`. Tasks listed
   `Expected Kindling Check & Kit Count: Briar (× Atlas) · Due Jan 15, 2027` plus the other five
   chores. The calendar marked the bred day and its selected day panel named `Status: Bred`. The
   doe's record showed nothing about the breeding. `Home` (All Species) showed `Gestations 1` and
   an empty `Workspace Agenda — Next 7 Days` because the first chore was 14 days out.
3. **Enter a kindling: the litter, the kits, the counts.** With Live Born set to 4 the dialog
   filled four draft rows: `Briar Kit #1` / `BW-001-K1` / Doe, `Briar Kit #2` / `BW-001-K2` /
   Buck, `Briar Kit #3` / `BW-001-K3` / Doe, `Briar Kit #4` / `BW-001-K4` / Buck, under `Each kit
   joins the Herd as Kit …`. Saving with a date created 4 kit records, shifted 3 post-birth chores
   (`Remove & Clean Nestbox`, `Rebreed Readiness Check`, `Wean Kits`) from the due date to
   12/15/2026 + birth date offsets, and showed the toast. Herd then read `Active (6)`, `Kits (4)`;
   each kit is `Kit`, has `Sire (Buck) Atlas (BW-002)` and `Dam (Doe) Briar (BW-001)`, and the
   note `Auto-registered from Atlas × Briar litter.`
4. **Getting a field wrong.**
   - **Empty date.** Save was refused; the same sentence appeared three times (finding 4). A
     zero-kit litter with an empty date went to the zero-kit confirmation first.
   - **Future date.** A date after today was accepted with only a >7-day-from-due warning
     (finding 3); the kits were created with the future birth date.
   - **A litter with no kits.** 0 live / 0 stillborn opened the confirmation `0 live and 0
     stillborn means no kits at all. Is that what happened?` with `Go back and fix the counts` and
     `Yes, no kits — save it`. Confirming saved and closed; the ledger then printed no count line
     (finding 6).
5. **Both widths.** At 390 the modal fills the width; Save/Cancel sit below the long body, reachable
   by scrolling. At 1280 the modal is centred and 900 px tall; counts align on one row. The hub,
   Tasks, ledger and calendar render without sideways page scroll at both widths (`390` scrollWidth
   380; `1280` scrollWidth 1280). The count-row misalignment is 390 only (finding 5).

### What this walk did not check

- A kindling date before the bred date (the code has the refusal sentence; it was not exercised in
  the browser).
- Ultrasound fields, litter weight milestones, fostering counts, stud/service fees, breeding
  certificates, the `Breeding Tick Sheet`, and the `Bring in kindling records (CSV)` card.
- Other species (Rabbit only), a real phone or screen reader, another browser, offline behaviour,
  or any hidden-module switch.
- The local build's copy fixes were looked at on the local dev server, not on the public preview
  (the preview does not have commit `41e014e2e` until it lands).

### Screenshots

The 390 × 844 set:

- [Onboarding: workspace](../state/breeding-kindling-walk-2026-12-15/390-01-onboarding-workspace.png)
- [Onboarding: species](../state/breeding-kindling-walk-2026-12-15/390-02-onboarding-species.png)
- [Onboarding: records](../state/breeding-kindling-walk-2026-12-15/390-03-onboarding-records.png)
- [Home after setup](../state/breeding-kindling-walk-2026-12-15/390-04-home-after-setup.png)
- [Add-doe form](../state/breeding-kindling-walk-2026-12-15/390-05-add-doe-form.png)
- [Herd with two animals](../state/breeding-kindling-walk-2026-12-15/390-06-herd-two-animals.png)
- [Doe record, no breeding door](../state/breeding-kindling-walk-2026-12-15/390-07-doe-record-no-breeding-door.png)
- [Breeding screen, empty](../state/breeding-kindling-walk-2026-12-15/390-08-breeding-empty.png)
- [Breeding screen, pair picked](../state/breeding-kindling-walk-2026-12-15/390-09-breeding-pair-filled.png)
- [Breeding saved](../state/breeding-kindling-walk-2026-12-15/390-10-breeding-saved.png)
- [Hub, active pairing](../state/breeding-kindling-walk-2026-12-15/390-11-hub-active-pairing.png)
- [Tasks, six cascade chores](../state/breeding-kindling-walk-2026-12-15/390-12-tasks-cascade.png)
- [Breeding calendar at 390](../state/breeding-kindling-walk-2026-12-15/390-13-breeding-calendar-modal.png)
- [Kindling modal, top](../state/breeding-kindling-walk-2026-12-15/390-14-kindling-modal-top.png)
- [Kindling modal, bottom](../state/breeding-kindling-walk-2026-12-15/390-15-kindling-modal-bottom.png)
- [Zero-kit confirmation](../state/breeding-kindling-walk-2026-12-15/390-16-kindling-zero-kits-confirm.png)
- [Empty-date error, three copies](../state/breeding-kindling-walk-2026-12-15/390-17-kindling-empty-date-error.png)
- [Future-date warning](../state/breeding-kindling-walk-2026-12-15/390-18-kindling-future-date-warning.png)
- [Future-date kindling saved](../state/breeding-kindling-walk-2026-12-15/390-19-kindling-future-saved.png)
- [Herd with six animals](../state/breeding-kindling-walk-2026-12-15/390-20-herd-six-animals.png)
- [Kit record, old COI sentence](../state/breeding-kindling-walk-2026-12-15/390-21-kit-record.png)
- [Herd after reopening and saving the kindled litter](../state/breeding-kindling-walk-2026-12-15/390-22-herd-after-outcome-reopen-save.png)
- [Tasks after kindling](../state/breeding-kindling-walk-2026-12-15/390-23-tasks-after-kindling.png)
- [Reopened litter, duplicate-ID alert against its own kits](../state/breeding-kindling-walk-2026-12-15/390-24-reopen-kindled-litter-duplicate-ids.png)
- [Daisy breeding saved](../state/breeding-kindling-walk-2026-12-15/390-25-breeding-saved-daisy.png)
- [Zero-kit save, ledger hides counts](../state/breeding-kindling-walk-2026-12-15/390-26-zero-kits-saved.png)
- [Fixed “cage or pen when one is recorded” line at 390](../state/breeding-kindling-walk-2026-12-15/390-27-fix-kit-join-copy.png)
- [Fixed “Earlier generations are missing” line at 390](../state/breeding-kindling-walk-2026-12-15/390-28-fix-kit-coi-copy.png)

The 1280 × 900 set:

- [Breeding screen at 1280](../state/breeding-kindling-walk-2026-12-15/1280-01-breeding-screen.png)
- [Breeding pair picked at 1280](../state/breeding-kindling-walk-2026-12-15/1280-02-breeding-pair-filled.png)
- [Breeding saved at 1280](../state/breeding-kindling-walk-2026-12-15/1280-03-breeding-saved.png)
- [Hub active pairings at 1280](../state/breeding-kindling-walk-2026-12-15/1280-04-hub-active-pairings.png)
- [Tasks cascade at 1280](../state/breeding-kindling-walk-2026-12-15/1280-05-tasks-cascade.png)
- [Breeding calendar at 1280](../state/breeding-kindling-walk-2026-12-15/1280-06-breeding-calendar.png)
- [Doe record at 1280, no breeding door](../state/breeding-kindling-walk-2026-12-15/1280-07-doe-record.png)
- [Kindling modal at 1280](../state/breeding-kindling-walk-2026-12-15/1280-08-kindling-modal-top.png)
- [Zero-kit confirmation at 1280](../state/breeding-kindling-walk-2026-12-15/1280-09-kindling-zero-kits-confirm.png)
- [Kit drafts at 1280](../state/breeding-kindling-walk-2026-12-15/1280-10-kindling-kit-drafts.png)
- [Empty-date error at 1280](../state/breeding-kindling-walk-2026-12-15/1280-11-kindling-empty-date-error.png)
- [Future-date warning at 1280](../state/breeding-kindling-walk-2026-12-15/1280-12-kindling-future-date-warning.png)
- [Kindling saved at 1280](../state/breeding-kindling-walk-2026-12-15/1280-13-kindling-saved.png)
- [Herd after kindling at 1280](../state/breeding-kindling-walk-2026-12-15/1280-14-herd-after-kindling.png)
- [Kit record at 1280, old COI sentence](../state/breeding-kindling-walk-2026-12-15/1280-15-kit-record.png)
- [Fixed COI line at 1280](../state/breeding-kindling-walk-2026-12-15/1280-16-fix-kit-coi-copy.png)
- [Fixed kit-join line at 1280](../state/breeding-kindling-walk-2026-12-15/1280-17-fix-kit-join-copy.png)

## PART 2 — FOR AI / DEVELOPERS

Method: cloud browser Playwright against `https://askkim.github.io/A3-5/` at 390 × 844 and
1280 × 900; fresh workspace `Breeding Walk` (`Rabbit`; animals `Briar` `BW-001`, `Atlas` `BW-002`,
`Clover` `BW-003`, `Daisy` `BW-004`). Preview build `fffa874a` built 2026-12-15 07:07 (local
`main` `cab132ddd` at the walk start; preview was ahead of main). The browser's local date was
2026-12-15. Post-fix look on the local dev server (base `/`, banner `uncommitted changes`) at
390 × 844 and 1280 × 900. Branch: `freebuff/d77fe0720e10dece75edee1d`.

| Step | Result | What I did and what the app said |
| --- | --- | --- |
| Doe record door | Fixed `02379da63` (was Finding 1) | Herd → `Briar`; record controls `Back to Rabbit Herd`, `Move to Archived`, `Move Species`, `Pedigree Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`, `+ Add Photos`, `Growth Chart`, `Log Weight / Care`; no breeding control or due line |
| Start and save breeding | Pass; sticky form Finding 7 | `Breeding` → `Atlas (BW-002)` × `Briar (BW-001)`; date default `2026-12-15`; status default `Bred`; six preview chores; toast `Logged Atlas × Briar and cascaded 6 chores.`; ledger `Briar × Atlas · Bred · COI 0.00%` / `Bred Dec 15, 2026 · Due Jan 15, 2027`; parents kept after save, cleared on reload |
| Where it is listed | Pass | Ledger row; hub `Upcoming Kindlings & Active Pairings` (`Expected Kindling: Jan 15, 2027`); pulse `Kindlings 1 active`; Tasks six dated chores; calendar `Bred: 1`, Dec 15 `Bred`, Dec 29 `Palp`; Home `Gestations 1`, agenda empty |
| Kindling fields and order | Pass | `Update Kindling: Briar × Atlas`: Status, Actual Kindling Date (blank), Live Born, Stillborn, Fostered, Weaned, folded Ultrasound, Fee, Milestones, `Add these kits to the herd as animals`, kit drafts, notes, `Breeding Cert` / `Cancel` / `Save Outcome` |
| Empty date | Fixed `02379da63` (was Finding 4) | Refused; `Pick the actual kindling date before saving.` × 3 (muted helper, date-cell alert, draft-block alert); zero-kit confirmation came first when counts were 0/0 |
| Future date | Fixed `02379da63` (was Finding 3) | `2027-01-25` accepted with only status `Jan 25, 2027 is 10 days after the due date (Jan 15, 2027).`; saved; toast `Litter updated & 4 kit records created (shifted 3 post-birth chores to 2027-01-25).`; kits `DOB Jan 25, 2027` |
| Litter with no kits | Pass with Finding 6 | `0 live and 0 stillborn means no kits at all. Is that what happened?` / `Nothing has been saved yet. It will be recorded as Kindled with 0 live and 0 stillborn. If that is wrong, go back and type the counts.`; buttons `Go back and fix the counts`, `Yes, no kits — save it`; confirmed save closed; ledger hid counts |
| Reopen and save | Fixed `02379da63` (was Finding 2) | Reopen `Log Kindling / Counts` on a kindled 4-kit litter → `Save Outcome` → toast `Litter updated & 4 kit records created.`; Herd `Active (10)`, `Briar Kit #1-2` … `#4-2`; changing count to 0 then 4 shows duplicate IDs against the litter's own kits |
| Widths | Pass except Finding 5 | 390: count inputs 73 px wide, Fostered input 22 px lower; 1280: one row aligned; no sideways page scroll at either width |

### Fixed findings and their proof

1. **Kit-record COI caveat — commit `41e014e2e`.**
   - **Failing-first tests:** `names earlier generations, not missing parents, when both parents are
     recorded` and `still says parents are missing when an animal has no parents recorded` in
     `src/components/__tests__/animalProfileView.render.test.tsx`. The first failed on the old
     copy (`Unable to find an element with the text: /Earlier generations are missing/`).
   - **Fix:** `src/components/herd/AnimalProfileView.tsx:808-812` checks
     `activeAnimal.sireId && activeAnimal.damId` and says `Earlier generations are missing, so this
     is not proof they are unrelated.` when both parents exist, keeping `Parents are missing, …`
     when they do not.
   - **Browser look:** local dev build at 390 and 1280 on a kit with a logged litter
     (`Sire Atlas (FL-002)`, `Dam Briar (FL-001)`), showing `Earlier generations are missing,
     so this is not proof they are unrelated.` (`390-28-fix-kit-coi-copy.png`,
     `1280-16-fix-kit-coi-copy.png`).

2. **Kindling kit-join sentence — commit `41e014e2e`.**
   - **Failing-first test:** the existing `says what a Junior Kit is under the offspring list` in
     `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` was extended to require
     `when one is recorded` and no `hutch`; it failed first with the old sentence
     `… in the dam's hutch, and becomes Junior at 6 months …`.
   - **Fix:** `src/components/breeding/LitterOutcomeModal.tsx:804-809` now reads `Each kit joins the
     Herd as Kit on the birth date, in the dam's cage or pen when one is recorded, and becomes
     Junior at …`, matching `cageLocation: dam?.cageLocation || ''` in
     `src/hooks/workspaceStore/useBreeding.ts` and the `Cage / Pen Location` field.
   - **Browser look:** local dev build at 390 and 1280 in the kindling modal with one live kit
     (`390-27-fix-kit-join-copy.png`, `1280-17-fix-kit-join-copy.png`).

3. **Doe record breeding door — commit `02379da63`.**
   - **Failing-first tests:** `animalProfileView.render.test.tsx` (breedings section, due/kindling
     dates, `Start a breeding` / `Open breeding` callbacks) and `herdScreenStoreProps.test.ts`
     (`openBreeding` mapping); the new cases failed before the props and section existed.
   - **Fix:** `AnimalProfileView.tsx` renders the `Breeding` section when a doe has pairings;
     `HerdScreen.tsx`, `herdScreenStoreProps.ts` and `routes/herd.tsx` wire `Start a breeding` to
     Breeding with `preselectedGrowthAnimalIds`; `useBreedingBindings.tsx` consumes that key to
     preselect the dam.
   - **Browser look:** `breeding-kindling-fixes-2026-12-15/390-01-doe-record-breeding-door.png`,
     `390-02-breeding-dam-preselected.png`, `390-07-doe-record-due-kindling.png`,
     `1280-01-doe-record-due-kindling.png`.

4. **Re-saving a kindled litter updates its kits — commit `02379da63`.**
   - **Failing-first tests:** `breeding.test.ts` (`updates the existing kit records on a second
     outcome save instead of creating a second set`) failed with 8 animals and 4 extra kit
     records; `breedingScreen.deep.render.test.tsx` failed on the reopened prefill and copy.
   - **Fix:** `listBreedingLitterKits` and `planLitterKitRecords` in
     `src/domain/animalConflicts.ts`; `updateBreedingOutcomeAction` in
     `src/hooks/workspaceStore/useBreeding.ts` updates existing kits and reports `updated`;
     `useBreedingBindings.tsx` prefills and excludes the litter's own kits from the tattoo check.
   - **Browser look:** `breeding-kindling-fixes-2026-12-15/390-05-reopened-kindled-litter.png`,
     `390-06-herd-after-resave.png`, `1280-02-reopened-kindled-litter.png`,
     `1280-05-herd-after-resave.png`.

5. **Future kindling date refused — commit `02379da63`.**
   - **Failing-first tests:** `breedingDateValidation.test.ts` (`kindlingAfterTodayError` returns
     the plain sentence after today and null on/before today) and `breeding.test.ts` (`refuses a
     kindling date after today and writes no kits or chores`) failed before the guard existed.
   - **Fix:** `KINDLING_FUTURE_MESSAGE` and `kindlingAfterTodayError` in
     `src/domain/models/breedingDateRules.ts`; enforced in `submitOutcome` and shown once in
     `LitterOutcomeModal.tsx`.
   - **Browser look:** `breeding-kindling-fixes-2026-12-15/390-03-future-date-refused.png`,
     `1280-03-future-date-refused.png`.

6. **Empty-date message printed once — commit `02379da63`.**
   - **Failing-first tests:** `breedingDateValidation.test.ts` and
     `breedingScreen.deep.render.test.tsx` (`prints the empty-date sentence once beside the field`)
     failed with three copies and no `aria-invalid`.
   - **Fix:** `LitterOutcomeModal.tsx` keeps one date-field message with `aria-invalid` and
     `aria-describedby`, and suppresses the duplicate draft-block alert for the date messages.
   - **Browser look:** `breeding-kindling-fixes-2026-12-15/390-04-empty-date-once.png`,
     `1280-04-empty-date-once.png`.

### Code paths behind the open findings

- **Doe record.** `src/components/herd/AnimalProfileView.tsx` renders the profile header, actions
  and cards; it has no breeding action or breeding summary. `Recorded Kits` is built from the
  offspring list on the reverse parent link only. Breeding lives in
  `src/components/BreedingScreen.tsx` (route `breeding`) and the hub's
  `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx`.
- **Reopen-and-save kits.** `openOutcomeModal` in `src/components/breeding/useBreedingBindings.tsx`
  resets `outOffspringDrafts` to `[]` and `setOutAddKitsToHerd(true)` while the live count stays,
  so the dialog says `N kit records will be added to your herd.` on a litter that already made them.
  `submitOutcome` sends `registerJuniorCount: regCount` with `offspringDrafts: undefined` when the
  draft list is empty. `updateBreedingOutcomeAction` in `src/hooks/workspaceStore/useBreeding.ts`
  computes `effectiveCount = Math.min(16, liveCeiling, askedFor)` and creates kits without checking
  `existing.offspringCreated` or an existing litter's offspring. Changing the live count regenerates
  drafts with the same default tattoos, and `hasLitterTattooConflict` compares them against the
  stored animals, which includes the litter's own kits.
- **Future kindling date.** `LitterOutcomeModal.tsx` only computes `birthGapWarning` when
  `gapDays > 7`; `submitOutcome` checks empty date and `kindlingBeforeBreedingError`, and
  `src/domain/models/breedingDateRules.ts` has no rule or sentence for a date after today.
- **Empty date.** The same sentence comes from the static
  `{needsBirthDate && !outBirthIso && …}` helper in `LitterOutcomeModal.tsx`, the
  `outConflictError` paragraph under the date input, and the `outConflictError` block inside the
  draft list; `submitOutcome` sets `outConflictError` to the same text. The zero-kit check runs in
  the form `onSubmit` before `submitOutcome`.
- **Count row at 390.** `LitterOutcomeModal.tsx` renders the four counts in
  `grid grid-cols-4 gap-2 text-xs` with no aligned label height; the longer `Fostered (kits,
  +in/−out)` label wraps and pushes its input down.
- **Hidden counts.** `BreedingLedgerSection.tsx:168` prints counts only when
  `b.liveCount > 0 || b.stillbornCount > 0`; `updateBreedingOutcomeAction` only creates kits, never
  deletes them.
- **Sticky logger.** `handleLogSubmit` in `useBreedingBindings.tsx` clears notes, fee and
  quick-typed names, but leaves `sireId`, `damId` and `bredDateIso` as they were.
- **Hub Kindled row.** The hub passes `activeGestations` to `SpeciesBreedingsBlock`; a Kindled
  record with live kits stays in that list.

### Checks run on the walk branch

| Command | Exit | Result |
| --- | --- | --- |
| `npx vitest run src/components/__tests__/animalProfileView.render.test.tsx src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` (red first) | 1 | 2 failed / 118 passed: new COI sentence and new kit-join line missing |
| same two suites after the fix | 0 | 120 passed (35 + 85) |
| `npx tsc --noEmit` | 0 | pass |
| `npm run build` | 0 | pass; entry 380.89 kB, precache 128 entries / 4409.56 KiB |
| `npm run verify:chunks` | 0 | PASS — 108 chunks, 620 static edges, 0 cycles, largest code chunk 372 KiB, precache 128 entries / 4412 KiB, boot 25 chunks / 1203 KiB |
| `npm run verify:gates` | 0 | PASS — 56 gates, after running `npm run rules:load`, `npm run knowledge:write` and `npm run plans:index -- --write` |

Landing state is recorded in the wire entry for this walk.
