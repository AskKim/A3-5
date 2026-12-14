SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Every empty state a keeper can meet

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

An empty state is what a screen shows when it has nothing to list. The good ones say two things: why the screen is empty, and what to do next. This page lists the ones that do not.

I read the source of every screen that a keeper build ships, on 2026-12-14. I did not change any code.

**The count:** I checked 35 empty states, on 16 routes. 25 of them pass. 10 fail the test.

### The 10 that fail, worst first

1. **Breeding Lab, the pairings list under the logger.** File: `src/components/breeding/BreedingLedgerSection.tsx`. A keeper sees: "No rabbit pairings recorded yet." It does not say why, and it offers no next step. The logger that makes the first pairing sits above it, but nothing says so.
2. **Dashboard, the pairings card.** File: `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx`. A keeper sees: "No active rabbit pairings right now." Same gap. It does not say whether the herd has no animals or no pairing is open, and it gives no way forward.
3. **Herd, an animal's care and weight log.** File: `src/components/herd/HerdCareJournal.tsx`. A keeper sees: "No care or weight entries yet." The form is above it, but the sentence never says to use it.
4. **Dashboard, the locations card.** File: `src/components/speciesDashboard/SpeciesCagesList.tsx`. A keeper sees: "No locations added yet." It does not say what a location is for, and it names no button. The same screen elsewhere says "Use Add Location to start your", so the words exist in the repo already.
5. **Growth & Survival Lab, the parent ranking table.** File: `src/components/GrowthAndSurvivalLab.tsx`. A keeper sees: "No settled rabbit litters recorded yet for does." It does not say what makes a litter settled, and it names no next step.
6. **Dashboard, the show-entries animal picker.** File: `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx`. A keeper sees: "No rabbit animals recorded yet." No reason and no button. Shows is a hidden module, but this picker is part of a keeper screen.
7. **All Species (Home), the chores and births list.** File: `src/components/HomeSpeciesScreen.tsx`. A keeper sees: "No chores or expected births scheduled within the next 7 days." It says why (the window), but it offers nothing to do: no link to Tasks, no way to widen the window.
8. **Prompts Directory, the active list.** File: `src/components/PromptsDirectoryScreen.tsx`. A keeper sees: "No active prompt files were found in /prompts/." It says where, not why, and not what to do.
9. **Prompts Directory, the archived list.** Same file. A keeper sees: "No archived prompts detected in /prompts/." The same gap. It matters less than the active list, so it sits lower.
10. **Import / Export Hub, the exporter animal picker.** File: `src/components/importExport/ExportersSection.tsx`. A keeper sees: "No animals in scope" inside the picker. It names no reason and no fix. The fix is one control away (the species scope), but nothing says so.

### Screens that already pass

25 empty states pass. They say why and what next, or they are a filter result with the filter right there. Examples: the empty herd ("Add the first one to start." with a button), the empty Pedigree (with a blank-template button), an empty Memo Pad ("Switch to Write to add notes."), an empty Growth chart (names Herd weights and the goal curve), and an empty backup vault ("Save a manual snapshot anytime").

### One near-miss worth naming

The Bench empty queue says both things, but its heading reads "No Rabbit Animals Match This Bench Filter" even when the herd has no animals at all. In that case it blames a filter that was never set. The paragraph under it is correct. It does not fail the test, so it is not in the ten.

### What I skipped, and why

I judged only modules that read `active` in `src/app/moduleHiderIds.ts`. That left out 16 content modules and 11 framework modules (`admin` is one of them in a keeper build), for example Feed, Economics, CRM, Reports, Journal, Judge, Genetics, Shows, E-Legs, Calendar, QR codes, the youth record books, the Herd/Boss and Evans readers, OCR, both sync transports, the species guides and the whole Admin room. They ship no screens in a keeper build, so their empty states cannot be reached.

Prompts, Suggestions, the Hide Module Helper and Workflows are `active` modules, but their only door is Admin, which a keeper build hides. Their wording is still listed here, because the module is on.

### What this page does not prove

I read the source. I did not run a build and I did not open the screens in a browser. So every quote below is the string the code passes to the screen, not a screenshot. Settings showed no list-level empty state in the source, so it has no row here.

**Next job this one reveals:** the ten wordings want one shared sentence each, and that is a code change, not a look. It waits on Kim's ruling, because it touches three screens' text and the repo is frozen.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Tree: `AskKim/A3-5`, branch `freebuff/2843c611e6d774dbb1cce2c4`, starting commit `ad92315`.
- Module judge: `MODULE_STATUS` in `src/app/moduleHiderIds.ts`, read as the keeper build ships it (`admin` resolves to `hidden` through `__PEDIGREE_ADMIN_STATUS__`). Active content modules: `dashboard`, `herd`, `bench`, `breeding`, `growth`, `pedigree`, `memo`, `tasks`. Active framework modules with a route: `importExport`, `prompts`, `suggestions`, `hider-helper`, `hide-module`, `workflows`, `development`. Shell routes: `home`, `settings`.
- Route table: `ROUTE_VIEWS` in `src/components/routes/index.tsx`; each route file names the screen it mounts.
- Finding method: read each screen and its rendered panels, then take the literal string that renders when the list is empty. Quotes below keep the JSX interpolations as they appear in source, so a species name reads as `{species}`; the default species is Rabbit.
- Empty-state components found and read whole: `src/components/EmptyWorkspaceNotice.tsx` (the deep-link notice, which passes), `src/components/pedigree/PedigreeEmptyState.tsx` (passes).
- Counts are from the table below: 35 states, 25 pass, 10 fail.

### The 10 failures

`why` and `next` are the two halves of the done-when; `no` means the screen does not answer that half.

| # | Route / screen | File:line | What the keeper reads | why | next |
| --- | --- | --- | --- | --- | --- |
| 1 | Breeding Lab — ledger list | `src/components/breeding/BreedingLedgerSection.tsx:105` | `No {species} pairings recorded yet.` | no | no |
| 2 | Dashboard — pairings card | `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:91` | `No active {species} pairings right now.` | partial (says "active", not whether the herd is empty) | no |
| 3 | Herd — animal care log | `src/components/herd/HerdCareJournal.tsx:454` | `No care or weight entries yet.` | no | no |
| 4 | Dashboard — locations card | `src/components/speciesDashboard/SpeciesCagesList.tsx:88` | `No locations added yet.` | no | no |
| 5 | Growth & Survival — parent ranking | `src/components/GrowthAndSurvivalLab.tsx:1671` | `No settled {species} litters recorded yet for {role}s.` | partial ("settled" is never defined on the screen) | no |
| 6 | Dashboard — show-entries picker | `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx:191` | `No {species} animals recorded yet.` | no | no |
| 7 | All Species — agenda | `src/components/HomeSpeciesScreen.tsx:590` | `No chores or expected births scheduled within the next {n} days.` | yes | no |
| 8 | Prompts Directory — active | `src/components/PromptsDirectoryScreen.tsx:441` | `No active prompt files were found in {PROMPTS_FOLDER_PATH}/.` (`/prompts/`) | partial (names the folder, not the cause) | no |
| 9 | Prompts Directory — archived | `src/components/PromptsDirectoryScreen.tsx:474` | `No archived prompts detected in {PROMPTS_FOLDER_PATH}/.` | partial | no |
| 10 | Import / Export Hub — exporter picker | `src/components/importExport/ExportersSection.tsx:291` | `No animals in scope` (a `<option>`) | no | no |

Ranking is by cost to a first-time keeper: 1–4 sit where the next action lives and leave a keeper stopped on a bare noun; 5–6 are blocks inside a working page; 7–9 are a stated window or a stated folder; 10 is one control.

### The 25 that pass

| Route / screen | File:line | What the keeper reads | why | next |
| --- | --- | --- | --- | --- |
| Dashboard — hub, nothing logged | `src/components/SpeciesDashboardScreen.tsx:748` | `{species} Workspace Hub is Ready` + `No {species} records are logged yet. Register your first {maleLabel} or {femaleLabel} … or load a sample herd …` | yes | yes (Register First, Add sample data) |
| Dashboard — chores card, open | `src/components/SpeciesHubBlocks.tsx:561` | `All {species} chores are caught up.` | yes (filter state) | n/a |
| Dashboard — chores card, done | `src/components/SpeciesHubBlocks.tsx:562` | `No completed chores yet.` | yes (filter state, tabs visible) | n/a |
| Herd — empty herd | `src/components/herd/HerdListCard.tsx:93` | `No {species} in your herd yet. Add the first one to start.` | yes | yes (Register First) |
| Herd — filtered list | `src/components/herd/HerdListCard.tsx:94` | `No {species} records match this filter.` | yes | yes (Clear Search) |
| Bench — empty queue | `src/components/BenchScreen.tsx:748` | `No {species} Animals Match This Bench Filter` + filter or Herd guidance | yes (paragraph) | yes (Reset Bench Filters, Back to Hub) |
| Breeding — logger, empty herd | `src/components/breeding/PairingLoggerSection.tsx:195` | `Nothing is registered in the {species} herd yet. Type a {maleLabel} and a {femaleLabel} below …` | yes | yes |
| Breeding — ledger, filtered | `src/components/breeding/BreedingLedgerSection.tsx:113` | `No {species} pairings matched your filter.` | yes | yes (Reset Ledger Filter) |
| Growth — weight chart | `src/components/GrowthAndSurvivalLab.tsx:999` | `No weight-at-age data plotted yet` + `Select {species}s with a Birth Date and logged Weight Checks in Herd (or define a Target Goal Curve on the left) …` | yes | yes |
| Growth — cohort switch off | `src/components/GrowthAndSurvivalLab.tsx:812` | `No cohort data points yet — the cohort average needs at least one weight check for {species}s.` | yes | yes (implied) |
| Growth — goal curve off | `src/components/GrowthAndSurvivalLab.tsx:838` | `No goal points yet, so no goal curve is drawn. Add a point with Edit Goal Curve, and this turns on by itself.` | yes | yes |
| Growth — seasonal survival chart | `src/components/GrowthAndSurvivalLab.tsx:1480` | `Log litter birth/weaning outcomes in the Breeding Ledger below to chart seasonal survival trends.` | implied | yes |
| Pedigree — no subject | `src/components/pedigree/PedigreeEmptyState.tsx:48` | `Add a {species} in the Herd tab to explore multi-generation pedigree charts.` | yes | yes (blank template) |
| Memo Pad — read view | `src/components/SpeciesMemoScreen.tsx:475` | `Nothing written in {species} Memo Pad yet. Switch to Write to add notes.` | yes | yes |
| Tasks — list empty | `src/components/TasksScreen.tsx:197` | `No chores here — add one above and it joins the hub board.` | implied | yes |
| Tasks — done filter | `src/components/TasksScreen.tsx:196` | `No chores are ticked off yet.` | yes (filter state) | n/a |
| Import / Export — vault snapshots | `src/components/UnifiedBackupVaultPanel.tsx:366` | `No local vault snapshots recorded yet. Save a manual snapshot anytime or edit records to …` | yes | yes |
| Import / Export — cold store | `src/components/ColdStoreModal.tsx:219` | `No animals have been offloaded to OPFS cold store yet. Mark an animal Sold or Deceased, or select animals in Herd Registry -> Offload to cold store.` | yes | yes |
| Development — boot log | `src/components/BootLogPanel.tsx:98` | `Nothing recorded yet. This device writes one entry each time the app opens.` | yes | n/a |
| Development — diagnostics filter | `src/components/diagnostics/DiagnosticsLogViewer.tsx:170` | `No diagnostic entries match this filter yet.` | yes (filter state) | n/a |
| Suggestions — empty backlog | `src/components/SuggestionsBacklogScreen.tsx:264` | `No Backlog Items Found in {SUGGESTIONS_BACKLOG_PATH}` + `… Use the New Idea button above to capture new ideas offline.` | yes | yes |
| Suggestions — no match | `src/components/SuggestionsBacklogScreen.tsx:278` | `No backlog items match "{query}".` | yes (filter state) | n/a |
| Suggestions — captured ideas | `src/components/SuggestionsBacklogScreen.tsx:758` | `No pending ideas captured yet. Tap New Idea above to record a suggestion offline.` | yes | yes |
| Hide Module Helper — filtered chart | `src/components/ModuleMaintenanceSection.tsx:363` | `No module is {filter} in this build.` | yes (filter state) | n/a |
| Workflows — file with no summary | `src/components/AdminWorkflowsScreen.tsx:209` | `… paragraph yet. Its file is human-gated, so read …` | yes | yes |

### Near-miss, not counted as a failure

`src/components/BenchScreen.tsx:748` — the heading hard-codes "This Bench Filter" while the paragraph correctly branches to the empty-herd case. A keeper whose herd is empty is told a filter matched nothing, though no filter is set. Wording defect, one string: it belongs with the ten, in whatever change touches them.

### Gaps in this record

- No build, no browser. Every quote is the source string; none was read off a rendered screen.
- Settings: no list-level empty state found in `src/components/settings-sync/` or `SettingsScreen.tsx`. Not proved absent, only not found.
- Hidden modules were skipped by instruction, so their empty states stay unjudged. Content, 16: `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `genetics`, `shows`, `e-legs`, `leg-entry`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`. Framework, 11: `herdboss`, `evans-importer`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`, `ocr-parser`, `p2p-sync`, `cloud-sync`, `documentation`, `admin`. Counted with `npx tsx -e "…MODULE_STATUS…"` on this tree.
- Prompts, Suggestions, Hide Module Helper and Workflows are `active` but keeper-unreachable (their only door is Admin, hidden in a keeper build). Their states are judged, not walked.
- Not touched, by the freeze: no source change, no new gate, no test. The fix for the ten is a wording change with one shared sentence per case, and it needs Kim's ruling first.
