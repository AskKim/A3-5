SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Site field guide read — 2026-12-20

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` `3d2f6f4e04a99103da19432cdde81baa7c70e0fd` (`git fetch origin +refs/heads/main:refs/remotes/origin/main` before reading). The target page was last changed at `55f2b23f3` and is 485 lines.
**Job:** fresh cold read of [`docs/agent/state/SITE_FIELD_GUIDE.md`](../state/SITE_FIELD_GUIDE.md). Read-only on the guide in this round: no line of `SITE_FIELD_GUIDE.md` was edited in this round. Docs only: no source, test, workflow, deploy, rule, gate or budget file changed. No source line below is a proposed fix; this table is the input for the fix round.

**State today (2026-12-21):** All 19 breaks (B1–B19) are fixed in `docs/agent/state/SITE_FIELD_GUIDE.md` by `50e7ff18c` (on `main`). Docs-only fix; no test pins it; `npm run check:doc-claims` and `npm run audit:docs -- --check` pass on this tip. The rows and line numbers below stay on the base `3d2f6f4e0`.

## PART 1 — FOR HUMANS

I checked the guide's screen, field, button, route, module, data and proof claims against the same commit's source. I checked **39 claim groups**: **20 hold** and **19 break**. Six more claims in the guide are dated browser observations or cross-repository statements that this repository cannot prove; they are listed at the end and are not counted.

The breaks were real, not stylistic, at the base `3d2f6f4e0`; all 19 are fixed by `50e7ff18c`. The most misleading were:

- The Settings button story is backwards: the guide's header table and oddity 9 say the button turns into **Back** and `s` cannot return to Settings. Current `src/App.tsx:859-873` keeps the button labelled **Settings**, marks it current, and opens Settings; the screen's own **Back to All Species** control is the way back.
- The guide says `src/App.tsx` owns four app-level lazy dialogs. `src/components/ShellModals.tsx:20-63` declares five and renders five (`:132,174,211,236,311`); `ShortcutsHelpDialog` is the fifth. This is the same stale count R5 recorded for `src/components/README.md`.
- The SQLite paragraph mixes domain records and database rows. All 23 DDL tables have an `id TEXT` and `updated_at`, but none has a `_rev` column, `workspace_settings.id` is the fixed string `workspace_settings`, and sample rows use deterministic ids such as `seed-rabbit-care-1`. `_rev` is a domain sync counter (`src/domain/__tests__/backupFieldRoundTrip.test.ts:70-73,201-203` says SQLite rows carry none).
- A deleted domain module is still listed: `planClaims.ts` is in the module table at line 289, but `df408ca8a` dropped the plan queue and deleted the file; it is absent on main.
- Several visible control names have changed: print-preview buttons are now **Share HTML File / Save HTML File / Save PDF / Print** (not the four old `.HTM`/`.PDF` names), the home CTA is **Open Import/Export (Backups, Restore & Sync)** (not "Import hub"), the Getting Started sample option is **Explore with a sample herd** (not "Start with a sample herd"), and the Breeding cascade label now ends in **tasks** (not "chores").
- The sample-size table is off by one for Alpaca: the builder returns **324 animals / 357 records**, not 324 / 358.
- The wool line points at the wrong lines in `AnimalProfileView.tsx`: the `ModuleOwned moduleId="wool"` wrapper is at **1414-1424** (comment at 1413), not 1398-1408. The guide also says the pedigree print styles include **IAGARB German Angora**; `PedigreeStylePanel.tsx:84-89` filters that layout and preset out while `wool` is hidden, which is the default in `MODULE_STATUS`.

### What was read and at which commit

- `git fetch origin +refs/heads/main:refs/remotes/origin/main` -> `3d2f6f4e04a99103da19432cdde81baa7c70e0fd`.
- `docs/agent/state/SITE_FIELD_GUIDE.md` (485 lines, unchanged from `312e0096f` to `3d2f6f4e0`).
- Source read on that tree: `src/components/routes/index.tsx` and route files; `src/hooks/workspaceStore/workspaceRoutes.ts`; `src/domain/deepLinkRoutes.ts`; `src/domain/routePaths.ts`; `src/app/moduleHiderIds.ts`; `src/components/RouteHeading.tsx`, `PrimaryNav.tsx`, `MobileBottomNav.tsx`, `ShellModals.tsx`; `src/App.tsx`; `src/components/GettingStartedScreen.tsx`, `HomeSpeciesScreen.tsx`, `HerdScreen.tsx`, `herd/HerdListCard.tsx`, `herd/AnimalProfileView.tsx`, `herd/HerdCareJournal.tsx`, `speciesDashboard/SpeciesDashboardOverlays.tsx`, `Weight`-independent sample data; `src/components/breeding/PairingLoggerSection.tsx`; `src/components/pedigree/PedigreeControlsPanel.tsx`, `pedigree/PedigreeCanvas.tsx`; `src/components/print-preview/PreviewToolbar.tsx`, `PedigreeStylePanel.tsx`, `src/domain/pedigreePrintStyles.ts`; `src/components/hub/HubHeader.tsx`, `hub/HubBackupPanel.tsx`, `ImportExportHubScreen.tsx`; `src/components/settings-sync/SettingsOverviewPanel.tsx`, `BackupInstallShortcutsSection.tsx`, `src/components/SettingsAndSyncScreen.tsx`; `src/components/AdminScreen.tsx`; `src/components/PromptsDirectoryScreen.tsx`, `src/domain/promptsCatalog.ts`; `src/storage/sqliteSchema.ts`, `sqliteRowWriters.ts`; `src/domain/models/helpers.ts`, `speciesPresets.ts`, `sampleData.ts`; `src/components/development/RuntimeSyncWorkspace.tsx`; `src/sw.ts`; `vite.config.ts`.
- Evidence commands: node regex over `sqliteSchema.ts` (23 `CREATE TABLE IF NOT EXISTS`, no `_rev` column); `npx tsx` calling `buildSampleDataForSpecies` for all 11 presets; `npx vitest run src/domain/__tests__/promptsCatalog.test.ts --reporter=dot` (1 file, 4 tests passed); `git show b05342aa`, `git show -s --format='%h %ad %s' --date=iso e804c6ae8 df408ca8a`; `git log -S'No rabbit records match this filter'`; grep over `src/` for names and button labels.

### Claims that hold (20)

| # | Page line(s) | Claim | Source proof on `3d2f6f4e0` |
| --- | --- | --- | --- |
| H1 | 36 | Version `0.1.0-alpha.3`, schema 6, `minDirectUpgradeSchema` 4 | `package.json` version; `public/version.json` fields; `src/domain/upgradeGate.ts` `CURRENT_APP_VERSION` |
| H2 | 72-73 | Boot lock hashes `src/main.tsx`, `src/App.tsx`, `index.html` | `src/domain/bootEntryLocks.ts` keys |
| H3 | 90 | `RouteHeading` supplies the `<h1>` for `home`, `dashboard`, `herd`, `breeding`, `pedigree` | `src/hooks/workspaceStore/workspaceRoutes.ts:96-102`; `RouteHeading.tsx:31-37` |
| H4 | 91 | Primary nav names; Growth/Reports filtered; Bench/Memo from `xl`; nav hidden below `md` | `src/components/PrimaryNav.tsx:16-25,43-45,55-58` |
| H5 | 95 | Keyboard shortcuts `h,d,r,k,b,p,f,e,c,j,g,o,i,s,?`; hidden module key ignores with no toast | `src/App.tsx:498,510-526`; `src/components/ShortcutsHelpDialog.tsx:28-45` |
| H6 | 108-111 | 15 deep-link ids, including the hidden names refused until their module is on | `src/domain/deepLinkRoutes.ts:16-32,45-48` |
| H7 | 107 | Only `importExport` -> `import-export` slug differs | `src/domain/routePaths.ts:34-36` |
| H8 | 385-394 | Active and hidden module lists; admin keeper hidden; followers match | `src/app/moduleHiderIds.ts:157-214,518-524` |
| H9 | 220-228 | 23 SQLite tables with the exact listed names | node regex over `src/storage/sqliteSchema.ts` |
| H10 | 231 | Every table except workspace/settings-level tables has a `species` column | node check: only `workspace_settings` and `species_profiles` lack it |
| H11 | 306-308 | Ten of the eleven species sample rows (Rabbit, Goat, Sheep, Swine/Pig, Cattle, Guinea Pig, Chinchilla, Ferret, Dog, Cat) | `npx tsx` `buildSampleDataForSpecies` output; Alpaca is the one break |
| H12 | 306,309-312 | Rabbit seed: 293 animals, 11 non-archived (7 Active + 4 Junior), 282 archived, 3 breedings, 7 tasks (5 open/2 done), 13 cages in 6 sections, 8 care logs, 2 shows, 1 photo, 327 records | `npx tsx` builder output and `sampleData.ts:463` |
| H13 | 160-162 | Empty herd sentence, filtered sentence, and "Since 2026-12-12" | `src/components/herd/HerdListCard.tsx:102-105`; `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx:317,625`; commit `e20a02f5e` dated 2026-12-12 adds the filtered sentence |
| H14 | 189 | Prompts "41 total files · 38 active · 3 archived", View Source and Refresh | `npx vitest run src/domain/__tests__/promptsCatalog.test.ts` passed (4 tests); `src/components/PromptsDirectoryScreen.tsx:259,343-351` |
| H15 | 99,187-188 | Admin quote and nine tool cards; separate Hide Module Helper and docs rows | `src/components/AdminScreen.tsx:287-288,408-465,543` |
| H16 | 135 | Settings has six collapsible sections with those names | `src/components/SettingsAndSyncScreen.tsx:246-288`; `settings-sync/useSettingsSyncBindings.tsx:22-27` |
| H17 | 410,463-470 | Wool decision ids/statuses; `moduleHiderIds.ts` lines 106, 209, 470-475; `WoolHarvestPanel.tsx:10-11` stale comment and missing `isWoolModuleEnabledForSpecies` | `docs/decisions/decisions.json` (`2026-12-15-...` active, `2026-12-12-...` superseded); source lines read |
| H18 | 407-408,447,462 | `b05342aa` is on main (2026-12-12) and fixes the route notice and address-bar rewrite; current startup uses `explainUnavailableRouteHint` only for refused links | `git show b05342aa`; `src/hooks/workspaceStore/useStartupHydration.ts:555-620` |
| H19 | 332-336,423 | `ADMIN-DEV-BULLETPROOF-1` is commit `e804c6ae8` dated 2026-12-17, base offline precache claim; manifest shortcuts, file handlers, share target, launch handler, screenshots and maskable icons | `git show -s e804c6ae8`; `src/sw.ts:394`; `vite.config.ts:754-866` |
| H20 | 475-476,480 | `PRERENDERED_PAGE_COPY` is at `scripts/prerender.ts:57`; `knowledge:write` script exists; `ROUTE_TITLES`/`NON_SPECIES_ROUTES` live in `workspaceRoutes.ts` | `scripts/prerender.ts:57`; `package.json` scripts; `workspaceRoutes.ts` |

### Breaks — one row per break (19)

All 19 rows are fixed in the guide by `50e7ff18c`; page and source line numbers below are on the base `3d2f6f4e0`.

| # | Page line(s) | Source line(s) on `3d2f6f4e0` | What is wrong |
| --- | --- | --- | --- |
| B1 | 35 | `src/components/development/RuntimeSyncWorkspace.tsx:174-191` | "The only network paths are optional" is incomplete. The Manual Offline Mode note lists five paths that still use the network: scan-engine download, per-page server check for a newer page, service-worker install, service-worker background update, and outside links/sign-in/shares. The guide lists only four optional features and omits the page check, worker install/update and outside links. |
| B2 | 75 | `src/components/ShellModals.tsx:20-63,132,174,211,236,311` | "the four app-level lazy dialogs" is stale. `ShellModals.tsx` declares five lazy loaders and renders five; `ShortcutsHelpDialog` (`:58-63`) is the fifth. The file's own header also still says four. |
| B3 | 92, 415 | `src/App.tsx:859-873`; `src/components/settings-sync/SettingsOverviewPanel.tsx:97` | Both the header table and oddity 9 say the top-right Settings button becomes **Back** while Settings is open, `store.goBack()` is used, pressing `s` does not return, and it is the only way back. Current source keeps the label **Settings**, marks it `aria-current="page"`, opens Settings on click and `s`; the Settings screen has its own **Back to All Species** control. |
| B4 | 92 | `src/App.tsx:803-876`; `src/components/MobileBottomNav.tsx:16-25,49-72` | Header actions names a "More menu under `sm`". There is no More menu in the shell header or components; the header has offline pill, dev reload (DEV + admin), shortcuts help, Admin button and Settings. The phone bar is the fixed `MobileBottomNav`, not a More menu. |
| B5 | 115, 152 | `src/components/HomeSpeciesScreen.tsx:1258,1268` | Button name "Import hub" does not exist. The Home CTA is **Open Import/Export (Backups, Restore & Sync)**; Add Species is now **Add Species (Configure Livestock & Prefix in Settings)**. |
| B6 | 116 | `src/hooks/workspaceStore/workspaceRoutes.ts:64`; `src/components/routes/dashboard.tsx:21` | Screen label "Species Workspace Hub" is stale. The route title/H1 is **Species Hub** (`ROUTE_TITLES.dashboard`) and the route file's label is **Species Dashboard**. |
| B7 | 119 | `src/hooks/workspaceStore/workspaceRoutes.ts:68`; `src/components/routes/breeding.tsx:21` | Screen label "Breeding" is stale. The route title and route label are **Breeding Record**. |
| B8 | 134 | `src/components/hub/HubHeader.tsx:124-128`; `src/hooks/workspaceStore/workspaceRoutes.ts:82` | Screen label "Import / Export Hub" is stale. The visible `<h1>` is **Import/Export**, and `ROUTE_TITLES.importExport` is **Import/Export**. |
| B9 | 148, 304 | `src/components/GettingStartedScreen.tsx:546-549`; default at `:116,253-254` | The quoted option "Start with a sample herd" does not exist. The card reads **Explore with a sample herd** (with **Recommended**). The default/preselected and recommended parts of the claim still hold. |
| B10 | 163 | `src/components/HerdScreen.tsx:1553-1559` | "six sort modes" is stale. The sort select has seven options: Default Order, Conflicts First, Withdrawal Clear Date, Name (A-Z), tattoo ID, Newest Birth Date, Breed (A-Z). |
| B11 | 171 | `src/components/breeding/PairingLoggerSection.tsx:510,523` | Quoted label "Auto-cascade Master Task List chores" is stale. The checkbox label ends in **tasks**: "Auto-cascade {n} Master Task List tasks" / "Auto-cascade Master Task List tasks". |
| B12 | 176 | `src/components/print-preview/PreviewToolbar.tsx:156-213`; `src/components/__tests__/printPreviewModes.render.test.tsx:548-566` | Four print-preview button names are stale: **Share .HTM**, **Download .HTM**, **Download .PDF**, **Print / Save PDF**. The live doors are **Share HTML File**, **Save HTML File**, **Save PDF** and **Print**; the test explicitly asserts the old names are absent. Include Primary Photo is also now **Include Primary Photo (This Export)**. |
| B13 | 177-178 | `src/domain/pedigreePrintStyles.ts:174-249`; `src/components/print-preview/PedigreeStylePanel.tsx:283-295,347` | The Layout/Style option list is stale and conflates controls: the layout dropdown is **Classic Full Tree**, **Show Certificate**, **Compact Ledger**, **Family Portrait (Photos)**, **IAGARB German Angora** (the last filtered while wool is hidden); the quick style presets are **Classic Full Tree**, **Grand Champion Cert**, **Family Photo Keepsake**, **IAGARB German Angora**, **Deep 8-Gen Ledger**, **Laser Ink Saver**. "Certificate", "Family Portrait", "Grand Champion" are not the labels, and "Show Weights" is a checkbox in the style panel, not a Layout option. |
| B14 | 231-232 | `src/storage/sqliteSchema.ts:14-15`; `src/domain/models/helpers.ts:1031`; `src/storage/sqliteRowWriters.ts:149-153`; `src/domain/sampleData.ts` | "Every row carries a UUID v4 `id`" is false. `workspace_settings.id` is the fixed string `workspace_settings` (defaulted on write), and seeded sample rows use deterministic ids such as `seed-rabbit-care-1`; DDL only says `id TEXT PRIMARY KEY NOT NULL`, with no UUID constraint. |
| B15 | 232 | `src/storage/sqliteSchema.ts` (all 23 tables); `src/domain/__tests__/backupFieldRoundTrip.test.ts:70-73,201-203` | "sync adds `_rev`" to every SQLite row is false. No table in `PEDIGREE_SQLITE_SCHEMA` has a `_rev` column; the backup round-trip test states SQLite rows carry none and `_rev` is the store-assigned sync counter. |
| B16 | 289 | deleted by `df408ca8a` (2026-12-20 01:38 UTC); `git ls-files` has no `planClaims.ts` | `planClaims.ts` is listed in the domain module table but does not exist. Commit `df408ca8a` ("drop the plan queue from A3-5") removed it; the table and its "plan claims" description are stale. |
| B17 | 308 | `src/domain/sampleData.ts:463`; `npx tsx` builder output | Alpaca's sample size is wrong: the builder returns **324 animals / 357 records**, not 324 / 358. The other ten species rows match. |
| B18 | 410 | `src/app/moduleHiderIds.ts:209`; `src/components/print-preview/PedigreeStylePanel.tsx:84-89` | "the pedigree print styles include 'IAGARB German Angora'" is not true in the keeper build: `wool` is hidden, and `PedigreeStylePanel` filters the `iagarb_angora` layout and quick style preset out while `isModulePanelOn('wool')` is false. The preset still exists in `pedigreePrintStyles.ts`, but the keeper UI does not offer it. |
| B19 | 410, 466 | `src/components/herd/AnimalProfileView.tsx:1398-1408,1413-1424` | The line reference for the wool wrapper is stale in both places. Lines 1398-1408 are care-log props; `<ModuleOwned moduleId="wool">` starts at 1414 and closes at 1424 (comment at 1413). |

### What was not checkable from this repo (6)

- Browser-observed oddities marked **seen**: the banners at 1440/390, the console walk, dev-preview download failure, HMR warning text, and slow lazy route paint. They are dated observations, not source claims.
- The "sample shows judged 21 days back / 18 days out" relative dates and the "seen after seeding" browser readouts: the builder's counts match, but the relative show dates depend on the date of that run.
- `AskKim/Pedigree` being the live product on a `release` Pages branch, the A3-5 Pages preview state, and long specs living in `AskKim/buffy`: cross-repository facts not present in this tree.
- iOS WebKit deleting web storage after seven unvisited days: platform behaviour, not enforced by this repo.
- "No server, no account, no API": supported by the local data layer, but external deployment configuration was not inspected.
- The claim that the 2026-12-12 route-notice browser walk showed specific banner text: the commit and current code hold; the old browser observation itself was not re-run.

## PART 2 — FOR AI / DEVELOPERS

### Files changed in this landing

- `docs/agent/findings/SITE_FIELD_GUIDE_READ_2026-12-20.md` — this page.
- `docs/README.md`, `docs/agent/README.md` — findings rows for this page.
- `docs/agent/LIVE_DOCS.txt` — live-reader line for this page.
- `docs/agent/team/wire/chats.md` and regenerated `docs/agent/team/wire/INDEX.md` — one wire entry (author: `chats`).

`docs/agent/state/SITE_FIELD_GUIDE.md` was not edited in this read; it was fixed later by `50e7ff18c`. No source, test, rule, gate, workflow, deploy, ceiling or bundle file changed.

### Checks for this landing

`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:agent-index`, `npm run check:doc-claims`, `npm run verify:gates`, `git diff --check`.

### Evidence for the counts

- 20 holds and 19 breaks are the rows in the two tables above; 20 + 19 = 39 claim groups checked.
- Source and commit checks used the tree at `3d2f6f4e0`; the sample counts used `npx tsx` against `src/domain/sampleData.ts` `buildSampleDataForSpecies`; the prompt count used `npx vitest run src/domain/__tests__/promptsCatalog.test.ts --reporter=dot`.
- Sample-count output on `3d2f6f4e0`: Rabbit 293/327, Goat 293/326, Sheep 324/358, Swine/Pig 324/358, Cattle 293/326, Guinea Pig 324/357, Chinchilla 293/325, Ferret 324/357, Alpaca 324/357, Dog 324/359, Cat 324/359.
- SQLite DDL check on `3d2f6f4e0`: 23 tables, all have `id` and `updated_at`, none has `_rev`; only `workspace_settings` and `species_profiles` have no `species` column.
