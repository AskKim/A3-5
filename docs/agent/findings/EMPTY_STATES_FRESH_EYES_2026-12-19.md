SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states — fresh-eyes look on the audit build (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and base:** shape 4 look job on fresh `origin/main` `afb2dfabf` (fetched 2026-12-19).
  Shape 4 in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` says: "every empty state. Done when the
  file lists each screen whose empty state does not say why it is empty and what to do next."
- **Build walked:** the all-modules audit build (`npm run build:audit`, `PEDIGREE_HIDDEN_AUDIT=1`),
  served at `http://127.0.0.1:3016/`. Hidden modules are shipped by that build but the app's module
  hider still keeps them off, so each module was switched on through the app's own browser-local
  switch (`pedigree.dev.moduleStatusOverrides.v1`), as the 2026-12-15 walk did. This is why the
  hidden-module screens (Shows, Clients, Calendar, Growth, Genetics, Economics, Personal Journal,
  Feed, Reports, E-Legs, Judge, vet docs and the hidden framework modules) are covered here.
- **Workspace:** a fresh empty workspace made through Getting Started (Rabbit only, the "Add your
  first animal" choice), so no sample records are loaded. One Doe, `Juniper`, was added through the
  real Add Rabbit form only to open the animal record panels (Care Journal, photo gallery, breeding
  panel, parent slots).
- **How it was walked:** headless Chromium at 1280 × 900 and 390 × 844, fresh browser context,
  service workers blocked, browser errors none. Every screen and sub-panel below was opened; tabs
  and dialogs were clicked (CRM tabs, Calendar Month/Agenda, vet docs panel, `Add Show`, the blank
  pedigree print preview). The words below are copied from the screen.
- **Count:** 49 empty states checked across 23 screens and panels — **36 pass, 13 fail**. The 13
  failures are on 7 screens: Bench, Growth & Survival Lab, Breeding Record, Client CRM, Calendar,
  Economics and Mileage & Tax Log. The look pass changed no app code (this page, one row in each
  README and one `chats` wire entry); the later 2026-12-19 fix round fixed all 13 rows in commit
  `1a49a5c5e` (see Fix status below).

### Empty states that fail (13)

Each row gives the screen and panel, the exact current words, which part fails ((a) why it is
empty, (b) the one next action), and the sentence it should carry.

| # | Screen and panel | Exact words shown now | Fails | The sentence it should carry | File and lines |
| ---: | --- | --- | --- | --- | --- |
| 1 | Bench — empty queue, no filter set (empty herd) | Heading `No Rabbit Animals Match This Bench Filter`; body `Add active or junior rabbit records in the Herd Registry to start sequential cage-side entry.` | (a) the heading blames a filter when none is set; the body names the cause and the action | `No rabbit records are ready for Bench yet. Add active or junior rabbit records in the Herd Registry to start sequential cage-side entry.` | `src/components/BenchScreen.tsx:772-790` |
| 2 | Growth & Survival Lab — Select Rabbits to Compare (0/8) picker, empty herd | `No rabbit records match this filter.` | (a) and (b) — no filter is set, and there is no next action | `No rabbits in your herd yet. Add one in the Herd Registry to compare growth.` | `src/components/GrowthAndSurvivalLab.tsx:727-731` |
| 3 | Growth & Survival Lab — Reference Curve Overlays, Cohort Benchmark | `No cohort data points yet — the cohort average needs at least one weight check for rabbits.` | (b) — says why, names no way to add one | `No cohort data points yet — the cohort average needs at least one weight check for rabbits. Log a weight in Herd to see it.` | `src/components/GrowthAndSurvivalLab.tsx:826-830` |
| 4 | Breeding Record — Heritability (h²) Trends, three trait cards (Weight, ADG, Litter Size) | `Insufficient`, `n=0`, `No parent-offspring trait pairs recorded yet.` | (b) — says why, names no way to record a pair | `No parent-offspring trait pairs recorded yet. Log weights or litter outcomes for parents and offspring in Herd and Breeding Record to see heritability.` | `src/components/FounderAndHeritabilityPanel.tsx:608-620`; text from `src/domain/pedigreeAnalytics.ts:786-790` |
| 5 | Client CRM — Reservations & Deposits (0) tab, no reservations | `No reservations match the current filter.` (then `Create a reservation for an animal or upcoming litter pick to track deposits, pickup dates, and printable sales agreements.`, the no-sample-data note, `Create First Reservation`) | (a) — blames a filter that was never set; action button is present | `No reservations yet. Create a reservation for an animal or upcoming litter pick to track deposits, pickup dates, and printable sales agreements.` | `src/components/client-crm/ReservationsTab.tsx:43-63` |
| 6 | Client CRM — Buyer Waitlist (0) tab, no inquiries | `No waitlist inquiries match the current filter.` (then `Track ranked buyer requests by breed, variety, sex, and target pairing — then match available stock in one click.`, the note, `Add First Waitlist Inquiry`) | (a) — blames a filter that was never set; action button is present | `No waitlist inquiries yet. Track ranked buyer requests by breed, variety, sex, and target pairing — then match available stock in one click.` | `src/components/client-crm/WaitlistTab.tsx:44-64` |
| 7 | Client CRM — Client Directory (0) tab, no contacts | `No buyer contacts match the current filter.` (then `Save repeat show homes, 4-H/FFA families, homestead buyers, and preferred contact details here.`, the note, `Add First Client`) | (a) — blames a filter that was never set; action button is present | `No buyer contacts yet. Save repeat show homes, 4-H/FFA families, homestead buyers, and preferred contact details here.` | `src/components/client-crm/ClientsTab.tsx:39-59` |
| 8 | Calendar — Month view, selected day panel | `Nothing dated for Rabbit on this day.` | (a) and (b) | `Nothing dated for Rabbit on this day. Add a show, task, or breeding to put it on the calendar.` | `src/components/CalendarScreen.tsx:294-298` |
| 9 | Calendar — Agenda view, month list | `Nothing dated in December 2026 for Rabbit.` | (a) and (b) | `Nothing dated in December 2026 for Rabbit. Add a show, task, or breeding to put it on the calendar.` | `src/components/CalendarScreen.tsx:325-329` |
| 10 | Economics — Expenses, Receipts & P&L (0) tab, no ledger entries (also walked) | `No ledger entries match the current filter. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.` (plus the no-sample-data note and `Add First Ledger Entry`) | (a) — blames a filter that was never set | `No ledger entries yet. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.` | `src/components/economics/LedgerTab.tsx:297-315` |
| 11 | Economics — Automated Net Profit & Loss Margins, Per Litter (0) (also walked) | `No breeding / litter records found for this species and date window yet.` | (b) — says why, names no way to add a record | `No breeding or litter records in this date window yet. Log a breeding in Breeding Record to see its margin.` | `src/components/economics/LedgerTab.tsx:492-496` |
| 12 | Economics — Automated Net Profit & Loss Margins, Per Animal (0) (also walked) | `No individual animals have financial revenue or expenses in this window yet.` | (b) — says why, names no way to link one | `No animal has revenue or expenses in this window yet. Link a ledger entry to an animal or record a sale or purchase in Herd to see its margin.` | `src/components/economics/LedgerTab.tsx:554-558` |
| 13 | Mileage & Tax Log (0), fresh log (also walked) | `No mileage logs match the current filter. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.` (plus `Log First Business Trip`) | (a) — blames a filter that was never set | `No mileage logs yet. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.` | `src/components/MileageTaxPanel.tsx:540-558` |

Rows 10–13 are outside the shape's named screen list but are keeper-reachable once the hidden
Economics modules are switched on. Rows 10, 11, 12 and 13 repeat the four Economics fails recorded
on the 2026-12-15 walk (`EMPTY_STATES_2026-12-15.md` rows 21, 23, 24 and 27); they were not reached
by the 2026-12-18 keeper-build walk because those modules were hidden there.

### Fix status (2026-12-19)

All 13 failing rows are **fixed in commit `1a49a5c5e`**. Each screen now carries the proposed
sentence, and a filter is named only when a filter is active (the active-filter case keeps the
filter wording, verified by the existing filter tests). Each row has a red-first check in the
existing suite for its screen: 11 checks failed on the old words, then all 145 focused tests passed
on the new words.

| Row | Screen | Fixed | Closes 2026-12-15 row | Test file |
| ---: | --- | --- | --- | --- |
| 1 | Bench | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/benchScreenFlows.render.test.tsx` |
| 2 | Growth & Survival Lab picker | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx` |
| 3 | Growth & Survival Lab cohort benchmark | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx` |
| 4 | Breeding Record heritability trait cards | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/speciesPanels.render.test.tsx` |
| 5 | Client CRM Reservations | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/clientCrmWorkflows.render.test.tsx` |
| 6 | Client CRM Waitlist | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/clientCrmWorkflows.render.test.tsx` |
| 7 | Client CRM Client Directory | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/clientCrmWorkflows.render.test.tsx` |
| 8 | Calendar selected day | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/calendarScreen.render.test.tsx` |
| 9 | Calendar agenda | `1a49a5c5e` | — (new on this walk) | `src/components/__tests__/calendarScreen.render.test.tsx` |
| 10 | Economics ledger | `1a49a5c5e` | row 21, Ledger empty | `src/components/__tests__/economicsLedger.render.test.tsx` |
| 11 | Economics Per Litter margins | `1a49a5c5e` | row 23, Per Litter margins empty | `src/components/__tests__/economicsLedger.render.test.tsx` |
| 12 | Economics Per Animal margins | `1a49a5c5e` | row 24, Per Animal margins empty | `src/components/__tests__/economicsLedger.render.test.tsx` |
| 13 | Mileage & Tax Log | `1a49a5c5e` | row 27, Mileage tab empty | `src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx` |

### Empty states that pass, by screen

| Screen and panel | Exact words shown now | Why it passes | File and lines |
| --- | --- | --- | --- |
| Home — first-run card, no animals | `Start your herd` · `Register your first animal`; sample prompt `Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.` · `Load a sample herd` | Why: no herd yet, "Start your herd"; action: register the first animal or load a sample herd | `src/components/HomeSpeciesScreen.tsx:412-438` |
| Home — Week Ahead (collapsed header; expanded empty state) | Header `Week Ahead — Next 7 Days` · `Clear`; expanded 7-day `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.`; 14-day `No tasks or expected births scheduled within the next 14 days. Add a task in Tasks to see it here.` | Expanded message says why and names the action; the collapsed header alone shows only `Clear` (not counted as a sentence) | `src/components/HomeSpeciesScreen.tsx:645-652, 729-734` |
| Herd — empty herd | `No rabbit in your herd yet. Add the first one to start.` · `Register First Rabbit` | Why and the one action, with the button on the card | `src/components/herd/HerdListCard.tsx:97-126` |
| Herd — Archived (0), nothing archived yet | `No rabbit has been archived yet. Archived records show here.` | Says why the list is empty and what will appear here; the add door stays on the toolbar | `src/components/herd/HerdListCard.tsx:101-102` |
| Herd — filter or search with no match | `No rabbit records match this filter.` · `Clear Search “zzz”` and the status chips above | Names the filter and gives the clear control | `src/components/herd/HerdListCard.tsx:105-114` |
| Rabbit Hub — one species, no records | `Rabbit Hub is Ready` · `No rabbit records are logged yet. Register your first buck or doe to start your own herd — or load a sample herd to try pedigrees and Master Task List cascading.` · `Register First Rabbit` · `Add sample data` | Why and both next actions | `src/components/SpeciesDashboardScreen.tsx:755-786` |
| Care Journal — animal record, 0 entries | `Weights, Show Legs & Care Journal (0 entries)` · `No care or weight entries yet. Use Log Weight / Care above to add the first entry.` | Why and the button above | `src/components/herd/HerdCareJournal.tsx:542-545` |
| Animal record — breeding panel, no breeding for Juniper | `No breeding recorded for Juniper yet.` · `Start a breeding` | Why and the action | `src/components/herd/AnimalProfileView.tsx:973-976` |
| Animal record — parent slots, no sire or dam | `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` and `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` | Why and both routes | `src/components/herd/AnimalProfileView.tsx:926-930` |
| Growth & Survival Lab — Target / Goal Curve | `Rabbit Target / Goal Curve (0 pts, off)` · `No goal points yet, so no goal curve is drawn. Add a point with Edit Goal Curve, and this turns on by itself.` | Why and the control | `src/components/GrowthAndSurvivalLab.tsx:852-857` |
| Growth & Survival Lab — weight chart | `No weight-at-age data plotted yet` · `Select rabbits with a Birth Date and logged Weight Checks in Herd (or define a Target Goal Curve on the left) to chart growth rate trajectories.` | Why and both routes | `src/components/GrowthAndSurvivalLab.tsx:1014-1021` |
| Growth & Survival Lab — seasonal litter survival chart | `Log litter birth/weaning outcomes in the Breeding Ledger below to chart seasonal survival trends.` | Why and where to log them | `src/components/GrowthAndSurvivalLab.tsx:1493-1497` |
| Growth & Survival Lab — per-dam / per-sire ranking | `No settled rabbit litters recorded yet for does. A breeding settles once its status is past Planned in the Breeding Ledger — record an outcome there to see this ranking.` | Why and where to settle one | `src/components/GrowthAndSurvivalLab.tsx:1684-1690` |
| Breeding Record — pairing logger with empty herd | `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | Why and both routes (type names here, or add in Herd) | `src/components/breeding/PairingLoggerSection.tsx:243-254` |
| Breeding Record — task preview before a parent is picked | `To preview the tasks, pick a Buck and a Doe.` | Why and the two inputs | `src/components/breeding/PairingLoggerSection.tsx:127-130` |
| Breeding Record — Kindling Ledger (0) | `No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing.` | Why and the logger above | `src/components/breeding/BreedingLedgerSection.tsx:113-117` |
| Breeding Record / Genetics Lab — pairing comparison matrix | `Add at least one Buck and one Doe in your Rabbit Herd (or enable “Include Archived” above) to compare pairings side by side.` | Why and the inputs | `src/components/PairingComparisonMatrix.tsx:325-330` |
| Breeding Record — Founder-Loss Ledger cohort chart | `Record birth dates (\`YYYY-MM-DD\`) across at least 2 birth years to plot chronological Effective Founders (fe), Mean COI, and Weight h² trends.` | Why and the action | `src/components/FounderAndHeritabilityPanel.tsx:100-109` |
| Shows & Events — empty shows list | `No shows scheduled. Click “Add Show” to track entries, placements, awards, judge notes, and E-Leg certificates.` | Why and the `Add Show` button above | `src/components/speciesDashboard/SpeciesShowsList.tsx:80-84` |
| Shows & Events — Add Show, show-string picker with no animals | `No rabbit animals recorded yet. Add one in the Herd tab, then pick it here for the show string.` | Why and the Herd route; reached at 390 by pressing `Add Show` | `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx:202-207` |
| Health Wikis & Vet PDFs — local vet PDF folder pointer, none pointed | `No local vet PDF folder pointed yet` · `Connect a folder or record a device path to keep offline vet guides handy and schedule external folder backup reminders.` · `Connect Vet PDF Folder` · `Open PDF File(s)` | Why and both actions; the curated wiki list above is populated (20 links) | `src/components/HealthReferencePanel.tsx:960-985`; text in `src/domain/healthReference.ts:990-1002` |
| Import/Export — System Backup, never exported | `No external backup saved yet` · `Press Complete Archive (.ZIP) below to download a complete .ZIP backup and safeguard your records, database, and images.` | Why and the button below | `src/components/hub/HubBackupPanel.tsx:201-207`; text in `src/domain/backupStatus.ts:407-410, 511-515` |
| Import/Export — Local Backups (0) | `No local backups saved yet. Save a manual snapshot anytime or edit records to trigger automatic rolling & monthly snapshots.` | Why and both ways to create one | `src/components/UnifiedBackupVaultPanel.tsx:367-371` |
| Import/Export — single-animal exporter, no animal picked | `No animals yet — add one in Herd first` in the Subject Animal picker; `Add or select an animal first.` on the disabled button | Why and the Herd route; the export button is disabled with the same reason | `src/components/importExport/ExportersSection.tsx:228-234, 288-296` |
| Photo gallery — animal record, 0 photos | `Animal Photos (0)` · `+ Add Photos` · `Add 1 or multiple photos for Juniper` · `Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)` | Shows 0 photos and gives the one add action in a dropzone button; note it does not literally say "No photos yet" | `src/components/AnimalPhotoGallery.tsx:492-500, 535-552` |
| Pedigree — no subject | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` · `Print / Export Blank Pedigree Template` | Why and the Herd route, plus the blank-template print door | `src/components/pedigree/PedigreeEmptyState.tsx:43-56` |
| Print preview — blank pedigree template | `Blank 3-Generation Pedigree Template — Rabbit` · `Save Web Page` · `Save PDF` · `Print` with its style options | Opens from the Pedigree empty state and prints a blank form on purpose; no empty list, so no empty-state gap | `src/components/PrintPreviewModal.tsx:990-995`; `src/components/pedigree/BlankTemplatePrintPreview.tsx` |
| Tasks — Open filter empty (also walked) | `No tasks here — add one above and it joins the hub board.` | Why and the `Add Task` button above | `src/components/TasksScreen.tsx:434-439` |
| Tasks — Done filter empty (also walked) | `No tasks are ticked off yet.` | Names the filter state; `Open`, `Done` and `All` stay on screen; `Add Task` stays above | `src/components/TasksScreen.tsx:434-439` |
| E-Legs — empty herd (also walked) | `No animals yet for Rabbit. Add one in the herd first.` | Why and the Herd route | `src/components/ELegsScreen.tsx:369-372` |
| Reports — empty report table (also walked) | `The rabbit herd is empty. Use Register First Rabbit in Herd to add the first record.` | Why and the action | `src/domain/reportGenerators.ts:188-194` |
| Economics — Meat & Pelt Yields (0) (also walked) | `No meat or pelt processing logs recorded for Rabbit yet. Track scheduled butcher dates, live vs. dressed carcass yields, and pelt grades.` · `Schedule or Log Harvest` | Why and the action button | `src/components/economics/ProcessingTab.tsx:212-221` |
| Economics — 4-H / FFA Project Books (0) (also walked) | `No 4-H / FFA Project Record Books Yet` · description · `Create 4-H / FFA Project Book` | Why and the action button | `src/components/economics/ProjectsTab.tsx:124-150` |
| Feed — Inventory & Lots (0) (also walked) | `No Rabbit feed batches logged yet` · `Snap a photo of the sewn feed tag or receipt to auto-scan the mill lot number before compression, or type purchase details manually.` · the no-sample-data note · `Add First Feed Batch` | Why, two ways to add, and the button | `src/components/feed-ledger/FeedLedgerInventoryTab.tsx:160-175` |
| Personal Journal — no entries (also walked) | `No rabbit personal journal entries yet. Start a date-organized log of herd observations, show reflections, or breeding notes.` · the no-sample-data note · `Write First Journal Entry` | Why and the action | `src/components/JournalScreen.tsx:637-655` |
| Genetics Lab — carrier status (also walked) | `No carrier disclosures, cleared proofs or genotype records yet — add them on an animal record and they appear here.` · the no-sample-data note | Why and where to add them | `src/components/GeneticsScreen.tsx:99-106` |

### Not counted as empty states

- **Home species list:** `Your Livestock (1)` holds the preset `Rabbit` card (`#1`, `Open Hub`); it is
  not empty because one preset species always stays.
- **Memo Pad:** a blank editor with `0 / 50,000 chars · Plain text only (scripts disabled)` and
  `Stored locally on device`; there is no list to be empty.
- **Judge's Notebook:** a one-time gate screen (`Enable The Judge's Notebook` / `Not Right Now`), not
  an empty state.
- **Counts and metric tiles:** `0 open · 0 done`, `0 animals · 0 breedings`, `0 photos · 0 B`,
  `0 snapshots`, `0 pts, off`, `No pelt grades yet`, `Unweighed`, `0 legs`, `Unregistered`,
  `No loci entered yet` — counts or field placeholders, not empty-state sentences.
- **Not reached on an empty workspace:** the Herd archived view needs one saved animal to select
  Archived and see its own empty card; the show editor's archived-only picker needs one archived
  animal; the pedigree parent picker needs a subject; the waitlist match expand needs one waitlist
  entry. The empty states that need no record were all reached.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `origin/main` `afb2dfabf` (fetched 2026-12-19). Working branch:
  `freebuff/eb1817f7da4c6597e81cca3a`. App source not changed.
- **Build:** `npm run build:audit` (`PEDIGREE_HIDDEN_AUDIT=1`), exit 0; `dist/build.json` has
  `commit: afb2dfab`, `dev: false`. Served with `npx vite preview --host 0.0.0.0 --port 3016
  --bypass-lock`; loopback only.
- **Modules switched on:** `pedigree.dev.moduleStatusOverrides.v1` in `localStorage`
  (`src/app/moduleHiderIds.ts:628`) with `active` for `shows`, `e-legs`, `calendar`, `crm`,
  `journal`, `growth`, `genetics`, `economics`, `feed`, `reports`, `judge`, `healthReference`,
  `cages`, `wool`, `youth-4h-books`, `youth-ffa-books`, `admin`, `pedigree-cards`, `cage-cards`,
  `binder-export`, `report-dto`, `ocr-parser`, `p2p-sync`, `cloud-sync`.
- **Browser:** Playwright headless Chromium (`chrome-headless-shell` 1255, installed for this run),
  fresh context per run, `serviceWorkers: 'block'`, viewports 1280 × 900 and 390 × 844. Browser
  errors: none on either width. Route changes used client-side history
  (`history.pushState({pedigreeRoute: route}, ...)` + `popstate`), as the 2026-12-15 walk did; no
  full reload on a hidden route.
- **Workspace:** fresh Getting Started, Rabbit only, `getting-started-mode=empty`; no sample data.
  One Doe `Juniper` (no breed, saved with `Save Anyway`) was added through the real form for the
  animal record panels only. The 390 walk ran on a new empty context without that animal.
- **Counts:** 49 states checked: 36 pass, 13 fail. By scope: named screens 36 states (27 pass, 9
  fail); also-walked screens 13 states (9 pass, 4 fail). Failing screens: Bench (1), Growth &
  Survival Lab (2), Breeding Record (1), Client CRM (3), Calendar (2), Economics (3), Mileage & Tax
  Log (1). The 13 failures are rows 1–13 above.
- **Reached 390 checks:** the same failing strings were confirmed at 390 × 844 for Bench, Growth
  picker / cohort / chart, all three CRM tabs, Calendar day and Agenda, and the Show editor's
  `No rabbit animals recorded yet...` sentence. The 1280 × 900 walk covered every route, the CRM
  tabs, Calendar Agenda, the vet docs panel, the Pedigree blank preview and the one-animal record.
- **Source anchors (failures):** `BenchScreen.tsx:772-790`; `GrowthAndSurvivalLab.tsx:727-731,
  826-830`; `FounderAndHeritabilityPanel.tsx:608-620` + `pedigreeAnalytics.ts:786-790`;
  `ReservationsTab.tsx:43-63`; `WaitlistTab.tsx:44-64`; `ClientsTab.tsx:39-59`;
  `CalendarScreen.tsx:294-298, 325-329`; `economics/LedgerTab.tsx:297-315, 492-496, 554-558`;
  `MileageTaxPanel.tsx:540-558`.
- **Source anchors (passes):** `HomeSpeciesScreen.tsx:412-438, 645-652, 729-734`;
  `HerdListCard.tsx:97-126`; `SpeciesDashboardScreen.tsx:755-786`; `HerdCareJournal.tsx:542-545`;
  `AnimalProfileView.tsx:926-930, 973-976`; `GrowthAndSurvivalLab.tsx:852-857, 1014-1021,
  1493-1497, 1684-1690`; `PairingLoggerSection.tsx:127-130, 243-254`; `BreedingLedgerSection.tsx:113-117`;
  `PairingComparisonMatrix.tsx:325-330`; `FounderAndHeritabilityPanel.tsx:100-109`;
  `SpeciesShowsList.tsx:80-84`; `SpeciesShowFieldsGrid.tsx:202-207`; `HealthReferencePanel.tsx:960-985`
  + `healthReference.ts:990-1002`; `HubBackupPanel.tsx:201-207` + `backupStatus.ts:407-410, 511-515`;
  `UnifiedBackupVaultPanel.tsx:367-371`; `ExportersSection.tsx:228-234, 288-296`;
  `AnimalPhotoGallery.tsx:492-500, 535-552`; `PedigreeEmptyState.tsx:43-56`;
  `PrintPreviewModal.tsx:990-995`; `TasksScreen.tsx:434-439`; `ELegsScreen.tsx:369-372`;
  `reportGenerators.ts:188-194`; `economics/ProcessingTab.tsx:212-221`;
  `economics/ProjectsTab.tsx:124-150`; `FeedLedgerInventoryTab.tsx:160-175`;
  `JournalScreen.tsx:637-655`; `GeneticsScreen.tsx:99-106`.
- **Fix round (2026-12-19), commit `1a49a5c5e`:** changed the rendered words in `BenchScreen.tsx`,
  `GrowthAndSurvivalLab.tsx`, `pedigreeAnalytics.ts`, `ReservationsTab.tsx`, `WaitlistTab.tsx`,
  `ClientsTab.tsx`, `crmTypes.ts`, `ClientCrmScreen.tsx`, `CalendarScreen.tsx`, `LedgerTab.tsx` and
  `MileageTaxPanel.tsx`. Filter mention is gated by active filters (`benchFiltersActive`,
  `growthPickerFilterActive`, `reservationFilterActive`, `waitlistFilterActive`,
  `clientKindFilterActive`, `ledgerFilterActive`, and `mileageLogs.length === 0` vs filtered).
  Red-first: 11 new/updated checks failed on the old words across 7 suites; after the fix, the 9
  focused suites passed (145 tests). Rows 10–13 close `EMPTY_STATES_2026-12-15.md` rows 21, 23, 24
  and 27. Also in this round: the repeat-questions page Q2 row was corrected and Casey's Q2 answer
  was appended to the ask line.
- **Not touched by the look pass or the fix round:** fixtures, gates, ceilings, budgets,
  `package.json`, prompts, `release.yml`, the live site, and `AskKim/Pedigree`. The look pass changed
  only `docs/README.md`, `docs/agent/README.md`, this page and the wire files; the fix round changed
  the 11 source files above, 7 existing test files, the repeat-questions findings page, the ask
  line (`casey.md` + `INDEX.md`), this page, and the wire files.
- **Checks for this pass:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`.
  The findings page is linked from the Read this first table in `docs/README.md` and the findings
  table in `docs/agent/README.md`; the wire entry is in `docs/agent/team/wire/chats.md`.
