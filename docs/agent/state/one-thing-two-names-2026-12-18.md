SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — One thing, two names, 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Idle shape 23 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: one thing, two names. This page
lists keeper-facing pairs where the same idea has two different names, with the screen of each.

**Tier A, look-and-record, then wording fix (2026-12-19).** Kim's rulings are folded into the table in
PART 2. The wording fix chat applied them to keeper-facing app copy and tests, one landing per group.
The earlier 2026-12-16 walk is in
[`docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-16.md).
The walk notes below describe the 2026-12-18 build; the status block says what changed after it.

**Round status (2026-12-19):** all 24 pairs are either ruled or set aside; C9 follows C1.
**Rulings source:** Kim through Bea in the Dev chat box, 2026-12-18 20:48 to 21:34 Central;
follow-ups from Kim in the Buffy chat, 2026-12-19 morning; folded 2026-12-19. The rulings table
below quotes her plain words where they are the ruling.

**Wording fix applied (2026-12-19):**

- Applied on keeper screens, with tests: A1 `Add Rabbit`; A2 `Save Rabbit`; A3 `Add Task`
  (confirmed by Kim 2026-12-19); A4 `Clear outdated and overdue tasks`;
  A5 `Breeding Record`; A6 typed phrase `erase everything` (already matched); A7 `Import/Export`;
  A8 `Herd` (Herd CSV buttons, exporters heading and button, `Import Herd (.CSV)`, `Herd Review`);
  A9 kept pair `Restore to Active Herd` / `Move to Archived`.
- B1: weight fields say `Weight`; Add/Edit Rabbit has the weight unit drop-down and per-species
  default. **Follow-up ruling (2026-12-19):** weight unit drop-downs go everywhere, including
  Bench, Care Journal and Bench Quick Add, and Bench controls must stay roomy for winter gloves.
  Not built this round; queued as the next separate fix round. **Gap stands:** Bench, Care Journal
  and Bench Quick Add still have no weight unit drop-down, so their label is `Weight` only.
- B3: `Birth Date` on app screens. `DOB` remains on printed pedigrees, binders and report tables
  where space is tight, as the ruling allows.
- B4: `ID` with per-species hints on app screens, Herd sort `Sort: ID`, warning `· ID to fix`,
  search `Name, ID, breed…`, exporter schema `ID`. **Follow-up ruling applied (2026-12-19):**
  printed PDFs, binders, reports and show documents now say `ID` instead of `Tattoo / ID`,
  `Tattoo / Ear #`, `Ear #`, `Ear Tattoo` or `ID / Tattoo`; `DOB` and `ID` stay where space is
  tight. The ARBA ear-number exception stays only where a label really names an ARBA ear number;
  CSV format columns such as `Ear_Tattoo` and importer aliases keep their old header names for
  data compatibility. Calendar export copy now says `Animal ID:`.
- B5: parent fields show `Sire (Buck)` / `Dam (Doe)` in Add/Edit Animal and Bench Quick Add; the
  sex field offers `Buck`, `Doe` and `Unknown`. Parent-conflict alerts still say `Linked Sire` /
  `Linked Dam` without the parenthetical (they are alert text, not a field control).
  **Follow-up ruling (2026-12-19):** `Linked Sire` / `Linked Dam` in alerts stays as is and is not
  essential to change. If a parenthetical is ever added, it is added per species (`Buck` / `Doe`
  only where that species uses those words). No wording change this round.
  **Applied (2026-12-19, B5 wording round):** parent labels now read one helper
  (`getSpeciesParentLabels`). Built-in species with distinct keeper words keep the parenthetical
  (Rabbit, Goat, Sheep, Swine / Pig, Cattle, Guinea Pig / Cavy, Chinchilla, Ferret, Alpaca, Cat);
  Dog uses the plain label because its preset words are generic Male/Female; custom or unknown
  species use the plain label as the safe default. Open species list: custom or unknown species
  not in the built-in preset table; all 11 built-in species are settled. `Linked Sire` / `Linked Dam`
  stay as written. See [`parent-labels-b5-2026-12-19.md`](./parent-labels-b5-2026-12-19.md).
- C1 applied: archive labels and messages use `Archived`, `Archived (storage box for records)`
  and `Archived (records box)`. **Follow-up ruling (2026-12-19):** `Retired` is a flag like the soft
  and hard cull flags. A retired animal is `Active` by default, stays in the parent lists when
  adding an animal, and only leaves the list for adding a new breeding pair. The `Herd Status`
  drop-down keeps `Active` / `Archived` / `Retired` as it is today (B2 stays untouched). The stored
  status model now follows the ruling: status `Retired` no longer counts as archived, so a retired
  animal stays Active until the owner archives it. Its only list effect is that it stays out of new
  breeding pairs. Still open: how the Retired flag displays (the editor's `Herd Status` select
  still lists `Retired` because B2 was set aside; the animal header prints the raw stored status).
- C2: `Update Kindling`, `Litter Records Spreadsheet`, `Avg per Kit`, `Breeding & BreedingEvent`
  `Ledger`; kindling is the act, litter the group, kits the individuals.
- C3: `Task` is the word; keeper-facing `Chore` strings are replaced across screens, toasts,
  export names, calendar copy, printed task list, metadata and tests. `Agenda` remains allowed for
  the Calendar view. Internal code identifiers, comments and technical README headings still use
  `chore`; they are not keeper copy.
- C5 applied (2026-12-19): backup status and reminder copy says `backup` / `saved`; `A spreadsheet is
  not a backup` matches; internal rolling and pre-upgrade labels use `Snapshot`. Kim's definitions:
  a backup is a file that comes out of the app and goes back into the same keeper's app; an export
  goes out to a different keeper's app; an import comes in from something else, often another app
  such as a calendar; a snapshot is the automatic backup the app makes. The Import/Export Hub,
  Settings and About reminders, `AboutModal.tsx`, help documentation (including quick-start lines)
  and tests now use `Downloadable Backups`, `Complete Backup (.ZIP)`, `Complete Backup + Binders
  (.ZIP)` and `Photos Folder Backup (N) (.ZIP)`. Zip format names and JSON keys are unchanged.
- C7: `Memo Pad` on Home, the Memo screen, the animal editor and the animal profile.
- C9 follows C1; no separate pair and no separate copy change.
- Set aside and untouched: B2, C4, C6, C8, C10.
- This wording fix was checked by source read, focused vitest tests, `tsc` and `verify:gates`. It
  was not re-walked in the browser. Hidden modules are not in the keeper build. Some screens were
  source-read or render-tested only: Delete Animal, import review, pre-upgrade snapshot and the
  recovery vault. The 2026-12-19 follow-up ruled wording is strings and tests only and was not
  re-walked in the browser.

**How I walked.** Production keeper build from `npm run build` on `HEAD` `9580512c8` (entry
`assets/index-D7aCa1OD.js`, built `2026-12-18T22:41:34.209Z`), served from a copy of `dist/` and
walked in the cloud browser at 390 × 844. One seeded Rabbit sample workspace (293 animals, 3
breedings, 7 chores) was viewed: Home, Species Hub (Dashboard), Herd Active and Archived, an active
and an archived animal record, Add Rabbit Record, Edit Animal, Breeding, the kindling dialog, Bench,
Tasks, Memo Pad, Pedigree, Settings, Import / Export Hub and About. Strings marked *source read* were
not opened in the browser.

**What changed since 2026-12-16:** the weight label now says `pounds and ounces` on both the editor
and Bench (the old `Weight (decimal lbs)` vs `Weight Check (lbs)` conflict is gone), the Herd filter
now lists `Active (11)`, `Archived (282)`, `All`, `Bucks`, `Does`, `Adults`, `Juniors`, `Kits`, and
the Settings erase box moved to the page bottom with the same two wordings. The conflicts below were
in the 2026-12-18 build; Kim's rulings are in PART 2 and the wording fix status above says what
changed after the walk.

## PART 2 — FOR AI / DEVELOPERS

### Pairs — same action named two ways

| # | Exact wording | Screen and control |
| --- | --- | --- |
| A1 | `Add Rabbit` / `Add Rabbit Record` | Herd header button / Add Rabbit dialog heading and dialog name |
| A2 | `Save Rabbit` / `Save this rabbit` | Add Rabbit Record visible button / same button's accessible name |
| A3 | `Add a chore` / `Add Chore` | Tasks screen button / Dashboard `Rabbit Master Task List` button |
| A4 | `Clear overdue tasks` / `Clear outdated tasks` | Tasks screen button / Dashboard `Rabbit Master Task List` button |
| A5 | `Breeding` / `Open Breeding Lab` / `Breeding Lab` / `Rabbit Pairing & Breeding Notes` | nav item and Breeding page title / Dashboard pairings block button / Shortcuts list / Breeding logger heading |
| A6 | `Start over: erase everything in this browser` / `Erase everything in this browser` | Settings danger-zone heading / Settings confirmation button |
| A7 | `Open Backup Hub` / `Import / Export Hub` / `Open Import / Export Hub (Backups, Restore & Sync)` / `Import / Export & Backup` / `Import & Export Hub` | Settings button and Memo Pad footer sentence / hub header title and Home card / Home card button / Settings Quick Launchers / About dialog |
| A8 | `Herd Records Spreadsheet (.CSV)` / `Herd Roster Spreadsheet` / `Export Rabbit Herd Roster Spreadsheet (.CSV)` / `Import Herd Roster (.CSV)` | Import / Export Hub `System Backup` button / Exporters card heading / Exporters button / Imports button |
| A9 | `Restore to Active Herd` / `Move to Archived` | archived animal record button / active animal record button |

### Pairs — same field named two ways

| # | Exact wording | Screen and control |
| --- | --- | --- |
| B1 | `Weight (pounds and ounces)` / `Weight Check (pounds and ounces)` / `Weight` | Add Rabbit Record and Edit Animal weight field / Bench quick-add label / animal record read-only field |
| B2 | `Herd status` / `Herd Status` | Herd filter label (options `Active (11)`, `Archived (282)`, `All`, `Bucks (5)`, `Does (6)`, `Adults (7)`, `Juniors (4)`, `Kits (0)`) / Add Rabbit Record and Edit Animal field (options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`) |
| B3 | `Birth Date` / `DOB` | Add Rabbit Record and Edit Animal field / animal record line `DOB Jul 26, 2025`, and Herd sort `Sort: Newest DOB` |
| B4 | `Ear Tattoo / Tag ID` / `Ear Tattoo / ID` / `Ear #` / `Tattoo / ID` / `Name, ID, breed…` | Add Rabbit Record and Edit Animal field / Herd sort `Sort: Ear Tattoo / ID` / Herd card warning `· Ear # to fix` / exporter schema line and printed pedigree / Herd search placeholder |
| B5 | `Sire (Buck)` and `Dam (Doe)` / `Buck` and `Doe` | Add Rabbit Record and Edit Animal parent fields / Sex buttons and Herd filter `Bucks (5)`, `Does (6)` |

### Pairs — same object or status named two ways

| # | Exact wording | Screen and control |
| --- | --- | --- |
| C1 | `Archived (282)` and `· Archived` / `Retired` / `Archived (Pedigree Retained)` / `Archived / Non-Active (Retain for Pedigrees Only)` / `Cull — remove from breeding` | Herd filter and row badge / row and archived record header / archived record header / Add Rabbit Record and Edit Animal checkbox / same section |
| C2 | `Kindling` / `Litter` / `Kits` / `Offspring` | Breeding heading `Rabbit Breeding & Kindling Ledger (3)`, dialog heading `Update Kindling: …` and button `Log Kindling / Counts` / dialog name `Update Litter Outcome` / dialog fields `Live Born (kits)` and `Add these kits to the herd as animals`, animal record `Recorded Kits (3)` / Breeding hint `Add offspring to herd` and button `Add weaned kits to the herd`, exporter `Kindling & Litter Records Spreadsheet` |
| C3 | `Task` / `Chore` / `Agenda` | Home `Week Ahead — Next 7 Days`, `Export Agenda .ICS (2)`, `Due / Overdue Task`; Dashboard `Rabbit Master Task List`; Tasks `Tasks — Rabbit`; Bench `Chore Date`; Home and Dashboard tile `Open Chores`; Home alert button `Do Tasks` |
| C4 | `Care Journal` / `Care Log` / `Care` | animal record `Weights & Care Journal` / Bench `Quick Bench Note (optional — saves to this animal's Care Log)` / animal record button `Log Weight / Care` |
| C5 | `Backup` / `Export` / `Archive` / `Snapshot` | Import / Export Hub `System Backup`, `Complete Archive (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Photos Folder Archive (1) (.ZIP)`, `Rolling IndexedDB Snapshot (Fallback)`, `A spreadsheet is not a backup`; Settings and hub `No external backup exported yet` |
| C6 | `Workspace` / `Herd` / `Hub` / `Farm` / `Rabbitry` | Home `My Workspace — All Species`, `Open Rabbit herd`, `Open Hub`; Dashboard title `Species Hub` and tile `Rabbit Herd`; nav and page `Herd`; Bench, Memo and Tasks `Back to Rabbit Hub`; Settings `My Workspace`, `Farm / Rabbitry Name`, `Farm & Identity`, `Farm & Breeder Identity` |
| C7 | `Memo Pad` / `Notes` / `Animal Notes` | Home `Memo Pad Notes` and `Open Pad`; Memo page `Rabbit Memo Pad` and field `Rabbit Memo Pad Notes`; Add Rabbit Record and Edit Animal `Animal Notes`; animal record line `Notes:` |
| C8 | `Due` / `Expected Kindling` / `Actual Kindling Date` | Breeding ledger row `Due Dec 20, 2026` / Dashboard pairings block `Expected Kindling: Dec 20, 2026` / kindling dialog field `Actual Kindling Date` |
| C9 | `Active` / `All Housed Stock` | Herd filter `Active (11)` and sentence `Active hides 282 retired.`, Edit Animal option `Active` / Bench Herd Group `All Housed Stock (Active, Junior, Retired)`, `Active Breeding Stock Only`, `Juniors / Growouts Only` |
| C10 | `Palpated / Confirmed Pregnant` / `Palpated Positive`; `Bred Today / Confirmed Fall-Offs` / `Bred` | Breeding Initial Status option / Breeding ledger status filter and kindling dialog Status option; Breeding Initial Status option / Breeding ledger status filter |

**Source read (not opened in the browser):** `Delete Animal` dialog label `Care records`
(`src/components/animalEditor/DeleteAnimalDialog.tsx:42`); `Stud / Service Fee` in the kindling
and ledger areas (`src/components/breeding/PairingLoggerSection.tsx:452`,
`src/components/breeding/BreedingLedgerSection.tsx:198`).

### Kim's rulings — 2026-12-18

| # | Status | Kim's ruling in her plain words |
| --- | --- | --- |
| A1 | Ruled | Simple `Add Rabbit` (Kim: "does not really matter"). |
| A2 | Ruled | Simple `Save Rabbit` ("Does not really matter"). |
| A3 | Confirmed 2026-12-19 | Kim confirmed: `Add Task` is correct. |
| A4 | Ruled | The outlier. Short wording must still make clear it clears both outdated and overdue tasks, for example `Clear outdated and overdue tasks`. A doe can run late after her due date and a keeper may keep that record a little longer to be sure. That is the keeper's call, so "the label must warn that a bulk clear removes all of them together." |
| A5 | Ruled | None of the existing options. Use `Breeding Record`. |
| A6 | Ruled | "The nuclear button", so its text must be ample and clear. Keep the typed confirmation phrase as `erase everything`. The surrounding heading and button text may be reworded for clarity, but the typed phrase stays `erase everything`. |
| A7 | Ruled | `Import/Export`. |
| A8 | Ruled | Simply `Herd`. |
| A9 | Ruled | Keep the pair as it is; the two buttons differ on purpose. An archived animal is like something in a cardboard box, and you restore it to its former status as active, so `Restore to Active Herd`. An active animal is not being restored to archived; it is being moved there, so `Move to Archived`. |
| B1 | Ruled — drop-down gap queued next | Weight label is `Weight`. The unit sits in a drop-down, with a default the user selects. Keepers will set their own units per species and per the unit common for that animal: pounds, kilograms and so on. **Follow-up ruling (2026-12-19):** weight unit drop-downs go everywhere, including Bench, Care Journal and Bench Quick Add, and Bench controls must stay roomy for winter gloves. Not built this turn; queued next. **Drop-down gap (2026-12-19):** the Add/Edit Rabbit editor has a weight unit drop-down and per-species default; Bench, Care Journal and Bench Quick Add have no weight unit drop-down yet, so their label landed as `Weight` only. |
| B2 | Set aside tonight — still open, no ruling | No ruling yet. |
| B3 | Ruled | `Birth Date` in most places. Use `DOB` only where space is tight, such as on pedigrees. |
| B4 | Ruled — applied 2026-12-19 | Depends on species. The field label is technically probably `ID`. We may add light hint text inside the field, per species. For rabbits the hint could be the ear number, but keepers can put many things in there because it is not a hard field. One exception: an ARBA pedigree requires an ear number. **Follow-up ruling (2026-12-19):** Printed PDFs, binders, reports and anywhere else space is tight keep `DOB` and `ID`. Printed keeper material that says `Tattoo / ID`, `Tattoo / Ear #` or `Ear Tattoo` should say `ID`, because `ID` travels across species and tattoo only applies to a few. Keep the ARBA ear-number exception only where a label really names an ARBA ear number. |
| B5 | Ruled — no wording change now | In the app pages there is no reason not to show a field as `Sire (Buck)` or `Dam (Doe)`, relative to the animal's record. On a pedigree the correct words must be used: sire and dam are relative to the animal whose pedigree is shown. A sire is a buck and a dam is a doe, but not all bucks are sires ("not all men are your father"). On the animal's own record the sex is `Buck` or `Doe`, plus a third option `Unknown` for kits too young to sex; the parent fields assign the animal's sire and dam with `Buck` and `Doe` in parentheses for convenience. **Follow-up ruling (2026-12-19):** `Linked Sire` / `Linked Dam` in alerts stays as is and is not essential to change. If a parenthetical is ever added, it is added per species (`Buck` / `Doe` only where that species uses those words). No wording change now. **Applied (2026-12-19, B5 wording round):** parent labels read one helper (`getSpeciesParentLabels`); Rabbit, Goat, Sheep, Swine / Pig, Cattle, Guinea Pig / Cavy, Chinchilla, Ferret, Alpaca and Cat keep their built-in keeper words, Dog uses the plain label (generic Male/Female adds nothing), and custom or unknown species use the plain label as the safe default. Open species list: custom or unknown species not in the built-in preset table; all 11 built-in species are settled. `Linked Sire` / `Linked Dam` stay as written. See [`parent-labels-b5-2026-12-19.md`](./parent-labels-b5-2026-12-19.md). |
| C1 | Ruled — stored model applied 2026-12-19; display note open | `Archived` is a "storage box of notebooks", a place for records of animals we are no longer feeding or routinely editing; entries are kept. After an animal is sold, soft culled, hard culled or otherwise done, it moves to Archived. `Active` is an animal we are actively feeding or routinely editing; it can include a retired animal, one going to soft cull (usually for sale), and one going to hard cull (terminal cull, butchered or put down or euthanized) but not yet done. `Retired` is a flag: the animal is still fed and cared for, so it is still active; it does not surface in the breeding dropdown for new breeding pairs, and a keeper can still find it with a filter if an accident needs it. How it displays is not fully decided. Example: a show steer is active, retired (flag) and future terminal cull (flag). "Active and Archived are places, Retired and cull types are flags, and Archived is never a status competing with Retired." See [help doc 1](https://github.com/AskKim/buffy/blob/main/agent/archive/state/help-doc-1-active-archived-retired-2026-12-18.md), written from this ruling. **Follow-up ruling (2026-12-19):** Retired is a flag like the soft and hard cull flags. A retired animal is Active by default, stays in the parent lists when adding an animal, and only leaves the list for adding a new breeding pair. The Herd Status drop-down keeps Active / Archived / Retired as it is today (B2 stays untouched). **Model applied (2026-12-19):** status `Retired` no longer counts as archived; a retired animal stays Active until its owner archives it, and the flag only keeps it out of new breeding pairs. **Still open:** how the Retired flag displays (the editor's `Herd Status` select still lists `Retired` because B2 was set aside; the animal header prints the raw stored status). |
| C2 | Ruled | `Kindling` is the act: a doe kindles and gives birth. She gives birth to a litter, even when it holds only one. A litter is made of individual kits, one kit, two kits. "Three different words for three different things; use each for its own thing." Kit and junior have a fuzzy line: most breeders call them kits before weaning, or at least before weaning age; after that they are juniors, and it varies by breeder. Kim will set a definitive cut-off later; "until then, do not hard-code an age cut-off." |
| C3 | Ruled | "`Tasks` is the word. `Chore` goes. `Agenda` may still show up for a calendar view that holds tasks and events, and that view will likely be called Calendar, with Agenda a maybe for later. So: Task for the list, Calendar for the view, no Chore." |
| C4 | Set aside tonight — still open, no ruling | No ruling yet. |
| C5 | Ruled — applied 2026-12-19 | Kim's definitions: `Backup`: a file that comes out of the app and goes back into the same keeper's app. `Export`: goes out to a different keeper's app. `Import`: comes in from something else, often another app such as a calendar. `Snapshot`: the automatic backup the app makes. The four backup-file labels are `Downloadable Backups`, `Complete Backup (.ZIP)`, `Complete Backup + Binders (.ZIP)` and `Photos Folder Backup (N) (.ZIP)`, applied in the Import/Export Hub backup panel, Settings and About reminders, `AboutModal.tsx`, `HelpDocumentationModal.tsx` including quick-start lines, and tests. Zip format names and JSON keys unchanged. Earlier notes: `Snapshot` is also used for the fast internal rescue copy the app keeps for stability; `Archive` was described as a collection of backups, not one file; Export and Import describe a file that travels between keepers/apps. |
| C6 | Set aside tonight (ignored) — still open, no ruling | No ruling yet. |
| C7 | Ruled | `Memo Pad` is the word, unless the term is trademarked. Bea checked: Memo Pad is a common generic name for a notes app (Palm's Memo Pad, many app store note apps). No blocker seen. |
| C8 | Set aside tonight (ignored) — still open, no ruling | No ruling yet. |
| C9 | SET ASIDE — follows C1; no separate ruling | Ignored; it is another version of the archived/flags question, so it follows C1: Active is fed and cared for, Retired and pending culls stay Active, Archived is the records box. No separate ruling; set aside only if Kim revisits it in a later awake two-platform session. |
| C10 | Set aside tonight (skipped) — still open, no ruling | No ruling yet. |

Kim's note on the set-aside pairs: "she does not hate them. They need her awake and looking at the app on
at least two platforms at once. The others were easy; these are more challenging. No ruling yet."

### Checks

- 2026-12-19 wording fix round: red-first focused vitest tests failed on the new labels, then
  passed (21 files, 309 tests); `npm run lint` (`tsc --noEmit`), `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:wire-index`,
  `npm run verify:bundle-budget` and `git diff --check` passed, and `npm run verify:gates` passed
  on the landing.
- Wording landings on code and tests: focused vitest tests passed, `npx tsc --noEmit` was clean,
  and `npm run verify:gates` passed on each landing.
- Docs landing: `npm run verify:gates` passed, and `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run verify:wire` and `npm run verify:wire-index` passed.
- Coverage and CI-owned checks were not run locally.

### What this walk does not prove

- A real phone, a real thumb or a screen reader.
- Hidden modules omitted from the keeper build.
- The Delete Animal dialog, duplicate ear-number dialog, offload prompt or exporter subject-list
  text in a browser.
- Any wording decision; Kim's rulings are recorded in the table in PART 2.
