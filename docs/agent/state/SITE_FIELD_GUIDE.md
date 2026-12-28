# Site Field Guide — The Free Pedigree Project (A3-5 copy)

**Last-Edited Timestamp:** 2026-12-20

**Written 2026-12-12. This is a snapshot. Re-check every row against `main` before you rely on it.** Route
names, module switches (`MODULE_STATUS`) and screen copy change by one-word edits, so a guide older than
a few days can be wrong in a way that looks authoritative.

How this was made: read the repo, `package.json`, `ROADMAP.md`, `ARCHITECTURE.md`, `docs/README.md`,
`docs/knowledge/01–04, 06`, `prompts/master_system_prompt.md`, the route table and the module registry,
then ran the dev server and clicked the app with the browser console open. Everything below marked
**seen** was on screen in this environment; **guessed** means read from code and not exercised.

---

## PART 1 — FOR HUMANS

In one paragraph: this is a free, offline herd record book for small breeders. You name your barn once,
choose the species you keep, and each species gets its own workspace with a herd list and animal pages,
a breeding lab that predicts due dates and inbreeding, a pedigree tree, a chore board that fills itself
in when you log a breeding, shows and show legs, and a backup hub that writes a real `.sqlite` file you
can keep anywhere. Nothing is uploaded and no account exists, so there is nothing to recover from a
server — the app gives you backup files, a rolling vault and plain warnings instead. The sections below
give the folder map, the navigation, every screen and what it does, and the things that look wrong when
you click around. Part 2 is the developer half: layers, the data layer, the domain modules and the gates.

## 1. Orientation

| Question | Answer |
| --- | --- |
| What is it | An offline-first record book for livestock breeders: animals, pedigrees, breedings, chores, weights, shows, money, clients. Built rabbit-first (ARBA New Zealand Red), 11 species slots. |
| Stack | React 19 + Vite 8 + strict TypeScript 7 + Tailwind 4, as a PWA with a hand-written service worker (`src/sw.ts`). |
| Back end | There is none. No server, no account, no API. "Back end" here means the local data layer: SQLite compiled to WebAssembly (`sql.js`), persisted as a real `.sqlite` image through a storage adapter. |
| Where the data lives | Browser: the `.sqlite` image inside IndexedDB (OPFS used for vault, temp and cold store files). Native shells: the same image through a bridge into native SQLite. iOS **must** use the bridge (WebKit deletes web storage after 7 unvisited days). |
| Offline | Everything works offline, including printing and exports. Manual Offline Mode holds the app's own checks. While it is on, the browser still downloads a new offline helper when a newer build is on the server, and the app shows `A newer offline helper was downloaded.` after that download. A keeper's own click on an outside link or a Google Calendar connect or sync still uses the network. Use airplane mode when nothing may leave the phone. Optional features also include the weather strip, Google/Outlook Calendar hand-off, and optional cloud-folder sync. |
| Version | `0.1.0-alpha.3`, schema version 6, `minDirectUpgradeSchema` 4. |
| Live vs this copy | `AskKim/Pedigree` is the live product (Pages off its `release` branch) and is off limits. This repo, `AskKim/A3-5`, is a development copy with its own Pages preview. Treat its branch names, workflow runs and missing Pages site as facts about the copy only. |

### 1.1 Repository map

| Folder | Purpose |
| --- | --- |
| `src/` | The whole web app. See the layer table below. |
| `android-wrapper/` | Thin Kotlin/AndroidX `WebView` shell. Serves `dist/` at `https://appassets.androidplatform.net/` via `WebViewAssetLoader`; bridges print, backup vault, files, reminders, back button. **No** screens, genetics or schema of its own. `MainActivity.kt` lives here. |
| `apple-wrapper/`, `ios-wrapper/` | `WKWebView` contracts and a Swift blueprint: `nativeStorage` / `pedigreeNative` message handlers routed to `NativeBridgeStorageAdapter`. Blueprints, not shipped apps. |
| `desktop-wrapper/` | Electron/Tauri contract over `DesktopBridgeAdapter`. Blueprint. |
| `docs/` | Contracts, `decisions/decisions.json` ledger, `plans/`, `knowledge/01–10` (the real knowledge base), `agent/` (operating docs), `screenshots/`, `repo/`, `app/`, `fixtures/`. The long specs (`PRODUCT_CHARTER`, `BARN_UX_SPEC`, `LOSSLESS_IMPORTS_SPEC`, `BACKUP_RECOVERY_SPEC`, `ALPHA_TO_BETA_SPEC`, `SPECIES_AND_SHARING_SPEC`) now live in `AskKim/buffy`. |
| `prompts/` | The owner's protected prompt corpus, including `master_system_prompt.md` (`DO_NOT_REMOVE_WITHOUT_CONFIRMATION`) and `preflight/`. Read-only for agents. |
| `scripts/` | Every gate, the prerenderer, site identity, the prompt-manifest builder, plan/claim tooling, the merge-train lander. `scripts/README.md` lists the gates. |
| `public/` | Icons, self-hosted fonts, `version.json`, `status.json`, install screenshots, iOS splash plates, the vendored OCR engine (`ocr/`, ~6.8 MiB, fetched on first scan). |
| `sites/` | Staging output for a hosted copy (`npm run sites:stage`). Not imported by the app or the build. |
| `import/` | Read-only staging. The Vite config blocks resolving, serving or bundling it. Never execute or build it. |
| `old/` | Parked code, blocked the same way as `import/`. |
| `export/`, `upload/`, `fastlane/` | Release artefacts and Android release metadata (Fastlane changelog feeds `verify:versions`). |
| Root docs | `README.md` (front door, both audiences), `AGENTS.md` (canonical rules), `GEMINI.md`/`CLAUDE.md`/platform copies (render into or point at `AGENTS.md`), `ARCHITECTURE.md`, `ROADMAP.md`, `MODULES.md` + `EXTRACTION_INVENTORY.md` (generated classification), `KNOWLEDGE_BASE.md` (generated render of `docs/knowledge/`). |

### 1.2 Source layers (enforced by `verify:layers`, `verify:engine`, `verify:extraction`)

| Layer | Alias | Holds | May import |
| --- | --- | --- | --- |
| Engine | `@engine/*` → `src/engine/` | Storage adapter contracts and implementations, bridges, primitives (crypto, QR, sanitisation, generic sync/registries), codecs, render HTML shell | Only itself. Zero livestock words. |
| Features | `@features/*` → `src/features/` | `csv-importer`, `csv-exporter`, `backup-vault`, `document-export`, `ics-calendar`, `ocr-parser`, reminders, `viewport` | No sibling features, no React, no domain |
| Domain | `@domain/*` → `src/domain/` | Livestock/pedigree rules: models, COI, genetics, calendars, tasks, analyses, importers, exporters, PDF, reports, registries | `@engine/*`, never DOM, storage, hooks or components |
| App | `@app/*` → `src/app/` | Composition root: `pedigreeAppWiring`, `PlatformBridgeContext`, `ModuleHider`, module ids, admin catalogue, animal profile schema, route head metadata | Everything below it |
| Rest | `src/storage/` (browser SQLite/OPFS/OCR/crash/updates), `src/hooks/` (the one store), `src/components/` (screens), `src/utils/*` (browser edge), `src/native/` (bridge verbs) | — | — |

### 1.3 Boot, and what "boot-locked" means

`index.html` → `src/main.tsx` (install crash handlers, register/clear the service worker, mount
`CrashErrorBoundary` around `App`) → `src/App.tsx`.

`src/main.tsx`, `src/App.tsx` and `index.html` are hashed in `BOOT_ENTRY_LOCK_CHECKSUMS`
(`src/domain/bootEntryLocks.ts`) and must not be edited. That is why screens live in
`src/components/routes/<routeId>.tsx`: adding or changing a screen edits the route folder, never the
shell. `src/App.tsx` owns only chrome, the five app-level lazy dialogs, modal/back-button history,
keyboard insets and route memory.

`App` renders `ROUTE_VIEWS[route]` from `src/components/routes/index.tsx`, where three records must
agree: `ROUTES` (ids), `ROUTE_VIEWS` (lazy module per id), `ROUTE_LABELS`. A missing entry is a type
error. Each route module is wrapped by `lazyNamedRoute` (loading fallback, chunk retry, one reload on a
stale chunk hash, route-level error boundary) and by a `ModuleBadge` wrapper that stamps
`data-module-owner` on the route DOM.

---

## 2. Navigation shell

| Element | What it is | Notes |
| --- | --- | --- |
| Header (3 zones) | Wordmark (link to home), `PrimaryNav`, right-hand actions | Sticky, safe-area aware, `min-h-14`. |
| Primary nav | `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Growth`, `Pedigree`, `Memo`, `Reports` | Real anchors to `/<slug>/`; filtered by `isAppRouteEnabled`, so hidden `Growth` and `Reports` do not render; `Bench` and `Memo` show only from `xl`. Hidden at `<md`. |
| Header actions | Offline pill (when offline), dev-only reload button (`import.meta.env.DEV` + admin on), shortcuts help (`?`), Admin button (while `admin` is enabled), Settings | The Settings button stays labeled **Settings** on its own page, marked as the current page, and opens Settings; the Settings screen's own **Back to All Species** control is the way back. |
| `MobileBottomNav` | Phone bottom bar | Duplicates the primary destinations. |
| `RouteHeading` | Supplies the single page `<h1>` for `home`, `dashboard`, `herd`, `breeding`, `pedigree` (routes that render no heading of their own) | Other routes own their `<h1>`. |
| Route chrome | `useRouteChrome` sets `document.title`, scrolls to top, focuses the heading; `useLastRouteMemory` remembers the last deep-linkable route | Title form: `<screen> — The Free Pedigree Project`. |
| Keyboard shortcuts | `h` home, `d` dashboard, `r` herd, `k` bench, `b` breeding, `p` pedigree, `f` feed, `e` economics, `c` crm, `j` journal, `g` judge, `o` reports, `i` import/export, `s` settings, `?` help | Ignored while typing, in a dialog or when a picker is open. A shortcut for a hidden module does nothing (no toast). |
| Global banners | Offline mode, PWA update (notify/auto/pinned), install prompt, backup canary, cloud-quota circuit breaker, unbacked-edits reminder, vet-docs reminder | Each has its own dismiss/snooze action. |
| Back handling | Native bridge `registerBackHandler` priorities 10 (app modals) / 5 (route dialogs); browser history entries are pushed per open modal | — |
| Admin room | Reached from **Settings → Admin** (a button, not a nav item) | Admin tools cards: Prompts directory, Suggestion backlog, Workflows, Human attention, Lost & Found, Storage Stress, Simulate errors, Installer builds, Run page. Separate sections: Hide Module Helper; Docs (Project documentation, Pre-release verification, Agent expectations). |
| Hidden module gate | `isAppRouteEnabled(route)` guards the route render, nav, shortcuts, deep links, hub cards and stub-mounted panels | One switch in `src/app/moduleHiderIds.ts` (`MODULE_STATUS`). |

---

## 3. Route table

`?route=<id>` is the alias every in-app action and QR code uses. The address bar is rewritten to
`/<slug>/`; the only slug that differs from its id is `importExport` → `import-export`.

**Deep-linkable** (17 ids in `DEEP_LINKABLE_ROUTE_NAMES`, accepted from a `?route=` link and published at its own path when the module is visible): `dashboard`, `herd`,
`bench`, `breeding`, `growth`, `tasks`, `shows`, `e-legs`, `calendar`, `pedigree`, `economics`, `reports`, `memo`, `journal`, `importExport`,
`settings`, `development`. Everything else is in-app only. Hidden names (`growth`, `shows`, `e-legs`, `calendar`, `economics`, `reports`, `journal`) stay refused until their module is on.

| Route | Screen (label) | Purpose | Main controls | Reads / writes | Module |
| --- | --- | --- | --- | --- | --- |
| `home` | All Species | Landing: species cards, agenda, shortcuts | Open Hub / Add Species (Configure Livestock & Prefix in Settings) / Open Import/Export (Backups, Restore & Sync) / sample-data removal / workspace name / reorder cards | Reads workspace settings, species profiles, tasks, memos, breedings; writes settings, species order, task completion, sample data | shell |
| `dashboard` | Species Hub | One species at a glance | Pulse strip (Herd, Kindlings, Open Chores, Cages/Shows), block list (Tasks, Breedings, Cages & Pens, Memo), per-species settings (delete testing data, backup, migrate) | Reads all active-species records; writes tasks, cage assignments, block order, pin | `dashboard` |
| `herd` | Herd | Animal list + full animal page | Status filters (Active/Archived/Bucks/Does/Juniors/Sample), sort menu, breed view, Bench, Add Animal, batch select → batch print; animal page: Pedigree Tree, .HTM/PDF, Birth Cert, Edit, Weight, photos, sire/dam, kits, show honors, care journal, wool | Reads animals, photos, care logs, shows, weights; writes animal create/edit, status, species move, photos, weight/care logs | `herd` |
| `bench` | Bench Mode | Rapid sequential entry | Animal picker, weight/BCS/trim entry, next animal | Writes care/weight logs | `bench` |
| `breeding` | Breeding Record | Pairing logger, COI, kindling ledger | Sire/dam pickers (or quick-type), date, status, chore-cascade preview, Log Breeding; ledger rows with COI, Log Kindling/Counts, Breeding Cert; links to Growth lab and Breeding Calendar | Reads animals, breeding records, settings; writes breedings, kindling counts, tasks | `breeding` |
| `growth` | Growth & Survival Lab | Weight trends, gain, survival | Weight target curves, litter survival | Reads weights/care logs/breedings | `growth` — **hidden** (owned by `breeding`) |
| `genetics` | Genetics Lab | Coat/colour lab | Loci, allele inference, Punnett sandbox | Reads genotypes | `genetics` — **hidden** |
| `tasks` | Tasks | Master Task List | Open/Done/All filters, Add chore, tick off, link to animal | Reads/writes tasks | `tasks` |
| `shows` | Shows & Events | Show strings and results | Add Show, entry form, remark cards, results, placements, E-Legs | Reads/writes shows, entries, results; reconciles `Animal.legsCount` | `shows` — **hidden** |
| `e-legs` | E-Legs | Show leg certificate vault | Certificate view/upload per animal | Reads/writes show leg documents | `e-legs` — **hidden** |
| `calendar` | Calendar | Month calendar of chores and breedings | Month grid, task add, show link | Reads/writes tasks, breedings | `calendar` — **hidden** |
| `pedigree` | Pedigree | 3–8 generation tree and COI | Subject picker, 3–8 Gen, Export .HTM/Print PDF, Blank Template, Dim Unique, ARBA Reg, Fit, zoom, pan | Reads animals + parentage, computes COI and completeness; writes nothing | `pedigree` |
| `feed` | Feed Ledger | Feed stock and lots | Batches, allocations, expiry | Reads/writes feed batches/allocations | `feed` — **hidden** |
| `economics` | Economics | Money ledger | Income/expense, 4-H book figures | Reads/writes ledger entries | `economics` — **hidden** |
| `crm` | Client CRM | Buyers and reservations | Contacts, waitlist, reservations, deposits | Reads/writes client contacts, waitlist, reservations | `crm` — **hidden** |
| `reports` | Reports | Printable report packs | Report catalogue, print/save | Reads everything; writes nothing | `reports` — **hidden** |
| `memo` | Memo Pad | Notes per species | Free-text memos, alert dismissal | Reads/writes species memos | `memo` |
| `journal` | Personal Journal | Dated barn journal | Entries by date | Reads/writes journal entries | `journal` — **hidden** |
| `judge` | Judge's Notebook | Judge assignments and expenses | Clubs, assignments, mileage/expenses | Reads/writes judge clubs/assignments/expenses | `judge` — **hidden** |
| `importExport` | Import/Export | Backups, restore, sync, importers, exporters | Section tabs, .ZIP/.JSON/.CSV/.SQLITE downloads, vault restore, encryption passphrase, backup sync folder, imports, exporters | Reads whole snapshot + storage status; writes via restore/import orchestrators | `importExport` |
| `settings` | Settings | Preferences and self-rescue | Quick launchers (Import/Export, Health Library, Help Guides, Developer, Admin, About; hidden modules drop theirs); 6 collapsible sections: Farm & Breeder Details, Species & Pedigree Standards, Appearance & Custom Color Studio, Calendar Integration & Task Alarms, Device Storage, Photos & Memory, Backup, Sync, Install & Shortcuts; Save | Reads/writes workspace settings, species profiles, theme, photo preset, calendar settings | shell |
| `development` | Development | Developer console | Storage/OPFS/quota, runtime & sync, logs & support, maintenance & resets | Read-only telemetry + guarded resets | `development` |
| `prompts` | Prompts Directory | The prompt corpus | Filter, View Source, Refresh | Reads `/prompts/**` via the generated manifest | `prompts` (under `admin`) |
| `suggestions` | Suggestions Backlog | The owner's idea pad | Add/edit suggestion | Reads/writes the captured-ideas store (IndexedDB + OPFS mirror) | `suggestions` (under `admin`) |
| `admin` | Admin | Owner's tool room | Cards to the four tools + docs | Reads registries | `admin` |
| `hider-helper` | Hide Module Helper | Module chart and switch list | Copy `MODULE_STATUS` block, sandbox overrides (localStorage) | Reads module registry | `hider-helper` (under `admin`) |
| `workflows` | Workflows | GitHub workflow catalogue | Read | Reads the generated workflow catalogue | `workflows` (under `admin`) |

### 3.1 Screen notes seen in this environment

- **Getting Started** is not a route. `evaluateSetupState()` gates the whole shell: while
  `needsGettingStarted` is true, `App` renders `GettingStartedView` instead of any route (Import/Export
  stays open so an import can finish setup). Three steps: workspace name → species (each row shows the
  sample-herd size it can load) → start mode ("Explore with a sample herd" preselected, empty, or import).
- **Home** after setup: "Sample data: 327 records across 1 species", the barn name as `<h1>`
  (`<workspace> — All Species`), pre-alpha warning, counts (Species / Gestations / Open Chores /
  Startup), Workspace Agenda for 7 days with an `.ICS` export, the species card (Sample · 327, open
  hub, due-soon link, due-task links, Clear Alert / Ignore Permanently), Add Species (Configure Livestock & Prefix in Settings), Open Import/Export (Backups, Restore & Sync), and the
  keyboard-shortcut footer.
- **Dashboard**: pulse strip plus sortable blocks. Seen with the sample herd: Herd 293 (11 active),
  Kindlings 2 active, Open Chores 5, Cages/Shows 7/1; Master Task List (List/Gantt, Open/Done, Add
  Chore, due dates and priorities, "Record Kindling", "Missed / False"); Upcoming Kindlings & Active
  Pairings with COI; Cages & Pens board (Board/List/Expand, sections, occupancy, unregistered pen labels,
  assign); per-species actions at the bottom (Pin as Startup, Edit Schedule, Delete Sample Data,
  Backup .ZIP, Migrate All Stock, Delete All Records).
- **Empty herd**: with no animals at all, the list says "No rabbit in your herd yet. Add the first one
  to start." and offers Register First Rabbit. Since 2026-12-12 a filtered result keeps the old
  "No rabbit records match this filter." sentence, so the two cases no longer share one line.
- **Herd**: status filter counts (Active 11, Archived 282, Bucks 5, Does 6, Juniors 4, Sample), seven sort
  modes, breed view, Bench, Add Rabbit, batch select, rows carrying tattoo, sex, breed, status, pen,
  weight, COI and 3-gen completeness.
- **Animal page** (opened from a row): header actions Back/Move to Archived/Move Species; identity line;
  Pedigree Tree, .HTM / PDF, Birth Cert, Edit; weight, Wright COI with band, completeness; registration /
  GC numbers, show legs; photos with auto-optimise; direct lineage (sire/dam with archived flags) and the
  recorded-kits list; Show Honors + GC progress; Weights/Show legs/Care journal; notes (the wool/IAGARB panel and E-Legs door leave while their modules are hidden).
- **Breeding**: pairing logger (Sire/Dam with "Or type new", "Include Archived (282)"), breeding date,
  initial status, "Auto-cascade Master Task List tasks" with a chore preview, Log Rabbit Breeding; links
  to Growth & Survival Lab and Breeding Calendar; ledger with filter statuses and COI per pairing.
- **Pedigree**: long subject `<select>` (active and archived animals), 3–8 Gen buttons, Export .HTM/Print
  PDF, Blank Template, Dim Unique, ARBA Reg, Fit and zoom, and the tree itself with `♀`/`♂` cards.
- **Print preview** (from the pedigree page): modal titled "3-Generation Pedigree — <animal>" with
  Include Primary Photo (This Export), Share HTML File, Save HTML File, Save PDF, Print, and selectors for
  quick style presets (Classic Full Tree, Grand Champion Cert, Family Photo Keepsake, IAGARB German Angora
  while `wool` is on, Deep 8-Gen Ledger, Laser Ink Saver), Layout (Classic Full Tree, Show Certificate,
  Compact Ledger, Family Portrait (Photos), IAGARB German Angora while `wool` is on), Show Weights checkbox,
  size (Landscape / Portrait), Colours,
  Border, weight units, workspace logo and breeder signature footer. The document renders in a
  `srcDoc` `<iframe sandbox="allow-same-origin">` (~12 KB for a 3-gen sheet).
- **Import/Export hub**: header stats (workspace records, photos, vault snapshots, backup status), three
  section tabs (01 System Backup, 02 Imports, 03 Exporters) + "All sections", a sample-data warning, an
  encryption passphrase toggle, the download list (Complete .ZIP, .JSON, .JSON without photos, .CSV,
  photos .ZIP, raw .SQLITE, verified pre-upgrade snapshot), the unified vault, cold store, backup-sync
  folder, rolling IndexedDB mirror with Restore, then imports and exporters. It states plainly that
  downloads can fail inside a dev preview frame.
- **Admin**: "The owner's tools in one room. Nothing here changes your records, and nothing here switches
  a module off."
- **Prompts**: "41 total files · 38 active · 3 archived", filter box, View Source per prompt, Refresh.

---

## PART 2 — FOR AI / DEVELOPERS

Everything from here down is for an assistant or a developer. The short version: four enforced layers
(`@engine`, `@features`, `@domain`, `@app`) with `src/storage`, `src/hooks`, `src/components` and
`src/utils` above them; one SQLite DDL shared with the native shells; one flat store whose key set is
frozen by `verify:contract`; per-route lazy modules so `src/App.tsx` never names a screen; and a long
gate list run by `npm run verify:gates`, with `npm run build` when imports change. A new page under
`docs/` must be listed in `docs/README.md` and carry both `PART 1 — FOR HUMANS` and
`PART 2 — FOR AI / DEVELOPERS` headings, or `npm run audit:docs -- --check` reports it (manual check restored 2026-12-26, not in `verify:gates`; `verify:docs` is the gate in `verify:gates`).

## 4. Data layer

### 4.1 Files

| File | Role |
| --- | --- |
| `src/storage/storageAdapter.ts` | The `StorageAdapter` contract the UI depends on. |
| `src/storage/webSqliteAdapter.ts` | Primary store: loads `sql.js`, runs `PEDIGREE_SQLITE_SCHEMA`, keeps the DB in WASM memory, persists exported bytes through an injectable `backingStore`. |
| `src/storage/sqliteSchema.ts` / `webSqliteSchema.ts` | The single DDL, shared 1:1 with the native wrappers, plus migrations (`applySchemaMigrations`, `readSqliteUserVersion`). |
| `sqliteIdbPersistence.ts` | Image persistence, quota recovery, cache cleanup. |
| `sqliteRowMappers.ts` / `sqliteRowWriters.ts` | Row → domain (numeric/enum sanitising) and domain → row. |
| `sqliteMutationHelpers.ts` | Transaction envelope, batch write, multi-row delete. |
| `sqliteSnapshotReaders.ts` | Reads every table back into a `WorkspaceSnapshot`. |
| `opfsStorage.ts`, `opfsTempStream.ts`, `opfsNamespaceAndCanary.ts` | OPFS detection, `/tmp`, `/backups`, `/cold` namespaces, vault snapshots, canary sentinels. |
| `archiveAndImport.worker.ts` + `offThreadWorkerClient.ts` | ZIP packing/extraction, large parses, support bundle; main-thread fallback. |
| `photoHydration.ts`, `webImageOptimizer.ts`, `photoMaintenance.ts` | Thumbnail-only snapshots, bounded LRU of full images, orphan audit. |
| `localSyncChannels.ts`, `p2pLanChannel.ts`, `cloudAppFolderSync.ts` | Device id, logical counter, outbox, conflict log; LAN WebRTC (`CP-LAN1:`); optional cloud folder with a 403/507 breaker. |
| `crashLogger.ts`, `storageProtection.ts`, `reminderScheduler.ts`, `pwaUpdateManager.ts` | Diagnostics ring + support bundle, persistence request/install state/connectivity, reminder permissions, update governor. |

### 4.2 SQLite tables (23 `CREATE TABLE IF NOT EXISTS` in `sqliteSchema.ts`)

`workspace_settings`, `species_profiles`, `animals`, `animal_photos`, `cages`, `breedings`,
`workspace_tasks`, `care_logs`, `shows`, `feed_batches`, `feed_allocations`, `ledger_entries`,
`processing_logs`, `youth_project_books`, `client_contacts`, `waitlist_entries`,
`animal_reservations`, `wool_harvests`, `mileage_logs`, `journal_entries`, `judge_clubs`,
`judge_assignments`, `judge_expenses`.

The Development console's record count sums seven collections (animals, photos, breedings, cages,
tasks, care logs, shows), not the 23 raw tables. Every row is species-scoped (except `workspace_settings` and `species_profiles`), carries an `id TEXT` and an ISO-8601 UTC `updated_at`, and no SQLite table has a `_rev` column. `id` values are not all UUID v4: normal domain writes use `generateUuid()` (RFC-4122 v4), `workspace_settings.id` is the fixed string `workspace_settings`, and sample rows use deterministic `seed-<species-slug>-<suffix>` ids. `_rev` is the store-assigned sync counter on domain records; SQLite rows carry none.

### 4.3 Snapshot, store, writes

- Reads: `sqliteSnapshotReaders` → `WorkspaceSnapshot` → the store hydrates once at boot → `App` blocks
  on `store.isLoading` ("Opening local offline database…") and on a failed load offers **Reconnect
  Database** / **Reload App** plus diagnostics and backups.
- Writes: a screen calls a store action → a `src/hooks/workspaceStore/use*` sub-hook → a controller
  (`entityCrudController`) → the SQLite adapter's transaction envelope → persisted image. No screen
  imports `src/storage/` or `sql.js` (`verify:layers`, empty UI↔storage budget).
- The store is one flat object (`src/hooks/useWorkspaceStore.ts`) with a frozen key set checked against
  `src/hooks/__tests__/storeContract.keys.json` by `verify:contract`, documented in
  `docs/contracts/store-contract.md`. Internals are ~60 modules under `src/hooks/workspaceStore/`.
  `*StoreProps.ts` facades narrow the store per screen (`verify:facades`).
- Restores never run in place: `backupImportController` → `archiveInspector` (dry run) → backup →
  `restoreOrchestrator` (one order, decision record `docs/decisions/0001-destructive-restore.md`).

### 4.4 Migrations and upgrade gate

Schema changes go in `sqliteSchema.ts` only (native shells share the DDL). The version lives in
`public/version.json` (`schemaVersion`, `minDirectUpgradeSchema`) and `src/domain/upgradeGate.ts`
(`CURRENT_APP_VERSION`). A schema delta ≥ 2, a revoked version, or the Safe-Harbor floor routes the user
through a verified pre-upgrade backup before the app proceeds. `verify:versions` fails on drift between
`package.json`, `version.json`, `upgradeGate.ts` and Gradle's `versionName`.

---

## 5. Domain modules

`src/domain/` is pure TypeScript (no DOM, no storage, no React). A screen that needs a calculation calls
one of these; a component doing maths inline is a rule violation.

| Module | What it owns | Data it touches |
| --- | --- | --- |
| `models.ts` (+ `models/herdRecords.ts`, `settingsAndSpecies.ts`, `ledgerAndModules.ts`) | Canonical entities: `WorkspaceSettings`, `SpeciesProfile`, `Animal`, `AnimalPhoto`, `CageLocation`, `BreedingRecord`, `WorkspaceTask`, `CareLog`, `ShowEvent`, `FeedBatch`, `FeedAllocation`, `LedgerEntry`, `ProcessingLog`, `YouthProjectBook`, `WoolHarvest`, `MileageLog`, `JournalEntry`, judge entities, `WorkspaceSnapshot`; `PREDEFINED_SPECIES_PRESETS` (11 species + custom) with gestation/weaning/rebreed offsets and milestone templates | All records |
| `pedigreeCalculator.ts` | `buildPedigreeSlots` (3–8 gen), exact memoised Wright COI (`calculateAnimalCoi`, `calculatePairingCoi`), `wouldCreateCycle`, completeness summary, Gen-4+ branch viewport | Animals, parentage |
| `geneticsEngine.ts` | Species locus specs (rabbit `A,B,C,D,E,W,En,V,Du`), genotype codec, hidden-allele inference, allele provenance, Punnett pairing, what-if sandbox, conflict alerts | `Animal` genotype, breedings |
| `carrierGenetics.ts` | Suspected/confirmed carrier traits and clearance proofs | Animal |
| `breedingCalendar.ts`, `taskMaster.ts`, `milestones.ts`, `scheduler.ts` | Month calendar (moon phases, holidays, optional weather), chore cascading from species templates and offsets, per-breed overrides, Gantt feed, post-birth recalculation | Breedings, tasks, settings |
| `calendarExport.ts` | `.ics` events, deterministic base32hex Google Calendar ids, Google/Outlook template links | Tasks, breedings |
| `growthAnalytics.ts` | Rate of gain, weight curves, litter survival | Weights, breedings |
| `pedigreeAnalytics.ts`, `pedigreeAnalysis.ts`, `pairingMatrix.ts` | Founder contribution, heritability readouts, ancestor concentration, one-vs-many pairing matrix | Animals |
| `alerts.ts`, `dataHealthCheck.ts`, `animalConflicts.ts` | Due/overdue chores, arrivals, withdrawal dates; orphan links, duplicates, missing parents, inconsistent dates; duplicate tattoo and parent-sex mismatch | All |
| `bench.ts` | Fast sequential entry engine | Care/weight logs |
| `showResults.ts`, `showDocuments.ts`, `alternativeCertificates.ts`, `grandChampionLabel.ts` | Result normalisation, GC progress across legs/judges, `legsCount` delta reconciliation, sanitised E-Leg photos, honour summaries | Shows, animals |
| `binder.ts`, `binderSections.ts` | Printable show binder | Shows, animals |
| `syncExportBuilders.ts` (`generateFormalPedigreeHtml`), `pdfExporter.ts`, `pedigreePrintStyles.ts`, `batchPrint.ts`, `shareablePedigreeCard.ts` | Printable pedigree sheet, dependency-free PDF writer, print CSS, batch print jobs, standalone HTML card | Animals, settings |
| `syncAndExports.ts`, `syncExportBuilders.ts`, `backupArchive.ts`, `workspaceBackupParsing.ts`, `snapshotChecksum.ts`, `backupStatus.ts` | JSON backup (v6; imports v3/v4/v5), ZIP/photo selection, CSV, parse/validate before staging, content fingerprint for the backup reminder | Whole snapshot |
| `backupVault.ts`, `backupVaultMerge.ts`, `upgradeGate.ts`, `archiveInspector.ts`, `encryptedExport.ts`, `photoMaintenance.ts` | `_schemaVersion`-stamped vault copies, release gate evaluation, dry-run restore inspection, PBKDF2/AES-GCM framing, photo audit | DB image, vault |
| `syncOutbox.ts`, `syncConflictExpiry.ts`, `syncRetention.ts`, `p2pSyncProtocol.ts`, `cloudAppFolderSync.ts` | Per-record `_rev` + skew-adjusted timestamps, conflict expiry, outbox bounds, LAN wire messages, cloud folder transport | Sync tables |
| `feedInventory.ts`, `feedManufacturerDirectory.ts` | Stock, lots, expiry, biosecurity purge, recall lookup | Feed batches/allocations |
| `economicsLedger.ts`, `mileageTaxLog.ts` | Income/expense and 4-H figures; IRS-ready mileage report | Ledger, mileage |
| `clientCrm.ts` | Contacts, waitlists, reservations, deposits | CRM tables |
| `journal.ts`, `judgeNotebook.ts`, `speciesMemo.ts`, `woolFiber.ts` | Journal entries; judge clubs/assignments/expenses; species memos; IAGARB scorecard | Their tables |
| `facilityBoard.ts` | Pen board rows and occupancy grouping | Cages, animals |
| `speciesMigration.ts` | Move animals and linked records between species | Many |
| `healthReference.ts` | Health wiki links, vet-docs folder metadata, external-backup reminder | localStorage meta |
| `humanAttentionRegister.ts`, `suggestionsBacklog.ts`, `promptsCatalog.ts`, `developmentGuardrails.ts`, `releaseCopyAudit.ts` | Owner checklist, idea pad model, prompt catalogue manifest, developer-console limits, copy rule that no page tells a reader to push a tag | Docs/local state |
| `sampleData.ts`, `sampleDataPurge.ts`, `sampleDataNudges.ts` | Sample herd builder, one-click purge, nudges | Seeds animals/breedings/tasks/cages/shows |
| `onboarding.ts` | `evaluateSetupState()` — decides whether Getting Started owns the screen | Settings/species |
| `routePaths.ts`, `deepLinkRoutes.ts` | Route ↔ path mapping, the `?route=` allowlist, canonical slug rules | — |
| `formatTags.ts`, `namingPolicy.ts`, `inputSanitization.ts`, `imageOptimizationSpec.ts`, `themePalette.ts`, `importedAnimalCompleteness.ts`, `supportBundle.ts`, `shareTargetInbox.ts`/`shareTargetIntake.ts` | Identifier labels, name prefixes, text limits/escaping, photo presets, per-species colours, what an imported record still lacks, diagnostic archive, OS share-sheet inbox | Various |
| `importers/` | `registry.ts` (HerdBoss two-file, spreadsheet/JSON), `csvColumnMapper`, `csvStarterTemplate`, `conflictResolver`, `pdfScanExtractor`, `pedigreeOcrParser` (15-slot 3-gen draft); no Evans reader, and a `.XPEDX` reader/exporter are post-V3 work | Import files |
| `exporters/`, `reportGenerators/`, `reportCatalog.ts`, `pdf/` | Writer side of the hub, report packs, dependency-free PDF assembly | Snapshot |
| `bootEntryLocks.ts` | The SHA-256 boot-file locks (`BOOT_ENTRY_LOCK_CHECKSUMS`) | — |

---

## 6. Sample and seed data

- `src/domain/sampleData.ts` builds the sample herd; `src/storage/sampleSeedSnapshot.ts` (lazy) is the
  adapter's door to it for an explicit sample reset; `sampleDataPurge.ts` removes it.
- Keeper-facing entry points: Getting Started step 3 ("Explore with a sample herd", recommended), Home's
  species card and "Remove sample data", Dashboard's "Delete Sample Data (<records breakdown>)", Settings.
- Sizes quoted by the UI: Rabbit 293 animals / 327 records, Goat 293 / 326, Sheep 324 / 358, Swine /
  Pig 324 / 358, Cattle 293 / 326, Guinea Pig 324 / 357, Chinchilla 293 / 325, Ferret 324 / 357,
  Alpaca 324 / 357, Dog 324 / 359, Cat 324 / 359.
- Seen after seeding: 1 species (Rabbit), 293 animals — 11 active, 282 archived — 3 breedings (Bred,
  Born, Weaned), 7 chores (5 open, 2 done), 13 cages/pens in 6 sections, 2 shows (one judged 21 days
  back with results, one entered 18 days out with none), 8 weigh-ins, 1 cover photo, 1 rolling IndexedDB
  mirror, 1 vault snapshot, 0% quota.
- Sample records are labelled **SAMPLE** in the herd and on the species card, and backup flows warn that
  sample animals will be included.

---

## 7. SEO and prerender

- `scripts/prerender.ts` writes a real `<route>/index.html` for each visible screen in the 15-name
  deep-link list (`importExport` as `import-export/`; hidden screens are pruned) before `vite-plugin-pwa` globs `dist/`. Pages carry their own
  canonical, title, one-sentence description, a no-JS content floor, anchors and `WebPage` /
  `BreadcrumbList` / `WebApplication` JSON-LD with unique `@id`s, plus soft-404 wiring.
- `src/app/routeHeadMetadata.ts` holds the same sentences so a client-side route change rewrites
  canonical/OG/Twitter without asking the build; a test imports both sides and fails on drift.
- `scripts/siteIdentity.ts` (Vite plugin) injects `%SITE_*%` tokens, ownership meta, `robots.txt`,
  `sitemap.xml`, `404.html`, `BingSiteAuth.xml`, the IndexNow key and `llms.txt`; base comes from
  `package.json#homepage` or a CLI `--base`.
- The service worker (`src/sw.ts`, `injectManifest`): share-target POST handler (150 MB/file, 300 MB
  total), precache of `dist/`, CacheFirst OCR route, navigation fallback with a denylist. The OCR engine,
  install screenshots, splash plates and the prerendered pages are deliberately **not** precached.
  Admin and the developer console are precached since ADMIN-DEV-BULLETPROOF-1 (2026-12-17) so the rescue
  screens open offline; the dev-preview-only Simulate errors page stays out of the precache.
- The PWA manifest declares short cuts (`?route=dashboard|herd|importExport`), `file_handlers` for
  `.json/.zip/.sqlite`, a POST `share_target`, `launch_handler: navigate-existing`, screenshots and
  maskable icons.
- Gates: `verify:indexability`, `verify:site-identity --base`, `verify:pages-publication`,
  `verify:browser-floor`.

---

## 8. Build and check commands

Run these from the repo root on Node 22 (`npm ci` first).

| Command | What it does / guards |
| --- | --- |
| `npm run dev` | Vite dev server on `0.0.0.0:3000` (`PORT` overrides). HMR/WS off by design; serves every module including hidden ones; self-destructing `sw.js`. |
| `npm run build` | Production build into `dist/` (per-icon chunks, named vendor/storage/domain chunks, prerender, CSP meta, PWA precache, `build.json`). |
| `npm run preview` | Serves the built `dist/` (`PREVIEW_PORT`, default 4173). |
| `npm run lint` | `tsc --noEmit` — the type gate. |
| `npm run test` | `vitest run`. |
| `npm run verify:fast` | The inner loop: typecheck + changed tests + `verify:gates`. |
| `npm run verify:gates` | The gate runner (`scripts/gates.json`): lint, naming, keep-off, fixtures, active adapter, docs audit, inventory, readmes, structure, layers, engine, boot shims, framework manifest, extraction, android, windows installer, versions, licence, changelog-modules, dual audience, knowledge base, contract, facades, a11y, contrast, browser floor, reflow, human queue, agent config, rule duplication, agent doc links, live docs, silent catches, merge integrity, memory, wire/ask/wake cards, workflows catalogue, field owners, landing tree, sweep parity/hygiene, pages publication, decisions, import gates and audit budget. This is the required check for a docs-only change. |
| `npm run verify:coverage` | Full suite with coverage floors + `verify-zero-coverage`. CI-owned. |
| `npm run verify:build` | `build` + `verify:chunks` + `verify:hidden-omission` + `verify:reflow-browser` (the last needs Chromium: run `npx playwright install chromium` first and follow [`BROWSER_EVIDENCE.md`](../rules/BROWSER_EVIDENCE.md); a `BLOCKED` line is not a pass). |
| `npm run verify:chunks` / `verify:bundle-budget` | Boot chunk count, largest chunk, precache size, data-chunk ceilings, no duplicate precache URL, no new chunk cycle (`scripts/chunk-budget.json`). |
| `npm run verify:hidden-omission` / `verify:hidden-builds` | A hidden module's screen chunk and payload really left `dist/`. |
| `npm run verify:layers` / `verify:engine` / `verify:extraction` | Import direction and layer purity; `src/engine`+`features`+`utils` compile with the app layers absent. |
| `npm run verify:decisions` | `docs/decisions/decisions.json` schema, ids, dates, `supersededBy`, `where` paths, gate names and on-disk invariants. |
| `npm run verify:contract` | The store's frozen key set against `storeContract.keys.json`. |
| `npm run build:audit` | Builds with every hidden module shipped (inspection path only). |

On budgets: the cap stays, and the boot chunk list follows the build. A refactor that legitimately moves code out of boot needs a re-record of `scripts/chunk-budget.json`, not code bent to keep an old chunk name or count; a re-record carries a two-way proof and a note the owner can see. Any size quoted in a report names the build it came from — direction and base.
| `plans:index` | Retired: no plan command runs in A3-5. `docs/agent/state/REMAINING_WORK.md` is a hand-written map, not generated. |
| `plans:sync`, `plans:claim`, `plans:list` | Retired: the plan queue was removed on 2026-12-19. Plans live in `AskKim/staging` `plans/` and a chat claims one on the wire. |
| `npm run land` | The only landing path: pushes HEAD to `queue-<ts>-<sha>`; the Merge Train merges onto `main`, rebuilds renders, runs the gates. `--dry-run` to preview. |
| `npm run knowledge:write` / `verify:knowledge-base` | Regenerates/checks `KNOWLEDGE_BASE.md` from `docs/knowledge/`. |
| `npm run relock:boot` | Re-pins `BOOT_ENTRY_LOCK_CHECKSUMS` (only with the owner's word). |
| `npm run lint:code` | `oxlint src scripts`. |
| `npm run verify:click-through`, `verify:reflow-browser` | Playwright sweeps of the routes (need Chromium). |

Two environment facts: Vite refuses a second dev server in the same project (`vite:command-lock`), and
the `*.freebuff.site` preview hostname must be admitted per process (`PREVIEW_ALLOWED_HOSTS`, which the
config reads) or the page answers 403/"sign-in required".

---

## 9. Module switches at this snapshot

`MODULE_STATUS` in `src/app/moduleHiderIds.ts`. **`hidden` removes the route, nav item, shortcut, deep
link and hub cards at runtime, and stubs the screen (and its payloads) out of a production build.** The
dev server still compiles and serves hidden code.

Active (keeper build): `csv-importer`, `csv-exporter`, `pedigree-print`, `backup-vault`, `ics-calendar`, `importExport`,
`prompts`, `suggestions`, `hider-helper`, `hide-module`, `workflows`, `development`, `dashboard`, `herd`,
`bench`, `breeding`, `pedigree`, `memo`, `tasks`. `admin` is active only in the owner's dev preview build; the keeper build ships it `hidden`.

Hidden: `herdboss`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`,
`ocr-parser`, `p2p-sync`, `cloud-sync`, `admin` (keeper), `documentation`, `growth`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`,
`genetics`, `shows`, `e-legs`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`, `cages`.

Follow-the-owner: `prompts`, `suggestions`, `hider-helper`, `workflows` follow `admin`; `growth` follows
`breeding`. `home` and `settings` are shell routes with no module status.

Consequence for anyone reading screenshots or copy: a visible screen can still mention a hidden module
(the Reports nav item is absent; the wool panel leaves the animal page with its hidden module). That is the switch
working. Copy that names a hidden module's switch is a bug: the Breeding form no longer says "Turn on the
Economics module", because no keeper can reach that switch.

---

## 10. Oddities and defects

| # | What happened | Status |
| --- | --- | --- |
| 1 | Every `?route=<name>` load shows a banner: "A link asked for **Herd**, which cannot be opened from a link alone, so the app opened its usual first screen." — while the Herd screen is what actually rendered. The same banner appears on Dashboard, Bench, Breeding, Growth, Pedigree, Memo, Import/Export and Settings. | **fixed at `b05342aa`** (2026-12-12); was **seen** on all 9 screens. Cause was in code: `useStartupHydration` ran `explainUnavailableRouteHint()` on every boot and stored its answer as a notice, so a route that *was* accepted still got the "cannot be opened" sentence. It is now computed only when nothing resolved, and a link to a hidden module still says "switched off on this device". Seen after the fix, at 1440 px and 390 px with the console open: `?route=herd` renders Herd with no banner; `?route=crm` still says "A link asked for Client CRM, which is switched off on this device, so the app opened its usual first screen." |
| 2 | The shell rewrites the address bar to `/<route>/` for **every** route, but only 17 ids are deep-linkable now (the 12 from 2026-12-12 plus `tasks`, `shows`, `e-legs`, `calendar` and `development`). Opening `/admin/` directly lands on Home with no message at all (not even the banner). Same exposure for `/prompts/`, `/workflows/`. | **fixed at `b05342aa`** for the address bar; was **seen** for `/admin/`, **guessed** for the rest. The history rewrite no longer writes `/admin/`, `/prompts/`, `/suggestions/`, `/workflows/`, `/hider-helper/`, `/genetics/`, `/calendar/`, `/feed/`, `/economics/`, `/crm/`, `/reports/`, `/journal/` or `/judge/`; a screen with no published page keeps the address already in the bar, so a reload returns to that page. `tasks`, `shows`, `e-legs`, `calendar` and `development` now have paths in the allowlist while their modules are on; `development` gained its path in `19aa7288e` (merge `8fd765a32`). Seen: Dashboard → Open Chores shows Tasks with `/dashboard/` in the bar, and a reload returns to the Dashboard; `/admin/` reloaded says "A link asked for Admin, which cannot be opened from a link alone, so the app opened its usual first screen." Every route still does not get its own page (owner answer 2). |
| 3 | Installing on a phone: several screens a breeder might expect — Feed, Money, CRM, Reports, Journal, Judge, Genetics, Calendar — are absent from the build by default. A `?route=reports` link says "switched off on this device". | **seen** (nav, shortcuts, notices); matches `MODULE_STATUS`. |
| 4 | The Rabbit animal page carried a "Wool / Fiber Harvests & IAGARB Scoring" panel, and the pedigree print style presets include "IAGARB German Angora" only while the `wool` module is on; with `wool` hidden (the default), `PedigreeStylePanel` filters that layout and preset out. | **settled 2026-12-15 (WOOL-HIDE-1), superseding the 2026-12-12 answer:** `wool` is now its own module id, hidden by default in `MODULE_STATUS` (`src/app/moduleHiderIds.ts`, line 106 in `CONTENT_MODULE_IDS` and line 209 `wool: HIDDEN`). The animal profile wraps `WoolHarvestPanel` in `ModuleOwned moduleId="wool"` (`src/components/herd/AnimalProfileView.tsx:1414-1424`), and `MODULE_MOUNTED_PANELS.wool` (`src/app/moduleHiderIds.ts:470-475`) stubs `src/components/WoolHarvestPanel.tsx` out of the keeper build, so the panel is not global any more. `docs/decisions/decisions.json` records `2026-12-15-wool-panel-moves-into-wool-module` and marks the old `2026-12-12-wool-panel-stays-global-until-its-own-module` row `superseded`. The stale comment in `WoolHarvestPanel.tsx:10-11` still names `isWoolModuleEnabledForSpecies`, which does not exist in the repo. |
| 5 | The Import/Export hub warns "Downloads can fail inside the dev preview frame." In this sandbox the browser runs in a managed frame, so a download test there proves nothing. | **seen** in copy; **guessed** as the reason no download was attempted. |
| 6 | Vite refuses a second dev server for the same project (`vite:command-lock` in `configureServer`). | **seen** (error text). |
| 7 | `npm run dev` printed the HMR/config-loader warnings about imports without file extensions in `scripts/prerender.ts`, `scripts/siteIdentity.ts` and `src/domain/routePaths.ts`. Harmless today; it is a future-major-Vite warning. | **seen** in the dev log. |
| 8 | Sample counts once differed by screen ("Sample data: 315 records" on Home, "316 records" in Development telemetry, "SAMPLE · 315" on the hub card). **Re-checked 2026-12-19:** all four readouts use the same Rabbit sample count now — Home says "Sample data: 327 records", the species card says "Sample · 327", Dashboard's Delete Sample Data breakdown totals 327, and Development telemetry sums 327 (293 animals + 1 photo + 3 breedings + 13 cages + 7 tasks + 8 care logs + 2 shows). | **was seen** on 2026-12-12; **checked in code** on 2026-12-19 and no longer differs. |
| 9 | The top-right Settings button stays labeled **Settings** while Settings is open, marked `aria-current="page"`, and opens Settings; `s` reaches Settings as usual. | **checked in code** (`src/App.tsx:859-873`): the Settings screen has its own **Back to All Species** control (`src/components/settings-sync/SettingsOverviewPanel.tsx:97`); the header button never becomes **Back**. |
| 10 | Keyboard shortcut `i` (Import/Export) changes the path to `/import-export/` while the previous screen's `<h1>` is still on screen for a moment (lazy route load). No error, just a slow first compile in dev. | **seen** (dev-only cost). |
| 11 | Console was clean (no errors, no failed requests) while walking Home, Getting Started, Herd, animal page, Breeding, Pedigree, print preview, Tasks, Shows, Import/Export, Settings, Development, Admin, Prompts. | **seen** — errors array empty on every route visited. |

### 10.1 Things that look like defects but are by design

- `?route=crm` (and any non-deep-linkable id) is refused on purpose: a screen that needs a selected
  record must not open half-empty. The allowlist is `src/domain/deepLinkRoutes.ts`.
- Admin and the developer console are precached since ADMIN-DEV-BULLETPROOF-1 (2026-12-17), so an installed copy can open the rescue screens offline; `admin` still ships hidden in the keeper build.
- The dev server serves hidden modules; only a production build omits them (`verify:hidden-omission`).
- `import/` and `old/` are blocked from resolution, serving and bundling.

---

## 11. What this environment could not run

| Not run | Why |
| --- | --- |
| `npm run build` / `npm run verify:build` / `verify:reflow-browser` / `verify:click-through` | A docs-only change needs `verify:gates` only; the browser gates also need a Chromium download. |
| A real `.ZIP` / `.PDF` / `.CSV` download and restore round-trip | The managed preview frame; the hub itself warns about it. |
| PWA install, service worker update handshake, offline cold open | Needs a real browser profile and a second visit; the dev server serves a self-destructing worker. |
| Android build (`android-wrapper`, `MainActivity.kt`) | Needs JDK 17 + the Android SDK (~3–4 GB) and runs in `build-android-apk.yml`. |
| Apple / desktop wrappers | Blueprints only; no container here. |
| `p2p-sync` LAN pairing and `cloud-sync` OAuth | Both modules are hidden by default and need a second device / an account. |
| OCR scan of a paper pedigree | `ocr-parser` is hidden, and it needs the 6.8 MiB engine fetch. |
| Coverage floors | `verify:coverage` is CI-owned. |

---

## 12. Owner answers and open questions

1. Oddity #1, the wrong "cannot be opened from a link alone" banner — **answered 2026-12-12: not on the
team board.** It was a real bug and is now fixed at `b05342aa` (see oddity #1). A teammate's report from
the day before, that "one of the links seemed to have no path", is taken as the likely first sighting of
the same defect (the notice describes a link the app just refused, which reads as a link with no
destination). The work order `workorder-route-notice-and-address-bar` carried both this and the
address-bar half of oddity #2, and was deleted when it landed.
2. Oddity #2, the address bar keeping routes no reload can restore — **answered 2026-12-12: no, not every
route gets its own URL.** Only the routes in `DEEP_LINKABLE_ROUTE_NAMES` (17 names at this snapshot) get an address and a prerendered
page while their module is visible; the rest stay in-app only. It is the current soft choice, not a permanent one, and the reason is
weight: the site stays small and light, which matters more than page count at dogfood scope. The flip is
one list plus its compile-checked rows, not a rewrite — add the route name to
`src/domain/deepLinkRoutes.ts`, and the typecheck demands a row in `PRERENDERED_PAGE_COPY`
(`scripts/prerender.ts:57`) and `ROUTE_DESCRIPTIONS` (`src/app/routeHeadMetadata.ts`), `public/sitemap.xml`
gains one `<url>`, and `verify:reflow`'s `SWEPT_ROUTES` pin fails until the new screen is measured. No
bundle, memory or precache budget moves either way, because the prerendered pages are kept out of the
precache. Recorded as `2026-12-12-only-deep-linkable-routes-get-a-page` in `docs/decisions/decisions.json`.
The address-bar half of oddity #2 is separate and fixed at `b05342aa` (row R3 of the same order).
3. Oddity #4, the wool/IAGARB panel on a rabbit page — **the 2026-12-12 answer ("leave it across all breeds
for now") was superseded on 2026-12-15 by WOOL-HIDE-1.** `wool` is now a real `CONTENT_MODULE_IDS`
entry in `src/app/moduleHiderIds.ts` (line 106) and `MODULE_STATUS` sets it `HIDDEN` (line 209).
`src/components/herd/AnimalProfileView.tsx:1414-1424` mounts `WoolHarvestPanel` inside
`ModuleOwned moduleId="wool"`, and `MODULE_MOUNTED_PANELS.wool` (`src/app/moduleHiderIds.ts:470-475`)
stubs the panel out of the keeper build. The decision is `2026-12-15-wool-panel-moves-into-wool-module`
in `docs/decisions/decisions.json`; the older `2026-12-12-wool-panel-stays-global-until-its-own-module`
row is marked `superseded`. The stale comment in `src/components/WoolHarvestPanel.tsx:10-11` still names
`isWoolModuleEnabledForSpecies`, and that function still exists nowhere in the repo.

This pass added the field guide, the index row for it, and the work order above. Nothing else changed.

---

## 13. Where to re-check, in order

1. `src/components/routes/index.tsx` — route ids, views, labels.
2. `src/domain/deepLinkRoutes.ts` and `src/domain/routePaths.ts` — the allowlist and the slugs.
3. `src/hooks/workspaceStore/workspaceRoutes.ts` — `ROUTE_TITLES`, `NON_SPECIES_ROUTES`, shell headings.
4. `src/app/moduleHiderIds.ts` — `MODULE_STATUS`, owners, build stubs.
5. `src/storage/sqliteSchema.ts` — the DDL and table list.
6. `docs/knowledge/01–04, 06` — the maintained long-form description (regenerated by `npm run knowledge:write`).
7. `AskKim/staging` `plans/` and `docs/agent/state/REMAINING_WORK.md` — what is actually in flight.
