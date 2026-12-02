# append-only, oldest first. Never rewrite past entries.
# Agents: read this before starting work; append an entry when you finish.
# Format updated 2026-11-28. Entries below predate Status/Rejected; do not backfill them.
# Long prose is clipped here (`LEDGER_PROSE_LIMITS`); the registry and the recovery JSON keep it whole.
# New entries are generated from the registry — add the entry, then run `npm run regen:ledgers` —
# and land at the bottom, after the last existing entry, in this shape:
#
#   ## YYYY-MM-DD — short imperative title
#   Why:        the problem this solved
#   Changed:    path(s), with @ <commit-sha> where the state matters
#   Rejected:   the alternative considered and why it lost (omit if none)
#   Status:     active | reverted | superseded by <entry>
#
# Escalation: if Rejected needs more than two lines, promote that entry to
#   docs/decisions/NNNN-slug.md (Context / Decision / Alternatives / Consequences)

# The Free Pedigree Project — App Improvements & GitHub-Overwrite Recovery Log

This document is synchronized with `src/domain/improvementRegistry.ts` and verified automatically
by `npm run verify:improvements` (and GitHub Actions CI). If an upstream GitHub pull or AI Studio
sync overwrites customized files, run the verifier: it names every improvement whose check no
longer holds and prints that entry’s restoration playbook. Per-entry invariants and playbooks are
kept whole in the registry and in the recovery bundle exported from Settings → Diagnostics &
Support (`buildImprovementsRecoveryJson`), so the log below keeps the decision, not the checklist.

## Release Milestone Classification

- **Alpha 2 (v0.1.0-alpha.2 — Released Baseline):** `IMP-001` through `IMP-064` (64 improvements).
- **Alpha 3 (v0.1.0-alpha.3 — Active Deliverables):** `IMP-065` onwards (321 improvements).

## Topics

Every entry below belongs to one thread of work. A new slice extends the **newest active entry of
its topic** — adding files and invariants and saying so in its summary — instead of taking another
id; a new id is for a separate outcome. `npm run verify:improvements` names that entry whenever an
entry dated today sits in the same topic.

- **Gate chain & CI** (`gate-chain`) — verification gates, sweep parity, workflow steps, and anything that makes a red tree unlandable.
- **Ledgers & registry** (`ledger-registry`) — the generated ledgers and their renders, the entry shape, ids, claims and the recovery bundle.
- **Plans & handoff protocol** (`plan-protocol`) — plan claims, docs/plans, handoff state, sync checks and the status lines.
- **Release & Android bundle** (`release-android`) — version alignment, the APK build, the upgrade gate and release metadata.
- **Build & bundle** (`build-bundle`) — the Vite build, chunk graph, bundle budgets, precache and emitted PWA output.
- **Storage & safety** (`storage-safety`) — sql.js/IndexedDB adapters, schema migrations, backups, quota and restore paths.
- **Sync & diagnostics** (`sync-diagnostics`) — LAN/P2P sync, the diagnostics panels, log export and support bundles.
- **Import & export** (`data-import-export`) — CSV/JSON importers and exporters, registrations and round-trip fidelity.
- **Species & herd domain** (`species-domain`) — multi-species configuration, genetics, pedigree models and the screens that edit them.
- **App shell & UX** (`app-shell-ux`) — screens, navigation, home and alerts surfaces, and mobile PWA behaviour.

## Quick Verification & Recovery Commands

```bash
# 1. Check all tracked improvement invariants against files on disk
npm run verify:improvements

# 2. Run domain unit tests (includes improvementRegistry drift checks)
npm test

# 3. Typecheck and build
npm run lint && npm run build
```

---

## Logged Improvements (454)

### IMP-001: Backup Freshness Tracking, Reminders & Clean Human-Readable Exports

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Add backup reminders and timestamps where necessary, place backup buttons prominently, and keep backups clean and human-readable.
- **Summary:** Tracks external backup timestamps/formats, renders proactive dismissible/snoozable backup reminders when non-testing edits are unbacked, and writes human-readable JSON v5 backups with barnSummary and clean filenames.
- **Tracked Files:** `src/domain/backupStatus.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/backupStatus.ts` must contain `evaluateBackupStatus`, `formatLocalDateTimeReadable`, `hasNonTestingWorkspaceData` — *Backup freshness evaluator and human-readable timestamp formatters must stay intact.*
- `src/domain/syncAndExports.ts` must contain `buildCleanBackupFileName`, `exportedAtLocal`, `workspaceSummary` — *Clean filenames (`pedigree-backup-YYYY-MM-DD.json`) and top-level `barnSummary` prevent messy exports.*
- `src/hooks/useWorkspaceStore.ts` must contain `recordBackupExport`, `snoozeBackupReminder`, `backupStatus` — *Store must track `lastBackupMeta` and expose `recordBackupExport`/`snoozeBackupReminder`.*
- `src/App.tsx` must contain `backupStatus.showDismissibleBanner`, `snoozeBackupReminder` — *Global dismissible/snoozable reminder banner alerts breeders when real edits are unbacked.*
- `src/components/ImportExportHubScreen.tsx` must contain `backupStatus`, `recordBackupExport` — *Import/Export Hub exports must show live backup timestamps and record external exports immediately.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `backupStatus`, `onOpenImportExportHub('backup')` — *Settings must surface live top-level backup warnings and route exports directly to Import / Export Hub.*

**Restoration Playbook if Overwritten:**
1. Restore `evaluateBackupStatus` and timestamp formatters in `src/domain/backupStatus.ts`.
2. Ensure `exportBarnBackupJson` emits `exportedAtLocal`, `workspaceSummary`, and deterministically sorted animals in `src/domain/syncAndExports.ts`.
3. Wire `lastBackupMeta`, `recordBackupExport`, and `snoozeBackupReminder` in `src/hooks/useBarnStore.ts` and connect banner/cards in `src/App.tsx`, `ImportExportHubScreen.tsx`, and `SettingsAndSyncScreen.tsx`.

### IMP-002: Timestamped Pre-Removal Safety Backups & Non-Testing Record Purge

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Provide collision-free timestamped backups before removing a species or clearing non-testing entries in case corruption caused the reset.
- **Summary:** Recommends and triggers second-precision timestamped species backups before deleting a species, wiping all species data, or clearing only non-testing livestock entries—never overwriting stable daily backups.
- **Tracked Files:** `src/domain/sampleData.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SpeciesDashboardScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/syncAndExports.ts` must contain `SpeciesBackupReason`, `buildSpeciesSafetyBackupFileName`, `exportSpeciesBackupJson` — *Pre-removal species JSON exports require distinct timestamped filenames and reason metadata.*
- `src/domain/sampleData.ts` must contain `countSpeciesNonTestingRecords`, `purgeSpeciesNonTestingDataPure` — *Non-testing purge must isolate user records cleanly without deleting starter sample rows.*
- `src/hooks/workspaceStore/useSpeciesDataActions.ts` must contain `deleteSpeciesNonTestingData`, `purgeSpeciesNonTestingDataPure` — *Store must persist non-testing purges via batch operations and clear stale caches.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `countSpeciesNonTestingRecords`, `pre-remove-non-testing`, `pre-remove-species` — *Species hub safety controls must offer 1-click timestamped safety backups before destructive wipes.*

**Restoration Playbook if Overwritten:**
1. Ensure `buildSpeciesSafetyBackupFileName` and 3-arg `exportSpeciesBackupJson(..., { reason })` exist in `src/domain/syncAndExports.ts`.
2. Keep `countSpeciesNonTestingRecords` and `purgeSpeciesNonTestingDataPure` in `src/domain/sampleData.ts`.
3. Expose `deleteSpeciesNonTestingData` in `src/hooks/useBarnStore.ts` and wire confirmation + timestamped backup buttons in `src/components/SpeciesDashboardScreen.tsx`.

### IMP-003: Decluttered Home Species Cards with Targeted Alerts & Arriving-Babies Indicator

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Home & Alerts (`alerts-home`)
- **Origin:** Session Improvement
- **User Goal:** Keep Home species cards focused strictly on navigation, sorting, due/overdue task actionability, and upcoming births.
- **Summary:** Removes clutter (delete-all button, herd counts, terminology tables, day counts, test-data toggles) from Home cards and adds targeted Due/Overdue Task alerts (Do / Ignore Permanently / Clear Current Group) plus Arriving-Babies gestation alerts.
- **Tracked Files:** `src/domain/models.ts`, `src/domain/alerts.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HomeSpeciesScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `pluralizeSpeciesLabel` — *`alerts.ts` uses `pluralizeSpeciesLabel` to format arriving-offspring labels cleanly.*
- `src/domain/alerts.ts` must contain `evaluateSpeciesDueTasksAlert`, `evaluateSpeciesArrivingBabiesAlert`, `buildTaskAlertGroupSignature` — *Pure alert evaluation rules ensure group-clear signatures reappear only when new due tasks arrive.*
- `src/hooks/useWorkspaceStore.ts` must contain `ignoreTaskAlertsPermanently`, `clearTaskAlertGroup` — *Store must persist ignored task IDs and cleared group signatures per species.*
- `src/components/HomeSpeciesScreen.tsx` must contain `evaluateSpeciesDueTasksAlert`, `evaluateSpeciesArrivingBabiesAlert` — *Home cards must consume `alerts.ts` directly rather than drifting inline logic.*

**Restoration Playbook if Overwritten:**
1. Export `pluralizeSpeciesLabel` from `src/domain/models.ts`.
2. Use `evaluateSpeciesDueTasksAlert` and `evaluateSpeciesArrivingBabiesAlert` in `src/components/HomeSpeciesScreen.tsx`.
3. Ensure `clearTaskAlertGroup(speciesName, groupSignature)` persists the string signature in `dismissedTaskGroupKeys`.

### IMP-004: Optional Default Species Naming Prefix with Delimiter-Aware Override

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Save repetitive typing for rabbitry/herd prefixes without double-prefixing or blocking custom names.
- **Summary:** Supports per-species optional `defaultAnimalPrefix` (`Oak Ridge` or `OR-`) applied automatically on animal and litter creation only if the name does not already begin with the prefix, while letting users edit or override anytime.
- **Tracked Files:** `src/domain/models.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `applyAnimalNamePrefix`, `defaultAnimalPrefix` — *Delimiter-aware prefix helper handles hyphens/colons (`OR-Ruby`) and case-insensitive duplicate checks.*
- `src/hooks/useWorkspaceStore.ts` must contain `applyAnimalNamePrefix` — *Litter offspring auto-creation in `updateBreedingOutcome` must respect the species default prefix.*

**Restoration Playbook if Overwritten:**
1. Keep `applyAnimalNamePrefix` (and `applySpeciesNamePrefix` alias) in `src/domain/models.ts`.
2. Apply `applyAnimalNamePrefix` in animal creation forms (`HerdScreen.tsx`) and litter generation (`useBarnStore.ts`).

### IMP-005: Species Hub Management Relocation, Cross-Species Migration Modal & Herd Pagination

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Move heavy destructive & migration controls into each species hub and support safe family-linked cross-species moves.
- **Summary:** Moves species backup, delete, and migrate controls out of Home mini-cards into each Species Hub & Herd screen; adds pedigree-family-aware `SpeciesMigrationModal` and 50-row Show More pagination in HerdScreen.
- **Tracked Files:** `src/domain/speciesMigration.ts`, `src/components/SpeciesMigrationModal.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/domain/speciesMigration.ts` must contain `expandPedigreeFamilyInSpecies`, `migrateAnimalsToSpecies` — *Cross-species migration preserves ancestor/descendant links and moves photos/logs/breedings/tasks cleanly.*
- `src/components/HerdScreen.tsx` must contain `SpeciesMigrationModal`, `HERD_PAGE_SIZE` — *Herd screen uses `SpeciesMigrationModal` and paginates large rosters at 50 rows per page.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `SpeciesMigrationModal`, `exportTimestampedSpeciesBackup` — *Species Hub exposes hub-level backup, migration, and safety-backed deletion controls.*
- `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` must contain `migrateAnimalsToSpecies`, `SpeciesMigrationOptions` — *The migration slice delegates to the tested `migrateAnimalsToSpecies` engine.*

**Restoration Playbook if Overwritten:**
1. Wire `migrateAnimalsToSpecies` + rolling safety snapshot inside `useBarnStore.ts`.
2. Render `SpeciesMigrationModal` in both `HerdScreen.tsx` (single/multi-select) and `SpeciesDashboardScreen.tsx` (bulk-all).
3. Keep `HERD_PAGE_SIZE = 50` slicing + Show More button in `HerdScreen.tsx`.

### IMP-006: Archive-Aware Herd Status & Importer Normalization

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Ensure historical/inactive imported stock stays archived cleanly for pedigrees without triggering active barn tasks.
- **Summary:** Includes `Archived` in `AnimalStatus`, aligns `isAnimalArchived` / `isAnimalActive` / `normalizeAnimalStatus`, and teaches HerdBoss CSV importer to distinguish `Archived` & `Active` flags from `Reference` flags.
- **Tracked Files:** `src/domain/models.ts`, `src/domain/importers/herdBossImporter.ts`, `src/domain/syncAndExports.ts`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `'Archived'`, `isAnimalActive`, `normalizeAnimalStatus` — *Canonical Archived status and importer helpers must stay exported from `models.ts`.*
- `src/domain/importers/herdBossImporter.ts` must contain `rawArchivedFlag`, `rawActiveFlag` — *CSV `Archived` / `Active` flags must map cleanly to `Archived` instead of collapsing into `Retired` or `Active`.*

**Restoration Playbook if Overwritten:**
1. Keep `Archived` in `AnimalStatus` and `ANIMAL_STATUSES` in `src/domain/models.ts`.
2. Keep `isAnimalActive`, `isAnimalArchived`, and `normalizeAnimalStatus` aligned with `herdBossImporter.test.ts`.
3. Separate `archivedFlag` and `activeFlag` lookup in `src/domain/importers/herdBossImporter.ts`.

### IMP-007: Mobile Chrome Crash Prevention, Cycle-Guarded COI & Batch Storage Writes

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Fix repeated Chrome Android tab crashes before/during app startup and keep pedigree/bulk operations fast under tight mobile RAM.
- **Summary:** Eliminates Chrome Android Aw Snap renderer crashes by disabling Workbox SW in dev + adding self-unregistering `/dev-sw.js` middleware, scoping eager COI computation off home/settings boot, guarding `PedigreeIndex.inbreeding` recursion cycles, batching SQLite/IndexedDB mutations, and code-splitting secondary routes…
- **Tracked Files:** `vite.config.ts`, `src/main.tsx`, `src/domain/pedigreeCalculator.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `devServiceWorkerCleanupPlugin`, `enabled: false` — *Workbox devOptions enabled=true inside preview iframes causes stale chunk/SW crash loops on mobile.*
  - Forbidden regression: `devOptions: {
      enabled: true`
- `src/main.tsx` must contain `import.meta.env.PROD`, `navigator.serviceWorker.getRegistrations` — *Dev mode must unregister lingering service workers and clear caches instead of registering Workbox.*
- `src/domain/pedigreeCalculator.ts` must contain `inbreeding(id: string, activeCalls: Set<string> = new Set())` — *Cycle guard prevents stack overflow if an imported pedigree has an ancestral loop.*
- `src/storage/webSqliteAdapter.ts` must contain `saveAnimalsBatch`, `deleteAnimalsBatch`, `deleteTasksBatch` — *Single-transaction SQLite batch methods prevent O(N) disk/IDB flushes on bulk edits.*

**Restoration Playbook if Overwritten:**
1. Set `devOptions: { enabled: false }` and keep `devServiceWorkerCleanupPlugin` in `vite.config.ts`.
2. Guard `registerSW` behind `if (import.meta.env.PROD)` and unregister dev SWs in `src/main.tsx`.
3. Forward `activeCalls` inside `PedigreeIndex.inbreeding` in `src/domain/pedigreeCalculator.ts` and skip unnecessary COI precompute on `home`/`settings` in `src/hooks/useBarnStore.ts`.

### IMP-008: Hardcoded Root Base Path & Disabled Dev HMR Config + GitHub Actions CI

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Automatically verify all domain tests, lint, improvements, and PWA builds on every push with `/` and disabled dev HMR hardcoded so AI Studio never prompts for env vars.
- **Summary:** Hardcodes `basePath = '/'`, `hmr: false`, and `watch: null` in Vite config so AI Studio never prompts for `VITE_BASE_PATH` or `DISABLE_HMR`, and runs unit tests, improvement verification, lint, and production builds in `.github/workflows/ci.yml`.
- **Tracked Files:** `vite.config.ts`, `.env.example`, `.github/workflows/ci.yml`, `package.json`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `const basePath = '/'`, `hmr: false`, `watch: null` — *Hardcoding `basePath = '/'`, `hmr: false`, and `watch: null` prevents AI Studio from prompting for `VITE_BASE_PATH` or `DISABLE_HMR`.*
  - Forbidden regression: `process.env.VITE_BASE_PATH`, `process.env.DISABLE_HMR`
- `.env.example` must contain `# No required environment variables.` — *Omitting `VITE_BASE_PATH` and `DISABLE_HMR` from `.env.example` prevents AI Studio from prompting for unconfigured env vars.*
  - Forbidden regression: `VITE_BASE_PATH`, `DISABLE_HMR`
- `.github/workflows/ci.yml` must contain `npm run verify:coverage`, `npm run verify:improvements`, `npm run lint`, `npm run build` — *CI must block merges if tests, improvement invariants, TypeScript, or builds break.*
- `package.json` must contain `"test": "vitest run"`, `"verify:improvements": "tsx scripts/verify-improvements.ts"` — *Standard npm scripts power local & CI verification.*
- `.github/workflows/deploy-pages.yml` must contain `oven-sh/setup-bun`, `bun run build --base=` — *GitHub Pages deployment strictly requires Bun and passes dynamic --base on CLI.*
- `vite.config.ts` must contain `scope: './'`, `start_url: './'`, `id: './'` — *Relative PWA manifest fields ensure installability on both root (/) and GitHub Pages subpaths (/Pedigree/).*

**Restoration Playbook if Overwritten:**
1. Keep `const basePath = '/'`, `hmr: false`, and `watch: null` hardcoded in `vite.config.ts` without reading `process.env.VITE_BASE_PATH` or `process.env.DISABLE_HMR`.
2. Keep relative `id`, `scope`, and `start_url` (`./`) in `VitePWA` manifest and keep `.github/workflows/deploy-pages.yml` strictly on Bun passing `--base=...` via CLI.
3. Do not add `VITE_BASE_PATH` or `DISABLE_HMR` to `.env.example`.
4. Ensure `package.json` defines `"test"` and `"verify:improvements"`, and `.github/workflows/ci.yml` runs `npm run verify:coverage` (the whole suite inside the coverage gate) beside `verify:improvements`.

### IMP-009: Crash Error Boundary, Persistent Crash Log & DB Health Self-Repair

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Preserved Upstream Feature
- **User Goal:** Diagnose and recover from browser/storage failures on mobile without losing breeder data.
- **Summary:** Catches render/window/promise crashes in `CrashErrorBoundary` + `crashLogger.ts`, exposes IndexedDB persistent-storage protection + DB integrity scan & repair in `dataHealthCheck.ts`, and exports one-click diagnostic ZIP support bundles.
- **Tracked Files:** `src/components/CrashErrorBoundary.tsx`, `src/storage/crashLogger.ts`, `src/domain/dataHealthCheck.ts`, `src/domain/supportBundle.ts`, `src/storage/storageProtection.ts`

**Automated Invariants Checked:**
- `src/main.tsx` must contain `CrashErrorBoundary`, `installGlobalCrashHandlers` — *Root mount must remain wrapped in `CrashErrorBoundary` with global handlers active.*
- `src/domain/dataHealthCheck.ts` must contain `analyzeWorkspaceDataHealth`, `repairWorkspaceDataHealth` — *Health scan & self-repair logic protects against orphaned pointers or malformed rows.*
- `src/domain/supportBundle.ts` must contain `buildSupportBundleZipArchive` — *Diagnostic ZIP generator packages device info, crash logs, and DB health safely.*

**Restoration Playbook if Overwritten:**
1. Keep `CrashErrorBoundary` wrapping `<App />` and `installGlobalCrashHandlers()` in `src/main.tsx`.
2. Preserve `DiagnosticsAndSupportPanel.tsx` integration inside `SettingsAndSyncScreen.tsx`.

### IMP-010: Offline Delta Sync Outbox, Conflict Log & Complete ZIP Photo Archive

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Preserved Upstream Feature
- **User Goal:** Enable multi-device barn sync and complete archival exports containing both records and photos.
- **Summary:** Provides local-first field-level delta sync bundles, Syncthing/shared-folder direct sync, field collision review log, and Complete Archive `.ZIP` exports bundling real organized animal image files alongside SQLite + JSON.
- **Tracked Files:** `src/domain/syncOutbox.ts`, `src/storage/localSyncChannels.ts`, `src/domain/backupArchive.ts`, `src/components/ImportExportHubScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/syncOutbox.ts` must contain `diffEntityFieldsToOperations`, `mergeDeltaOperations` — *Field-level sync outbox prevents whole-record overwrites across peer devices.*
- `src/domain/backupArchive.ts` must contain `buildCompleteBackupZipArchive`, `parseBackupArchiveInput` — *ZIP archive builder/parser handles combined data + real image directory trees.*

**Restoration Playbook if Overwritten:**
1. Preserve `syncOutbox.ts`, `localSyncChannels.ts`, and `backupArchive.ts` hooks inside `useBarnStore.ts` and `ImportExportHubScreen.tsx`.

### IMP-011: Durable App Improvement Registry & GitHub-Overwrite Drift Verifier

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Log every improvement in a durable, exportable system so a future GitHub sync wiping files can be detected and put back accurately.
- **Summary:** Maintains this machine-checkable registry (`improvementRegistry.ts`), human-readable `IMPROVEMENTS.md`, automated CLI verifier (`scripts/verify-improvements.ts`), and in-app export/copy panel inside Diagnostics so any GitHub overwrite is immediately spotted and restorable.
- **Tracked Files:** `src/domain/improvementRegistry.ts`, `scripts/verify-improvements.ts`, `IMPROVEMENTS.md`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/domain/__tests__/improvementRegistry.test.ts`

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `IMPROVEMENTS_REGISTRY`, `evaluateImprovementInvariants`, `formatImprovementsMarkdown`, `buildImprovementsRecoveryJson` — *Core registry and pure export/verification helpers must remain intact.*
- `scripts/verify-improvements.ts` must contain `evaluateImprovementInvariants`, `IMPROVEMENTS_REGISTRY` — *CLI script verifies actual workspace source files against registry invariants.*
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `IMPROVEMENTS_REGISTRY`, `formatImprovementsMarkdown`, `buildImprovementsRecoveryJson` — *Users can view, download (.md / .json), or copy the improvement recovery log directly in the app.*

**Restoration Playbook if Overwritten:**
1. Run `npm run verify:improvements` after any pull/merge from GitHub to list wiped invariants.
2. Use `IMPROVEMENTS.md` or the downloaded `pedigree-improvements-log.json` to restore missing helpers and wiring.

### IMP-012: Startup Self-Healing, Lazy Firebase Auth Guard & Corrective Action Logging

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Auto-fix any initial loading or crash errors on startup and log every corrective action for debugging.
- **Summary:** Prevents initial-load crashes and infinite loading hangs by keeping calendar auth initialization offline-safe (Firebase removed), wrapping SQLite JSON parsing in safe recovery helpers, isolating secondary startup promises with Promise.allSettled, running automatic startup health self-repair, falling back to…
- **Tracked Files:** `src/hooks/useWorkspaceStore.ts`, `src/storage/webSqliteAdapter.ts`, `src/utils/googleCalendarClient.ts`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `normalizeRufusLevel` — *Startup must import normalizeRufusLevel, isolate secondary boot promises, and log corrective recovery actions.*
- `src/hooks/workspaceStore/useSyncOutbox.ts` must contain `Corrective action:` — *A failed outbox hydration is what leaves a device with records but no queued writes; the corrective-action log line is how that recovery is visible afterwards.*
- `src/hooks/workspaceStore/useStorageStatus.ts` must contain `Promise.allSettled` — *Startup must keep settling independent storage reads together instead of failing the first paint on one of them.*
- `src/storage/webSqliteAdapter.ts` must contain `safeParseJson`, `Corrective action:` — *Malformed SQLite row JSON must auto-recover cleanly and record a diagnostic log entry.*
- `src/utils/googleCalendarClient.ts` must contain `initGoogleCalendarAuth`, `Corrective action:` — *Calendar auth hooks must initialize cleanly offline without external Firebase dependencies before React mounts.*
- `src/App.tsx` must contain `Local Database Recovery Needed` — *Render a non-blocking recovery UI if snapshot loading fails instead of trapping users on a loading skeleton.*

**Restoration Playbook if Overwritten:**
1. Ensure `normalizeRufusLevel` is imported from `../domain/models` in `src/hooks/useBarnStore.ts`.
2. Keep offline-safe `initGoogleCalendarAuth()` in `src/utils/googleCalendarClient.ts` and `safeParseJson()` in `src/storage/webSqliteAdapter.ts`.
3. Keep startup `Promise.allSettled`, `repairBarnDataHealth`, emergency recovery, and `Corrective action:` `logDiagnosticEvent` calls in `src/hooks/useBarnStore.ts`.

### IMP-013: Mobile Memory Hardening, Accessibility & Universal Pedigree Importer

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Optimize memory for mobile-first usage, improve cross-device accessibility, and import heterogeneous pedigree files gracefully without crashing.
- **Summary:** Adds UniversalPedigreeImporter for Evans .HTM rowspan trees, multi-gen CSV/TSV/pipe spreadsheets (UTF-8/UTF-16/Windows-1252, Excel serial dates), and nested JSON trees; hardens mobile memory/recursion bounds; and enforces dialog focus traps, label bindings, live regions, and keyboard accessibility across screens.
- **Tracked Files:** `src/domain/importers/universalPedigreeImporter.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/domain/importers/registry.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/dataHealthCheck.ts`, `src/components/ExternalImporterPanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`

**Automated Invariants Checked:**
- `src/domain/importers/universalPedigreeImporter.ts` must contain `UniversalPedigreeImporter`, `parseEvansHtmlEntry`, `MULTI_GEN_COLUMN_SPECS` — *Universal importer handles Evans HTML, multi-generation spreadsheets, nested JSON, and unsupported binary warnings.*
- `src/engine/codecs/archiveAndCsvUtils.ts` must contain `decodeTextBytes`, `detectUnbommedUtf16`, `validateAndFormatYmd` — *Handles UTF-16LE/BE, Windows-1252, Excel serial dates, and calendar validation without crashing.*
- `src/domain/importers/registry.ts` must contain `UniversalPedigreeImporter` — *Registers the Universal Pedigree importer alongside HerdBoss.*
- `src/domain/pedigreeCalculator.ts` must contain `visitedPath: Set<string> = new Set()` — *Direct ancestor counting guards against circular ancestry loops.*
- `src/components/ExternalImporterPanel.tsx` must contain `effectiveParseError`, `role="progressbar"` — *Keeps parse error calculation pure and exposes accessible alert/progress semantics.*

**Restoration Playbook if Overwritten:**
1. Restore `UniversalPedigreeImporter` and register it in `src/domain/importers/registry.ts`.
2. Keep `decodeTextBytes` UTF-16/Windows-1252 decoding and `validateAndFormatYmd` in `src/engine/codecs/archiveAndCsvUtils.ts`.
3. Preserve `visitedPath` cycle guard on `countDirectAncestors` in `src/domain/pedigreeCalculator.ts` and accessibility attributes across modal/form components.

### IMP-014: Species Tattoo/Sex Conflict Guardrails, Override & Import Conflict Alerts

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Catch duplicate within-species IDs and parent sex mismatches, discourage accidental duplicate tattoos with an explicit override, never hard-block imports on conflicts, and let breeders locate or ignore soft warnings.
- **Summary:** Enforces same-species duplicate tattoo/ID checks and parent sex checks in DB health scans, discourages same-sex duplicate tattoo reuse during animal & litter creation unless the user types "override", allows non-blocking imports while flagging conflicted pedigrees/profiles, and supports Conflicts First…
- **Tracked Files:** `src/domain/animalConflicts.ts`, `src/domain/dataHealthCheck.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/BreedingScreen.tsx`, `src/components/HerdScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/domain/__tests__/animalConflictsAndHealth.test.ts`

**Automated Invariants Checked:**
- `src/domain/animalConflicts.ts` must contain `findSameSexDuplicateTattooCollisions`, `isOverrideConfirmationValid`, `analyzeWorkspaceAnimalConflicts` — *Core conflict detection, override confirmation, and summary logic must remain intact.*
- `src/domain/dataHealthCheck.ts` must contain `duplicateTattooAnimalsCount`, `parentSexMismatchCount` — *Database health checks must report duplicate within-species tattoos and parent sex mismatches.*
- `src/components/AnimalEditorModal.tsx` must contain `findSameSexDuplicateTattooCollisions`, `isOverrideConfirmationValid` — *Single-animal editor must warn on same-sex duplicate tattoos and require explicit override typing.*
- `src/components/BreedingScreen.tsx` must contain `isOverrideConfirmationValid`, `isLitterOverrideConfirmed` — *Bulk litter creation must enforce the same duplicate tattoo override guardrail.*
- `src/components/HerdScreen.tsx` must contain `conflicts_first`, `duplicateTattooPeers` — *Herd screen must allow sorting/filtering conflicted animals and ignoring/restoring soft warnings.*
- `src/hooks/useWorkspaceStore.ts` must contain `ignoreAnimalConflicts`, `restoreAnimalConflictAlert`, `importConflictAlert` — *Store must emit post-import conflict alerts and persist per-animal ignored conflict flags.*
- `src/App.tsx` must contain `store.importConflictAlert`, `locateConflictsInHerd` — *Root shell renders non-blocking import conflict banners with direct Locate Conflicted Animals action.*

**Restoration Playbook if Overwritten:**
1. Keep `findSameSexDuplicateTattooCollisions`, `isOverrideConfirmationValid`, and `analyzeBarnAnimalConflicts` in `src/domain/animalConflicts.ts`.
2. Preserve duplicate tattoo and parent sex mismatch checks in `src/domain/dataHealthCheck.ts`.
3. Keep `"override"` guards in `AnimalEditorModal.tsx` and `BreedingScreen.tsx`, `conflicts_first` sorting/ignore controls in `HerdScreen.tsx`, and `importConflictAlert` wiring in `useBarnStore.ts` / `App.tsx`.

### IMP-015: 5-Tier Device Capability Detection & Adaptive Memory Cautions

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Detect constrained mobile devices early, warn users appropriately by hardware tier, and keep Tier 1–2 cautions impossible to accidentally hide permanently.
- **Summary:** Classifies host hardware into 5 memory/CPU tiers, surfaces hardware guidance in Home onboarding & Settings with tier-locked dismissal rules (Tier 1 locked in both locations; Tier 2 closable on Home but persistent in Settings; Tiers 3–5 closable and reopenable), and applies workload cautions in the External Importer.
- **Tracked Files:** `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/components/DeviceCapabilityCard.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/App.tsx`, `src/domain/__tests__/deviceCapability.test.ts`

**Automated Invariants Checked:**
- `src/domain/deviceCapability.ts` must contain `DEVICE_CAPABILITY_TIERS`, `classifyDeviceCapability`, `evaluateWorkloadForTier` — *Pure 5-tier classification, dismissal rules, and workload evaluator must remain intact.*
- `src/storage/deviceCapabilityDetector.ts` must contain `useDeviceCapability`, `readBrowserHardwareSignals` — *Per-device hardware signal collector and localStorage dismissal hook isolate device state from portable backups.*
- `src/components/DeviceCapabilityCard.tsx` must contain `DeviceCapabilityCard`, `evaluateWorkloadForTier` — *Shared tier banner respects Home vs Settings tier-specific close/reopen rules.*
- `src/components/HomeSpeciesScreen.tsx` must contain `DeviceCapabilityCard` — *Home onboarding displays device capability card on startup.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `DeviceCapabilityCard` — *Settings exposes upper Device Capability section with persistent Tier 1–2 status and reopen control.*
- `src/components/ExternalImporterPanel.tsx` must contain `evaluateWorkloadForTier` — *Importer evaluates incoming record counts against host device capability tier.*
- `src/App.tsx` must contain `useDeviceCapability` — *Root shell runs `useDeviceCapability()` and passes controller to Home and Settings.*

**Restoration Playbook if Overwritten:**
1. Preserve `DEVICE_CAPABILITY_TIERS`, `classifyDeviceCapability`, and `evaluateWorkloadForTier` in `src/domain/deviceCapability.ts`.
2. Keep `useDeviceCapability` in `src/storage/deviceCapabilityDetector.ts` and `<DeviceCapabilityCard>` mounts in `HomeSpeciesScreen.tsx` and `SettingsAndSyncScreen.tsx`.

### IMP-016: Route-Level Code Splitting with Retry & Chunk Error Boundary

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Reduce startup JS bundle size and memory pressure by lazy-loading secondary screens without breaking offline or stale-chunk recovery.
- **Summary:** Code-splits secondary screens and calendar modal via `lazyNamedRoute` (`React.lazy`) with automatic single retry, `RouteLoadingFallback` skeleton, and `RouteErrorBoundary` recovery UI to slash initial JS parse/compile memory on mobile devices.
- **Tracked Files:** `src/utils/lazyRoute.tsx`, `src/App.tsx`, `src/utils/__tests__/lazyRoute.test.ts`

**Automated Invariants Checked:**
- `src/utils/lazyRoute.tsx` must contain `lazyNamedRoute`, `loadWithSingleRetry`, `RouteErrorBoundary`, `RouteLoadingFallback` — *Named-export lazy wrapper, single chunk retry, and route error boundary prevent blank-screen crashes.*
- `src/App.tsx` must contain `RouteErrorBoundary`, `RouteLoadingFallback` — *Secondary routes in `App.tsx` must stay lazily loaded inside `RouteErrorBoundary` + `Suspense`.*
- `src/components/routes/index.tsx` must contain `ROUTE_VIEWS: Record<WorkspaceRoute, RouteView>` — *One total view map is what keeps every route lazily loaded after the split: a route with no entry cannot render, and the shell never imports a screen itself.*

**Restoration Playbook if Overwritten:**
1. Keep `lazyNamedRoute`, `loadWithSingleRetry`, `RouteLoadingFallback`, and `RouteErrorBoundary` in `src/utils/lazyRoute.tsx`.
2. Keep `React.lazy` declarations and `<RouteErrorBoundary><Suspense>` wrapping secondary routes in `src/App.tsx`.

### IMP-017: On-Demand Full-Resolution Photo Hydration & Off-Thread `.ZIP`/Import Worker

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Eliminate heavy base64 photo retention and UI-thread freezes during large `.ZIP` backups and external pedigree imports on mobile devices.
- **Summary:** Keeps only lightweight thumbnails in reactive snapshot RAM, lazily hydrates full-resolution photo `dataUrl`s via a bounded LRU cache (`BoundedPhotoDataCache`) and SQLite fetchers on gallery/lightbox/pedigree-print/binder/export demand while guarding writes against wiping stored `data_url` rows, and moves `.ZIP`…
- **Tracked Files:** `src/storage/photoHydration.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/storage/__tests__/photoHydrationAndWorker.test.ts`

**Automated Invariants Checked:**
- `src/storage/photoHydration.ts` must contain `BoundedPhotoDataCache`, `stripPhotoDataUrlsFromSnapshot`, `hydrateSnapshotWithPhotoDataUrls` — *Bounded LRU cache and batch hydration helpers keep full-res base64 strings out of steady-state RAM.*
- `src/storage/webSqliteAdapter.ts` must contain `lightweightPhotos`, `loadAnimalPhotoDataUrl`, `loadAnimalPhotoDataUrlsBatch` — *SQLite adapter supports thumbnail-only snapshot loads, on-demand photo reads, and non-destructive dehydrated writes.*
- `src/storage/archiveAndImport.worker.ts` must contain `buildCompleteBackupZipArchive`, `buildPhotosOnlyZipArchive`, `parseBackupArchiveInput` — *Dedicated module worker runs heavy ZIP builds/extractions and importer parsing off the UI thread.*
- `src/storage/offThreadWorkerClient.ts` must contain `buildCompleteBackupZipOffThread`, `parseExternalImportOffThread`, `buildImporterWorkerSnapshot` — *Worker client strips base64 images before cloning snapshots and falls back gracefully when `Worker` is unavailable.*
- `src/hooks/useWorkspaceStore.ts` must contain `loadAnimalPhotoDataUrl`, `hydrateSnapshotForExport` — *Store loads lightweight snapshots, caches hydrated photos, hydrates rolling/export snapshots, and streams off-thread ZIP archives via OPFS /tmp.*
- `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` must contain `buildCompleteBackupZipToOpfsTmpOffThread` — *The off-thread ZIP builder is reached through this slice now; keep the streaming export path wired or large backups fall back to blocking serialisation.*
- `src/components/AnimalPhotoGallery.tsx` must contain `onLoadFullPhoto`, `activePhotoSrc` — *Photo gallery and lightbox fetch full-resolution images lazily while displaying thumbnails immediately.*
- `src/components/ExternalImporterPanel.tsx` must contain `parseExternalImportOffThread`, `isParsingArchive` — *External importer unpacks and parses staged archives asynchronously off-thread with request sequencing.*
- `src/hooks/workspaceStore/usePhotoCache.ts` must contain `BoundedPhotoDataCache`, `loadAnimalPhotoDataUrlWith` — *The bounded photo cache and its loaders now live in the barn-store photo slice; losing them there would silently disable on-demand full-resolution hydration.*

**Restoration Playbook if Overwritten:**
1. Keep `BoundedPhotoDataCache` and `hydrateSnapshotWithPhotoDataUrls` in `src/storage/photoHydration.ts` plus `lightweightPhotos` guards in `src/storage/webSqliteAdapter.ts`.
2. Keep `archiveAndImport.worker.ts` and `offThreadWorkerClient.ts` wired into `useBarnStore.ts`, `SettingsAndSyncScreen.tsx`, `DiagnosticsAndSupportPanel.tsx`, and `ExternalImporterPanel.tsx`.
3. Keep `onLoadFullPhoto` / `onHydrateSnapshotForExport` props wired from `App.tsx` to galleries, pedigree print modals, Binders, and backup exports.

### IMP-018: Hybrid OPFS Storage Vault, Archived Herds, Wiped-Storage Recovery & IDB Migration Guard

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Isolate temporary exports in OPFS /tmp, unify automated + manual backup vaults in OPFS /backups with IDB fallback, offload Sold/Deceased stock to OPFS /archives while preserving ancestor pedigree stubs, pause on wiped browser storage with…
- **Summary:** Adds pure TS schema v6 envelopes, SHA-256 verification, legacy migration, and .archive.zip bundling in `backupVault.ts`; manages OPFS `/tmp`, `/backups` (retention 6 monthly / 3 pre-upgrade / 8 pre-reset), `/archives`, boot orphan sweeps, QuotaExceededError recovery, idle Export Canary, prior-use sentinel, and…
- **Tracked Files:** `src/domain/backupVault.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/ArchivedHerdsModal.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/App.tsx`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/__tests__/opfsStorage.test.ts`

**Automated Invariants Checked:**
- `src/domain/backupVault.ts` must contain `CURRENT_BACKUP_SCHEMA_VERSION`, `migrateAndValidateBackupEnvelope`, `buildExportCanaryProbe`, `buildArchivedAnimalsBundle` — *Pure TypeScript OPFS vault envelopes, schema migration, canary verification, and pedigree-stub-safe archive bundling must remain intact.*
- `src/storage/opfsStorage.ts` must contain `sweepOrphanedOpfsTmpOnBoot`, `saveOpfsVaultBackup`, `saveOpfsHerdArchive`, `detectReturningUserWipedStorage`, `dumpIndexedDbDatabaseToOpfs` — *OPFS `/tmp`, `/backups`, `/archives` persistence, boot sweeps, QuotaExceededError retries, wiped detection, and IDB rescue dumps must stay wired.*
- `src/storage/webSqliteAdapter.ts` must contain `allowSeedFresh`, `detectReturningUserWipedStorage`, `markPriorUseSentinelFromSnapshot`, `pre_upgrade` — *SQLite adapter must pause sample seeding on wiped returning storage, create pre-upgrade snapshots, and update prior-use sentinels.*
- `src/hooks/useWorkspaceStore.ts` must contain `wipedRecoveryContext`, `opfsVaultBackups`, `archivedHerdBundles`, `offloadAnimalsToOpfsArchive` — *Barn store must orchestrate unified OPFS/IDB vault actions, archive offload/restore, idle canary checks, and wiped-storage recovery.*
- `src/hooks/workspaceStore/useIdleMaintenance.ts` must contain `runOpfsExportCanary`, `shouldRunExportCanary`, `saveOpfsVaultBackup` — *The idle backup and canary moved out of the store; the vault-orchestration guard follows the tokens to the module that now runs them.*
- `src/components/UnifiedBackupVaultPanel.tsx` must contain `UnifiedBackupVaultPanel`, `onRestoreOpfsBackup`, `onRestoreRollingBackup` — *Settings UI must unify OPFS vault backups and IndexedDB rolling snapshots in one clean recovery panel.*
- `src/components/ArchivedHerdsModal.tsx` must contain `ArchivedHerdsModal`, `autoOffloadRetiredToOpfs`, `onRestoreArchive` — *Archived Herds modal must support searching, downloading, deleting, and restoring offloaded Sold/Deceased bundles.*
- `src/components/WipedStorageRecoveryModal.tsx` must contain `WipedStorageRecoveryModal`, `onRestoreLatestOpfs`, `onReloadSampleData`, `onStartOverEmpty` — *Blocking wiped-storage recovery dialog must offer latest OPFS restore, local file upload, and explicit two-step Start Fresh.*
- `src/App.tsx` must contain `<WipedStorageRecoveryModal`, `store.exportCanaryWarning`, `Save to Vault` — *App shell must mount WipedStorageRecoveryModal, Export Canary alerts, and 1-click Save to Vault on backup banners.*

**Restoration Playbook if Overwritten:**
1. Keep `src/domain/backupVault.ts` pure TypeScript with schema v6 migration, SHA-256 verification, and `computePedigreeReferencedIds` stub preservation.
2. Keep `src/storage/opfsStorage.ts` managing `/tmp`, `/backups`, `/archives`, `try/finally` `.close()`, boot sweeps, canary checks, and IDB failure dumps.
3. Keep `UnifiedBackupVaultPanel.tsx`, `ArchivedHerdsModal.tsx`, `WipedStorageRecoveryModal.tsx`, `useBarnStore.ts`, and `App.tsx` connected.

### IMP-019: ES2018 Compatibility Build, Crash-Loop Circuit Breaker, Manual SW Update & Graceful Fallbacks

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Support 2018+ browsers gracefully without polyfill bloat, break reload/crash loops cleanly, defer PWA updates while editing, offer low-memory DB-only exports, and keep unavailable controls visible with explanation text.
- **Summary:** Downlevels TS/Vite build to ES2018 (2018+ devices: Chrome 68+/Safari 12+/Firefox 63+/Edge 79+) with minimal zero-bloat shims, runs an ES5 pre-flight + 3-in-60s crash-loop circuit breaker & ?emergency_reset=true hatch in index.html, switches SW updates to a manual prompt gate with controllerchange handshake and…
- **Tracked Files:** `tsconfig.json`, `vite.config.ts`, `index.html`, `public/boot/guard.js`, `src/main.tsx`, `src/utils/es2018Shims.ts`, `src/storage/pwaUpdateManager.ts`, `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/utils/webFileActions.ts`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `es2018`, `safari12`, `cssTarget`, `registerType: 'prompt'` — *Vite build must target ES2018 / Safari 12+ (2018+ browsers) with manual prompt SW activation.*
- `public/boot/guard.js` must contain `__PEDIGREE_PREFLIGHT__`, `pedigree-preflight-guard`, `__PEDIGREE_BOOT_OK__`, `emergency_reset=true`, `__PEDIGREE_RECORD_BOOT_CRASH__` — *ES5 pre-flight guard, 3-in-60s crash-loop circuit breaker, and ?emergency_reset=true recovery hatch must remain intact.*
- `src/utils/es2018Shims.ts` must contain `ensureEs2018Globals`, `allSettled`, `fromEntries` — *Zero-bloat ES2018 runtime shims prevent missing globalThis/allSettled/fromEntries crashes on 2018 browsers.*
- `src/storage/pwaUpdateManager.ts` must contain `usePwaUpdateStatus`, `controllerchange`, `applyPwaUpdateNow` — *Manual Service Worker update gate and single-reload controllerchange handshake must remain intact.*
- `src/domain/deviceCapability.ts` must contain `assessBrowserCompatibility`, `getHeavyZipExportGate` — *Pure TypeScript browser compatibility classifier and Tier 1/outdated ZIP caution gate must remain intact.*
- `src/utils/webFileActions.ts` must contain `copyTextWithFallback` — *Clipboard fallback for restricted/older browser contexts must remain available.*
- `src/components/ImportExportHubScreen.tsx` must contain `pendingHeavyZipExport`, `heavyZipGate`, `handleDownloadDatabaseOnlyBackup` — *Heavy .ZIP exports must warn Tier 1/outdated browsers and offer Database-Only .JSON fallback without photo hydration.*

**Restoration Playbook if Overwritten:**
1. Keep ES2018 target in `tsconfig.json` and `vite.config.ts` (`safari12`, `registerType: "prompt"`) plus ES5 guard, circuit breaker, and `?emergency_reset=true` in `index.html`.
2. Keep `src/utils/es2018Shims.ts` imported first in `src/main.tsx` alongside `src/storage/pwaUpdateManager.ts`.
3. Keep `assessBrowserCompatibility` and `getHeavyZipExportGate` in `src/domain/deviceCapability.ts` and hook probes in `src/storage/deviceCapabilityDetector.ts`.
4. Keep disabled-with-reason UI controls (`Share .HTM` in `PrintPreviewModal.tsx`, Storage Vault, Import/Export Hub, Settings), Database-Only `.JSON` export, table/care-log windowing, and open-dialog PWA update deferral in `App.tsx`.

### IMP-020: Mobile Background Freeze Pause/Resume, Double-Submit Guards & Async Error Toast

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Prevent mid-batch IndexedDB corruption on iOS/Android background freeze, stop rapid-tap duplicate submits while holding unsaved form notes on write failures, and surface gentle non-blocking recovery toasts for uncaught async errors.
- **Summary:** Cooperatively pauses & checkpoints active Folder Sync / idle vault tasks on mobile background freeze (`visibilityState === "hidden"`), auto-resumes clean pauses on foreground return while keeping severity/permission faults sticky, adds bounded `sessionStorage` emergency crash traces (`pedigree_emergency_trace_v1`) +…
- **Tracked Files:** `src/storage/backgroundFreezeCoordinator.ts`, `src/storage/crashLogger.ts`, `src/storage/localSyncChannels.ts`, `src/utils/useAsyncSubmitLock.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AsyncErrorToastHost.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/BreedingScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/App.tsx`, `src/utils/__tests__/asyncSubmitLock.test.ts`, `src/storage/__tests__/backgroundFreezeAndToast.test.ts`

**Automated Invariants Checked:**
- `src/storage/backgroundFreezeCoordinator.ts` must contain `BackgroundPausedError`, `notifyBackgroundTransition`, `registerPausedBackgroundJob`, `registerFreezeLifecycleListener` — *Single-source background freeze coordinator must manage cooperative pauses, auto-resume clean tasks, and hold severity tasks until acknowledged.*
- `src/storage/crashLogger.ts` must contain `EMERGENCY_SESSION_TRACE_KEY`, `emitAsyncErrorToast`, `handleUnhandledRejectionReason`, `notifyBackgroundTransition` — *Uncaught rejections and QuotaExceeded writes must fall back to bounded sessionStorage emergency traces and emit deduplicated non-blocking error toasts.*
- `src/storage/localSyncChannels.ts` must contain `withSyncIdb`, `sync_checkpoints`, `BackgroundPausedError`, `resumePersistedDirectorySyncIfGranted` — *Folder Sync must close IDB handles deterministically on abort, checkpoint progress on hide, and support foreground resume.*
- `src/utils/useAsyncSubmitLock.ts` must contain `createAsyncLockController`, `createAsyncKeyedLockController`, `useAsyncSubmitLock`, `useAsyncKeyedLock` — *Synchronous ref-based double-submit locks must gate same-frame double taps and always unlock in finally.*
- `src/hooks/useWorkspaceStore.ts` must contain `enqueueStoreMutation`, `emitAsyncErrorToast` — *Store mutations must run sequentially without interleaving outbox/SQLite writes and surface storage errors without dropping typed form inputs.*
- `src/hooks/workspaceStore/useSnapshotReload.ts` must contain `registerFreezeLifecycleListener`, `subscribeCrossTabDbCommits` — *The freeze listener moved with the snapshot reload; the pause guard follows it so a later store trim cannot delete the background-pause path.*
- `src/components/AsyncErrorToastHost.tsx` must contain `subscribeAsyncErrorToasts`, `subscribePausedBackgroundJobs`, `Tap to Resume` — *Global non-blocking toast stack must render auto-dismissing minor notices, sticky error alerts, and severity-only Tap to Resume controls.*
- `src/components/AnimalEditorModal.tsx` must contain `useAsyncSubmitLock` — *Animal editor modal Save/Delete actions must prevent rapid double-tap duplicate animals.*
- `src/components/BreedingScreen.tsx` must contain `breedingSubmitLock`, `outcomeSubmitLock` — *Breeding Log and Outcome forms must block rapid double-submits and hold entered fields on storage error.*
- `src/components/HerdScreen.tsx` must contain `careLogSubmitLock`, `inlineAnimalLock` — *Care log form and inline quick animal actions must prevent duplicate writes cleanly.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `taskSubmitLock`, `taskToggleLock` — *Species hub chore/cage/show forms and silent per-row chore toggles must prevent rapid double-tap races.*

**Restoration Playbook if Overwritten:**
1. Restore `src/storage/backgroundFreezeCoordinator.ts` and hook `notifyBackgroundTransition` inside `src/storage/crashLogger.ts`.
2. Preserve `writeEmergencySessionTraceSync`, `emitAsyncErrorToast`, and `handleUnhandledRejectionReason` in `src/storage/crashLogger.ts` and mount `<AsyncErrorToastHost />` in `src/App.tsx`.
3. Keep `withSyncIdb`, `sync_checkpoints` (IDB v3), `BackgroundPausedError`, and `resumePersistedDirectorySyncIfGranted` in `src/storage/localSyncChannels.ts` wired into `SettingsAndSyncScreen.tsx`.
4. Keep `enqueueStoreMutation` + boolean/id Promise returns in `src/hooks/useBarnStore.ts` and `useAsyncSubmitLock` / `useAsyncKeyedLock` guards in `App.tsx`, `AnimalEditorModal.tsx`, `BreedingScreen.tsx`, `HerdScreen.tsx`, `SpeciesDashboardScreen.tsx`, `SpeciesEditorModal.tsx`, `SettingsAndSyncScreen.tsx`, and `DiagnosticsAndSupportPanel.tsx`.

### IMP-021: ARIA Combobox Navigation, Reports/Settings Shortcuts, Focus Polish & rAF Observer Optimization

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Restore and strengthen keyboard shortcuts, tab stops, ARIA combobox navigation, and focus indicators while cleaning up minor export and DOM observer inefficiencies.
- **Summary:** Adds full WAI-ARIA keyboard navigation (`stepEnabledComboboxIndex`, `aria-activedescendant`, `ArrowDown`/`ArrowUp`/`Home`/`End`/`Enter`/`Escape`, `scrollIntoView`, and blur boundary closing) across `CarrierTraitCombobox`, `SearchableParentPicker`, and `ExternalImporterPanel`;…
- **Tracked Files:** `src/utils/comboboxNav.ts`, `src/utils/__tests__/comboboxNav.test.ts`, `src/components/CarrierTraitCombobox.tsx`, `src/components/SearchableParentPicker.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/App.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesMemoScreen.tsx`, `src/domain/syncAndExports.ts`

**Automated Invariants Checked:**
- `src/utils/comboboxNav.ts` must contain `clampComboboxIndex`, `stepEnabledComboboxIndex` — *Pure combobox index-stepping helper powers keyboard traversal across all custom listboxes.*
- `src/components/CarrierTraitCombobox.tsx` must contain `aria-activedescendant`, `stepEnabledComboboxIndex` — *Carrier trait combobox must expose aria-activedescendant and full keyboard navigation.*
- `src/components/SearchableParentPicker.tsx` must contain `aria-activedescendant`, `stepEnabledComboboxIndex` — *Searchable parent picker must expose aria-activedescendant and full keyboard navigation.*
- `src/components/ExternalImporterPanel.tsx` must contain `aria-activedescendant`, `stepEnabledComboboxIndex`, `speciesOptionRefs` — *Default species combobox must support keyboard traversal and close on focus blur.*
- `src/App.tsx` must contain `subscribeOpenDialogCount`, `o: { route: ROUTES.reports, label: 'Reports' }`, `i: { route: ROUTES.importExport, label: 'Import / Export Hub' }`, `s: { route: ROUTES.settings, label: 'Settings' }`, `e.isComposing` — *Root shell tracks open dialogs via subscribeOpenDialogCount (superseding rAF MutationObserver in IMP-052) and guards O/I/S/H/D/R/B/P/? shortcuts cleanly.*
- `src/domain/syncAndExports/thermalCageCard.ts` must contain `includeCleared: true`, `includeLineage: true` — *PDF snapshot DTO exports must include cleared and ancestral lineage carrier disclosures.*

**Restoration Playbook if Overwritten:**
1. Keep `src/utils/comboboxNav.ts` wired into `CarrierTraitCombobox.tsx`, `SearchableParentPicker.tsx`, and `ExternalImporterPanel.tsx` with `aria-activedescendant` and `onBlur`.
2. Keep `subscribeOpenDialogCount` dialog tracking, IME/widget guards, and `O`/`S` shortcuts in `src/App.tsx` synced with `SettingsAndSyncScreen.tsx`.
3. Preserve `focus-visible` outlines (`HomeSpeciesScreen.tsx`, `PedigreeScreen.tsx`, `AnimalPhotoGallery.tsx`), `WeightTrendSvg` ARIA labels (`HerdScreen.tsx`), `aria-pressed` (`SpeciesMemoScreen.tsx`), and `buildPdfReadyBarnSnapshot` carrier options (`syncAndExports.ts`).

### IMP-022: Virtualized Pedigree Branch Loading, PWA Update Governor, Offline Probe & Upgrade Gate

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Keep pedigree SVG/DOM light on mobile devices, prevent unwanted or revoked app-shell reloads during active barn sessions, separate app offline holding from device Airplane Mode, and require verified backups on multi-version schema jumps.
- **Summary:** Bounds collapsed 4–6 generation pedigree chart DOM to Gen 0–3 (15 slots max) via lazy per-branch Gen 4+ expansion (`buildPedigreeBranchViewport`) while preserving full-depth `.HTM`/Binder printouts;…
- **Tracked Files:** `src/domain/pedigreeCalculator.ts`, `src/domain/upgradeGate.ts`, `src/domain/backupVault.ts`, `src/components/PedigreeScreen.tsx`, `src/storage/pwaUpdateManager.ts`, `src/storage/storageProtection.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `public/version.json`, `public/status.json`, `vite.config.ts`, `src/domain/__tests__/upgradeGate.test.ts`, `src/domain/__tests__/pedigreeCalculator.test.ts`, `src/storage/__tests__/es2018AndPwaUpdate.test.ts`

**Automated Invariants Checked:**
- `src/domain/pedigreeCalculator.ts` must contain `buildPedigreeBranchViewport`, `getGen3BranchesWithKnownAncestors` — *Pure branch viewport helper keeps initial 4–6 gen DOM compact while preserving full-depth export slots.*
- `src/components/PedigreeScreen.tsx` must contain `expandedGen3Branches`, `buildPedigreeBranchViewport` — *Interactive pedigree chart must lazy-expand Gen 4+ branches on demand without losing focus or keyboard access.*
- `src/domain/upgradeGate.ts` must contain `evaluateUpgradeGate`, `parseVersionManifestJson`, `parseStatusManifestJson` — *Pure pre-flight Upgrade Gate evaluates revoked builds, paused updates, Safe-Harbor schema floors, and schemaDelta>=2 backup gates.*
- `src/domain/backupVault.ts` must contain `buildVerifiedPreUpgradeJsonBackup`, `verifyPreUpgradeJsonBackup` — *Pre-upgrade safety backups must emit _schemaVersion-stamped envelopes and verify SHA-256 round-trip integrity.*
- `src/storage/pwaUpdateManager.ts` must contain `pedigree_pwa_update_policy_v1`, `fetchUpgradeGateDecision` — *PWA updater enforces persisted auto/notify/pinned policies and uncached Upgrade Gate checks before posting SKIP_WAITING.*
- `src/storage/storageProtection.ts` must contain `pedigree_manual_offline_v1`, `probeNetworkConnectivity` — *Connectivity governor combines Manual App Offline Mode with a timed AbortController captive-portal probe.*
- `public/version.json` must contain `minDirectUpgradeSchema` — *Release version manifest must expose current appVersion, schemaVersion, and minDirectUpgradeSchema floor.*
- `public/status.json` must contain `revokedVersions` — *Remote killswitch manifest must expose allowUpdates and revokedVersions lists.*
- `src/sw.ts` must contain `NAVIGATION_DENYLIST = [/^\/api\//, /\/version\.json$/, /\/status\.json$/]` — *Service worker navigation fallback must never intercept or precache uncached version.json / status.json manifests on root or subpaths.*

**Restoration Playbook if Overwritten:**
1. Keep `buildPedigreeBranchViewport`, `getGen3BranchIndex`, and `getGen3BranchesWithKnownAncestors` in `src/domain/pedigreeCalculator.ts` wired into `PedigreeScreen.tsx`.
2. Preserve `src/domain/upgradeGate.ts`, `buildVerifiedPreUpgradeJsonBackup` / `verifyPreUpgradeJsonBackup` in `src/domain/backupVault.ts`, and uncached `public/version.json` & `public/status.json` with `no-store` middleware + the navigation-fallback denylist in `src/sw.ts`.
3. Keep `PwaUpdatePolicy` (`auto` / `notify` / `pinned`) + `fetchUpgradeGateDecision` in `src/storage/pwaUpdateManager.ts`, `setManualOfflineMode` + `probeNetworkConnectivity` in `src/storage/storageProtection.ts`, and UI controls in `App.tsx`, `useBarnStore.ts`, and `SettingsAndSyncScreen.tsx`.

### IMP-023: Storage Pruning, Pre-Restore Archive Inspector, Clock-Skew Compensation, Monotonic _rev & Encrypted Backups

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Prevent runaway photo quota growth, inspect backups for species/conflicts before committing restores, protect multi-device sync order against wrong or rewound clocks, avoid duplicate Google Calendar events, and offer opt-in passphrase…
- **Summary:** Adds a Diagnostics Photo Storage & Orphan Attachment Pruner (`photoMaintenance.ts`, `reoptimizeAnimalPhotoRecord`), an off-thread Pre-Restore Archive Inspector dry-run for `.ZIP`/`.JSON`/`.SQLITE` (`archiveInspector.ts`, `inspectRawSqliteBytes`), persistent HTTP `Date` clock-skew compensation…
- **Tracked Files:** `src/domain/photoMaintenance.ts`, `src/domain/archiveInspector.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncOutbox.ts`, `src/domain/calendarExport.ts`, `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/storage/passphraseCrypto.ts`, `src/storage/storageProtection.ts`, `src/storage/localSyncChannels.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/webSqliteAdapter.ts`, `src/utils/googleCalendarClient.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/stageBResilience.test.ts`, `src/storage/__tests__/passphraseAndClockSkew.test.ts`

**Automated Invariants Checked:**
- `src/domain/photoMaintenance.ts` must contain `analyzePhotoStorageFootprintPure`, `removeOrphanPhotosFromSnapshotPure`, `pruneFullResPayloadsFromSnapshotPure` — *Pure photo storage footprint analyzer, orphan cleaner, and thumbnail compactor must stay DOM-free.*
- `src/domain/archiveInspector.ts` must contain `inspectSnapshotBeforeRestorePure`, `inspectParsedArchiveBeforeRestorePure` — *Dry-run pre-restore inspector summarizes species, conflicts, and replace/merge impact before DB writes.*
- `src/domain/encryptedExport.ts` must contain `ENCRYPTED_ENVELOPE_FORMAT`, `wrapEncryptedZipContainer`, `tryExtractEncryptedEnvelopeFromZip` — *Pure encrypted envelope framing and ZIP wrapper/extractor must remain intact.*
- `src/storage/passphraseCrypto.ts` must contain `encryptBytesWithPassphrase`, `decryptBytesWithPassphrase` — *Client-side PBKDF2-SHA256 + AES-256-GCM encryption runs strictly with memory-only passphrases.*
- `src/storage/storageProtection.ts` must contain `recordServerDateHeaderSkew`, `getAdjustedNowIsoUtc`, `clockDriftWarning` — *Server Date skew capture compensates timestamps and flags drift >= 5 minutes cleanly.*
- `src/domain/syncOutbox.ts` must contain `compareSameEntitySyncOperations`, `bumpRecordRevision` — *Monotonic record_rev ensures newer same-entity edits win even when a device clock rewinds.*
- `src/domain/calendarExport.ts` must contain `buildDeterministicGoogleCalendarEventId` — *Deterministic [a-v0-9] Google Calendar IDs prevent duplicate calendar events on retry/sync.*
- `src/utils/googleCalendarClient.ts` must contain `res.status === 409` — *Google Calendar push must update existing events via PUT when deterministic ID returns HTTP 409.*
- `src/components/ImportExportHubScreen.tsx` must contain `pendingRestoreInspection`, `encryptBackupExport` — *Import/Export Hub must require Pre-Restore Inspector confirmation and expose opt-in backup/sync encryption.*
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `onAnalyzePhotoFootprint`, `onPruneOrphanPhotos` — *Diagnostics exposes Photo Storage & Orphan Attachment Pruner actions safely.*
- `src/App.tsx` must contain `connectivity.clockDriftWarning` — *Root shell renders non-blocking Clock Drift Nudge Banner when drift reaches threshold.*

**Restoration Playbook if Overwritten:**
1. Keep pure modules `src/domain/photoMaintenance.ts`, `src/domain/archiveInspector.ts`, `src/domain/encryptedExport.ts`, `_rev` logic in `src/domain/syncOutbox.ts`, and `buildDeterministicGoogleCalendarEventId` in `src/domain/calendarExport.ts`.
2. Keep `src/storage/passphraseCrypto.ts`, clock-skew compensation in `src/storage/storageProtection.ts`, encrypted delta/directory sync in `src/storage/localSyncChannels.ts`, off-thread inspection in `src/storage/offThreadWorkerClient.ts`, and `inspectRawSqliteBytes` in `src/storage/webSqliteAdapter.ts`.
3. Keep Stage B store handlers in `src/hooks/useBarnStore.ts`, `409` PUT retry in `src/utils/googleCalendarClient.ts`, and UI mounts in `DiagnosticsAndSupportPanel.tsx`, `ImportExportHubScreen.tsx`, and `App.tsx`.

### IMP-024: Active Medication Withdrawal Countdown & Livestock Safety Alerts

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Home & Alerts (`alerts-home`)
- **Origin:** Session Improvement
- **User Goal:** Surface active care-log withdrawal periods on Herd cards and Home alerts and trigger soft confirmation warnings before marking an animal under active withdrawal for sale, meat/cull processing, or show exhibition.
- **Summary:** Surfaces active CareLog medication withdrawal periods (`withdrawalClearDateIso` / `dateIso + withdrawalDays`, cleared on the clear date itself) via an O(L) withdrawal map across Home species cards (session-closable), Herd roster rows, single-animal profiles, and Withdrawal filter/sort controls, and triggers…
- **Tracked Files:** `src/domain/alerts.ts`, `src/domain/__tests__/alerts.test.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/alerts.ts` must contain `buildWithdrawalByAnimalMap`, `evaluateSpeciesActiveWithdrawalsAlert`, `evaluateWithdrawalDispositionWarning`, `evaluateShowWithdrawalConflicts` — *Pure withdrawal countdown evaluator and safety conflict helpers must remain intact and DOM-free.*
- `src/components/HomeSpeciesScreen.tsx` must contain `evaluateSpeciesActiveWithdrawalsAlert`, `onDismissWithdrawalAlert` — *Home species cards must surface closable session-scoped withdrawal safety alerts.*
- `src/components/HerdScreen.tsx` must contain `buildWithdrawalByAnimalMap`, `withdrawal_soonest`, `Withdrawal (` — *HerdScreen must display active withdrawal countdowns, filter tab, sort, and profile alert banner.*
- `src/components/AnimalEditorModal.tsx` must contain `evaluateWithdrawalDispositionWarning`, `pendingWithdrawalWarning` — *AnimalEditorModal must require soft confirmation before saving Sold or Flagged-for-Cull stock under active withdrawal.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `evaluateShowWithdrawalConflicts`, `pendingShowWithdrawalWarning` — *Show entry form must warn when selected animals have medication withdrawals overlapping eventDateIso.*
- `src/App.tsx` must contain `dismissedWithdrawalSpecies`, `requestedHerdWithdrawalNonce` — *Root shell tracks session-scoped Home withdrawal dismissal and Herd filter navigation.*

**Restoration Playbook if Overwritten:**
1. Keep pure withdrawal functions (`buildWithdrawalByAnimalMap`, `evaluateAnimalActiveWithdrawal`, `evaluateSpeciesActiveWithdrawalsAlert`, `evaluateWithdrawalDispositionWarning`, `evaluateShowWithdrawalConflicts`) in `src/domain/alerts.ts`.
2. Keep session-scoped `dismissedWithdrawalSpecies` in `src/App.tsx` wired to `HomeSpeciesScreen.tsx` and `HerdScreen.tsx`.
3. Keep Herd withdrawal filter/sort/countdown badges in `HerdScreen.tsx` passing `animalCareLogs` into `AnimalEditorModal.tsx`, and keep show-date overlap checks in `SpeciesDashboardScreen.tsx`.

### IMP-025: Sync Outbox Alignment, Metadata-Only Photo Sync & Reset State Cleanup

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Align Folder/Delta Sync outbox mutations for photo actions and cross-species migrations while guaranteeing stale P2P sync queues, conflict logs, and backup reminders never leak across factory resets or full Replace restores.
- **Summary:** Queues metadata-only photo operations (stripping image blobs so large photos travel exclusively via .ZIP backups) and full cross-species migration snapshot diffs with bumped `_rev` counters into the delta outbox, hydrates missing blobs onto metadata-only photo placeholders during .ZIP/.JSON merges without clobbering…
- **Tracked Files:** `src/domain/syncOutbox.ts`, `src/domain/speciesMigration.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/HerdScreen.tsx`, `src/domain/__tests__/stageBResilience.test.ts`, `src/storage/__tests__/crossTabLockAndReload.test.ts`

**Automated Invariants Checked:**
- `src/domain/syncOutbox.ts` must contain `stripPhotoBlobsForSync`, `diffSnapshotsToSyncOperations` — *Sync outbox must strip binary blobs on photo creates and support snapshot diffing for bulk migrations.*
- `src/domain/speciesMigration.ts` must contain `bumpRecordRevision` — *Cross-species migration must advance `_rev` counters on every migrated or created record.*
- `src/domain/backupArchive.ts` must contain `existingHasBlob`, `incHasBlob` — *Photos-Only ZIP merge must hydrate blobs onto metadata-only photo placeholders without overwriting newer metadata.*
- `src/domain/syncAndExports.ts` must contain `mergeAnimalPhotosWithBlobPreservation` — *Barn snapshot merges must rehydrate blobs onto metadata-only photos without losing existing local blobs.*
- `src/hooks/useWorkspaceStore.ts` must contain `clearLocalSyncAndBackupReminderState`, `clearAllSyncStateInIdb`, `stripPhotoBlobsForSync` — *Store must clear sync/backup-reminder state on resets/replaces and enqueue metadata-only photo & migration outbox ops.*
- `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` must contain `diffSnapshotsToSyncOperations` — *Migration must emit its snapshot-level outbox delta through `diffSnapshotsToSyncOperations`.*
- `src/components/AnimalPhotoGallery.tsx` must contain `p.thumbnailDataUrl || p.dataUrl` — *Photo gallery must avoid rendering broken <img src=""> tags for metadata-only synced photo placeholders.*

**Restoration Playbook if Overwritten:**
1. Keep `stripPhotoBlobsForSync`, `diffSnapshotsToSyncOperations`, and metadata-only `photo` `__create__` handling in `src/domain/syncOutbox.ts`.
2. Keep `bumpRecordRevision` calls in `src/domain/speciesMigration.ts` and blob-preserving merge helpers in `src/domain/backupArchive.ts` and `src/domain/syncAndExports.ts`.
3. Keep `clearLocalSyncAndBackupReminderState` wired across resets and Replace restores plus metadata-only photo/migration outbox emissions in `src/hooks/useBarnStore.ts`, and keep empty-src placeholders in `AnimalPhotoGallery.tsx` and `HerdScreen.tsx`.

### IMP-026: Clock-Skew Consistency & Archive Export Double-Tap Locks

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Enforce clock-skew compensation consistently across upgrade checks and Settings timestamps while eliminating the <16ms double-tap race on heavy archive and backup exports.
- **Summary:** Aligns upgrade-gate HTTP Date skew capture (`recordServerDateHeaderSkew`), core `nowEpochMs()` fallback defaults, and Settings folder/background pause timestamps (`getAdjustedNowMs()`) when device clocks drift, and guards all 4 backup/archive exports (`handleDownloadTimestampedFullBackup`,…
- **Tracked Files:** `src/domain/upgradeGate.ts`, `src/storage/pwaUpdateManager.ts`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/storage/__tests__/passphraseAndClockSkew.test.ts`

**Automated Invariants Checked:**
- `src/domain/upgradeGate.ts` must contain `nowEpochMs`, `computeHttpDateClockSkewMs` — *Upgrade-gate HTTP Date skew calculation must default to clock-skew-aware nowEpochMs().*
- `src/storage/pwaUpdateManager.ts` must contain `recordServerDateHeaderSkew`, `getAdjustedNowIsoUtc` — *Version/status manifest checks must propagate HTTP Date skew and record adjusted timestamps.*
- `src/components/ImportExportHubScreen.tsx` must contain `archiveExportLock`, `getAdjustedNowMs`, `archiveExportLock.runLocked` — *Archive/backup exports must lock synchronously against double-tap and record skew-adjusted pause timestamps.*

**Restoration Playbook if Overwritten:**
1. Keep `nowEpochMs` default inside `computeHttpDateClockSkewMs` in `src/domain/upgradeGate.ts`.
2. Keep `recordServerDateHeaderSkew` and `getAdjustedNowIsoUtc` in `src/storage/pwaUpdateManager.ts`.
3. Keep `archiveExportLock = useAsyncSubmitLock()` wrapping all 4 export handlers in `src/components/ImportExportHubScreen.tsx`, plus `getAdjustedNowMs()` for `pausedAtMs`.

### IMP-027: True Lazy 2–3 Gen SQLite/OPFS Pedigree Fetching & ES2018 Windowed List Virtualization

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Reduce mobile RAM and DOM overhead by fetching Gen 4+ / archived pedigree ancestors lazily from SQLite/OPFS and virtualizing large Breeding, Herd, and Reports lists.
- **Summary:** Keeps initial interactive pedigree charts bounded to Gen 0–3 while probing and lazily fetching Gen 4+ and OPFS `/archives` offloaded ancestors on branch expand or pre-print hydration via cycle-safe SQLite BFS (`queryPedigreeNeighborhood`, `queryPedigreeBranchAncestorsExist`) and a 256-entry LRU ancestor cache…
- **Tracked Files:** `src/utils/useVirtualWindow.ts`, `src/utils/__tests__/virtualWindow.test.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/pedigreeLazyFetch.test.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/__tests__/pedigreeCalculator.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/ReportsScreen.tsx`

**Automated Invariants Checked:**
- `src/utils/useVirtualWindow.ts` must contain `computeVirtualWindow`, `useVirtualWindow`, `ResizeObserver` — *Zero-dependency ES2018 scroll virtualizer must remain intact with guarded ResizeObserver cleanup.*
- `src/storage/webSqliteAdapter.ts` must contain `queryPedigreeNeighborhood`, `queryPedigreeBranchAncestorsExist`, `mapAnimalRow` — *SQLite adapter must provide cycle-safe bounded BFS pedigree queries and lightweight branch-existence probes.*
- `src/hooks/useWorkspaceStore.ts` must contain `loadPedigreeNeighborhood`, `checkPedigreeBranchesHaveAncestors`, `pedigreeAncestorCacheRef` — *Barn store must cache lazily fetched SQLite/OPFS pedigree ancestors in a bounded LRU map.*
- `src/domain/pedigreeCalculator.ts` must contain `hasKnownAncestors`, `externalKnownBranches` — *Branch summaries must surface externally detected Gen 4+ ancestors before full depth is loaded in RAM.*
- `src/components/PedigreeScreen.tsx` must contain `gen0To3BaseMap`, `fetchAndMergeBranchAncestors`, `handleOpenPrintModal` — *Pedigree screen must scope initial tree to Gen 0–3 and hydrate Gen 4+ on branch expand or print.*
- `src/components/BreedingScreen.tsx` must contain `useVirtualWindow`, `breedingVirtual`, `ledgerStatusFilter` — *Breeding & litter ledger must filter and virtualize large pairing histories cleanly.*
- `src/components/HerdScreen.tsx` must contain `useVirtualWindow`, `herdVirtual`, `HERD_PAGE_SIZE` — *Herd roster list must virtualize rows via useVirtualWindow with HERD_PAGE_SIZE pre-layout fallback.*
- `src/components/ReportsScreen.tsx` must contain `useVirtualWindow`, `reportVirtual`, `windowedRows` — *Reports table must virtualize displayed rows while exporting full filtered sets to CSV and Print.*

**Restoration Playbook if Overwritten:**
1. Keep `src/utils/useVirtualWindow.ts` and `queryPedigreeNeighborhood` / `queryPedigreeBranchAncestorsExist` in `src/storage/webSqliteAdapter.ts`.
2. Keep `loadPedigreeNeighborhood`, `checkPedigreeBranchesHaveAncestors`, and `pedigreeAncestorCacheRef` in `src/hooks/useBarnStore.ts` wired through `src/App.tsx` to `src/components/PedigreeScreen.tsx`.
3. Keep `useVirtualWindow` integration in `BreedingScreen.tsx`, `HerdScreen.tsx`, and `ReportsScreen.tsx`.

### IMP-028: Cage / Pen Capacity Warnings & Quick Occupant Assignment

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Compare current animal occupants against CageLocation.capacity (e.g., 3/2 over capacity), allow one-click occupant assignment from housing cards, and warn before exceeding capacity.
- **Summary:** Compares active, junior, and unarchived/non-offloaded retired occupants per species against `CageLocation.capacity` via pure single-pass evaluators (`evaluateCageOccupancy`, `evaluateSpeciesCagesOccupancy`, `evaluateCageAssignmentCapacityWarning`), surfaces over-capacity welfare alerts on `HomeSpeciesScreen` and…
- **Tracked Files:** `src/domain/alerts.ts`, `src/domain/binder.ts`, `src/domain/__tests__/alerts.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/HomeSpeciesScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/alerts.ts` must contain `isCageOccupyingAnimal`, `evaluateCageOccupancy`, `evaluateSpeciesCagesOccupancy`, `evaluateCageAssignmentCapacityWarning` — *Pure occupancy counting and capacity warning evaluation must remain in pure TS core with species isolation.*
- `src/hooks/useWorkspaceStore.ts` must contain `assignAnimalToCage` — *Store must expose queued FIFO assignAnimalToCage mutation updating _rev and syncOutbox.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `cagesOccupancySummary`, `handleQuickAssignSelect`, `pendingCageAssignConfirm`, `onAssignAnimalToCage` — *Cages & Pens cards must show occupancy ratios, quick occupant assignment/unassignment, inline edit, and over-capacity alerts.*
- `src/components/AnimalEditorModal.tsx` must contain `liveCageCapacityWarning`, `pendingCapacityWarning`, `checkCapacityThenSave` — *Animal editor must display live cage occupancy feedback and soft confirmation before saving an over-capacity assignment.*
- `src/components/HomeSpeciesScreen.tsx` must contain `evaluateSpeciesCagesOccupancy`, `shouldShowOverCapacityAlert` — *Home species cards must surface an actionable alert when any species cage exceeds capacity.*
- `src/domain/binderSections.ts` must contain `(over capacity)` — *Printable Binder cage table must show occupancy/capacity ratios and over-capacity markers.*

**Restoration Playbook if Overwritten:**
1. Keep pure cage occupancy & assignment warning evaluators in `src/domain/alerts.ts` and tests in `src/domain/__tests__/alerts.test.ts`.
2. Keep `assignAnimalToCage` in `src/hooks/useBarnStore.ts` passed to `<SpeciesDashboardScreen onAssignAnimalToCage={store.assignAnimalToCage} />` in `src/App.tsx`.
3. Keep live ratio displays, over-capacity alerts, quick assign/unassign, and soft capacity confirmations in `SpeciesDashboardScreen.tsx`, `AnimalEditorModal.tsx`, `HomeSpeciesScreen.tsx`, and `binder.ts`.

### IMP-029: Breeding Lab & Master Task List Refinements (Post-Birth Recalculation, Quick Checkoffs & Breed Overrides)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Recalculate post-birth tasks to the actual birth date when births arrive early or late, support one-click Palpation/Birth Check checkoffs with automatic Missed task cleanup, and allow optional per-breed gestation/weaning/milestone…
- **Summary:** Adds BreedScheduleOverride support (with case-insensitive dam-first, sire-fallback resolution via resolveEffectiveSpeciesProfileForBreeding and SQLite/sync/JSON preservation), adds pure post-birth task evaluation & recalculation (evaluateStalePostBirthTasksForBreeding, recalculatePostBirthTasksForBreeding) plus…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/taskMaster.ts`, `src/domain/__tests__/taskMaster.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/BreedingScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `BreedScheduleOverride`, `normalizeBreedScheduleOverrides`, `breedOverrides` — *SpeciesProfile must carry optional BreedScheduleOverride entries normalized deterministically in pure TypeScript.*
- `src/domain/taskMaster.ts` must contain `resolveEffectiveSpeciesProfileForBreeding`, `recalculatePostBirthTasksForBreeding`, `getPendingBreedingCleanupTasks`, `isPalpationTask`, `isBirthCheckTask` — *Breed override resolution, AFTER_BIRTH task date recalculation, and Missed breeding task cleanup helpers must remain pure and reusable.*
- `src/storage/webSqliteAdapter.ts` must contain `breed_overrides_json` — *SQLite schema and migrations must persist species breedOverrides across reloads.*
- `src/hooks/useWorkspaceStore.ts` must contain `recalculateBreedingPostBirthTasks`, `completeBreedingTaskWithOutcome` — *Store must expose queued FIFO mutations for post-birth task recalculation and one-click breeding task outcome checkoffs with cleanup.*
- `src/components/SpeciesEditorModal.tsx` must contain `Per-Breed Schedule Overrides`, `handleSaveBreedOverride` — *Species Editor must allow configuring optional per-breed gestation, weaning, rebreed, maturity, and milestone day overrides.*
- `src/components/BreedingScreen.tsx` must contain `onRecalculatePostBirthTasks`, `outcomeStalePostBirth`, `outcomeMissedCleanupCount` — *Breeding Lab must resolve breed overrides in previews, offer one-tap post-birth chore shifting, and surface automatic Missed cleanup notice.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `completeBreedingTaskWithOutcome`, `isPalpationTask`, `isBirthCheckTask` — *Species Hub task list must support one-click Palpation & Birth Check checkoffs and inline post-birth chore shifting on active pairings.*

**Restoration Playbook if Overwritten:**
1. Keep BreedScheduleOverride & normalizeBreedScheduleOverrides in `src/domain/models.ts` and pure helpers in `src/domain/taskMaster.ts` with tests in `src/domain/__tests__/taskMaster.test.ts`.
2. Keep `breed_overrides_json` persisted in `src/storage/webSqliteAdapter.ts` and normalized in `src/domain/syncAndExports.ts` and `src/domain/syncOutbox.ts`.
3. Keep `recalculateBreedingPostBirthTasks` and `completeBreedingTaskWithOutcome` in `src/hooks/useBarnStore.ts` wired through `src/App.tsx` to `SpeciesDashboardScreen.tsx`, `BreedingScreen.tsx`, and `SpeciesEditorModal.tsx`.

### IMP-030: Consolidated Import/Export Hub & Extensible Non-Native Exporter Registry

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Consolidate all backup, native restore, multi-worker sync, external importer, and non-native exporter tools into a clean 3-section Import/Export Hub page integrated into navigation and Settings.
- **Summary:** Adds a pure TypeScript extensible non-native exporter registry (`exporterTypes.ts`, `registry.ts`) supporting `.CSV`, Evans `.HTM`, Printable Binder `.HTM`, Normalized Report DTO `.JSON`, and `.ICS` calendar tasks plus future external schema slots;…
- **Tracked Files:** `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/exportersRegistry.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/exporters/exporterTypes.ts` must contain `ExternalExporterDescriptor`, `ExportedArtifactPayload` — *Pure TypeScript exporter interface contracts must remain DOM-free for cross-platform reuse.*
- `src/domain/exporters/registry.ts` must contain `BUILTIN_NON_NATIVE_EXPORTERS`, `PLANNED_EXTERNAL_SCHEMA_TARGETS`, `buildExporterCatalog`, `runExternalExporter` — *Non-native exporter catalog must keep built-in formats and extensible registry hooks intact.*
- `src/components/ImportExportHubScreen.tsx` must contain `ImportExportHubScreen`, `ExternalImporterPanel`, `UnifiedBackupVaultPanel`, `BUILTIN_NON_NATIVE_EXPORTERS` — *Hub screen must organize System Backup, Native & External Imports, and Exporters cleanly.*
- `src/hooks/workspaceStore/workspaceRoutes.ts` must contain `| 'importExport'` — *The route union moved to a leaf module; the import/export route token must travel with it so the hub stays reachable.*
- `src/App.tsx` must contain `ImportExportHubScreen`, `openImportExportHub` — *Root shell must route, lazy-load, and link banners/shortcuts cleanly to ImportExportHubScreen.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `onOpenImportExportHub` — *Settings must link cleanly into all sections of the Import/Export Hub without duplicating forms.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, and `src/domain/__tests__/exportersRegistry.test.ts`.
2. Restore `src/components/ImportExportHubScreen.tsx` and keep `importExport` inside `WorkspaceRoute` in `src/hooks/useBarnStore.ts`.
3. Keep `ImportExportHubScreen` routing, `I` shortcut, navigation buttons, and Settings/Home/Species Hub links wired across `App.tsx`, `SettingsAndSyncScreen.tsx`, `SpeciesDashboardScreen.tsx`, and `HomeSpeciesScreen.tsx`.

### IMP-031: Interactive CSV Column Mapper, Starter Template & Unlinked Parent Preview

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Provide a one-click Starter CSV Template download, interactive column-mapping preview for spreadsheets, and pre-import highlighting for unresolved Sire/Dam links on non-HerdBoss CSV imports.
- **Summary:** Adds pure TS Starter CSV Template generation (`csvStarterTemplate.ts`), unified column alias & override resolution (`csvColumnMapper.ts`), two-pass out-of-order CSV parent linking with unresolved Sire/Dam pre-import tracking in `universalPedigreeImporter.ts`, and interactive UI controls in `ExternalImporterPanel.tsx`.
- **Tracked Files:** `src/domain/importers/importerTypes.ts`, `src/domain/importers/csvStarterTemplate.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/components/ExternalImporterPanel.tsx`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`

**Automated Invariants Checked:**
- `src/domain/importers/csvStarterTemplate.ts` must contain `buildStarterCsvTemplate`, `STARTER_CSV_TEMPLATE_HEADERS` — *Pure TS starter CSV template generator must remain DOM-free with standard pedigree headers.*
- `src/domain/importers/csvColumnMapper.ts` must contain `CSV_TARGET_FIELD_OPTIONS`, `resolveCsvColumnAssignments`, `makeCsvColumnOverrideKey` — *Pure TS column mapper must resolve aliases, sample cells, and user overrides cleanly.*
- `src/domain/importers/universalPedigreeImporter.ts` must contain `resolveCsvColumnAssignments`, `unresolvedParentLinks`, `csvTables` — *Universal importer must perform two-pass parent resolution and surface column mapping & unresolved Sire/Dam links.*
- `src/components/ExternalImporterPanel.tsx` must contain `Download Starter CSV Template`, `handleCsvColumnSelectionChange`, `unresolvedParentLinks` — *External importer UI must expose template download, interactive column mapping, and unresolved parent link warnings.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/importers/csvStarterTemplate.ts` and `src/domain/importers/csvColumnMapper.ts` and keep `CsvTableMappingSummary`/`UnresolvedParentLink` in `src/domain/importers/importerTypes.ts`.
2. Keep two-pass CSV resolution and `csvColumnMapping`/`unresolvedParentLinks` wiring in `src/domain/importers/universalPedigreeImporter.ts`.
3. Keep the Starter CSV Template download button, column-mapping region, and unresolved Sire/Dam highlight card in `src/components/ExternalImporterPanel.tsx`.

### IMP-032: Low-RAM Export Streaming & Full OPFS /tmp Staging

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Route all printable/shareable exports (including <512 KB .HTM pedigrees and cage cards) through OPFS /tmp with immediate post-use cleanup, and stream large .ZIP and .JSON backup chunks incrementally into OPFS /tmp without materializing…
- **Summary:** Adds worker-safe `opfsTempStream.ts` (`writeTempOpfsFileStreamed`) and chunked `writeTempOpfsFile`; stages all `downloadTextFile`, `downloadBinaryFile`, `shareTextFileOrDownload`, and `shareBinaryFileOrDownload` exports through OPFS `/tmp` with immediate cleanup in `webFileActions.ts`;…
- **Tracked Files:** `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupArchive.ts`, `src/utils/webFileActions.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/storage/__tests__/opfsStorage.test.ts`, `src/storage/__tests__/photoHydrationAndWorker.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`

**Automated Invariants Checked:**
- `src/storage/opfsTempStream.ts` must contain `writeTempOpfsFileStreamed`, `writeTempOpfsFile`, `purgeOpfsTmp`, `readTempOpfsFileAsBlob` — *Worker-safe OPFS /tmp chunk streamer must remain free of React/DOM imports and close writables in try/finally.*
- `src/domain/syncAndExports.ts` must contain `generateWorkspaceBackupJsonChunks` — *Pure TypeScript backup JSON chunk generator prevents allocating monolithic strings for photo-heavy backups.*
- `src/domain/backupArchive.ts` must contain `streamCompleteBackupZipArchive`, `streamPhotosOnlyZipArchive` — *Streaming fflate Zip/ZipPassThrough/ZipDeflate builders decode and flush one entry at a time incrementally.*
- `src/utils/webFileActions.ts` must contain `downloadTextChunks`, `downloadTempOpfsExport`, `stagePayloadInOpfsTmp` — *All printable, shareable, and streamed browser exports stage via OPFS /tmp when supported and clean up deterministically.*
- `src/storage/offThreadWorkerClient.ts` must contain `buildCompleteBackupZipToOpfsTmpOffThread`, `buildPhotosOnlyZipToOpfsTmpOffThread` — *Off-thread worker bridge streams ZIP chunks straight to OPFS /tmp and falls back gracefully without Worker or OPFS.*

**Restoration Playbook if Overwritten:**
1. Keep `src/storage/opfsTempStream.ts` free of React/DOM imports and delegated from `src/storage/opfsStorage.ts` and `src/storage/archiveAndImport.worker.ts`.
2. Keep `generateBarnBackupJsonChunks` in `src/domain/syncAndExports.ts` and `streamCompleteBackupZipArchive` / `streamPhotosOnlyZipArchive` in `src/domain/backupArchive.ts`.
3. Keep full OPFS `/tmp` staging + `downloadTextChunks` / `downloadTempOpfsExport` in `src/utils/webFileActions.ts`, wired through `offThreadWorkerClient.ts`, `ImportExportHubScreen.tsx`, `SettingsAndSyncScreen.tsx`, and `useBarnStore.ts`.

### IMP-033: "The Development" Developer & Troubleshooting Screen, Permanent Tier Hierarchy & Production Guardrails

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Relocate advanced, non-routine operational controls out of Settings into a dedicated lazy-loaded "The Development" developer screen with a permanent non-closeable Tier/Memory Hierarchy block, isolated error boundary, OPFS/IDB quota…
- **Summary:** Introduces lazy-loaded `DevelopmentScreen` wrapped in an isolated `DevelopmentErrorBoundary`; relocates Storage Protection, Connectivity Governor, App Update Policy & Release Gate, `DiagnosticsAndSupportPanel`, and Destructive Reset Lab controls out of `SettingsAndSyncScreen` while preserving original…
- **Tracked Files:** `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/storage/storageProtection.ts`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/developmentGuardrails.ts` must contain `evaluateStorageQuotaForOperation`, `validateDiagnosticTriggerInput`, `validateSupportRecipientEmail`, `DESTRUCTIVE_CONFIRM_PHRASES`, `isDestructiveActionConfirmationValid` — *Pure TS developer guardrails module must stay DOM-free and enforce quota evaluations, strict input validation/sanitization, and confirmation phrases.*
- `src/storage/storageProtection.ts` must contain `verifyStorageQuotaForDiagnosticAction` — *Browser storage adapter must execute OPFS + IndexedDB quota pre-flight checks and log low-headroom diagnostics.*
- `src/components/DevelopmentErrorBoundary.tsx` must contain `DevelopmentErrorBoundary`, `recordReactCrash` — *Developer & Troubleshooting screen must stay isolated in a dedicated Error Boundary so faulty diagnostics cannot crash herd/breeding views.*
- `src/components/DevelopmentScreen.tsx` must contain `DevelopmentScreen`, `data-permanent-tier-hierarchy="true"`, `DEVICE_CAPABILITY_TIER_LIST`, `destructiveArmed` — *The Development screen must include a permanent non-closeable Tier/Memory Hierarchy block and multi-step armed safeguards for destructive actions.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `onOpenDevelopment`, `DeviceCapabilityCard` — *Settings must link cleanly to The Development while keeping routine barn preferences and original DeviceCapabilityCard intact.*
- `src/App.tsx` must contain `route === ROUTES.development` — *Root shell must lazy-load DevelopmentScreen inside Suspense + DevelopmentErrorBoundary.*
- `src/components/routes/development.tsx` must contain `DevelopmentScreen`, `DevelopmentErrorBoundary` — *The developer console still mounts inside its own error boundary and Suspense, so a diagnostics failure keeps its exit paths instead of blanking the shell.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/developmentGuardrails.ts` and `verifyStorageQuotaForDiagnosticAction` in `src/storage/storageProtection.ts`.
2. Restore `src/components/DevelopmentErrorBoundary.tsx` and `src/components/DevelopmentScreen.tsx` with its permanent `data-permanent-tier-hierarchy="true"` section and `destructiveArmed` phrase gates.
3. Keep `development` in `WorkspaceRoute` (`useBarnStore.ts`), `SettingsAndSyncScreen.tsx` launcher (`onOpenDevelopment`), and lazy boundary mount in `src/App.tsx`.

### IMP-034: "Barn Bench" Fast Sequential Batch Entry Mode

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Let breeders walk down a cage row logging weights, body condition scores, nail trims, or cage moves rapidly with auto-advance and minimal modal switching.
- **Summary:** Adds a tap-friendly, strictly species-isolated Barn Bench sequential chore sheet filtered by barn row/section, herd status, and search text; supports rapid cage-by-cage logging of weights (in species unit), 1-tap BCS presets, nail trims, cage moves with live capacity warnings, and notes with auto-advance,…
- **Tracked Files:** `src/domain/bench.ts`, `src/domain/__tests__/bench.test.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/BenchScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/bench.ts` must contain `extractSpeciesCageSections`, `buildBenchQueue`, `buildBenchCommitPlan`, `findNextBenchIndex`, `BENCH_BCS_PRESETS` — *Pure TS Barn Bench queue builder, commit planner, and auto-advance selector must remain DOM-free and species-isolated.*
- `src/storage/webSqliteAdapter.ts` must contain `saveCareLogsBatch` — *Transactional batch CareLog persistence prevents multi-flush overhead when logging combined bench entries.*
- `src/hooks/useWorkspaceStore.ts` must contain `commitBenchEntry` — *Store must expose the bench route and queued atomic commitBenchEntry action with outbox sync ops.*
- `src/hooks/workspaceStore/workspaceRoutes.ts` must contain `| 'bench'` — *The bench route moved to a leaf module; the token must stay in the union or the bench screen cannot be reached.*
- `src/hooks/workspaceStore/useCareLogActions.ts` must contain `buildBenchCommitPlan` — *The Barn Bench commit plan is built beside the care-log write it feeds; this token proves the queue still goes through the shared planner.*
- `src/components/BenchScreen.tsx` must contain `BenchScreen`, `evaluateCageAssignmentCapacityWarning`, `useAsyncSubmitLock`, `findNextBenchIndex` — *Barn Bench screen must guard async commits against double-taps, check cage capacity on moves, and auto-advance cleanly.*
- `src/App.tsx` must contain `k: { route: ROUTES.bench` — *Root shell must lazy-load BenchScreen under route === bench with keyboard shortcut K.*
- `src/components/routes/bench.tsx` must contain `BenchScreen`, `id: 'bench'` — *Bench stays a lazily loaded route of its own; a bench screen pulled into the shell would put the fastest-entry tool back in the boot bundle.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/bench.ts` and `src/domain/__tests__/bench.test.ts`.
2. Keep `saveCareLogsBatch` on `StorageAdapter` and `WebSqliteAdapter` and `commitBenchEntry` + `bench` route in `src/hooks/useBarnStore.ts`.
3. Keep lazy `BenchScreen` mounted in `src/App.tsx` with `K` shortcut and launchers in `SpeciesDashboardScreen.tsx` and `HerdScreen.tsx`.

### IMP-035: Batch Cage Card, Compact Mini-Sheet & Pedigree Printing from Herd Multi-Select

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Print cage cards, 4-up mini pedigrees, 4x6 photo cards, or stacked pedigrees for multiple selected animals in one pass for shows, auctions, or transport.
- **Summary:** Allows breeders to multi-select animals in `HerdScreen` and generate a single printable `.HTM` / Print-to-PDF sheet across four formats: 8-up kennel/cage cards, 1/4-page (4-up) mini 3-gen pedigree sheets, 3-generation 4x6 photo cards (2-up Letter or direct 4x6 paper), and stacked formal 3–6G pedigrees, backed by pure…
- **Tracked Files:** `src/domain/batchPrint.ts`, `src/domain/__tests__/batchPrint.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/HerdScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/batchPrint.ts` must contain `BATCH_PRINT_LAYOUTS`, `generateBatchPrintHtml`, `resolveBatchPrintAnimals`, `computeBatchPrintPageCount`, `buildBatchPrintFileName` — *Pure TS batch print engine must remain DOM-free and support cage cards, 4-up mini sheets, 4x6 photo cards, and stacked pedigrees.*
- `src/hooks/useWorkspaceStore.ts` must contain `loadAnimalPhotoDataUrlsBatch` — *Store must expose bounded on-demand batch photo hydration without retaining full-res images in reactive snapshot RAM.*
- `src/components/PrintPreviewModal.tsx` must contain `batchPrintOptions`, `onChangeBatchPrintOptions`, `BATCH_PRINT_LAYOUTS` — *Print preview modal must render live layout switcher and batch print options toolbar.*
- `src/components/HerdScreen.tsx` must contain `openBatchPrintPreview`, `resolveBatchPrintAnimals`, `Batch Print (` — *HerdScreen multi-select bulk bar must launch batch print previews and clean up hydrated photos on close.*
- `src/components/herd/HerdBatchPrintPreview.tsx` must contain `generateBatchPrintHtml` — *The batch print button opens this module: it must keep calling the shared batch-print builder, or the preview and the downloaded sheet come from two different renderers.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/batchPrint.ts` and `src/domain/__tests__/batchPrint.test.ts`.
2. Keep `loadAnimalPhotoDataUrlsBatch` exported from `src/hooks/useBarnStore.ts` and passed as `onLoadFullPhotosBatch` to `HerdScreen` in `src/App.tsx`.
3. Keep `batchPrintOptions` controls in `src/components/PrintPreviewModal.tsx` and multi-select `Batch Print` wiring in `src/components/HerdScreen.tsx`.

### IMP-036: QR-Coded Cage Cards & Visual Hutch-Row / Facility Pen Board

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Embed scannable QR codes on printable cage cards that open the animal profile route directly in the PWA, and provide a visual Hutch-by-Hutch / Cage Row & Pasture Board grouping pens by barn section with linked feedlot inventories and…
- **Summary:** Adds a zero-dependency pure TS ISO/IEC 18004 QR code encoder and single-path SVG renderer (`qrCode.ts`), embeds toggleable scannable QR profile deep links into both thermal single cage cards (`generateThermalCageCardHtml`) and 8-up batch cage cards (`batchPrint.ts`), parses `?route=herd&animalId=...` and…
- **Tracked Files:** `src/domain/qrCode.ts`, `src/domain/facilityBoard.ts`, `src/domain/models.ts`, `src/domain/batchPrint.ts`, `src/domain/syncAndExports.ts`, `src/domain/__tests__/qrCode.test.ts`, `src/domain/__tests__/facilityBoard.test.ts`, `src/domain/__tests__/batchPrint.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FacilityPenBoard.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/qrCode.ts` must contain `encodeQrMatrix`, `renderQrSvg`, `buildAnimalProfileDeepLink`, `buildCageBoardDeepLink`, `parseAppDeepLinkParams` — *Pure TS offline QR encoder, vector SVG renderer, and deep-link helpers must remain zero-DOM and self-contained.*
- `src/domain/facilityBoard.ts` must contain `buildFacilityBoardModel`, `evaluateCageMaintenanceStatus`, `evaluateCageFeedStatus`, `buildCageMaintenanceTaskDraft`, `matchesFacilityBoardFilter` — *Pure TS facility board grouping, feedlot rollups, and UTC calendar maintenance evaluators must remain DOM-free.*
- `src/domain/batchPrint.ts` must contain `includeQrCodes`, `supportsQrCode`, `buildAnimalProfileDeepLink` — *8-up batch cage cards must support scannable QR profile codes via includeQrCodes.*
- `src/domain/syncAndExports/thermalCageCard.ts` must contain `ThermalCageCardOptions`, `buildAnimalProfileDeepLink`, `renderQrSvg` — *One thermal cage card renderer only: the herd screen, the dashboard preview and the printed sheet all read this module, so a second copy is the drift this pin catches.*
- `src/storage/webSqliteAdapter.ts` must contain `feed_lot_name`, `maintenance_interval_days`, `last_maintenance_date_iso` — *SQLite cages table and idempotent migrations must persist housing type, feedlot inventory, and maintenance schedule columns.*
- `src/hooks/workspaceStore/useStartupHydration.ts` must contain `parseAppDeepLinkParams`, `highlightedCageId`, `setHighlightedCageId` — *The scanned animal and cage ids are resolved once, at startup, from the QR deep link; the slice owns that branch now, so the token moved with it.*
- `src/components/FacilityPenBoard.tsx` must contain `FacilityPenBoard`, `buildCageMaintenanceTaskDraft`, `onPrintCageCardsForAnimals` — *Visual Hutch-Row & Pasture Board must display grouped pens, feedlot controls, maintenance checkoffs, and QR cage card printing.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `FacilityPenBoard`, `facilityBoardModel`, `handlePrintCageCardsForAnimals`, `highlightedCageId` — *Species dashboard Cages & Pens block must mount FacilityPenBoard alongside compact list view, full-screen board modal, and QR card print preview.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/qrCode.ts`, `src/domain/facilityBoard.ts`, and their tests in `src/domain/__tests__/qrCode.test.ts` and `src/domain/__tests__/facilityBoard.test.ts`.
2. Keep extended `CageLocation` fields in `src/domain/models.ts`, SQLite columns/migrations in `src/storage/webSqliteAdapter.ts`, and JSON round-trip parsing in `src/domain/syncAndExports.ts`.
3. Keep QR code rendering in `src/domain/syncAndExports.ts` (`generateThermalCageCardHtml`) and `src/domain/batchPrint.ts` (`includeQrCodes`) wired to `PrintPreviewModal.tsx`, `HerdScreen.tsx`, and `SpeciesDashboardScreen.tsx`.
4. Keep `FacilityPenBoard.tsx` mounted in `SpeciesDashboardScreen.tsx` and `highlightedCageId` deep-link resolution in `useBarnStore.ts` and `src/App.tsx`.

### IMP-037: Side-by-Side Multi-Candidate Pairing Comparison Matrix (Breeding Lab)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Compare one dam against multiple candidate sires (or vice versa) in a single Breeding Lab table showing COI %, shared bottleneck ancestors, carrier risk flags, and predicted coat varieties side by side.
- **Summary:** Adds a pure TypeScript multi-candidate pairing matrix engine (`pairingMatrix.ts`) and interactive `PairingComparisonMatrix` table inside `BreedingScreen` so breeders can compare one Dam against multiple candidate Sires (or one Sire against multiple candidate Dams) side by side for projected Wright COI %, shared…
- **Tracked Files:** `src/domain/pairingMatrix.ts`, `src/domain/__tests__/pairingMatrix.test.ts`, `src/components/PairingComparisonMatrix.tsx`, `src/components/BreedingScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/pairingMatrix.ts` must contain `buildPairingComparisonMatrix`, `selectDefaultMatrixCandidateIds`, `createSpeciesCoiEvaluator`, `analyzePairingCarrierRisksFromAnalyses`, `simulatePairingGenetics` — *Pure TS multi-candidate comparison matrix must share one species COI evaluator, run carrier lineage + Punnett simulations, and remain zero-DOM.*
- `src/components/PairingComparisonMatrix.tsx` must contain `PairingComparisonMatrix`, `buildPairingComparisonMatrix`, `ColorGeneticsNotice`, `onLoadPairingInLogger` — *Breeding Lab comparison matrix UI must render anchor/candidate selectors, sort/filter controls, coat genetics notice, and Load in Logger wiring.*
- `src/components/BreedingScreen.tsx` must contain `PairingComparisonMatrix`, `handleLoadPairingFromMatrix` — *BreedingScreen must mount PairingComparisonMatrix and connect Load in Logger to the Cage-Side Pairing Logger.*

**Restoration Playbook if Overwritten:**
1. Restore `src/domain/pairingMatrix.ts` and its unit tests in `src/domain/__tests__/pairingMatrix.test.ts`.
2. Restore `src/components/PairingComparisonMatrix.tsx` with anchor role toggle, candidate multi-select, COI/bottleneck/carrier/variety columns, and `ColorGeneticsNotice`.
3. Mount `<PairingComparisonMatrix />` and `handleLoadPairingFromMatrix` inside `src/components/BreedingScreen.tsx`.

### IMP-038: Color-Coded Allele Provenance, Unique-Ancestor Dimming & ARBA Registration Flags

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Color-code alleles by inheritance provenance (sire vs. dam vs. offspring vs. manual), dim unique non-convergent ancestors on pedigree trees to highlight linebred convergence, and flag Gen 0–3 pedigree nodes in red when missing ARBA…
- **Summary:** Adds a pure TypeScript allele provenance classifier (`analyzeAlleleProvenance` in `geneticsEngine.ts`) and pedigree convergence + ARBA 3-generation registration evaluator (`pedigreeAnalysis.ts`), a reusable color-coded genotype renderer (`ColoredGenotypeDisplay.tsx`), Dim Unique convergence spotlighting and red ARBA…
- **Tracked Files:** `src/domain/geneticsEngine.ts`, `src/domain/pedigreeAnalysis.ts`, `src/domain/__tests__/pedigreeAnalysis.test.ts`, `src/components/ColoredGenotypeDisplay.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/BreedingScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/geneticsEngine.ts` must contain `analyzeAlleleProvenance`, `AlleleProvenanceSource`, `AnimalAlleleProvenanceResult` — *Pure TS allele provenance classifier must support Mendelian elimination, offspring inference, X-linked loci, and custom species isolation without DOM dependencies.*
- `src/domain/pedigreeAnalysis.ts` must contain `isArbaRegistrationSpecies`, `evaluateAnimalArbaRegistration`, `analyzePedigreeTree` — *Pure TS pedigree convergence and ARBA registration evaluator must scope ARBA rules to Rabbit/Cavy Gen 0–3 nodes and remain zero-DOM.*
- `src/components/ColoredGenotypeDisplay.tsx` must contain `ColoredGenotypeDisplay`, `AlleleProvenanceLegend` — *Reusable provenance renderer must style Sire, Dam, Offspring, Manual, and Unverified alleles with accessible labels and legend.*
- `src/components/PedigreeScreen.tsx` must contain `analyzePedigreeTree`, `analyzeAlleleProvenance`, `dimUniqueAncestors`, `showRegistrationFlags`, `ColoredGenotypeDisplay` — *PedigreeScreen must wire Dim Unique convergence spotlighting, ARBA registration flags, and color-coded node alleles.*
- `src/components/HerdScreen.tsx` must contain `analyzeAlleleProvenance`, `ColoredGenotypeDisplay` — *HerdScreen Genetics & Allele Inference card must display color-coded allele provenance and uncommitted inference previews.*
- `src/components/BreedingScreen.tsx` must contain `analyzeAlleleProvenance`, `ColoredGenotypeDisplay`, `AlleleProvenanceLegend` — *BreedingScreen Coat Color Punnett panel must display color-coded Sire/Dam allele provenance alongside locus pair highlights.*

**Restoration Playbook if Overwritten:**
1. Keep `analyzeAlleleProvenance` in `src/domain/geneticsEngine.ts` and `src/domain/pedigreeAnalysis.ts` with unit tests in `src/domain/__tests__/pedigreeAnalysis.test.ts`.
2. Restore `src/components/ColoredGenotypeDisplay.tsx` (`ColoredGenotypeDisplay` + `AlleleProvenanceLegend`).
3. Keep Dim Unique, ARBA Reg Flags, and provenance wiring in `PedigreeScreen.tsx`, `HerdScreen.tsx`, and `BreedingScreen.tsx`.

### IMP-039: Pedigree Print Orientation Toggle, Optional Breeder Logo, ARBA lbs.oz Notation & Direct Offline PDF Export

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Allow breeders to switch ARBA pedigrees between Landscape and Portrait 8.5"x11", attach a rabbitry/barn logo in the header, toggle ARBA lbs.oz decimal dot weights, and download a .PDF file directly 100% offline.
- **Summary:** Adds Landscape/Portrait 8.5"x11" print orientation, optional barn/rabbitry raster logo header upload (`BarnSettings.breederLogoDataUrl`), ARBA `lbs.oz` dot weight notation (`formatWeightArbaLbsOzDot`, e.g., `10.04`), and a zero-dependency pure TypeScript 100% offline PDF 1.4 binary generator (`buildPedigreePdfBytes`…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/__tests__/pdfExporter.test.ts`, `src/utils/webPdfActions.ts`, `src/storage/webSqliteAdapter.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `breederLogoDataUrl`, `formatWeightArbaLbsOzDot`, `formatPedigreeWeight` — *BarnSettings must persist optional breederLogoDataUrl and models.ts must expose pure ARBA lbs.oz dot notation formatters.*
- `src/domain/syncAndExports.ts` must contain `PedigreePrintOrientation`, `arbaLbsOzDotNotation`, `showBreederLogo`, `workspace-logo` — *generateEvansPedigreeHtml must support Landscape/Portrait @page sizing, ARBA lbs.oz dot weights, and header logo rendering.*
- `src/domain/pdfExporter.ts` must contain `buildPedigreePdfBytes`, `PdfRasterImage`, `/DCTDecode` — *Pure TS offline PDF 1.4 generator must emit valid PDF binaries with JPEG XObjects and zero DOM dependencies.*
- `src/components/PrintPreviewModal.tsx` must contain `onDownloadPdf`, `Download .PDF`, `ARBA lbs.oz (10.04)`, `Portrait (8.5` — *PrintPreviewModal must expose orientation toggle, lbs.oz dot toggle, logo controls, and direct Download .PDF action.*

**Restoration Playbook if Overwritten:**
1. Keep `breederLogoDataUrl`, `formatWeightArbaLbsOzDot`, and `formatPedigreeWeight` in `src/domain/models.ts` and `webSqliteAdapter.ts` extra_settings_json.
2. Restore `src/domain/pdfExporter.ts`, `src/utils/webPdfActions.ts`, and `src/domain/__tests__/pdfExporter.test.ts`.
3. Keep orientation, ARBA lbs.oz, logo upload/toggle, and `onDownloadPdf` wired across `SettingsAndSyncScreen.tsx`, `PrintPreviewModal.tsx`, `PedigreeScreen.tsx`, and `HerdScreen.tsx`.

### IMP-040: 8-Generation Pedigree Tree Mode, Custom Print Styling Presets & Shareable HTML Pedigree Cards

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Let breeders view and export up to 8 generations on demand, customize pedigree print borders, colors, and layouts safely on crisp white paper, and export lightweight standalone shareable pedigree HTML cards.
- **Summary:** Extends pedigree traversal, SQLite neighborhood loading, Evans .HTM output, and pure-TS offline PDF 1.4 export (auto-paginating 7-gen into 2 sheets and 8-gen into 4 grandparent quadrants) up to 8 generations on demand while keeping startup defaults capped at 3–6G;…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/ImportExportHubScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `DefaultPedigreeGenerations`, `PedigreeGenerationDepth`, `normalizePedigreeGenerationDepth`, `normalizeDefaultPedigreeGenerations` — *models.ts must separate 3–6G startup defaults from on-demand 3–8G PedigreeGenerationDepth.*
- `src/domain/pedigreePrintStyles.ts` must contain `PEDIGREE_COLOR_PRESETS`, `PEDIGREE_BORDER_STYLES`, `PEDIGREE_LAYOUT_PRESETS`, `resolvePedigreePrintTheme` — *Pure TS print preset engine must define color, border, and layout presets locked to #FFFFFF paper.*
- `src/domain/shareablePedigreeCard.ts` must contain `generateShareablePedigreeCardHtml`, `buildShareablePedigreeCardFileName`, `ShareablePedigreeCardOptions` — *Pure TS shareable HTML pedigree card generator must render zero-DOM self-contained cards with collapsible Gen 4–8 ancestry.*
- `src/domain/exporters/registry.ts` must contain `shareable-pedigree-card`, `generateShareablePedigreeCardHtml` — *Exporters registry must expose Shareable Pedigree Card (.HTML) alongside 8-gen Evans .HTM.*
- `src/components/PrintPreviewModal.tsx` must contain `pedigreeDocMode`, `onChangePedigreeDocMode`, `PEDIGREE_COLOR_PRESETS`, `PEDIGREE_BORDER_STYLES`, `PEDIGREE_LAYOUT_PRESETS` — *PrintPreviewModal must allow switching between Formal Certificate and Shareable Card and picking color, border, and layout presets.*
- `src/storage/webSqliteAdapter.ts` must contain `Math.min(8, Math.max(0, Math.floor(maxDepth)))`, `MAX_RECORDS = 512` — *SQLite neighborhood loader must fetch up to 8 generations with expanded ancestor node cap (512).*

**Restoration Playbook if Overwritten:**
1. Keep `PedigreeGenerationDepth` (`3..8`) and normalizers in `src/domain/models.ts` plus Gen 7–8 `slotRoleLabel`/`buildPedigreeSlots` in `src/domain/pedigreeCalculator.ts`.
2. Restore `src/domain/pedigreePrintStyles.ts`, `src/domain/shareablePedigreeCard.ts`, multi-page 7–8G sheets in `src/domain/pdfExporter.ts`, and `shareable-pedigree-card` in `src/domain/exporters/registry.ts`.
3. Preserve 7/8-gen toggles, style preset selectors, and `pedigreeDocMode` wiring across `webSqliteAdapter.ts`, `useBarnStore.ts`, `PrintPreviewModal.tsx`, `PedigreeScreen.tsx`, `HerdScreen.tsx`, and `ImportExportHubScreen.tsx`.

### IMP-041: Structured Show Placements, Wins, Judge Notes & E-Leg Vault

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Capture structured show results, judge feedback, legs, and E-Leg certificate photos per entered animal so GC progress and show wins automatically enrich pedigrees, Binder, and breeder reports.
- **Summary:** Expands ShowEvent entries with per-animal class placements, sanctionable awards (BOB, BOS, BIS, GCH, BOV, BOSV, RIS), judge names and notes, earned legs/points, E-Leg certificate numbers, and compressed raster E-Leg photo attachments (showResults.ts), synchronizing Animal.legsCount deltas and feeding Grand…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/showResults.ts`, `src/domain/__tests__/showResults.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/reportGenerators.ts`, `src/domain/binder.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/exporters/registry.ts`, `src/domain/speciesMigration.ts`, `src/domain/syncOutbox.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `ShowAwardCode`, `SHOW_AWARD_OPTIONS`, `ShowELegAttachment`, `ShowAnimalResult` — *Canonical show award codes, E-Leg attachment types, and ShowEvent.results schema must stay intact.*
- `src/domain/showResults.ts` must contain `normalizeShowResults`, `sanitizeShowELegAttachment`, `computeShowLegDeltas`, `computeAnimalShowSummary` — *Pure TS show results normalization, XSS-safe E-Leg attachment sanitization, leg delta reconciliation, and GC progress calculation must remain zero-DOM.*
- `src/storage/webSqliteAdapter.ts` must contain `results_json`, `normalizeShowResults` — *SQLite shows table and idempotent schema migration must persist and normalize results_json.*
- `src/hooks/useWorkspaceStore.ts` must contain `normalizeShowResults`, `computeShowLegDeltas` — *Store show save/delete mutations must normalize results and reconcile Animal.legsCount deltas atomically.*
- `src/domain/reportGenerators.ts` must contain `computeAnimalShowSummary`, `gcProgress`, `showWins`, `showPoints` — *Male/Female reports must aggregate show wins, points, combined legs, and Grand Champion progress automatically.*
- `src/domain/binderSections.ts` must contain `computeAnimalShowSummary`, `Show Legs / GC Progress` — *Binder must include structured show placements, judge notes, E-Leg cert numbers, and E-Leg photo thumbnails.*
- `src/domain/syncAndExports.ts` must contain `computeAnimalShowSummary`, `gcProgress.shortLabel` — *Evans .HTM pedigrees and JSON backups must carry structured ShowEvent.results and display show honors.*
- `src/domain/pdfExporter.ts` must contain `computeAnimalShowSummary`, `gcProgress.shortLabel` — *Offline PDF 1.4 pedigrees must render show legs/GC status, awards, points, and ancestor honors.*
- `src/domain/shareablePedigreeCard.ts` must contain `computeAnimalShowSummary`, `awardsSummaryText` — *Shareable pedigree cards must badge show legs, GC eligibility, awards, and points.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `ShowAnimalResult`, `SHOW_AWARD_OPTIONS`, `eLegLightboxRef`, `showSubmitLock` — *Species Hub must expose the accessible Show & Results Editor Modal, multi-award toggles, E-Leg photo vault uploader, and lightbox viewer.*
- `src/components/PedigreeScreen.tsx` must contain `computeAnimalShowSummary`, `subjectShowSummary` — *PedigreeScreen must surface show honors and forward shows/careLogs to all pedigree exports.*
- `src/components/HerdScreen.tsx` must contain `computeAnimalShowSummary`, `activeAnimalShowSummary`, `eLegLightboxRef` — *HerdScreen profile must display GC progress bar, show history, E-Leg vault lightbox, and forward shows/careLogs to formal prints.*

**Restoration Playbook if Overwritten:**
1. Keep ShowAwardCode, SHOW_AWARD_OPTIONS, ShowELegAttachment, ShowAnimalResult, and ShowEvent.results in `src/domain/models.ts` plus `src/domain/showResults.ts` and `src/domain/__tests__/showResults.test.ts`.
2. Preserve `results_json` persistence/migration in `src/storage/webSqliteAdapter.ts`, leg delta reconciliation in `src/hooks/useBarnStore.ts`, and species migration/outbox handling in `speciesMigration.ts` / `syncOutbox.ts`.
3. Keep `computeAnimalShowSummary` integrations across `reportGenerators.ts`, `binder.ts`, `syncAndExports.ts`, `pdfExporter.ts`, `shareablePedigreeCard.ts`, `exporters/registry.ts`, `SpeciesDashboardScreen.tsx`, `PedigreeScreen.tsx`, and `HerdScreen.tsx`.

### IMP-042: Genetic Variety / Coat Explorer Sandbox (What-If Playground in Breeding Lab)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Let breeders experiment with hypothetical loci combinations and What-If crosses inside Breeding Lab and see predicted coat varieties, hidden carriers, and alerts without creating temporary animal records first.
- **Summary:** Adds pure TS single-genotype phenotype, hidden recessive carrier, and single-animal health/lethal alert evaluation (`evaluateSingleGenotypeSandbox`, `buildSandboxHypotheticalAnimal` in `geneticsEngine.ts`) plus the ephemeral interactive `CoatExplorerSandbox` playground inside `BreedingScreen` supporting Single…
- **Tracked Files:** `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngine.test.ts`, `src/components/CoatExplorerSandbox.tsx`, `src/components/BreedingScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/geneticsEngine.ts` must contain `SingleGenotypeEvaluation`, `evaluateSingleGenotypeSandbox`, `buildSandboxHypotheticalAnimal` — *Pure TS Coat Explorer Sandbox evaluator and hypothetical animal shell builder must remain zero-DOM and custom-species isolated.*
- `src/components/CoatExplorerSandbox.tsx` must contain `CoatExplorerSandbox`, `evaluateSingleGenotypeSandbox`, `buildSandboxHypotheticalAnimal`, `ColorGeneticsNotice` — *Breeding Lab Coat Explorer Sandbox UI must remain strictly ephemeral (no persistence writes) with What-If Single & Cross modes and ColorGeneticsNotice.*
- `src/components/BreedingScreen.tsx` must contain `<CoatExplorerSandbox` — *BreedingScreen must mount CoatExplorerSandbox inside Breeding Lab.*

**Restoration Playbook if Overwritten:**
1. Keep `SingleGenotypeEvaluation`, `evaluateSingleGenotypeSandbox`, and `buildSandboxHypotheticalAnimal` in `src/domain/geneticsEngine.ts` with tests in `src/domain/__tests__/geneticsEngine.test.ts`.
2. Restore `src/components/CoatExplorerSandbox.tsx` with Single Genotype & What-If Cross modes, variety presets, locus selectors, and `ColorGeneticsNotice`.
3. Mount `<CoatExplorerSandbox />` inside `src/components/BreedingScreen.tsx`.

### IMP-043: Rate of Gain, Comparative Weight Charts & Litter Survival Curves

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Track kit/offspring survival rate per dam and sire, chart litter weight-gain milestones across seasons, and compare multi-animal Rate of Gain curves on an age-in-days axis with native target/goal overlays.
- **Summary:** Adds pure TS age-in-days Rate of Gain (ADG), Barn Cohort Benchmark, interpolated user-defined goal weight curves, meteorological seasonal bucketing, and dam/sire litter survival & milestone analytics (`growthAnalytics.ts`) backed by `SpeciesProfile.targetWeightCurve` and `BreedingRecord.litterWeightMilestones` across…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/growthAnalytics.ts`, `src/domain/__tests__/growthAnalytics.test.ts`, `src/domain/syncAndExports.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/BreedingScreen.tsx`, `src/components/HerdScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `TargetWeightPoint`, `normalizeTargetWeightCurve`, `LitterWeightMilestone`, `normalizeLitterWeightMilestones` — *Target weight curve points and litter weight-gain milestone types/normalizers must remain intact on SpeciesProfile and BreedingRecord.*
- `src/domain/growthAnalytics.ts` must contain `evaluateLitterSurvivalAndMilestones`, `buildAnimalGrowthSeries`, `buildWorkspaceCohortBenchmarkCurve`, `buildComparativeGrowthChartModel`, `resolveMeteorologicalSeason` — *Pure TS growth, seasonal litter survival, cohort benchmark, and comparative ADG engine must stay zero-DOM.*
- `src/storage/webSqliteAdapter.ts` must contain `target_weight_curve_json`, `litter_weight_milestones_json` — *SQLite schema and idempotent migrations must persist species target curves and breeding litter milestones.*
- `src/hooks/useWorkspaceStore.ts` must contain `updateSpeciesTargetWeightCurve`, `openGrowthCompareForAnimals` — *Store must persist species target weight curves, litter milestones, and launch preselected multi-animal growth comparisons.*
- `src/components/GrowthAndSurvivalLab.tsx` must contain `GrowthAndSurvivalLab`, `buildComparativeGrowthChartModel`, `evaluateLitterSurvivalAndMilestones` — *GrowthAndSurvivalLab UI must expose Comparative Rate of Gain charts with goal/cohort overlays and Litter Survival & Parent Curves.*
- `src/components/BreedingScreen.tsx` must contain `<GrowthAndSurvivalLab`, `litterWeightMilestones` — *BreedingScreen must mount GrowthAndSurvivalLab and expose litter weight milestone editing inside the Outcome modal.*
- `src/domain/reportGenerators.ts` must contain `litter-survival-performance-report`, `evaluateLitterSurvivalAndMilestones` — *Reports catalog and generator must expose Litter Survival & Parent Performance Report.*

**Restoration Playbook if Overwritten:**
1. Keep `TargetWeightPoint`, `normalizeTargetWeightCurve`, `LitterWeightMilestone`, and `normalizeLitterWeightMilestones` in `src/domain/models.ts` plus `target_weight_curve_json` & `litter_weight_milestones_json` in `src/storage/webSqliteAdapter.ts` and `src/domain/syncAndExports.ts`.
2. Restore `src/domain/growthAnalytics.ts` and `src/domain/__tests__/growthAnalytics.test.ts`.
3. Keep `updateSpeciesTargetWeightCurve`, `openGrowthCompareForAnimals`, `GrowthAndSurvivalLab.tsx`, Outcome milestone inputs in `BreedingScreen.tsx`, Herd growth compare buttons in `HerdScreen.tsx` / `App.tsx`, and `litter-survival-performance-report` in `reportCatalog.ts` / `reportGenerators.ts`.

### IMP-044: Feed Inventory Ledger, Tag Lot-Number OCR & Biosecurity Auto-Purge

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Track purchased feed lots, allocate intake to pens and litters, scan feed tag stamps before deep compression with manual fallback, auto-purge heavy raw tag images after lot indexing, and keep an offline feed manufacturer recall & hotline…
- **Summary:** Adds strictly species-isolated `FeedBatch` & `FeedAllocation` tracking across SQLite schema v3 (`feed_batches`, `feed_allocations`), JSON/ZIP backups, data health repair, and `useBarnStore`, paired with pre-compression local OCR (`captureFeedTagWithPreCompressionOcr` + `extractFeedTagDetailsFromOcrText`) to index mill…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/feedInventory.ts`, `src/domain/feedManufacturerDirectory.ts`, `src/domain/__tests__/feedInventory.test.ts`, `src/storage/feedTagOcr.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FeedLedgerScreen.tsx`, `src/components/FacilityPenBoard.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `FeedBatch`, `FeedAllocation`, `FEED_PURGE_WINDOW_OPTIONS`, `normalizeFeedPurgeWindowDays` — *FeedBatch, FeedAllocation, and 30/60/90/0 biosecurity purge window options must remain intact in core models.*
- `src/domain/feedInventory.ts` must contain `extractFeedTagDetailsFromOcrText`, `purgeExpiredFeedTagPhotosPure`, `traceFeedLotToCagesAndLitters`, `formatFeedLedgerCsv` — *Pure TS lot OCR parser, lot-gated biosecurity purge transform, lot traceability, and CSV exporter must stay zero-DOM.*
- `src/domain/feedManufacturerDirectory.ts` must contain `FEED_MANUFACTURER_DIRECTORY`, `filterFeedManufacturerDirectory`, `matchManufacturerForBrand` — *Bundled offline manufacturer emergency & recall directory must stay accessible with zero network.*
- `src/storage/feedTagOcr.ts` must contain `captureFeedTagWithPreCompressionOcr`, `optimizeImageBlob` — *Feed tag OCR must decode and analyze full-resolution images BEFORE compact image compression.*
- `src/storage/webSqliteAdapter.ts` must contain `feed_batches`, `feed_allocations`, `saveFeedBatchesBatch` — *SQLite persistence schema and adapter methods must store and hydrate feed batches and intake allocations.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveFeedBatch`, `logFeedAllocation`, `runFeedTagBiosecurityAutoPurge` — *Store must expose species-isolated feed ledger mutations, cage stock sync, and idle biosecurity auto-purge.*
- `src/components/FeedLedgerScreen.tsx` must contain `FeedLedgerScreen`, `captureFeedTagWithPreCompressionOcr`, `FEED_MANUFACTURER_DIRECTORY` — *FeedLedgerScreen must provide purchase/OCR scanning, intake allocations, lot traceability, and offline manufacturer contacts.*
- `src/components/routes/feed.tsx` must contain `FeedLedgerScreen`, `id: 'feed'` — *Feed stays a lazily loaded route of its own, so the OCR and tag-lot tools leave the boot bundle and the route is still reachable by shortcut F.*

**Restoration Playbook if Overwritten:**
1. Keep `FeedBatch`, `FeedAllocation`, `FEED_PURGE_WINDOW_OPTIONS`, and `normalizeFeedPurgeWindowDays` in `src/domain/models.ts` plus SQLite tables in `src/storage/webSqliteAdapter.ts`.
2. Restore `src/domain/feedInventory.ts`, `src/domain/feedManufacturerDirectory.ts`, `src/domain/__tests__/feedInventory.test.ts`, and `src/storage/feedTagOcr.ts`.
3. Keep `saveFeedBatch`, `logFeedAllocation`, `runFeedTagBiosecurityAutoPurge` in `useBarnStore.ts` and mount `FeedLedgerScreen.tsx` in `SpeciesDashboardScreen.tsx`, `FacilityPenBoard.tsx`, and `App.tsx`.

### IMP-045: Offline Photo Pedigree Scanning & Local OCR Importer

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Allow breeders to snap a photo or upload JPG/PNG/WebP/PDF scans of paper pedigrees completely offline, review/correct extracted ancestor names, ear tattoos, weights, and ARBA registration numbers across 3 generations, and stage them…
- **Summary:** Adds 100% offline client-side paper pedigree scanning and PDF extraction via `pdfScanExtractor.ts` (searchable `/FlateDecode` `BT...ET` text vectors with coordinates and embedded `/DCTDecode` scanned JPEG pages) plus `pedigreeOcrParser.ts` (2D bounding-box 3-col/4-col pedigree tree reconstruction and text heuristics…
- **Tracked Files:** `src/domain/importers/pdfScanExtractor.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/__tests__/pedigreeOcrParser.test.ts`, `src/storage/pedigreeOcrScanner.ts`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/ImportExportHubScreen.tsx`

**Automated Invariants Checked:**
- `src/domain/importers/pdfScanExtractor.ts` must contain `extractPedigreePdfPages`, `MAX_PDF_SCAN_BYTES`, `MAX_PDF_SCAN_PAGES` — *Pure TS offline PDF vector text (`BT...ET`) and embedded `/DCTDecode` JPEG extractor must remain zero-DOM.*
- `src/domain/importers/pedigreeOcrParser.ts` must contain `PEDIGREE_OCR_SLOT_DESCRIPTORS`, `parsePedigreeSlotLines`, `parsePedigreeOcrResult`, `buildPlatformImportPreviewFromOcrDrafts` — *Pure TS 2D tree/line pedigree parser and Import Review Queue preview bridge must stay zero-DOM and deterministic.*
- `src/storage/pedigreeOcrScanner.ts` must contain `scanPedigreeDocumentFile`, `tesseract.js` — *Browser OCR runner must lazy-load Tesseract worker with bounded timeout, native TextDetector precheck, and soft offline manual fallback.*
- `src/components/PedigreeOcrScannerPanel.tsx` must contain `PedigreeOcrScannerPanel`, `scanPedigreeDocumentFile`, `buildPlatformImportPreviewFromOcrDrafts` — *Scanner UI must offer camera/photo/PDF capture, editable 15-slot 3-generation review, and staging into Import Review Queue.*
- `src/components/ExternalImporterPanel.tsx` must contain `externalOcrPreview`, `onClearExternalOcrPreview` — *ExternalImporterPanel must accept staged OCR PlatformImportPreview drafts for full conflict resolution and WebP photo optimization.*
- `src/components/ImportExportHubScreen.tsx` must contain `<PedigreeOcrScannerPanel`, `stagedOcrPreview` — *ImportExportHubScreen Section 02 must mount PedigreeOcrScannerPanel connected to ExternalImporterPanel.*

**Restoration Playbook if Overwritten:**
1. Restore pure parsers `src/domain/importers/pdfScanExtractor.ts`, `src/domain/importers/pedigreeOcrParser.ts`, and `src/domain/__tests__/pedigreeOcrParser.test.ts`.
2. Restore `src/storage/pedigreeOcrScanner.ts` and `src/components/PedigreeOcrScannerPanel.tsx`.
3. Keep `externalOcrPreview`/`onClearExternalOcrPreview` props in `ExternalImporterPanel.tsx` and `<PedigreeOcrScannerPanel>` wired inside `ImportExportHubScreen.tsx`.

### IMP-046: Local Economic Ledger, Meat/Pelt Processing Yields & 4-H/FFA Project Books

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Provide offline barn bookkeeping with receipt photos, automated animal/litter P&L margins, meat/pelt carcass yield and pelt grading logs, and printable 4-H/FFA youth livestock project completion books.
- **Summary:** Adds species-isolated general barn income/expense tracking (`LedgerEntry`) with compressed receipt photo attachments (`optimizeImageFile`) and feed-lot deduplication; automated per-animal and per-litter net profit/loss margins (`computeAnimalProfitMargins`, `computeLitterProfitMargins`);…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/economicsLedger.ts`, `src/domain/__tests__/economicsLedger.test.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncOutbox.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `LedgerEntry`, `LEDGER_CATEGORY_OPTIONS`, `ProcessingLog`, `PELT_GRADE_OPTIONS`, `YouthProjectBook` — *LedgerEntry, ProcessingLog, and YouthProjectBook domain models and normalizers must remain intact.*
- `src/domain/economicsLedger.ts` must contain `calculateDressOutPercent`, `computeAnimalProfitMargins`, `computeLitterProfitMargins`, `evaluateSpeciesEconomicsSummary`, `evaluateProcessingSummary`, `evaluateYouthProjectSummary`, `generateYouthProjectReportHtml` — *Pure TS economics margins, yield analytics, CSV exporters, and printable youth completion report builder must remain zero-DOM.*
- `src/storage/webSqliteAdapter.ts` must contain `ledger_entries`, `processing_logs`, `youth_project_books`, `saveLedgerEntry`, `saveProcessingLog`, `saveYouthProjectBook` — *SQLite persistence schema v4 and adapter CRUD methods must store and hydrate ledger entries, processing logs, and youth project books.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveLedgerEntry`, `saveProcessingLog`, `saveYouthProjectBook` — *Store must expose species-isolated economics, processing, and 4-H/FFA project mutations with delta outbox sync.*
- `src/components/EconomicsLedgerScreen.tsx` must contain `EconomicsLedgerScreen`, `generateYouthProjectReportHtml`, `evaluateSpeciesEconomicsSummary` — *EconomicsLedgerScreen must provide general ledger + receipt photos, meat/pelt yields, and 4-H/FFA project record books.*
- `src/components/routes/economics.tsx` must contain `EconomicsLedgerScreen`, `id: 'economics'` — *The economics ledger stays a lazily loaded route of its own, so receipts and yield maths are fetched only when the ledger is opened.*

**Restoration Playbook if Overwritten:**
1. Keep `LedgerEntry`, `ProcessingLog`, and `YouthProjectBook` interfaces and normalizers in `src/domain/models.ts` plus SQLite v4 tables in `src/storage/webSqliteAdapter.ts`.
2. Restore `src/domain/economicsLedger.ts` and `src/domain/__tests__/economicsLedger.test.ts` along with the 3 financial/production/youth presets in `reportCatalog.ts` and `reportGenerators.ts`.
3. Keep store CRUD mutations in `src/hooks/useBarnStore.ts` and wire `EconomicsLedgerScreen.tsx` into `SpeciesDashboardScreen.tsx` and `App.tsx`.

### IMP-047: Post-Crash Alignment, Ready External Exporters, Feed/Archive Parity & Android WebView Print/Share

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Realign the entire codebase after build-crash drift, keep the PWA locked to React + Vite + TypeScript, complete half-done exporters and migration/inspector coverage, and make pedigree/binder print & share work seamlessly on desktop, mobile…
- **Summary:** Enforces the React PWA preservation rule in `AGENTS.md` and `prompts/master_system_prompt.md`; aligns PWA/Android versions to `0.1.0-alpha.2`; migrates `feedBatches` and `feedAllocations` during cross-species moves; surfaces v3/v4 feed, ledger, processing, and 4-H/FFA counts in `archiveInspector.ts`;…
- **Tracked Files:** `AGENTS.md`, `.env.example`, `package.json`, `public/version.json`, `src/domain/upgradeGate.ts`, `src/domain/speciesMigration.ts`, `src/domain/archiveInspector.ts`, `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/native/pedigreeBridge.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/index.css`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt`, `.github/structure.txt`

**Automated Invariants Checked:**
- `AGENTS.md` must contain `Never Convert PWA Away From React` — *Workspace agent rules must lock the PWA against non-React rewrites.*
- `src/domain/speciesMigration.ts` must contain `feedBatchesMigrated`, `feedAllocationsMigrated` — *Cross-species migrations must move linked feedBatches and feedAllocations.*
- `src/domain/archiveInspector.ts` must contain `feedBatchCount`, `feedAllocationCount`, `ledgerEntryCount`, `processingLogCount`, `youthProjectBookCount` — *Pre-restore dry-run inspection must count v3/v4 feed, ledger, processing, and youth records.*
- `src/domain/exporters/registry.ts` must contain `herdboss-transfer-bundle`, `registry-worksheet-csv`, `binaryContent` — *HerdBoss Transfer Tables (.ZIP) and Breed Registry & Show Worksheets (.CSV) must stay active ready exporters.*
- `src/features/document-export/printStagePresenters.ts` must contain `extractScopedPrintCssFromRules`, `detectDocumentPrintOrientation` — *The print-stage presenters must keep extracting @media print rules and reporting the document orientation that native print consumes.*
- `src/utils/webFileActions.ts` must contain `canShareHtmlDocument` — *Share .HTM capability must stay detectable from the host, so a native wrapper can offer Share even when navigator.share is absent.*
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt` must contain `printFromBridge`, `printHtmlDocument`, `buildPrintAttributes` — *Android PrintBridge must render self-contained HTML in a hardened offscreen WebView with landscape/portrait PrintAttributes.*

**Restoration Playbook if Overwritten:**
1. Verify `AGENTS.md` and `prompts/master_system_prompt.md` keep the React PWA lock rule intact.
2. Ensure `package.json`, `public/version.json`, and `src/domain/upgradeGate.ts` match `android-wrapper/app/build.gradle.kts` (`0.1.0-alpha.2`).
3. Keep `herdboss-transfer-bundle` and `registry-worksheet-csv` in `src/domain/exporters/registry.ts` with `binaryContent` download dispatch in `ImportExportHubScreen.tsx`.
4. Keep `@media print` extraction, native Share .HTM support, and Android `PrintBridge.kt` offscreen HTML rendering intact and do not reintroduce `PedigreePrintNotice`.

### IMP-048: Hybrid Architecture Guardrails & React-Only Web App Lock

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Prevent AI Studio, GitHub import triage, or contributors from misinterpreting the hybrid Kotlin Android WebView wrapper (`android-wrapper/`) as a signal to rewrite the React web app into Kotlin.
- **Summary:** Documents and enforces across `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `metadata.json`, `package.json`, `index.html`, `.github/structure.txt`, `.github/workflows/build-android-apk.yml`, and `android-wrapper/` (`README.md`, Gradle build files, `MainActivity.kt`) that the web app (`/src/`) MUST always stay React +…
- **Tracked Files:** `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `metadata.json`, `package.json`, `index.html`, `android-wrapper/README.md`, `android-wrapper/build.gradle.kts`, `android-wrapper/settings.gradle.kts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `.github/structure.txt`, `.github/workflows/build-android-apk.yml`

**Automated Invariants Checked:**
- `AGENTS.md` must contain `The PWA Must Always Stay React`, `NEVER recode the site in Kotlin` — *AGENTS.md must explicitly define the hybrid wrapper boundary and forbid Kotlin rewrites during bootability recovery.*
- `README.md` must contain `The Web App Stays React`, `Never rewrite the app in Kotlin` — *Root README must immediately clarify that the web app stays React + Vite + TypeScript and android-wrapper/ is only a thin container.*
- `ARCHITECTURE.md` must contain `Critical Hybrid Architecture Boundary`, `Never Convert PWA Away From React` — *ARCHITECTURE.md must define the thin Kotlin WebView shell vs mandatory React PWA architecture.*
- `metadata.json` must contain `React + Vite + TypeScript offline-first PWA`, `thin hybrid Kotlin WebView shell` — *AI Studio metadata.json must state that the web app is a React + Vite + TypeScript PWA.*
- `package.json` must contain `React + Vite + TypeScript offline-first PWA` — *package.json description must identify the React + Vite + TypeScript PWA stack and thin hybrid wrapper.*
- `index.html` must contain `NEVER CONVERT THIS PWA AWAY FROM REACT` — *HTML entry point must carry an explicit guard comment against converting the PWA into Kotlin.*
- `android-wrapper/README.md` must contain `Thin Hybrid Shell ONLY`, `NEVER convert, rewrite, or recode the web app into Kotlin` — *android-wrapper/ must explicitly warn readers that it is only a thin WebView container.*
- `android-wrapper/app/build.gradle.kts` must contain `CRITICAL HYBRID BOUNDARY` — *Android Gradle config must mark itself as a thin WebView shell packaging the React PWA.*

**Restoration Playbook if Overwritten:**
1. Ensure `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `metadata.json`, `package.json`, and `index.html` explicitly lock the web app to React + Vite + TypeScript.
2. Keep `android-wrapper/README.md` and the `CRITICAL HYBRID BOUNDARY` headers in `android-wrapper/build.gradle.kts`, `settings.gradle.kts`, `app/build.gradle.kts`, and `MainActivity.kt`.

### IMP-049: Client CRM, Buyer Waitlist, Reservations & Deposit Reminders

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Track buyer contacts, waitlist queues, animal/litter reservations, deposit due reminders, and printable sales agreements offline without cloud dependencies.
- **Summary:** Adds species-isolated local-first breeder CRM tracking buyer contacts (`ClientContact`), ranked waitlist inquiries (`WaitlistEntry`) with live unreserved animal/pairing match scoring (`findWaitlistMatches`), animal/litter-pick reservations (`AnimalReservation`) with sequential agreement numbering and deposit/balance…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/clientCrm.ts`, `src/domain/__tests__/clientCrm.test.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncOutbox.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/ClientCrmScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `ClientContact`, `WaitlistEntry`, `AnimalReservation`, `RESERVATION_STATUSES`, `WAITLIST_STATUSES` — *ClientContact, WaitlistEntry, and AnimalReservation domain models and normalizers must remain intact.*
- `src/domain/clientCrm.ts` must contain `evaluateReservationFinancials`, `evaluateCrmFollowUpReminders`, `findWaitlistMatches`, `generateSalesAgreementHtml`, `formatReservationsCsv` — *Pure TS CRM financial evaluation, automated follow-up reminders, waitlist matching, CSV export, and printable Sales Agreement generator must stay zero-DOM.*
- `src/storage/webSqliteAdapter.ts` must contain `client_contacts`, `waitlist_entries`, `animal_reservations`, `saveClientContact`, `saveWaitlistEntry`, `saveAnimalReservation` — *SQLite schema v5 and adapter CRUD methods must store and hydrate CRM contacts, waitlist entries, and reservations.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveClientContact`, `saveWaitlistEntry`, `saveAnimalReservation`, `completeReservationSale`, `createCrmReminderTask` — *Store must expose species-isolated CRM mutations, atomic sale completion, and reminder task creation with delta outbox sync.*
- `src/components/ClientCrmScreen.tsx` must contain `ClientCrmScreen`, `generateSalesAgreementHtml`, `evaluateCrmFollowUpReminders`, `findWaitlistMatches` — *ClientCrmScreen must render reminders, reservation/deposit tracking, ranked waitlist matching, client directory, and printable sales agreements.*
- `src/components/routes/crm.tsx` must contain `ClientCrmScreen`, `id: 'crm'` — *The CRM stays a lazily loaded route of its own, so buyer, waitlist and reservation code is not part of what every species load pays for.*

**Restoration Playbook if Overwritten:**
1. Keep `ClientContact`, `WaitlistEntry`, and `AnimalReservation` interfaces and normalizers in `src/domain/models.ts` plus SQLite v5 tables in `src/storage/webSqliteAdapter.ts`.
2. Restore `src/domain/clientCrm.ts` and `src/domain/__tests__/clientCrm.test.ts` along with the 2 CRM presets in `reportCatalog.ts` and `reportGenerators.ts`.
3. Keep CRM mutations in `src/hooks/useBarnStore.ts` and wire `ClientCrmScreen.tsx` into `SpeciesDashboardScreen.tsx` and `App.tsx`.

### IMP-050: Alternative Certificates, Show Entry/Remark Cards & IAGARB Wool/Fiber Tracking

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Support alternative companion birth/breeding certificates, printable/emailable show documents directly from show rosters, family portrait & IAGARB Angora pedigree templates, and wool/fiber harvest logging.
- **Summary:** Adds privacy-scoped Pet-Sale Birth Certificates (omitting breeder contact info & pricing), official Breeding/Service Certificates, ARBA-style Show Entry Forms (`mailto:` + plain-text copy + Open/Youth/fees) & 4-up/1-up Show Remark Cards from ShowEvent rosters, Gen 0–2 multi-photo Family Portrait and IAGARB German…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/woolFiber.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/showDocuments.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/WoolHarvestPanel.tsx`, `src/components/HerdScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/woolFiber.test.ts`, `src/domain/__tests__/alternativeCertificates.test.ts`, `src/domain/__tests__/showDocuments.test.ts`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `WoolHarvest`, `IagarbScorecard`, `WOOL_HARVEST_METHODS`, `normalizeWoolHarvestMethod` — *WoolHarvest and IagarbScorecard domain models and normalizers must remain intact.*
- `src/domain/woolFiber.ts` must contain `IAGARB_JUDGING_POSITIONS`, `computeIagarbScoreTotal`, `evaluateIagarbEligibility`, `compute90DayEquivalentGrams`, `summarizeAnimalWoolHarvests` — *Pure TS IAGARB 100-point rubric, 325g/90-day performance yield normalization, and harvest summary calculators must stay zero-DOM.*
- `src/domain/alternativeCertificates.ts` must contain `generatePetBirthCertificateHtml`, `generateBreedingCertificateHtml`, `buildPetBirthCertificateFileName`, `buildBreedingCertificateFileName` — *Pure TS Pet-Sale Birth Certificate (no breeder contact/pricing) and Breeding Certificate generators must remain zero-DOM and XSS-safe.*
- `src/domain/showDocuments.ts` must contain `generateShowEntryFormHtml`, `generateShowRemarkCardsHtml`, `buildShowEntryMailtoUrl`, `buildShowEntryPlainTextSummary` — *Pure TS ARBA Show Entry Form, emailable plain-text/mailto dispatchers, and 4-up/1-up Remark Card generators must remain zero-DOM.*
- `src/domain/pedigreePrintStyles.ts` must contain `family_portrait`, `iagarb_angora` — *Family Portrait and IAGARB German Angora pedigree presets must stay registered.*
- `src/storage/webSqliteAdapter.ts` must contain `wool_harvests`, `saveWoolHarvest`, `deleteWoolHarvest` — *SQLite schema v6 must store and hydrate wool_harvests cleanly.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveWoolHarvest`, `deleteWoolHarvest` — *Store must expose species-isolated wool harvest mutations with delta outbox sync.*
- `src/components/WoolHarvestPanel.tsx` must contain `WoolHarvestPanel`, `onSaveWoolHarvest`, `IAGARB_JUDGING_POSITIONS` — *WoolHarvestPanel must provide lazy-loaded Wool / Fiber logging and IAGARB 100-pt judging scorecards.*
- `src/components/HerdScreen.tsx` must contain `generatePetBirthCertificateHtml`, `onSaveWoolHarvest`, `WoolHarvestPanel` — *HerdScreen must provide Pet-Sale Birth Certificate previews and mount WoolHarvestPanel.*
- `src/components/BreedingScreen.tsx` must contain `generateBreedingCertificateHtml`, `Breeding Cert` — *BreedingScreen must expose Breeding Certificate preview controls.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `generateShowEntryFormHtml`, `generateShowRemarkCardsHtml`, `buildShowEntryMailtoUrl` — *SpeciesDashboardScreen must expose Show Entry Form and Remark Cards print/email previews directly from ShowEvents.*

**Restoration Playbook if Overwritten:**
1. Keep `WoolHarvest` and `IagarbScorecard` models in `src/domain/models.ts` and `wool_harvests` SQLite v6 schema in `src/storage/webSqliteAdapter.ts`.
2. Restore pure modules `src/domain/woolFiber.ts`, `src/domain/alternativeCertificates.ts`, and `src/domain/showDocuments.ts` with their unit tests.
3. Keep `family_portrait` & `iagarb_angora` rendering in `pedigreePrintStyles.ts`, `syncAndExports.ts`, and `pdfExporter.ts`, plus UI wiring in `WoolHarvestPanel.tsx`, `HerdScreen.tsx`, `PedigreeScreen.tsx`, `BreedingScreen.tsx`, `SpeciesDashboardScreen.tsx`, and `App.tsx`.

### IMP-051: Founder Loss / Heritability Analytics, Interactive Barn Scheduler Gantt & LAN P2P Outbox Sync

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Provide heritability trends, founder-loss analytics, drag-and-drop chore scheduling with smart escalation, and serverless LAN P2P outbox sync.
- **Summary:** Wires pure TypeScript path-summed founder & ancestor genetic contributions (`0.5^depth`), Lacy effective founders (`fe`), Lost/Endangered/Active founder bottleneck ledger, and mid-parent OLS heritability (`h²`) cohort trends (`pedigreeAnalytics.ts`) via lazy-loaded `FounderAndHeritabilityPanel` into both…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/scheduler.ts`, `src/domain/p2pSyncProtocol.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/SchedulerGantt.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/pedigreeAnalytics.test.ts`, `src/domain/__tests__/scheduler.test.ts`, `src/domain/__tests__/p2pSyncProtocol.test.ts`

**Automated Invariants Checked:**
- `src/domain/pedigreeAnalytics.ts` must contain `analyzeAnimalFounderContributions`, `analyzePairingFounderShift`, `analyzeSpeciesFounderLoss`, `analyzeSpeciesHeritabilityTrends` — *Pure TS founder contribution, effective founders fe, founder-loss ledger, and heritability h² calculators must remain zero-DOM.*
- `src/domain/scheduler.ts` must contain `evaluateTaskPriorityEscalation`, `buildPriorityEscalationUpdates`, `buildGanttTimeline`, `shiftTaskDatesByDays`, `resizeTaskStartDateByDays` — *Pure TS Gantt timeline builder, UTC span shift/resize helpers, and critical-task escalation engine must remain zero-DOM.*
- `src/domain/p2pSyncProtocol.ts` must contain `encodeP2pSignalToken`, `decodeP2pSignalToken`, `createP2pDeltaWireMessage`, `parseP2pWireOrDeltaPayload`, `summarizeTaskReconciliation` — *Pure TS LAN P2P CP-LAN1 signaling codec, wire delta framing, and reconciliation summary helpers must remain intact.*
- `src/storage/p2pLanChannel.ts` must contain `supportsLanWebRtcP2p`, `createLanP2pSession`, `reconcileWithPickedSyncFolder` — *Zero-server WebRTC DataChannel (iceServers: []) and Sync Folder reconciliation bridge must remain wired.*
- `src/storage/webSqliteAdapter.ts` must contain `start_date_iso` — *SQLite barn_tasks table must persist and hydrate startDateIso across reloads.*
- `src/hooks/useWorkspaceStore.ts` must contain `rescheduleTask`, `applySmartTaskEscalations`, `reconcileP2pOutboxOps` — *Store must expose serialized mutations for Gantt rescheduling, smart priority escalation, and P2P outbox reconciliation.*
- `src/components/FounderAndHeritabilityPanel.tsx` must contain `FounderAndHeritabilityPanel`, `analyzeSpeciesFounderLoss`, `analyzeSpeciesHeritabilityTrends` — *FounderAndHeritabilityPanel must render subject founder balance, herd bottleneck ledger, and cohort h² SVG trends.*
- `src/components/SchedulerGantt.tsx` must contain `SchedulerGantt`, `buildGanttTimeline`, `createLanP2pSession` — *SchedulerGantt must render interactive drag/resize Gantt lanes, smart escalations, and LAN P2P sync controls.*
- `src/components/PedigreeScreen.tsx` must contain `FounderAndHeritabilityPanel`, `mode="pedigree"` — *PedigreeScreen must lazy-mount FounderAndHeritabilityPanel in pedigree mode.*
- `src/components/BreedingScreen.tsx` must contain `FounderAndHeritabilityPanel`, `mode="breeding"` — *BreedingScreen must lazy-mount FounderAndHeritabilityPanel in breeding mode.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `SchedulerGantt`, `taskViewMode`, `onReconcileOutboxOps` — *SpeciesDashboardScreen must expose List/Gantt chore view switching and mount lazy-loaded SchedulerGantt.*

**Restoration Playbook if Overwritten:**
1. Keep pure domain engines `src/domain/pedigreeAnalytics.ts`, `src/domain/scheduler.ts`, `src/domain/p2pSyncProtocol.ts`, `src/storage/p2pLanChannel.ts`, and their Vitest suites intact.
2. Keep `barn_tasks.start_date_iso` in `src/storage/webSqliteAdapter.ts` and `rescheduleTask`, `applySmartTaskEscalations`, and `reconcileP2pOutboxOps` in `src/hooks/useBarnStore.ts`.
3. Keep lazy-loaded `FounderAndHeritabilityPanel` mounted in `PedigreeScreen.tsx` & `BreedingScreen.tsx` and lazy-loaded `SchedulerGantt` toggled inside `SpeciesDashboardScreen.tsx` & wired from `App.tsx`.

### IMP-052: Post-Import Bootability, Bundle Hygiene, Atomic SQLite Migrations & Memory Hardening

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Harden post-import booting stability, first-paint loading speed, bundle footprint, and mobile memory management without breaking offline-first guarantees.
- **Summary:** Restores `.env.example` (IMP-008), archives 3.6 MB AI Studio dumps out of `public/` into `docs/archive/aistudio-exports/`, enforces `NODE_ENV=production` in Android APK CI, removes explicit `: any` annotations (fixing a silent `AFTER_BRED` backup-parser bug), makes `index.html` preflight treat missing `indexedDB` as…
- **Tracked Files:** `.env.example`, `.github/workflows/build-android-apk.yml`, `index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`, `src/engine/binaryEncoding.ts`, `src/domain/deviceCapability.ts`, `src/domain/syncAndExports.ts`, `src/storage/storageProbes.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/utils/webFileActions.ts`, `src/utils/useAccessibleDialog.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/storage/__tests__/postImportHardening.test.ts`

**Automated Invariants Checked:**
- `.env.example` must contain `# No required environment variables.` — *Keep .env.example present with zero secret placeholders to satisfy IMP-008.*
- `.github/workflows/build-android-apk.yml` must contain `NODE_ENV: production` — *Android APK CI must force NODE_ENV=production so jsx-dev-runtime never ships in APK assets.*
- `index.html` must contain `plus-jakarta-sans-latin.woff2` — *Brand faces ship from public/fonts and no Google Fonts CDN is contacted, so the page keeps its typeface offline and exposes no third-party font request.*
  - Forbidden regression: `fonts.googleapis.com`, `fonts.gstatic.com`
- `public/boot/guard.js` must contain `indexedDbAvailable` — *Preflight must allow Safari Lockdown/Private Ephemeral Mode, and the brand faces must stay self-hosted: IMP-376 replaced the async Google Fonts link with precached local files, so…*
- `vite.config.ts` must contain `codeSplitting`, `vendor-react`, `vendor-icons`, `vendor-sql` — *Rolldown code-splitting must isolate vendor chunks and consolidate lucide-react micro-chunks.*
- `src/engine/binaryEncoding.ts` must contain `utf8StringToBytes`, `bytesToUtf8String`, `bytesToBase64Pure`, `base64ToBytesPure`, `dataUrlToBinary`, `binaryToDataUrl` — *Pure TS binary/base64/dataURL encoding helpers must stay decoupled from fflate and DOM.*
- `src/storage/webSqliteAdapter.ts` must contain `PRAGMA table_info(`, `BEGIN TRANSACTION;`, `ROLLBACK;`, `this.loadSnapshotUnlocked({ lightweightPhotos: true })` — *SQLite migrations must be version-gated, PRAGMA-checked, atomic, and memory-bounded during pre-upgrade backups.*
- `src/storage/storageProbes.ts` must contain `registerIndexedDbOpfsDumper`, `triggerIndexedDbOpfsDump` — *Shared callback registry avoids circular dynamic import warnings for opfsStorage.*
- `src/utils/webFileActions.ts` must contain `shouldBypassOpfsForIosGesture` — *Small (<512 KB) iOS standalone PWA shares must bypass OPFS /tmp staging to preserve tap gesture activation.*
- `src/utils/useAccessibleDialog.ts` must contain `getOpenDialogCount`, `subscribeOpenDialogCount` — *Dialog count subscription replaces document.body MutationObserver in App.tsx.*
- `src/App.tsx` must contain `subscribeOpenDialogCount`, `__PEDIGREE_MARK_BOOT_STABLE__`, `routeKey="calendar-sync-confirm"` — *Root shell must mark boot stable after store hydration, track dialogs via subscription, and guard CalendarSyncConfirmModal.*
- `src/hooks/useWorkspaceStore.ts` must contain `ensureMaxRevIndexInitialized` — *Store must defer non-critical startup probes, scope syncOperations state to sync routes, and dynamic-import cold modules.*
- `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` must contain `usesSyncOperationsRoute` — *The outbox is hydrated only on the routes that render it; the guard follows the predicate into the slice so the scope cannot be lost.*
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` must contain `import('../../domain/archiveInspector')` — *The pre-restore inspection must stay a dynamic import on the path that calls it, so a settings screen never pays for the archive inspector.*
- `src/components/AnimalPhotoGallery.tsx` must contain `hydratedUrlsRef`, `inFlightPhotoIdsRef` — *Photo gallery lazy hydration must guard duplicate requests via refs instead of self-retriggering effect deps.*

**Restoration Playbook if Overwritten:**
1. Keep `.env.example` clean, keep AI Studio dumps archived in `docs/archive/aistudio-exports/` (never under `public/`), and preserve `NODE_ENV: production` in `.github/workflows/build-android-apk.yml`.
2. Preserve advisory `indexedDbAvailable` preflight & async Google Fonts in `index.html`, post-hydration `__PEDIGREE_MARK_BOOT_STABLE__` in `src/App.tsx`, and atomic `PRAGMA table_info` migrations in `src/storage/webSqliteAdapter.ts`.
3. Keep `src/engine/binaryEncoding.ts`, `triggerIndexedDbOpfsDump` in `storageProbes.ts`, `shouldBypassOpfsForIosGesture` in `webFileActions.ts`, `subscribeOpenDialogCount` in `useAccessibleDialog.ts`, Rolldown `codeSplitting` in `vite.config.ts`, and route-scoped `syncOperations` + deferred startup work in `useBarnStore.ts`.

### IMP-053: v0.1.0-alpha.2 Release Readiness: Targeted Strict TS, Cold-Start Splits, Worker Freeze Trim, Unified PWA+APK Release CI & Prompt Governance

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Prepare The Free Pedigree Project cleanly for its v0.1.0-alpha.2 GitHub release tag with zero new features—optimizing cold-start payload, compiler strictness, mobile worker memory cleanup, unified PWA+Android APK release packaging, plan…
- **Summary:** Enables 7 targeted strict TypeScript compiler checks in `tsconfig.json` (`alwaysStrict`, `noImplicitAny`, `noImplicitThis`, `strictBindCallApply`, `strictFunctionTypes`, `useUnknownInCatchVariables`, `noFallthroughCasesInSwitch`), converts Excel serial date parsing in `src/engine/codecs/archiveAndCsvUtils.ts` to…
- **Tracked Files:** `tsconfig.json`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/hooks/useWorkspaceStore.ts`, `src/storage/offThreadWorkerClient.ts`, `.github/workflows/release.yml`, `public/version.json`, `fastlane/metadata/android/en-US/changelogs/1.txt`, `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md`, `README.md`, `prompts/master_system_prompt.md`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/fix_error_log_prompt.md`, `src/domain/__tests__/releaseReadiness.test.ts`

**Automated Invariants Checked:**
- `tsconfig.json` must contain `"noImplicitAny": true`, `"strictFunctionTypes": true`, `"useUnknownInCatchVariables": true`, `"noFallthroughCasesInSwitch": true` — *Targeted strict TypeScript checks must remain enabled to catch implicit-any and untyped catch regressions before release.*
- `src/engine/codecs/archiveAndCsvUtils.ts` must contain `Date.UTC(1899, 11, 30 + serial)` — *Excel serial date decoding must use explicit Date.UTC calendar offset math instead of raw millisecond addition.*
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` must contain `import('../../domain/importers/conflictResolver')` — *The conflict resolver is cold code; the platform import keeps importing it lazily from the slice it lives in.*
- `src/hooks/workspaceStore/collectionFinanceActions.ts` must contain `import('../../domain/economicsLedger')` — *The ledger and CRM modules must stay dynamic imports wherever their caller lives, or the cold-start split this entry protects is lost.*
- `src/hooks/workspaceStore/collectionClientRegisterActions.ts` must contain `import('../../domain/clientCrm')` — *The client-register slice must keep loading `clientCrm` dynamically: this entry bought the cold-start split by keeping the CRM modules off the boot path, and a static import here…*
- `src/hooks/workspaceStore/useSyncActions.ts` must contain `import('../../domain/p2pSyncProtocol')` — *The P2P protocol module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.*
- `src/hooks/workspaceStore/useShowAndFeedActions.ts` must contain `import('../../domain/feedInventory')` — *The feed inventory module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.*
- `src/hooks/workspaceStore/useTaskCalendarActions.ts` must contain `import('../../domain/scheduler')` — *The scheduler module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.*
- `src/hooks/workspaceStore/useCareLogActions.ts` must contain `import('../../domain/bench')` — *The bench module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.*
- `src/storage/offThreadWorkerClient.ts` must contain `terminateIdleArchiveWorker`, `archive-worker-freeze-trim`, `registerFreezeLifecycleListener` — *Idle archive/import Web Workers must terminate promptly on background hide/pagehide to release mobile RAM.*
- `.github/workflows/release.yml` must contain `Verify cross-file version alignment`, `release-android-apk:`, `publish-github-release:`, `release-pwa-dist` — *GitHub tag releases must verify version sync and package + attach both the PWA ZIP and Android WebView APKs with SHA-256 checksums.*
- `prompts/master_system_prompt.md` must contain `Plan Lifecycle (Delete on Wrap-Up)`, `Mandatory Improvement Logging (`IMPROVEMENTS.md` & `src/domain/improvementRegistry.ts`)` — *Master System Prompt must enforce deleting wrapped-up plan files and logging every significant boot/load/memory change in IMPROVEMENTS.md.*

**Restoration Playbook if Overwritten:**
1. Keep targeted strict TypeScript flags in `tsconfig.json` and calendar-safe `Date.UTC(1899, 11, 30 + serial)` in `src/engine/codecs/archiveAndCsvUtils.ts`.
2. Preserve dynamic `import(...)` lazy splits for the 7 cold modules in `src/hooks/useBarnStore.ts` and `terminateIdleArchiveWorker` background-freeze cleanup in `src/storage/offThreadWorkerClient.ts`.
3. Keep unified PWA ZIP + Android WebView APK + SHA-256 packaging and version-alignment checks in `.github/workflows/release.yml`, and retain the Plan Lifecycle and Mandatory Improvement Logging rules in `prompts/master_system_prompt.md`.

### IMP-054: Zero-Server Breeder Showcase & For-Sale Catalog Exporter

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Let breeders mark eligible livestock For Sale with asking price and buyer notes, configure public contact details in Barn Settings, and export a self-contained static HTML storefront & printable buyer stock sheet without any server.
- **Summary:** Adds `forSale`, `askingPriceCents`, and `saleNotes` fields plus `isAnimalAvailableForSale()` on `Animal`, optional public contact/tagline fields on `BarnSettings` (`breederEmail`, `breederPhone`, `breederLocation`, `breederWebsite`, `showcaseTagline`), `sanitizeSafeExternalHttpUrl()` + sync field allowlists in…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/domain/breederShowcase.ts`, `src/domain/exporters/registry.ts`, `src/domain/syncAndExports.ts`, `src/storage/webSqliteAdapter.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/domain/__tests__/breederShowcase.test.ts`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `isAnimalAvailableForSale`, `forSale?: boolean`, `breederEmail?: string` — *Animal For-Sale eligibility helper and BarnSettings showcase contact fields must stay intact.*
- `src/domain/inputSanitization.ts` must contain `sanitizeSafeExternalHttpUrl` — *Showcase website links must enforce strict http/https protocol sanitization.*
- `src/domain/breederShowcase.ts` must contain `buildBreederShowcaseResult`, `generateBreederShowcaseHtml`, `buildBreederShowcaseFileName` — *Pure TypeScript zero-server showcase HTML + stock sheet generator must stay decoupled from DOM.*
- `src/domain/exporters/registry.ts` must contain `breeder-showcase-html`, `buildBreederShowcaseResult` — *Import/Export Hub exporter registry must retain breeder-showcase-html.*
- `src/domain/workspaceBackupParsing.ts` must contain `breederEmail`, `askingPriceCents` — *The two renamed marketplace fields have to survive the move into the parser module: an older backup that still says breederEmail or askingPriceCents must import without losing the…*
- `src/storage/webSqliteAdapter.ts` must contain `SQLITE_SCHEMA_VERSION`, `for_sale`, `asking_price_cents` — *SQLite schema v7+ must persist and migrate For-Sale columns and contact settings atomically.*
- `src/components/AnimalEditorModal.tsx` must contain `askingPriceInput`, `saleNotes` — *Animal editor must expose For-Sale toggle, asking price, and buyer-facing listing notes.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `breederEmail`, `showcaseTagline` — *Barn settings must expose public showcase contact info and catalog tagline.*
- `src/components/HerdScreen.tsx` must contain `For-Sale Catalog`, `generateBreederShowcaseHtml` — *Herd screen must expose For-Sale filter pill and live PrintPreviewModal catalog toggles.*
- `src/components/ImportExportHubScreen.tsx` must contain `breeder-showcase-html` — *Import/Export Hub must hydrate photos on Tier 2+ devices for breeder-showcase-html exports.*

**Restoration Playbook if Overwritten:**
1. Restore `BarnSettings` contact fields, `Animal` for-sale fields, and `isAnimalAvailableForSale` in `src/domain/models.ts`, plus `sanitizeSafeExternalHttpUrl` and sync field allowlists in `src/domain/inputSanitization.ts`.
2. Restore `src/domain/breederShowcase.ts`, register `breeder-showcase-html` in `src/domain/exporters/registry.ts`, preserve JSON round-trip in `src/domain/syncAndExports.ts`, and retain SQLite schema v7 columns in `src/storage/webSqliteAdapter.ts`.
3. Keep For-Sale controls in `AnimalEditorModal.tsx`, breeder contact settings in `SettingsAndSyncScreen.tsx`, For-Sale catalog preview/filter in `HerdScreen.tsx`, photo hydration in `ImportExportHubScreen.tsx`, and unit tests in `src/domain/__tests__/breederShowcase.test.ts`.

### IMP-055: Health Reference Wiki Links, Local Veterinary PDF Folder Pointer & External Backup Reminders

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Provide curated online links to external rabbit and livestock health wikis alongside a simple local device folder pointer for personal offline veterinary PDFs, paired with periodic reminders to back up external document folders.
- **Summary:** Adds a pure TypeScript curated health wiki index and reminder engine (`src/domain/healthReference.ts`) covering all 11 predefined species plus custom species substring resolution with strict `https://` URL sanitization (`sanitizeSafeExternalHttpUrl`);…
- **Tracked Files:** `src/domain/healthReference.ts`, `src/storage/localSyncChannels.ts`, `src/storage/vetDocsFolder.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HealthReferencePanel.tsx`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`

**Automated Invariants Checked:**
- `src/domain/healthReference.ts` must contain `HEALTH_WIKI_REFERENCES`, `getHealthWikiLinksForSpecies`, `evaluateVetDocsBackupReminder`, `filterAndSortVetPdfEntries`, `normalizeVetDocsFolderMeta` — *Pure TypeScript health wiki directory and external PDF folder backup reminder evaluator must remain DOM-free and strict https:// validated.*
- `src/storage/localSyncChannels.ts` must contain `saveNamedDirectoryHandleToIdb`, `loadNamedDirectoryHandleFromIdb`, `deleteNamedDirectoryHandleFromIdb`, `queryDirectoryHandleReadPermission` — *Shared IDB sync_handles accessors allow vetDocsFolder persistence without bumping the IDB schema version.*
- `src/storage/vetDocsFolder.ts` must contain `VET_DOCS_HANDLE_KEY`, `VET_DOCS_META_LS_KEY`, `connectVetDocsFolder`, `scanVetDocsDirectory`, `markVetDocsBackedUpNow`, `clearAllVetDocsFolderState` — *Vet PDF folder adapter must persist read-only directory handles, scan PDFs safely, track backup acknowledgments, and support full factory reset cleanup.*
- `src/hooks/useWorkspaceStore.ts` must contain `clearAllVetDocsFolderState` — *Factory reset and sync-state wipe flows must clear stored vet PDF handles and metadata.*
- `src/components/HealthReferencePanel.tsx` must contain `HealthReferencePanel`, `HealthReferenceModal`, `platformBridge.openExternalUrl`, `URL.revokeObjectURL` — *Lazy health reference modal must route external links through IPlatformBridge and deterministically revoke PDF blob URLs.*
- `src/App.tsx` must contain `HealthReferenceModal`, `vetDocsReminder.showBanner` — *App shell must lazy-load HealthReferenceModal, surface periodic external PDF folder backup reminders, and pass launcher handlers to screens.*
- `src/components/settingsScreenStoreProps.ts` must contain `onOpenHealthReference` — *Settings lost its own launcher attribute when the props moved into a builder (IMP-393); without this pin the health library could quietly stop being offered from Settings while…*
- `src/components/SpeciesDashboardScreen.tsx` must contain `onOpenHealthReference` — *Species Dashboard must expose quick Health Wikis & Vet PDFs launcher.*
- `src/components/HerdScreen.tsx` must contain `onOpenHealthReference` — *Animal Health Journal must expose contextual Health Wikis & Vet PDFs launcher.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `onOpenHealthReference` — *Barn Settings must expose Health Reference Wikis & Local Vet PDF Folder launcher.*

**Restoration Playbook if Overwritten:**
1. Restore pure TypeScript wiki links, species matcher, and reminder math in `src/domain/healthReference.ts` and tests in `src/domain/__tests__/healthReference.test.ts`.
2. Keep generic `saveNamedDirectoryHandleToIdb`/`loadNamedDirectoryHandleFromIdb`/`deleteNamedDirectoryHandleFromIdb` in `src/storage/localSyncChannels.ts` and restore `src/storage/vetDocsFolder.ts` + `src/storage/__tests__/vetDocsFolder.test.ts`.
3. Keep `clearAllVetDocsFolderState()` cleanup in `src/hooks/useBarnStore.ts`, lazy `HealthReferenceModal` + reminder banner in `src/App.tsx`, and `onOpenHealthReference` launchers in `SpeciesDashboardScreen.tsx`, `HerdScreen.tsx`, and `SettingsAndSyncScreen.tsx`.

### IMP-056: Restricted Health Wiki Article Sources Blocklist (House Rabbit Society & Custom Rules)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Maintain a restricted sources list for health wiki article connections starting with House Rabbit Society.
- **Summary:** Removes House Rabbit Society (`rabbit.org`) from curated health wiki links and introduces a pure TypeScript restricted wiki sources engine (`DEFAULT_RESTRICTED_WIKI_SOURCES`, `findMatchingRestrictedWikiSource`, `isHealthWikiSourceRestricted`, `filterAllowedHealthWikiReferences`, `normalizeRestrictedWikiSources`) in…
- **Tracked Files:** `src/domain/healthReference.ts`, `src/storage/vetDocsFolder.ts`, `src/components/HealthReferencePanel.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`

**Automated Invariants Checked:**
- `src/domain/healthReference.ts` must contain `DEFAULT_RESTRICTED_WIKI_SOURCES`, `restricted-house-rabbit-society`, `findMatchingRestrictedWikiSource`, `filterAllowedHealthWikiReferences`, `normalizeRestrictedWikiSources` — *House Rabbit Society must remain on the built-in restricted wiki sources list and excluded from curated health wiki links.*
  - Forbidden regression: `wiki-rabbit-hrs`
- `src/storage/vetDocsFolder.ts` must contain `RESTRICTED_WIKI_SOURCES_LS_KEY`, `readRestrictedWikiSources`, `addCustomRestrictedWikiSource`, `removeCustomRestrictedWikiSource` — *Custom restricted wiki sources must persist locally without allowing built-in restricted entries to be deleted.*
- `src/components/HealthReferencePanel.tsx` must contain `Restricted Wiki Sources`, `findMatchingRestrictedWikiSource`, `handleAddRestrictedSource` — *Health Reference panel must enforce restricted source checks at click time and let users view/manage restricted sources.*

**Restoration Playbook if Overwritten:**
1. Restore `DEFAULT_RESTRICTED_WIKI_SOURCES` (with `House Rabbit Society` / `rabbit.org`), `findMatchingRestrictedWikiSource`, and `filterAllowedHealthWikiReferences` in `src/domain/healthReference.ts`.
2. Restore `readRestrictedWikiSources`, `addCustomRestrictedWikiSource`, and `removeCustomRestrictedWikiSource` in `src/storage/vetDocsFolder.ts`.
3. Restore the click-time `findMatchingRestrictedWikiSource` guard and collapsible `Restricted Wiki Sources` manager in `src/components/HealthReferencePanel.tsx`.

### IMP-057: Preferred Wiki Sources, English USA (en-US) App Locale & Multi-Language Wiki Filter

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Create a preferred sources list for health wiki links (Merck Veterinary Manual, USDA & equivalent federal agencies in all countries, and state/federal/land-grant universities in all countries), define the app locale as English USA (en-US),…
- **Summary:** Defines `APP_LOCALE = 'en-US'` (`APP_LOCALE_METADATA`, `normalizeBcp47LanguageTag`, `extractBaseLanguageCode`) in `src/domain/models.ts` and updates `index.html` + `vite.config.ts` PWA manifest to `en-US`;…
- **Tracked Files:** `src/domain/models.ts`, `index.html`, `vite.config.ts`, `src/domain/healthReference.ts`, `src/storage/vetDocsFolder.ts`, `src/components/HealthReferencePanel.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `APP_LOCALE = 'en-US'`, `APP_LOCALE_METADATA`, `normalizeBcp47LanguageTag`, `extractBaseLanguageCode` — *Application code and translation baseline must remain explicitly typed as English (United States) `en-US`.*
- `index.html` must contain `<html lang="en-US">` — *Root HTML document language must declare English USA (`en-US`).*
- `vite.config.ts` must contain `lang: 'en-US'` — *PWA web app manifest must declare `lang: "en-US"`.*
- `src/domain/healthReference.ts` must contain `DEFAULT_PREFERRED_WIKI_SOURCES`, `DEFAULT_ALLOWED_WIKI_LANGUAGES`, `doesWikiLanguageMatchAllowed`, `normalizeAllowedWikiLanguages`, `findMatchingPreferredWikiSource`, `sortHealthWikiReferencesWithPreferred` — *Preferred sources (Merck, global federal ag/vet agencies, global universities) and configurable multi-language English filtering must remain intact.*
- `src/storage/vetDocsFolder.ts` must contain `PREFERRED_WIKI_SOURCES_LS_KEY`, `ALLOWED_WIKI_LANGUAGES_LS_KEY`, `readPreferredWikiSources`, `readAllowedWikiLanguages`, `setAllowedWikiLanguages` — *Custom preferred wiki sources and multi-language wiki filters must persist locally with built-in locking.*
- `src/components/HealthReferencePanel.tsx` must contain `Preferred Wiki Sources`, `findMatchingPreferredWikiSource`, `handleAddPreferredSource`, `APP_LOCALE` — *Health Reference panel must surface preferred source badges, language requirements, and preferred source management.*

**Restoration Playbook if Overwritten:**
1. Restore `APP_LOCALE = 'en-US'` and BCP 47 helpers in `src/domain/models.ts`, `<html lang="en-US">` in `index.html`, and `lang: 'en-US'` in `vite.config.ts`.
2. Restore `DEFAULT_PREFERRED_WIKI_SOURCES`, `DEFAULT_ALLOWED_WIKI_LANGUAGES`, and language/preferred matching + sorting in `src/domain/healthReference.ts`.
3. Restore `readPreferredWikiSources`/`readAllowedWikiLanguages`/`setAllowedWikiLanguages` in `src/storage/vetDocsFolder.ts` and UI controls in `src/components/HealthReferencePanel.tsx`.

### IMP-058: Breeding Calendar Moon/Holiday/Weather Overlays, Mileage & Tax Report Log & Personal Barn Journal

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Add offline moon-phase and holiday markers plus an optional online 7-day weather forecast strip to the Breeding Calendar, track IRS-deductible farm/show mileage with annual tax reports, and add a date-organized Personal Barn Journal with…
- **Summary:** Introduces pure TypeScript `src/domain/breedingCalendar.ts` (synodic moon-phase engine, Gregorian Easter & US/seasonal holiday calculator, monthly calendar grid builder, WMO code mapping) paired with strictly opt-in Open-Meteo client `src/storage/weatherForecast.ts` and `src/components/BreedingCalendarPanel.tsx`…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/breedingCalendar.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/journal.ts`, `src/storage/weatherForecast.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/BreedingCalendarPanel.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/JournalScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/breedingCalendar.test.ts`, `src/domain/__tests__/mileageTaxLog.test.ts`, `src/domain/__tests__/journal.test.ts`

**Automated Invariants Checked:**
- `src/domain/breedingCalendar.ts` must contain `computeMoonPhaseForDateIso`, `getHolidaysForYear`, `buildBreedingCalendarMonth`, `formatTemperatureForUnit` — *Pure TypeScript moon-phase, holiday, and monthly calendar computation must stay DOM-free and UTC-deterministic.*
- `src/storage/weatherForecast.ts` must contain `searchWeatherLocations`, `fetchWeeklyWeatherForecast`, `clearWeatherForecastCache` — *Optional Open-Meteo 7-day forecast client must respect connectivity checks, cache TTL, and reset clearing.*
- `src/domain/mileageTaxLog.ts` must contain `computeMileageLogDeductionCents`, `evaluateAnnualMileageTaxSummary`, `exportMileageTaxCsv`, `generateAnnualMileageTaxHtml` — *IRS mileage tax deduction calculations and formula/HTML-escaped annual exports must remain pure TypeScript.*
- `src/domain/journal.ts` must contain `normalizeJournalEntry`, `filterAndSearchJournalEntries`, `groupJournalEntriesByMonthAndDate`, `exportJournalMarkdown`, `generateJournalHtml` — *Personal Barn Journal search, grouping, tag normalization, and exports must remain DOM-free and AST-sanitized.*
- `src/storage/webSqliteAdapter.ts` must contain `SQLITE_SCHEMA_VERSION`, `mileage_logs`, `journal_entries` — *SQLite schema must create and migrate mileage_logs and journal_entries tables atomically.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveMileageLog`, `deleteMileageLog`, `saveJournalEntry`, `deleteJournalEntry` — *Store must expose persisted CRUD mutators for mileage logs and journal entries.*
- `src/components/routes/journal.tsx` must contain `JournalScreen`, `id: 'journal'` — *The journal stays a lazily loaded route of its own; the shell keeps the route id and never the screen, so the note editor is not in boot.*

**Restoration Playbook if Overwritten:**
1. Restore types (`MileageLog`, `JournalEntry`, `WeatherForecastSettings`) in `src/domain/models.ts` plus pure engines `breedingCalendar.ts`, `mileageTaxLog.ts`, and `journal.ts`.
2. Restore `src/storage/weatherForecast.ts`, SQLite schema v8 (`mileage_logs`, `journal_entries`) in `webSqliteAdapter.ts`, and CRUD actions in `useBarnStore.ts`.
3. Restore `BreedingCalendarPanel.tsx` in `BreedingScreen.tsx`, `MileageTaxPanel.tsx` in `EconomicsLedgerScreen.tsx`, and `JournalScreen.tsx` at route `journal` in `App.tsx`.

### IMP-059: The Judge's Notebook (Dedicated Show Judge Module)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Species & Herd UX (`species-ux`)
- **Origin:** Session Improvement
- **User Goal:** Add an optional module for show judges to manage assigned show dates, club contacts, travel mileage, judging expenses, bid statuses, and judging contracts.
- **Summary:** Introduces optional show-judge models (`enableJudgeNotebook`, `JudgeClubContact`, `JudgeAssignment`, `JudgeExpense`) in `src/domain/models.ts`; implements pure TypeScript DOM-free engine `src/domain/judgeNotebook.ts` (normalizers, draft factories, double-booking date conflict detection, `MileageLog`-integrated…
- **Tracked Files:** `src/domain/models.ts`, `src/domain/judgeNotebook.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupArchive.ts`, `src/domain/backupStatus.ts`, `src/domain/backupVault.ts`, `src/domain/sampleData.ts`, `src/domain/speciesMigration.ts`, `src/domain/dataHealthCheck.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/JudgeNotebookScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/judgeNotebook.test.ts`

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `enableJudgeNotebook?: boolean`, `JudgeClubContact`, `JudgeAssignment`, `JudgeExpense` — *BarnSettings must preserve the optional enableJudgeNotebook flag alongside Judge domain interfaces.*
- `src/domain/judgeNotebook.ts` must contain `detectJudgeDateConflicts`, `evaluateJudgeAssignmentFinancials`, `summarizeJudgeNotebook`, `exportJudgeAssignmentsCsv`, `generateJudgeContractHtml`, `generateJudgeSummaryReportHtml` — *Pure TypeScript Judge Notebook conflict checks, mileage/expense calculations, CSV exports, and XSS-safe HTML contracts must remain DOM-free.*
- `src/storage/webSqliteAdapter.ts` must contain `SQLITE_SCHEMA_VERSION = 10`, `judge_clubs`, `judge_assignments`, `judge_expenses` — *SQLite schema v9 must create and migrate judge_clubs, judge_assignments, and judge_expenses.*
- `src/storage/sqliteSnapshotReaders.ts` must contain `enableJudgeNotebook` — *Snapshot reads must hydrate enableJudgeNotebook from barn_settings, since the settings row is now mapped in the snapshot readers.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveJudgeClub`, `deleteJudgeClub`, `saveJudgeAssignment`, `deleteJudgeAssignment`, `saveJudgeExpense`, `deleteJudgeExpense` — *Store must expose outbox-tracked CRUD mutators for Judge clubs, assignments, and expenses.*
- `src/components/JudgeNotebookScreen.tsx` must contain `JudgeNotebookScreen`, `detectJudgeDateConflicts`, `generateJudgeContractHtml`, `PrintPreviewModal` — *JudgeNotebookScreen must provide the opt-in gate, conflict alerts, financial tabs, and printable contract preview.*
- `src/components/routes/judge.tsx` must contain `JudgeNotebookScreen`, `id: 'judge'` — *The Judge’s Notebook stays a lazily loaded route of its own, so an optional module costs nothing until a judge opens it.*

**Restoration Playbook if Overwritten:**
1. Restore Judge types and `enableJudgeNotebook` in `src/domain/models.ts` plus pure engine `src/domain/judgeNotebook.ts`.
2. Restore SQLite schema v9 tables (`judge_clubs`, `judge_assignments`, `judge_expenses`) in `webSqliteAdapter.ts` and sync/export wiring.
3. Restore CRUD methods in `useBarnStore.ts`, `JudgeNotebookScreen.tsx`, Settings toggle, Dashboard launcher, and route `judge` in `App.tsx`.

### IMP-060: Optional Cloud App-Folder Sync (Google Drive AppFolder / OneDrive AppRoot) & 403/507 Quota Circuit Breaker

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Support strictly optional app-folder cloud delta sync with tight-storage incremental chunking and an immediate 403/507 quota circuit breaker that protects local IndexedDB writes.
- **Summary:** Adds strictly opt-in personal cloud sync (`enabled: false` by default, zero Firebase, zero `.env` secrets) targeting isolated Google Drive `appDataFolder` and OneDrive `special/approot` directories using memory-only OAuth tokens and PKCE;…
- **Tracked Files:** `src/domain/cloudAppFolderSync.ts`, `src/storage/cloudAppFolderSync.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/cloudAppFolderSync.test.ts`, `src/storage/__tests__/cloudAppFolderSync.test.ts`

**Automated Invariants Checked:**
- `src/domain/cloudAppFolderSync.ts` must contain `planIncrementalCloudDeltaChunks`, `classifyCloudHttpResponse`, `tripCloudQuotaCircuitBreaker`, `selectRollingCloudBackupsToPrune`, `shouldRunAutomatedCloudSync` — *Pure TypeScript incremental delta chunk planner, HTTP 403/507 classifier, circuit breaker state machine, and rolling backup pruner must remain DOM-free.*
- `src/storage/cloudAppFolderSync.ts` must contain `memoryTokensByProvider`, `createGoogleDriveAppFolderTransport`, `createOneDriveAppRootTransport`, `runCloudAppFolderSync` — *Cloud app-folder transport must keep OAuth tokens strictly in JS memory, isolate appDataFolder/approot, and never block or roll back local IndexedDB writes.*
- `src/hooks/useWorkspaceStore.ts` must contain `executeCloudAppFolderSync`, `scheduleBackgroundCloudSync`, `resetAndRetryCloudSync`, `dismissCloudCircuitBreakerWarning` — *Store must schedule non-blocking background cloud delta sync after outbox commits and expose manual sync, reset-and-retry, and warning dismissal controls.*
- `src/components/CloudAppFolderSyncPanel.tsx` must contain `CloudAppFolderSyncPanel`, `Reset Circuit Breaker`, `Sync Cloud App-Folder Now` — *Cloud App-Folder Sync panel must provide opt-in provider/token controls, tight-storage chunk indicators, and circuit breaker reset actions.*
- `src/App.tsx` must contain `store.cloudSyncState.circuitBreaker.tripped`, `store.dismissCloudCircuitBreakerWarning` — *App shell must display the persistent global 403/507 quota circuit breaker warning banner and wire cloud sync state into ImportExportHubScreen and SettingsAndSyncScreen.*
- `src/components/routes/importExport.tsx` must contain `cloudSyncState={store.cloudSyncState}` — *The hub route still receives the live cloud-sync state, so the persistent 403/507 circuit-breaker warning cannot disappear with the move.*

**Restoration Playbook if Overwritten:**
1. Restore pure chunking, HTTP 403/507 classification, and circuit breaker state helpers in `src/domain/cloudAppFolderSync.ts`.
2. Restore memory-only OAuth token store, Google Drive/OneDrive transports, and cross-tab-locked coordinator in `src/storage/cloudAppFolderSync.ts`.
3. Restore non-blocking `scheduleBackgroundCloudSync`, `CloudAppFolderSyncPanel.tsx`, and global persistent circuit breaker warning banner in `useBarnStore.ts`, `ImportExportHubScreen.tsx`, `SettingsAndSyncScreen.tsx`, and `App.tsx`.

### IMP-061: Developer Console Tabbed Reorganization, Collapsible Subunits & OPFS/Runtime Telemetry

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Optimize the developer page, identify and surface unadded useful internal tools, organize the workspace into clean tabbed and collapsible subunits with a header Open All toggle to improve UI/UX.
- **Summary:** Reorganizes "The Development" (`DevelopmentScreen.tsx`) with an always-open title header containing an "Open All Sections / Collapse All Sections" toggle, 4 segmented workspace tabs (`Storage & OPFS`, `Runtime & Sync`, `Logs & Support`, `Maintenance & Resets`), and 15 individually collapsible subunits…
- **Tracked Files:** `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/storage/storageProbes.ts`, `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/domain/developmentGuardrails.ts` must contain `DEVELOPER_CONSOLE_TABS`, `DEVELOPER_CONSOLE_SUBUNIT_IDS`, `createDefaultSubunitOpenMap`, `normalizeDeveloperConsoleTab`, `computeSnapshotCollectionFootprint` — *Pure TypeScript developer console tab registry, 15-subunit collapsible state helpers, and 20-collection snapshot footprint calculator must remain DOM-free.*
- `src/storage/storageProbes.ts` must contain `getTrackedActiveResourceCounts` — *Storage probes must expose live IDB connection/transaction, BroadcastChannel, and Web Lock resource counts for runtime inspection.*
- `src/storage/opfsStorage.ts` must contain `inspectOpfsNamespaces`, `getActiveOpfsHandleCount`, `getActiveTempFiles` — *OPFS storage adapter must expose read-only namespace inspection across /tmp, /backups, and /archives alongside live OPFS handle counters.*
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `visibleSections`, `collapsible` — *DiagnosticsAndSupportPanel must support section filtering (`all`, `logs-and-support`, `maintenance`) and optional collapsible outer wrapping without breaking standalone rendering.*
- `src/components/DevelopmentScreen.tsx` must contain `DEVELOPER_CONSOLE_TABS`, `DEVELOPER_CONSOLE_SUBUNIT_IDS`, `createDefaultSubunitOpenMap`, `Open All Sections`, `inspectOpfsNamespaces`, `computeSnapshotCollectionFootprint`, `detectCurrentBrowserCompatibility`, `getTrackedActiveResourceCounts` — *DevelopmentScreen must keep the title header open with an Open All Sections toggle, make all 15 subunits collapsible, and surface OPFS inspection, snapshot footprint, browser…*
- `src/components/routes/importExport.tsx` must contain `syncOperations={store.syncOperations}`, `backupSyncStatus={store.backupSyncStatus}` — *The hub route still receives the live outbox and backup-folder status, so the developer console’s telemetry is wired from the route that renders it.*

**Restoration Playbook if Overwritten:**
1. Restore `DEVELOPER_CONSOLE_TABS`, `DEVELOPER_CONSOLE_SUBUNIT_IDS`, `createDefaultSubunitOpenMap`, `normalizeDeveloperConsoleTab`, and `computeSnapshotCollectionFootprint` in `src/domain/developmentGuardrails.ts`.
2. Restore `getTrackedActiveResourceCounts` in `src/storage/storageProbes.ts`, plus `getActiveOpfsHandleCount`, `getActiveTempFiles`, and `inspectOpfsNamespaces` in `src/storage/opfsTempStream.ts` and `src/storage/opfsStorage.ts`.
3. Restore `visibleSections` and `collapsible` props in `src/components/DiagnosticsAndSupportPanel.tsx`, the collapsible 15-subunit tabbed workspace layout + header Open All toggle + telemetry cards in `src/components/DevelopmentScreen.tsx`, and live sync props in `src/App.tsx`.

### IMP-062: Alpha-to-Release Optimization: CI & Android APK Hardening, IndexedDB Quota Recovery, Print Stage XSS Sanitization & Sub-500kB Bundle Splits

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Prepare The Free Pedigree Project from Alpha to release with zero new features by fixing highest-risk CI, storage, security, and cold-start bundle bottlenecks while guaranteeing bootability.
- **Summary:** Restores clean `.env.example` (IMP-008/IMP-052); scopes `NODE_ENV: production` strictly to the Vite build step in `.github/workflows/build-android-apk.yml` so `npm install` never skips `devDependencies` (`vitest`, `tsx`, `typescript`, `vite-plugin-pwa`);…
- **Tracked Files:** `.env.example`, `.github/workflows/build-android-apk.yml`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt`, `src/storage/webSqliteAdapter.ts`, `src/components/PrintPreviewModal.tsx`, `src/domain/backupVault.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `vite.config.ts`, `src/utils/__tests__/printPreviewHelpers.test.ts`, `src/domain/__tests__/releaseReadiness.test.ts`

**Automated Invariants Checked:**
- `.github/workflows/build-android-apk.yml` must contain `Install PWA dependencies & run verification suite`, `Build production PWA bundle (root path)`, `NODE_ENV: production` — *Android APK CI must install devDependencies without NODE_ENV=production and apply NODE_ENV=production strictly to the Vite production build step.*
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt` must contain `resolvedPath == "status.json"` — *Android WebView asset handler must serve status.json with Cache-Control: no-cache alongside version.json.*
- `src/storage/webSqliteAdapter.ts` must contain `executeIdbWriteWithQuotaRecovery`, `purgeOpfsTmp` — *Primary IndexedDB writes must catch QuotaExceededError, purge OPFS /tmp and non-essential fallback caches, and retry once before failing.*
- `src/features/document-export/printStagePresenters.ts` must contain `sanitizePrintStageHtml` — *Print stage mounting must strip executable tags, inline event handlers and dangerous URLs before any surface inserts printable HTML into the page.*
- `src/domain/backupVault.ts` must contain `from '@engine/binaryEncoding'` — *backupVault.ts must import binary encoding helpers directly from binaryEncoding.ts instead of pulling backupArchive.ts into the startup graph.*
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `loadImprovementRegistryModule`, `import('../domain/improvementRegistry')` — *DiagnosticsAndSupportPanel must lazy-load the 200+ kB improvementRegistry manifest on demand instead of bloating DevelopmentScreen.*
- `vite.config.ts` must contain `storage-sqlite`, `domain-backups`, `improvement-registry`, `includeDependenciesRecursively: false` — *Rolldown codeSplitting must isolate app storage, backup, domain, and registry chunks with includeDependenciesRecursively: false so no chunk exceeds 500 kB.*

**Restoration Playbook if Overwritten:**
1. Keep `.env.example` clean, keep `NODE_ENV: production` scoped only to `npm run build` in `.github/workflows/build-android-apk.yml`, and preserve `resolvedPath == "status.json"` no-cache handling in `PedigreeAssetPathHandler.kt`.
2. Preserve `executeIdbWriteWithQuotaRecovery` in `src/storage/webSqliteAdapter.ts` and `sanitizePrintStageHtml` in `src/features/document-export/printStagePresenters.ts`.
3. Keep `backupVault.ts` importing from `./binaryEncoding`, keep dynamic imports of `geneticsEngine`, `syncAndExports`, and `weatherForecast` in `src/hooks/useBarnStore.ts`, keep lazy `loadImprovementRegistryModule` in `DiagnosticsAndSupportPanel.tsx`, and retain isolated Rolldown `codeSplitting` groups in `vite.config.ts`.

### IMP-063: Mobile Chrome Dev Preview Boot Memory Guard: Inline Sourcemap Stripping, Direct Lucide Icon ESM & Lazy Error-Boundary Export

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Fix mobile Chrome Preview iframe Aw Snap crashes on startup by eliminating excessive dev-mode JS parse memory and inline source map bloat.
- **Summary:** Adds dev-only `devInlineSourcemapStripPlugin` (stripping ~9.5 MB of base64 inline sourcemaps from served JS/CSS responses) and `devLucideDirectImportPlugin` + `optimizeDeps.exclude: ['lucide-react']` (rewriting `lucide-react` barrel imports to direct per-icon ESM files and eliminating the 3.72 MB monolithic icon…
- **Tracked Files:** `vite.config.ts`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `devInlineSourcemapStripPlugin`, `devLucideDirectImportPlugin`, `exclude: ['lucide-react']` — *Dev preview must strip multi-megabyte base64 inline sourcemaps and resolve lucide-react icons directly without pre-bundling all 1,600+ icons so mobile Chrome preview iframes do…*
- `src/components/CrashErrorBoundary.tsx` must contain `import('../domain/syncAndExports')` — *CrashErrorBoundary mounts at root and must load formatTimestampedBackupSlug dynamically on click rather than eagerly pulling syncAndExports into startup.*
  - Forbidden regression: `from '../domain/syncAndExports'`
- `src/components/DevelopmentErrorBoundary.tsx` must contain `import('../domain/syncAndExports')` — *DevelopmentErrorBoundary mounts in App.tsx and must load formatTimestampedBackupSlug dynamically on click rather than eagerly pulling syncAndExports into startup.*
  - Forbidden regression: `from '../domain/syncAndExports'`

**Restoration Playbook if Overwritten:**
1. Keep `devLucideDirectImportPlugin()`, `devInlineSourcemapStripPlugin()`, and `optimizeDeps.exclude: ['lucide-react']` in `vite.config.ts`.
2. Keep dynamic `import('../domain/syncAndExports')` inside crash log download handlers in `CrashErrorBoundary.tsx` and `DevelopmentErrorBoundary.tsx`.

### IMP-064: GitHub Pages Deployment, Subpath Routing & Search Engine Optimization (SEO)

- **Release Milestone:** Alpha 2 (`alpha-2`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Optimize all GitHub Pages for utility, setup, social preview cards, and search engine discoverability.
- **Summary:** Enhances GitHub Pages delivery and SEO discovery: configures GitHub repository description, homepage URL, and 16 topics; optimizes index.html with keyword-rich meta tags, canonical link, Open Graph preview tags, Twitter summary card, and Schema.org WebApplication structured data resolved from `%SITE_URL%` tokens…
- **Tracked Files:** `index.html`, `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, `.github/workflows/deploy-pages.yml`, `README.md`, `package.json`

**Automated Invariants Checked:**
- `index.html` must contain `%SITE_URL%`, `application/ld+json`, `og:image`, `twitter:card`, `rel="canonical"` — *index.html must maintain canonical, OpenGraph, Twitter card, and Schema.org structured data for SEO.*
- `public/robots.txt` must contain `User-agent: *`, `Sitemap: %SITE_URL%sitemap.xml` — *public/robots.txt must guide search crawlers to the sitemap.*
- `public/sitemap.xml` must contain `<loc>%SITE_URL%</loc>` — *public/sitemap.xml must define the canonical GitHub Pages location through the build-time site URL token.*
- `public/404.html` must contain `The Free Pedigree Project - GitHub Pages SPA Fallback` — *public/404.html must provide client-side route fallback for GitHub Pages.*
- `.github/workflows/deploy-pages.yml` must contain `workflow_dispatch`, `dist/robots.txt`, `dist/sitemap.xml` — *deploy-pages.yml must deploy from both main and release branches and verify SEO artifacts.*
- `package.json` must contain `"homepage": "https://askkim.github.io/Pedigree/"` — *package.json must state the official GitHub Pages homepage URL and stay the single authored source for every derived URL.*

**Restoration Playbook if Overwritten:**
1. Preserve SEO meta tags, canonical link, Open Graph, and JSON-LD structured data in `index.html`, keeping the absolute URLs as `%SITE_URL%` tokens.
2. Keep `public/robots.txt`, `public/sitemap.xml`, and `public/404.html` in place as `%SITE_URL%` / `%SITE_BASE%` templates; `scripts/siteIdentity.ts` fills them during the build.
3. Ensure `.github/workflows/deploy-pages.yml` has no `push` trigger — publishing is a `workflow_dispatch` press, since this copy becomes `release` and `main` is where AI Studio codes — and that it verifies `dist/robots.txt` and `dist/sitemap.xml`.
4. Keep `"homepage"` in `package.json` as the one authored site URL and live links in `README.md`; every other URL is derived from it.

### IMP-065: Boot Stability & Stale-Chunk Recovery: 504 Outdated-Dep Auto-Reload, Pre-Boot Error Separation & Safe EOF Sourcemap Stripping

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Eliminate transient first-load boot errors after updates or dev restarts that only disappear on manual refresh.
- **Summary:** Hardens startup resilience across 4 layers: (1) updates `stripDevSourceMapTrailer` and `devInlineSourcemapStripPlugin` in `vite.config.ts` to strip only true EOF `sourceMappingURL` trailers and guard `Content-Length` against encoded/chunked headers;…
- **Tracked Files:** `vite.config.ts`, `index.html`, `public/boot/guard.js`, `src/main.tsx`, `src/utils/lazyRoute.tsx`, `src/utils/__tests__/lazyRoute.test.ts`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `export function stripDevSourceMapTrailer`, `hasEncoding` — *Dev sourcemap stripping must only remove trailing EOF comments and skip Content-Length mutation on encoded responses.*
- `public/boot/guard.js` must contain `PREBOOT_RELOAD_KEY`, `attemptOneShotPreBootReload`, `handlePreBootTransientFetchFailure` — *Pre-boot guard must separate transient module fetch/504 glitches from real ES2018 browser incompatibility and recover via cooldown-guarded reload.*
- `src/main.tsx` must contain `hadActiveController`, `pedigree_dev_sw_cleanup_reload_ts` — *Dev startup must reload cleanly once if a stale Service Worker controller intercepted the initial boot.*
- `src/utils/lazyRoute.tsx` must contain `isRecoverableChunkError`, `attemptOneTimeChunkReload` — *Lazy route loader and RouteErrorBoundary must detect stale chunk / 504 errors and perform a guarded clean reload instead of retrying a permanently rejected ES module entry.*

**Restoration Playbook if Overwritten:**
1. Keep EOF-only `stripDevSourceMapTrailer` checks and `hasEncoding` guard in `vite.config.ts`.
2. Preserve `attemptOneShotPreBootReload`, `handlePreBootTransientFetchFailure`, capture-phase script `error`, and pre-boot `unhandledrejection` handlers in `public/boot/guard.js` (IMP-425 moved the boot guard out of the boot-locked `index.html`; the guard itself is unchanged).
3. Preserve `hadActiveController` reload guard in `src/main.tsx`.
4. Preserve `isRecoverableChunkError` and `attemptOneTimeChunkReload` in `src/utils/lazyRoute.tsx`.

### IMP-066: Alpha 3 Modular Core Primitives, Multi-Platform Storage Bridges, Decoupled @features/* Modules & Parameterized Android Wrapper

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Execute the modular architecture plan with strict three-layer boundaries, iOS/desktop/Android storage and print bridges, decoupled feature packages, and zero boot or Alpha 2 baseline regressions.
- **Summary:** Establishes `@engine/primitives/*` pure sanitization and crypto utilities; upgrades `@engine/bridge/*` with request-ID-correlated iOS `WKWebView` SQLite storage replies + timeouts (`ios-wrapper/BRIDGE_CONTRACT.md`), runtime Electron/Tauri `desktopBridgeAdapter.ts` delegation, and Android WebView two-frame…
- **Tracked Files:** `src/engine/primitives/index.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/crypto.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/desktopBridgeAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/nativeBridgeStorageAdapter.ts`, `src/features/csv-exporter/csvExporter.ts`, `src/features/backup-vault/portableVault.ts`, `src/features/document-export/htmlPrintPackage.ts`, `src/features/ics-calendar/icsBuilder.ts`, `src/features/ocr-parser/ocrTextPipeline.ts`, `src/app/ModuleHider.ts`, `src/app/pedigreeAppWiring.ts`, `src/hooks/useWorkspaceStore.ts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/settings.gradle.kts`, `ios-wrapper/BRIDGE_CONTRACT.md`

**Automated Invariants Checked:**
- `src/engine/primitives/sanitization.ts` must contain `isSafeObjectKey`, `sanitizeCsvFormulaCell`, `escapeSafeHtml` — *Shared pure sanitization helpers must live in @engine/primitives without DOM/Node or domain dependencies.*
- `src/engine/primitives/crypto.ts` must contain `fnv1a64Hex`, `sha256HexPure`, `wrapGenericEncryptedZip` — *Shared FNV-1a and SHA-256 primitives must live in @engine/primitives.*
- `src/engine/bridge/desktopBridgeAdapter.ts` must contain `detectDesktopShellType`, `createDesktopBridgeDelegates` — *Desktop Electron/Tauri runtime detection must remain dependency-free in @engine/bridge.*
- `src/engine/bridge/platformBridge.ts` must contain `DEFAULT_IOS_STORAGE_REPLY_GLOBAL`, `handleStorageBridgeResponse`, `openExternalUrl` — *PlatformBridge must support correlated iOS WKWebView storage replies and unified safe URL/desktop/Android routing.*
- `src/engine/storage/nativeBridgeStorageAdapter.ts` must contain `return caps.hasNativeBridge;`, `Native storage bridge is not configured` — *NativeBridgeStorageAdapter must verify caps.hasNativeBridge is active instead of accepting unbacked iOS signals.*
- `src/engine/storage/resilientStorageAdapter.ts` must contain `if (caps.requiresIosStorageBridge)`, `fnv1a64Hex` — *createResilientStorageAdapter must strictly route ios-wkwebview through native bridge storage rather than evictable IndexedDB/OPFS.*
- `src/features/csv-exporter/csvExporter.ts` must contain `exportRecordsToCsv`, `createCsvExporterFeatureModule` — *Decoupled CSV exporter must remain domain-agnostic in @features/csv-exporter.*
- `src/features/backup-vault/portableVault.ts` must contain `exportPortableVault`, `restorePortableVault`, `createBackupVaultFeatureModule` — *Decoupled SHA-256 verified portable vault must remain domain-agnostic in @features/backup-vault.*
- `src/features/document-export/htmlPrintPackage.ts` must contain `buildPrintableHtmlDocument`, `dispatchPrintPackage`, `createDocumentExportFeatureModule` — *Printable HTML packager must dispatch through IPlatformBridge without domain coupling.*
- `src/features/ics-calendar/icsBuilder.ts` must contain `buildGenericIcsCalendar`, `createIcsCalendarFeatureModule` — *RFC 5545 calendar builder must accept generic events without livestock domain coupling.*
- `src/features/ocr-parser/ocrTextPipeline.ts` must contain `groupWordBoxesIntoLines`, `extractStructuredFieldsFromOcr`, `createOcrParserFeatureModule` — *OCR line/field extraction pipeline must remain schema-driven and domain-agnostic.*
- `src/app/moduleHiderIds.ts` must contain `evans-export`, `backup-vault` — *PEDIGREE_APP_CONFIG must stay lightweight so useBarnStore startup does not pull ZIP or SQLite WASM engines.*
  - Forbidden regression: `fflate`, `sql.js`
- `src/app/pedigreeAppWiring.ts` must contain `exportAnimalCsvFromStorage`, `exportPedigreePortableVault`, `printPedigreeDocument`, `buildPedigreeTasksIcsFeed`, `extractPedigreeOcrSummary` — *@app/pedigreeAppWiring.ts is the sole composition layer connecting domain configs to @features/* and @engine/*.*
- `android-wrapper/app/build.gradle.kts` must contain `minSdk = 26`, `pedigree.wrapper.appName`, `pedigree.wrapper.debugPrefsName`, `pedigree.wrapper.diagnosticsClipLabel`, `pedigree.wrapper.defaultExportFilename` — *Android wrapper must preserve minSdk = 26 and Gradle property parameterization.*
- `ios-wrapper/BRIDGE_CONTRACT.md` must contain `NATIVE_STORAGE_OP`, `__platformBridgeStorageReceive`, `.applicationSupportDirectory` — *iOS WKWebView SQLite storage bridge protocol must remain documented for native Apple shell implementations.*

**Restoration Playbook if Overwritten:**
1. Restore `@engine/primitives/*`, `@engine/bridge/desktopBridgeAdapter.ts`, and request-ID-correlated iOS storage reply handling in `@engine/bridge/platformBridge.ts`.
2. Keep strict `caps.hasNativeBridge` verification in `NativeBridgeStorageAdapter` and anti-eviction routing in `createResilientStorageAdapter`.
3. Preserve all six decoupled `@features/*` modules (`csv-importer`, `csv-exporter`, `backup-vault`, `document-export`, `ics-calendar`, `ocr-parser`) and `@app/pedigreeAppConfig.ts` + `@app/pedigreeAppWiring.ts` composition wiring.
4. Maintain Gradle `pedigree.wrapper.*` parameterization and `minSdk = 26` in `android-wrapper/app/build.gradle.kts`.

### IMP-067: Modularity Baseline: Boot-Entry Lock, 100% Extraction Inventory & Pure Shared Primitives Decoupling

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Lock boot/entry stability, classify 100% of shared vs domain modules, and extract pure content-agnostic primitives from remaining shared src/domain and src/utils modules without breaking Alpha 2 exports.
- **Summary:** Establishes immutable boot-entry SHA-256 lock checksums (`BOOT_ENTRY_LOCK_CHECKSUMS`) for `src/main.tsx`, `src/App.tsx`, and `index.html`; classifies 100% of non-test modules across `src/domain/`, `src/features/`, `src/app/`, `src/storage/`, and `src/utils/` in `EXTRACTION_INVENTORY.md` (recording the hygiene-plan…
- **Tracked Files:** `EXTRACTION_INVENTORY.md`, `ROADMAP.md`, `src/domain/improvementRegistry.ts`, `src/engine/primitives/index.ts`, `src/engine/primitives/crypto.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/themeColor.ts`, `src/engine/primitives/qrCodec.ts`, `src/engine/primitives/genericSync.ts`, `src/engine/primitives/genericRegistries.ts`, `src/engine/primitives/deviceCapabilityProfile.ts`, `src/engine/primitives/pdfDocumentExtractor.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/domain/importers/pdfScanExtractor.ts`, `src/app/pedigreeAppWiring.ts`, `src/utils/es2018Shims.ts`, `src/utils/useVirtualWindow.ts`, `src/utils/lazyRoute.tsx`, `src/domain/__tests__/modularLayerArchitecture.test.ts`

**Automated Invariants Checked:**
- `EXTRACTION_INVENTORY.md` must contain `temporary root plan`, `extractable-engine`, `extractable-feature`, `extractable-ui-util`, `pedigree-domain` — *Extraction inventory must record that the temporary root plans were absorbed and classify 100% of non-test source files.*
- `src/domain/improvementRegistry.ts` must contain `export const BOOT_ENTRY_LOCK_CHECKSUMS`, `src/main.tsx`, `src/App.tsx`, `index.html` — *Boot-entry SHA-256 lock checksums must remain registered to protect active boot stability.*
- `src/engine/primitives/index.ts` must contain `./themeColor`, `./qrCodec`, `./genericSync`, `./genericRegistries`, `./deviceCapabilityProfile`, `./pdfDocumentExtractor` — *Pure content-agnostic Phase 2 primitives must stay exported from @engine/primitives.*
- `src/engine/codecs/archiveAndCsvUtils.ts` must contain `@engine/primitives/sanitization`, `@engine/primitives/genericRegistries` — *archiveAndCsvUtils.ts must depend solely on content-agnostic @engine/primitives contracts.*
- `src/app/pedigreeAppWiring.ts` must contain `wrapPedigreeEncryptedZip`, `PEDIGREE_P2P_WIRE_CONFIG`, `buildPedigreeRecordDeepLink`, `getPedigreeHeavyZipGate` — *@app/pedigreeAppWiring.ts must inject Pedigree defaults into pure @engine/primitives helpers.*
- `src/utils/es2018Shims.ts` must contain `__coreEs2018Shim` — *Reusable ES2018 shims must stay free of domain-specific internal marker names.*
  - Forbidden regression: `__pedigreeEs2018Shim`
- `src/utils/lazyRoute.tsx` must contain `configureLazyRouteDefaults`, `ChunkReloadOptions` — *lazyRoute.tsx must expose parameterized reload defaults and domain-neutral fallback UI copy.*
  - Forbidden regression: `Back to All Species`

**Restoration Playbook if Overwritten:**
1. Preserve `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/improvementRegistry.ts` and boot-lock verification tests in `src/domain/__tests__/modularLayerArchitecture.test.ts`.
2. Keep all pure content-agnostic primitives under `src/engine/primitives/*` and thin Alpha 2 compatibility facades in `src/domain/*`.
3. Keep 100% file-by-file module classifications synchronized in `EXTRACTION_INVENTORY.md` and domain wiring in `@app/pedigreeAppWiring.ts`.
4. Preserve domain-neutral markers and parameterized defaults in `src/utils/es2018Shims.ts`, `src/utils/useVirtualWindow.ts`, and `src/utils/lazyRoute.tsx`.

### IMP-068: AI Studio GitHub Import Fast-Boot, Compact Initial Output & Cold-Start Optimizations

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Speed up AI Studio startup when importing from GitHub, keep prompts/master_system_prompt.md mandatory, and reduce initial screen output.
- **Summary:** Adds Section 0 (AI Studio GitHub Import Fast-Boot & Compact Output) to `AGENTS.md` so GitHub imports always read `prompts/master_system_prompt.md`, declare pre-configured AI Studio runtime facts (Node/npm, `0.0.0.0:3000`, `hmr: false`, browser `sql.js`, zero env vars), skip non-boot docs and full `npm test`/`tsc…
- **Tracked Files:** `AGENTS.md`, `.npmrc`, `vite.config.ts`, `src/domain/__tests__/releaseReadiness.test.ts`

**Automated Invariants Checked:**
- `AGENTS.md` must contain `prompts/master_system_prompt.md`, `AI Studio GitHub Import Fast-Boot & Compact Output`, `Minimal Initial Screen Output`, `Ready: The Free Pedigree Project (port 3000).` — *AGENTS.md must enforce reading master_system_prompt.md, fast-boot skip rules on GitHub import, and compact 2-line initial screen output.*
- `.npmrc` must contain `legacy-peer-deps=true`, `audit=false`, `fund=false` — *.npmrc must disable npm audit and funding network calls to accelerate cold AI Studio dependency installation.*
- `vite.config.ts` must contain `reportCompressedSize: false` — *Vite must skip gzip size reporting on build and avoid eagerly pre-bundling lazy tesseract.js during dev startup.*
  - Forbidden regression: `'tesseract.js',`

**Restoration Playbook if Overwritten:**
1. Keep Section 0 (`AI Studio GitHub Import Fast-Boot & Compact Output`) and the mandatory `prompts/master_system_prompt.md` directive at the top of `AGENTS.md`.
2. Keep `legacy-peer-deps=true`, `audit=false`, and `fund=false` in `.npmrc`.
3. Keep `reportCompressedSize: false` and omit `tesseract.js` from `optimizeDeps.include` in `vite.config.ts`.

### IMP-069: Alpha 3 Modularity Remediation: Full Utils Decoupling, IPlatformBridge Context DI, iOS SQLite Backing Seam & Boundary Guardrails

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Close all remaining modularity gaps after Phase 1 DI rollout: decouple src/utils/*, remove all concrete pedigreeBridge imports from components/utils/storage, route iOS WKWebView SQLite persistence through NativeBridgeStorageAdapter, fix…
- **Summary:** Decouples `src/utils/lazyRoute.tsx` (`app_chunk_reload_ts`, `--ui-*` CSS aliases in `src/index.css`, injectable diagnostic hooks), `src/utils/webFileActions.ts` (`configureWebFileBridge`), `src/utils/webPdfActions.ts` -> `src/app/pedigreePdfActions.ts`, and `src/utils/googleCalendarClient.ts` ->…
- **Tracked Files:** `src/index.css`, `src/utils/lazyRoute.tsx`, `src/utils/webFileActions.ts`, `src/utils/webPdfActions.ts`, `src/utils/googleCalendarClient.ts`, `src/app/PlatformBridgeContext.tsx`, `src/app/pedigreePdfActions.ts`, `src/app/pedigreeCalendarClient.ts`, `src/app/pedigreeAppWiring.ts`, `src/engine/bridge/platformBridge.interface.ts`, `src/native/pedigreeBridge.ts`, `src/storage/storageProtection.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/components/HealthReferencePanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `EXTRACTION_INVENTORY.md`

**Automated Invariants Checked:**
- `src/app/PlatformBridgeContext.tsx` must contain `PlatformBridgeProvider`, `usePlatformBridge` — *UI components must consume IPlatformBridge via React Context rather than importing concrete pedigreeBridge.*
- `src/utils/webFileActions.ts` must contain `configureWebFileBridge`, `NativeExportBridge` — *webFileActions.ts must stay decoupled from concrete pedigreeBridge globals.*
  - Forbidden regression: `pedigreeBridge`
- `src/app/pedigreeAppWiring.ts` must contain `initializePedigreeRuntimeDefaults`, `createPedigreeDomainStorageAdapter`, `NativeBridgeStorageAdapter` — *Composition root must wire runtime defaults and route iOS WKWebView SQLite persistence through NativeBridgeStorageAdapter.*
- `src/storage/webSqliteAdapter.ts` must contain `backingStore?: IStorageAdapter` — *WebSqliteAdapter must support an injected IStorageAdapter backing store for iOS anti-eviction routing.*

**Restoration Playbook if Overwritten:**
1. Preserve `PlatformBridgeProvider` in `src/App.tsx` and `usePlatformBridge()` across UI components.
2. Keep `configureLazyRouteDefaults`, `configureWebFileBridge`, and `configureStorageProtectionBridge` wired in `src/app/pedigreeAppWiring.ts`.
3. Keep `backingStore?: IStorageAdapter` in `src/storage/webSqliteAdapter.ts` and `createPedigreeDomainStorageAdapter` in `src/app/pedigreeAppWiring.ts`.

### IMP-070: Alpha 3 Modularity Hardening: iOS Backing-Store Write Guard, True Utils Isolation, Zero-Cycle Gate, Core Typecheck & Wrapper Contracts

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Review the completed Alpha 3 modularity rollout, fix missed runtime bugs and boundary leaks, eliminate circular dependencies, harden core storage/bridge adapters, and add an isolated core build profile.
- **Summary:** Fixes a critical `WebSqliteAdapter` persistence bug where `persistToDiskLocked` and `findRecoveredBackupSnapshot` short-circuited on `!getSafeIndexedDb()` before checking `this.backingStore` (verified with an end-to-end no-IDB SQLite WASM round-trip test over `NativeBridgeStorageAdapter`);…
- **Tracked Files:** `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/nativeBackingStore.test.ts`, `src/app/PlatformBridgeContext.tsx`, `src/utils/canvasUtils.ts`, `src/utils/webPdfActions.ts`, `src/utils/googleCalendarClient.ts`, `src/utils/webFileActions.ts`, `src/utils/es2018Shims.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncOutbox.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/bridge/desktopBridgeAdapter.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/sqliteWasmStorageAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/photoHydration.ts`, `src/engine/index.ts`, `src/engine/codecs/index.ts`, `src/engine/sync/index.ts`, `tsconfig.engine.json`, `package.json`, `apple-wrapper/BRIDGE_CONTRACT.md`, `apple-wrapper/WKWebViewSQLiteContract.md`, `desktop-wrapper/BRIDGE_CONTRACT.md`, `desktop-wrapper/INSTALLER_TARGETS.md`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `EXTRACTION_INVENTORY.md`

**Automated Invariants Checked:**
- `src/storage/webSqliteAdapter.ts` must contain `(!this.backingStore && !getSafeIndexedDb())` — *WebSqliteAdapter must never silently drop writes into ephemeral mode when backingStore is configured without IndexedDB.*
- `src/utils/webFileActions.ts` must contain `configureWebFileRuntime`, `WebFileRuntimeHooks` — *Extractable UI utilities in src/utils/ must never import legacy pedigree-domain modules from src/storage/.*
  - Forbidden regression: `../storage/`
- `tsconfig.engine.json` must contain `src/engine/index.ts`, `src/features/**/*.ts`, `src/utils/*.ts` — *Isolated tsconfig.engine.json profile (npm run verify:engine) proves the extractable framework compiles with zero domain/app/storage dependencies.*
- `package.json` must contain `"verify:engine": "tsc -p tsconfig.engine.json --noEmit"` — *package.json must expose verify:engine for isolated framework compilation checks.*
- `src/domain/__tests__/modularLayerArchitecture.test.ts` must contain `enforces zero circular dependencies across core, features, app, utils, and storage` — *Automated boundary suite must fail on any circular dependency or src/utils/* storage import.*

**Restoration Playbook if Overwritten:**
1. Keep `(!this.backingStore && !getSafeIndexedDb())` guards in `src/storage/webSqliteAdapter.ts` and preserve `src/storage/__tests__/nativeBackingStore.test.ts`.
2. Keep `configureWebFileRuntime`, `configureGoogleCalendarClient`, and `src/utils/canvasUtils.ts` decoupled from `src/storage/*` and wired in `src/app/pedigreeAppWiring.ts`.
3. Keep `tsconfig.engine.json`, `npm run verify:engine`, and the zero-cycle test in `src/domain/__tests__/modularLayerArchitecture.test.ts`.

### IMP-071: Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Review the modularity rollout, fix gaps after the `@core` → `@engine` migration, avoid the term "core" (reserved for the Core Pedigree brand), and add automated enforcement.
- **Summary:** Moves `binaryEncoding` and `archiveAndCsvUtils` into `src/engine` (shims remain in `src/domain`); renames `src/core/` to `src/domain/` (`@domain`) with the `App.tsx` boot-lock checksum updated; adds `npm run verify:layers` (`scripts/audit-layers.ts`, shrinking-allowlist ratchet) in CI alongside `verify:engine`;…
- **Tracked Files:** `src/engine/binaryEncoding.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/codecs/textFormats.ts`, `scripts/audit-layers.ts`, `scripts/layer-allowlist.json`, `tsconfig.engine.json`, `package.json`, `.github/workflows/ci.yml`, `EXTRACTION_INVENTORY.md`

**Automated Invariants Checked:**
- `src/engine/index.ts` must contain `'./binaryEncoding'`, `'./codecs/archiveAndCsvUtils'` — *The engine must never import from the domain layer.*
  - Forbidden regression: `../domain/`
- `src/engine/codecs/textFormats.ts` must contain `escapeCsvCell`, `escapeCsvCellWithLimit`, `escapeIcsText`, `formatIcsAlarmTrigger` — *CSV and ICS encoders must have a single shared implementation.*
- `package.json` must contain `"verify:layers": "tsx scripts/audit-layers.ts"` — *package.json must expose verify:layers.*
- `.github/workflows/ci.yml` must contain `npm run verify:layers`, `npm run verify:engine` — *CI must run the layer audit and the isolated engine typecheck.*

**Restoration Playbook if Overwritten:**
1. Keep implementations of `binaryEncoding`, `archiveAndCsvUtils` and `textFormats` under `src/engine/` with only re-export shims in `src/domain/`.
2. Keep `scripts/audit-layers.ts` and `scripts/layer-allowlist.json` (entries may only be removed) and run them in CI.
3. Use `@domain` / `src/domain/` for pedigree domain logic; never reintroduce "core" in layer names.

### IMP-072: Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Add an automated temp-directory extraction rehearsal proving @engine, @features, and src/utils compile standalone without domain/app/storage files, and add direct engine codec unit tests.
- **Summary:** Adds `scripts/rehearse-engine-extraction.ts` (`npm run verify:extraction`) which copies `src/engine`, `src/features`, `src/utils`, `tsconfig.json`, and `tsconfig.engine.json` into an isolated temp directory and runs `tsc -p tsconfig.engine.json --noEmit` with zero `src/domain`, `src/app`, `src/storage`, `src/hooks`,…
- **Tracked Files:** `scripts/rehearse-engine-extraction.ts`, `package.json`, `.github/workflows/ci.yml`, `src/engine/__tests__/textFormats.test.ts`

**Automated Invariants Checked:**
- `package.json` must contain `"verify:extraction": "tsx scripts/rehearse-engine-extraction.ts"` — *package.json must expose verify:extraction for isolated engine extraction rehearsal.*
- `.github/workflows/ci.yml` must contain `npm run verify:extraction` — *CI must run the isolated engine extraction rehearsal.*
- `scripts/rehearse-engine-extraction.ts` must contain `'src/engine'`, `'src/features'`, `'src/utils'`, `'tsconfig.engine.json'` — *Extraction rehearsal must compile engine, features, and utils without domain/app/storage.*

**Restoration Playbook if Overwritten:**
1. Keep `scripts/rehearse-engine-extraction.ts` and `"verify:extraction"` in `package.json` and `.github/workflows/ci.yml`.
2. Keep `src/engine/__tests__/textFormats.test.ts` testing `@engine/codecs/textFormats`.

### IMP-073: Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Improve modularity and workflows, verify boot and loading, optimize memory management, and reduce token use.
- **Summary:** Consolidates duplicated image-blob decoding, ObjectURL/bitmap teardown, and contrast-grayscale OCR canvas preprocessing into `src/utils/canvasUtils.ts` (`decodeBlobToCanvasSource`, `buildContrastGrayscaleCanvas`, `releaseCanvas`) across `pedigreeOcrScanner.ts`, `feedTagOcr.ts`, and `webImageOptimizer.ts`;…
- **Tracked Files:** `src/utils/canvasUtils.ts`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/webSqliteAdapter.ts`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `.github/workflows/build-android-apk.yml`, `.github/workflows/guardrails.yml`, `.github/workflows/export_repo_to_md.yml`

**Automated Invariants Checked:**
- `src/utils/canvasUtils.ts` must contain `decodeBlobToCanvasSource`, `buildContrastGrayscaleCanvas`, `releaseCanvas` — *Shared canvas/blob decode and OCR preprocessing helpers must remain centralized in src/utils/canvasUtils.ts.*
- `src/storage/webSqliteAdapter.ts` must contain `try {`, `stmt.free();`, `} finally {` — *SQLite WASM prepared statements in queryObjectsFromDb must always be freed in a finally block.*
- `.github/workflows/deploy-pages.yml` must contain `bun run verify:layers`, `bun run verify:engine`, `bun run verify:extraction` — *GitHub Pages deployment workflow must enforce layer boundary and engine extraction gates.*
- `.github/workflows/build-android-apk.yml` must contain `npm run verify:gates` — *Android APK workflow must enforce layer boundary and engine extraction gates.*

**Restoration Playbook if Overwritten:**
1. Keep `decodeBlobToCanvasSource`, `buildContrastGrayscaleCanvas`, and `releaseCanvas` centralized in `src/utils/canvasUtils.ts` and imported by `pedigreeOcrScanner.ts`, `feedTagOcr.ts`, and `webImageOptimizer.ts`.
2. Keep `try/finally { stmt.free(); }` in `queryObjectsFromDb` inside `src/storage/webSqliteAdapter.ts`.
3. Keep `verify:layers`, `verify:engine`, and `verify:extraction` active in `ci.yml` and `deploy-pages.yml`, and keep `npm run verify:gates` — which runs all three — in `build-android-apk.yml`.

### IMP-074: Settings UI/UX Modernization, Logical Subunits, Title Header & System Links

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Improve the UI/UX of the settings page by condensing logically related items into shared subunits in logical order, adding title text, and providing links to prompts, about, developer, and help pages.
- **Summary:** Reorganizes `SettingsAndSyncScreen.tsx` into 8 clean, logically ordered subunits beneath a prominent page header and quick-jump navigation bar linking to Prompts (`onOpenPromptsDirectory`), About (`AboutModal.tsx`), Developer (`onOpenDevelopment`), and Help & Husbandry Guides (`onOpenHelpDocs`);…
- **Tracked Files:** `src/components/SettingsAndSyncScreen.tsx`, `src/components/AboutModal.tsx`, `src/App.tsx`

**Automated Invariants Checked:**
- `src/components/SettingsAndSyncScreen.tsx` must contain `Settings &amp; Preferences`, `onOpenAdmin`, `handleOpenAboutTrigger`, `AboutModal` — *SettingsAndSyncScreen must include the title header, quick links for about, developer and help, and the About prompts link gated on that owned module.*
- `src/components/settingsScreenStoreProps.ts` must contain `onOpenAdmin` — *The Admin entry point moved from the shell's settings block into the builder (IMP-393); the prop-level pin follows it so a builder that forgets it cannot compile as if Admin were…*
- `src/components/AboutModal.tsx` must contain `The Free Pedigree Project`, `100% On-Device`, `Zero Telemetry`, `AGPL-3.0` — *AboutModal must present app details, offline architecture, and AGPL-3.0 license.*
- `src/App.tsx` must contain `returnRouteFromPrompts` — *App.tsx must wire the Admin entry point and still track return routing for PromptsDirectoryScreen, which now opens from Admin.*

**Restoration Playbook if Overwritten:**
1. Keep Settings header title, quick navigation links (Prompts, About, Developer, Help), and 8 modular subunits in `src/components/SettingsAndSyncScreen.tsx`.
2. Keep `AboutModal.tsx` accessible modal showing offline guarantees and AGPL license.
3. Keep `returnRouteFromPrompts` and `onOpenPromptsDirectory` wired in `src/App.tsx`.

### IMP-075: Dependency Reduction, Deprecated API & Legacy Config Remediation

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Remove unused/deprecated dependencies, replace outdated runtime/API calls and legacy syntax, and clean up unsupported or obsolete configurations across the app without feature loss.
- **Summary:** Removes unused `autoprefixer` (and its unused transitive PostCSS helpers) since Tailwind CSS v4 (`@tailwindcss/vite`) handles prefixing natively via Lightning CSS; moves `@types/sql.js` from `dependencies` to `devDependencies` (`^1.16.1`) with strict peer-dependency resolution verified;…
- **Tracked Files:** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/engine/binaryEncoding.ts`, `src/domain/__tests__/binaryEncoding.test.ts`, `src/storage/storageProtection.ts`, `src/components/PWAInstallButton.tsx`, `src/components/ImportExportHubScreen.tsx`

**Automated Invariants Checked:**
- `package.json` must contain `"@types/sql.js"` — *Unused autoprefixer must not be re-introduced under Tailwind CSS v4 (@tailwindcss/vite).*
  - Forbidden regression: `"autoprefixer"`
- `tsconfig.json` must contain `"target": "ES2018"`, `"jsx": "react-jsx"` — *Obsolete decorator and JS-interop compiler flags must stay removed from strict TS config.*
  - Forbidden regression: `"experimentalDecorators"`, `"allowJs"`
- `vite.config.ts` must contain `import path from 'node:path';` — *Vite config must use explicit Node built-in protocol imports (node:path).*
- `index.html` must contain `<meta name="mobile-web-app-capable" content="yes" />` — *index.html must include the standard mobile-web-app-capable meta tag.*
- `src/engine/binaryEncoding.ts` must contain `RFC 3629 UTF-8 fallback` — *binaryEncoding.ts must use pure RFC 3629 UTF-8 fallbacks instead of deprecated Annex B escape/unescape globals.*
  - Forbidden regression: `unescape(`, `escape(raw)`
- `src/components/PWAInstallButton.tsx` must contain `export function PWAInstallButton(`, `export function OfflineIndicator()` — *PWAInstallButton.tsx must use standard React 19 function component signatures.*
  - Forbidden regression: `React.FC`

**Restoration Playbook if Overwritten:**
1. Keep `autoprefixer` removed from `package.json` and `@types/sql.js` in `devDependencies`.
2. Keep `experimentalDecorators`, `useDefineForClassFields`, and `allowJs` out of `tsconfig.json`, and keep `node:path` in `vite.config.ts`.
3. Keep `<meta name="mobile-web-app-capable" content="yes" />` in `index.html`.
4. Preserve pure RFC 3629 UTF-8 fallback in `src/engine/binaryEncoding.ts` (no `escape`/`unescape`), `userAgentData?.platform` check in `src/storage/storageProtection.ts`, React 19 function components in `src/components/PWAInstallButton.tsx`, and `bg-linear-to-br` in `src/components/ImportExportHubScreen.tsx`.

### IMP-076: Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Improve performance and runtime compatibility in older ES2018-era browsers while preserving memory management, strict modularity, and graceful degradation when APIs or CSS features are unavailable.
- **Summary:** Extends zero-dependency `src/utils/es2018Shims.ts` with non-enumerable, frozen-host-safe shims for `queueMicrotask`, `Object.hasOwn`, `String.prototype.replaceAll`, `Array.prototype.at`, and `String.prototype.at` (covered in `es2018AndPwaUpdate.test.ts`);…
- **Tracked Files:** `src/utils/es2018Shims.ts`, `src/storage/weatherForecast.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/index.css`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/storage/__tests__/es2018AndPwaUpdate.test.ts`

**Automated Invariants Checked:**
- `src/utils/es2018Shims.ts` must contain `queueMicrotaskShim`, `objectHasOwnShim`, `stringReplaceAllShim`, `arrayAtShim`, `stringAtShim` — *Zero-dependency ES2018 runtime shims must cover queueMicrotask, Object.hasOwn, replaceAll, and .at() with graceful frozen-host handling.*
- `src/storage/weatherForecast.ts` must contain `typeof AbortController === 'function' ? new AbortController() : null`, `if (timer !== null) clearTimeout(timer);` — *Weather forecast fetches must guard AbortController on legacy browsers and always clear timers in finally blocks.*
- `src/index.css` must contain `@supports not (height: 1dvh)`, `html.pedigree-low-power`, `prefers-reduced-transparency: reduce`, `prefers-reduced-motion: reduce` — *Legacy browsers must receive vh viewport fallbacks and reduced backdrop-filter/motion GPU load.*
- `src/storage/deviceCapabilityDetector.ts` must contain `isLegacyOrLowPowerDevice`, `classList.toggle('pedigree-low-power'`, `classList.remove('pedigree-low-power')` — *useDeviceCapability must toggle pedigree-low-power for constrained/outdated browsers with unmount cleanup.*

**Restoration Playbook if Overwritten:**
1. Keep `queueMicrotask`, `Object.hasOwn`, `String.prototype.replaceAll`, `Array.prototype.at`, and `String.prototype.at` shims in `src/utils/es2018Shims.ts`.
2. Keep guarded `AbortController` and `if (timer !== null) clearTimeout(timer)` in `src/storage/weatherForecast.ts`.
3. Keep `@supports not (height: 1dvh)` and `html.pedigree-low-power` / reduced-motion rules in `src/index.css` and the cleanup `useEffect` in `src/storage/deviceCapabilityDetector.ts`.
4. Keep `loading="lazy" decoding="async"` on list/gallery thumbnail `<img>` tags.

### IMP-077: Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Merge overlapping items into unified units/subsections, simplify Settings navigation, make every subunit collapsible with all subunits collapsed by default except the top unit closest to the title, and add an Open All button near the title.
- **Summary:** Consolidates duplicated Quick Launchers (Backup Hub, Health Library, Help Guides, Developer, About, Prompts) into a single unified bar inside the Top Unit of `SettingsAndSyncScreen.tsx`, merges `Species & Workspace Setup` with `Units, Currency & Pedigree Standards`, and merges `Backup, Sync & Installation` with…
- **Tracked Files:** `src/components/SettingsAndSyncScreen.tsx`

**Automated Invariants Checked:**
- `src/components/SettingsAndSyncScreen.tsx` must contain `createDefaultSubunitOpenMap`, `handleToggleOpenAll`, `Open All`, `Collapse All`, `jumpToSection`, `Species, Workspace &amp; Pedigree Standards`, `Backup, Sync, Install &amp; Shortcuts` — *SettingsAndSyncScreen must provide consolidated subunits, section jump navigation, collapsible subunits defaulting to collapsed except top_overview, and an Open All control near…*

**Restoration Playbook if Overwritten:**
1. Keep `createDefaultSubunitOpenMap()` with `top_overview: true` and all 6 settings subunits `false` by default in `src/components/SettingsAndSyncScreen.tsx`.
2. Keep `handleToggleOpenAll` (`Open All` / `Collapse All`) in the top header beside `Settings &amp; Preferences` and `jumpToSection` navigation inside the top overview panel.
3. Keep consolidated `Species, Workspace &amp; Pedigree Standards` and `Backup, Sync, Install &amp; Shortcuts` subunits without duplicating top-bar launcher cards.

### IMP-078: Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Optimize repository rules, prompt workflows, and preflight tooling for broad compatibility across coding platforms and models, and change the no-pending notice to NO PENDING WORK.
- **Summary:** Updates `GEMINI.md` Startup Check notice from `NO PENDING PLANS OR HANDOFFS` to `NO PENDING WORK` with explicit cross-model/read-only applicability; reconciles `AGENTS.md`, `ROADMAP.md`, and `prompts/master_system_prompt.md` around model-agnostic `BOOT_ENTRY_LOCK_CHECKSUMS`, full three-layer boundaries (`engine/`,…
- **Tracked Files:** `GEMINI.md`, `AGENTS.md`, `ROADMAP.md`, `prompts/master_system_prompt.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.clinerules`, `.roorules`, `.aider.conf.yml`, `.github/structure.txt`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/fix_error_log_prompt.md`, `prompts/preflight/uni/preflight.config.json`, `prompts/preflight/uni/handoff-state.schema.json`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/scripts/preflight-run-context.mjs`, `prompts/preflight/uni/pf-launcher-uni.md`, `.github/workflows/preflight.yml`, `package.json`, `tsconfig.json`

**Automated Invariants Checked:**
- `GEMINI.md` must contain `NO PENDING WORK`, `Startup Check: Incomplete Plan / Work Notice` — *GEMINI.md must emit NO PENDING WORK when no incomplete plan or handoff exists and avoid legacy wording.*
  - Forbidden regression: `NO PENDING PLANS OR HANDOFFS`
- `prompts/master_system_prompt.md` must contain `NO PENDING WORK`, `engine/`, `npm run verify` — *Master System Prompt must stay aligned with GEMINI.md NO PENDING WORK notice and three-layer boundaries.*
- `package.json` must contain `"verify":`, `"preflight:lint": "node prompts/preflight/uni/scripts/preflight-lint.mjs"` — *package.json must expose unified npm run verify and zero-dependency preflight:lint across coding platforms.*
- `prompts/start_new_backlog_prompt.md` must contain `src/domain/improvements/` — *Backlog prompts must point at the improvement registry and its generated ledgers (src/domain/improvements/), never the removed src/core/ path or the retired hand-edited…*
  - Forbidden regression: `src/core/improvementRegistry.ts`, `src/domain/improvementRegistry.ts`

**Restoration Playbook if Overwritten:**
1. Keep `NO PENDING WORK` in `GEMINI.md`, `AGENTS.md`, and `prompts/master_system_prompt.md`.
2. Keep inline non-negotiable summaries and adapters across `CLAUDE.md`, `.cursor/rules/*`, `.windsurfrules`, `.github/copilot-instructions.md`, `.clinerules`, `.roorules`, and `.aider.conf.yml`.
3. Keep valid JSON and zero-dependency `prompts/preflight/uni/scripts/*.mjs` plus `"verify"` in `package.json`.

### IMP-079: Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Provide project-agnostic reusable modularity and reusability evaluation/remediation prompts in /prompts/, improve both prompts, and apply two passes of modularity and reusability improvements across the codebase.
- **Summary:** Adds reusable, protected `modularity-check.md` (`Modularity Check`) and `reusability-check.md` (`Reusability Check`), later relocated from `/prompts/` into `prompts/preflight/uni/run/` as `[REUSABLE]` preflight steps with mate readmes;…
- **Tracked Files:** `prompts/preflight/uni/run/modularity-check.md`, `prompts/preflight/uni/run/reusability-check.md`, `src/domain/promptsCatalog.ts`, `scripts/audit-layers.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/crypto.ts`, `src/domain/calendarExport.ts`, `src/hooks/useWorkspaceStore.ts`, `src/utils/webPdfActions.ts`, `src/utils/lazyRoute.tsx`, `src/utils/webFileActions.ts`, `src/utils/googleCalendarClient.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`

**Automated Invariants Checked:**
- `prompts/preflight/uni/run/modularity-check.md` must contain `# Modularity Check`, `Prompt Reusability:`, `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` — *modularity-check.md must remain protected, concisely titled, and marked as reusable across repositories.*
- `prompts/preflight/uni/run/reusability-check.md` must contain `# Reusability Check`, `Prompt Reusability:`, `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` — *reusability-check.md must remain protected, concisely titled, and marked as reusable across repositories.*
- `scripts/audit-layers.ts` must contain `hooks:`, `components:`, `extractSpecifiers`, `withoutComments` — *audit-layers.ts must audit hooks/ and components/ without false positives from comments or string literals.*
- `src/engine/primitives/crypto.ts` must contain `export function fnv1a32Base36` — *Shared FNV-1a 32-bit base36 hash helper must stay in pure crypto primitives rather than duplicated across importers.*
- `src/engine/primitives/sanitization.ts` must contain `export function escapeRegExp`, `export function slugifySegment` — *Shared escapeRegExp and slugifySegment primitives must remain in @engine/primitives/sanitization.*
- `src/utils/lazyRoute.tsx` must contain `export function resetLazyRouteDefaults` — *lazyRoute singleton configuration must expose resetLazyRouteDefaults for isolated tests and multi-instance reuse.*
- `src/utils/webFileActions.ts` must contain `export function resetWebFileConfiguration` — *webFileActions singleton configuration must expose resetWebFileConfiguration for test and bridge teardown.*
- `src/utils/googleCalendarClient.ts` must contain `export function resetGoogleCalendarClientConfiguration` — *googleCalendarClient singleton hooks must expose resetGoogleCalendarClientConfiguration for isolated testing.*

**Restoration Playbook if Overwritten:**
1. Keep `prompts/preflight/uni/run/modularity-check.md` and `prompts/preflight/uni/run/reusability-check.md` wired as the `modularity-check` / `reusability-check` `[REUSABLE]` preflight steps in `prompts/preflight/uni/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`; both left `src/domain/promptsCatalog.ts` when they moved under `prompts/preflight/uni/`.
2. Keep `hooks/` and `components/` coverage plus comment/string-safe scanning in `scripts/audit-layers.ts` and keep `PendingGoogleCalendarSync` in `src/domain/calendarExport.ts`.
3. Keep shared `escapeRegExp`, `slugifySegment`, `fnv1a32Base36`, and `dataUrlToBinary` reuse across domain and utils modules, plus `resetLazyRouteDefaults`, `resetWebFileConfiguration`, and `resetGoogleCalendarClientConfiguration`.

### IMP-080: Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Diagnose and eliminate extreme dev/first-load latency and shrink the initial boot bundle and startup SQLite/IndexedDB waterfall.
- **Summary:** Fixes `devLucideDirectImportPlugin()` in `vite.config.ts` to read `lucide-react/dist/esm/lucide-react.mjs` (instead of missing `.js`), eliminating a 2,100+ HTTP module waterfall during Vite dev startup;…
- **Tracked Files:** `vite.config.ts`, `src/domain/models.ts`, `src/domain/backupVault.ts`, `src/domain/sampleData.ts`, `src/domain/carrierGenetics.ts`, `src/domain/calendarExport.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/backupStatus.ts`, `src/domain/upgradeGate.ts`, `src/domain/archiveInspector.ts`, `src/features/ics-calendar/icsBuilder.ts`, `src/storage/pwaUpdateManager.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/storageProtection.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/app/pedigreeAppWiring.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `lucide-react.mjs` — *devLucideDirectImportPlugin must resolve lucide-react v1+ ESM entry (.mjs) so Vite dev startup does not trigger a 2,100+ icon request waterfall.*
- `src/domain/models.ts` must contain `export const CURRENT_BACKUP_SCHEMA_VERSION`, `export function isSampleTestingId`, `export function reconcileCarrierTraitLists` — *Lightweight boot constants and normalizers must live in models.ts so initial boot does not pull heavy backupVault, sampleData, or geneticsEngine modules.*
- `src/storage/webSqliteAdapter.ts` must contain `Promise.all([`, `buildEmptyShellSnapshot` — *webSqliteAdapter must parallelize sql.js WASM init with IndexedDB reads and lazy-load sampleData only when seeding empty storage.*
  - Forbidden regression: `buildFullPredefinedSampleSnapshot`
- `src/storage/opfsStorage.ts` must contain `import('../domain/backupVault')` — *opfsStorage must dynamically import backupVault only when OPFS vault/archive files are actively read or written.*
- `src/domain/journal.ts` must contain `@engine/codecs/textFormats` — *journal must import CSV primitives from @engine/codecs/textFormats rather than domain csvExport.*
- `src/domain/calendarExport.ts` must contain `@engine/primitives/crypto` — *calendarExport must import sha256HexPure from @engine/primitives/crypto rather than backupVault.*

**Restoration Playbook if Overwritten:**
1. Keep `lucide-react.mjs` fallback order inside `loadLucideIconMap()` in `vite.config.ts`.
2. Keep lightweight schema/sample/carrier helpers in `src/domain/models.ts` and dynamic imports for heavy domain modules in `webSqliteAdapter.ts`, `opfsStorage.ts`, `pedigreeAppWiring.ts`, and `useBarnStore.ts`.
3. Keep direct `@engine/*` subpath imports in `calendarExport.ts`, `journal.ts`, `judgeNotebook.ts`, `mileageTaxLog.ts`, and `icsBuilder.ts`.

### IMP-081: Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Audit core files for content-specific names (preserving domain modules like useBarnStore.ts), track prompt changes with recovery invariants, add an optimized core-naming + PII audit prompt, and provide a live Core/Non-Content vs…
- **Summary:** Confirms `src/hooks/useBarnStore.ts` is content-specific and verifies zero content-specific filenames across `src/engine/`, `src/features/`, and `src/utils/`; adds protected reusable `prompts/preflight/uni/run/core-hygiene.md` (registered in `src/domain/promptsCatalog.ts`) to audit & fix content-specific core names…
- **Tracked Files:** `prompts/preflight/uni/run/core-hygiene.md`, `PROMPT_CHANGES.md`, `MODULES.md`, `package.json`, `src/domain/promptsCatalog.ts`, `src/domain/promptRegistry.ts`, `src/domain/moduleCatalog.ts`, `scripts/verify-prompts.ts`, `scripts/list-modules.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/moduleCatalog.test.ts`

**Automated Invariants Checked:**
- `prompts/preflight/uni/run/core-hygiene.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `# Core Hygiene & PII Check`, `Track B: Personal Identifiable Information (PII) & Human Contact Scan` — *core-hygiene.md must remain protected and cover both core content-free naming and PII scrubbing.*
- `src/domain/promptRegistry.ts` must contain `export const PROMPT_CHANGES_REGISTRY`, `export function evaluatePromptInvariants`, `export function formatPromptChangelogMarkdown` — *promptRegistry.ts must maintain automated invariant checks and recovery markdown generation for /prompts/*.*
- `src/domain/moduleCatalog.ts` must contain `export function classifyModulePath`, `export function buildModuleCatalog`, `export function verifyNoContentNamesInReusableModules` — *moduleCatalog.ts must split src/ modules into Core/Non-Content vs Content-Specific and enforce zero content tokens in core filenames.*
- `package.json` must contain `verify:prompts`, `list:modules`, `verify:modules` — *package.json must expose prompt recovery verification and module split listing/checking scripts.*

**Restoration Playbook if Overwritten:**
1. Keep `prompts/preflight/uni/run/core-hygiene.md` registered in `src/domain/promptsCatalog.ts` and tracked in `src/domain/promptRegistry.ts` (`PRM-008`).
2. Keep `PROMPT_CHANGES.md` synced from `src/domain/promptRegistry.ts` and `MODULES.md` synced via `npx tsx scripts/list-modules.ts --write`.
3. Keep `verify:prompts` and `verify:modules` chained into `npm run verify` in `package.json`.

### IMP-082: Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Define one comprehensive full-sweep verification routine and clear every issue it surfaced: stale MODULES.md, missing EXTRACTION_INVENTORY coverage for the split SQLite row mapper/writer modules, and untyped performance.memory access in…
- **Summary:** Records the three-phase full-sweep contract in `AGENTS.md` (repo gates, Git/CI environment, live browser runtime checks ending in a report artifact); resynchronizes `MODULES.md` with `src/` via `scripts/list-modules.ts --write`;…
- **Tracked Files:** `AGENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `src/hooks/useWorkspaceStore.ts`, `package-lock.json`, `IMPROVEMENTS.md`

**Automated Invariants Checked:**
- `EXTRACTION_INVENTORY.md` must contain ``src/storage/sqliteRowMappers.ts` — `pedigree-domain``, ``src/storage/sqliteRowWriters.ts` — `pedigree-domain`` — *EXTRACTION_INVENTORY.md must classify every non-test storage file, including the SQLite row mapper and writer split modules, so inventory coverage stays at 100%.*
- `MODULES.md` must contain `sqliteRowMappers.ts`, `sqliteRowWriters.ts`, `useWorkspaceStore.ts` — *MODULES.md must stay regenerated from src/ so the module catalog lists the split SQLite row modules and the state hook.*
- `src/hooks/useWorkspaceStore.ts` must contain `interface PerformanceMemory`, `memory?: PerformanceMemory` — *useBarnStore must read the non-standard Chromium performance.memory API through a typed interface instead of `as any`, per the repo-wide no-type-escapes rule.*
  - Forbidden regression: `as any`
- `AGENTS.md` must contain `### Phase 1 — The repo's own gates`, `### Phase 2 — Repo & Git environment`, `### Phase 3 — Agent environment`, `Trigger: full sweep` — *AGENTS.md must keep the three-phase full-sweep contract so future sweeps stay comprehensive.*

**Restoration Playbook if Overwritten:**
1. Regenerate `MODULES.md` with `npx tsx scripts/list-modules.ts --write` and re-run `npm run verify:modules`.
2. Keep `src/storage/sqliteRowMappers.ts` and `src/storage/sqliteRowWriters.ts` classified as `pedigree-domain` in `EXTRACTION_INVENTORY.md`.
3. Keep the typed `PerformanceMemory` interface in `src/hooks/useBarnStore.ts` instead of `as any`, and keep `package-lock.json` committed for deterministic installs.

### IMP-083: Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Fix the Android wrapper issues that do not require a multi-gigabyte SDK install, document what the full build needs, and make the GitHub APK build callable from a local agent.
- **Summary:** Completes the half-installed Gradle wrapper (adds `gradlew`, `gradlew.bat` and `gradle-wrapper.jar` pinned to 8.13, matching CI), recreates the tracked `assets/www/.gitkeep` asset root, adds `android-wrapper/scripts/stage-web-assets.sh` plus `syncWebAssets`/`verifyWebAssets` Gradle tasks so a bare assemble fails fast…
- **Tracked Files:** `android-wrapper/gradlew`, `android-wrapper/gradlew.bat`, `android-wrapper/gradle/wrapper/gradle-wrapper.jar`, `android-wrapper/app/src/main/assets/www/.gitkeep`, `android-wrapper/scripts/stage-web-assets.sh`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/README.md`, `scripts/verify-android.ts`, `scripts/android-build-remote.mjs`, `package.json`, `IMPROVEMENTS.md`

**Automated Invariants Checked:**
- `android-wrapper/gradle/wrapper/gradle-wrapper.properties` must contain `gradle-8.13-bin.zip` — *The Gradle wrapper must stay pinned to the same 8.13 distribution CI installs, so local and CI builds resolve identically.*
- `android-wrapper/app/build.gradle.kts` must contain `tasks.register<Copy>("syncWebAssets")`, `verifyWebAssets`, `dependsOn("verifyWebAssets")` — *The wrapper must stage dist/ into assets/www and fail preBuild when the WebView asset root has no index.html, instead of packaging a shell that renders nothing.*
- `scripts/verify-android.ts` must contain `[verify:android] PASS`, `Gradle wrapper is complete`, `Release version is aligned across manifests` — *The static Android gate must remain intact so wrapper and version drift fail on a machine without the Android SDK.*
- `package.json` must contain `verify:android` — *package.json must expose the Android static gate and keep it chained into `npm run verify`.*
- `android-wrapper/README.md` must contain `./gradlew`, `stage-web-assets.sh`, `JDK 17` — *The wrapper README must document the real build path and the JDK 17 + Android SDK prerequisite.*

**Restoration Playbook if Overwritten:**
1. Keep `gradlew`, `gradlew.bat` and `gradle/wrapper/gradle-wrapper.jar` committed and pinned to Gradle 8.13; regenerate with `gradle wrapper --gradle-version 8.13` if lost.
2. Keep `npm run verify:android` chained into `npm run verify` and run it before touching `android-wrapper/`.
3. Keep `assets/www/.gitkeep` tracked and stage assets with `android-wrapper/scripts/stage-web-assets.sh` or `./gradlew syncWebAssets`.

### IMP-084: Preflight Workflow Validation Fix (Never-Starting CI Job)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Find out why the preflight workflow had never passed and make it actually run, now that CI results are readable from the public API.
- **Summary:** Preflight.yml had failed on all seven pushes since the repository first commit, producing zero jobs and no check-runs — GitHub rendering the workflow name as the file path, which is what it does for a definition it rejects.…
- **Tracked Files:** `.github/workflows/preflight.yml`, `IMPROVEMENTS.md`

**Automated Invariants Checked:**
- `.github/workflows/preflight.yml` must contain `name: Preflight CI`, `workflow_dispatch`, `npm run preflight:lint`, `github.event.inputs.branch || github.ref_name` — *preflight.yml must keep a literal input default (never an expression, which GitHub rejects without starting a job) while still resolving the current branch at step level.*
  - Forbidden regression: `default: "${{`
- `package.json` must contain `preflight:lint`, `preflight` — *The preflight CLI entry points the workflow runs must stay available in package.json.*

**Restoration Playbook if Overwritten:**
1. Keep the `branch` input default a literal empty string; resolve the branch with `${{ github.event.inputs.branch || github.ref_name }}` inside the step env instead.
2. If the preflight run shows zero jobs and its name is the file path, the workflow definition was rejected — check `on.workflow_dispatch.inputs.*.default` first.

### IMP-085: CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Stop a deploy workflow from reporting failures for conditions it cannot control, and make the dependency audit actually re-run when the npm lockfile changes.
- **Summary:** deploy-pages.yml failed on every push because `actions/configure-pages` cannot configure a site that is served from a branch, or one that does not exist in this copy of the repository. A `guard` job now asks the Pages API (with the workflow token) for the site and its `build_type`: deployment proceeds only when Pages…
- **Tracked Files:** `.github/workflows/deploy-pages.yml`, `.github/workflows/security-audit.yml`, `IMPROVEMENTS.md`

**Automated Invariants Checked:**
- `.github/workflows/deploy-pages.yml` must contain `oven-sh/setup-bun`, `bun run build --base=`, `dist/robots.txt`, `dist/sitemap.xml`, `build_type`, `needs.guard.outputs.deploy` — *Pages keeps deploying from main and release with Bun and its SEO assertions, while the guard decides whether Actions may deploy at all.*
- `.github/workflows/security-audit.yml` must contain `package-lock.json`, `android-wrapper/app/build.gradle.kts` — *The audit must trigger on the lockfile this project actually uses; bun.lock does not exist here.*
  - Forbidden regression: `bun.lock`

**Restoration Playbook if Overwritten:**
1. Keep the `guard` job first and both `if: needs.guard.outputs.deploy == 'true'` conditions on `build` and `deploy`; removing them restores the permanent red failure.
2. Treat an unreadable Pages API response as "proceed", so a token-scope change can never silently stop real deployments.
3. Never point the security audit at a lockfile the project does not ship.

### IMP-086: Registry Maintainability: Five Part Modules & On-Demand Rationale Prose

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Make the improvement registry reviewable and stop shipping explanatory prose that only the markdown/JSON export ever reads.
- **Summary:** Splits the 85 entries out of a 6,428-line improvementRegistry.ts into five part modules (IMP-001–017 through IMP-069–085) assembled by the unchanged public surface, with shared types in improvements/types.ts so parts never import the registry that owns them.…
- **Tracked Files:** `src/domain/improvementRegistry.ts`, `src/domain/improvements/types.ts`, `src/domain/improvements/rationales.ts`, `scripts/audit-layers.ts`

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `export const IMPROVEMENTS_REGISTRY`, `resolveEntryRationales`, `formatImprovementsMarkdown`, `buildImprovementsRecoveryJson` — *The registry must keep one public surface even though its entries are split across part modules and its prose lives elsewhere.*
- `vite.config.ts` must contain `improvement-registry`, `registry-part-` — *The facade and its entry parts must stay in one chunk; splitting them produced a circular chunk pair that threw "not iterable" when the improvements panel opened.*
- `src/domain/improvements/types.ts` must contain `ImprovementRationaleMap`, `rationale?: string` — *Shared types must stay available so part modules can be typed without importing the registry, and rationale must stay optional for entries that carry it inline.*

**Restoration Playbook if Overwritten:**
1. Keep the five import and spread lines in improvementRegistry.ts; concatenating entries inline again reintroduces the 6,428-line file.
2. When adding an entry, add its rationale to improvements/rationales.ts under entryId#filePath#ordinal — the resolution test fails if you forget.
3. The part data files and rationales.ts are exempt from the DOM/Node text scans in scripts/audit-layers.ts because their content is prose, not code.
4. Keep the `improvement-registry` codeSplitting group matching `improvements/registry-part-*.ts` as well as the facade — separating them reintroduces the circular chunk that broke the panel in production while dev looked fine.

### IMP-087: Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Stop a bundling split that works in dev from shipping a production build that throws on first use.
- **Summary:** Adds `npm run verify:chunks` (scripts/verify-chunk-graph.ts), which walks the static import edges of every emitted chunk in dist/assets and fails when two chunks import each other. Cycles that already exist in the graph are frozen in scripts/chunk-cycle-allowlist.json — a ratchet keyed by hash-stripped chunk names, so…
- **Tracked Files:** `scripts/verify-chunk-graph.ts`, `scripts/chunk-cycle-allowlist.json`, `package.json`, `.github/workflows/ci.yml`

**Automated Invariants Checked:**
- `scripts/verify-chunk-graph.ts` must contain `chunk-cycle-allowlist`, `no new circular chunk imports`, `STATIC_IMPORT_RE` — *The gate must exist, keep its ratchet file, and keep ignoring dynamic imports while inspecting static ones.*
- `package.json` must contain `"verify:chunks"` — *The gate needs a stable npm entry point for CI and the sweep.*
- `.github/workflows/ci.yml` must contain `npm run verify:chunks` — *CI must run the chunk gate on the real build output; running it locally without a fresh dist proves nothing.*
- `.github/workflows/deploy-pages.yml` must contain `verify:chunks` — *The Pages workflow can deploy without CI, so it must run the chunk gate on the bundle it is about to publish.*

**Restoration Playbook if Overwritten:**
1. Keep `npm run verify:chunks` in CI after `npm run build`; the check needs the emitted bundles, not the source.
2. When it reports a new cycle, group the members in one `codeSplitting` chunk (see the improvement-registry group) instead of adding an allowlist entry.
3. Only regenerate scripts/chunk-cycle-allowlist.json with `tsx scripts/verify-chunk-graph.ts --write-allowlist` for cycles that already predate the gate.

### IMP-088: Diagnostics Chunks Stay Precached (Offline-First Beats Install Size)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Keep every reachable feature working on a first run with no network, without paying for it with a panel that only fails offline.
- **Summary:** Excluding the lazily-imported improvement registry (`improvement-registry-*.js`) and its rationale prose (`rationales-*.js`) from the Workbox precache was measured and rejected: it trimmed install weight from 113 files / 4.64 MB to 111 / 4.35 MB, but it also meant a device that opened the developer diagnostics panel…
- **Tracked Files:** `vite.config.ts`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `globPatterns: [` — *Superseded by IMP-243 on the owner instruction; that entry pins the exclusion and the runtime cache that replaced it.*

**Restoration Playbook if Overwritten:**
1. Do not exclude `improvement-registry-*.js` or `rationales-*.js` from `globPatterns`; a lazy import is still reachable, and reachable means precached.
2. Before any future precache trim, test the screen offline on a device that has never visited it — the online path hides this class of bug completely.
3. Genuine offline-safe savings must come from smaller registry data, not from dropping a feature out of the precache.

### IMP-089: Barn Store Surface Contract (Prerequisite for the Slice Decomposition)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Make it impossible to lose or rename a store action while `useBarnStore` is split up, without a DOM test harness the project does not have.
- **Summary:** The store returns 200 keys through a single context value consumed by every screen, and the repo has no jsdom/testing-library renderer, so no runtime test could catch a dropped action. `storeContract.test.ts` parses the hook's returned object literal straight from source and compares its keys against…
- **Tracked Files:** `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`

**Automated Invariants Checked:**
- `src/hooks/__tests__/storeContract.test.ts` must contain `storeContract.keys.json`, `MIN_EXPECTED_KEYS`, `computed key is not allowed` — *The contract must keep comparing against its snapshot, keep its sanity floor, and keep refusing spread/computed keys.*
- `src/hooks/__tests__/storeContract.keys.json` must contain `"deviceId"`, `"isLoading"` — *The snapshot is the record of the public surface; deleting it or trimming it to a stub would let a decomposition drop actions unnoticed.*
- `src/hooks/useWorkspaceStore.ts` must contain `export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>` — *Consumers and slices must be able to type against the exported store shape rather than re-deriving it.*

**Restoration Playbook if Overwritten:**
1. When splitting the store, carry the returned keys over unchanged and update `storeContract.keys.json` only in the same commit that changes a consumer.
2. Never satisfy this contract by adding spread (`...slice`) or computed keys: the parser rejects both on purpose.
3. Extend this file into the per-slice contract as slices land; the snapshot stays the single source of truth for the public surface.

### IMP-090: Barn Store Decomposition Begins: Pure Policy Leaves First

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Start shrinking the 9.5k-line store without changing behaviour, one provably pure slice at a time.
- **Summary:** First slice of the `useBarnStore` decomposition: `getPhotoCacheBudgetForTier` moved to `src/hooks/barnStore/photoCacheBudget.ts` with a `PhotoCacheBudget` type and its first direct unit tests (tier floors, caps, monotonicity, non-finite probes). The hook keeps all state and wiring and simply imports the policy.…
- **Tracked Files:** `src/hooks/workspaceStore/photoCacheBudget.ts`, `src/hooks/__tests__/photoCacheBudget.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/photoCacheBudget.ts` must contain `export function getPhotoCacheBudgetForTier`, `export interface PhotoCacheBudget` — *The extracted slice must keep its public surface so the hook and any future slice share one policy.*
- `src/hooks/workspaceStore/usePhotoCache.ts` must contain `from './photoCacheBudget'` — *The photo-cache slice must consume the extracted budget policy rather than re-deriving cache sizes, which would let the two drift.*
- `src/hooks/__tests__/photoCacheBudget.test.ts` must contain `never shrinks as the tier rises`, `non-finite tiers` — *The slice keeps the guard rails that made it safe to move: monotonic sizing and the preserved non-finite behaviour.*

**Restoration Playbook if Overwritten:**
1. Every later slice follows this shape: pure policy to `src/hooks/barnStore/*`, state and wiring stay in the hook, tests land with the move.
2. Never change behaviour inside a move. Pin the old quirk in a test first (as with non-finite tiers) or leave it in place.
3. Run `npm test`, `npm run verify` and `npx tsx scripts/list-modules.ts --write` for each slice; the contract snapshot must stay untouched unless a key truly changes.

### IMP-091: Backup-Reminder Policy Extracted From the Barn Store

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Keep the reminder logic testable and out of the monolith, without changing when or how the app nags about backups.
- **Summary:** Second barn-store slice: the reminder persistence and snooze policy moved to `src/hooks/barnStore/backupReminder.ts`. Four inline `localStorage` blocks in the hook (state initialisers, reset, export recording, snooze) became named helpers with an injected `ReminderStorage` seam, so they are now unit-tested with fakes…
- **Tracked Files:** `src/hooks/workspaceStore/backupReminder.ts`, `src/hooks/__tests__/backupReminder.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/backupReminder.ts` must contain `pedigree.backupReminderSnoozedUntil.v1`, `pedigree.lastBackupMeta.v1`, `resolveEffectiveSnoozedUntilMs`, `computeSnoozedUntilMs` — *The storage keys and both policy functions live only here now; losing either key would silently reset reminders for existing installs.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/backupReminder'` — *The hook must consume the slice rather than re-inline storage keys, which is how the four duplicated blocks appeared in the first place.*
  - Forbidden regression: `pedigree.lastBackupMeta.v1`, `pedigree.backupReminderSnoozedUntil.v1`
- `src/hooks/__tests__/backupReminder.test.ts` must contain `never throws when storage is blocked`, `explicit zero`, `treats missing, empty or unparsable snooze values as "not snoozed"` — *These three cases encode the behaviour a future refactor is most likely to break: blocked storage, explicit zero versus absent, and corrupt values.*

**Restoration Playbook if Overwritten:**
1. Reminder storage belongs to `barnStore/backupReminder.ts`; pass a `ReminderStorage` fake in tests instead of touching global `localStorage`.
2. Keep `resolveEffectiveSnoozedUntilMs` on `??`: a stored `0` means "not snoozed" and must not fall back to the local mirror.
3. Do not change the two storage key strings — they are the only link to reminders already snoozed on users' devices.

### IMP-092: Backup-Reminder Callbacks Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Make the store actually smaller by moving the reminder actions out, not just their inline expressions.
- **Summary:** Third barn-store slice: `recordBackupExport` and `snoozeBackupReminder` now live in `src/hooks/barnStore/useBackupReminderActions.ts`, which takes exactly the wiring it needs — `enqueueStoreMutation`, `updateSettingsInternal`, `snapshotRef`, and the two local setters.…
- **Tracked Files:** `src/hooks/workspaceStore/useBackupReminderActions.ts`, `src/hooks/__tests__/backupReminderActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useBackupReminderActions.ts` must contain `export function useBackupReminderActions`, `recordBackupExportAction`, `snoozeBackupReminderAction`, `Deps` — *The actions and their dependency contract must stay in this slice; the plain bodies are what make the behaviour testable.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useBackupReminderActions'` — *Re-inlining either callback would undo the extraction and split the ownership of reminder behaviour again.*
  - Forbidden regression: `const recordBackupExport = useCallback(`, `const snoozeBackupReminder = useCallback(`
- `src/hooks/__tests__/backupReminderActions.test.ts` must contain `defaults to a 24 hour snooze`, `no snapshot is loaded yet` — *The two easy-to-break behaviours: the default snooze length and skipping settings writes when no snapshot is loaded.*

**Restoration Playbook if Overwritten:**
1. Reminder actions live in `useBackupReminderActions`; extend the deps object rather than reaching back into the store for new wiring.
2. Keep the plain `*Action` bodies exported and tested — they are the only place reminder behaviour can be verified without a DOM harness.
3. Preserve `{ silent: true }` on these settings writes; they must not fire the "Barn preferences saved" toast after an export or snooze.

### IMP-093: Photo Cache Cluster Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Stability & Mobile PWA (`stability-pwa`)
- **Origin:** Session Improvement
- **User Goal:** Get the photo cache and its four loaders out of the monolith while keeping the memory behaviour and lookup order identical.
- **Summary:** Fourth barn-store slice: `src/hooks/barnStore/usePhotoCache.ts` now creates the bounded LRU (sized from the device capability tier) and owns the four loaders for animal photos, animal photo batches, feed-batch tags and ledger receipts.…
- **Tracked Files:** `src/hooks/workspaceStore/usePhotoCache.ts`, `src/hooks/__tests__/photoCache.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/usePhotoCache.ts` must contain `export function usePhotoCache`, `createBudgetedPhotoCache`, `loadAnimalPhotoDataUrlWith`, `loadFeedBatchTagPhotoDataUrlWith`, `loadLedgerEntryReceiptPhotoDataUrlWith`, `rememberPhoto`, `forgetPhoto`, `clearPhotoCache` — *The loaders and the budgeted cache construction must stay in this slice; the plain `*With` bodies are the only testable record of the lookup order.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/usePhotoCache'` — *Re-inlining a loader would fork the cache lookup order and reopen the drift this extraction closed.*
  - Forbidden regression: `const loadAnimalPhotoDataUrl = useCallback(`
- `src/hooks/__tests__/photoCache.test.ts` must contain `survives a failing adapter batch`, `namespaced cache key` — *The two behaviours most likely to regress: adapter failures must not break print preview, and feed/ledger keys must not collide with animal photo ids.*

**Restoration Playbook if Overwritten:**
1. Photo cache policy lives in `barnStore/usePhotoCache.ts`; the store keeps the ref only for imperative clear/set/delete calls.
2. Keep the key prefixes (`feed-tag:`, `ledger-receipt:`) — dropping them lets a batch or entry id overwrite an animal photo.
3. The cache is transient and rebuildable: never persist it, and keep the memory-pressure clear wired to the same ref the loaders use.

### IMP-094: Task & Memo Alert Dismissals Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Home & Alerts (`alerts-home`)
- **Origin:** Session Improvement
- **User Goal:** Shrink the barn store again with the smallest remaining cluster, without changing when an ignored task or dismissed memo alert returns.
- **Summary:** Fifth barn-store slice: `src/hooks/barnStore/useAlertDismissals.ts` now owns the three settings-only dismissal actions (permanent task-alert ignore, clearing one species overdue-alert group, dismissing a species memo alert).…
- **Tracked Files:** `src/hooks/workspaceStore/useAlertDismissals.ts`, `src/hooks/__tests__/alertDismissals.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useAlertDismissals.ts` must contain `export function useAlertDismissals`, `mergeIgnoredTaskIds`, `buildDismissedTaskGroupKeys`, `buildDismissedMemoAlertSignatures`, `normalizeAlertSpeciesKey` — *The three merges and the species-key normaliser are the only record of which dismissal survives and under which key; inlining them again would hide the rule inside a callback.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useAlertDismissals'` — *Re-inlining a dismissal callback forks the map merge and silently changes when the alert returns.*
  - Forbidden regression: `const clearTaskAlertGroup = useCallback(`
- `src/hooks/__tests__/alertDismissals.test.ts` must contain `Dismissed 2 task alert(s) permanently.`, `ignores a blank signature` — *The count-toasted message and the blank-signature no-op are the two behaviours most likely to drift; both are user-visible.*

**Restoration Playbook if Overwritten:**
1. Alert dismissals live in `barnStore/useAlertDismissals.ts`; the store only wires the queue, settings writer, ref and notifier.
2. Keep `normalizeAlertSpeciesKey` shared by all three maps — divergent keys make a dismissal appear not to stick.
3. Only the task-ignore and group-clear paths toast; memo dismissal is deliberately silent, and empty input must never write settings.

### IMP-095: Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Move the cloud app-folder settings and sign-in controls out of the store so the OAuth hand-off and its toasts are readable and testable in one place.
- **Summary:** Sixth barn-store slice: `src/hooks/barnStore/useCloudSyncActions.ts` owns the four cloud-sync controls — persist a settings patch, adopt a hand-entered access token, disconnect, and start the OAuth PKCE redirect.…
- **Tracked Files:** `src/hooks/workspaceStore/useCloudSyncActions.ts`, `src/hooks/__tests__/cloudSyncActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useCloudSyncActions.ts` must contain `export function useCloudSyncActions`, `CLOUD_SYNC_CLIENT_PORT`, `cloudSyncProviderLabel`, `startCloudSyncPkceAction` — *The provider label and the injectable client port are what keep the four actions testable; recreating the label inline is how OneDrive and Drive toasts drift apart.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useCloudSyncActions'` — *Re-inlining an auth control would split the settings write from the state mirror and can strand a token without an enabled provider.*
  - Forbidden regression: `const startCloudSyncPkce = useCallback(`
- `src/hooks/__tests__/cloudSyncActions.test.ts` must contain `held in memory only`, `persists provider, client id and enabled before redirecting` — *Memory-only tokens are a privacy promise, and persisting settings before redirecting is what lets the OAuth callback find its provider.*

**Restoration Playbook if Overwritten:**
1. Cloud-sync controls live in `barnStore/useCloudSyncActions.ts`; the store supplies `setCloudSyncState` and `notify` and keeps the actual sync run.
2. Never persist an access token — only settings and the custom client id may be written; tokens stay in memory by design.
3. Persist the provider and client id before starting the PKCE redirect, or the callback cannot resolve which provider it belongs to.

### IMP-096: OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Keep the vault restore path — the one operation that overwrites a live barn — in a small, tested module instead of a 9k-line hook.
- **Summary:** Seventh barn-store slice: `src/hooks/barnStore/useOpfsVaultActions.ts` owns the four vault operations — save a manual snapshot, describe a backup by key or file name, download it, delete it, and restore it by key.…
- **Tracked Files:** `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/__tests__/opfsVaultActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useOpfsVaultActions.ts` must contain `export function useOpfsVaultActions`, `OPFS_VAULT_STORAGE_PORT`, `describeOpfsVaultBackup`, `restoreOpfsVaultBackupUnqueued` — *The injected storage port is what lets the restore path be tested without a real OPFS; the unqueued restore is what keeps the wiped-recovery path from deadlocking on the mutation…*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useOpfsVaultActions'` — *Re-inlining restore would separate the safety snapshot from the replace, which is the one ordering that prevents a failed restore from destroying the only copy of a barn.*
  - Forbidden regression: `const restoreOpfsVaultBackupInternal = useCallback(`
- `src/hooks/__tests__/opfsVaultActions.test.ts` must contain `runs inside the mutation queue in safety order`, `skips the safety snapshot after a wiped-storage recovery` — *Those two tests are the guard rails for the restore: the order of side effects, and the deliberate exception after storage was wiped (there is nothing left to back up).*

**Restoration Playbook if Overwritten:**
1. Vault operations live in `barnStore/useOpfsVaultActions.ts`; the store supplies the snapshot refs, adapter replace and listing.
2. Restore order is the safety contract: safety snapshot, clear photo cache, replace snapshot, clear sync/reminder state, reset species, reload — then toast.
3. Call `restoreOpfsVaultBackupUnqueued` only from code that already runs inside `enqueueStoreMutation`, never from UI handlers.

### IMP-097: Sync-Conflict Dismissal Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Make the two ways a sync conflict is cleared share one definition of “resolved”, so dismissing and resolving can never disagree about what the settled record looks like.
- **Summary:** Eighth barn-store slice: `src/hooks/barnStore/useSyncConflictDismissal.ts` owns dismissing a sync conflict — find it, mark a resolved copy, persist it, replace it in the React list — and exports the two pure helpers (`buildResolvedSyncConflict`, `markSyncConflictResolved`) that `resolveSyncConflict` now also uses…
- **Tracked Files:** `src/hooks/workspaceStore/useSyncConflictDismissal.ts`, `src/hooks/__tests__/syncConflictDismissal.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSyncConflictDismissal.ts` must contain `export function useSyncConflictDismissal`, `buildResolvedSyncConflict`, `markSyncConflictResolved` — *Both cleared-conflict paths must build the same resolved record; a local `resolved: true` guess in either caller is how the list and IndexedDB drift apart.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useSyncConflictDismissal'` — *Dismissal is the quiet path: it must not grow a delta operation or a toast of its own, which is exactly what re-inlining it next to resolve invites.*
  - Forbidden regression: `const dismissSyncConflict = useCallback(`
- `src/hooks/__tests__/syncConflictDismissal.test.ts` must contain `persists the resolved copy before updating the list`, `leaves the workspace-data fields alone` — *Dismissal must write before it mutates UI state, and it must never touch winning/losing values — those two facts are what make it a dismissal rather than a resolution.*

**Restoration Playbook if Overwritten:**
1. Conflict dismissal lives in `barnStore/useSyncConflictDismissal.ts`; the store supplies the list, its setter and the IndexedDB write.
2. Dismissal is silent by design — no toast, no delta operation, no barn write. Only `resolveSyncConflict` applies a chosen value.
3. Use `buildResolvedSyncConflict` + `markSyncConflictResolved` for any new cleared-conflict path instead of rebuilding the mapping.

### IMP-098: Sync-Conflict Resolution Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Diagnostics & Sync (`diagnostics-sync`)
- **Origin:** Session Improvement
- **User Goal:** Make “apply the winning/losing value” a single reviewed path, since it is the only conflict action that rewrites both the barn snapshot and the operation log.
- **Summary:** Ninth barn-store slice: `src/hooks/barnStore/useSyncConflictResolution.ts` owns resolving a sync conflict — build the outbox operation for the chosen side, merge it into the snapshot and op log, reindex revisions, mark the conflict resolved, reload and toast.…
- **Tracked Files:** `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `src/hooks/__tests__/syncConflictResolution.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSyncConflictResolution.ts` must contain `export function useSyncConflictResolution`, `SYNC_RESOLUTION_ENGINE`, `syncOperationsHydratedRef` — *The hydrated check is what stops resolution from replacing the in-memory op log with a stale reloaded one; removing it silently drops operations from the sync index.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useSyncConflictResolution'` — *Resolution rewrites snapshot and op log together; re-inlining it invites a caller that does only one of the two.*
  - Forbidden regression: `const resolveSyncConflict = useCallback(`
- `src/hooks/__tests__/syncConflictResolution.test.ts` must contain `loads the operation log when it is not hydrated yet`, `reports a failure without marking the conflict resolved` — *Those are the two ways this path can corrupt sync state: stale op-log replacement and a half-applied resolution marked clean.*

**Restoration Playbook if Overwritten:**
1. Conflict resolution lives in `barnStore/useSyncConflictResolution.ts`; the store supplies the sync refs, revision index and adapter.
2. Only resolve rewrites the barn; dismissal never applies a value.
3. When the op log is not hydrated, use the freshly loaded operations and do not mirror the merge into React state.

### IMP-099: Rolling IndexedDB Backup Actions Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Give the always-available rolling vault the same tested restore ordering as the OPFS vault, instead of a second hand-copied sequence.
- **Summary:** Tenth barn-store slice: `src/hooks/barnStore/useRollingBackupActions.ts` owns restoring and deleting rolling IndexedDB snapshots. Restore keeps the safety order (safety snapshot → photo-cache clear → replace with bookkeeping stripped → sync/reminder clear → reload → toast) inside `enqueueStoreMutation`, and…
- **Tracked Files:** `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/__tests__/rollingBackupActions.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useRollingBackupActions.ts` must contain `export function useRollingBackupActions`, `ROLLING_BACKUP_STORAGE_PORT`, `runDestructiveRestore` — *Both restore paths must strip `lastBackupMeta` and the reminder snooze; a local copy of that cleaning step is how a restored backup immediately triggers “backup overdue” again.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useRollingBackupActions'` — *Re-inlining the rolling restore would let it drift from the OPFS ordering, which is the pair users rely on when one storage backend fails.*
  - Forbidden regression: `const restoreRollingBackupByKey = useCallback(`
- `src/hooks/__tests__/rollingBackupActions.test.ts` must contain `restores in safety order inside the mutation queue`, `keeps the selected species` — *Order is the safety contract, and the species difference from the OPFS path is deliberate — asserting it stops a future “unify these two” edit from changing behaviour.*

**Restoration Playbook if Overwritten:**
1. Rolling restore lives in `barnStore/useRollingBackupActions.ts`; the store supplies the refs, adapter replace and vault refresh.
2. Keep restore inside the mutation queue, and keep the safety snapshot before replacing anything.
3. Do not add a species switch here — the rolling snapshot belongs to the current session.

### IMP-100: OPFS /archives Offload Moved Into a Sub-Hook

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Keep the archive offload — the operation that removes animals from the live barn — in a tested module that always reads the authoritative snapshot.
- **Summary:** Eleventh and final planned barn-store slice: `src/hooks/barnStore/useOpfsArchiveOffload.ts` owns moving animals out of the active database into a zipped OPFS archive bundle: read the adapter snapshot (never React state, so a post-save offload cannot archive a stale barn), hydrate photos, build the bundle, save it,…
- **Tracked Files:** `src/hooks/workspaceStore/useOpfsArchiveOffload.ts`, `src/hooks/__tests__/opfsArchiveOffload.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useOpfsArchiveOffload.ts` must contain `export function useOpfsArchiveOffload`, `OPFS_ARCHIVE_STORAGE_PORT`, `loadBundleBuilder` — *The lazy bundle builder keeps `backupVault` and its ZIP code out of the main chunk; a static import here would silently undo that split.*
- `src/hooks/useWorkspaceStore.ts` must contain `from './workspaceStore/useOpfsArchiveOffload'` — *Offload deletes live animals; re-inlining it next to snapshot state invites reading React state instead of the adapter and archiving the wrong barn.*
  - Forbidden regression: `const offloadAnimalsToOpfsArchiveInternal = useCallback(`
- `src/hooks/__tests__/opfsArchiveOffload.test.ts` must contain `drops stale selections`, `stays disabled with a toast when OPFS archives are unavailable` — *Selections must not survive an offload that removed their animal, and a browser without OPFS must keep the animals in the Archived tab rather than pretending to offload.*

**Restoration Playbook if Overwritten:**
1. Offload lives in `barnStore/useOpfsArchiveOffload.ts`; the store supplies the adapter read/replace and selection setters.
2. Always build from `loadFreshSnapshot`, never from React state.
3. Keep the `backupVault` dynamic import; `verify:chunks` guards the split.

### IMP-101: Typed Facades Over the Barn Store Surface

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Let a screen import only the part of the store it needs, without changing the flat return object that the 200-key contract pins.
- **Summary:** Adds `src/hooks/barnStore/storeFacades.ts`: nine `Pick<BarnStore, ...>` facades (shell, animal, photo, backup, sync, species, calendar, husbandry, data) plus identity selectors, so consumers can name the slice they use and a domain-crossing call becomes visible in review.…
- **Tracked Files:** `src/hooks/workspaceStore/storeFacades.ts`, `src/hooks/__tests__/storeContract.keys.json`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/storeFacades.ts` must contain `export type WorkspaceStoreFacadeCoverage`, `WorkspaceStoreUnfacetedKeys`, `selectAnimalFacade`, `export type WorkspaceStoreBackupFacade` — *The coverage assertion is the whole point: without it the facades silently fall behind the store and stop describing the surface.*
- `src/hooks/__tests__/storeContract.keys.json` must contain `addOptimizedAnimalPhotos` — *The contract snapshot must stay byte-identical through facade work — facades are type-level and may never add, rename or reorder a key.*

**Restoration Playbook if Overwritten:**
1. Facades are type-only `Pick`s plus identity selectors; never add runtime keys to the store for them.
2. When the store gains a key, claim it in exactly one facade or the build fails by design.

### IMP-102: Animal CRUD Moved Into `useAnimalsCrud`

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Keep the four actions that write or remove animal rows together, so the revision and outbox rules are written once instead of four times.
- **Summary:** Extracts `saveAnimal`, `archiveAnimals`, `deleteAnimalsBatch` and `deleteAnimal` into `src/hooks/barnStore/useAnimalsCrud.ts` (~348 lines out of the store). Behaviour is unchanged: saves still reconcile carriers, parse genotypes lazily, merge concurrent edits and refuse with `ConcurrentEditConflictError`;…
- **Tracked Files:** `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/hooks/__tests__/animalsCrud.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useAnimalsCrud.ts` must contain `export function useAnimalsCrud`, `saveAnimalAction`, `deleteAnimalsBatchAction`, `ConcurrentEditConflictError` — *A concurrent edit must keep rejecting the save rather than silently overwrite a remote change; that check lives in the save action and nowhere else.*
- `src/hooks/workspaceStore/useEntityAdapters.ts` must contain `from './useAnimalsCrud'` — *Re-inlining save would separate the `_rev` bump from the outbox diff, which is how rows and sync operations drift apart.*
  - Forbidden regression: `const saveAnimal = useCallback(`
- `src/hooks/__tests__/animalsCrud.test.ts` must contain `takes a safety snapshot, unlinks offspring and forgets photos`, `hands retired stock to the offloader and stops when it succeeds` — *Those two tests pin the destructive-delete ordering and the archive-to-offload hand-off, the two paths where a regression loses user data.*

**Restoration Playbook if Overwritten:**
1. Animal mutations live in `barnStore/useAnimalsCrud.ts`; the store supplies a memoised adapter facade and the refs.
2. Every animal row write needs a matching `diffEntityFieldsToOperations` call with the same `_rev` and timestamp.
3. Deletes take a safety rolling snapshot before any unlink or removal.

### IMP-103: One Destructive-Restore Orchestrator With Verified Rollback

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Backups & Safety (`backup-safety`)
- **Origin:** Session Improvement
- **User Goal:** Make it impossible for a restore path to skip the safety snapshot or reorder the steps that protect a live barn.
- **Summary:** Adds `src/hooks/barnStore/restoreOrchestrator.ts` and points both the OPFS vault and rolling IndexedDB restores at it. The orchestrator owns the order once — load and refuse, safety snapshot (skipped after a wiped recovery or with an empty barn), photo-cache clear, replace with backup bookkeeping stripped, sync-state…
- **Tracked Files:** `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `docs/decisions/0001-destructive-restore.md`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/restoreOrchestrator.ts` must contain `export async function runDestructiveRestore`, `verifyRowCounts`, `Your previous workspace was put back.` — *Verification without a rollback is worse than none: it detects a bad restore and still leaves the user with it.*
- `src/hooks/workspaceStore/useOpfsVaultActions.ts` must contain `runDestructiveRestore` — *The OPFS path must not clean and replace on its own again — that is how the two restore paths drifted apart the first time.*
  - Forbidden regression: `const cleanedVaultSnap`
- `docs/decisions/0001-destructive-restore.md` must contain `Every destructive restore goes through one orchestrator`, `verify the committed row counts` — *The ordering is a contract, and an ADR is what stops a future path from quietly doing it differently.*

**Restoration Playbook if Overwritten:**
1. All restores go through `runDestructiveRestore`; callers only decode their format and add source-specific steps.
2. Keep the safety snapshot before the replace and keep the count verification plus rollback after it.
3. A new restore source gets the net for free — do not copy the sequence.

### IMP-104: Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Close the small, concrete gaps the full sweep found instead of leaving them as report findings.
- **Summary:** Three sweep fixes. (1) Quota-failure coverage: new tests drive `QuotaExceededError` through animal save, batch delete and archive offload, asserting the failure is reported and that no success toast or reload happens.…
- **Tracked Files:** `src/hooks/__tests__/animalsCrud.test.ts`, `src/hooks/__tests__/opfsArchiveOffload.test.ts`, `src/components/WipedStorageRecoveryModal.tsx`, `vite.config.ts`

**Automated Invariants Checked:**
- `vite.config.ts` must contain `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` — *A blanket host allow lets any hostname reach the dev server; the env allowlist is the supported way to admit a preview origin.*
  - Forbidden regression: `allowedHosts: true`
- `src/components/WipedStorageRecoveryModal.tsx` must contain `aria-label="Choose a backup file to recover from"` — *The input is visually hidden, so the label is the only thing that names it for assistive tech.*
- `src/hooks/__tests__/animalsCrud.test.ts` must contain `surfaces a quota failure instead of claiming the animal was saved` — *Storage-full is a normal state on a phone; the save path must report it rather than toast success over a failed write.*

**Restoration Playbook if Overwritten:**
1. Preview hostnames are per-process: start the dev server with `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<host>`, never by re-enabling blanket host acceptance.
2. Hidden inputs still need accessible names.
3. Quota paths must report and stay silent, never toast success.

### IMP-105: Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Stop a new backlog item from starting while an unfinished handoff still owns the work — the gate only looked for plans and silently ignored handoffs.
- **Summary:** Both backlog prompts now treat an open `handoff-*.yaml` as work in progress. `start_new_backlog_prompt.md` prechecks for active plans *and* handoffs whose `status:` still contains `[WIP]`/`[TODO]`, and refuses to pick a new entry until the handoff is finished;…
- **Tracked Files:** `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `docs/plans/suggestions-backlog.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`

**Automated Invariants Checked:**
- `prompts/start_new_backlog_prompt.md` must contain `handoff-*.yaml`, `open handoff` — *Without the handoff branch the precheck only guards plans, which is exactly how an unfinished handoff got abandoned for a fresh backlog item.*
- `prompts/resume_backlog_plan_prompt.md` must contain `handoff-*.yaml` — *The resume path is the one that decides what to work on when no plan exists; it must see handoffs before falling through to the starter.*
- `docs/plans/suggestions-backlog.md` must contain `no open plan and no open handoff`, `scratch pad` — *The backlog file itself has to say that it is a one-at-a-time scratch pad behind an open-work gate, or the next reader treats an empty list as an invitation.*

**Restoration Playbook if Overwritten:**
1. Both backlog prompts gate on open handoffs: continue `handoff-*.yaml` work with `[WIP]`/`[TODO]` before starting a new backlog entry.
2. The backlog is a scratch pad, not a queue — keep the header gate note and the one-at-a-time rule intact.

### IMP-106: Photo Mutations Moved Into `usePhotoMutations`

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Keep the four photo writes together, because the easy mistakes are all photo-specific: two primaries, wrong sort order, or binary payloads leaking into the sync log.
- **Summary:** Milestone 1 continuation: `src/hooks/barnStore/usePhotoMutations.ts` now owns adding optimized photos, changing the primary cover, retitling and deleting. Behaviour is unchanged — appends after existing `sortOrder`, only the first photo becomes primary when none exists, every sibling gets a `_rev` bump when the cover…
- **Tracked Files:** `src/hooks/workspaceStore/usePhotoMutations.ts`, `src/hooks/__tests__/photoMutations.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/usePhotoMutations.ts` must contain `export function usePhotoMutations`, `stripPhotoBlobsForSync`, `isPrimary: !hasPrimary && idx === 0` — *Photo binaries must never enter the sync log, and the primary rule must stay one-per-animal — both are silent corruption when they drift.*
- `src/hooks/workspaceStore/useEntityAdapters.ts` must contain `from './usePhotoMutations'` — *Re-inlining delete would separate the primary-promotion step from the delete, leaving an animal with no cover photo.*
  - Forbidden regression: `const deleteAnimalPhoto = useCallback(`
- `src/hooks/__tests__/photoMutations.test.ts` must contain `promotes the next sibling when the primary is deleted`, `never creates a second primary` — *Those two are the invariants a future “simplify photos” edit is most likely to break.*

**Restoration Playbook if Overwritten:**
1. Photo writes live in `barnStore/usePhotoMutations.ts`; the store supplies the adapter facade, cache helpers and mutation queue.
2. Keep sync operations metadata-only and keep exactly one primary per animal.

### IMP-107: Breeding Lifecycle Moved Into `useBreeding`

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Keep the rule that a breeding record and its post-birth chores agree about dates in one place, instead of five callbacks that each half-implement it.
- **Summary:** Milestone 1 continued: `src/hooks/barnStore/useBreeding.ts` owns log, outcome, recalculation, chore check-off and delete. `BreedingTaskCheckoffAction` moved with them and is re-exported from the store, so callers are unchanged.…
- **Tracked Files:** `src/hooks/workspaceStore/useBreeding.ts`, `src/hooks/__tests__/breeding.test.ts`, `src/hooks/useWorkspaceStore.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useBreeding.ts` must contain `export function useBreeding`, `getPendingBreedingCleanupTasks`, `recalculatePostBirthTasksForBreeding` — *A breeding write that forgets to clear or shift its chores leaves the barn showing work for a litter that will never arrive.*
- `src/hooks/workspaceStore/useBreedingAndTasks.ts` must contain `from './useBreeding'` — *Re-inlining any one breeding callback would split the date coupling that this module exists to hold together.*
  - Forbidden regression: `const logBreedingWithCascade = useCallback(`
- `src/hooks/__tests__/breeding.test.ts` must contain `clears pending chores when the breeding is marked missed`, `refuses to run before a birth date is recorded` — *These two guard the cleanup and the precondition that keeps a wrong-date recalculation from silently moving chores.*

**Restoration Playbook if Overwritten:**
1. Breeding writes live in `barnStore/useBreeding.ts`; the store supplies the adapter facade, calendar queue and online probe.
2. Never save a breeding status change without reconciling its linked post-birth chores.

### IMP-108: React-Free Store Ports Factory (`createStorePorts`)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Let backup import, reconciliation and tests drive the same mutation slices as the UI, without mounting a React component to get a write queue and revision allocator.
- **Summary:** Milestone 1 complete: `src/hooks/barnStore/storePorts.ts` builds the shared deps bundle for the extracted slices — serial write queue that survives a rejected mutation, per-entity revision allocation that never goes backwards even when handed a stale rev, the persisted logical sync counter, a caller-owned snapshot ref…
- **Tracked Files:** `src/hooks/workspaceStore/storePorts.ts`, `src/hooks/__tests__/storePorts.test.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/storePorts.ts` must contain `export function createStorePorts`, `bumpRecordRevision`, `allocateNextLogicalCounter` — *A second revision allocator or counter source would let two writers mint the same revision for one entity.*
- `src/hooks/__tests__/storePorts.test.ts` must contain `keeps going after a rejection` — *A rejected mutation that kills the queue silently freezes every later write in the session.*

**Restoration Playbook if Overwritten:**
1. Unmountable callers build deps with `createStorePorts({ deviceId, snapshotRef })` rather than hand-rolling a queue and rev counter.
2. One storage-backed sync counter; never a second in-memory counter.

### IMP-109: Milestone Closure Is Not a Turn Boundary

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** A handoff run asked to go milestone to milestone stopped after each green verification instead of continuing, because the closure ritual read like the end of the work.
- **Summary:** The handoff now states its own execution policy: a milestone is not a turn boundary and not a stopping point, and gates, registry entries and commits are batched to the end of the run (IMP-303 tightened this from the earlier per-milestone checkpoint).…
- **Tracked Files:** `GEMINI.md`, `prompts/resume_backlog_plan_prompt.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`

**Automated Invariants Checked:**
- `prompts/resume_backlog_plan_prompt.md` must contain `not a stopping point`, `Execution Continuity`, `only acceptable reason to stop with work left` — *Without the continuity rule the resume workflow hands back after every verified milestone — the exact behaviour this entry exists to prevent.*
- `GEMINI.md` must contain `execution_policy`, `not a stopping point` — *The rule has to live in the always-loaded rules, not in a single handoff: a finished handoff is deleted, so a rule parked only in one disappears with it.*

**Restoration Playbook if Overwritten:**
1. A milestone is a progress note, not a stop: start the next milestone in the same run, and batch gates, registry entries and the commit to the end.
2. Only an empty remaining list or an exhausted budget ends a handoff run; report budget stops as budget, with what landed.

### IMP-110: Sync Outbox Retention (Age Window Plus Hard Cap)

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Stop the sync operation log from growing for the life of the install, which made every full rewrite pay for the entire history.
- **Summary:** Milestone 3, first half: `src/domain/syncRetention.ts` decides what a bounded outbox keeps, and the store applies it in `replaceSyncOperationsWithRetention` on every full rewrite — the path all merges and conflict resolutions already go through.…
- **Tracked Files:** `src/domain/syncRetention.ts`, `src/hooks/useWorkspaceStore.ts`, `EXTRACTION_INVENTORY.md`, `src/hooks/__tests__/syncRetention.test.ts`

**Automated Invariants Checked:**
- `src/domain/syncRetention.ts` must contain `export function planSyncOperationRetention`, `DEFAULT_SYNC_RETENTION_POLICY` — *Retention is a policy decision, not a storage detail; it has to stay a pure, testable function.*
- `src/hooks/workspaceStore/useSyncOutbox.ts` must contain `planSyncOperationRetention`, `replaceSyncOperationsWithRetention` — *Without the prune on the rewrite path the outbox silently returns to unbounded growth, which is exactly the regression this entry exists to prevent — and the policy stays in the…*

**Restoration Playbook if Overwritten:**
1. Expire by age before cap, never the reverse: a young operation is never dropped merely because the log is large.
2. Undated operations are kept; treat an unparseable timestamp as recent.

### IMP-111: Bulk Sync-Conflict Resolution in One Merge

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Clearing a review queue of conflicts meant clicking through each one, and each click rewrote the snapshot and the whole operation log — twenty conflicts, twenty full merges.
- **Summary:** Milestone 3, second half: `resolveAllSyncConflictsAction` builds one operation per open conflict, merges them together, writes the snapshot and op log once, then marks each conflict resolved. Returns how many were resolved; `resolveSyncConflict` keeps its per-item path.…
- **Tracked Files:** `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `src/hooks/__tests__/syncConflictBulkResolve.test.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSyncConflictResolution.ts` must contain `export async function resolveAllSyncConflictsAction`, `resolve all sync conflicts` — *A bulk path that loops the single resolver would silently reintroduce one full merge per conflict.*
- `src/hooks/__tests__/syncConflictBulkResolve.test.ts` must contain `merges every open conflict in a single pass` — *The single-merge property is the entire point of this action and is invisible from the outside.*

**Restoration Playbook if Overwritten:**
1. Bulk resolution builds all operations first, merges once, then marks conflicts resolved.
2. Open conflicts are those with `resolved === false`; never re-resolve an already cleared one.

### IMP-112: Seeded Property Tests for `mergeDeltaOperations`

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Hand-picked merge fixtures prove one path each; nothing checked the properties multi-device sync actually depends on across many different divergences.
- **Summary:** Milestone 4: `src/domain/__tests__/mergeDeltaProperties.test.ts` drives real `diffSnapshotsToSyncOperations` output through the merge engine across five seeds, asserting that merge order does not change the resulting operation set, that operation ids never duplicate, that replaying the same delta is idempotent, that…
- **Tracked Files:** `src/domain/__tests__/mergeDeltaProperties.test.ts`

**Automated Invariants Checked:**
- `src/domain/__tests__/mergeDeltaProperties.test.ts` must contain `mergeDeltaOperations`, `diffSnapshotsToSyncOperations`, `SEEDS` — *The seeds must stay fixed: a random seed turns a reproducible failure into an intermittent one.*

**Restoration Playbook if Overwritten:**
1. Merge properties: order-independent op set, no duplicate ids, idempotent replay, stable local order, bounded log.
2. Keep the seed list literal so a failing case is reproducible.

### IMP-113: Bulk Conflict Resolution Is Reachable From the Review Log

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** The batched resolver existed but nothing could call it — the review UI only had per-conflict buttons, so the whole queue still meant clicking each row.
- **Summary:** The Field Collision Review Log header now carries **Keep all applied** and **Use all alternate** whenever more than one conflict is open. They share the row lock under a dedicated key (never a real conflict id), so a bulk run and a row click cannot overlap.…
- **Tracked Files:** `src/components/ImportExportHubScreen.tsx`, `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `docs/contracts/barn-store-contract.md`

**Automated Invariants Checked:**
- `src/components/ImportExportHubScreen.tsx` must contain `BULK_RESOLVE_LOCK_KEY`, `Keep all applied`, `Use all alternate` — *The bulk resolver is worthless if no control reaches it, and an unlocked bulk run can interleave with a row click.*
- `src/hooks/workspaceStore/useSyncConflictResolution.ts` must contain `typeof conflictId !== 'string'`, `resolveAllSyncConflictsAction` — *The list form is the only route to the single-merge path; without it the bulk buttons silently fall back to one merge per conflict.*

**Restoration Playbook if Overwritten:**
1. Bulk resolve lives on the review-log header, guarded by its own lock key.
2. Adding a store key means claiming it in a facade and recording it in the contract changelog.

### IMP-114: Contract-Change Gate Requires a Recorded Reason

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** The contract test froze the key set but said nothing about why it changed, so a snapshot edit could land with no explanation beyond the diff.
- **Summary:** Milestone 6, first half: `npm run verify:contract` compares `storeContract.keys.json` against `docs/contracts/store-contract.md`. The doc must declare the current key count and the snapshot’s SHA-256, and carry at least one dated changelog entry;…
- **Tracked Files:** `scripts/verify-contract-changelog.ts`, `docs/contracts/store-contract.md`, `package.json`

**Automated Invariants Checked:**
- `docs/contracts/store-contract.md` must contain `## Changelog`, `- Keys: `, `- SHA-256:` — *The doc is the gate’s only input; without the declared count, hash and a changelog section the gate has nothing to compare.*
- `package.json` must contain `verify:contract` — *A gate that is not in `npm run verify` is a gate nobody runs.*

**Restoration Playbook if Overwritten:**
1. Changing the store contract: update the snapshot, add a dated changelog line, then update the declared key count and SHA-256 in the same change.
2. The hash is over the snapshot file’s exact bytes.

### IMP-115: Coverage Provider With a Ratcheted Floor

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Test count is not coverage: the suite could grow while whole modules stayed untested, and nothing in the pipeline would notice.
- **Summary:** Milestone 6 complete: `@vitest/coverage-v8` is installed at the vitest version, `vitest.config.ts` measures `src/**` (tests excluded) and enforces floors of 47% statements, 39% branches, 33% functions and 48% lines, and `npm run verify:coverage` joins `npm run verify`.…
- **Tracked Files:** `vitest.config.ts`, `package.json`

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `provider: 'v8'`, `thresholds:` — *A provider without thresholds reports coverage and enforces nothing — the exact state this entry replaces.*
- `package.json` must contain `verify:coverage` — *The floor only holds if the pipeline runs it.*

**Restoration Playbook if Overwritten:**
1. Coverage floors are a ratchet: raise them when the real numbers rise, lower them only with a recorded reason.
2. Coverage measures `src/**` minus tests; do not exclude source to make a floor pass.

### IMP-116: Timing Instrumentation for Restores

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Slow restores were reported as “it feels slow”, with no number to compare across barn sizes or releases.
- **Summary:** Milestone 5, third item: `src/utils/perfTiming.ts` provides a bounded recorder that times an async operation, records whether it resolves or rejects, rounds to hundredths and never throws into the caller.…
- **Tracked Files:** `src/utils/perfTiming.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/utils/__tests__/perfTiming.test.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/restoreOrchestrator.ts` must contain `appPerfTimings.time('restore:destructive'` — *Instrumentation that is not on the shared restore path measures nothing, because every restore goes through this function.*
- `src/utils/perfTiming.ts` must contain `createPerfTimingRecorder`, `while (kept.length > limit)` — *The ring bound is what keeps instrumentation from becoming its own memory leak.*

**Restoration Playbook if Overwritten:**
1. Wrap long operations with `appPerfTimings.time(label, fn)`; never let measurement throw into the caller.
2. Keep the sample ring bounded.

### IMP-117: Conflicts Can Be Cleared by Expiry Without a Delete Path

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** The review log kept every collision ever detected, and the loader sorted the whole history on every load — but there was no way to delete a row, so nothing could ever age out.
- **Summary:** Milestone 3 tail: `src/domain/syncConflictExpiry.ts` decides what ages out and the store applies it during conflict hydration, using a new `deleteSyncConflictsFromIdb` indexed delete. The rule that matters more than the window: **an unresolved conflict never expires**, because resolving is a decision only the owner…
- **Tracked Files:** `src/domain/syncConflictExpiry.ts`, `src/storage/localSyncChannels.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/__tests__/syncConflictExpiry.test.ts`, `EXTRACTION_INVENTORY.md`

**Automated Invariants Checked:**
- `src/domain/syncConflictExpiry.ts` must contain `export function planSyncConflictRetention`, `conflict.resolved === true` — *The resolved check is the safety property: expiring an open conflict destroys an undecided choice.*
- `src/hooks/workspaceStore/useStartupHydration.ts` must contain `planSyncConflictRetention`, `deleteSyncConflictsFromIdb` — *A planner nobody calls leaves the log growing forever — the state this entry replaces.*

**Restoration Playbook if Overwritten:**
1. Only resolved conflicts expire; the window runs from `resolved_at`.
2. Deleting review-log rows is best effort: the log is history, not source of truth.

### IMP-118: Development Page Is Called Development Again

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** “The Development” started life as a section title inside Settings and got carried over as the page name when the section became its own screen. The page is the development and diagnostics console; it should say so.
- **Summary:** Every user-visible label now reads **Development**: the route title and lazy-route label in `src/App.tsx`, the Settings launcher tooltip, the two offline/probe hints, the weather panel’s pointer, the About modal entry, the back links from the Prompts Directory and the Suggestions Backlog, the diagnostics log message,…
- **Tracked Files:** `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/AboutModal.tsx`, `src/components/PromptsDirectoryScreen.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/storage/weatherForecast.ts`

**Automated Invariants Checked:**
- `src/components/routes/development.tsx` must contain `label: 'Development'` — *The old settings-section title was the page name by accident; keeping it out of the route table is the point of this entry.…*
  - Forbidden regression: `The Development`
- `src/components/DevelopmentScreen.tsx` must contain `Development` — *User-visible copy must not reintroduce the section title as a page name.*
  - Forbidden regression: `The Development`

**Restoration Playbook if Overwritten:**
1. The page is “Development”; the route key and component names were renamed in IMP-120.
2. Renaming user-visible copy in `src/App.tsx` requires regenerating its boot-entry checksum in the same commit.

### IMP-119: Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** CI & Tooling (`ci-tooling`)
- **Origin:** Session Improvement
- **User Goal:** Keep the app modular and reusable so the same source deploys from a differently named repository without hand-editing public URLs.
- **Summary:** Moves every public URL the build emits behind one authored value, `package.json#homepage`. A new `scripts/siteIdentity.ts` resolves origin, deployment base path and sitemap date - explicit `--base` flag first, then `GITHUB_REPOSITORY` in CI, then the homepage path - into `%SITE_URL%` / `%SITE_BASE%` / `%SITE_LASTMOD%`…
- **Tracked Files:** `scripts/siteIdentity.ts`, `scripts/verify-site-identity.ts`, `vite.config.ts`, `index.html`, `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `IMPROVEMENTS.md`, `AGENTS.md`

**Automated Invariants Checked:**
- `scripts/siteIdentity.ts` must contain `%SITE_URL%`, `resolveSiteIdentity`, `GITHUB_REPOSITORY`, `site-identity-tokens` — *Every emitted site URL, base path and sitemap date must be resolved from one authored homepage value plus the build base path rather than repository-specific literals.*
- `vite.config.ts` must contain `siteIdentityPlugin` — *The site-identity plugin must stay registered in Vite so dev HTML and the built public assets share one URL source.*
- `scripts/verify-site-identity.ts` must contain `rel="canonical"`, `Sitemap:`, `<loc>`, `404.html`, `--base` — *A gate must compare the emitted canonical, robots sitemap, sitemap location and 404 redirect against the build base instead of trusting the token substitution.*
- `package.json` must contain `"verify:site-identity"` — *The site-identity gate needs a stable npm entry point for CI.*
- `.github/workflows/ci.yml` must contain `npm run verify:site-identity -- --base=` — *CI must run the site-identity gate right after the subpath build, while that build is still in dist.*
- `.github/workflows/deploy-pages.yml` must contain `bun scripts/verify-site-identity.ts --base=` — *The Pages deploy must gate on the real base_path it is publishing, not one inferred from source.*

**Restoration Playbook if Overwritten:**
1. Keep both token passes in `site-identity-tokens`: `transformIndexHtml` (order `pre`) for `index.html` and `closeBundle` for the `public/` files Vite copies verbatim.
2. Never re-introduce a hardcoded owner, repository or `/Pedigree/` path in `index.html`, `public/robots.txt`, `public/sitemap.xml` or `public/404.html`; author the URL once in `package.json#homepage`.
3. Keep base-path precedence as explicit `--base` (including `/`, which must win over the homepage path for root and custom-domain deploys), then `GITHUB_REPOSITORY`, then the homepage path; reordering it silently breaks subpath or root deployments.
4. Run `npm run verify:site-identity -- --base=<deployment base>` after every build; it is the only check that reads the emitted canonical, robots and sitemap URLs and the 404 redirect against the base actually used.

### IMP-120: Development Rename Reaches Files, Symbols and the Route Key

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** Renaming only the labels left the old settings-section name everywhere else — file names, component names, prop names, the route key, the guardrails module and the crash-dump filename — so the codebase still called the page by the wrong…
- **Summary:** The rename is complete rather than cosmetic: `TechyStuffScreen.tsx` → `DevelopmentScreen.tsx`, `TechyStuffErrorBoundary.tsx` → `DevelopmentErrorBoundary.tsx`, `domain/techyStuffGuardrails.ts` → `domain/developmentGuardrails.ts` (test included), `onOpenTechyStuff` → `onOpenDevelopment`, `onBackToTechyStuff` →…
- **Tracked Files:** `src/components/DevelopmentScreen.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `vitest.config.ts`

**Automated Invariants Checked:**
- `src/components/DevelopmentScreen.tsx` must contain `DevelopmentScreen` — *The screen file anchors the rename; if it disappears the rest of the renames are dangling.*
- `src/domain/developmentGuardrails.ts` must contain `evaluateStorageQuotaForOperation` — *The guardrails module carries the page policy; it must stay findable under the new name.*
- `src/components/routes/development.tsx` must contain `DevelopmentScreen` — *The route key was the last place the old section title survived in code.*
  - Forbidden regression: `techyStuff`

**Restoration Playbook if Overwritten:**
1. The page, its files and its route key are all “development”; only historical changelog prose may still name the old section.
2. Any rename touching `src/App.tsx` must regenerate its boot-entry checksum in the same commit.

### IMP-121: Sync-Conflict Slice Leaves Prop Drilling

- **Release Milestone:** Alpha 3 (`alpha-3`)
- **Category:** Workflow & UI Polish (`workflow-polish`)
- **Origin:** Session Improvement
- **User Goal:** The Import/Export hub was handed conflicts and their two actions as props it only forwarded to one panel, so every conflict change re-rendered the whole hub and the derived open-conflict list was rebuilt on every render.
- **Summary:** First slice of the milestone 5 context split: `hooks/barnStore/syncConflictSlice.tsx` now carries `syncConflicts`, its two actions and a memoised `openConflicts` list on their own context, and `SyncConflictSliceProvider` wraps the hub in `App.tsx`.…
- **Tracked Files:** `src/hooks/workspaceStore/syncConflictSlice.tsx`, `src/hooks/__tests__/syncConflictSlice.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/syncConflictSlice.tsx` must contain `selectOpenConflicts`, `SyncConflictSliceProvider`, `useSyncConflictSlice` — *The slice is the only place the open-conflict list is derived; losing it re-introduces per-render filtering.*
- `src/components/ImportExportHubScreen.tsx` must contain `useSyncConflictSlice` — *The hub reads conflicts from the slice; re-adding the props restarts prop drilling for the next screen.*
  - Forbidden regression: `onResolveSyncConflict`, `onDismissSyncConflict`

**Restoration Playbook if Overwritten:**
1. Wrap any consumer that needs conflicts in `<SyncConflictSliceProvider>`; it throws outside one, by design.
2. Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.
3. Add the next slice the same way: provider at the route, derived lists memoised inside it.

## 2026-11-28 — Append-Only Ledgers Generated From Their Registries
Why:        IMPROVEMENTS.md and PROMPT_CHANGES.md were hand-maintained and generated at the same time, so the append-only header vanished on regeneration and their prose silently drifted from the registries.
Changed:    `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/types.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `scripts/verify-prompts.ts`, `scripts/verify-site-identity.ts`, `vite.config.ts`, `package.json`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`
Rejected:   Keeping a hand-appended ledger tail that regeneration carries over. It lost because two writers had already drifted ten lines in PRM-003/PRM-004, and once appends moved to the registry the region logic rendered the new contract entry and then cut it back out of the file.
Status:     active

## 2026-11-28 — Vault State Moves to Its Own Slice
Why:        The Import/Export hub accepted four vault collections and five vault actions as props and forwarded every one to a backup panel, so a single new vault snapshot re-rendered the whole hub.
Changed:    `src/hooks/workspaceStore/vaultSlice.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

## 2026-11-28 — Sync State Moves to Its Own Slice
Why:        The Import/Export hub accepted the outbox, backup status, storage-protection status and the whole backup-sync/cloud-sync action surface as nineteen props it only forwarded to the sync and backup panels, so any outbox or cloud-sync change…
Changed:    `src/hooks/workspaceStore/syncStateSlice.tsx`, `src/hooks/__tests__/syncStateSlice.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

## 2026-11-28 — Rev-Keyed Memoised Species Selectors
Why:        `baseSpeciesData` re-filtered and re-sorted every collection whenever the snapshot object changed identity, which any settings or outbox write does, so an untouched collection paid a full localeCompare sort on every store write.
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active

## 2026-11-28 — Selector Cache Flushed on Dataset Replacement
Why:        The rev-keyed selector cache keyed on row ids and revisions could not tell a restored or imported dataset from the one it replaced: a backup holding the same ids at the same revisions with different field values would have been served from…
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`
Status:     active

## 2026-11-28 — Render-Level Store Harness
Why:        Every store test so far was a pure-function test or a key snapshot, so the loops that actually break — a real React commit, a write through the adapter, a snapshot that comes back as a new object, derived selectors and their memo…
Changed:    `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `src/storage/__tests__/support/inMemoryOpfs.ts`, `package.json`
Status:     active

## 2026-11-28 — Checksum-Level Restore Verification
Why:        Restores verified only row counts, so a backup that landed the right number of animals with the wrong field values passed verification and silently overwrote the barn.
Changed:    `src/domain/snapshotChecksum.ts`, `src/domain/__tests__/snapshotChecksum.test.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`
Status:     active

## 2026-11-28 — Prompt Changelog Wires Up Like the Improvements Ledger
Why:        The prompt changelog was generated like IMPROVEMENTS.md but every entry still rendered the legacy `### PRM-0NN:` block, and its status vocabulary could not name the entry that replaced it.
Changed:    `src/domain/promptRegistry.ts`, `src/domain/ledgerContract.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `PROMPT_CHANGES.md`
Rejected:   Requiring `Supersedes` as the opt-in condition. It reads well for a revision but makes the contract branch unreachable for a first kept version, so no prompt entry could ever render the documented shape.
Status:     active

## 2026-11-28 — The Prompt Ledger Rejects Half-Opted-In Entries
Why:        An entry that set `decidedOn` but not `version` or `commitShaOrTag` rendered as a legacy `### PRM-` block with no failure, so a change could look logged while only part of it was.
Changed:    `src/domain/promptRegistry.ts`, `scripts/verify-prompts.ts`, `src/domain/__tests__/promptRegistry.test.ts`
Rejected:   Relying on review to catch it. The bug this closes was a field combination the formatter ignored in silence, so a check that only runs when someone notices cannot be the gate.
Status:     active

## 2026-11-28 — Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths
Why:        After the Alpha 3 slice work, the docs no longer described the tree: README/CONTRIBUTING/CLAUDE listed a six-gate verification suite that had grown to ten, ARCHITECTURE still pointed at the pre-split registry path, the module folders with…
Changed:    `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `AGENTS.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`, `docs/ARCHITECTURE_GUIDE.md`, `scripts/README.md`, `src/engine/README.md`, `src/features/README.md`, `src/storage/README.md`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/storePorts.ts`, `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/imageOptimizationSpec.ts`, `src/domain/backupVault.ts`, `src/domain/geneticsEngine.ts`, `src/domain/carrierGenetics.ts`, `src/domain/showResults.ts`, `src/domain/alerts.ts`, `src/domain/deviceCapability.ts`, `src/domain/backupArchive.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProbes.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/offThreadWorkerClient.ts`, `src/utils/webFileActions.ts`, `src/utils/useAsyncSubmitLock.ts`, `src/utils/useAccessibleDialog.ts`, `ios-wrapper/README.md`, `.github/WORKFLOWS_GUIDE.md`
Status:     active

## 2026-11-28 — Storage Adapters Exercised Through Their Failure Arms
Why:        Branch coverage sat at 41% with the storage layer weakest (webSqliteAdapter 36%, sqliteIdbPersistence 32%, browserStorageAdapters 0%), and the untaken arms were exactly the offline failure paths: QuotaExceededError purge-and-retry,…
Changed:    `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts`, `src/storage/__tests__/opfsVaultCorruption.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ledger Opt-In Gates for New Entries & Prompt Verification in CI
Why:        Both ledger gates only rejected half-opted-in entries, so a brand-new prompt revision or improvement could still be logged in the old `### IMP-` / `### PRM-` shape simply by omitting every ledger field — and `verify:prompts` ran nowhere in…
Changed:    `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `scripts/verify-prompts.ts`, `scripts/verify-improvements.ts`, `.github/workflows/ci.yml`
Status:     active

## 2026-11-28 — Tier A Screens and the Backup/Export Surfaces Render-Tested
Why:        The suite had one render-level file against 53 components and 68k lines, so a selector, a dialog gate or a save-lock regression could reach the user with every gate green.…
Changed:    `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/hooks/__tests__/speciesSwitch.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter
Why:        webSqliteAdapter.ts was still 2,609 lines and carried three unrelated jobs inside one class: connection lifecycle, reading every barn table back into a snapshot, and its own copies of the transaction envelope, batch-write and…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/sqliteMutationHelpers.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/storage/__tests__/sqliteMutationHelpers.test.ts`, `src/storage/webSqliteAdapter.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Handoff Closure Must Scan Every Handoff File
Why:        Finishing one handoff was reported as `NO PENDING WORK` while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps. The workflow only ever looked at the file it was reading, so a second open handoff was invisible at…
Changed:    `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Coverage Ratchet Raised and the CSV Exporter Executed End to End
Why:        The coverage floors were still set against the 48/40/34/49 baseline, roughly four points under the post-render-test measurement, so a new untested module could absorb the render gains before the gate noticed.…
Changed:    `vitest.config.ts`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ratchet Tests That Freeze the Pinned Legacy ID Lists
Why:        The pinned legacy lists made the opt-in gates sound, but nothing stopped the lists themselves from growing: appending a new entry ID to `LEGACY_*_ENTRY_IDS` exempts that entry from the contract without touching a verifier, so the gate…
Changed:    `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Store Entity CRUD and Backup Import Controllers
Why:        `src/hooks/useBarnStore.ts` was still 7,676 lines because every flat collection repeated the same write by hand: queue the mutation, look up the previous row, allocate a revision, persist, diff it into the outbox, reload, toast.…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/__tests__/backupImportController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Barn Store Cascade Controllers and One Shared Slice-Port Bundle
Why:        The remaining store actions that touch more than one row (show legs, feed-batch allocations, reservation waitlist sync, task calendar export) still hand-rolled the whole queue/diff/reload sequence, and every one of the nine `use*` slices…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/slicePorts.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Retire the Domain Binary/Archive Compatibility Shims
Why:        `src/domain/binaryEncoding.ts` and `src/domain/importers/archiveAndCsvUtils.ts` were eight-line re-export shims kept alive for six callers plus three tests.…
Changed:    `src/domain/binaryEncoding.ts`, `src/domain/importers/archiveAndCsvUtils.ts`, `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ledger Gates Reject Impossible Dates and Dangling Replacements
Why:        The gates checked that the ledger fields were present but never what they said: `decidedOn: 2026-13-45` rendered an impossible heading and passed both verifiers, and a `supersededBy: PRM-999` typo was accepted even though no such entry…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Diagnostics Panel Drops In-Flight Refreshes After Unmount
Why:        CI kept failing the render tests with `ReferenceError: window is not defined` from a state update dispatched by `DiagnosticsAndSupportPanel`, so a suite that passes locally would go red on an unrelated commit — the failure looked like the…
Changed:    `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port
Why:        The modularity handoff requires the layer checks to cover components and storage, but nothing measured how many UI files still load a storage module at runtime, so the UI decoupling milestone had no denominator and could regress silently.…
Changed:    `scripts/audit-layers.ts`, `scripts/ui-storage-coupling-budget.json`, `scripts/layer-allowlist.json`, `src/app/ports/installPrompt.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/DeviceCapabilityCard.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/BarnSchedulerGantt.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/HealthReferencePanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/__tests__/pwaInstallPort.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions
Why:        Only the model layer and a handful of render surfaces were tested while 76 files carried zero executable coverage, so the app's largest screens, the JSON sanitizer defaults and the store mutations could regress without a single failing…
Changed:    `vitest.config.ts`, `src/domain/__tests__/modelsNormalizers.test.ts`, `src/domain/__tests__/crmReportsAndBackupSanitization.test.ts`, `src/components/__tests__/clientCrm.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/hooks/__tests__/workspaceStoreActions.test.tsx`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Move the Offline Ideas Backlog Behind an @app Port
Why:        The suggestions screen is a developer screen with no persistence logic of its own, yet it imported `loadCapturedIdeas`, `saveCapturedIdea`, `deleteCapturedIdea` and `clearCapturedIdeas` straight out of `src/storage/capturedIdeasStore`.…
Changed:    `src/app/ports/ideasBacklog.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/__tests__/suggestionsIdeasPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests
Why:        The remaining zero-coverage workspace screens (feed inventory, judge notebook) and the partially covered animal editor and HerdBoss importer were the largest cheap gaps left after IMP-146, and the global floors still sat a full point below…
Changed:    `vitest.config.ts`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/animalEditor.render.test.tsx`, `src/domain/__tests__/herdBossImporter.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Lift the Species Profile Save Out of useBarnStore
Why:        `useBarnStore` was still a 6,743-line function with no internal seam, so a change to the species editor paid the cost of the whole file and every branch touched the same merge surface.…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileActions.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Give useBarnStore Section Banners and Move the Inline Return Closures Out
Why:        After the slice work, `useBarnStore` was still one unbroken 6.5k-line function: a reader had no way to see the seams while scrolling, and the frozen 200-key return literal still carried four closures (`clearStatusMessage`,…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/workspaceStore/useReservationSale.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/reservationSale.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Route the Crash Surfaces Through an Injectable Diagnostics Port
Why:        The three surfaces that exist to survive a crash (`CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`) each imported the crash logger, the freeze coordinator or the off-thread bundle builder directly, so the recovery UI…
Changed:    `src/app/ports/diagnostics.ts`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/AsyncErrorToastHost.tsx`, `src/components/__tests__/diagnosticsPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Developer Console and External Importer Render Coverage
Why:        The developer console carried 341 statements with zero executable coverage and the external importer panel sat at 24% even though both are screens a breeder opens to recover from a bad import or a storage problem.
Changed:    `vitest.config.ts`, `src/components/__tests__/developmentConsole.render.test.tsx`, `src/components/__tests__/externalImporterPanel.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Fail the Verify Suite on a Finished Handoff or Plan File
Why:        Finished plans and handoffs were meant to be deleted as they finished, but nothing enforced it: a completed handoff stayed in `docs/plans/` and came back on every startup as an `EXISTING INCOMPLETE:` notice, so the rule lived only in prose.
Changed:    `scripts/verify-plans.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Drain the Diagnostics Panel and Photo Compression Through @app Ports
Why:        `DiagnosticsAndSupportPanel` made twenty direct crash-logger calls and seven photo surfaces compressed uploads by importing `webImageOptimizer`, so the support bundle builder and every editor depended on storage modules they cannot render…
Changed:    `src/app/ports/diagnostics.ts`, `src/app/ports/imageOptimizer.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port
Why:        Four more screens still imported the crash logger directly: the developer console and the photo gallery for `logDiagnosticEvent`, the import hub for `emitAsyncErrorToast`, and the print preview for the dismiss/isMemory/log quartet.
Changed:    `src/app/ports/diagnostics.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Close the Component→Storage Coupling Ledger at Zero
Why:        The last 31 component→storage runtime edges still sat in the two hub screens and a handful of single-capability stragglers, so `scripts/ui-storage-coupling-budget.json` could never reach empty and the `/engine` extraction was blocked…
Changed:    `src/app/ports/storageProtection.ts`, `src/app/ports/localSyncChannels.ts`, `src/app/ports/offThreadWorkerClient.ts`, `src/app/ports/opfsStorage.ts`, `src/app/ports/deviceCapabilityDetector.ts`, `src/app/ports/backgroundFreezeCoordinator.ts`, `src/app/ports/pwaUpdateManager.ts`, `src/app/ports/storageProbes.ts`, `src/app/ports/photoHydration.ts`, `src/app/ports/weatherForecast.ts`, `src/app/ports/vetDocsFolder.ts`, `src/app/ports/feedTagOcr.ts`, `src/app/ports/pedigreeOcrScanner.ts`, `src/app/ports/passphraseCrypto.ts`, `src/app/ports/p2pLanChannel.ts`, `src/app/ports/webSqliteMaintenance.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Mount the Memo, Wool, Mileage and Founder Species Panels
Why:        Four species workspaces that breeders open routinely — the memo pad, the wool harvest panel, the mileage/tax panel and the founder & heritability panel — carried zero executable statements, so their summaries and form transitions were only…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Lazy-Load the Home Species Screen Off the Boot Bundle
Why:        Every workspace route was already code-split except the one every launch renders first: `HomeSpeciesScreen` was still a static import in the boot-locked shell, so its tables, cards and species summaries were parsed and compiled as part of…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove the Framework Layers Stand Alone Before Any /engine Extraction
Why:        The /engine milestone had one unproven claim left: that `src/engine`, `src/features` and `src/utils` could travel to a standalone package unchanged.…
Changed:    `scripts/rehearse-engine-extraction.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/parentPickerAndMemory.test.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/plans/handoff-modularity-reusability.yaml`
Status:     active

## 2026-11-28 — Mount the Health Reference and Settings Screens
Why:        The health reference library and the Settings & Sync screen were the two largest remaining modules with zero executable statements (~1,500 lines between them), even though settings is the screen every breeder visits at least once and the…
Changed:    `vitest.config.ts`, `src/components/__tests__/healthAndSettingsPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph
Why:        The 688,280-byte `sql-wasm.wasm` build sat on every cold start: `webSqliteAdapter.ts` imported `sql.js` and `sql-wasm.wasm?url` at module scope, so rolldown put the 58 KB `vendor-sql` chunk in the modulepreload graph and the WASM download…
Changed:    `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Mount the Reports, Journal and Bench Screens
Why:        Three daily-use workspaces — the printable reports catalog, the personal barn journal and the fast sequential entry bench — still had zero executable statements, so their species switching, filter selects and cage-walk queue were only ever…
Changed:    `vitest.config.ts`, `src/components/__tests__/reportsJournalBench.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner
Why:        The animal photo gallery, the first-run home screen and the cross-species migration modal were the last three component modules at zero executable statements, and the offline pedigree scanner was at 2% because nothing exercised its file…
Changed:    `vitest.config.ts`, `src/components/__tests__/photoHomeMigration.render.test.tsx`, `src/storage/__tests__/pedigreeOcrGuards.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Weather Client and the LAN WebRTC Transport
Why:        The opt-in weather client sat at 6% and the generic LAN WebRTC transport at 14%: both are the kind of code that only runs when a breeder is offline or pairing two devices on the same Wi-Fi, which is exactly when a silent regression is…
Changed:    `vitest.config.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Protect Live Hosting From Any Dev Copy, Not Just This One
Why:        The hosting rules named one repository and one branch, so an agent working in a different dev copy could read them as “not about this tree” and delete `deploy-pages.yml`, retarget the Pages workflow or push to `release` — all of which are…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”
Why:        A browser-level network failure surfaced in the weather drawer as the raw `TypeError: Failed to fetch` for both Refresh and the city lookup, which reads like a bug in the app rather than a dropped connection.
Changed:    `src/storage/weatherForecast.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Render the Weather Drawer's Failed Refresh
Why:        IMP-166 fixed the copy in the storage layer and pinned it there, but nothing checked that the drawer actually renders that message or that the cached days survive the failure — a component change could have dropped either promise while the…
Changed:    `src/components/__tests__/weatherDrawer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move the Print-Stage Presenters Into the Document-Export Feature
Why:        The coupling milestone had one presenter extraction left unbuilt: `PrintPreviewModal` (2,228 lines) carried the pure print-document composition rules itself, so any other printable surface had to import a React component to reuse them.
Changed:    `src/features/document-export/printStagePresenters.ts`, `src/features/document-export/index.ts`, `src/utils/webFileActions.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Barn Scheduler Gantt Timeline
Why:        The drag-and-drop Gantt timeline sat at zero coverage: it is the only place a breeder nudges chore dates, applies smart escalations and reconciles a LAN outbox, and a regression there would look like chores silently moving or vanishing.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Add a Pure Reminder Schedule Builder for On-Device Delivery
Why:        The app has no reminder implementation at all, and the first platform-ingress milestone needs the scheduling rules to exist before any delivery channel (service worker or WorkerManager) can transport them.
Changed:    `src/features/reminders/reminderSchedule.ts`, `src/features/reminders/index.ts`, `src/features/reminders/__tests__/reminderSchedule.test.ts`, `docs/plans/handoff-platform-ingress.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover Gantt Drag, Resize and Keyboard Rescheduling
Why:        IMP-169 covered the Gantt grid but left its pointer path untested: dragging a bar, resizing its start edge and arrow-key nudging are the gestures that actually write new chore dates, and a sign error there would move work silently.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Gantt LAN Handshake Wiring
Why:        The Gantt drawer mounts the whole LAN pairing UI — offer code, answer code, connect, push outbox, shared folder — but every one of those handlers was unreachable in tests because jsdom has no WebRTC, so a mis-wired argument would have…
Changed:    `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Add the Web Reminder Delivery Port and Persisted Opt-In
Why:        The schedule builder needs a channel: an opt-in that survives reloads, a permission handshake that never nags, and delivery that cannot double-fire when a tab is reopened — with the layering rule that `src/storage` may not import…
Changed:    `src/storage/reminderScheduler.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/app/ports/reminders.tsx`, `src/app/ports/__tests__/remindersPort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Crash Logger Config, Toasts and Retention
Why:        The crash logger only got exercised incidentally, yet it decides what survives a dying tab: which messages are kept, how long, what a breeder sees as a toast, and whether the next boot reports an unclean exit.
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Carry Reminders and Shared Files Across the Android Boundary
Why:        The web half of reminders and file ingress only matters if the shell can actually act on it: a phone must wake up for a reminder with the app closed, and a .json backup shared from another app must reach the app instead of being ignored.
Changed:    `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderNotifications.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderWorker.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/build.gradle.kts`, `scripts/verify-android.ts`, `src/native/pedigreeBridge.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Crash Logger Boot Wiring and Memory Sampler
Why:        IMP-174 covered everything the crash logger does once an entry exists, but the one call that starts it — `installGlobalCrashHandlers()` in `src/main.tsx` — and the heap sampler it schedules were never executed in CI, so a broken listener…
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Folder READMEs Are Gated, Starting With `src/utils`
Why:        The layer READMEs are the map a reuser reads before extracting anything, and nothing kept them honest: `src/utils` had no README at all, a README could silently omit a module or cite a file that had been moved, and the reminders barrel…
Changed:    `src/utils/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `src/features/reminders/index.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Every Layer Ships a README
Why:        IMP-177 only checked folders that already shipped a README, so `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native` — the half of the tree a contributor actually edits — had no map at all, and a citation could be…
Changed:    `src/domain/README.md`, `src/app/README.md`, `src/components/README.md`, `src/hooks/README.md`, `src/native/README.md`, `src/hooks/workspaceStore/README.md`, `src/storage/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Honour ?route= Deep Links and Ship Matching App Shortcuts
Why:        QR codes, app shortcuts and share targets all emit a ?route= deep link, but the app parsed it and then landed on the pinned species anyway — so every outward link silently went to the wrong screen.
Changed:    `src/domain/deepLinkRoutes.ts`, `src/domain/__tests__/deepLinkRoutes.test.ts`, `src/hooks/useWorkspaceStore.ts`, `vite.config.ts`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/src/main/res/xml/shortcuts.xml`, `android-wrapper/app/src/main/res/values/strings.xml`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Import & Export Hub Backup and Restore Paths
Why:        The hub is where a breeder gets their barn out of the app and back in again, yet only the CSV exporter had ever executed: the JSON and ZIP downloads, the raw SQLite export, the encryption guard and the restore preview/confirm path were all…
Changed:    `vitest.config.ts`, `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Say Which Plan a Chat Is Actually Working On
Why:        Several chats share one repo and one docs/plans directory. A PENDING list that cannot tell "nobody is on this" from "someone is mid-flight" makes it impossible to know which handoff is safe to pick up.
Changed:    `GEMINI.md`, `prompts/master_system_prompt.md`, `scripts/verify-plans.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts
Why:        The species hub is the screen a breeder opens every morning, and the parts that were never executed are the parts they touch first: reordering the module cards, switching the chore list to the scheduler, and marking a palpation or a birth…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Pedigree Explorer Depth, Zoom and Parent Assignment
Why:        The pedigree chart is the record breeders use to prove lineage, and the controls that build it had never been executed: the depth switcher, the zoom frame, the drill-down trail and the dialog that fills a missing parent.…
Changed:    `vitest.config.ts`, `src/components/__tests__/pedigreeExplorer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Leave the Standalone Engine Package Unbuilt Until a Project Needs It
Why:        The next project does not need the framework gutted out of this repo, so packaging it now would buy ceremony without a consumer — while the readiness work that makes extraction cheap later is already done and gated.
Changed:    `ROADMAP.md`, `scripts/rehearse-engine-extraction.ts`, `scripts/verify-layers.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Pin A One-Line Chat Status In AGENTS.md
Why:        The owner tracks this work from the chat title on a phone, where a long, stale or missing title means re-reading a whole reply to learn what is happening.…
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Close Every Reply With The Next Owner Action
Why:        A reply that ends on a summary leaves the owner to work out whether anything is waiting on them — a token to add, a run to check, a decision to make — and the honest answer was usually buried in the middle of the prose or missing entirely.
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log
Why:        The herd list is the screen a breeder works in every day: the search box decides which animal is found, the bulk bar decides which records are archived or deleted, and the cage-side form is the only place a weight or a medication…
Changed:    `vitest.config.ts`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Exempt the Identity the Repository Declares for Itself From the PII Scan
Why:        The hygiene and preflight checks require every human name, email and personal handle to be scrubbed, but the repository has to author its own commits as somebody: a future audit following `core-hygiene.md` Track B literally would redact…
Changed:    `package.json`, `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Scan for Real Addresses and Contributor Identity, Not Just Names
Why:        Every check that guarded identity said only "personal legal names", so a street line, PO box, hometown, county or postal code — the owner's or a contributor's — could be committed without any check calling it PII, even though a real…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — One Hygiene List, With Preflight Pointing at It
Why:        The hygiene rules were copied into four separate prompts, so one policy change took four passes across five files and every pass could miss a copy — and a preflight step read on its own never saw a rule that had been added to…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Keep the PII Scan on Committed Content, Not User Records
Why:        The hygiene rules never said what they applied to, so the honest reading was "all data" — wrong in both directions: it left the shipped sample dataset unexamined as data, and it implied a breeder's own records were a problem, when holding…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track
Why:        The hygiene rules were a standalone prompt in `prompts/` that nothing enforced: only preflight pointed at them, and the one step that applied them (`attribution-audit`) sat on the release track, so an ordinary sweep never ran it — and this…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/read/core-hygiene-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — List Every Prompt in the Directory, Including the Preflight Step Library
Why:        The Prompts Directory exists to show what prompts this repository has, but it only globbed the top level of `/prompts`. Every preflight step prompt lives under `prompts/preflight/uni/`, so twenty-two working prompts were invisible on that…
Changed:    `src/domain/promptsCatalog.ts`, `src/components/PromptsDirectoryScreen.tsx`, `vite.config.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run
Why:        The preflight had grown into a pile of loose files, step prompts, readmes, scripts, schemas and a template sitting directly in `prompts/preflight/`, mixed in with the prompts folder itself.…
Changed:    `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/preflight.config.json`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `package.json`, `.github/workflows/preflight.yml`, `AGENTS.md`, `.github/WORKFLOWS_GUIDE.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Cover the Economics Ledger, Yield and Project-Book Tabs
Why:        The economics workspace is the money record: what a litter cost, what a harvested pen returned, and what a 4-H book owes its reader. Every one of its tables, filters and two-step deletes was unexecuted, so a filter that hid a receipt or a…
Changed:    `vitest.config.ts`, `src/components/__tests__/economicsLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Bring @types/node Up To The Installed Node Major
Why:        The types package trailed the runtime by two majors (`@types/node` 22 while the toolchain runs Node 24), so anything touching `node:fs`, `node:path` or the ACAO/preview tooling was typed against APIs two generations old.…
Changed:    `package.json`, `package-lock.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts
Why:        A judge reads this screen to know which bids are still open, which contracts are unsigned, what the weekend actually paid, and who the host club secretary is.…
Changed:    `vitest.config.ts`, `src/components/__tests__/judgeNotebook.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client
Why:        A copy of this repository could not run beside another dev server. `npm run dev` pinned `--port=3000` in the script, which overrode `vite.config.ts`, so a busy port silently moved the listener to 3001 while the config, the docs and the…
Changed:    `package.json`, `vite.config.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots
Why:        The installed app could only receive a backup through its own file picker, so tapping a backup in a file manager or sharing one from another app did nothing even though the manifest already advertised shortcuts and deep links.
Changed:    `vite.config.ts`, `src/sw.ts`, `src/domain/shareTargetInbox.ts`, `src/app/ports/incomingFile.tsx`, `src/components/ImportExportHubScreen.tsx`, `public/screenshots/app-wide.png`, `public/screenshots/app-narrow.png`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab
Why:        The feed ledger is the only record of which mill lot went into which pen, so a filter that hid a low-stock or recall-flagged batch, a delete that fired without confirmation, or a recall note that saved as the wrong flag would quietly break…
Changed:    `vitest.config.ts`, `src/components/__tests__/feedLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row
Why:        Three pushes in a row landed after another writer had already taken the next improvement id, and each round cost a fetch, a merge and a renumber.…
Changed:    `src/domain/improvementRegistry.ts`, `scripts/verify-improvements.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Animal Editor Status Transitions, Listing, Guards and Delete
Why:        The animal editor is where a rabbit becomes sold, deceased or culled, where it is listed in the showcase, and where a pedigree link or a reused tattoo is either caught or silently written.…
Changed:    `vitest.config.ts`, `src/components/__tests__/animalEditor.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff
Why:        The platform-capabilities handoff finished with one milestone nobody in this environment could run — the native app lock — plus ingress code that had only been inspected inside a build, never exercised in an installed browser.…
Changed:    `docs/plans/handoff-platform-device-verification.yaml`
Status:     active

## 2026-11-28 — Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially
Why:        Storage recovery was the one failure area with real code and no adversarial proof: the helper that retries after QuotaExceededError was tested, but the callers that decide which cache gets purged, which write counts as primary, and whether…
Changed:    `src/storage/__tests__/quotaRecovery.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove Every Historical SQLite user_version Migrates Forward
Why:        The schema has grown to v9, but the migration gate had only ever been proven from v0 on a single table: no test built a database at the versions between, so a version that silently skipped the add-column pass — or a column whose default…
Changed:    `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Pin the Native Bridge Wire Contract in One Executable Spec
Why:        The phone and desktop bridge protocol was written down three times in prose — the Android wrapper README, the Apple bridge contract and the iOS storage contract — but nothing executed it, so a frame shape, a reply id or an origin rule…
Changed:    `src/engine/bridge/__tests__/bridgeConformance.test.ts`, `src/native/pedigreeBridge.test.ts`, `scripts/verify-android.ts`, `apple-wrapper/BRIDGE_CONTRACT.md`, `ios-wrapper/BRIDGE_CONTRACT.md`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove the PWA Update Governor State Machine
Why:        The update governor decides when a deployed release replaces the running app, but only the happy path was ever asserted: a waiting worker surfaced, one controllerchange reload, a pinned policy, a revoked release and a schema jump.…
Changed:    `src/storage/__tests__/pwaUpdateManager.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Turn the Bundle Budgets Into Hard Measured Ratchets
Why:        `verify:chunks` only failed on a new circular chunk import, so the other ways a release gets slower shipped silently: one more chunk per feature, one more static edge, a lazy chunk quietly pulled into the boot path, a fat chunk, or a…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Redact the Support Bundle Before It Leaves the Device
Why:        The support bundle is built to be e-mailed to a maintainer, but the only scrubbing on the way out was base64-image removal and truncation. A log line carrying a breeder’s e-mail, a phone number, an absolute folder path or a passphrase…
Changed:    `src/domain/supportBundle.ts`, `src/storage/__tests__/supportBundleRedaction.test.ts`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Print Preview Option Rails, Logo Upload and File-Action States
Why:        Every printable pedigree, binder and cage card leaves through the print preview modal, and its rails are the last place a breeder can fix an orientation, a colour preset, a barn logo or a batch layout before committing paper.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/printPreview.controls.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths
Why:        The CRM workspace is where a buyer becomes a waitlist rank, a hold becomes a deposit, and a deposit becomes a completed sale with a printable agreement.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/clientCrm.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move Every Coverage Floor Up to What the Suite Actually Holds
Why:        The global floors were cut when the developer console and the importer panel had no tests at all, and the per-area floors were one point under the numbers of that older run.…
Changed:    `vitest.config.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Write Down What Every Depth Gate Fails On
Why:        The handoff added a gate per concern — bundle ceilings, coverage floors, the Android bridge spec check, and a registry invariant for every new suite — but the only place that said which gate fails on what was the handoff itself, which is…
Changed:    `docs/decisions/0002-platform-depth-gates.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the External Importer Staging Guards and Review Queue
Why:        The external importer is the only door through which another app’s records enter the barn, and the review queue is where a breeder decides what to overwrite, archive or attach.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions
Why:        The diagnostics panel is where a breeder recovers from a wedged database, a full disk or a lost session, and where a support bundle copies private barn data off the device.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the App to The Free Pedigree Project
Why:        The project was renamed, so every place the old display name appeared — app UI, page title and social metadata, About dialog, settings, exports, docs and the Android store listing — had to read The Free Pedigree Project instead.
Changed:    `index.html`, `src/App.tsx`, `src/app/appConfig.interface.ts`, `src/components/AboutModal.tsx`, `public/404.html`, `metadata.json`, `package.json`, `README.md`, `AGENTS.md`, `fastlane/metadata/android/en-US/full_description.txt`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clear the Old Brand From Identifiers, Metadata and Download Names
Why:        A sweep for the old name turned up four places the rename missed because the string was not always written cleanly: a JSX sentence split across two lines, an iCalendar producer id with no space, the app slug, and the filenames and…
Changed:    `src/components/DevelopmentScreen.tsx`, `src/app/pedigreeAppWiring.ts`, `src/app/appConfig.interface.ts`, `src/domain/importers/csvStarterTemplate.ts`, `src/storage/vetDocsFolder.ts`, `src/storage/localSyncChannels.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Move Persisted Storage and Export Names to the New Brand
Why:        The rename deliberately stopped at the display layer, so the app still opened databases under the old brand and wrote backups headed with the old tag prefix.…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clip Internal Identifiers Down to the Content-Neutral Pedigree Token
Why:        The owner drew the line at anything a user sees: a download name keeps the full brand, but every identifier only the app or the browser reads — databases, locks, channels, format tags, the app slug, folder-picker ids, calendar identity…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/storage/vetDocsFolder.ts`, `src/app/appConfig.interface.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/calendarExport.ts`, `src/domain/encryptedExport.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Take the Barn Binder Export Down to the Content-Neutral Binder
Why:        The owner is stripping their own content out of the codebase so the framework can eventually be published on its own. The printable export was still called the "Barn Binder", a name built from a livestock word, so it comes down to plain…
Changed:    `src/domain/binder.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/__tests__/carrierGenetics.test.ts`, `src/domain/__tests__/exportersRegistry.test.ts`, `src/domain/__tests__/showResults.test.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `fastlane/metadata/android/en-US/full_description.txt`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names
Why:        With the printable export renamed, the owner asked for every remaining barn-named feature module that is not the store to be clipped too, so the scary application-state rename is the only barn work left.…
Changed:    `src/domain/alerts.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/scheduler.ts`, `src/components/BenchScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/SchedulerGantt.tsx`, `src/domain/__tests__/alerts.test.ts`, `src/domain/__tests__/bench.test.ts`, `src/domain/__tests__/journal.test.ts`, `src/domain/__tests__/scheduler.test.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/models.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `src/components/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-barn-store-rename.yaml`
Status:     active

## 2026-11-29 — Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed
Why:        The owner spotted two leftovers the sweep had walked past: the calendar export still carried the full product name in its iCalendar metadata and a `barn-task` UID prefix, and the store-contract test, snapshot and doc still had barn in…
Changed:    `src/domain/calendarExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/exporters/registry.ts`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `docs/contracts/store-contract.md`, `scripts/verify-contract-changelog.ts`, `scripts/README.md`, `src/hooks/README.md`, `src/hooks/workspaceStore/README.md`, `src/hooks/workspaceStore/storeFacades.ts`, `README.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-barn-store-rename.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass
Why:        Before the store work starts, the owner asked for one more pass over the non-content layers for animal and livestock vocabulary that is not the word barn — rabbitry, stable, the common species names — in case something leaked in before the…
Changed:    `src/engine/index.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current
Why:        The owner suspected the LEGACY_ entries were tied to legacy-browser or older-device support and asked for a deep dive before deciding. If they were not, the duplicate envelope constants were to collapse to one format that becomes the…
Changed:    `src/app/pedigreeAppWiring.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot
Why:        The owner explained that "core" was adopted for the framework and engine layers when modularity work began, before the possible Core Pedigree offshoot made the word a brand risk.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/engine/primitives/index.ts`, `src/domain/moduleCatalog.ts`, `src/components/HelpDocumentationModal.tsx`, `scripts/list-modules.ts`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Stop the Development Screen Refreshing State After It Has Gone
Why:        The full coverage run of the naming sweep exited non-zero on two unhandled rejections instead of a failing test, and an unhandled rejection must not be waved through as flakiness.
Changed:    `src/components/DevelopmentScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary
Why:        With the framework sweep finished, the owner picked `workspace` as the neutral word for the application-state layer and asked to start the store rename with the slices that do not touch `useBarnStore.ts`, which another chat still owns.
Changed:    `src/index.css`, `src/components/PrintPreviewModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/domain/syncAndExports.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/binder.ts`, `src/domain/batchPrint.ts`, `src/domain/breederShowcase.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/showDocuments.ts`, `src/storage/README.md`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Give the Evans Pedigree Export Its Own File-Name Builder
Why:        The owner asked for the Evans naming convention to be fixed, leaving the output verification for another day.
Changed:    `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Delete the Pre-Rename Encrypted Envelope Reader
Why:        IMP-224 kept the pre-rename envelope tag because an older encrypted backup might exist somewhere. The owner stated that nobody has ever been in possession of an encrypted file from this app, which removes that premise.
Changed:    `src/domain/encryptedExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Breeding Logger, Litter Ledger and Outcome Workflow
Why:        Breeding is the screen that decides which animals are paired, when a litter is due, what gets recorded in the herd and which chores are scheduled after a birth.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/breedingScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Pages Publishes Only On A Manual Press, So No Push Can Publish
Why:        The owner does not want a push to the development trunk to publish the half-finished build real people are served: AI Studio can only write to `main`, so `main` is always in the middle of something.
Changed:    `.github/workflows/deploy-pages.yml`, `docs/WORKFLOW_DEPLOYMENT.md`
Status:     active

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the State Hook and Its Slices to the Workspace Vocabulary
Why:        Last slice of the rename: the hook that owns every action, its 28 slice files and the types consumers annotate with were still called the barn store, and the contract gate hard-coded the old filename.
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `docs/contracts/store-contract.md`, `src/domain/improvements/registry-part-05.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — One Node.js Version: `.nvmrc` Feeds Every Workflow
Why:        Repeated attempts to move the app to Node 26 kept finding Node 22 still in place; the owner asked what was still calling 22 and why.
Changed:    `.nvmrc`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/workflows/build-android-apk.yml`, `.github/workflows/security-audit.yml`, `.github/workflows/reusable-build.yml`, `.github/workflows/reusable-android-apk.yml`, `.github/workflows/reusable-release.yml`
Status:     active

## 2026-11-29 — Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder
Why:        The health reference library is how a breeder reaches a trusted manual, opens a vet PDF that lives outside the app, and remembers that folder is not in the barn backup.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/healthReferencePanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Point the Architecture Docs at the Current Type and Adapter Names
Why:        The rename is only finished if the documents a new contributor reads first describe the code that exists now; two of them still named types that no longer exist and one named an interface that never did.
Changed:    `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-29 — Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo
Why:        Photos are the part of an import a breeder sees immediately, and the HerdBoss staging path — manifest rows, inline `Photo` columns, folder tokens, suffix matching, deferred attachments — was the last large uncovered block in…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/herdBossPhotoStaging.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover HerdBoss Re-Import Merges and the Breeder Vocabulary
Why:        Every other HerdBoss suite imports into an empty barn. The path that actually runs for a breeder who re-exports and re-imports is the merge preview: the importer must recognise the animal already in the barn, keep its id instead of…
Changed:    `src/domain/__tests__/herdBossMergePreview.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Species Schedule Editor, Milestone Rules and Breed Overrides
Why:        This modal is the only place a breeder can change a species gestation and weaning offsets, rename the birth/sex/offspring vocabulary, edit the master task milestone rules and add per-breed overrides.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/speciesEditorModal.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary
Why:        Owner decision, on the record: nothing but temporary data has ever been entered and the first real herd goes in only after alpha 3 is tagged, so the persisted names can move now, in the one window where no live record exists, instead of…
Changed:    `src/storage/sqliteSchema.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/sqliteSnapshotReaders.ts`, `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Workspace Store Pedigree Neighborhood Load
Why:        `useWorkspaceStore` is the largest uncovered file in `src/` (1,776 statements dark) and the coverage row that owns it was reassigned here when the `/engine` and use-barn chats closed.…
Changed:    `src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Exclude the Diagnostics Ledger From the Precache and Cache It on First Use
Why:        Owner instruction: keep the app running lean and pre-optimised in case it is ever exposed. The ledger is a developer-monitoring surface, not a livestock feature, and a slower first open of it is accepted.…
Changed:    `vite.config.ts`, `src/sw.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes
Why:        The Backup Sync folder is where a copy of each expiring vault backup lands before the local one is pruned, so its four actions decide whether an off-device copy exists.…
Changed:    `src/hooks/__tests__/backupSyncFolderActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets
Why:        The developer console is the last line of defence when storage, sync or an update misbehaves, and every button on it talks to a port a real browser can refuse or throw from.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/developmentScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Growth, Rate of Gain and Litter Survival Lab
Why:        The growth lab is the only screen that charts rate of gain across animals and reports dam and sire litter survival, and it writes the species goal curve.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the personal barn journal timeline, editor and exports
Why:        The journal is where a breeder records kindlings, show prep and health notes, and it is the only screen that can rewrite an entry in place from the timeline.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/journalScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Finish the content-word sweep: Workspace, Facility and Bench everywhere
Why:        The storage layer had already been renamed to workspace, but the product still read like the original rabbitry: the entry screen was Barn Bench, the settings said Barn Identity, backups announced a Barn, exports and calendar events…
Changed:    `src/App.tsx`, `index.html`, `vite.config.ts`, `src/app/appConfig.interface.ts`, `src/domain/models.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/sqliteRowMappers.ts`, `src/domain/sqliteRowWriters.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/calendarExport.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/themePalette.ts`, `src/domain/facilityBoard.ts`, `src/domain/sampleData.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks
Why:        A chore sent to a calendar has three possible destinations — a downloaded .ics file, the system calendar app, or the breeder's Google Calendar — and the consequences of getting it wrong only surface later, at the appointment the breeder…
Changed:    `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Reword the copy the vocabulary sweep left stiff
Why:        A browser walk of the renamed screens showed places where Workspace had landed on a physical thing or stacked three synonyms: the Bench called a pen row a "Workspace Row / Section", the feed form offered "General Facility", onboarding…
Changed:    `src/App.tsx`, `src/components/BenchScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/ClientCrmScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Platform Import Write and the Archived Herd Bundle Restore Paths
Why:        Two store paths can silently lose a breeder record set. The external-import write is the only step between a reviewed preview and the barn, and the archived herd bundle actions hold the last copy of an offloaded herd — restoring,…
Changed:    `src/hooks/__tests__/platformImportApply.test.tsx`, `src/hooks/__tests__/archivedHerdBundles.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Photo Footprint Measurement and Cleanup Actions
Why:        Photos are the largest thing a barn stores, and the Recovery panel offers four actions against them: measure, drop the ones no animal owns, recompress the oversized ones, and swap full-resolution payloads for their thumbnails.…
Changed:    `src/hooks/__tests__/photoMaintenanceActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Register the native file ingress the shell already implements
Why:        Opening a backup, an import bundle or a database with Pedigree from Files, or sharing one from another app, did nothing at all: the installed APK answered only the launcher intent.…
Changed:    `android-wrapper/app/src/main/AndroidManifest.xml`, `scripts/verify-android.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Chore Completion, Rescheduling and Care-Log Writes
Why:        The daily loop is ticking chores off, moving them to another day and writing care history. A care entry that carries a weight or a leg updates the animal in the same write, so a half-finished save would leave the chore list, the log and…
Changed:    `src/hooks/__tests__/taskAndCareLogWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Delta Operation Merge and the Wiped-Recovery Actions
Why:        Delta sync is how another device reaches this barn, and the wiped-recovery panel is what a breeder sees when the database came back empty. Applying a delta twice must not double-apply it, and starting fresh has to say plainly what it…
Changed:    `src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Species Removal and Animal Migration
Why:        Removing a species profile or moving animals between species rewrites which profile every animal belongs to. The dangerous cases — a species that still holds records, the last species left — have to be refused before anything is written,…
Changed:    `src/hooks/__tests__/speciesAdminWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Retire the Pre-Rename Brand Spellings
Why:        The project used to carry an older brand name. A partial rename had already moved the display name and most internal ids onto the content-neutral `pedigree` token, but the storage databases, format tags, vault tag, OCR boilerplate list and…
Changed:    `src/domain/formatTags.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/p2pSyncProtocol.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Gate the Retired Pre-Rename Brand Spelling
Why:        IMP-257 removed the last of the old two-token brand from storage keys, format tags, the vault tag, OCR and sync, but nothing stopped a later edit from typing the old name back in.…
Changed:    `scripts/verify-naming.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`
Status:     active

## 2026-11-29 — Cover the Diagnostics Repairs and Species Cleanup Writes
Why:        The repair, reconnect and cache-purge buttons are what a breeder presses when the database looks wrong, and the sample-herd and wipe buttons are what they press when the data is wrong.…
Changed:    `src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Finish the Pre-Rename Cleanup and Strip It From Every Artifact
Why:        The owner confirmed there is no pre-existing database, print or export anywhere, so nothing needs backward compatibility. That removed the last justification for the compatibility readers left in the tree and for the retired spelling still…
Changed:    `src/domain/namingPolicy.ts`, `src/domain/__tests__/namingPolicy.test.ts`, `scripts/verify-naming.ts`, `src/storage/localSyncChannels.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `docs/decisions/0003-retire-pre-rename-storage-names.md`, `CHANGELOG.md`
Status:     active

## 2026-11-29 — Chunk Budgets Get Measured Headroom for the Registry
Why:        `verify:chunks` passed only because every budget sat exactly on its measured value: largest chunk 676 KiB against a 676 cap, precache 7,171 KiB against 7,171, boot 31 chunks / 1,189 KiB against the same.…
Changed:    `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Clip Long Prose in the Two Generated Ledgers
Why:        `IMPROVEMENTS.md` reached 605 KiB of rendered prose for 238 entries and `PROMPT_CHANGES.md` 24 KiB for 21, most of it multi-sentence motivation and rationale repeated on every entry, which makes the log unreadable on the device it is read…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-29 — Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec
Why:        The feed-inventory CSV export defined its own RFC-4180 escaper, so a supplier name, lot note or brand typed as `=HYPERLINK(...)` reached a spreadsheet as a live formula while every other export in the app neutralised it.…
Changed:    `src/engine/codecs/csvCells.ts`, `src/engine/codecs/textFormats.ts`, `src/engine/primitives/sanitization.ts`, `src/domain/feedInventory.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Give the App Shell One Spelling per Route Name
Why:        `src/App.tsx` spelled each of the 18 screen ids as a bare string at every navigation site: 53 `setRoute(...)` calls, 56 `route ===`/`!==` comparisons, the keyboard-shortcut map, both navigation tables and three species shortcuts.…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Unify the Three Drifted ISO Date Parsers
Why:        `parseIsoUtcMs` existed three times — growth analytics, pedigree analytics and report generators — with three validations; the report copy skipped `.trim()`, so a padded date parsed in analytics but not in reports.
Changed:    `src/domain/models.ts`, `src/domain/growthAnalytics.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/reportGenerators.ts`, `src/domain/__tests__/modelsDateParsing.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Collapse Ten Species-Switch Reset Effects Into One Hook
Why:        Ten screens hand-copied the same "reset local state when the active species changes" effect, each resetting a different field set, and three carried `eslint-disable-line react-hooks/exhaustive-deps` because their reset read values it never…
Changed:    `src/utils/useSpeciesReset.ts`, `src/components/BenchScreen.tsx`, `src/components/FacilityPenBoard.tsx`, `src/components/CoatExplorerSandbox.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Classify the Comment-Only Catches That Stated No Reason
Why:        The audit counted 245 comment-only `catch` blocks in the persistence and diagnostics layer; the ones whose comment did not say why swallowing was safe were the short list nobody had read.…
Changed:    `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/storage/lanWebRtcTransport.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webImageOptimizer.ts`, `src/utils/webFileActions.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Gate Every Optional Storage Member Behind a Capability Flag
Why:        `IStorageAdapter` declared `batch`, `beginTransaction`, `flush` and `close` as optional, so OPFS and the native bridge simply lacked them and the next caller would get a silent no-op instead of an error.…
Changed:    `src/engine/storage/storageAdapter.interface.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/nativeBridgeStorageAdapter.ts`, `src/engine/storage/sqliteWasmStorageAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/__tests__/storageOperationParity.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — One Engine Page Shell for 21 Export Documents
Why:        The audit found `return `<!DOCTYPE html>` 21 times across 12 domain modules: every printable export re-typed the doctype, head, charset/color-scheme meta, title, style and body wrapper by hand, so charset spelling, meta order and…
Changed:    `src/engine/render/htmlDocument.ts`, `src/engine/render/__tests__/htmlDocument.test.ts`, `src/domain/showDocuments.ts`, `src/domain/syncAndExports.ts`, `src/domain/reportGenerators.ts`, `src/domain/batchPrint.ts`, `src/domain/judgeNotebook.ts`, `src/domain/journal.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/breederShowcase.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/binder.ts`, `src/domain/economicsLedger.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Split the Care-Log Mutations Out of the Workspace Store
Why:        `useWorkspaceStore` is a 6,101-line function returning 187 keys, and every fix around it is risky because one edit can move any of them. The care-log block is the clearest first seam: three mutations that share one animal weight/leg…
Changed:    `src/hooks/workspaceStore/useCareLogActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/careLogActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — One Move Rule for Species Cards and Species-Hub Blocks
Why:        Reordering a species card and reordering a block on the species hub were two copies of the same eight-line up/down/top computation, living two hundred lines apart inside the 5,900-line store function.…
Changed:    `src/hooks/workspaceStore/useSpeciesOrdering.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesOrdering.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Settings Writes Leave the Store Function
Why:        Every settings toggle in the app ran through one callback that carried the whole write protocol inline: revision bump, adapter write, outbox diff, pedigree-depth mirror, snapshot ref update, render-state update and toast.…
Changed:    `src/hooks/workspaceStore/useSettingsActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/settingsActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Species Profile Writes Get Their Own Slice
Why:        Saving a target-weight curve, saving a memo pad and deleting a species were three near-identical inline write protocols in the store, and the delete path mixed user-facing guards with cleanup that is easy to forget (clearing a landing pin…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileWrites.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileWrites.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Ledger Prose Stops Moving the Code Budgets
Why:        Every recorded fix adds its prose to the improvement registry, and because that chunk counted as code, every fix also needed a measured raise of `largestChunkKiB` and `precacheKiB`.…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Emit Each Registry Part as Its Own Lazy Data Chunk
Why:        The data-chunk split stopped ledger prose from moving the code budgets, but the whole ledger still arrived in one chunk when diagnostics opened. The parts should load as their own chunks so no single file carries every entry and the data…
Changed:    `vite.config.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-11-30 — The Suggestions Backlog Protection Is Now a Checked Invariant
Why:        The backlog was marked never-delete with a line-1 flag and a prose note, but nothing failed if a sync or cleanup pass dropped them; `verify:plans` only ever saw an empty backlog. The protection was a comment, not a check.
Changed:    `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Crash Log Stays Capped While the App Is Open
Why:        The 500-entry and 3/7/14-day crash-log caps looked enforced, but only at boot and on a settings change, so an app left open for days kept appending to IndexedDB with nothing pruning it. A "bounded" log was bounded by the next restart.
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerWritePruning.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Species Backups and Migration Leave the Store Function
Why:        Downloading one species as a dated ZIP and moving animals to another species were the last two species-wide actions still inline in the 5,900-line store hook, so the only way to test either without a mounted React store was an end-to-end…
Changed:    `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesBackupAndMigration.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Entity Adapters and Their CRUD Calls Leave the Store Function
Why:        The animal, photo and cage write paths were still wired by hand inside the 5,700-line store hook: three adapter facades, the two animal CRUD sub-hooks and the conflict-alert acknowledgements sat between the species migration block and the…
Changed:    `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/entityAdapters.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Breeding Writes and the Task Save Leave the Store Function
Why:        The breeding section of the store hook still wired the six-method breeding adapter by hand, called `useBreeding`, and carried the task save with its calendar hand-off, so the one place a new chore is offered to Google Calendar was only…
Changed:    `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/breedingAndTasks.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Workspace Store Split: Species Purges and Task Calendar Surface
Why:        Q7 of the code-spaghetti audit left `useWorkspaceStore` as one 6,030-line function, and the coverage handoff still had three species-purge actions no test file named.…
Changed:    `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesDataActions.test.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

## 2026-11-30 — Workspace Store Split: Shows, Collections and Sync Surface
Why:        The last three groups still inside `useWorkspaceStore` were the show/feed writes, the dozen record collections that all share one save/delete shape, and every device-transfer action.…
Changed:    `src/hooks/workspaceStore/useShowAndFeedActions.ts`, `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

## 2026-11-30 — Module Status Is the Single Visibility Gate for Screens, Routes and Chunks
Why:        The module registry listed which modules ship, but nothing read it: flipping a module to `hidden` left its navigation item, keyboard shortcut, shortcut-help row, footer hint, dashboard card, hub block and lazy route chunk all reachable.
Changed:    `src/app/appConfig.ts`, `src/app/README.md`, `src/engine/primitives/appConfig.ts`, `src/domain/deepLinkRoutes.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/hydrogen_module_gating.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Pages Publication Pipeline Is a Gated Invariant, Not Prose
Why:        In the home repository this code publishes the live Pages site on `release`, and `deploy-pages.yml` is Bun-only because an npm/Node switch broke Pages builds before.…
Changed:    `scripts/verify-pages-publication.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Storage Housekeeping Is Its Own Store Slice
Why:        The photo-footprint, health-repair and database-reset actions are the most destructive code in `useWorkspaceStore`, each writing behind a safety backup, yet they sat inline in the god hook and only the diagnostics panel calls them.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts`, `src/hooks/__tests__/diagnosticsMaintenance.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Species Selection Is a Derived, Tested Slice
Why:        The species view every screen consumes was derived inline in `useWorkspaceStore` across two banner sections, so the isolation rules — which route counts as outside a species, which records belong to it, which animal gets a COI figure —…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSpeciesSelection.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/__tests__/speciesSelection.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Any Registered Module Can Be Hidden, Framework or Content
Why:        The owner needs to ship a build with half-finished modules switched off while the code stays in place, so the hiding unit cannot reserve some ids — every registration, framework or content, route-backed or not, has to answer to `status:…
Changed:    `src/app/appConfig.ts`, `src/App.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Backup Hydration Is Its Own Tested Slice
Why:        Backup status, export hydration, the native-vault mirror and the pre-destructive safety snapshot sat in the store between the species derivation and the pedigree lookup.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupExports.ts`, `src/hooks/__tests__/backupExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Pedigree Lookup Is Its Own Slice
Why:        Loading a pedigree walked three storage tiers inline in the store — the adapter recursion, the bounded LRU of ancestors and the OPFS archive bundles — and the same function also drove the branch-ancestor check.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/usePedigreeLookup.ts`, `src/hooks/__tests__/pedigreeLookup.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window
Why:        The diagnostics store promised 3/7/14-day retention while two of its own writers filled it: the 30-second heap sampler logged a fresh warning on every tick above 75%, and the 5-minute verbose heartbeat was persisted as a `memory` entry, so…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `docs/code-spaghetti-audit.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Framework Capabilities Are Gated Inside the Hub and Settings
Why:        The owner ships builds with half-finished import/export, sync and calendar capabilities switched off, so hiding one of those modules has to remove its panels, tabs and buttons — not just its route — or a shelved feature stays runnable from…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/components/SchedulerGantt.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `docs/code-spaghetti-audit.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Store Facades Get Their First Consumer
Why:        The nine store facades covered the whole store surface and were imported by nothing, so App.tsx still wired the species dashboard field by field and the only record of which store key feeds which callback lived in that boot-locked file.…
Changed:    `src/components/speciesDashboardStoreProps.ts`, `src/App.tsx`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — Backup File Transfers Are Their Own Slice
Why:        The last four backup entry points — platform import apply, SQLite export, pre-restore inspection and SQLite import — were inline in a store that already delegated every backup meta, rolling copy and sync action.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/__tests__/backupFileTransfers.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Admin Page: The Hide List Read Back as a Chart
Why:        Before publishing a Pages release the owner flips modules to `hidden` in `src/app/ModuleHider.ts` so half-finished work ships dark, but nothing showed what the registry actually contained: the id list, what each module does, whether it is…
Changed:    `src/components/AdminScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/app/adminModuleReference.ts`, `src/app/__tests__/adminModuleReference.test.ts`, `src/app/ModuleHider.ts`, `src/app/README.md`, `src/components/README.md`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Hide List Becomes the Module Hider, With a Written Contract
Why:        One concept had four names — `appConfig.ts`, `APP_MODULES` with `status: hidden`, `isModuleEnabled` / `isAppRouteEnabled`, and “the hide list” in the new Admin copy — so the owner could not recall what it was called and a second hide…
Changed:    `src/app/ModuleHider.ts`, `src/app/README.md`, `src/app/adminModuleReference.ts`, `src/app/index.ts`, `src/app/pedigreeAppConfig.ts`, `src/app/pedigreeAppWiring.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Admin Owns the Prompts Directory and the Suggestion Backlog
Why:        The owner wants the admin surfaces to be one switch: with the module that holds the Admin pages hidden, the Prompts Directory and the Suggestion Backlog should go with it, together with anything else that is only for their own use or a…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/app/__tests__/moduleHider.test.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Herd Registry Props Builder, and Tests for the Facade Seam
Why:        The herd registry was the second screen wired field by field in `src/App.tsx` — 37 attributes, three of them adapters and a settings patch — and the first builder had no test, so the two things a type cannot catch there (which species name…
Changed:    `src/components/herdScreenStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — The OPFS Leaf Helpers Skip the App Facade
Why:        The structural-debt handoff names `opfsTempStream` as the single module behind most of the circular chunk edges, because every storage consumer that only wanted `isOpfsSupported` or the safe close/flush helpers imported the Pedigree…
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/archiveAndImport.worker.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Verify Sweep Runs the Suite Once, Locally and in CI
Why:        `npm run verify` ran the whole vitest suite as `npm test` and then again inside `verify:coverage`, and `ci.yml` repeated the same pair, so every sweep spent about half its time executing the same files twice for one coverage number.
Changed:    `.github/workflows/ci.yml`, `package.json`, `AGENTS.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Plan Status Is One Line, Not a Name List
Why:        The owner reads the chat title and the first lines on a phone, half a screen wide. The startup status listed every open plan filename on every reply, which cost tokens each turn and still left one question unanswered: which handoff is this…
Changed:    `scripts/verify-plans.ts`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Diagnostics Show Their Retention and Honor a Saved Support Address
Why:        The capability existed but nothing surfaced it: the panel showed a stored-log count with no cap or window beside it, the support address field was discarded on every panel reload, a cleared pressure band left the last warning dangling, and…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Sync Outbox and Conflict Log Can No Longer Grow Forever
Why:        Both IndexedDB stores in the zero-cloud sync path were append-only with no ceiling: a device that kept syncing collected every operation and every conflict, and each append or read materialised the whole store.
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Milestones Are Progress Notes, Not Stopping Points
Why:        The handoff policy read as a checkpoint: agents paused at each milestone to run the full gates and commit, and the backlog gate was being read as a project-wide lock instead of the owner intake rule.
Changed:    `GEMINI.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Developer Console Props Builder
Why:        The developer console is the one screen that can overwrite, repair and purge the whole workspace, and its wiring was the longest block left in `src/App.tsx`: 36 attributes spanning six facets of the store.…
Changed:    `src/components/developmentScreenStoreProps.ts`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — Screens Reach the Store Only Through the Facades
Why:        The store facades were advice, not a rule: a component could still import `useWorkspaceStore` for a type or a key no facade claimed, so the seam depended on reviewers noticing. The owner asked for it to be enforceable.
Changed:    `src/hooks/workspaceStore/storeFacades.ts`, `scripts/verify-facades.ts`, `package.json`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/herdScreenStoreProps.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Last App Config Compat Shim Is Gone
Why:        `src/app/pedigreeAppConfig.ts` was a 22-line re-export of `@app/ModuleHider` kept for pre-registry importers; after the Module Hider rename it was the only remaining double name for the same registry.
Changed:    `src/app/ModuleHider.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/app/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Import and Export Formats Are Separate Modules
Why:        The owner hides half-finished formats one at a time. A single document-export or csv-exporter switch took five unrelated formats with it, so a broken Evans import could only be shelved by hiding every spreadsheet and JSON import too.
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/domain/importers/registry.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`, `docs/code-spaghetti-audit.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Two Static Audits Are Preflight Steps, Not Pasted Text
Why:        The structural and low-RAM audits existed only as prompt text pasted into a chat, so every run invented its own scope, output path and wording — and a read-only audit is exactly the kind of step that must not start from scratch each time.
Changed:    `prompts/preflight/uni/run/spaghetti-audit.md`, `prompts/preflight/uni/run/memory-audit.md`, `prompts/preflight/uni/run/read/spaghetti-audit-readme.md`, `prompts/preflight/uni/run/read/memory-audit-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Module Unit Has Its Own Page
Why:        The owner asked for the module chart to leave the Admin page and become a page of its own, linked from the Admin tool list, with a quick jump to the framework and content halves — the Admin page was carrying a full registry table it could…
Changed:    `src/components/ModuleReferenceScreen.tsx`, `src/components/AdminScreen.tsx`, `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/App.tsx`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/components/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Post-Alpha-3 Agent-Platform Ergonomics Handoff: Per-Entry Registry Files, Gate-Chain Parity, and Run-Sized Slices
Why:        Put every follow-up into one handoff, size its checkpoints for whichever agent platform runs it, and stop the concurrent-chat merge treadmill at its cause before starting the work.
Changed:    `docs/plans/handoff-repo-ergonomics.yaml`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `IMPROVEMENTS.md`, `MODULES.md`, `scripts/chunk-budget.json`
Status:     active

## 2026-11-30 — Report Body Switch Split into 28 Named Report Builders
Why:        The audit backlog flagged `buildReportBody` as a single 2,475-line function, and it was one: a 28-case switch whose cases ran 48 to 128 lines each, so every reader and every diff had to page through all 28 report templates to see one.
Changed:    `src/domain/reportGenerators.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-311.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Rescue Dump Streams Rows Instead of Holding Every Store
Why:        The memory audit found the corruption-recovery dump taking the single largest allocation in the app at the worst possible moment: a low-RAM phone already failing a migration, where an out-of-memory here strands the very data the dump…
Changed:    `src/storage/opfsStorage.ts`, `src/engine/storage/opfsStream.ts`, `src/engine/primitives/crypto.ts`, `src/storage/__tests__/opfsStorage.test.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-312.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Sweep/CI Parity Gate, verify:build Aggregate, and the Two Gates CI Never Ran
Why:        Make the sweep and CI prove the same thing, without pinning another string that a rename or a comment can satisfy.
Changed:    `scripts/verify-sweep-parity.ts`, `package.json`, `.github/workflows/ci.yml`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — One normalizeRecordStamps Helper Replaces Five Copied Stamp Blocks
Why:        The spaghetti audit found the same six-line `_rev` / `createdAt` / `updatedAt` coercion copied five times across journal, judge notebook and mileage normalisers, so a change to the stamp rule had five places to miss.
Changed:    `src/domain/models.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/__tests__/recordStamps.test.ts`, `src/domain/improvements/entries/imp-314.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Every Format Off Still Leaves the Native Backup Doors
Why:        The owner ships builds with every import and export format switched off, so the one thing that must never disappear with them is the app’s own JSON, ZIP and SQLite backup and restore.…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `docs/code-spaghetti-audit.md`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Generated Registry Index & Regenerated Ledgers: The Append Collision Stops at the Last Shared Line
Why:        Finish the per-entry write path: two chats still had to add their import and symbol to the one hand-maintained entries/index.ts, and every landing still hand-resolved the generated ledger, MODULES.md and the chunk budget.
Changed:    `scripts/registry-entries.ts`, `scripts/install-git-hooks.mjs`, `scripts/post-git-merge.sh`, `.gitattributes`, `.githooks/post-merge`, `.githooks/post-rewrite`, `src/domain/improvements/entries/imp-317.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/README.md`, `src/domain/improvementRegistry.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The SQLite Migration Rescue Streams Its Tables Instead of SELECT * Into Memory
Why:        The memory audit rerun found the same peak-allocation shape one engine over: when `applySchemaMigrations` throws, the SQLite path ran `SELECT * FROM animals` and `SELECT * FROM species_profiles` through `queryObjects`, so both tables were…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Settings Says Which Build You Are Running
Why:        The owner could not tell a freshly opened build from the old copy a service worker or a stale preview was still serving, and asked for a small version entry at the very top of Settings that admits when the site is out of date.
Changed:    `src/components/AdminBuildStamp.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `vite.config.ts`, `src/components/README.md`, `src/components/__tests__/adminBuildStamp.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Snapshot Reload Earns Its Own Slice
Why:        Q7 is splitting the 200-key workspace store into one module per behaviour. Snapshot reload was the largest block left inside the hook: two reload paths, a cross-tab subscription, the prior-use sentinel and the freeze/visible trim, all…
Changed:    `src/hooks/workspaceStore/useSnapshotReload.ts`, `src/hooks/__tests__/snapshotReload.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Idle Backup and Export Canary Leave the Store
Why:        The same Q7 pass needs the last self-contained background effect out of `useWorkspaceStore`: the idle monthly OPFS backup and the export canary scheduler, which reach nothing else in the hook except the snapshot, the in-flight guard, the…
Changed:    `src/hooks/workspaceStore/useIdleMaintenance.ts`, `src/hooks/__tests__/idleMaintenance.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Reserve the Next Improvement Id Against Main Before Writing the Entry
Why:        Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id.…
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/types.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-322.json`, `src/domain/improvements/entries/imp-322.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Tool Signs Its Own Phase Exit
Why:        The owner pointed out that freebuff is named in both the Phase A and Phase B brackets and is meant to pass through both in one run, yet every run restarted at the top of Phase A.…
Changed:    `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/sweep-status.mjs`, `prompts/preflight/uni/scripts/state-facts.mjs`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/preflightPhasePassthrough.test.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Sync Stores Read by Cursor, and the Copy Toast Clears Its Timer
Why:        The memory audit listed three `getAll()` reads in the sync layer: the outbox read, the conflict-log trim that read every payload before deciding what to delete, and the conflict review list handed to an operator screen.…
Changed:    `src/storage/localSyncChannels.ts`, `src/components/FeedLedgerScreen.tsx`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`
Rejected:   Capping the outbox read instead of its write-side trim: a short read followed by a rewrite would drop pending operations a delta file never carried.
Status:     active

## 2026-11-30 — Suite Isolation Trial Measured and Kept Off: 59s Faster, 16 Files Share Module State
Why:        Take the two S3 items to a measured decision rather than a half-built change, and leave the numbers where the next run will look.
Changed:    `vitest.config.ts`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Unused Exports Dropped From the Thirteen Modules That Held the Most
Why:        The audit backlog claimed roughly 155 dead exports. That number was never measured, so the first job was to count them: an export whose name appears in no other module of `src/` or `scripts/`, and which no `export *` barrel re-exports, is…
Changed:    `src/domain/cloudAppFolderSync.ts`, `src/domain/geneticsEngine.ts`, `src/domain/alerts.ts`, `src/domain/healthReference.ts`, `src/domain/native/pedigreeBridge.ts`, `src/domain/breedingCalendar.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/developmentGuardrails.ts`, `src/domain/growthAnalytics.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Dead-Export Sweep Finished: Every Unreachable Name Is Module-Private
Why:        The earlier slice only took the thirteen modules holding eight or more unreachable exports, which left 344 names in 141 modules still advertising themselves as shared API.…
Changed:    `src/domain/backupVault.ts`, `src/domain/carrierGenetics.ts`, `src/domain/pairingMatrix.ts`, `src/domain/improvements/entries/imp-328.ts`, `src/domain/improvements/entries/README.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Device Capability Engine Pinned by Tests
Why:        The audit backlog named modules no test refers to. This one decides which device tier the app believes it is running on, and therefore how much data it keeps and which images it compresses, so a quiet mistake here shows up as a slow…
Changed:    `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `src/domain/improvements/entries/imp-329.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Hidden Modules Leave the Build, Not Just the Menu
Why:        Hiding a module took its screens off the app but still shipped and precached its code; the owner asked for hidden modules to be left out at build time, so a hidden screen costs nothing and cannot be served offline.
Changed:    `src/app/moduleHiderIds.ts`, `src/app/ModuleHider.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `vite.config.ts`, `package.json`, `.github/workflows/ci.yml`, `src/app/adminModuleReference.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/README.md`, `scripts/README.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-30 — Claim Handoffs Per Chat and Score Quiet Holds Free
Why:        After the merge-collision work, the owner asked which handoffs were free and got the honest but useless answer that the repo could only see markers: a plan with no `held_by:` might still be someone’s, and a hold left by a chat that walked…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `docs/plans/claims/handoff-component-decomposition.json`, `docs/plans/claims/handoff-merge-collisions.json`, `docs/plans/claims/handoff-opfs-storage.json`, `docs/plans/claims/handoff-repo-ergonomics.json`, `src/domain/improvements/claims/IMP-332.json`, `src/domain/improvements/entries/imp-332.ts`, `GEMINI.md`, `AGENTS.md`, `package.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Store Split Ends Where the Contract Begins
Why:        Batch 3 of the Q7 workspace-store split: close the series instead of queueing another round. What remained after the reload, idle and shell-effect extractions is state, wiring and the return literal — slicing further would move the…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-333.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Close the Workspace Store Split at the Wiring Boundary
Why:        The Q7 store split had one step left, and it was deliberately not another slice: with the snapshot reload and the shell effects already out, what remained was state, ports, wiring and the return literal.…
Changed:    `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeSliceBoundary.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSyncOutbox.ts`, `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`, `src/hooks/__tests__/cloudOAuthCallbackEffect.test.tsx`, `docs/plans/handoff-workspace-store-slices.yaml`, `src/domain/improvements/claims/IMP-334.json`, `src/domain/improvements/entries/imp-334.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Hold a Parent Handoff and Its Secondary Plans Together
Why:        Claims fixed the case where nobody had reserved a plan, but not the case where one chat splits a large project into a second handoff: the parent could be released or go quiet while its child was still open, so another chat could pick the…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-335.json`, `src/domain/improvements/entries/imp-335.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — OPFS Leaf Pinned by Fake-Handle Tests
Why:        IMP-298 repointed every OPFS consumer at the engine leaf and left that module with no test at all, so the code that decides whether a large export survives a full disk was the least proven path in storage.…
Changed:    `src/engine/storage/__tests__/opfsStream.test.ts`, `docs/plans/handoff-opfs-storage.yaml`, `src/domain/improvements/entries/imp-336.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Improvement Ledger Stays Append-Only: Rolling Churn Section Declined
Why:        With the granularity floor landed, one option from that review was still open: a rolling section that would collapse the older `workflow-polish` and `ci-tooling` entries into a single re-written block, on the theory that meta entries are…
Changed:    `prompts/master_system_prompt.md`, `src/domain/improvements/README.md`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `src/domain/improvements/granularity.ts`, `IMPROVEMENTS.md`
Rejected:   A rolling churn section for `workflow-polish` and `ci-tooling` in `IMPROVEMENTS.md` — older entries in those two categories collapsed into one block that is rewritten as new meta work lands. Declined on the repo's own terms: it rewrites the presentation of appended history, which the append-only rule forbids; it cannot be hand-kept, because `regen-ledgers.ts` renders the whole file and `verify:improvements` fails on any drift; and it does not reduce the measured cost — entries per commit and id collisions — which the granularity floor and `claims/` already address. The only compliant form is a deterministic block produced by the renderer, and nothing has asked for one.
Status:     active

## 2026-11-30 — Land on Main Before Asking for the Next Handoff
Why:        The close-out line kept ending with an offer to start another handoff, which read as if the run were finished while its work still had to be pushed and merged.…
Changed:    `AGENTS.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-338.json`, `src/domain/improvements/entries/imp-338.ts`, `IMPROVEMENTS.md`
Status:     superseded by IMP-383

## 2026-11-30 — Alpha 3 Notes Stop Claiming the Unbuilt QR Exchange
Why:        The Alpha 3 changelog, store notes, in-app release notes, architecture guide and roadmap all said device-to-device QR exchange had shipped. Nothing in `src/` can scan or receive a QR code — only generate one — so a release built on those…
Changed:    `CHANGELOG.md`, `public/version.json`, `fastlane/metadata/android/en-US/changelogs/2.txt`, `docs/ARCHITECTURE_GUIDE.md`, `README.md`, `ROADMAP.md`, `src/app/adminModuleReference.ts`, `src/engine/primitives/qrCodec.ts`, `src/domain/qrCode.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `docs/plans/handoff-structural-debt.yaml`, `docs/plans/handoff-engine-extraction.yaml`, `docs/plans/handoff-v3-pin-readiness.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Hidden-Module Releases Pass Their Gates and Report What Still Ships
Why:        The next release hides six or seven modules, and the measured 7-id build failed `verify:chunks` on a boot chunk leaving the closure while the omission gate stayed silent about a hidden module that has no route.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/hidden-omission-plan.ts`, `scripts/verify-hidden-omission.ts`, `src/app/ModuleHider.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/moduleHiderIds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `scripts/README.md`, `ROADMAP.md`, `artifacts/hidden-judge-lands-on-all-species.png`
Status:     active

## 2026-11-30 — Granularity Advice Compares Working Files, Not Ledger Bookkeeping
Why:        An audit of the day the granularity floor landed showed the advisory naming pairs that had nothing to do with each other: IMP-276 (suggestions-backlog protection) "shares 50% of its files" with IMP-185 (the chat status line).…
Changed:    `src/domain/improvements/granularity.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/improvements/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Scoring by containment (`shared / smaller file list`): it held the store-split pair IMP-278 ~ IMP-270 at 0.60, but on 2026-11-30 it also flagged 22 pairs, including old entries with no shared outcome (IMP-283 ~ IMP-074 at 0.67, where IMP-074 is nine days older). Jaccard over working files at 0.5 keeps the clusters this audit cares about with far less noise, so the simpler metric was kept.
Status:     active

## 2026-11-30 — Boot Relock, Handoff Index, Generated Inventory Counts and Sweep Hygiene: the S4 Tools
Why:        Remove the four manual steps the plan named, each of which had already produced a wrong number in the repo, and make their rules gates instead of prose.
Changed:    `scripts/relock-boot.ts`, `scripts/handoff-list.ts`, `scripts/verify-inventory.ts`, `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Photo Hydration Needs Ids, and the Vault Backup Streams Instead of Stringifying Twice
Why:        The memory audit's last snapshot WARNs: an id-less photo hydration read every full-resolution data URL in one map, and the vault path held two or three serialized copies of a photo-bearing snapshot (stringify, then hash over a fresh UTF-8…
Changed:    `src/engine/primitives/jsonStream.ts`, `src/engine/primitives/crypto.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/storageAdapter.ts`, `src/domain/backupVault.ts`, `src/engine/__tests__/jsonStream.test.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/__tests__/pedigreeLazyFetch.test.ts`
Rejected:   Capping the id-less photo reads to a page: a partially hydrated map silently looks complete to the caller, so the unbounded mode was removed instead of bounded.
Status:     active

## 2026-11-30 — OPFS Vault Retention Pinned at Its Boundary
Why:        The vault already had cap tests for monthly, pre-upgrade and recovery dumps, but nothing pinned the boundary itself (exactly at the cap, one past it), nothing exercised the pre_reset kind, and the exported MAX_* constants looked…
Changed:    `src/storage/__tests__/opfsStorage.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — V4 List Schedules Claim Safety And A Handoff Landing Check
Why:        A review of this project’s follow-ups found two that should be done immediately after the Alpha 3 tag: registry claim safety (prune deletes a claim by number, so a live reservation below the newest id can vanish;…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Adding either item to the Alpha 3 tag: the pin is one row from done, its constraints forbid new work, and its numbers must come from gates run on the tag commit — so landing tooling now would invalidate the verified tree to ship something no user can see. A new planning document was rejected too: the milestone registry is already where the V3 triage shelved work, and a second list would drift from it.
Status:     active

## 2026-11-30 — A Quiet Hold Is Adoptable and a Live Hold Has an Owner
Why:        The owner read the two gaps in plain English and said the first one already drove them nuts: `verify:plans` scores a claim past the eight-hour window free and puts it back in the free list, but `claim` still refused with "claimed by X —…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Ledger Render Takes Prose From a Resolved Map, Byte-Identical
Why:        The synchronous render was the blocker the previous handoff recorded: prose cannot move behind a dynamic import while the ledger renderer reads it off the entry. Establish the contract first, prove it changes nothing, then move data.
Changed:    `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `docs/plans/handoff-registry-prose-split.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Make the Site Crawlable: Static First Paint, Real Links, Clean Crawl Surface
Why:        A crawlability audit measured the shipped site the way a search engine does and found the crawl preflight closing both steps as OK while the shell carried one character of body text, the app offered no link for a crawler to follow, and a…
Changed:    `index.html`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `scripts/siteIdentity.ts`, `vite.config.ts`, `public/robots.txt`, `public/llms.txt`, `public/sitemap.xml`, `public/404.html`, `src/components/__tests__/moduleGating.render.test.tsx`, `EXTRACTION_INVENTORY.md`, `prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/claims/IMP-348.json`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

## 2026-11-30 — The Chat Title Names The Topic, Then The Plan
Why:        The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line…
Changed:    `AGENTS.md`, `src/domain/improvements/entries/imp-349.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — A Wiped or Corrupted Herd Comes Back Instead of Vanishing
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the ways it can go wrong all look the same on screen: a missing blob, a corrupted header, another tab’s newer write, or the browser having wiped the site’s storage.…
Changed:    `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-350.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Silent Startup Repairs Reach The Disk
Why:        After the first screen paints the store keeps working on the herd: it repairs a parent link that points at an animal that is gone, trims old resolved sync conflicts, asks the browser for a permanent storage lock and reloads the herd when…
Changed:    `src/hooks/__tests__/deferredMaintenanceEffects.test.tsx`, `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-351.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Herd Survives a SQLite That Will Not Start
Why:        Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module.…
Changed:    `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts`, `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `src/storage/webSqliteAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-352.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Backup Sync Folder Answers Before It Writes
Why:        The Backup Sync folder is the one place the app writes outside its own sandbox, and the status around it is easy to get wrong: a folder that was never picked, a permission the browser took back after a restart, and a write that failed all…
Changed:    `src/storage/__tests__/localSyncChannelsFolderSync.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-353.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade
Why:        A show result edits the animal that earned the legs, a feed allocation consumes the lot it was charged to and can top up the cage, and the biosecurity purge deletes tag photos while keeping the lot numbers.…
Changed:    `src/hooks/__tests__/showAndFeedActions.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-354.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Flat Collections Are Tested Where They Normalise and Tombstone
Why:        Every breeder record outside the animal/litter core — money, clients, reservations, wool, mileage, journal, judges and CRM reminders — is saved through the same `saveEntityRecord` path with its own normaliser.…
Changed:    `src/hooks/__tests__/collectionActions.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-355.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Sync Orchestration Is Tested Where It Moves a Barn Between Devices
Why:        LAN reconciliation, cloud app-folder sync, the verified pre-upgrade backup and the archive/restore actions are the paths a breeder trusts with the only copy of a herd.…
Changed:    `src/hooks/__tests__/syncOrchestration.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-356.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Every SQLite Collection Is Saved and Read Back, Not Just Mapped
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the adapter writes every table through its own SQL and row mapper. A column that stops being written, a batch writer that mislabels a row or a delete that leaves the row…
Changed:    `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-357.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right
Why:        Two silent failures sit in the store. An export can serialise before the last writes land and hand back a database with no animals, which a breeder then trusts as their backup.…
Changed:    `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-358.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Private Browsing Keeps Working Instead of Failing Every Save
Why:        With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session.…
Changed:    `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-359.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Owner Checks Instead Of A Blocking Human Gate
Why:        The livetest of the phase pass-through showed the release tail still stopping at `release-check-p2` because the human gate is not something a runner can satisfy.…
Changed:    `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `docs/HUMAN_ACK.md`, `docs/human-ack-signoffs.json`, `.github/workflows/release.yml`, `.github/workflows/ci.yml`, `package.json`, `src/domain/__tests__/humanAck.test.ts`, `src/domain/improvements/entries/imp-360.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Operator Documents Are Readable Inside Admin
Why:        The pre-release sweep existed only as a Google Doc and the agent rules only as a prompt file, so checking either meant leaving the app; the owner asked for the converted document to be reachable from Admin and to vanish with the Admin…
Changed:    `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `src/app/adminDocs/AGENT_EXPECTATIONS.md`, `src/components/AdminScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — `MarkdownLite` Renders The Operator Pages Instead Of Their Source
Why:        Opening either documentation page from Admin showed `# Pre-Release Browser & Device Verification`, literal `**bold**`, flattened pipe tables and backticks, which is a source file rather than a page the owner can read.
Changed:    `src/components/MarkdownLite.tsx`, `src/components/__tests__/markdownLite.render.test.tsx`, `src/components/AdminScreen.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `scripts/chunk-budget.json`
Rejected:   A Markdown library (`marked`, `markdown-it`, ~40 KiB) and `dangerouslySetInnerHTML`: the page set uses four constructs, the bundles are budgeted, and HTML injection would need a sanitiser to be safe with text an agent later edits.
Status:     active

## 2026-11-30 — The Claim-Protocol Remainder Moves To The V4 List
Why:        Two checkpoints were still open in `handoff-claim-protocol` when the Alpha 3 pin reached its tag row: CP3 (a command that proves a commit is on `origin/main`) and CP4 (parent-chain, duplicate-topic, instruction invariants and the archived…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-claim-protocol.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Agent Rule Files Are Checked, Not Trusted
Why:        An audit found that the six platform copies of the project rules had drifted from `AGENTS.md` — retired `PENDING:`/`HELD:` openers, no turn-end line, no logging destination — and that `prompts/master_system_prompt.md` told every platform…
Changed:    `scripts/verify-agent-config.ts`, `package.json`, `.github/workflows/ci.yml`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/__tests__/promptsCatalog.test.ts`, `metadata.json`
Status:     active

## 2026-12-01 — The Recovery Path Is Tested, Not Just Written
Why:        Every breeder-facing promise in `src/storage/opfsStorage.ts` leans on a read-back path that no suite exercised: restore your own backup, open an archived herd after the folder index was lost, and salvage what is left of a database whose…
Changed:    `src/storage/__tests__/opfsStorageSalvage.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-12-01 — One Suite Run Per Sweep, and a Sweep Table the Parity Gate Can Police
Why:        The owner asked for row 4 of the sweep table to be folded into the aggregate so nobody runs the test suite twice, and for a check that a CI gate cannot go missing from the sweep table again — `verify:hidden-omission` had been one.
Changed:    `scripts/verify-sweep-parity.ts`, `AGENTS.md`, `scripts/README.md`, `src/domain/improvements/claims/IMP-374.json`, `src/domain/__tests__/sweepParity.test.ts`
Status:     active

## 2026-12-01 — The Preflight Scripts Folder Keeps Its Lowercase Rule
Why:        `npm run preflight:lint` failed on `main` with `Uppercase name: prompts/preflight/uni/scripts/README.md`. Every file under `prompts/preflight/` must be lowercase — that tree is copied to other machines and platform prompt fetchers are…
Changed:    `prompts/preflight/uni/scripts/readme.md`, `docs/README.md`
Status:     active

## 2026-12-01 — A Release Is A Manual Dispatch, Not A Pushed Tag
Why:        The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the…
Changed:    `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md`, `README.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/read/release-check-readme.md`, `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `docs/plans/handoff-v3-pin-readiness.yaml`, `src/domain/releaseCopyAudit.ts`, `src/domain/__tests__/releaseCopyAudit.test.ts`, `scripts/audit-docs.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Sweep Hygiene Says When the Running Node Major Is Not the One .nvmrc Names
Why:        A local sweep reported PASS on Node 24 for a tree whose `.nvmrc` and `engines.node` both say 26, because the two files CI and the package compare are text and neither was compared with the interpreter doing the work.…
Changed:    `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`
Rejected:   Failing the gate on a running-major mismatch: it would turn an AI Studio or sandbox boot on another major into a red chain with no way to pass locally, and the mismatch is advisory information rather than repo drift.
Status:     active

## 2026-12-01 — The Prune Warning, the Flush Result and the Vault-Index Self-Heal Are Checked
Why:        The warning that tells a breeder an old local backup rolled off without an off-device copy is stored as a JSON row in `localStorage`, and nothing tested what happens when that row is unreadable, written by an older version, or accumulated…
Changed:    `src/storage/__tests__/opfsStoragePruneWarning.test.ts`, `src/storage/__tests__/opfsStorageSalvage.test.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-12-01 — The Per-File Entries Stop Carrying Their Own Prose
Why:        The registry payload grows with every entry because prose is the bulk of it. Establish the seam in S1, then move the per-file entries first so the pattern — and the gate that proves the ledger did not change — is settled before the five…
Changed:    `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/imp-310.ts`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `scripts/registry-entries.ts`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/domain/__tests__/improvementRegistry.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — WCAG 2.2 AA Remediation — Measured Contrast, One Heading Per Route, Live Route Titles
Why:        The 2026-11-30 accessibility audit scored the live build 66/100 and named six blocking AA defects: a muted-text token failing 4.5:1 in both themes, 1.77:1 control borders, four routes with no h1, one static document title for every route,…
Changed:    `src/engine/primitives/themeColor.ts`, `src/domain/themePalette.ts`, `src/index.css`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/useRouteChrome.ts`, `src/components/RouteHeading.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/JudgeNotebookScreen.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/ModuleReferenceScreen.tsx`, `src/utils/useAccessibleDialog.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/components/BreedingScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/SpeciesMemoScreen.tsx`, `scripts/verify-a11y-targets.ts`, `scripts/verify-reflow.ts`, `scripts/verify-reflow-browser.ts`, `scripts/reflow-browser-sample.ts`, `src/domain/__tests__/reflowBrowserSample.test.ts`, `scripts/verify-sweep-parity.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-01 — An Unpushed Claim Fails the Entry Gate Instead of Costing a Renumber
Why:        Two entries in one session were renumbered because main claimed IMP-373 and IMP-376 first: the claim files existed only in this worktree, so no concurrent chat could see the reservation and the protocol silently protected nothing.…
Changed:    `scripts/registry-entries.ts`, `scripts/improvement-id.ts`
Rejected:   Pushing the claim automatically inside `improvements:id -- claim`: the agent shell has no repository credentials (pushes go through a separate authenticated channel), and a command that publishes on its own would put commits on main that no run reviewed.
Status:     active

## 2026-12-01 — Each Half of verify Names the Half It Did Not Run
Why:        Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a green half look like a full verification: the gates half ended on its last gate and said nothing about the…
Changed:    `AGENTS.md`, `package.json`, `scripts/README.md`, `.github/workflows/ci.yml`, `src/domain/improvements/prose/imp-382.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-01 — Landing Authority — Any Agent Commits, Pushes and Merges to `main`
Why:        Every rule file made a landing the owner’s move, so an agent that had already run the gates still stopped and asked for a push it was perfectly capable of doing.…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `scripts/verify-agent-config.ts`, `scripts/README.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-383.json`, `src/domain/improvements/entries/imp-383.ts`, `src/domain/improvements/prose/imp-383.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-12-01 — The Registry Data Ceiling Is Derived, Not Re-Pinned
Why:        Recording a fix in the improvement registry kept turning `main` red. Every entry adds prose to a lazily loaded registry chunk, the chunk sat at a budget somebody had measured by hand, and the next entry pushed it over until a person raised…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-375.ts`, `scripts/README.md`, `docs/plans/handoff-merge-collisions.yaml`, `docs/plans/handoff-structural-debt.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Tagging And Releasing Stay With The Owner
Why:        The owner tags and releases through personal procedures of their own, and an agent run offered to tag `v0.1.0-alpha.3` after a green gate row. The release guides already described one manual dispatch, but no rule file told an assistant…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-385.ts`, `src/domain/improvements/prose/imp-385.ts`, `EXTRACTION_INVENTORY.md`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Cage Prompt, the Show Vault, the Editors, the Settings Row and the Facility Board Are Checked
Why:        Two of the screen's silent risks are decisions rather than layout: filling a pen past its capacity and entering a show while an animal is still inside a medication withdrawal window.…
Changed:    `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `scripts/chunk-budget.json`
Rejected:   Driving the cage path from the default board view: the quick-assign select and its confirm panel only exist in the list view, so the suite switches the housing toggle first instead of asserting on `FacilityPenBoard`. Submitting the new-location form through `fireEvent.submit` rather than a button click, because the capacity and maintenance-interval boxes are typed below/above their own min/max and the browser refuses that click before the handler runs.
Status:     active

## 2026-12-01 — The Scan Engine Is Ours, And The Preview Cannot Run Script
Why:        A deep audit of the site found that `createWorker("eng", 1, { logger })` passed no `workerPath`/`corePath`/`langPath`, so tesseract.js used its `cdn.jsdelivr.net` defaults: the scanner downloaded third-party JavaScript and 3 MB of English…
Changed:    `src/storage/ocrEngineAssets.ts`, `public/ocr/worker.min.js`, `public/ocr/tesseract-core-simd-lstm.wasm.js`, `public/ocr/eng.traineddata.gz`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/__tests__/ocrEngineAssets.test.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/sw.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/dependabot.yml`, `README.md`, `THIRD_PARTY_NOTICES.md`
Status:     active

## 2026-12-01 — A Hand-Resolved Merge Rebuilds the Renders Before It Commits
Why:        Two merges in one session were resolved by hand and committed with `git commit`, which fires `post-merge` for neither, so the committed IMPROVEMENTS.md and MODULES.md were the pre-merge renders.…
Changed:    `.githooks/pre-commit`, `scripts/post-git-merge.sh`, `scripts/install-git-hooks.mjs`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/__tests__/postGitMergeHook.test.ts`
Rejected:   Waiting for `npm run verify` to catch it: verify runs after the commit exists, so the red lands on main instead of the commit — which is exactly how two merges reddened main in one session.
Status:     active

## 2026-12-01 — A Merged Plan Hold Rebuilds Its Marker From the Claim
Why:        Two chats can be on different handoffs and both land, and the repo already regenerates its rendered ledgers after a merge for exactly that reason.…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `src/domain/improvementClaims.ts`, `src/domain/__tests__/improvementClaims.test.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `scripts/post-git-merge.sh`, `AGENTS.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `GEMINI.md`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-389.json`, `src/domain/improvements/entries/imp-389.ts`, `src/domain/improvements/prose/imp-389.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Full Suite Uses Both Cores Instead of One
Why:        `npm run verify` had grown past what a five-minute shell runs comfortably — the gates half is seconds, but the coverage half alone approached the cap — and the fast half of the split could be reported as a full pass.…
Changed:    `vitest.config.ts`, `src/domain/improvements/prose/imp-392.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-01 — Settings Gets A Store-Facade Builder Like The Other Three Screens
Why:        Every other screen had its props built by one named builder, so the shell no longer knew which store key fed which prop — Settings was the exception, and it was the largest hand-wired block left.…
Changed:    `src/components/settingsScreenStoreProps.ts`, `src/components/__tests__/settingsScreenStoreProps.test.tsx`, `src/components/README.md`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-393.json`, `src/domain/improvements/entries/imp-393.ts`, `src/domain/improvements/prose/imp-393.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Brand Faces Ship With The App, Not With A CDN
Why:        `index.html` fetched Fraunces, Plus Jakarta Sans and JetBrains Mono from `fonts.googleapis.com` behind the usual `media="print"` / `onload="this.media='all'"` trick.…
Changed:    `public/fonts/fraunces-latin.woff2`, `public/fonts/plus-jakarta-sans-latin.woff2`, `public/fonts/jetbrains-mono-latin.woff2`, `public/fonts/OFL.txt`, `src/index.css`, `index.html`, `src/sw.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/rationales.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `THIRD_PARTY_NOTICES.md`, `scripts/chunk-budget.json`, `prompts/preflight/uni/run/audit.md`, `.github/workflows/ci-reusable.yml`
Status:     active

## 2026-12-01 — The Ledger Prose Is Data, Not The Largest Code Chunk
Why:        Two landings in a row left `main` red on the chunk budget because both sides had written their own `largestChunkKiB`, and the number that moved was always ledger prose.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-384.ts`, `src/domain/improvements/entries/imp-390.ts`
Status:     active

## 2026-12-01 — Export And Import Labels Name What They Act On
Why:        A click-through found five export buttons labelled only by file extension, an uploaded spreadsheet titled "ZIP #1" under a HerdBoss heading, a merge dialog that showed counts without saying whether the existing animal survives, and a…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/domain/syncAndExports.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

## 2026-12-01 — Every Restore Path Refuses A Newer File, From One Guard
Why:        The alpha.3 hardening pass added forward-schema refusals to JSON restore, SQLite import and vault envelopes, and a fresh review asked what a file from a newer build does everywhere else.…
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/archiveInspector.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/workspaceStore/startupSchemaNotice.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/engine/primitives/crypto.ts`, `src/domain/improvements/entries/imp-397.ts`, `src/domain/improvements/prose/imp-397.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `src/domain/__tests__/backupVault.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/__tests__/archiveInspector.test.ts`, `src/domain/__tests__/schemaStampGuard.test.ts`, `src/hooks/__tests__/newerSchemaNotice.test.ts`, `src/hooks/__tests__/newerSchemaNoticeStore.test.ts`, `src/hooks/__tests__/startupSchemaNotice.test.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/support/newerSchemaDatabase.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`
Status:     active

## 2026-12-01 — A Hidden Build May Shorten A Cycle, Never Invent One
Why:        The owner asked for the Module Hider to be stress-tested against real builds. Three flips — an admin cascade, all fifteen content modules, and a route-less framework module — showed `verify:chunks` failing on hidden builds for two reasons…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-cycle-rules.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/chunkCycleRules.test.ts`, `package.json`, `scripts/README.md`, `src/domain/improvements/entries/imp-398.ts`, `src/domain/improvements/prose/imp-398.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Handoff Sync — Check `main` At The Start And Land Each Block
Why:        Agents run concurrently in this repo, and the owner watched the same work being solved twice because an agent held a handoff measured against a main that had already moved, or kept a finished block unlanded until the end of the run.…
Changed:    `scripts/handoff-sync.ts`, `scripts/plan-claim.ts`, `src/domain/planClaims.ts`, `src/domain/improvements/entries/imp-399.ts`, `src/domain/improvements/claims/IMP-399.json`, `package.json`, `scripts/README.md`, `scripts/post-git-merge.sh`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Built Page Carries A Hashed CSP, And A Report Has Somewhere To Land
Why:        The audit left four Highs that were all repository settings plus one that looked like code: no CSP on the shipped origin. It had been recorded as blocked on the inline boot guard, but that guard is only a problem for a hand-written policy…
Changed:    `scripts/vite-plugin-csp.ts`, `vite.config.ts`, `SECURITY.md`, `docs/THREAT_MODEL.md`
Status:     active

## 2026-12-01 — An Imported Animal Has To Name Itself
Why:        A third-party or hand-edited JSON file should not be able to inflate the herd with rows nobody can identify. The audit reached this by merging a two-field record and watching it appear as "Unnamed";…
Changed:    `src/domain/importedAnimalCompleteness.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/domain/__tests__/importedAnimalCompleteness.test.ts`
Status:     active

## 2026-12-01 — An Open Plan Is the Next Request, Not "Nothing"
Why:        A run ended with `Need from you: nothing.` after landing a slice of this chat's own open plan — accurate about decisions, wrong about the next turn: the owner had to ask why nothing was needed when the plan clearly continued.…
Changed:    `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-402.json`, `src/domain/improvements/entries/imp-402.ts`, `src/domain/improvements/prose/imp-402.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Rejected:   Silencing the handoff line entirely while a plan is open: that loses the one place a stale hold, a missing secret or a device test is reported, which is what the line exists for.
Status:     active

## 2026-12-01 — A Merge Checks Main Before It Lands
Why:        `main` in this project moves every few minutes, and parallel chats kept landing commits that were red on arrival: a claim token naming a different claim's token, an entry saved under the previous id, a new prompt with stale count pins, a…
Changed:    `scripts/pre-merge-check.ts`, `scripts/handoff-sync.ts`, `scripts/README.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `src/domain/README.md`
Status:     active

## 2026-12-01 — The Owner Queue Has One Page, and a Gate That Keeps It Honest
Why:        After the site, preflight, test and handoff review, the owner asked for all of the person-only items to be gathered in one place that is easy to work from, reachable from the Admin page, with checkboxes to mark what is already done, and…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/AdminScreen.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `scripts/verify-human-register.ts`, `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/human-ack.d.mts`, `package.json`, `.github/workflows/ci.yml`, `src/components/README.md`, `src/domain/README.md`
Rejected:   A fourth lazy route for the page: it would need a new module id, an `App.tsx` edit with a boot-SHA re-pin, one more chunk and a chunk-budget re-pin, all for an owner-only surface that is hidden with `admin` anyway. It is rendered in place, with its own "Back to Admin", and the tick state stays a local convenience rather than a record.
Status:     active

## 2026-12-01 — Browser Identity, Install Path and the Per-Platform Option Matrix
Why:        The device tiers told a user exactly how much their hardware could hold, but browser advice stopped at "older browser version" and an iOS-only install dialog.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/components/DeviceCapabilityCard.tsx`, `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `EXTRACTION_INVENTORY.md`, `src/engine/README.md`
Status:     active

## 2026-12-01 — Loading The Three Binding Rules Is A Step, Not A Hope
Why:        A full session followed `AGENTS.md` — its §6 edit discipline, its ledger protocol, its boot-lock checksums, its rendered-file rules, its landing authority — for hundreds of tool calls, renumbered a colliding ledger id three times, landed…
Changed:    `scripts/agent-rules.ts`, `scripts/verify-agent-config.ts`, `package.json`, `AGENTS.md`, `GEMINI.md`
Status:     active

## 2026-12-01 — A Reload Returns To The Screen You Left
Why:        A refresh, a phone screen-off, or an OS memory reclaim should not cost the user their place. The audit found the address bar always rewrote to `/`, so a copied URL always pointed at Home and a reload always dropped the workflow;…
Changed:    `src/hooks/useLastRouteMemory.ts`, `src/components/RouteHeading.tsx`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/__tests__/useLastRouteMemory.test.ts`
Status:     active

## 2026-12-01 — The Sweep Asks Whether The Answers Changed, Not Just Whether The Code Is Tidy
Why:        The owner asked which general topic the preflight collection was missing. The evaluation found the collection thorough on structure, hygiene, security and publishing, and empty on behaviour: nothing verified that the app still computes the…
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/run/regression-check.md`, `prompts/preflight/uni/run/read/regression-check-readme.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/promptsCatalog.ts`, `src/domain/improvements/claims/IMP-409.json`, `src/domain/improvements/entries/imp-409.ts`, `src/domain/improvements/prose/imp-409.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — One Module Per Route, Outside The Boot-Locked Shell
Why:        Every new screen meant editing the shell that boots the app, which is the one file the repository asks agents not to change casually, and each of those edits needed a hash re-pin and a full gate run.…
Changed:    `src/App.tsx`, `src/components/routes/index.tsx`, `src/components/routes/types.ts`, `src/components/ShellModals.tsx`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/components/__tests__/moduleGating.render.test.tsx`
Status:     active

## 2026-12-01 — A Pedigree Link Table Is Not A Second Herd
Why:        A user who exports their herd and imports it back expects the herd to survive the trip. Landing in a workspace where every animal’s sex is gone and 42 parent warnings are waiting is worse than a plain error, because the data looks imported…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

## 2026-12-01 — A Busy Plan Without A Claim Is Reported As Worked
Why:        The owner manual-verified that a handoff was in use by another agent while the claim report listed it as unclaimed, and asked for the reporting of claimed handoffs to be fixed rather than the plan taken.
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-activity.ts`, `scripts/verify-plans.ts`, `scripts/plan-claim.ts`, `docs/plans/claims/README.md`
Status:     active

## 2026-12-01 — The HMR Client Stops Dialling A Socket It Was Never Given
Why:        A console that cries wolf on every reload trains people to ignore it, and this preview deliberately runs without live reload so the iframes do not flicker.…
Changed:    `vite.config.ts`
Status:     active

## 2026-12-01 — A Rule File Must Be One Document Before A Gate May Call It Green
Why:        The owner asked what had allowed a session to work for hundreds of tool calls without opening `prompts/master_system_prompt.md`, and then pointed out that the gate built in response never touched three of the reasons given: nothing marked…
Changed:    `scripts/verify-agent-config.ts`, `scripts/agent-rules.ts`, `prompts/README.md`, `.clinerules`, `.cursor/rules/project.mdc`, `.roorules`, `.windsurfrules`, `CLAUDE.md`, `.github/copilot-instructions.md`
Rejected:   Deleting the four superseded `master_system_prompt_old_*` copies so the folder has one candidate: removal of prompt history is the owner’s call, and an index answers the ambiguity without losing the record. Moving the marker check into a new standalone gate was rejected too — it belongs in the gate that already reads every rule file.
Status:     active

## 2026-12-01 — Hold The OCR Parser Out Of This Release
Why:        The owner said the OCR module is not ready for the upcoming version and asked for it to be put on the hide list rather than left visible.
Changed:    `src/app/moduleHiderIds.ts`, `src/domain/improvements/entries/imp-416.ts`, `src/domain/improvements/prose/imp-416.ts`, `src/domain/improvements/claims/IMP-416.json`, `src/components/ImportExportHubScreen.tsx`, `scripts/vite-plugin-omit-hidden-payloads.ts`, `scripts/verify-hidden-omission.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — A Twelve-URL Crawl Surface: Prerendered Path Routes, Real 404s and an Indexability Gate
Why:        The crawl audit scored the site 74/100 and named the two remaining blocks: one indexable URL for eleven screens, and verification evidence only the owner can supply.…
Changed:    `index.html`, `src/App.tsx`, `src/domain/routePaths.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/sw.ts`, `src/components/PromptsDirectoryScreen.tsx`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-site-identity.ts`, `scripts/verify-indexability.ts`, `scripts/indexnow.mjs`, `vite.config.ts`, `public/sitemap.xml`, `public/robots.txt`, `.github/workflows/ci.yml`, `AGENTS.md`, `scripts/verify-sweep-parity.ts`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

## 2026-12-01 — The Reflow Sweep Measures the Screens It Names
Why:        The owner could not tell whether this gate worked: CI was green but nothing local had ever seen it green, because this sandbox has no root and Chromium will not start without its system libraries, so every run printed `BLOCKED` and exited…
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/verify-reflow.ts`, `scripts/README.md`
Status:     active

## 2026-12-01 — A Cancelled Folder Picker Says So Instead Of Looking Untouched
Why:        A button that does nothing when you dismiss its dialog is indistinguishable from a button that is broken, and the fix must not cry error at someone who simply changed their mind.…
Changed:    `src/components/ImportExportHubScreen.tsx`
Status:     active

## 2026-12-01 — A Current iPhone Is Not An Old Browser
Why:        The owner photographed the production build on an iPhone 15 in Safari and asked for the browser to be fixed: only the alert box was wrong, because the capability card already identified the browser and called it the best available option.
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/__tests__/deviceCapability.test.ts`
Status:     active

## 2026-12-01 — A Waived Owner Row Is Carried, Not Deleted
Why:        The owner said plainly that the personal to-do rows will not be done for this version, did not want them deleted because later versions still owe them, and asked for them to be marked done-for-this-version or bypassed so the release can…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `scripts/verify-human-register.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`
Status:     active

## 2026-12-02 — The Crash Screen Says Why The Workspace Copy Is Missing
Why:        The crash screen exists to rescue the user’s data, and it was silently shipping an empty support bundle when its own rescue read failed: support could not tell an empty workspace from a broken read, and the user had nothing to report…
Changed:    `src/components/CrashErrorBoundary.tsx`, `src/storage/storageProtection.ts`, `src/domain/supportBundle.ts`, `src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx`, `src/domain/improvements/claims/IMP-422.json`, `src/domain/improvements/entries/imp-422.ts`, `src/domain/improvements/prose/imp-422.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Every Way the Export Canary Fails Now Says Why
Why:        The owner asked for the coverage ratchet to keep moving while a broader token was being minted, and the plan named this file's canary paths as its next slice.
Changed:    `src/storage/__tests__/opfsExportCanary.test.ts`
Status:     active

## 2026-12-02 — The Rules Keep Their Meaning And Lose Their Wall
Why:        The owner said assistants had started hesitating at the reading list because the master prompt and its associated files had grown long, and asked how to optimise and improve those files — plus the very long page files such as index.html —…
Changed:    `AGENTS.md`, `GEMINI.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/README.md`
Status:     active

## 2026-12-02 — The Boot Guard And First-Paint CSS Leave The Boot-Locked Page
Why:        After the rules files were slimmed down, the owner named index.html as the next long file to improve and said to proceed as I saw fit.
Changed:    `index.html`, `public/boot/guard.js`, `public/boot/first-paint.css`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-425.json`, `src/domain/improvements/entries/imp-425.ts`, `src/domain/improvements/prose/imp-425.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Largest Registry Part Starts Giving Its Entries Their Own Files
Why:        The owner asked which long files still needed work, then asked for those targets to be put into a handoff so they can be worked one by one, and for me to start on one.
Changed:    `docs/plans/handoff-file-size.yaml`, `scripts/audit-layers.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-069.ts`, `src/domain/improvements/entries/imp-078.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/claims/IMP-426.json`, `src/domain/improvements/entries/imp-426.ts`, `src/domain/improvements/prose/imp-426.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Zero Circular Chunks: Ownership Fixed At The Import, Allowlist Emptied
Why:        The owner queued the structural-debt handoff for after the v3 tag; this run picked it up and worked its first block.
Changed:    `vite.config.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/importers/conflictResolver.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/improvements/claims/IMP-427.json`, `src/domain/improvements/entries/imp-427.ts`, `src/domain/improvements/prose/imp-427.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Claim Rule Every Platform Reads, And A Gate That Compares Wording
Why:        The owner asked for the audit to be more than a report: push the prompt revision, fix the three HIGH findings properly rather than restating them, and land it all on main.
Changed:    `AGENTS.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`, `.github/instructions/engine-and-features.instructions.md`, `.github/instructions/android-wrapper.instructions.md`, `scripts/verify-agent-config.ts`, `prompts/master_system_prompt.md`, `src/domain/improvements/claims/IMP-428.json`, `src/domain/improvements/entries/imp-428.ts`, `src/domain/improvements/prose/imp-428.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Hub Takes The Store Facades, Not Forty-Six Props
Why:        The builders stopped the shell from knowing which store key fed which prop, but the screen still received forty-six callbacks it could not distinguish from the shell's own, and every new panel prop had to be threaded through the builder…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/routes/dashboard.tsx`, `src/components/__tests__/support/dashboardStoreStub.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/README.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-429.json`, `src/domain/improvements/entries/imp-429.ts`, `src/domain/improvements/prose/imp-429.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Import/Export Hub Gets Its Store Builder Too
Why:        Finish the structural-debt handoff completely: the chunk-cycle ratchet was already emptied, and the remaining row was the facade adoption, whose dashboard half landed concurrently as IMP-429.
Changed:    `src/components/importExportHubStoreProps.ts`, `src/components/routes/importExport.tsx`, `src/components/README.md`, `MODULES.md`, `src/domain/humanAttentionRegister.ts`, `docs/plans/handoff-structural-debt.yaml`, `src/domain/improvements/claims/IMP-430.json`, `src/domain/improvements/entries/imp-430.ts`, `src/domain/improvements/prose/imp-430.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Seventy-Six More Fixes Leave the Largest Registry Part
Why:        The owner asked for the remaining long files to be worked through from a handoff, starting wherever I chose; this is the second slice of the first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-079.ts`, `src/domain/improvements/entries/imp-155.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-431.json`, `src/domain/improvements/entries/imp-431.ts`, `src/domain/improvements/prose/imp-431.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Another Seventy-Seven Fixes Leave the Largest Registry Part
Why:        The owner asked for the remaining long files to be worked through from a handoff; this is the third slice of its first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-156.ts`, `src/domain/improvements/entries/imp-232.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-432.json`, `src/domain/improvements/entries/imp-432.ts`, `src/domain/improvements/prose/imp-432.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Last Registry Part Is Deleted, Not Just Shrunk
Why:        The owner asked for the remaining long files to be worked through from a handoff; this closes its first row by deleting the largest file in the repository.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-233.ts`, `src/domain/improvements/entries/imp-309.ts`, `src/domain/improvements/entries/imp-379.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/claims/IMP-433.json`, `src/domain/improvements/entries/imp-433.ts`, `src/domain/improvements/prose/imp-433.ts`, `docs/plans/handoff-file-size.yaml`, `AGENTS.md`, `GEMINI.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Crash Logger Says When Its Own Storage Fails
Why:        A support bundle is only as honest as the logger behind it: when the logger cannot persist, prune or clear, the history it hands over is incomplete and nothing said which part was missing.…
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerSelfReporting.test.ts`, `src/domain/improvements/claims/IMP-434.json`, `src/domain/improvements/entries/imp-434.ts`, `src/domain/improvements/prose/imp-434.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Dashboard Sheds Three Sections
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx`, `src/components/speciesDashboard/CertificateLightbox.tsx`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-435.json`, `src/domain/improvements/entries/imp-435.ts`, `src/domain/improvements/prose/imp-435.ts`
Status:     active

## 2026-12-02 — The Herd Screen Sheds Its Care Journal and Print Pieces
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/HerdScreen.tsx`, `src/components/herd/HerdCareJournal.tsx`, `src/components/herd/HerdBatchPrintPreview.tsx`, `src/components/herd/WeightTrendSvg.tsx`, `src/components/herd/HerdLegLightbox.tsx`, `src/components/herd/HerdModalSuspenseBoundary.tsx`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/entries/imp-283.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-436.json`, `src/domain/improvements/entries/imp-436.ts`, `src/domain/improvements/prose/imp-436.ts`
Status:     active

## 2026-12-02 — Three Three-Thousand-Line Screens Each Lose a Section
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/development/DestructiveResetLab.tsx`, `src/components/importExport/ExportersSection.tsx`, `src/components/economics/ledgerDrafts.ts`, `src/domain/improvements/entries/imp-396.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-437.json`, `src/domain/improvements/entries/imp-437.ts`, `src/domain/improvements/prose/imp-437.ts`
Status:     active

## 2026-12-02 — The Domain Trio Splits Off Its Clients, Reports and Cage Cards
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncAndExports.ts`, `src/domain/models/clientRecords.ts`, `src/domain/reportGenerators/reportTypes.ts`, `src/domain/reportGenerators/exportFormats.ts`, `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/rationales.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-438.json`, `src/domain/improvements/entries/imp-438.ts`, `src/domain/improvements/prose/imp-438.ts`
Status:     active

## 2026-12-02 — The Coverage Gate Gets Its First Measured Verdict
Why:        The owner asked for the coverage gate to be measured on the landed tree instead of left as a silent gap, with any genuine shortfall fixed as narrowly as possible.
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-439.json`, `src/domain/improvements/entries/imp-439.ts`, `src/domain/improvements/prose/imp-439.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Phone Stops Zooming, Sinking And Reloading Itself
Why:        After the owner confirmed the bottom-bar label fix on both his phone and the built-in browser, he asked what else the mobile handling was getting wrong, then told me to patch every finding in one pass, self-solve what I could, and then…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-440.ts`, `src/domain/improvements/prose/imp-440.ts`, `src/domain/improvements/claims/IMP-440.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Hub Calls The Store At The Use Site, Not Through A Flat Action List
Why:        The facade door was the payoff, but a screen that must still ask a seam for a renamed store method has not stopped carrying a flat action list; it moved it one file over.…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/domain/improvements/claims/IMP-441.json`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Preflight Coverage Fails When A Track, Report Or Gate Loses Its Owner
Why:        The owner asked for the whole preflight prompt collection, answered six scoping questions, and needed the steps, gates and reports to hold together while they were away from the keyboard.
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/manifest/manifest.schema.json`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/run/release-recovery.md`, `prompts/preflight/uni/run/platform-check.md`, `prompts/preflight/uni/run/data-lifecycle.md`, `prompts/preflight/uni/run/read/release-recovery-readme.md`, `prompts/preflight/uni/run/read/platform-check-readme.md`, `prompts/preflight/uni/run/read/data-lifecycle-readme.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-442.json`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Shared File Says Whether It Arrived
Why:        Sharing five photos into the app and seeing none is indistinguishable from a broken app when nothing anywhere says what happened. The worker is the only code that sees the share body, so the record had to be produced there — and it had to…
Changed:    `src/sw.ts`, `src/domain/shareTargetIntake.ts`, `src/domain/__tests__/shareTargetIntake.test.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `src/domain/improvements/claims/IMP-443.json`, `src/domain/improvements/entries/imp-443.ts`, `src/domain/improvements/prose/imp-443.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Drive and OneDrive Transports and the PKCE Hand-Off Are Checked
Why:        Cloud backup is the one feature where a silent bug costs the owner the herd, and the two halves that touch the network had no test: the four existing cases ran the orchestrator through injected transports, so a wrong Drive URL, a multipart…
Changed:    `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/storage/cloudAppFolderSync.ts`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-444.json`, `src/domain/improvements/entries/imp-444.ts`, `src/domain/improvements/prose/imp-444.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Stub A Hidden Module’s Panel Out Of The Build
Why:        After the payload channel landed, the owner asked for the hiding module to be finished properly — that everything the hidden module owns leaves the build, not just its files.
Changed:    `src/app/moduleHiderIds.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/adminModuleReference.ts`, `src/domain/improvements/entries/imp-445.ts`, `src/domain/improvements/prose/imp-445.ts`, `src/domain/improvements/claims/IMP-445.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Landscape, Tap Delay, Keyboards And The Launch Flash
Why:        After the mobile ergonomics pass landed, the owner asked for every follow-up it reported to be finished in one go — one commit, one deploy, proven on the deployed build rather than in the source — including the launch plates, with the…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/hooks/useKeyboardInset.ts`, `src/hooks/__tests__/useKeyboardInset.test.ts`, `src/components/CalendarIntegrationModals.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `public/splash/320x568-2x.png`, `public/splash/375x667-2x.png`, `public/splash/375x812-3x.png`, `public/splash/390x844-3x.png`, `public/splash/393x852-3x.png`, `public/splash/414x896-2x.png`, `public/splash/414x896-3x.png`, `public/splash/428x926-3x.png`, `public/splash/430x932-3x.png`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-446.ts`, `src/domain/improvements/prose/imp-446.ts`, `src/domain/improvements/claims/IMP-446.json`, `CHANGELOG.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Rule Files That Can Be Followed Literally, And Text That Is Data
Why:        The owner asked for a deep re-evaluation: score the repository, read the audit prompt that scans it, find what that prompt itself missed, improve the prompt, repair what the findings named, then re-run and compare — all self-solved against…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `prompts/master_system_prompt.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/verify-agent-config.ts`, `src/domain/improvements/claims/IMP-447.json`, `src/domain/improvements/entries/imp-447.ts`, `src/domain/improvements/prose/imp-447.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Reflow Sweep Finishes All 24 Measurements, And Its Font Crash Is Named
Why:        The owner asked for the campaign’s last red gate to be repaired as a robustness problem first, and for the reports to record what was actually observed rather than defaulting to `UNVERIFIED`.
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/README.md`, `scripts/chunk-budget.json`, `src/components/HomeSpeciesScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/entries/imp-448.ts`, `src/domain/improvements/prose/imp-448.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-448.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Herd Registry Takes One Store Door
Why:        The owner left a handoff naming the herd registry as the last screen whose seam handed the screen flat attributes, and asked for that move to be completed with no behaviour change and the same gates.
Changed:    `src/components/herdScreenStoreProps.ts`, `src/components/HerdScreen.tsx`, `src/components/routes/herd.tsx`, `src/components/__tests__/support/herdStoreStub.ts`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/README.md`, `src/domain/improvements/claims/IMP-449.json`, `src/domain/improvements/entries/imp-449.ts`, `src/domain/improvements/prose/imp-449.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Improvement Log Reads By Topic And Renders By Decision
Why:        The owner asked whether the improvement log could be merged and collapsed, and whether the topics could be widened so agents have more chance to contribute into existing entries.…
Changed:    `src/domain/improvements/types.ts`, `src/domain/improvements/topics.ts`, `src/domain/improvements/granularity.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/improvements/README.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `EXTRACTION_INVENTORY.md`, `vite.config.ts`, `src/domain/improvements/claims/IMP-450.json`, `src/domain/improvements/entries/imp-450.ts`, `src/domain/improvements/prose/imp-450.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — The Idea Store Keeps Its IndexedDB Copy, OPFS Mirror And Native Bridge
Why:        Captured ideas are the one store where the user has typed something and not yet filed it, so losing them is invisible: nothing downstream re-derives them.…
Changed:    `src/storage/__tests__/capturedIdeasStore.test.ts`, `src/storage/capturedIdeasStore.ts`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-451.json`, `src/domain/improvements/entries/imp-451.ts`, `src/domain/improvements/prose/imp-451.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Failed Save Says Why
Why:        A save that fails on a full phone must tell the user what to do — open Recovery & Backups, switch photos to Compact, free space — and leave a record support can read.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/persistenceFailureReporting.test.tsx`, `src/storage/cloudAppFolderSync.ts`, `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/domain/improvements/claims/IMP-452.json`, `src/domain/improvements/entries/imp-452.ts`, `src/domain/improvements/prose/imp-452.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Binder Is Built One Page At A Time
Why:        The spaghetti audit measured functions, not files, and this was the largest single function in the app: every page kind edited the same 1,176 lines, so a change to the show table risked the cover certificate and no reviewer could see one…
Changed:    `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/improvements/claims/IMP-453.json`, `src/domain/improvements/entries/imp-453.ts`, `src/domain/improvements/prose/imp-453.ts`, `docs/plans/handoff-component-decomposition.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Brand-New Workspace Starts Empty, And Says So
Why:        The owner decided on 2026-12-01 that the eleven-species sample workspace is a testing convenience, not the intended new-user experience: a new user should choose between that sample herd and their own setup.…
Changed:    `src/domain/onboarding.ts`, `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/inputSanitization.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/domain/__tests__/onboarding.test.ts`, `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts`, `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts`, `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `src/storage/__tests__/crossTabLockAndReload.test.ts`, `src/storage/__tests__/nativeBackingStore.test.ts`, `src/storage/__tests__/restrictedBrowserAndBfcache.test.ts`, `src/domain/improvements/claims/IMP-454.json`, `src/domain/improvements/entries/imp-080.ts`, `src/domain/improvements/entries/imp-350.ts`, `src/domain/improvements/entries/imp-359.ts`, `src/domain/improvements/entries/imp-454.ts`, `src/domain/improvements/prose/imp-454.ts`, `docs/plans/handoff-new-user-onboarding.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — Skipping Coverage Needs an Observed Timeout, Not a Guess
Why:        The owner asked for the five-minute premise to be replaced with the measured whole-suite timings, and for the rules to say when skipping coverage is actually justified, without loosening the gate.
Changed:    `AGENTS.md`, `src/domain/improvements/claims/IMP-455.json`, `src/domain/improvements/entries/imp-455.ts`, `src/domain/improvements/prose/imp-455.ts`, `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/improvements/rationales.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Dead Exports Removed Across App, Domain, Engine And Storage
Why:        Keep the public surface honest: an export nothing calls reads as supported API, and the next agent may build on it instead of deleting it.
Changed:    `src/app/pedigreeAppWiring.ts`, `src/domain/importedAnimalCompleteness.ts`, `src/domain/routePaths.ts`, `src/engine/primitives/genericSync.ts`, `src/engine/primitives/sanitization.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/domain/improvements/entries/imp-455.ts`, `src/domain/improvements/prose/imp-455.ts`, `src/domain/improvements/claims/IMP-456.json`
Status:     active

## 2026-12-02 — Cloud App-Folder Reaches The Screens Through Its Port
Why:        Keep the app layer owning the browser-storage edge, so a shell or a test can replace the capability without editing a screen.
Changed:    `src/app/ports/cloudAppFolderSync.ts`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/improvements/entries/imp-457.ts`, `src/domain/improvements/prose/imp-457.ts`, `src/domain/improvements/claims/IMP-457.json`
Status:     active

## 2026-12-02 — The Sync Slice Lists Its Callbacks Once
Why:        Make adding a sync callback a one-line edit instead of three, so the value and its dependency list cannot drift apart.
Changed:    `src/hooks/workspaceStore/syncStateSlice.tsx`, `src/domain/improvements/entries/imp-458.ts`, `src/domain/improvements/prose/imp-458.ts`, `src/domain/improvements/claims/IMP-458.json`
Status:     active

## 2026-12-02 — IndexedDB Connections Close Through One Helper
Why:        Make closing a tracked database connection a single call, so a future store cannot close a connection while leaving it in the set the force-release path walks.
Changed:    `src/engine/storage/browserProbes.ts`, `src/storage/storageProbes.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/engine/storage/__tests__/closeTrackedDb.test.ts`, `src/domain/improvements/entries/imp-459.ts`, `src/domain/improvements/prose/imp-459.ts`, `src/domain/improvements/claims/IMP-459.json`
Status:     active

## 2026-12-02 — One Factory Fills An Empty Animal
Why:        Stop three callers from each carrying their own copy of the same twenty-line animal default block, so adding a field to `Animal` is one edit in one place.
Changed:    `src/domain/models.ts`, `src/components/BreedingScreen.tsx`, `src/domain/importers/herdBossImporter.ts`, `src/hooks/workspaceStore/useBreeding.ts`, `src/domain/__tests__/createEmptyAnimal.test.ts`, `src/domain/improvements/entries/imp-460.ts`, `src/domain/improvements/prose/imp-460.ts`, `src/domain/improvements/claims/IMP-460.json`
Status:     active

## 2026-12-02 — One Runner Owns The Tracked IndexedDB Transaction
Why:        Keep the active-transaction bookkeeping in one place so a new sync-channel write cannot forget to untrack on one of the three arms.
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/__tests__/runTrackedTx.test.ts`, `src/domain/improvements/entries/imp-461.ts`, `src/domain/improvements/prose/imp-461.ts`, `src/domain/improvements/claims/IMP-461.json`
Status:     active

## 2026-12-02 — The Outbox Envelope Is Built In One Place
Why:        Make the outbox envelope one construction, so a new entity write cannot omit the device id, logical counter, timestamp or record revision.
Changed:    `src/domain/syncOutbox.ts`, `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/workspaceStore/useSpeciesProfileWrites.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/domain/__tests__/buildDiffEnvelope.test.ts`, `src/domain/improvements/entries/imp-462.ts`, `src/domain/improvements/prose/imp-462.ts`, `src/domain/improvements/claims/IMP-462.json`
Status:     active

## 2026-12-02 — A New Field Must Be Classified Before It Multiplies
Why:        The owner asked for every remaining cleanup idea to be executed, and warned about the one failure that has repeatedly made this log worse: it runs away in size whenever a field is added to it.…
Changed:    `src/domain/improvements/registryBudget.ts`, `src/domain/improvements/budget.json`, `src/domain/__tests__/registryBudget.test.ts`, `scripts/verify-improvements.ts`, `src/domain/improvements/README.md`, `src/domain/improvements/claims/IMP-465.json`, `src/domain/improvements/entries/imp-465.ts`, `src/domain/improvements/prose/imp-465.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — Every Explanation Lives In The Lazy Map, And The Registry Cannot Take It Back
Why:        The owner asked for the remaining cleanup in the improvement system to be carried out, and warned that every earlier attempt to shrink it was undone by the next field.…
Changed:    `src/domain/improvements/entries/imp-001.ts`, `src/domain/improvements/entries/imp-453.ts`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/rationales.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/__tests__/registryBudget.test.ts`, `src/domain/improvements/README.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/improvements/claims/IMP-466.json`, `src/domain/improvements/entries/imp-466.ts`, `src/domain/improvements/prose/imp-466.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — Getting Started And One-Click Sample Data
Why:        The owner’s memo said the sample workspace is a testing convenience, not the new-user experience: a new keeper chooses, and sample and real records never mix silently.…
Changed:    `src/components/GettingStartedScreen.tsx`, `src/components/SampleDataNotice.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/routes/home.tsx`, `src/components/settingsScreenStoreProps.ts`, `src/App.tsx`, `src/domain/onboarding.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/workspaceStore/storeFacades.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sampleSeedSnapshot.ts`, `src/components/__tests__/gettingStarted.render.test.tsx`, `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`, `src/domain/__tests__/onboarding.test.ts`, `src/domain/improvements/claims/IMP-469.json`, `src/domain/improvements/entries/imp-469.ts`, `src/domain/improvements/prose/imp-469.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — Rule Cost Back In Budget, Every Route Figure Measured, Roo On The Current Format
Why:        The owner asked for every remaining item to be fixed until the audit could score 100, self-solving where possible, then to clean up the hand-offs and land it.
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `prompts/master_system_prompt.md`, `.aider.conf.yml`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/IOS_STORAGE_ROUTING.md`, `docs/agent/FULL_SWEEP_PHASES.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/agent/README.md`, `scripts/verify-agent-config.ts`, `src/domain/improvements/claims/IMP-470.json`, `src/domain/improvements/entries/imp-470.ts`, `src/domain/improvements/prose/imp-470.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Backup Reader Per Entity Family
Why:        Restoring a backup is the one path where the app is trusted with everything a breeder has ever recorded, and it lived in a single function nobody could review one collection at a time.…
Changed:    `src/domain/syncAndExports.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/improvements/claims/IMP-475.json`, `src/domain/improvements/entries/imp-475.ts`, `src/domain/improvements/prose/imp-475.ts`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Failed Save, Unreadable Import, Lost Read And Silent Bridge Say So
Why:        The 2026-12-01 audit found 103 silent catches that no test executed, and these four slices were the ones where silence costs the user something they can see: a save that did not happen, animals missing after an import, a delta re-sent from…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/persistenceFailureReporting.test.tsx`, `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/herdBossImporter.test.ts`, `src/storage/localSyncChannels.ts`, `src/storage/opfsStorage.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/storageProtection.ts`, `src/engine/storage/opfsStream.ts`, `src/hooks/useLastRouteMemory.ts`, `src/storage/weatherForecast.ts`, `src/storage/__tests__/silentReadFailures.test.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts`, `src/native/pedigreeBridge.ts`, `src/native/pedigreeBridge.test.ts`, `src/storage/reminderScheduler.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/agent/SILENT_CATCH_REASONS.md`, `src/domain/improvements/claims/IMP-481.json`, `src/domain/improvements/entries/imp-481.ts`, `src/domain/improvements/prose/imp-481.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Make Every Module Hidability A Gate, Not A Habit
Why:        After the audit answered "which other route-less modules ship code a staying screen imports?", the owner asked for every finding to become a handoff — including the rule that a newly created module must be constructed so the hider can…
Changed:    `src/app/moduleHiderIds.ts`, `src/app/moduleSharedCode.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/app/__tests__/moduleHidability.test.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `scripts/module-hidability.ts`, `scripts/verify-module-hidability.ts`, `scripts/hidden-omission-plan.ts`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-hidden-builds.ts`, `scripts/verify-indexability.ts`, `vite.config.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/entries/imp-482.ts`, `src/domain/improvements/prose/imp-482.ts`, `src/domain/improvements/claims/IMP-482.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Collection Action Family Per Hook
Why:        These are the actions a screen calls to write one row, and they all look alike in a diff — which is exactly why one 991-line body was risky: a change to the waitlist save sat forty lines from the judge expense delete, and nothing but a…
Changed:    `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/collectionActionDeps.ts`, `src/hooks/workspaceStore/collectionFinanceActions.ts`, `src/hooks/workspaceStore/collectionClientRegisterActions.ts`, `src/hooks/workspaceStore/collectionLogActions.ts`, `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts`, `src/hooks/workspaceStore/collectionCrmReminderActions.ts`, `src/hooks/workspaceStore/collectionBackupImportActions.ts`, `src/hooks/workspaceStore/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-483.json`, `src/domain/improvements/entries/imp-483.ts`, `src/domain/improvements/prose/imp-483.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active
