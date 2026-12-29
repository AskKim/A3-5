SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screen reader on, flows walked: Herd list, care note and Back; then Breeding Record and certificate

First walk build: production keeper build **ee5f3914 / index-8rlZJ6Vi.js**, `builtAt`
`2026-12-29T11:05:40.608Z` (`dist/build.json`, `dev false`, base `/`). That stamp applies to every
exact word quoted in Part 1 and Part 2. Second walk build: merged `origin/main` commit
`de0358518`, production keeper build **de035851 / index-BK4xfV_7.js**, `builtAt`
`2026-12-29T11:43:45.843Z` (`dist/build.json`, `dev false`, base `/`). That stamp applies to Part 3.
Neither walk changed app code; the fix record at the end of Part 1 names the later fixes to the first walk.

## PART 1 — FOR HUMANS

The cloud VM has no screen reader, so the announcements below are read from the browser's own
accessibility tree (Chromium at 1024 × 693 in the Cloud browser). Role and accessible name are
quoted exactly as that tree gives them.

I walked one flow only: the Herd list, opened one animal (`Copper Creek Firestorm`), added one care
note (entry type `Journal Note`, short note `Coat check`, more details `Brushed and checked ears.`),
saved it, and pressed Back to the Herd list. The sample Rabbit herd was loaded first through
Getting Started (11 active animals).

### Numbered rows — screen reader announcements that read badly

1. **[ee5f3914 / index-8rlZJ6Vi.js] Herd list — animal row, role `button`.**
   Reads: `Open Copper Creek Firestorm, button`. Wrong: the name drops every visible row detail
   (`NZR-201`, `Sample`, `Buck · New Zealand — Red · Active`, `1y 4m`, `3G: 14/14`,
   `10 lb 4 oz`, `COI 0.0% · 14/14`); they read as nothing because the button's `aria-label`
   replaces the row text (the browser exposes the button's children as presentational). Every row
   does this (`Open Cinnamon Hollow Ember`, `Open Copper Creek Blaze`, and so on). **Fixed
   2026-12-29:** the button now reads `Open Copper Creek Firestorm, ear number NZR-201, Sample,
   Buck, New Zealand — Red, Active, 1 year 4 months old, 3-generation pedigree: 14 of 14
   ancestors filled, 10 lb 4 oz, COI 0.0%, 14 of 14 ancestors` (role `button`). The row layout and
   mouse click are unchanged.

2. **[ee5f3914 / index-8rlZJ6Vi.js] Herd list — row checkbox, role `checkbox`.**
   Reads: `Select Copper Creek Firestorm, checkbox, not checked`. Wrong: name missing the ear
   number (`NZR-201`), so two animals with the same name cannot be told apart when selecting rows.
   **Fixed 2026-12-29:** now reads `Select Copper Creek Firestorm, ear number NZR-201` (role
   `checkbox`, not checked).

3. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — Production Scorecard, `Last litter` value,
   role `definition`.**
   Reads: `95d ago`. Wrong: the unit is the bare letter `d`, read as a letter, not the word
   `days` (`95 days ago`). **Fixed 2026-12-29:** the `Last litter` definition now reads
   `95 days ago` (and on screen).

4. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — care form, `Entry date` field, role `Date`.**
   Reads its three spinbuttons as `Month Month`, `Day Day`, `Year Year`, and its picker button as
   `Show date picker Show date picker`. Wrong: each name is spoken twice. **Not fixable in the
   app:** these names come from the browser's native date control (Chromium's own `<input
   type="date">` accessibility tree), not from app markup, and the control was left alone.

5. **[ee5f3914 / index-8rlZJ6Vi.js] Animal screen — `Back`, role `button`.**
   Reads: `Back, button`. After activation, focus lands on the page body (`BODY`) and the screen
   reader announces nothing for the returned Herd screen except the polite live region
   `11 animals`; the `Herd` and `Herd list` headings are not announced. Wrong: reads as nothing;
   focus is lost after Back. **Fixed 2026-12-29:** after Back, focus lands on the opened animal's
   row button in the Herd list (here `Open Copper Creek Firestorm, ear number NZR-201, …`), and
   falls back to the `Herd list` heading (`#hl`) when that row is not shown.

### What read cleanly in this flow

Header links and icon buttons, the `Species:`, `Herd Status`, `Sex`, `Age`, `Sort herd list` and
`Herd breed view` comboboxes with their selected options, the search textbox name, `Save View`
(expanded state given), `Sample only (11)` and `No Photo Yet (10)` (`pressed` state given), `Bench`,
`Add Rabbit`, `Select All Shown (11)`, the `Previous animal` and `Next animal` labels (`Prev` and
`Next` text overridden by clear names), `Move to Archived`, `Move to Species`, `Pedigree`,
`Print or save PDF`, `Birth Certificate`, `Edit`, the parent and offspring buttons, the
`Lifetime Highlights` filter buttons (`aria-pressed` given) and the `Newest first` button (its name
states the current order), the `Edit` and `Delete` care-entry buttons, and the care form labels
`Care or weight log entry type`, `Entry date`, `Weight`, `Weight unit`, `Short note (optional)`,
`More details (optional)`, `Cancel` and `Save Entry`. `Save Entry` closes the form, returns focus to
`Log weight or care`, and announces `Journal Note logged.` in a status region.

### Count

- Numbered rows: **5**.
- Rows that read badly: **5 of 5** (the numbered rows list only what read badly).
- Rows fixed 2026-12-29: **4** (rows 1, 2, 3 and 5).
- Row left alone: **1** (row 4, the browser's native date control, not fixable in the app).
- Other flows opened: **none**.

### Fix record — 2026-12-29

Fixed on `436c9918c` plus the fix in a local working tree, production keeper build
**436c9918 + fix / index-Cn4izQ24.js**, `builtAt` `2026-12-29T11:29:08.458Z` (`dev false`,
base `/`), then landed through the Merge Train. Re-read by hand in Chromium's accessibility tree
(1024 × 693) on the sample Rabbit herd, same animal `Copper Creek Firestorm (NZR-201)`:

| Row | Old read | New read |
| --- | --- | --- |
| 1, Herd row button | `Open Copper Creek Firestorm, button` | `Open Copper Creek Firestorm, ear number NZR-201, Sample, Buck, New Zealand — Red, Active, 1 year 4 months old, 3-generation pedigree: 14 of 14 ancestors filled, 10 lb 4 oz, COI 0.0%, 14 of 14 ancestors`, role `button` |
| 2, Herd row checkbox | `Select Copper Creek Firestorm, checkbox, not checked` | `Select Copper Creek Firestorm, ear number NZR-201`, role `checkbox`, not checked |
| 3, Production Scorecard `Last litter` | `95d ago` | `95 days ago` |
| 5, `Back` from the Animal screen | focus on `BODY`, only `11 animals` in the live region | focus on the row button `Open Copper Creek Firestorm, ear number NZR-201, …` in the Herd list; `Herd list` heading (`#hl`) if the row is not shown |

Row 4 (`Month Month`, `Day Day`, `Year Year`, `Show date picker Show date picker`) is left
alone: those names come from Chromium's native date control.

Source changes: `src/components/herd/HerdListCard.tsx` (row button and checkbox names made from
the visible row details), `src/components/herd/ParentScorecardCard.tsx` (`days ago`), and
`src/components/herd/animalProfile/AnimalProfileTop.tsx` (Back focus return to the row, fallback
`#hl`). One new test in `src/components/__tests__/herdPanels.render.test.tsx` checks that the row
button name carries the ear number and row details; it failed before the fix. Existing row-name
queries were updated to the new names. No new screen, no new button, no change to what any
control does.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Build: `npm run build` on local HEAD `ee5f3914` (`origin/main` fetched first,
  `ee5f391455419e57cd123933e0bf0ac9ddb1cb74`). `dist/build.json` records entry
  `assets/index-8rlZJ6Vi.js`, `builtAt` `2026-12-29T11:05:40.608Z`, `dev false`; the page ran the
  same entry file.
- Served `dist/` with `python3 -m http.server 3003 --bind 0.0.0.0` through the chat preview
  hostname. Cloud browser Playwright tab at 1024 × 693; app opened at `/herd/`.
- Setup only: seeded the sample Rabbit herd through Getting Started (`Continue`, `Continue`, sample
  mode, `Finish setup`), which added 11 animals.
- Walked: Herd link (`/herd/`) → focused the `Open Copper Creek Firestorm` row button and pressed
  Enter (focus moved to the level-2 heading `Copper Creek Firestorm`) → `Log weight or care` →
  selected `Journal Note` in `Care or weight log entry type` → filled `Short note (optional)` with
  `Coat check` and `More details (optional)` with `Brushed and checked ears.` → `Save Entry`
  (status `Journal Note logged.`, focus back on `Log weight or care`) → `Back` (focus on `BODY`;
  live region `11 animals`).
- Announcements: Chromium DevTools Protocol `Accessibility.getFullAXTree` (role, accessible name,
  description, `pressed`/`expanded`/`selected`/`checked` properties); focus read from
  `document.activeElement`; live regions read from `[role="status"],[role="alert"],[aria-live]`.
- The walk itself took no screenshots and changed no app code or test; the fix record above is the later job.

### Source anchors

- Herd row button and checkbox `aria-label`: `src/components/herd/HerdListCard.tsx` (at the walk:
  `Select ${a.name}` and `Open ${a.name}`; fixed to the row details).
- `Last litter` value: `src/components/herd/ParentScorecardCard.tsx` (at the walk:
  `` `${scorecard.daysSinceLastLitter}d ago` ``; fixed to `day`/`days`).
- Care form date input and fields: `src/components/herd/HerdCareJournal.tsx` (date input with
  `id="care-log-date"` and label `Entry date`; native date control supplies the repeated
  sub-control names).
- Back button and focus: `src/components/herd/animalProfile/AnimalProfileTop.tsx` calls
  `store.setSelectedAnimalId(null)` through `src/components/BackControl.tsx`; at the walk no focus
  target was restored, so focus fell to `BODY`; fixed to focus the opened row or fall back to
  `#hl`. Herd list live region `11 animals`: `src/components/herd/HerdListCard.tsx`.
- Timeline filter group and sort button: `src/components/herd/AnimalTimelineSection.tsx` lines
  114–125 (`Newest first` / `Oldest first`) and 130–145 (`aria-pressed` filter buttons).
- Rule for the page's index row: `docs/README.md`; live-docs line: `docs/agent/LIVE_DOCS.txt`.

### Limits

- One flow only (Herd list → one animal → one care note → back), one animal, one fresh sample
  Rabbit workspace, one viewport (1024 × 693). Other flows and other entry types (`Weight Check`,
  `Health / Vet`, and the rest) were not walked.
- The browser's accessibility tree is the stand-in for a real screen reader; VoiceOver, NVDA,
  TalkBack and phone width were not used.
- The repeated date-field names in row 4 are Chromium's native date input behaviour, not app
  markup; they may differ in another browser or screen reader.
- No screenshots were taken, per the job.

## PART 3 — SECOND WALK (merged main): Breeding Record, two parents, log, ledger, certificate

Build walked: merged `origin/main` commit `de0358518`, production keeper build
**de035851 / index-BK4xfV_7.js**, `builtAt` `2026-12-29T11:43:45.843Z` (`dist/build.json`,
`dev false`, base `/`). This walk changed no app code and added no test. The same cloud browser
(Chromium at 1024 × 693) and sample Rabbit herd were used; role and name are quoted from the
browser accessibility tree.

### Four earlier fixes on this build

All four hold on the merged build, on the same animal `Copper Creek Firestorm (NZR-201)`:

- Row 1, Herd row button (role `button`): `Open Copper Creek Firestorm, ear number NZR-201,
  Sample, Buck, New Zealand — Red, Active, 1 year 4 months old, 3-generation pedigree: 14 of 14
  ancestors filled, 10 lb 4 oz, COI 0.0%, 14 of 14 ancestors`.
- Row 2, row checkbox (role `checkbox`, not checked): `Select Copper Creek Firestorm, ear number
  NZR-201`.
- Row 3, Production Scorecard `Last litter` (role `definition`): `95 days ago`.
- Row 5, `Back` (role `button`): focus lands on the opened row button in the Herd list with the
  full name above, not on `BODY`.

### Numbered rows — new flow (numbers continue from Part 1)

6. **[de035851 / index-BK4xfV_7.js] Breeding Record — `Breeding Date`, role `Date` (native browser
   control).** The field reads `Breeding Date` with value `2026-12-29`; its spinbuttons read
   `Month Month` (12), `Day Day` (29), `Year Year` (2026), and its picker button reads
   `Show date picker Show date picker`. Wrong: each sub-control name is said twice. Same cause
   as Part 1 row 4: Chromium's native `<input type="date">` accessibility tree, not app markup;
   not fixable in the app and left alone.
7. **[de035851 / index-BK4xfV_7.js] Breeding Record — Sire and Dam parent pickers, search
   `combobox` and selected-parent summary.** After picking an option from the `listbox` (`Sire
   (Buck) search results` / `Dam (Doe) search results`), focus stays on the empty search
   `combobox` (`Search Sire (Buck)` / `Search Dam (Doe)`). The chosen parent appears only as
   plain `text`: `Copper Creek Firestorm (NZR-201)` and `Copper Creek Crimson Clover (NZR-202)`.
   The polite live region that said `1 Sire (Buck) match` / `1 Dam (Doe) match` goes empty. The
   only `alert` reads `Sample parent selected — the offspring will be sample data too` /
   `Remove the sample parent to keep them as your own.` Wrong: no live message names the animal
   that was chosen or says a parent was selected, and the alert does not say which parent (sire
   or dam) or which animal it is about.
8. **[de035851 / index-BK4xfV_7.js] Breeding Record — Sire and Dam `Clear` buttons, role
   `button`.** Both buttons read `Clear`. Wrong: the name does not say which parent it clears;
   with both parents chosen there are two `Clear` buttons and no way to tell them apart.
9. **[de035851 / index-BK4xfV_7.js] Breeding Record — Sire and Dam `Or type a new name`
   buttons, role `button`.** Both buttons read `Or type a new name`. Wrong: the name does not
   say which parent field the button belongs to (sire or dam); the two buttons are identical.
10. **[de035851 / index-BK4xfV_7.js] Breeding Record — rest window and gestation units, role
    `button` and plain text.** The group `Minimum rest window for Rabbit` has buttons `14d`,
    `21d` (`pressed`), `30d`; the rest status paragraph reads `Rested — 95d since last litter`;
    the top fact line reads `Buck / Doe / Kit · 31d gestation`. Wrong: each unit is the bare
    letter `d`, read as a letter, not the word `days`; same defect as fixed Part 1 row 3.
11. **[de035851 / index-BK4xfV_7.js] Breeding Record — `Schedule tasks` preview, plain `text`.**
    The six tasks are exposed as one continuous text node: `Palpation Check: Copper Creek
    Crimson Clover (× Copper Creek Firestorm) Jan 12, 2027 Place Nestbox: Copper Creek Crimson
    Clover (× Copper Creek Firestorm) Jan 26, 2027 Expected Kindling Check & Kit Count: Copper
    Creek Crimson Clover (× Copper Creek Firestorm) Jan 29, 2027 Remove & Clean Nestbox: Copper
    Creek Crimson Clover (× Copper Creek Firestorm) Feb 19, 2027 Rebreed Readiness Check: Copper
    Creek Crimson Clover Feb 26, 2027 Wean Kits: Copper Creek Crimson Clover (× Copper Creek
    Firestorm) Mar 12, 2027`. Wrong: there is no `list` or `listitem` role, so each task is not a
    separate stop, and each date runs straight into the next task title. The checkbox itself
    reads cleanly: `Schedule 6 tasks (Expected Kindling: Jan 29, 2027)`, checked.
12. **[de035851 / index-BK4xfV_7.js] Breeding Record — ledger row `Breeding Certificate`
    buttons, role `button`.** All four ledger rows have a button named `Breeding Certificate`.
    Wrong: the name does not include the parents or date, unlike the sibling buttons `Record
    births / counts for Copper Creek Crimson Clover and Copper Creek Firestorm, bred Dec 29,
    2026` and `Delete breeding record for Copper Creek Crimson Clover and Copper Creek Firestorm,
    bred Dec 29, 2026`. Two records are for the same pair (bred Dec 29, 2026 and Nov 30, 2026),
    so the two `Breeding Certificate` buttons in a row are identical and cannot be told apart.
13. **[de035851 / index-BK4xfV_7.js] Breeding Certificate dialog — preview frame content, role
    `Iframe` named `Breeding Certificate — Copper Creek Crimson Clover × Copper Creek
    Firestorm`.** Inside the frame the only heading is level 1 `Breeding Certificate`. It then
    reads, in order: `The Free Pedigree Project · Rabbit Service Record Record ID:
    3ec934bc-a907-4c5a-94f7-7f6c930d9bd4 Sire (Buck) Copper Creek Firestorm`, the `strong`/`text`
    pairs `ID: NZR-201`, `Breed & Variety: New Zealand · Red`, `Reg # / GC #: REG-NZR-9201 ·
    GC-NZR-201`, `Breeder: Copper Creek Rabbitry`, `Owner: The Free Pedigree Project`; then `Dam
    (Doe) Copper Creek Crimson Clover` and the same five pairs; then one continuous text run:
    `Service / Bred Date Dec 29, 2026 Expected Kindling Jan 29, 2027 Actual Kindling Date Pending
    / Not recorded Breeding Status Bred Projected Inbreeding (COI) 12.50% Stud / Service Fee None /
    On-Site Pairing Kindling Outcome Awaiting Kindling Gestation Window 31 days Wean Target 42 days
    post-kindling I hereby certify that the doe identified above was bred to the buck listed above
    on Dec 29, 2026, and that the registration, tattoo, and parentage details recorded on this
    certificate are accurate to the best of my knowledge. Buck / Stud Owner Signature (The Free
    Pedigree Project) Date: _____________ Doe Owner / Witness Signature (The Free Pedigree
    Project) Date: _____________ The Free Pedigree Project Issued Dec 29, 2026`. Wrong: below the
    heading, `Sire (Buck)` and `Dam (Doe)` are plain text, not headings, and the fields from
    `Service / Bred Date` onward plus the certification and signature block are one unbroken
    text run with no list, table, or field grouping. Reading order is correct (title → service
    record → Record ID → sire → dam → dates and status → certification → signatures → issued
    date), but a screen reader cannot move by section or field and hears label and value run
    together for every field after the Dam block.

### Fix record — 2026-12-29 (Part 3)

Checked in Chromium's accessibility tree (1024 × 693) on the sample Rabbit herd, production keeper
build **56cdab82 / index-HW1oaIA0.js**, `builtAt` `2026-12-29T12:26:01.669Z` (`dev false`), same
pair `Copper Creek Firestorm (NZR-201)` and `Copper Creek Crimson Clover (NZR-202)`:

- Row 6 — left alone: the browser-native date field still reads `Month Month`, `Day Day`, `Year Year`, `Show date picker Show date picker`.
- Row 7 — Fixed: polite live region and `combobox` description read `Selected Sire (Buck): Copper Creek Firestorm, ear number NZR-201.` / `Selected Dam (Doe): Copper Creek Crimson Clover, ear number NZR-202.`.
- Row 8 — Fixed: the buttons read `Clear Sire (Buck)` and `Clear Dam (Doe)`.
- Row 9 — Fixed: the buttons read `Or type a new name for Sire (Buck)` and `Or type a new name for Dam (Doe)`.
- Row 10 — Fixed: buttons read `14 days`, `21 days` (`pressed`), `30 days`; paragraph reads `Rested — 95 days since last litter`; top line reads `Buck / Doe / Kit · 31 days gestation` (visible text unchanged).
- Row 11 — Fixed: `list "Scheduled tasks preview"` with six `listitem`s, one per task.
- Row 12 — Fixed: `Breeding Certificate for Copper Creek Crimson Clover and Copper Creek Firestorm, bred Dec 29, 2026` (and the same for every other ledger row, with pair and date).
- Row 13 — Fixed: `Sire (Buck)` and `Dam (Doe)` are headings level 2; the nine facts are `term`/`definition` pairs in one `dl`; the certification sentence and each signature line are separate `paragraph`s.

### What read cleanly in this flow

Header navigation, `Species:` combobox (`Rabbit (1 overdue)`), `Include Archived (282)`
checkbox, the `Search Sire (Buck)` and `Search Dam (Doe)` combobox names and their `listbox`
names (`Sire (Buck) search results`, `Dam (Doe) search results`), option names (`Copper Creek
Firestorm (NZR-201) · New Zealand Sample`, `Copper Creek Crimson Clover (NZR-202) · New Zealand
Sample`), the match count live region (`1 Sire (Buck) match`, `0 Dam (Doe) matches`) and the
no-match sentence (`No matching dam (doe) found for “Ruby”. Check the spelling or clear the
search, or type a new name.`), the `Minimum rest window for Rabbit` group name and the `pressed`
state on `21d`, the `Initial Status` combobox and its options, the `Breeding notes` textbox, the
`Schedule 6 tasks (Expected Kindling: Jan 29, 2027)` checkbox, `Log Rabbit Breeding` (disabled
until both parents are chosen), the sample-parent `alert` text itself, and the new ledger row
text: `Copper Creek Crimson Clover × Copper Creek Firestorm · Bred · Inbreeding (COI) 12.50%
Bred Dec 29, 2026 · Due Jan 29, 2027`.

After `Log Rabbit Breeding`, the polite `status` region reads `Logged Copper Creek Crimson Clover
× Copper Creek Firestorm and scheduled 6 tasks.` and has a `Dismiss` button; focus moves to the
level-2 heading `Rabbit Breeding Record`; the new record is the first row in the ledger region
`Breeding ledger records`. The certificate dialog opens as role `dialog` named `Breeding
Certificate — Copper Creek Crimson Clover × Copper Creek Firestorm`; focus moves to the button
`Zoom out preview`; its buttons read `Zoom out preview`, `96%`, `Zoom in preview`, `Share HTML
File`, `Save HTML File`, `Save PDF`, `Print`, `Close preview`; the note field is a textbox named
`Optional breeding certificate note`; the preview is a `region` named `Breeding Certificate —
Copper Creek Crimson Clover × Copper Creek Firestorm preview page, scrolls to the rest of the
sheet` holding the named `Iframe`. `Close preview` closes the dialog and returns focus to that
row's `Breeding Certificate` button.

### Answers to the four questions

- **Were the parents chosen?** No live message says so or names the chosen animal. After each
  pick, focus stays on the empty search `combobox`, the chosen name is plain `text`, the polite
  live region goes empty, and the only `alert` is the sample-parent warning, which names neither
  the parent side nor the animal. See row 7.
- **Was the breeding logged?** Yes. The polite `status` region reads `Logged Copper Creek Crimson
  Clover × Copper Creek Firestorm and scheduled 6 tasks.`, focus moves to the `Rabbit Breeding
  Record` heading, and the new ledger row shows `Bred Dec 29, 2026 · Due Jan 29, 2027`.
- **After the certificate opens, is its content readable in order?** Yes, in the preview frame's
  own tree: heading `Breeding Certificate` → service record and Record ID → `Sire (Buck)` → `Dam
  (Doe)` → Service / Bred Date through Wean Target → certification → signatures → `Issued Dec
  29, 2026`. The frame is named by its `Iframe` role; the content is not in the page's own tree
  until the frame is entered. Row 13 names the missing section and field grouping.
- **Do the four earlier fixes hold?** Yes, all four, with the reads listed above.

### Count (second walk)

- New numbered rows added: **8** (rows 6–13 on this page).
- New rows that read badly: **8 of 8**; rows 7–13 are app issues, row 6 is the browser's native
  date control (same cause as row 4, not fixable in the app).
- Earlier fixed rows that still fail: **0 of 4**; all four hold.
- New automated tests: **0**. App code changed: **none**.

### PART 3 — FOR AI / DEVELOPERS

- Build: `origin/main` fetched and fast-forwarded to `de0358518`
  (`de03585187103a8cd050e5a4b8b77944698f7a23`); `npm run build`; `dist/build.json` records entry
  `assets/index-BK4xfV_7.js`, `builtAt` `2026-12-29T11:43:45.843Z`, `dev false`; the page ran
  that entry file. Served `dist/` with `python3 -m http.server 3003 --bind 0.0.0.0` through the
  chat preview hostname. Cloud browser Playwright tab at 1024 × 693; fresh sample Rabbit herd
  seeded through Getting Started.
- Walked: Breeding Record link (`/breeding/`) → typed `Fire` in `combobox` `Search Sire (Buck)`,
  ArrowDown, Enter → typed `Ruby` in `combobox` `Search Dam (Doe)` (0 matches), then `Clover`,
  ArrowDown, Enter → `Breeding Date` left at default `2026-12-29`, `Initial Status` `Bred`,
  `Schedule tasks` checkbox left checked → clicked `Log Rabbit Breeding` → read the new first
  ledger row → clicked the first ledger `Breeding Certificate` button → read dialog and frame
  accessibility tree → clicked `Close preview` (focus returned to that button).
- Announcements: Chromium DevTools Protocol `Accessibility.getFullAXTree`; iframe content read
  with the frame's own Playwright aria snapshot; focus from `document.activeElement`; live
  regions from `[role="status"],[role="alert"],[aria-live]`.
- Anchors for a later fix job (not changed here): `src/components/SearchableParentPicker.tsx`
  (selected summary is a `div` with plain `span` and a `Clear` button without an `aria-label`;
  the live region around line 429 announces only match counts);
  `src/components/breeding/PairingLoggerSection.tsx` (rest-window buttons render `{days}d`;
  rested line renders the bare `d`; schedule preview is one `div` per task with two `span`s);
  `src/components/breeding/BreedingLedgerSection.tsx` (`Breeding Certificate` button has no
  `aria-label`, while `Record births / counts` and `Delete breeding record` do); certificate
  preview iframe has a `title`, and its body uses plain `div`s with `strong` labels only in the
  Sire and Dam detail blocks.
- Limits: one new flow only (Breeding Record → pick sire and dam → log → ledger row →
  certificate); one species (Rabbit), one fresh sample workspace, one viewport. The AX tree is a
  stand-in for a real screen reader. Only the `Rested` state, sample parents, and the default
  `Bred` status were walked; the `resting` state, non-sample parents, and the certificate's
  `Share HTML File`, `Save HTML File`, `Save PDF`, and `Print` actions were not opened. No
  screenshots were taken.
