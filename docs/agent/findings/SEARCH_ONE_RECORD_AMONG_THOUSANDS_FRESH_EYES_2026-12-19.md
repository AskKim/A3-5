SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One record among thousands — fresh eyes (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and base:** shape 22 look job on fresh `origin/main`
  `cd876c1aab337f20ed28c4ab1366600c19a8a3e3` (`cd876c1aa`, fetched 2026-12-19). Shape 22 in
  `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` asks: one known record among thousands, walked by each
  way a keeper searches, counting taps from Home to the open record and recording the exact words
  when a search finds nothing. Read `agent/IDLE_WORK_SHAPES.md` (shape 22, "How to use a shape",
  "Out of bounds even when idle",   "Where to stop"). The working-together rules live in `AskKim/buffy`
  `agent/WORKING_TOGETHER.md`; this repo has no local copy.
- **Build walked:** all-modules audit build, `npm run build:audit` (exit 0) on HEAD `cd876c1a`.

| Item | Value |
| --- | --- |
| Commit built | `cd876c1aab337f20ed28c4ab1366600c19a8a3e3` (`cd876c1aa`) |
| `dist/build.json` | `entry: assets/index-D9bGO2_E.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-19T12:44:42.918Z`, `commit: cd876c1a`, `dev: false` |
| Entry asset sha256 | `4b4836980214160f3b145daf71b2012b3d70d0e1dfee041a27e68ca84d9e6975` |
| `dist/hidden-omitted.json` | `{"omitted":[],"auditBuild":true,"devPreview":false,"stubs":[]}` |
| Service worker precache | 157 entries, 6396.99 KiB |
| Server | local Python SPA server on port 3021 serving repo `dist/`; stopped after the walk |
| Browser | cloud browser (Playwright), Chrome/158 user agent, **1280 × 900** and **390 × 844** |

- **Synthetic workspace, seeded through the real doors:** a fresh workspace `Shape 22 Search Walk`
  was created through Getting Started (Rabbit only, the blank "Add your first animal" choice). All
  module ids were then switched active in browser-local storage
  (`pedigree.dev.moduleStatusOverrides.v1`) and the page reloaded; no repo code was added. The
  3,000 animals were loaded through **Import/Export → Import Herd (.CSV) → Merge 3000 Animals Into
  This App** from a temporary generated `.shape22-upload.csv` (41-column roster header, 3,000 rows);
  the toast and hub showed 3,000 animals. The temporary CSV was deleted after the walk; no fixture,
  seed script or test helper code was added to the repo.
- **Target record (row 1500):** `Zephyr Search Target`, ear tattoo/ID `TARGET-1500`, registration
  `REG-TARGET-1500`, Doe, New Zealand — Standard, Adult, Active, DOB Jan 16, 2024, `8 lb 6 oz`,
  cage `Hutch T-15`, breeder `Synthetic Walk`, owner `Not recorded`.
- **Linked records made through the real forms:** one task `Check Zephyr Search Target condition`
  (due Today, Dec 19, 2026, Care, linked to `Zephyr Search Target (TARGET-1500)`); one CRM
  reservation `SA-0001` for buyer `Search Walk Buyer` with linked animal `Zephyr Search Target`,
  item label `Zephyr Search Target (#TARGET-1500)`; one breeding pairing
  `Zephyr Search Target × Bulk Rabbit 1`, Bred Dec 19, 2026, Due Jan 19, 2027 (which brought the
  Master Task List to 7 open tasks). The optional Judge's Notebook was enabled from its own
  `Enable The Judge's Notebook` screen so its search boxes could be checked.
- **How taps are counted:** one tap is one press on a visible button, link, select control or result
  row; typing is counted separately. A native select choice is counted as one tap on the control
  (a real phone picker sheet adds the option press; the scroll depth to the target option is given
  too). Every route starts from a cold open of `/` (Home, All Species). The task-link shortcut starts
  at Home `Do Tasks`. Where a route cannot open the animal record, the tap count ends at the target
  row or target view and says so.

### Global search

**No global search box exists.** Home, Primary Navigation, Mobile Bottom Navigation and the
Species Hub have no search input that reaches animal records. Every search below is inside a screen
or a picker on a screen.

### What was walked — one row per route

Exact screen words are copied from the screen. Where a route does not open a record, the tap count
ends at the target view and the row says so. "No search" means the route has only native selects,
filters or scrolling; there is no no-result message to quote.

| Route | Taps from Home (1280 × 900 / 390 × 844) | Exact no-result words and empty box | File:line | What fails | Plain sentence it should carry |
| --- | --- | --- | --- | --- | --- |
| **Herd list search** | **3 / 3** to open target + typing: tap `Herd` (1), tap the search box (2), type `Zephyr Search Target` or `TARGET-1500`, tap the one result row (3). Row shows `Viewing 1–1 of 1`; record opens as `TARGET-1500 · Rabbit · Active · Hutch T-15`, heading `Zephyr Search Target`. | `zzzz no such rabbit`: `No rabbit records match this filter.` + button `Clear Search “zzzz no such rabbit”`. `ZZZ-9999`: `No rabbit records match this filter.` + `Clear Search “ZZZ-9999”`. One letter `j`: **not empty** — `Viewing 1–16 of 491` and `Select All Shown (491)`; matches hidden internal `a.id` / other indexed fields, no visible field contains `j`. Empty box: no message; `Viewing 1–16 of 3000` and `Select All Shown (3000)`. | [HerdScreen.tsx:1327-1344](../../../src/components/HerdScreen.tsx#L1327); [herdSelectors.ts:350-361](../../../src/components/herd/herdSelectors.ts#L350); [HerdListCard.tsx:103-114](../../../src/components/herd/HerdListCard.tsx#L103) | No-result sentence blames a “filter” when only search text is set; it does not name the search term (the clear button does); clear is offered. One letter matches hidden internal ids and returns 491 rows. Empty box silently returns all 3,000. | `No rabbits match “<term>”. Clear search.` Do not match hidden internal record ids. |
| **Herd carrier-trait filter** | 2 taps to the box: `Herd` (1), tap `Filter by carrier trait` (2). Not a name or ear-number route; cannot open the target. | `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999` and `j` all show `0 matching` + `Clear Filter` above the list, and the list shows `No rabbit records match this filter.`. Empty box: no message, full list returns. | [HerdCarrierFilter.tsx:53-79](../../../src/components/herd/HerdCarrierFilter.tsx#L53); [HerdListCard.tsx:103-105](../../../src/components/herd/HerdListCard.tsx#L103) | This is a carrier-trait filter, not a name search, but looks like the Herd search; a typed name yields 0 and the list blames “this filter” without saying the box only accepts trait codes. Clear Filter is offered. | `Carrier trait filter: type a trait code (for example Dilute or ww). Clear filter.` / `No rabbits carry “<term>”. Clear filter.` |
| **Bench Quick Jump / Filter** | **3 / 4** to open target + typing. 1280: tap `Bench` (1), tap search (2), type; `Open Profile` (3) opens the record. 390: tap bottom `Dashboard` (1), tap `Bench Mode` hub tile (2), tap search (3), type; `Open Profile` (4). Target shows `Working on Zephyr Search Target · Hutch T-15 · #1 of 1`. | `zzzz no such rabbit`, `ZZZ-9999` and `j`: heading `No Rabbit Animals Match This Bench Filter`; body `Try switching back to All Rows & Cages, clearing your search filter, or picking All breeds.`; button `Reset Bench Filters`. Empty box: no message; `Working on Bulk Rabbit 40 · Hutch B-1 · #1 of 3000`. | [BenchScreen.tsx:610-650](../../../src/components/BenchScreen.tsx#L610); [BenchScreen.tsx:772-805](../../../src/components/BenchScreen.tsx#L772) | Heading and body blame a filter even when only search text is set; neither names the searched words. Reset is offered. Phone width costs one extra tap and the box is reachable only through the hub. | `No rabbits match “<term>” on Bench. Clear search or reset filters.` |
| **Pedigree subject lookup** | **3 / 3** to open target + option/scroll: tap `Pedigree` (1), tap `Select Rabbit Subject` (2), choose target from the native select, tap subject card `Zephyr Search Target` (3) to open record. **No search box.** Subject select has 3,000 options; target is last (index 2,999, 3,000th option, **2,999 rows down**). | **No search box; no no-result message exists.** The native select only lists options; the target is the final option. | [PedigreeControlsPanel.tsx:134-139](../../../src/components/pedigree/PedigreeControlsPanel.tsx#L134) | A 3,000-row native select replaces pedigree search; the target is last; there is no search or no-result sentence. The record does open from the subject card once found (3 taps). | `Search Rabbit subject by name or ear number. No rabbits match “<term>”.` |
| **Pedigree Assign Parent dialog** | 3 taps from Home to a `Link` slot (+ choosing the pedigree subject): `Pedigree` (1), subject select (2), `Link` (3). No record opens from the dialog. | **No search box while 0 animals are archived.** Assign Sire list: 1,500 active buck buttons, no search; target is Doe, so absent. Assign Dam list: 1,500 active doe buttons, no search; target is last (`1,500th` row, 1,499 rows down). `Include Archived` checkbox and search appear only if archived count > 0 ([PedigreeLinkParentDialog.tsx:123-166](../../../src/components/pedigree/PedigreeLinkParentDialog.tsx#L123)); with archived on, source no-match is `No matching rabbit candidates for "..."`. | [PedigreeLinkParentDialog.tsx:123-166](../../../src/components/pedigree/PedigreeLinkParentDialog.tsx#L123) | No search in the normal active-parent dialog; 1,500-row scrolling list; target last for Dam and absent for Sire. The search variant is unreachable with 0 archived. No no-result words exist in this workspace. | `Search parents by name or ear number. No rabbit parents match “<term>”. Clear search.` |
| **Breeding sire picker** | **2 / 2** taps to control + option: `Breeding Record` (1), tap `Sire (Buck)` select (2). No record opens. **No search box.** Select has 1,501 options (blank + 1,500 bucks); target is female and absent. | **No search box; no no-result message exists.** Target cannot be selected as Sire. | [PairingLoggerSection.tsx:202-225](../../../src/components/breeding/PairingLoggerSection.tsx#L202); [PairingLoggerSection.tsx:296-305](../../../src/components/breeding/PairingLoggerSection.tsx#L296) | Sire is a 1,500-row native select with no search; target is a doe so has no row and no explanation. SearchableParentPicker appears only when `Include Archived` is shown (archived count > 0), which is not available with 0 archived. | `Search bucks by name or ear number. No bucks match “<term>”.` Show why a doe is not listed. |
| **Breeding dam picker** | **2 / 2** taps to control + option: `Breeding Record` (1), tap `Dam (Doe)` select (2). Select has 1,501 options; target is last (index 1,500, **1,499 rows down**). Selecting target shows `Zephyr Search Target (TARGET-1500)` in the logger, but no button opens the record. | **No search box; no no-result message exists.** Target is the final option; no search/empty state. The separate `Copy genotype from Rabbit herd` select has 3,001 options with target at index 1,500 (1,501st row), also no search. | [PairingLoggerSection.tsx:211-219](../../../src/components/breeding/PairingLoggerSection.tsx#L211); [PairingLoggerSection.tsx:365-374](../../../src/components/breeding/PairingLoggerSection.tsx#L365) | No search on the dam picker; target is last of 1,500 animals; selecting it does not open the record. Archived search variant is hidden at 0 archived. | `Search does by name or ear number. No does match “<term>”.` Add `Open rabbit` beside the selected dam. |
| **Breeding Ledger search** | **2 / 2** taps to the box (+ scroll): `Breeding Record` (1), tap `Filter breeding ledger` (2). Search box did not render with 0 pairings; appeared after the target was logged in a pairing. No record opens: the row has `Log Kindling / Counts` and `Breeding Cert` only. | `Zephyr Search Target`: row shown (`Zephyr Search Target × Bulk Rabbit 1 · Bred · COI 0.00%`). `TARGET-1500` (ear tattoo/ID), `zzzz no such rabbit`, `ZZZ-9999` and `j`: `No rabbit pairings matched your filter.` + button `Reset Ledger Filter`. Empty box: row returns, no message. | [BreedingLedgerSection.tsx:78-90](../../../src/components/breeding/BreedingLedgerSection.tsx#L78); [BreedingLedgerSection.tsx:119-132](../../../src/components/breeding/BreedingLedgerSection.tsx#L119) | Ear number/ID `TARGET-1500` is not searched; only the parent name matched. Message blames “your filter”, does not name the term, and the matching row has no link to the animal record. Reset Ledger Filter is offered. | `No pairings match “<term>”. Search parent name, date, or notes; reset ledger filter.` |
| **Breeding / Genetics candidate filter** | **2 / 2** taps on Breeding to the box: `Breeding Record` (1), tap `Filter candidate bucks` (2). The Genetics Lab screen has the same box; no visible Home/nav/hub link reached Genetics, so it was opened through the app route state. No record opens. | Target name `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999` and `j`: `No candidate bucks matched your filter.` + `Select All (0)`. Empty box: candidate list returns (`Select Top 24`). The picker lists bucks for the chosen anchor, so the target Doe is not in it. | [PairingComparisonMatrix.tsx:490-512](../../../src/components/PairingComparisonMatrix.tsx#L490) | Generic “your filter” message; target is the wrong sex for the buck candidate pool and no hint says so; no open-record link. Clear `X` (`Clear candidate search`) is present when text is typed. | `No bucks match “<term>”. Search candidates by name, ID, or breed.` Say when the target is not in this pool by sex. |
| **Tasks screen and linked-animal picker** | **2 / 2** taps to open target via task: Home `Do Tasks` (1) goes to Species Hub, tap task row `Zephyr Search Target` (2) opens record. Reaching the Tasks screen instead: hub `Open Tasks` (2) then task button (3). **No search box on Tasks.** Linking a task: `Linked animal` native select had **3,001 options**, target last (index 3,000, **3,000 rows down**). | **No search box; no no-result words exist.** Tasks filters are `Open` / `Done` / `All` only. Native `Linked animal` select has no search or empty state. | [TasksScreen.tsx:302-354](../../../src/components/TasksScreen.tsx#L302); [NewTaskForm.tsx:107-119](../../../src/components/speciesDashboard/NewTaskForm.tsx#L107); [TaskRowChrome.tsx:94-104](../../../src/components/speciesDashboard/TaskRowChrome.tsx#L94) | No task search; status filters only. Linking a task requires scrolling a 3,000-row native select with the target last. The linked task row itself opens the target in 2 taps (good). | `Search tasks by title or linked rabbit. No tasks match “<term>”.` And for the picker: `Search animals by name or ear number.` |
| **Client CRM / client lookup** | **4 / 4** to open target: `Dashboard` or `Open Hub` (1), tap `Client CRM & Deposits` hub tile (2), tap `Search CRM records` (3), type `Zephyr Search Target` or `TARGET-1500` in Reservations, tap linked-animal button `Zephyr Search Target` (4) to open record. | Reservations: `zzzz no such rabbit`, `ZZZ-9999`, `j` → `No reservations match the current filter.` + `Create First Reservation`; empty with no rows in tab would be `No reservations yet.`, here the row remains. Buyer Waitlist: nonempty → `No waitlist inquiries match the current filter.` + `Add First Waitlist Inquiry`; empty at 0 rows → `No waitlist inquiries yet.`. Client Directory: nonempty → `No buyer contacts match the current filter.` + `Add First Client`; empty at 0 rows → `No buyer contacts yet.`. | [CrmWorkspace.tsx:84-93](../../../src/components/client-crm/CrmWorkspace.tsx#L84); [ReservationsTab.tsx:45-52](../../../src/components/client-crm/ReservationsTab.tsx#L45); [ReservationsTab.tsx:120-130](../../../src/components/client-crm/ReservationsTab.tsx#L120); [WaitlistTab.tsx:47-51](../../../src/components/client-crm/WaitlistTab.tsx#L47); [ClientsTab.tsx:42-46](../../../src/components/client-crm/ClientsTab.tsx#L42); [crmSelectors.ts:63](../../../src/components/client-crm/crmSelectors.ts#L63); [ReservationFormDialog.tsx:142-170](../../../src/components/client-crm/ReservationFormDialog.tsx#L142) | All three tabs blame “the current filter” when only search text is set and never name the term; offers are create-first buttons, not clear search, and the search box has no clear button. Only a Reservation can route to the rabbit (through its item label + linked button); Client Directory and Waitlist have no rabbit search at all. Creating a reservation’s Linked Animal select also has 3,001 options with target at index 3,000. | `No reservations match “<term>”. Clear search or create a reservation.` Same for waitlist inquiries and buyer contacts. |
| **Calendar** | **0 from Home via visible controls; no route link found.** Calendar is not in Home, Primary Navigation, Mobile Bottom Navigation or the Species Hub; opened through the app route state. **No search box** and no way to open the rabbit record: selected day shows `Check Zephyr Search Target condition` and `Care · Zephyr Search Target` as text; the day cell button only selects the day. No rows to scroll; 31 day cells. | **No search box; no no-result words exist.** Task event appears on Dec 19; no animal link. | [CalendarScreen.tsx:130-148](../../../src/components/CalendarScreen.tsx#L130); [CalendarScreen.tsx:290-330](../../../src/components/CalendarScreen.tsx#L290) | Calendar has no search, no entry from Home/nav/hub by tap, and no link from the event back to the task or animal. `Care · Zephyr Search Target` is plain text in the selected-day panel. | `This calendar has no search. Open a task to see its linked rabbit, or use Herd search.` |
| **Growth & Survival Lab picker search** | **2 / 3** taps to the target row + typing: 1280 tap `Growth` (1), tap `Search Rabbits for growth chart` (2); 390 tap bottom `Breeding Record` (1), tap `Growth & Survival Lab` button (2), tap search (3). Target appears as `Zephyr Search Target` / `TARGET-1500 · Doe · Birth Date Jan 16, 2024` / `8 lb 6 oz`. **No record open** from this row. | `zzzz no such rabbit`, `ZZZ-9999`, `j`: `No rabbit records match this filter.` in the picker list. Empty box: candidate list returns. Target term shows the target row. | [GrowthAndSurvivalLab.tsx:697-742](../../../src/components/GrowthAndSurvivalLab.tsx#L697) | Picker blames “this filter”, does not name the term, has no clear button, and offers no way to open the target record. Phone needs the Growth button inside Breeding because the top link is hidden. | `No rabbits match “<term>”. Clear search.` Add `Open rabbit` beside the target row. |
| **Growth chart table filter** | **3 / 4** taps to the table filter: add one tap to the Growth route above, then tap `Filter animals by name, tattoo or breed`. **No record open.** Table starts with 4 auto-charted animals (`4 of 4`); target is not one of them. | `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j`: `0 of 4` + `No animal matches this filter.`. Empty box: `4 of 4` returns, no message. | [GrowthSurvivalPanels.tsx:160-195](../../../src/components/breeding/GrowthSurvivalPanels.tsx#L160) | Generic “this filter” message, doesn’t name the term, no clear button; searching the target here cannot find it until it is added from the picker; no open-record link. | `No charted rabbits match “<term>”. Clear search or add a rabbit above.` |
| **Journal search** | **3 / 3** taps to the box: Hub `Dashboard`/`Open Hub` (1), `Personal Journal` hub tile (2), `Full-text search journal entries` (3). Not an animal-record route. | With 0 journal entries, `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j` and empty all show `No rabbit personal journal entries yet. Start a date-organized log of herd observations, show reflections, or breeding notes.` + `Write First Journal Entry`. Source no-result when entries exist: `No journal entries matched your search or filter criteria.` + `Reset All Filters`. | [JournalScreen.tsx:526-533](../../../src/components/JournalScreen.tsx#L526); [JournalScreen.tsx:636-654](../../../src/components/JournalScreen.tsx#L636); [JournalScreen.tsx:641-643](../../../src/components/JournalScreen.tsx#L641) | Search box ignores the query when the journal is empty: it still says entries “yet” and offers write-first, not clear/search feedback; no animal link. | `No journal entries yet. Start a date-organized log…` only when empty and unfiltered; `No journal entries match “<term>”. Clear search.` when entries exist. |
| **Economics ledger search** | **3 / 3** taps to the box: Hub (1), `Economics & 4-H Ledger` hub tile (2), `Search ledger entries` (3). Not an animal-record route. | With 0 ledger entries, `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j` all show `No ledger entries match the current filter.` + `Add First Ledger Entry`; empty shows `No ledger entries yet. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.`. | [LedgerTab.tsx:238-309](../../../src/components/economics/LedgerTab.tsx#L238) | Blames “current filter” when only search text is set; doesn’t name the term; no way to find a rabbit record; offers add-first, not clear search. | `No ledger entries match “<term>”. Clear search or add an entry.` |
| **Mileage & Tax Log search** | **4 / 4** taps to the box: Hub (1), `Economics & 4-H Ledger` (2), `Mileage & Tax Log (0)` button/tab (3), `Search mileage trips` (4). Not an animal-record route. | With 0 trips, `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j` and empty all show `No mileage logs yet. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.` + `Log First Business Trip`. Source no-result with trips: `No mileage logs match the current filter.`. | [MileageTaxPanel.tsx:522-545](../../../src/components/MileageTaxPanel.tsx#L522) | Search ignores query at 0 trips (still “yet”); with trips source blames “current filter”; no term named; no animal link. | `No mileage logs match “<term>”. Clear search.` Keep `yet` wording only for an unfiltered empty log. |
| **Feed & Lot Ledger search** | **3 / 3** taps to the box: Hub (1), `Feed & Lot Ledger` hub tile (2), `Search feed batches by brand, product, lot number, or supplier` (3). Not an animal-record route. | With 0 feed batches, all nonempty terms (`Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j`) and empty show heading `No Rabbit feed batches logged yet` + `Add First Feed Batch`. Source no-result when batches exist: `No feed batches match your filter`. | [FeedLedgerInventoryTab.tsx:121-165](../../../src/components/feed-ledger/FeedLedgerInventoryTab.tsx#L121) | Search ignores query at 0 batches; with batches it blames “your filter”; no animal route; no terms named. | `No feed batches match “<term>”. Clear search.` |
| **Judge's Notebook — Shows & Bids search** | **3 / 3** taps to the box (+1 first time if the optional module is off and `Enable The Judge's Notebook` is pressed): Hub (1), `Judge's Notebook` tile (2), `Search shows and bids` (3). Not an animal-record route. | With 0 shows, `Zephyr Search Target`, `TARGET-1500`, `zzzz no such rabbit`, `ZZZ-9999`, `j` and empty all show `No matching judging shows or bids yet` + `Log Show Assignment`. | [JudgeShowsTab.tsx:88-92](../../../src/components/judge/JudgeShowsTab.tsx#L88); [JudgeShowsTab.tsx:158](../../../src/components/judge/JudgeShowsTab.tsx#L158) | Uses “yet” even with a search term; never names the query; no clear search; no animal link. | `No judging shows match “<term>”. Clear search.` |
| **Judge's Notebook — Expenses search** | 4 / 4 taps: add `Expenses & Mileage` tab. Not an animal-record route. | `zzzz no such rabbit`: `No judging expenses logged in this filter`. | [JudgeExpensesTab.tsx:125-161](../../../src/components/judge/JudgeExpensesTab.tsx#L125) | Blames “this filter”; doesn’t name term; no animal route. | `No judging expenses match “<term>”. Clear search.` |
| **Judge's Notebook — Host Club search** | 4 / 4 taps: add `Club Contacts` tab. Not an animal-record route. | `zzzz no such rabbit`: `No host clubs saved yet` + `Add First Club`. | [JudgeClubsTab.tsx:61-82](../../../src/components/judge/JudgeClubsTab.tsx#L61) | Uses “yet” with a search term; no query named; no animal route. | `No host clubs match “<term>”. Clear search.` |
| **Reports — row search (the second animal-record route that works)** | **3 / 3** taps to open target: tap `Reports` (1), tap `Search report rows` (2), type `Zephyr Search Target` or `TARGET-1500`; row shows `TARGET-1500 … Zephyr Search Target … Open`; tap `Open` (3) opens the record. Default open report is `Rabbit Roster Report`. | `zzzz no such rabbit`: `No rows in Rabbit Roster Report matched "zzzz no such rabbit".`; `ZZZ-9999`: `No rows in Rabbit Roster Report matched "ZZZ-9999".`. `j` returns rows (e.g. dates with `Jan`), no empty message, target is not in the first page. Empty returns all rows, no message. | [ReportsScreen.tsx:748-752](../../../src/components/ReportsScreen.tsx#L748); [ReportsScreen.tsx:905-910](../../../src/components/ReportsScreen.tsx#L905) | This is the clearest animal-record search wording: it names the searched text and report title and the row has `Open`. It still has no visible clear-search button beside the input. Template/row searches are otherwise separate. | Already carries `No rows in Rabbit Roster Report matched "<term>".`; add `Clear search` beside it. |
| **Reports — template filter** | **2 / 2** taps to the box: `Reports` (1), `Filter report templates` (2). Not an animal-record search. | `zzzz no such rabbit`: `No report templates matched “zzzz no such rabbit”.`; `ZZZ-9999`: `No report templates matched “ZZZ-9999”.`; `j` matches templates (no message); empty shows 28 templates. | [ReportsScreen.tsx:585-598](../../../src/components/ReportsScreen.tsx#L585) | Names the query cleanly, but filters report templates only, not records; no problem with its wording. | Already carries `No report templates matched “<term>”.` |
| **Health reference veterinary-PDF search** | Not an animal-record route; opens from hub `Health Wikis & Vet PDFs` tab/panel, search appears with the local vet PDF folder section. Not exercised with a folder path in this walk. | Source no-match: `No PDF filenames matched “<term>”.`; placeholder `Search PDF filenames or subfolders...` searches local PDF names only. | [HealthReferencePanel.tsx:854-870](../../../src/components/HealthReferencePanel.tsx#L854) | Searches PDF filenames/subfolders, never animal records; not an animal lookup route. | `No PDF filenames match “<term>”. Clear search.` |
| **Cold store modal** | Not reachable as a search with 0 offloaded animals; no search input rendered; source search only when `coldBundles.length > 0`. | Source no-result: `No offloaded animals match your current filter.`; with no offloaded animals the search is absent. | [ColdStoreModal.tsx:179-222](../../../src/components/ColdStoreModal.tsx#L179) | Not a route to the active target; search hidden until an animal is offloaded; source blames “current filter”. | `No offloaded animals match “<term>”. Clear search.` |
| **Admin/developer search boxes** | Not keeper animal routes: `Repository Prompts Directory` (`Filter prompts or scripts...`), `Suggestion Backlog & Idea Capture` (`Filter backlog items...`), plus feed-lot trace and manufacturer search. | Not animal searches; not walked as animal-record routes. Feed lot trace source: `No batches matched "<term>".`; feed manufacturer directory placeholder `Search Purina, Nutrena, Kent, Kalmbach, FDA...`. | [PromptsDirectoryScreen.tsx:390-472](../../../src/components/PromptsDirectoryScreen.tsx#L390); [FeedLedgerBiosecurityTab.tsx:221-248](../../../src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx#L221); [FeedLedgerInventoryTab.tsx:360-375](../../../src/components/feed-ledger/FeedLedgerInventoryTab.tsx#L360) | These search admin/reference text or feed lots, not one rabbit; no animal-record route. | `No prompts match “<term>”. Clear search.` / keep separate from animal search. |

### What failed or got in the way

1. **No global animal search.** Home and the shell have no search across rabbits; a keeper must know which
   screen holds the record. On the working routes the tap counts from cold Home were: task link **2**,
   Herd **3**, Bench **3** (4 at 390), Pedigree **3**, Reports **3**, CRM **4**.
2. **Search variants hidden at 0 archived.** The Breeding sire/dam and Pedigree Assign Parent dialogs
   render only native selects and static candidate lists until at least one animal is archived; their
   `Include Archived` search pickers (and `SearchableParentPicker` no-match sentence
   `No matching {label} found for “<term>”.` at
   [SearchableParentPicker.tsx:380](../../../src/components/SearchableParentPicker.tsx#L380)) are
   unreachable in an all-active herd.
3. **The target is last in three large native selects.** 3,000-option Pedigree subject (2,999 rows
   down), 1,500-row Breeding Dam select (1,499 rows down), and 3,001-option task `Linked animal`
   select (3,000 rows down). Sire has no target at all because the target is a doe.
4. **One letter finds 491 rows in Herd.** `j` matches hidden internal ids in
   [herdSelectors.ts:350-361](../../../src/components/herd/herdSelectors.ts#L350), not visible
   fields; Herd shows `Viewing 1–16 of 491`. Other searched screens returned no match for `j` except
   Reports rows, where `j` legitimately matches visible dates such as `Jan`.
5. **No-result wording often blames a filter nobody set.** Herd (`this filter`), Bench (`Bench
   Filter`), all three CRM tabs (`the current filter`), Breeding Ledger (`your filter`), Growth (`this
   filter`), Economics ledger (`the current filter`), Mileage (source `the current filter`), Judge
   Expenses (`this filter`) and cold store (`current filter`). Many never name the searched words;
   Herd names them only in the clear button, Reports rows and the Reports template filter name them.
6. **Empty-data screens ignore the search term.** Journal, Mileage, Feed, and Judge shows/clubs keep
   saying “yet” (or “No feed batches logged yet”) while a search term is in the box; only when records
   exist do some switch to a “no match” sentence.
7. **Ways out are uneven.** Herd and Bench offer clear/reset; Breeding Ledger offers `Reset Ledger
   Filter`; CRM, the Growth boxes and Reports row search have no clear-search button in the empty
   state (Reports/card reset buttons only appear when other filters are active).
8. **Calendar is not reachable from Home or nav by tap and has no search.** Its selected-day task
   entry shows `Care · Zephyr Search Target` as text, not a link to the task or rabbit; only the day
   cell button (`aria-label="Sat, 19 December 2026, 1 event"`) is clickable.
9. **No record opens from several routes that do show the target.** Growth picker shows the target
   row but no record button; Breeding Dam shows the target selection but no record link; Breeding
   Ledger shows the target pairing but no animal link. Pedigree does open the record from the
   subject card once selected.
10. **Phone width changes the navigation shape, not the search boxes.** At 390 × 844 the desktop
    Primary Navigation is hidden and the visible Mobile Bottom Navigation has only `All Species`,
    `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`, `Reports`; `Bench`, `Growth` and `Memo` are
    absent. Bench gains one tap (via `Bench Mode` hub tile: 3 → 4); Growth gains one tap (via the
    `Growth & Survival Lab` button inside Breeding: 2 → 3); CRM, Tasks, Journal, Feed, Economics and
    Judge go through hub tiles at both widths. All tested search inputs remain visible at 390; the
    Pedigree (3,000) and Breeding (1,501) native selects keep the same option counts.

### Files changed

- Added this findings page: `docs/agent/findings/SEARCH_ONE_RECORD_AMONG_THOUSANDS_FRESH_EYES_2026-12-19.md`.
- Added one row to `docs/README.md` and one row to `docs/agent/README.md`.
- Appended one `chats` wire entry with `npm run wire:append -- --author chats --chat "shape 22 search walk" ...` to `docs/agent/team/wire/chats.md` and rebuilt `docs/agent/team/wire/INDEX.md`.
- No app code, test, gate, ceiling, bundle budget, `release.yml` or live deploy file was touched.

### Housekeeping

- Deleted the temporary `.shape22-upload.csv` from the workspace root before committing.
- Stopped the local Python SPA server that served `dist/` on port 3021; no repo file was changed by the server.
- The seeded workspace was throwaway and was not exported as a fixture or backup.

## PART 2 — FOR AI / DEVELOPERS

- **Base and build:** `git fetch origin` at start; `origin/main` was
  `cd876c1aab337f20ed28c4ab1366600c19a8a3e3`; `npm run build:audit` wrote `dist/build.json` with
  `commit: cd876c1a`, `dev: false`, `entry: assets/index-D9bGO2_E.js`, and `dist/hidden-omitted.json`
  with `auditBuild: true`, `omitted: []`, `stubs: []`. Walked asset sha256 prefix `4b4836980`; the
  walk was against the built `dist/`, not a keeper build.
- **Workspace seed chain:** Getting Started blank Rabbit workspace → all module overrides set active
  in `localStorage['pedigree.dev.moduleStatusOverrides.v1']` → reload → Import/Export → Import Herd
  (.CSV) → Merge 3000 Animals Into This App from a temporary generated 41-column roster CSV; no
  fixture or helper entered the repo. One task was added through the Tasks form, one reservation
  through CRM's New Reservation dialog, one pairing through the Breeding `Log Rabbit Breeding`
  button, and Judge's Notebook was enabled from its opt-in screen. Target details and record counts
  are in Part 1.
- **Browser and selectors:** cloud Playwright preview against the local SPA server (port 3021);
  `page.setViewportSize({ width: 1280, height: 900 })` and `{ width: 390, height: 844 }`.
  Screen routing in the audit build used the app's own `popstate` route handling for screens without
  a visible nav entry (Calendar, Genetics, etc.); no fixture route or app code was injected.
  Selectors included `input[aria-label^="Search Rabbit by"]`; Bench
  `input[type="search"]` with placeholder `Filter by cage, name, or id...`; `Select Rabbit Subject`;
  `Filter breeding ledger`; `Search CRM records`; `Search report rows`; `Search Rabbits for growth
  chart`; `Search mileage trips`; `Filter candidate bucks`; `Search shows and bids`; and exact button
  names listed in the table.
- **Exact no-result strings observed (all four probes where a box exists):**
  Herd: `No rabbit records match this filter.`, `Clear Search “<term>”`; `j` → `Viewing 1–16 of 491`,
  `Select All Shown (491)`; empty → `Viewing 1–16 of 3000`, `Select All Shown (3000)`. Bench:
  `No Rabbit Animals Match This Bench Filter`, `Try switching back to All Rows & Cages, clearing your
  search filter, or picking All breeds.`, `Reset Bench Filters`. Herd carrier trait: `0 matching`,
  `Clear Filter`. CRM: `No reservations match the current filter.` / `No waitlist inquiries match the
  current filter.` / `No buyer contacts match the current filter.`; empty zero-row tabs say
  `No waitlist inquiries yet.` / `No buyer contacts yet.`. Breeding ledger: `No rabbit pairings matched
  your filter.`, `Reset Ledger Filter`. Candidate filter: `No candidate bucks matched your filter.`.
  Growth picker: `No rabbit records match this filter.`. Growth table: `No animal matches this
  filter.`. Journal (0 entries): `No rabbit personal journal entries yet. Start a date-organized log of
  herd observations, show reflections, or breeding notes.`; source with entries: `No journal entries
  matched your search or filter criteria.`. Economics ledger (0 entries):
  `No ledger entries match the current filter.`; empty: `No ledger entries yet. Record bedding, vet
  bills, equipment, show entries, or sales with compressed receipt photos.`. Mileage (0 trips):
  `No mileage logs yet. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F /
  C tax deduction documentation.`; source with trips: `No mileage logs match the current filter.`.
  Feed (0 batches): `No Rabbit feed batches logged yet`; source with batches:
  `No feed batches match your filter`. Judge shows: `No matching judging shows or bids yet`; Judge
  expenses: `No judging expenses logged in this filter`; Judge clubs: `No host clubs saved yet`.
  Reports template: `No report templates matched “<term>”.`; Reports rows:
  `No rows in Rabbit Roster Report matched "<term>".`. Health PDFs source:
  `No PDF filenames matched “<term>”.`. Cold store source:
  `No offloaded animals match your current filter.`.
- **Tap-count mechanics:** 1280 top nav anchors: `All Species`, `Dashboard`, `Herd`, `Bench`,
  `Breeding Record`, `Growth`, `Pedigree`, `Memo`, `Reports`; 390 hides that nav and shows
  `Mobile Bottom Navigation` with `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`,
  `Reports`. `PrimaryNav.tsx` keeps Bench/Growth/Memo at `xl` only; `MobileBottomNav.tsx` carries
  the six-item phone bar. Hub tiles used at both widths for CRM, Bench, Journal, Feed, Economics,
  Judge; task link via Home `Do Tasks` → hub task row. Native select sizes measured in the live DOM:
  Pedigree subject 3,000 options (target index 2,999); Breeding sire 1,501 (target -1), dam 1,501
  (target index 1,500), copy-genotype select 3,001 (target index 1,500); Tasks `Linked animal`
  3,001 (target index 3,000); Reservation `Linked Animal` 3,001 (target index 3,000); Pedigree
  Assign Dam list 1,500 candidate buttons (target last), Assign Sire 1,500 (target absent).
- **What was read in source:** `HerdScreen.tsx`, `herd/herdSelectors.ts`, `herd/HerdListCard.tsx`,
  `herd/HerdCarrierFilter.tsx`, `BenchScreen.tsx`, `PedigreeControlsPanel.tsx`,
  `pedigree/PedigreeLinkParentDialog.tsx`, `SearchableParentPicker.tsx`,
  `breeding/PairingLoggerSection.tsx`, `breeding/BreedingLedgerSection.tsx`,
  `PairingComparisonMatrix.tsx`, `TasksScreen.tsx`, `speciesDashboard/NewTaskForm.tsx`,
  `speciesDashboard/TaskRowChrome.tsx`, `client-crm/CrmWorkspace.tsx`,
  `client-crm/ReservationsTab.tsx`, `client-crm/WaitlistTab.tsx`, `client-crm/ClientsTab.tsx`,
  `client-crm/ReservationFormDialog.tsx`, `client-crm/crmSelectors.ts`, `CalendarScreen.tsx`,
  `GrowthAndSurvivalLab.tsx`, `breeding/GrowthSurvivalPanels.tsx`, `JournalScreen.tsx`,
  `economics/LedgerTab.tsx`, `MileageTaxPanel.tsx`, `feed-ledger/FeedLedgerInventoryTab.tsx`,
  `judge/JudgeShowsTab.tsx`, `judge/JudgeExpensesTab.tsx`, `judge/JudgeClubsTab.tsx`,
  `ReportsScreen.tsx`, `HealthReferencePanel.tsx`, `ColdStoreModal.tsx`,
  `PromptsDirectoryScreen.tsx`, `feed-ledger/FeedLedgerBiosecurityTab.tsx`.
- **Checks before landing:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, and
  `git diff --check` are run on the docs-only commit; Landing is through the Merge Train queue branch
  with `cloud_git` and verified from `origin/main` ancestry. No app build was rerun after the walk.
