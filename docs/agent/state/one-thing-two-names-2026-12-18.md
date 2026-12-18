SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — One thing, two names, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Idle shape 23 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: one thing, two names. This page
lists keeper-facing pairs where the same idea has two different names, with the screen of each.

**Tier A, look-and-record. No app copy or code changed.** Every wording choice stays open for Kim.
The earlier 2026-12-16 walk is in
[`docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md`](../findings/ONE_THING_TWO_NAMES_2026-12-16.md).
This page records what the current build shows now.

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
the Settings erase box moved to the page bottom with the same two wordings. The main conflicts below
remain.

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

### Checks

- Markdown-only change: `npm run verify:gates` (docs-only; coverage and CI-owned checks not run
  locally).

### What this walk does not prove

- A real phone, a real thumb or a screen reader.
- Hidden modules omitted from the keeper build.
- The Delete Animal dialog, duplicate ear-number dialog, offload prompt or exporter subject-list
  text in a browser.
- Any wording decision; every choice is left open for Kim.
