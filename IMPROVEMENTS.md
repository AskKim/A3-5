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
sync overwrites customized files, run the verifier to pinpoint exactly which improvements were wiped
and follow the restoration playbook below.

## Release Milestone Classification

- **Alpha 2 (v0.1.0-alpha.2 — Released Baseline):** `IMP-001` through `IMP-064` (64 improvements).
- **Alpha 3 (v0.1.0-alpha.3 — Active Deliverables):** `IMP-065` onwards (309 improvements).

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

## Logged Improvements (432)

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
- `src/components/WipedStorageRecoveryModal.tsx` must contain `WipedStorageRecoveryModal`, `onRestoreLatestOpfs`, `onStartFresh` — *Blocking wiped-storage recovery dialog must offer latest OPFS restore, local file upload, and explicit two-step Start Fresh.*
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
- `src/domain/binder.ts` must contain `(over capacity)` — *Printable Binder cage table must show occupancy/capacity ratios and over-capacity markers.*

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
- `src/domain/binder.ts` must contain `computeAnimalShowSummary`, `Show Legs / GC Progress` — *Binder must include structured show placements, judge notes, E-Leg cert numbers, and E-Leg photo thumbnails.*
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
- `src/hooks/workspaceStore/useCollectionActions.ts` must contain `import('../../domain/economicsLedger')`, `import('../../domain/clientCrm')` — *The ledger and CRM modules must stay dynamic imports wherever their caller lives, or the cold-start split this entry protects is lost.*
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
- `src/domain/syncAndExports.ts` must contain `breederEmail`, `askingPriceCents` — *JSON backup parser must preserve breeder contact info and animal asking prices.*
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
- `src/storage/webSqliteAdapter.ts` must contain `Promise.all([`, `import('../domain/sampleData')` — *webSqliteAdapter must parallelize sql.js WASM init with IndexedDB reads and lazy-load sampleData only when seeding empty storage.*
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
- `docs/contracts/store-contract.md` must contain `## Changelog`, `- Keys: 201`, `- SHA-256:` — *The doc is the gate’s only input; without the declared count, hash and a changelog section the gate has nothing to compare.*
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

**Automated Invariants Checked:**
- `src/domain/ledgerContract.ts` must contain `export function formatLedgerHeader`, `export function evaluateLedgerContract`, `export function evaluateLedgerFreshness` — *The header, the entry-shape gate and the freshness comparison must stay in one module, or the two ledgers drift apart again.*
- `scripts/verify-improvements.ts` must contain `evaluateLedgerFreshness` — *A ledger checked only for its header still drifts; the improvement verifier must compare the file with the registry render.*
- `scripts/verify-prompts.ts` must contain `evaluateLedgerFreshness` — *The prompt changelog is generated too — stale prose there is exactly the drift this gate exists to catch.*
- `package.json` must contain `regen:ledgers` — *Appending means registry plus regeneration; without the command the documented workflow cannot be followed.*

**Restoration Playbook if Overwritten:**
1. Keep `formatLedgerHeader` as the only source of the ledger header and run `npm run regen:ledgers` after every registry change.
2. Add the ledger fields (`decidedOn`, `status`, `rejected`) to new registry entries; never hand-edit the generated ledgers.

## 2026-11-28 — Vault State Moves to Its Own Slice
Why:        The Import/Export hub accepted four vault collections and five vault actions as props and forwarded every one to a backup panel, so a single new vault snapshot re-rendered the whole hub.
Changed:    `src/hooks/workspaceStore/vaultSlice.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/vaultSlice.tsx` must contain `VaultSliceProvider`, `useVaultSlice`, `vaultBackupCount` — *The slice is the only place the vault counts are derived; losing it hands the panels back their per-render filtering.*
- `src/components/ImportExportHubScreen.tsx` must contain `useVaultSlice` — *The hub reads vault state from the slice; reinstating optional vault props restarts prop drilling.*
  - Forbidden regression: `onSaveManualOpfsVaultBackup?:`, `opfsVaultBackups?:`

**Restoration Playbook if Overwritten:**
1. Wrap a consumer in `<VaultSliceProvider>` before calling `useVaultSlice()`; the hook throws outside one by design.
2. Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.
3. Next slice on the same pattern: sync state (`syncOperations`, backup status), then drop the pass-through props.

## 2026-11-28 — Sync State Moves to Its Own Slice
Why:        The Import/Export hub accepted the outbox, backup status, storage-protection status and the whole backup-sync/cloud-sync action surface as nineteen props it only forwarded to the sync and backup panels, so any outbox or cloud-sync change…
Changed:    `src/hooks/workspaceStore/syncStateSlice.tsx`, `src/hooks/__tests__/syncStateSlice.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/syncStateSlice.tsx` must contain `SyncStateSliceProvider`, `useSyncStateSlice`, `pendingOperationCount` — *The slice is the only place the outbox count is derived; losing it hands the sync panel back its per-render length.*
- `src/components/ImportExportHubScreen.tsx` must contain `useSyncStateSlice` — *The hub reads sync state from the slice; reinstating optional sync props restarts prop drilling.*
  - Forbidden regression: `syncOperations?:`, `cloudSyncBusy?:`, `backupSyncStatus?:`

**Restoration Playbook if Overwritten:**
1. Wrap a consumer in `<SyncStateSliceProvider>` before calling `useSyncStateSlice()`; the hook throws outside one by design.
2. Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.
3. Remaining milestone 5 work is rev-keyed memoised selectors for the derived lists; no store key may be dropped.

## 2026-11-28 — Rev-Keyed Memoised Species Selectors
Why:        `baseSpeciesData` re-filtered and re-sorted every collection whenever the snapshot object changed identity, which any settings or outbox write does, so an untouched collection paid a full localeCompare sort on every store write.
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/speciesSelectors.ts` must contain `collectionRevKey`, `memoizeByCollectionRev`, `selectSpeciesAnimals`, `selectSpeciesPhotoIndex` — *The rev signature is what makes reuse safe; losing it either drops the memo or serves stale rows.*
- `src/hooks/useWorkspaceStore.ts` must contain `selectSpeciesAnimals`, `selectSpeciesPhotoIndex` — *The store must read the memoised selectors; the inline derivation is what this item removed.*
  - Forbidden regression: `const animals = snapshot.animals`

**Restoration Playbook if Overwritten:**
1. Keep every selector a pure function of one collection and the species name — the cache key assumes it.
2. Bump the entity `_rev` on every write; a silent field edit would serve a stale list until the next revision.
3. Call `resetSpeciesSelectorCache()` in a test that reuses ids and revisions with different content.

## 2026-11-28 — Selector Cache Flushed on Dataset Replacement
Why:        The rev-keyed selector cache keyed on row ids and revisions could not tell a restored or imported dataset from the one it replaced: a backup holding the same ids at the same revisions with different field values would have been served from…
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/speciesSelectors.ts` must contain `invalidateSpeciesSelectorCache`, `datasetEpoch` — *The generation is the only guard between a restore and a stale list; losing it silently reintroduces the hazard.*
- `src/hooks/workspaceStore/restoreOrchestrator.ts` must contain `invalidateSpeciesSelectorCache` — *All restores share this path, so the flush belongs here rather than in each caller.*
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` must contain `invalidateSpeciesSelectorCache` — *Imports bypass the restore orchestrator and need their own flush.*

**Restoration Playbook if Overwritten:**
1. Call `invalidateSpeciesSelectorCache()` in any new path that replaces the snapshot wholesale, before the replacement can render.
2. Never rely on revision signatures alone for cross-dataset identity — restores reuse ids and revisions.
3. Keep the generation bump ahead of the cache clear so in-flight entries cannot be re-keyed to the old dataset.

## 2026-11-28 — Render-Level Store Harness
Why:        Every store test so far was a pure-function test or a key snapshot, so the loops that actually break — a real React commit, a write through the adapter, a snapshot that comes back as a new object, derived selectors and their memo…
Changed:    `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `src/storage/__tests__/support/inMemoryOpfs.ts`, `package.json`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/workspaceStoreIntegration.test.tsx` must contain `@vitest-environment jsdom`, `renderHook`, `importJsonBackup` — *Without the jsdom environment or a real render the file silently degrades to the same unit-level coverage it replaces.*
- `src/hooks/__tests__/support/memoryStorageAdapter.ts` must contain `replaceSnapshot`, `loadSnapshot`, `structuredClone` — *A shallow adapter that hands back the same object would hide the identity bugs the harness exists to catch.*

**Restoration Playbook if Overwritten:**
1. Keep the adapter honest: every write must be visible to the next `loadSnapshot`, and the snapshot must come back as a new object.
2. Enter a species route (`setRoute('herd')`) before asserting derived lists; non-species routes return empty lists by design.
3. Keep `fake-indexeddb/auto` imported before the store so the outbox and conflict log persist as they do in the browser.

## 2026-11-28 — Checksum-Level Restore Verification
Why:        Restores verified only row counts, so a backup that landed the right number of animals with the wrong field values passed verification and silently overwrote the barn.
Changed:    `src/domain/snapshotChecksum.ts`, `src/domain/__tests__/snapshotChecksum.test.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/snapshotChecksum.ts` must contain `computeSnapshotChecksum`, `sha256HexPure`, `VOLATILE_KEYS` — *Volatile payload exclusion is what keeps checksum verification from failing every real restore.*
- `src/hooks/workspaceStore/restoreOrchestrator.ts` must contain `verifyChecksum`, `computeSnapshotChecksum`, `Restore checksum verification failed` — *A restore path without the checksum gate only proves the row count survived.*
- `src/hooks/workspaceStore/useOpfsVaultActions.ts` must contain `verifyChecksum: true` — *Every restore plan must opt into the checksum check, or the default leaves it off.*

**Restoration Playbook if Overwritten:**
1. Never hash photo dataUrl payloads: the committed read is lightweight, so compare records, not bytes.
2. A checksum mismatch must roll back exactly like a count mismatch, using the pre-restore safety snapshot.
3. Add new volatile fields to `VOLATILE_KEYS` when a read path changes their presence.

## 2026-11-28 — Prompt Changelog Wires Up Like the Improvements Ledger
Why:        The prompt changelog was generated like IMPROVEMENTS.md but every entry still rendered the legacy `### PRM-0NN:` block, and its status vocabulary could not name the entry that replaced it.
Changed:    `src/domain/promptRegistry.ts`, `src/domain/ledgerContract.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `PROMPT_CHANGES.md`
Rejected:   Requiring `Supersedes` as the opt-in condition. It reads well for a revision but makes the contract branch unreachable for a first kept version, so no prompt entry could ever render the documented shape.
Status:     active

**Automated Invariants Checked:**
- `src/domain/promptRegistry.ts` must contain `supersededBy`, `entry.decidedOn && entry.version`, `superseded by ${entry.supersededBy}` — *Prompts must opt in without a Supersedes line and keep the shared `superseded by <entry>` status, or the two ledgers diverge again.*
- `src/domain/ledgerContract.ts` must contain `'prompt-changes': ['Prompt', 'Why', 'Changed', 'Status']`, `superseded(?: by \S.*)?`, `omit for a first version` — *The shape gate must require only the fields every kept prompt version has, and the header must say Supersedes is optional.*

**Restoration Playbook if Overwritten:**
1. Keep the prompt opt-in at `decidedOn` + `version` + `commitShaOrTag`; add `Supersedes` only when a previous kept version exists.
2. When a prompt version is replaced, set `status: superseded` with `supersededBy` naming the replacing entry, then run `npm run regen:ledgers`.

## 2026-11-28 — The Prompt Ledger Rejects Half-Opted-In Entries
Why:        An entry that set `decidedOn` but not `version` or `commitShaOrTag` rendered as a legacy `### PRM-` block with no failure, so a change could look logged while only part of it was.
Changed:    `src/domain/promptRegistry.ts`, `scripts/verify-prompts.ts`, `src/domain/__tests__/promptRegistry.test.ts`
Rejected:   Relying on review to catch it. The bug this closes was a field combination the formatter ignored in silence, so a check that only runs when someone notices cannot be the gate.
Status:     active

**Automated Invariants Checked:**
- `src/domain/promptRegistry.ts` must contain `findLedgerOptInViolations`, `LEDGER_OPT_IN_FIELDS`, `supersededBy` — *The formatter falls back to the legacy block whenever the opt-in is incomplete; without this check that fallback is silent again.*
- `scripts/verify-prompts.ts` must contain `findLedgerOptInViolations`, `half-opted-in` — *A helper nothing calls is not a gate — the prompt verifier must run it and fail on it.*

**Restoration Playbook if Overwritten:**
1. Keep `findLedgerOptInViolations` called from `scripts/verify-prompts.ts` and in its pass condition, not just imported.
2. Log a prompt version with all three opt-in fields, or with none at all.

## 2026-11-28 — Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths
Why:        After the Alpha 3 slice work, the docs no longer described the tree: README/CONTRIBUTING/CLAUDE listed a six-gate verification suite that had grown to ten, ARCHITECTURE still pointed at the pre-split registry path, the module folders with…
Changed:    `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `AGENTS.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`, `docs/ARCHITECTURE_GUIDE.md`, `scripts/README.md`, `src/engine/README.md`, `src/features/README.md`, `src/storage/README.md`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/storePorts.ts`, `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/imageOptimizationSpec.ts`, `src/domain/backupVault.ts`, `src/domain/geneticsEngine.ts`, `src/domain/carrierGenetics.ts`, `src/domain/showResults.ts`, `src/domain/alerts.ts`, `src/domain/deviceCapability.ts`, `src/domain/backupArchive.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProbes.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/offThreadWorkerClient.ts`, `src/utils/webFileActions.ts`, `src/utils/useAsyncSubmitLock.ts`, `src/utils/useAccessibleDialog.ts`, `ios-wrapper/README.md`, `.github/WORKFLOWS_GUIDE.md`
Status:     active

**Automated Invariants Checked:**
- `README.md` must contain `npm run verify`, `docs/README.md`, `scripts/README.md` — *The front page is where a new contributor gets the command list; a stale list sends them to a subset of the gates.*
- `docs/README.md` must contain `store-contract.md`, `src/hooks/workspaceStore/README.md`, `regen:ledgers` — *The index is only useful if it reaches the contract, the module maps and the generated-file rule.*
- `scripts/README.md` must contain `verify:chunks`, `verify:site-identity`, `regen:ledgers` — *The build-dependent gates and the one writing command are exactly the ones people forget.*
- `src/hooks/workspaceStore/README.md` must contain `runDestructiveRestore`, `invalidateSpeciesSelectorCache`, `verify:contract` — *The two rules that cause data loss when forgotten, plus the gate that guards the key surface.*

**Restoration Playbook if Overwritten:**
1. When a gate or npm script changes, update `scripts/README.md` and the command blocks in README, CONTRIBUTING and CLAUDE in the same change.
2. Keep generated files generated: edit the registry and run `npm run regen:ledgers`, never the ledger.
3. If a folder gains a second concern or a new contract, add or update its README rather than growing the top-level one.

## 2026-11-28 — Storage Adapters Exercised Through Their Failure Arms
Why:        Branch coverage sat at 41% with the storage layer weakest (webSqliteAdapter 36%, sqliteIdbPersistence 32%, browserStorageAdapters 0%), and the untaken arms were exactly the offline failure paths: QuotaExceededError purge-and-retry,…
Changed:    `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts`, `src/storage/__tests__/opfsVaultCorruption.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts` must contain `executeIdbWriteWithQuotaRecovery`, `onQuotaExceeded`, `resetOnVersionError` — *The quota-retry and VersionError-reset branches are the ones that silently regress when an adapter is refactored.*
- `src/storage/__tests__/opfsVaultCorruption.test.ts` must contain `loadOpfsVaultBackup`, `detectReturningUserWipedStorage`, `dumpIndexedDbDatabaseToOpfs` — *A corrupt backup must fail loudly and an evicted user must still be recognised; both are data-loss paths if untested.*

**Restoration Playbook if Overwritten:**
1. Keep the adapters on hand-built fake IndexedDB/OPFS factories: no browser, no network, deterministic failure injection.
2. When an adapter adds a retry or fallback arm, add the failing case to these files rather than a happy-path assertion.
3. If a threshold in `vitest.config.ts` moves, re-measure first and raise the ratchet in the same change as the tests that earned it.

## 2026-11-28 — Ledger Opt-In Gates for New Entries & Prompt Verification in CI
Why:        Both ledger gates only rejected half-opted-in entries, so a brand-new prompt revision or improvement could still be logged in the old `### IMP-` / `### PRM-` shape simply by omitting every ledger field — and `verify:prompts` ran nowhere in…
Changed:    `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `scripts/verify-prompts.ts`, `scripts/verify-improvements.ts`, `.github/workflows/ci.yml`
Status:     active

**Automated Invariants Checked:**
- `src/domain/promptRegistry.ts` must contain `LEGACY_PROMPT_ENTRY_IDS`, `findLedgerPinViolations` — *A new prompt revision must not be able to render legacy by omission; only the pinned IDs may skip the opt-in, and a stale pin must fail.*
- `src/domain/improvementRegistry.ts` must contain `LEGACY_IMPROVEMENT_ENTRY_IDS`, `findImprovementLedgerOptInViolations` — *The same hole existed for improvements: without the pinned list, a new entry with no `decidedOn` rendered a legacy block and passed.*
- `.github/workflows/ci.yml` must contain `verify:prompts` — *A gate that only runs locally is advice; CI has to fail on prompt drift before a merge lands.*

**Restoration Playbook if Overwritten:**
1. Log a new improvement with `decidedOn` (plus `status`/`rejected` where they apply) and a new prompt revision with all three of `decidedOn`, `version`, `commitShaOrTag`.
2. When an old entry opts into the contract, delete its ID from `LEGACY_*_ENTRY_IDS` — the pin gate fails until the list is pruned.
3. Keep `npm run verify:prompts` in `ci.yml` beside `verify:improvements`, and run `npm run regen:ledgers` after touching a registry.

## 2026-11-28 — Tier A Screens and the Backup/Export Surfaces Render-Tested
Why:        The suite had one render-level file against 53 components and 68k lines, so a selector, a dialog gate or a save-lock regression could reach the user with every gate green.…
Changed:    `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/hooks/__tests__/speciesSwitch.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` must contain `WipedStorageRecoveryModal`, `Confirm Restore`, `Confirm Delete` — *A recovery or delete that fires without its confirm step is the most expensive rendering regression in the app.*
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `SyncStateSliceProvider`, `VaultSliceProvider`, `BUILTIN_NON_NATIVE_EXPORTERS` — *The hub reads three slice contexts; dropping one provider breaks the screen for every caller, and the exporter list is the surface users export through.*
- `src/hooks/__tests__/speciesSwitch.render.test.tsx` must contain `selectSpeciesWorkspace`, `selectedAnimalId` — *Species isolation is the domain invariant; a switch that keeps the old selection leaks one herd into another.*

**Restoration Playbook if Overwritten:**
1. Render screens through their real slice providers and callbacks; do not mock the component under test.
2. Assert user-visible text, roles and the callback contract, plus surfaced alerts — never whole-DOM snapshots.
3. Tier A tests belong in jsdom files named `*.render.test.tsx`; keep pure units out of them so the slow tier stays small.

## 2026-11-28 — SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter
Why:        webSqliteAdapter.ts was still 2,609 lines and carried three unrelated jobs inside one class: connection lifecycle, reading every barn table back into a snapshot, and its own copies of the transaction envelope, batch-write and…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/sqliteMutationHelpers.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/storage/__tests__/sqliteMutationHelpers.test.ts`, `src/storage/webSqliteAdapter.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/storage/sqliteSnapshotReaders.ts` must contain `readSnapshotFromDatabase`, `queryObjectsFromDb`, `lightweightPhotos` — *The lightweight-photo projection is the difference between a fast boot and a 40 MB snapshot read; it has to stay next to the readers that apply it.*
- `src/storage/webSqliteAdapter.ts` must contain `from './sqliteSnapshotReaders'`, `deleteRowsForIds`, `writeRowsInTransaction` — *The adapter must keep delegating snapshot reads and batch mutations instead of growing a second copy of either loop.*

**Restoration Playbook if Overwritten:**
1. Snapshot reads belong in `sqliteSnapshotReaders.ts`; a new table is one query plus one mapper call there, not a new adapter method.
2. Batch writes and multi-row deletes belong in `sqliteMutationHelpers.ts`; pass statements, do not re-open a transaction by hand.
3. Keep the missing-table tolerance in `safeTableQuery` — older imported databases legitimately lack the newer tables.

## 2026-11-28 — Handoff Closure Must Scan Every Handoff File
Why:        Finishing one handoff was reported as `NO PENDING WORK` while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps. The workflow only ever looked at the file it was reading, so a second open handoff was invisible at…
Changed:    `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `GEMINI.md` must contain `PLANS: mine=`, `held=`, `--verbose` — *The status line is the first thing a run reports; if it can name only one file, a second open handoff stays invisible.*
- `prompts/resume_backlog_plan_prompt.md` must contain `re-scan `docs/plans/handoff-*.yaml` after every closure`, `List **every** open `handoff-*.yaml`` — *The resume path decides when a run is finished, so the all-files scan and the re-scan rule have to live there.*
- `prompts/start_new_backlog_prompt.md` must contain `scan every `handoff-*.yaml`, not just the first`, `a finished file is not a finished directory` — *The backlog gate is the other place that can start unrelated work while a handoff is still open.*

**Restoration Playbook if Overwritten:**
1. Never report `NO PENDING WORK` from the file in hand: list `docs/plans/handoff-*.yaml` and read every `status:` block first.
2. After closing a handoff, re-scan the directory before moving to a backlog item or ending the run.
3. When a new prompt is added to this workflow, give it the same all-files scan rather than a single-file check.

## 2026-11-28 — Coverage Ratchet Raised and the CSV Exporter Executed End to End
Why:        The coverage floors were still set against the 48/40/34/49 baseline, roughly four points under the post-render-test measurement, so a new untested module could absorb the render gains before the gate noticed.…
Changed:    `vitest.config.ts`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `src/domain/**`, `src/components/**`, `src/hooks/**` — *The ratchet is the only thing that stops an untested module from diluting the render and storage gains; a floor left below the measurement is a silent allowance.…*
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `downloadTextFileMock`, `Herd Roster Spreadsheet`, `getByRole('status')` — *Only a click that reaches the download layer proves the exporter runs; asserting the registry list alone would pass with every exporter broken.*

**Restoration Playbook if Overwritten:**
1. Re-measure before moving a floor, and keep it one point under the measured number so the ratchet stays achievable but tight.
2. Stub only the boundary in an end-to-end UI test: mock the download call, keep the exporter registry, snapshot and CSV serializer real.
3. Assert the artifact contract (filename, MIME type, BOM, header, a real record) rather than a snapshot of generated text.

## 2026-11-28 — Ratchet Tests That Freeze the Pinned Legacy ID Lists
Why:        The pinned legacy lists made the opt-in gates sound, but nothing stopped the lists themselves from growing: appending a new entry ID to `LEGACY_*_ENTRY_IDS` exempts that entry from the contract without touching a verifier, so the gate…
Changed:    `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/__tests__/promptRegistry.test.ts` must contain `ratchets the pinned legacy prompt IDs`, `pinnedSnapshot` — *The pin list is the only exemption from the opt-in; without a frozen snapshot a new PRM ID can be appended and skip the gate silently.*
- `src/domain/__tests__/improvementRegistry.test.ts` must contain `ratchets the pinned legacy improvement IDs`, `pinnedSnapshot` — *The improvement pins need the same ratchet, or a `decidedOn`-less entry passes simply by being added to the list.*

**Restoration Playbook if Overwritten:**
1. Keep both ratchet tests comparing `[...LEGACY_*_ENTRY_IDS]` to a frozen snapshot with `toEqual`, not a length-only assertion.
2. To pin a genuinely old entry, change the snapshot and the list in one reviewable commit and state why that entry cannot opt in.
3. Prefer opting an entry into the contract and pruning its pin over widening an exemption.

## 2026-11-28 — Store Entity CRUD and Backup Import Controllers
Why:        `src/hooks/useBarnStore.ts` was still 7,676 lines because every flat collection repeated the same write by hand: queue the mutation, look up the previous row, allocate a revision, persist, diff it into the outbox, reload, toast.…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/__tests__/backupImportController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/entityCrudController.ts` must contain `saveEntityRecord`, `deleteEntityRecord`, `__delete__` — *Every flat collection must write through this one path; a collection that hand-rolls its own queue/revision/outbox order is how the copies drifted apart.*
- `src/hooks/useWorkspaceStore.ts` must contain `saveEntityRecord`, `deleteEntityRecord`, `installImportedSnapshot` — *The store must keep delegating to the controllers rather than re-growing inline CRUD bodies or a second import install order.*
- `src/hooks/workspaceStore/backupImportController.ts` must contain `installImportedSnapshot`, `stripRestoredBackupBookkeeping`, `clearLocalSyncAndBackupReminderState` — *A destructive replace must always take the safety snapshot, strip backup bookkeeping and reset sync state; that order only stays correct while there is one implementation of it.*

**Restoration Playbook if Overwritten:**
1. A new flat collection gets a spec (`readRows`, `build`, `persist`, `describe`, `failureLabel`) and a `useCallback` pair over `entityCrudPorts`; do not copy the old inline body.
2. Collections whose save touches other rows (show legs, feed-batch allocations, reservation occupancy) keep their own action until they get a controller that also owns the cascade.
3. A new file format imports through `installImportedSnapshot`; decode it, then pass `mode` and the safety note, and word the toast in the caller.

## 2026-11-28 — Barn Store Cascade Controllers and One Shared Slice-Port Bundle
Why:        The remaining store actions that touch more than one row (show legs, feed-batch allocations, reservation waitlist sync, task calendar export) still hand-rolled the whole queue/diff/reload sequence, and every one of the nine `use*` slices…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/slicePorts.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/slicePorts.ts` must contain `SliceCorePorts`, `SLICE_CORE_PORT_KEYS`, `createSliceCorePorts` — *The shared bundle and its key list are the wiring contract; a slice that needs a new shared capability must take it from here, not from the store.*
- `src/hooks/workspaceStore/entityCrudController.ts` must contain `EntitySaveCascadeContext`, `EntityDeleteCascadeContext`, `afterSave` — *Cascades must run inside the same queue slot and operations batch as the row that caused them, or a crash between the two writes leaves related rows permanently out of step.*
- `src/hooks/useWorkspaceStore.ts` must contain `sliceCorePorts` — *The store must keep spreading the shared bundle into every slice instead of wiring one by hand.*
- `src/hooks/workspaceStore/useShowAndFeedActions.ts` must contain `applyShowLegDeltasAction` — *Show leg maths stays one helper used by both save and delete (IMP-282).*

**Restoration Playbook if Overwritten:**
1. An action that writes related rows belongs on the controller with a `cascade`; that is how the related rows share the primary row timestamp, revision allocation and outbox batch.
2. Never wire a slice by hand: spread `sliceCorePorts` and add only that slice's own capabilities.
3. A slice that needs a new shared capability adds it to `SliceCorePorts` and `SLICE_CORE_PORT_KEYS`; the test tuple then fails until every slice agrees on the shape.

## 2026-11-28 — Retire the Domain Binary/Archive Compatibility Shims
Why:        `src/domain/binaryEncoding.ts` and `src/domain/importers/archiveAndCsvUtils.ts` were eight-line re-export shims kept alive for six callers plus three tests.…
Changed:    `src/domain/binaryEncoding.ts`, `src/domain/importers/archiveAndCsvUtils.ts`, `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/backupVault.ts` must contain `from '@engine/binaryEncoding'` — *The vault must import encoding helpers straight from the engine module; the domain re-export that used to sit in between is gone.*
- `src/domain/importers/universalPedigreeImporter.ts` must contain `from '@engine/codecs/archiveAndCsvUtils'` — *Importers read archive/CSV helpers from the engine codec module, which is what makes the domain layer droppable later.*
- `EXTRACTION_INVENTORY.md` must contain `retired in IMP-142` — *The inventory must not advertise deleted shims as available entry points.*

**Restoration Playbook if Overwritten:**
1. Import `@engine/binaryEncoding` and `@engine/codecs/archiveAndCsvUtils` directly; do not recreate a domain re-export.
2. Before deleting a shim, codemod every caller (production and test) in one change; a partially migrated shim is worse than none.
3. Update the inventory and any registry invariant that names the old path in the same change, or the ledger advertises a file that no longer exists.

## 2026-11-28 — Ledger Gates Reject Impossible Dates and Dangling Replacements
Why:        The gates checked that the ledger fields were present but never what they said: `decidedOn: 2026-13-45` rendered an impossible heading and passed both verifiers, and a `supersededBy: PRM-999` typo was accepted even though no such entry…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/ledgerContract.ts` must contain `isRealCalendarDate`, `Date.UTC` — *A regex-shaped date is not a real date; only a UTC round-trip rejects an impossible month or day while keeping leap days valid.*
- `src/domain/promptRegistry.ts` must contain `isRealCalendarDate`, `knownIds` — *The prompt gate has to validate the value it renders into the heading and resolve `supersededBy`, or a typo becomes a permanent dangling reference.*
- `src/domain/improvementRegistry.ts` must contain `isRealCalendarDate`, `knownIds` — *The improvement gate needs the same two checks; otherwise only one ledger rejects impossible dates and dangling replacements.*
- `src/domain/__tests__/promptRegistry.test.ts` must contain `rejects an impossible decidedOn`, `real calendar date` — *The rejection has to be asserted, not assumed: the impossible month, the missing February day and the leap day pin the boundary.*
- `src/domain/__tests__/improvementRegistry.test.ts` must contain `rejects an impossible decidedOn`, `real calendar date` — *Both gates are separate functions, so each needs its own value-validation test rather than one shared expectation.*

**Restoration Playbook if Overwritten:**
1. Keep `isRealCalendarDate` in `src/domain/ledgerContract.ts` and call it from both gates whenever `decidedOn` is set.
2. Resolve `supersededBy` against the entries being validated; a replacement must be an entry in the same registry.
3. Extend the boundary tests with any new date rule rather than deleting the impossible-month and missing-day cases.

## 2026-11-28 — Diagnostics Panel Drops In-Flight Refreshes After Unmount
Why:        CI kept failing the render tests with `ReferenceError: window is not defined` from a state update dispatched by `DiagnosticsAndSupportPanel`, so a suite that passes locally would go red on an unrelated commit — the failure looked like the…
Changed:    `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `isMountedRef`, `if (!isMountedRef.current) return` — *The awaits in `refreshDiagnostics` can resolve after unmount; without this guard the update is dispatched into a document that no longer exists.*
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `drops a diagnostics refresh that resolves after the panel unmounts`, `readEmergencyTraceSpy` — *That call sits inside the guarded tail of `refreshDiagnostics`, so a spy on it is the only signal React exposes: an update on an unmounted root is a silent no-op.*

**Restoration Playbook if Overwritten:**
1. Keep the `isMountedRef` check after the awaits in `refreshDiagnostics`, before any `setState` call.
2. Treat a post-teardown state update as a component bug, not a test-ordering problem: fix the guard instead of skipping, retrying or serialising the test.
3. New async handlers that set state after an await need the same check if they can outlive the panel.

## 2026-11-28 — Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port
Why:        The modularity handoff requires the layer checks to cover components and storage, but nothing measured how many UI files still load a storage module at runtime, so the UI decoupling milestone had no denominator and could regress silently.…
Changed:    `scripts/audit-layers.ts`, `scripts/ui-storage-coupling-budget.json`, `scripts/layer-allowlist.json`, `src/app/ports/installPrompt.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/DeviceCapabilityCard.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/BarnSchedulerGantt.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/HealthReferencePanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/__tests__/pwaInstallPort.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/audit-layers.ts` must contain `ui-storage-coupling-budget.json` — *The burn-down ledger must stay wired into the layer audit; unwiring it would let component coupling creep back unmeasured.*
- `src/components/PWAInstallButton.tsx` must contain `useInstallPromptPort` — *The install button must consume the @app port rather than importing the storage layer directly.*

**Restoration Playbook if Overwritten:**
1. A component that needs storage behaviour takes an `@app/ports/*` capability (context hook with a browser default plus a provider) or a narrow prop — never a direct `../storage/*` import.
2. Type-only imports from storage are allowed: they are erased at compile time and create no runtime edge.
3. After migrating a seam run `npx tsx scripts/audit-layers.ts --write-ui-budget` so the ledger records the smaller set; never edit the budget upward.

## 2026-11-28 — Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions
Why:        Only the model layer and a handful of render surfaces were tested while 76 files carried zero executable coverage, so the app's largest screens, the JSON sanitizer defaults and the store mutations could regress without a single failing…
Changed:    `vitest.config.ts`, `src/domain/__tests__/modelsNormalizers.test.ts`, `src/domain/__tests__/crmReportsAndBackupSanitization.test.ts`, `src/components/__tests__/clientCrm.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/hooks/__tests__/workspaceStoreActions.test.tsx`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `src/domain/**`, `src/components/**`, `src/hooks/**` — *Global floors plus per-area floors are what stop a new untested screen from riding on the tested domain layer; a missing area floor reopens that trade.*
- `src/components/__tests__/screensSmoke.render.test.tsx` must contain `HerdScreen`, `SpeciesDashboardScreen`, `EconomicsLedgerScreen`, `BreedingScreen`, `PedigreeScreen` — *These five screens carried the bulk of the zero-coverage statements; a mount that silently disappears would take thousands of statements back to unexecuted.*

**Restoration Playbook if Overwritten:**
1. Measure with the json-summary reporter, rank files by missing statements, and spend the next batch on the area floor that is furthest below its measurement.
2. For pure domain code, test the fallback and clamp arms the happy path never reaches; that is where the branch coverage sits.
3. Mount large screens with real fixture data and at least one interaction, not a bare heading assertion, or statements rise while branches stay flat.
4. Exercise store mutations through the injected memory adapter instead of extracting the hook; the adapter is the existing seam.

## 2026-11-28 — Move the Offline Ideas Backlog Behind an @app Port
Why:        The suggestions screen is a developer screen with no persistence logic of its own, yet it imported `loadCapturedIdeas`, `saveCapturedIdea`, `deleteCapturedIdea` and `clearCapturedIdeas` straight out of `src/storage/capturedIdeasStore`.…
Changed:    `src/app/ports/ideasBacklog.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/__tests__/suggestionsIdeasPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/SuggestionsBacklogScreen.tsx` must contain `useIdeasBacklogPort` — *The screen must keep reading the offline idea list through the @app port rather than importing capturedIdeasStore directly.*

**Restoration Playbook if Overwritten:**
1. Keep the idea store behind `IdeasBacklogPort`; a new screen operation becomes a method on the port with the browser default, not a direct storage import.
2. Check the burn-down ledger after the edit (`npx tsx scripts/audit-layers.ts`) and regenerate it with `--write-ui-budget` only when it shrank.
3. Assert the screen contract through an injected port so the test does not depend on IndexedDB/OPFS being present.

## 2026-11-28 — Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests
Why:        The remaining zero-coverage workspace screens (feed inventory, judge notebook) and the partially covered animal editor and HerdBoss importer were the largest cheap gaps left after IMP-146, and the global floors still sat a full point below…
Changed:    `vitest.config.ts`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/animalEditor.render.test.tsx`, `src/domain/__tests__/herdBossImporter.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `src/components/**`, `src/domain/**` — *The ratchet is the only automated guard that the feed/judge/editor/importer gains cannot be spent by an untested module; the numeric floors live in the newest ratchet entry.*
- `src/components/__tests__/animalEditor.render.test.tsx` must contain `Save ${speciesProfile.name}`, `Cancel`, `onSave` — *The editor is the only write path for animal records; a suite that stops asserting the save draft or the cancel path would leave that path unverified.*

**Restoration Playbook if Overwritten:**
1. When a screen renders tab-gated sections, assert the heading and the interactive controls rather than text that only appears on a non-default tab.
2. For an importer, test the malformed export arms: quoted commas, BOM/CRLF, duplicate ids and unmatched pedigree names are where the branches live.
3. Keep numeric coverage floors pinned in the newest ratchet entry only; older entries should guard the shape of the ratchet, not its historical values.

## 2026-11-28 — Lift the Species Profile Save Out of useBarnStore
Why:        `useBarnStore` was still a 6,743-line function with no internal seam, so a change to the species editor paid the cost of the whole file and every branch touched the same merge surface.…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileActions.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `useSpeciesProfileActions` — *The species save must stay in its own slice; the hook is a composer and must not take the rename cascade back inline.*
- `src/hooks/__tests__/storeContract.keys.json` must contain `saveSpeciesProfile` — *The public key stays part of the frozen 200-key surface even though its implementation now lives in barnStore/.*

**Restoration Playbook if Overwritten:**
1. Keep `speciesProfileAction` React-free and pass adapter access as `getAdapter()`; the adapter ref is null during the first render.
2. Do not move the `return {` literal out of `useBarnStore` in the same change as a slice move — `storeContract.test.ts` locates it by text and would report a missing literal instead of a diff.
3. Run the contract test and `npm run verify` after any species rename change; the cascade must still happen in one `replaceSnapshot`.

## 2026-11-28 — Give useBarnStore Section Banners and Move the Inline Return Closures Out
Why:        After the slice work, `useBarnStore` was still one unbroken 6.5k-line function: a reader had no way to see the seams while scrolling, and the frozen 200-key return literal still carried four closures (`clearStatusMessage`,…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/workspaceStore/useReservationSale.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/reservationSale.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `createStoreNoticeActions`, `completeReservationSale` — *The notice closures and the sale workflow must stay in their slices; recreating them inline would put the `return {` literal back in the business of building behaviour.*
- `src/hooks/__tests__/storeContract.keys.json` must contain `clearStatusMessage`, `locateConflictsInHerd`, `completeReservationSale` — *These keys survived a move of their implementation, which is exactly what the frozen snapshot is there to prove.*

**Restoration Playbook if Overwritten:**
1. Keep section banners as `// ====` blocks directly above the first declaration of a section; they are parsing-neutral and the contract test ignores them.
2. Notice actions are factories over the store setters, memoised on those setters, so the returned identities stay stable across renders.
3. A sale completion must still collect every entity diff and call `recordOutboxOps` once, after all four writes.

## 2026-11-28 — Route the Crash Surfaces Through an Injectable Diagnostics Port
Why:        The three surfaces that exist to survive a crash (`CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`) each imported the crash logger, the freeze coordinator or the off-thread bundle builder directly, so the recovery UI…
Changed:    `src/app/ports/diagnostics.ts`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/AsyncErrorToastHost.tsx`, `src/components/__tests__/diagnosticsPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/AsyncErrorToastHost.tsx` must contain `getDiagnosticsPort` — *The toast host must keep reading notices through the port; a direct crashLogger import would restore the UI→storage edge and bypass the injectable.*
- `src/components/CrashErrorBoundary.tsx` must contain `getDiagnosticsPort` — *A class error boundary cannot use a React context, so its diagnostics must go through the module-level port that tests can replace.*

**Restoration Playbook if Overwritten:**
1. Add a capability to `DiagnosticsPort` with its storage binding in the port file, not by importing storage in the component.
2. Swap the port only through `setDiagnosticsPort` and always `resetDiagnosticsPort()` in test cleanup, since the module-level port outlives a test file.
3. After the edit check `npx tsx scripts/audit-layers.ts`; regenerate the ledger with `--write-ui-budget` only when the edge count fell.

## 2026-11-28 — Developer Console and External Importer Render Coverage
Why:        The developer console carried 341 statements with zero executable coverage and the external importer panel sat at 24% even though both are screens a breeder opens to recover from a bad import or a storage problem.
Changed:    `vitest.config.ts`, `src/components/__tests__/developmentConsole.render.test.tsx`, `src/components/__tests__/externalImporterPanel.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *A later entry pins the current numbers, so this one only guards the shape: per-area thresholds for components and storage must keep existing, because without them the two suites…*
- `src/components/__tests__/developmentConsole.render.test.tsx` must contain `Arm Destructive Controls`, `PURGE TMP`, `onPurgeOpfsTmp` — *The phrase gate is the only thing between an operator and a wiped barn; a suite that stops asserting the lock, the wrong-phrase arm and the executed purge would leave that guard…*
- `src/components/__tests__/externalImporterPanel.render.test.tsx` must contain `parseExternalImportOffThread`, `onCommitImport` — *Imports are the only way external records enter the barn; the stub keeps the test on the panel contract, and the commit assertion is what proves the parsed preview is what gets…*

**Restoration Playbook if Overwritten:**
1. For a screen with tab-gated workspaces, click every tab and assert its tabpanel; a single default-tab mount leaves the other workspaces unexecuted.
2. For a phrase-gated destructive action, assert three states: locked (no input), armed with a wrong phrase (button disabled), armed with the exact phrase (callback fires).
3. Stub the off-thread parser rather than mocking the whole panel; the staging tray, review queue and merge button are the panel code worth covering.

## 2026-11-28 — Fail the Verify Suite on a Finished Handoff or Plan File
Why:        Finished plans and handoffs were meant to be deleted as they finished, but nothing enforced it: a completed handoff stayed in `docs/plans/` and came back on every startup as an `EXISTING INCOMPLETE:` notice, so the rule lived only in prose.
Changed:    `scripts/verify-plans.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-plans.ts` must contain `[WIP]`, `git rm docs/plans/`, `process.exit(1)` — *Removing the failure path or the printed fix would let a finished file pass silently again, which is exactly the state this entry exists to prevent.*
- `package.json` must contain `npm run verify:plans` — *The gate only protects the suite while it is inside `npm run verify`; a standalone script nobody calls catches nothing.*

**Restoration Playbook if Overwritten:**
1. A `handoff-*`/`plan-*` file with no `[WIP]`/`[TODO]` line is finished: delete it instead of leaving it for the next startup notice.
2. Keep the gate inside `npm run verify` and as its own CI step; on failure it reports the file name and the `git rm` fix.

## 2026-11-28 — Drain the Diagnostics Panel and Photo Compression Through @app Ports
Why:        `DiagnosticsAndSupportPanel` made twenty direct crash-logger calls and seven photo surfaces compressed uploads by importing `webImageOptimizer`, so the support bundle builder and every editor depended on storage modules they cannot render…
Changed:    `src/app/ports/diagnostics.ts`, `src/app/ports/imageOptimizer.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `getDiagnosticsPort` — *Every log read/write in the panel must go through the port; a direct crashLogger import would restore the UI→storage edge.*
- `src/components/AnimalEditorModal.tsx` must contain `getImageOptimizerPort` — *Photo compression is a capability, not a storage call: the editor must keep using the injectable optimiser.*

**Restoration Playbook if Overwritten:**
1. A storage-backed capability goes into an @app port with its storage binding in the port file; the component only imports the port.
2. Keep the module-level injectables (`get*Port` / `set*Port` / `reset*Port`) symmetric so tests can restore them in cleanup.
3. Regenerate the coupling ledger with `--write-ui-budget` only after `audit-layers.ts` shows a smaller set, and never raise it.

## 2026-11-28 — Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port
Why:        Four more screens still imported the crash logger directly: the developer console and the photo gallery for `logDiagnosticEvent`, the import hub for `emitAsyncErrorToast`, and the print preview for the dismiss/isMemory/log quartet.
Changed:    `src/app/ports/diagnostics.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/ImportExportHubScreen.tsx` must contain `getDiagnosticsPort` — *The import hub raises async-error toasts; it must do so through the port rather than importing the log store.*
- `src/components/PrintPreviewModal.tsx` must contain `getDiagnosticsPort` — *Print failures are logged and toasted through the port, which keeps the modal renderable in tests without the offline log store.*

**Restoration Playbook if Overwritten:**
1. Add the capability to the port first, then replace the call sites; never leave one component importing both the port and the storage module.
2. Keep `browserDiagnosticsPort` complete: a missing binding is a compile error, which is the intended failure mode.

## 2026-11-28 — Close the Component→Storage Coupling Ledger at Zero
Why:        The last 31 component→storage runtime edges still sat in the two hub screens and a handful of single-capability stragglers, so `scripts/ui-storage-coupling-budget.json` could never reach empty and the `/engine` extraction was blocked…
Changed:    `src/app/ports/storageProtection.ts`, `src/app/ports/localSyncChannels.ts`, `src/app/ports/offThreadWorkerClient.ts`, `src/app/ports/opfsStorage.ts`, `src/app/ports/deviceCapabilityDetector.ts`, `src/app/ports/backgroundFreezeCoordinator.ts`, `src/app/ports/pwaUpdateManager.ts`, `src/app/ports/storageProbes.ts`, `src/app/ports/photoHydration.ts`, `src/app/ports/weatherForecast.ts`, `src/app/ports/vetDocsFolder.ts`, `src/app/ports/feedTagOcr.ts`, `src/app/ports/pedigreeOcrScanner.ts`, `src/app/ports/passphraseCrypto.ts`, `src/app/ports/p2pLanChannel.ts`, `src/app/ports/webSqliteMaintenance.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/ui-storage-coupling-budget.json` must contain `[]` — *The ledger is a ratchet: an empty array is the finished state, and any new edge belongs in an @app port instead.*
- `src/components/DevelopmentScreen.tsx` must contain `../app/ports/` — *The developer console reads storage, OPFS, worker and PWA state through ports, so it renders in tests without the storage layer.*

**Restoration Playbook if Overwritten:**
1. Never import `src/storage/*` from `src/components/*` at runtime: add the capability to an `@app/ports` module and import that instead (type-only imports are already exempt).
2. Regenerate the ledger with `npx tsx scripts/audit-layers.ts --write-ui-budget` after a migration; an empty file is the goal, and `verify:layers` fails if the file is stale in either direction.

## 2026-11-28 — Mount the Memo, Wool, Mileage and Founder Species Panels
Why:        Four species workspaces that breeders open routinely — the memo pad, the wool harvest panel, the mileage/tax panel and the founder & heritability panel — carried zero executable statements, so their summaries and form transitions were only…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/hooks/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, because without them the suites could be deleted while the…*
- `src/components/__tests__/speciesPanels.render.test.tsx` must contain `Confirm Clear`, `Founder-Loss Ledger`, `Save Harvest` — *These three assertions are the only proof that the clear-notes gate, the tab switch and the harvest form actually render;…*

**Restoration Playbook if Overwritten:**
1. Mount panels against `buildFullPredefinedSampleSnapshot()` and a local `activeDataFrom()` helper rather than hand-building species data; the sample barn already exercises the populated branches.
2. When a summary block is gated on a non-empty collection, pass a minimal typed record (see the wool harvest fixture) instead of asserting on the hidden block.
3. Clear-notes flows need both states: the confirmation prompt after the first click and the executed save after the second.

## 2026-11-28 — Lazy-Load the Home Species Screen Off the Boot Bundle
Why:        Every workspace route was already code-split except the one every launch renders first: `HomeSpeciesScreen` was still a static import in the boot-locked shell, so its tables, cards and species summaries were parsed and compiled as part of…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/routes/home.tsx` must contain `HomeSpeciesScreen = lazyNamedRoute`, `() => import('../HomeSpeciesScreen')` — *A static home import puts the largest remaining screen back in the entry chunk; the home route keeps its lazy declaration in its own module (moved out of the boot shell by…*
  - Forbidden regression: `import { HomeSpeciesScreen } from '../HomeSpeciesScreen';`
- `src/App.tsx` must contain `RouteLoadingFallback label={ROUTE_LABELS.home}`, `ROUTE_VIEWS.home.render(routeContext)` — *The shell must keep the home mount and its own skeleton fallback; the screen itself belongs to src/components/routes/home.tsx, so a screen edit no longer re-pins the boot SHA.*
- `src/domain/improvementRegistry.ts` must contain `'src/App.tsx': '` — *The boot-entry lock only protects the shell while its checksum matches the file; a shell edit that forgets to regenerate this line fails the boot-lock test.*

**Restoration Playbook if Overwritten:**
1. Declare a view with `lazyNamedRoute` and render it inside `RouteErrorBoundary` + `Suspense`, never with a static import in `src/App.tsx`.
2. Any sanctioned edit to `src/main.tsx`, `src/App.tsx` or `index.html` must regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit.
3. Measure the entry chunk before and after (`ls -l dist/assets/index-*.js`); do not add per-view `codeSplitting.groups` entries, because grouping a screen module pulls its shared dependencies into a chunk cycle.

## 2026-11-28 — Prove the Framework Layers Stand Alone Before Any /engine Extraction
Why:        The /engine milestone had one unproven claim left: that `src/engine`, `src/features` and `src/utils` could travel to a standalone package unchanged.…
Changed:    `scripts/rehearse-engine-extraction.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/parentPickerAndMemory.test.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/plans/handoff-modularity-reusability.yaml`
Status:     active

**Automated Invariants Checked:**
- `scripts/rehearse-engine-extraction.ts` must contain `FORBIDDEN_LAYER_RE`, `collectForeignImports` — *The extraction rehearsal must name the reach-back check, or a framework test can quietly re-acquire a component dependency.*

**Restoration Playbook if Overwritten:**
1. Keep UI tests in `src/components/__tests__`; a test that renders or asserts on a component is a UI test no matter which pure helper it covers.
2. Run `npm run verify:extraction` after adding any file to `src/engine`, `src/features` or `src/utils`; it is the only gate that sees test-only imports inside the framework layers.

## 2026-11-28 — Mount the Health Reference and Settings Screens
Why:        The health reference library and the Settings & Sync screen were the two largest remaining modules with zero executable statements (~1,500 lines between them), even though settings is the screen every breeder visits at least once and the…
Changed:    `vitest.config.ts`, `src/components/__tests__/healthAndSettingsPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/engine/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the two suites could be deleted while the global gate…*
- `src/components/__tests__/healthAndSettingsPanels.render.test.tsx` must contain `All Species (16)`, `Workspace / Farm / Rabbitry Name`, `openAddSpeciesOnMount: true` — *These assertions are the only proof that the guide filter widens, the identity field writes through and the add-species handoff is consumed;…*

**Restoration Playbook if Overwritten:**
1. Settings renders every section collapsed except the top panel, so expand a section through its jump button before querying the fields inside it.
2. The health panel filter tabs are labelled with their counts (`Rabbit & General (4)`), so assert the widened filter by comparing `Open Guide` counts rather than by a fixed number.
3. A whole-panel toggle (Preferred Wiki Sources) carries its state in the button text (`Manage` / `Hide`); assert the flip instead of hunting a separate control.

## 2026-11-28 — Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph
Why:        The 688,280-byte `sql-wasm.wasm` build sat on every cold start: `webSqliteAdapter.ts` imported `sql.js` and `sql-wasm.wasm?url` at module scope, so rolldown put the 58 KB `vendor-sql` chunk in the modulepreload graph and the WASM download…
Changed:    `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/webSqliteAdapter.ts` must contain `import('sql.js')`, `import('sql.js/dist/sql-wasm.wasm?url')`, `createSqlJsStatic()` — *A static import of sql.js or its WASM URL puts the 58 KB vendor-sql chunk back in the modulepreload graph and starts the WASM download with the boot shell;…*
  - Forbidden regression: `import initSqlJs from 'sql.js';`, `import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';`

**Restoration Playbook if Overwritten:**
1. Load `sql.js` and `sql-wasm.wasm?url` with `import()` inside the adapter, never at module scope, and keep the memoized promises so repeated `initialize()`/`inspectRawSqliteBytes()` calls reuse one compile.
2. Keep the `Promise.all([sqlPromise, storeReadPromise])` shape: the WASM compile and the IndexedDB read must stay concurrent so laziness does not add a serial round trip.
3. Measure with `dist/index.html` modulepreload entries and `performance.getEntriesByType('paint')` on a production build; the WASM request must land after first-contentful-paint.
4. If the SQLite boot ever has to leave startup entirely, defer the data render behind a skeleton or an explicit idle/demand trigger — not the boot call: a first-paint gate resolves within ~30 ms of FCP and only adds latency (measured above).

## 2026-11-28 — Mount the Reports, Journal and Bench Screens
Why:        Three daily-use workspaces — the printable reports catalog, the personal barn journal and the fast sequential entry bench — still had zero executable statements, so their species switching, filter selects and cage-walk queue were only ever…
Changed:    `vitest.config.ts`, `src/components/__tests__/reportsJournalBench.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still…*
- `src/components/__tests__/reportsJournalBench.render.test.tsx` must contain `Goat Only`, `onCommitEntry`, `5★ Only` — *These three assertions are the only proof that the catalog really switches species, the bench writes through its commit callback and the journal filters actually run.*

**Restoration Playbook if Overwritten:**
1. The reports category filter is a labelled `<select>`; the header line (`Rabbit Only · N reports · Unit: …`) is split across spans, so assert it against `document.body.textContent`.
2. The bench disables both save buttons until a draft exists, so a commit test must type a weight into the `Weight Check (…)` field first.
3. Journal rating is a select (`5★ Only`), but colour categories are toggle buttons; query them by their pressed state rather than by role alone.

## 2026-11-28 — Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner
Why:        The animal photo gallery, the first-run home screen and the cross-species migration modal were the last three component modules at zero executable statements, and the offline pedigree scanner was at 2% because nothing exercised its file…
Changed:    `vitest.config.ts`, `src/components/__tests__/photoHomeMigration.render.test.tsx`, `src/storage/__tests__/pedigreeOcrGuards.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still…*
- `src/storage/__tests__/pedigreeOcrGuards.test.ts` must contain `SVG vector files are blocked for security`, `pdf_unsupported`, `manual_empty` — *The SVG refusal is a security guard and the manual-page fallback is the recovery path for an unreadable PDF; losing either assertion leaves both unverified.*
- `src/components/__tests__/photoHomeMigration.render.test.tsx` must contain `Remove`, `Save Farm Name`, `Confirm Cross-Species Migration` — *These assert the delete confirmation gate, the first-run barn naming write and the migration review step, which are the three irreversible-looking actions in the batch.*

**Restoration Playbook if Overwritten:**
1. The gallery delete is a two-step inline control: the trash button arms it and a `Remove` button performs the delete.
2. The OCR guards need no engine: an SVG File is rejected before any decode, and a `%PDF-1.4` header with junk bytes returns `pdf_unsupported` with one `manual_empty` page.
3. Do not try to cover raster OCR in jsdom; it needs canvas/ImageBitmap and a Tesseract worker, so it stays a browser-only path.

## 2026-11-28 — Cover the Weather Client and the LAN WebRTC Transport
Why:        The opt-in weather client sat at 6% and the generic LAN WebRTC transport at 14%: both are the kind of code that only runs when a breeder is offline or pairing two devices on the same Wi-Fi, which is exactly when a silent regression is…
Changed:    `vitest.config.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still…*
- `src/storage/__tests__/weatherForecast.test.ts` must contain `Manual App Offline Mode`, `Location lookup failed (HTTP 503)`, `pedigree.weatherForecast.cache.v1` — *The manual-offline branch, the HTTP failure branch and the real cache key are the three places where a silent change would quietly break offline behaviour for users.*
- `src/engine/storage/__tests__/lanWebRtcTransport.test.ts` must contain `FakePeerConnection`, `engine-lan-chunk-v1`, `LAN DataChannel is not open yet` — *The handshake, the chunk framing and the not-open guard are the transport contract; without them the tests would only prove the module imports.*

**Restoration Playbook if Overwritten:**
1. Stub `fetch` with a `{ ok, status, json }` object; do not use a real Response, because the client only reads those three members.
2. The connectivity snapshot is module state: flip `navigator.onLine` for device-offline and `setManualOfflineMode` for the manual override, and reset both in `afterEach`.
3. The WebRTC tests never open a socket: a fake peer connection whose `iceGatheringState` is `complete` resolves the gather wait immediately, and `iceGatherTimeoutMs: 5` exercises the timeout path.

## 2026-11-28 — Protect Live Hosting From Any Dev Copy, Not Just This One
Why:        The hosting rules named one repository and one branch, so an agent working in a different dev copy could read them as “not about this tree” and delete `deploy-pages.yml`, retarget the Pages workflow or push to `release` — all of which are…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `Live hosting is off-limits unless the request says otherwise`, `Hosting plumbing is live infrastructure`, `An explicit request is required`, `a failing live-side check is reported, not fixed` — *This is the only place the rule is stated in full; without the explicit-request clause an agent working in a dev copy treats the live deploy path as scaffolding and deletes or…*
- `GEMINI.md` must contain `## Live Hosting: Never Without A Request`, `not permission to clean up the live path` — *GEMINI.md is loaded alongside AGENTS.md on every task, so the short form must stay to catch agents that only read the handoff rules.*
- `CLAUDE.md` must contain `Live Hosting Off-Limits` — *The one-line non-negotiables are what inline editors load; dropping this bullet silently narrows the rule back to the long files they never read.*

**Restoration Playbook if Overwritten:**
1. Keep the rule repo-agnostic: name `release` only as the current example of a live branch, never as the whole rule, because the live copy can be another repository, branch or dev server.
2. Never phrase this so a live check can be “fixed” by editing the workflow, deleting `deploy-pages.yml` or changing the Pages source; the instruction is to report the setting mismatch instead.
3. If a repository genuinely has no live deployment, that is a fact to report — it is not a licence to delete the deploy plumbing.

## 2026-11-28 — Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”
Why:        A browser-level network failure surfaced in the weather drawer as the raw `TypeError: Failed to fetch` for both Refresh and the city lookup, which reads like a bug in the app rather than a dropped connection.
Changed:    `src/storage/weatherForecast.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/weatherForecast.ts` must contain `describeWeatherRequestFailure`, `Could not reach Open-Meteo — check your internet connection and try again.` — *Both catch blocks must keep routing through the helper; a direct `err.message` return would bring back the raw browser string the fix exists to remove.*
- `src/storage/__tests__/weatherForecast.test.ts` must contain `CONNECTION_MESSAGE`, `new TypeError('Failed to fetch')` — *The tests pin the user-visible copy and the exact browser error shape that triggered the fix, so a message change is a deliberate test edit.*

**Restoration Playbook if Overwritten:**
1. Chrome rejects with `TypeError`, Firefox with `TypeError('NetworkError when attempting to fetch resource.')`, Safari with `TypeError('Load failed')` — the helper matches all three.
2. Never let the connection message replace the timeout message: an `AbortError` means the request started, so the 6s timeout copy is the accurate one.
3. Assert the cache timestamp is unchanged after a failed refresh; that is what keeps the offline strip truthful.

## 2026-11-28 — Render the Weather Drawer's Failed Refresh
Why:        IMP-166 fixed the copy in the storage layer and pinned it there, but nothing checked that the drawer actually renders that message or that the cached days survive the failure — a component change could have dropped either promise while the…
Changed:    `src/components/__tests__/weatherDrawer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/__tests__/weatherDrawer.render.test.tsx` must contain `Could not reach Open-Meteo — check your internet connection and try again.`, `new TypeError('Failed to fetch')`, `name: 'Refresh'` — *The mount test, the failing-refresh test and the exact Refresh control are the three things that make this a drawer test rather than a copy of the storage test.*

**Restoration Playbook if Overwritten:**
1. Seed `pedigree.weatherForecast.cache.v1` with a `fetchedAtIso` of now; that keeps the mount effect from fetching and makes the rendered days deterministic.
2. Scope day assertions to the strip line (`Clear Sky · 0%`) — the selected-day details also print the label, so a bare label query matches twice.
3. Build settings from `buildFullPredefinedSampleSnapshot().settings` and override only `weatherForecast`; BarnSettings has too many required fields to hand-write.

## 2026-11-28 — Move the Print-Stage Presenters Into the Document-Export Feature
Why:        The coupling milestone had one presenter extraction left unbuilt: `PrintPreviewModal` (2,228 lines) carried the pure print-document composition rules itself, so any other printable surface had to import a React component to reuse them.
Changed:    `src/features/document-export/printStagePresenters.ts`, `src/features/document-export/index.ts`, `src/utils/webFileActions.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/PrintPreviewModal.tsx` must contain `@features/document-export` — *The modal must keep consuming the feature presenters instead of re-inlining its own copy of the CSS scoping and sanitising rules.*
- `src/features/document-export/printStagePresenters.ts` must contain `export function clampPreviewZoom`, `sanitizePrintStageHtml` — *The presenters are the shared contract for printable surfaces; losing either symbol sends the UI back to a component-local copy.*

**Restoration Playbook if Overwritten:**
1. Keep DOM-touching helpers out of `@features/*`: a capability probe like `canShareHtmlDocument` belongs in `src/utils/webFileActions.ts`, and user-facing error copy stays with the modal.
2. Run `npm run verify:extraction` after touching `src/features` or `src/utils`: it compiles them against the ES2018 lib, which is stricter than the app tsconfig that allowed `trimStart`.

## 2026-11-28 — Cover the Barn Scheduler Gantt Timeline
Why:        The drag-and-drop Gantt timeline sat at zero coverage: it is the only place a breeder nudges chore dates, applies smart escalations and reconciles a LAN outbox, and a regression there would look like chores silently moving or vanishing.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/domain/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the Gantt suite could be deleted while the global gate…*
- `src/components/__tests__/schedulerGantt.render.test.tsx` must contain `role="button"`, `Apply 1 Smart Escalation`, `getByLabelText('Paste peer delta JSON')` — *The bar role, the escalation banner button and the manual-delta input are the three interactive surfaces this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. Gantt bars are `role="button"` divs labelled `Title (start to due)`; find one by its due date rather than by title, which is formatted from animals and breedings.
2. Escalation needs a priority bump, so clone a sample chore to `category: 'Nestbox'`, `priority: 'Low'` and a due date five days back — an already-High chore is overdue but not escalated.
3. jsdom has no `RTCPeerConnection`, so `supportsLanWebRtcP2p()` is false: assert the fallback copy and the disabled Generate button instead of a handshake.

## 2026-11-28 — Add a Pure Reminder Schedule Builder for On-Device Delivery
Why:        The app has no reminder implementation at all, and the first platform-ingress milestone needs the scheduling rules to exist before any delivery channel (service worker or WorkerManager) can transport them.
Changed:    `src/features/reminders/reminderSchedule.ts`, `src/features/reminders/index.ts`, `src/features/reminders/__tests__/reminderSchedule.test.ts`, `docs/plans/handoff-platform-ingress.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/features/reminders/reminderSchedule.ts` must contain `export function buildReminderSchedule`, `addReminderDaysIso` — *Every delivery channel transports this one pure schedule; if it grows a React hook or a storage import it can no longer run in a worker or a native bridge.*

**Restoration Playbook if Overwritten:**
1. Keep biological rules out of `@features/reminders`: the caller passes species-adjusted offset days and titles, so the builder holds no gestation or species table.
2. Calendar math stays `Date.UTC`-based like the rest of the repo; never add millisecond arithmetic or a local-time parse.

## 2026-11-28 — Cover Gantt Drag, Resize and Keyboard Rescheduling
Why:        IMP-169 covered the Gantt grid but left its pointer path untested: dragging a bar, resizing its start edge and arrow-key nudging are the gestures that actually write new chore dates, and a sign error there would move work silently.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the pointer-coverage tests could be deleted while the…*
- `src/components/__tests__/schedulerGantt.render.test.tsx` must contain `COLUMN_PX`, `pointerCancel`, `getByRole('separator')` — *The pixel-to-column constant, the cancel branch and the resize separator are the three pieces that make the drag tests exercise real commit logic instead of a click.*

**Restoration Playbook if Overwritten:**
1. jsdom reports `clientWidth` as 0, so the component falls back to a 560px track; with the default 21-day window one column is 560/21 ≈ 26.7px and a two-column drag is +2 days.
2. Fire `pointermove` and `pointerup` on `window` (the effect binds there), and wait for the bar to report `aria-pressed="true"` before moving, or the listener is not attached yet.
3. Starting a drag from the separator selects the owning bar, not the separator: assert selection on the bar.

## 2026-11-28 — Cover the Gantt LAN Handshake Wiring
Why:        The Gantt drawer mounts the whole LAN pairing UI — offer code, answer code, connect, push outbox, shared folder — but every one of those handlers was unreachable in tests because jsdom has no WebRTC, so a mis-wired argument would have…
Changed:    `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/__tests__/schedulerGanttLan.render.test.tsx` must contain `vi.mock('../../app/ports/p2pLanChannel'`, `Paste host Offer code`, `Push Outbox to Peer` — *The port mock, the offer-code input and the connected-only push control are what make this a wiring test of the drawer rather than of the transport.*
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/engine/**'` — *The floors did not move in this change, so the entry only guards that the per-area thresholds still exist.*

**Restoration Playbook if Overwritten:**
1. Use `vi.hoisted` for the controller stub and keep mutable capture (the options handed to `createLanP2pSession`) inside that hoisted object — referencing the hoisted object from its own initializer is a TDZ error.
2. Drive the connected state by calling the captured `onStateChange('connected')` inside `act`, then the Push Outbox button appears.
3. The component closes the session on unmount, so assert `close` after `unmount()` rather than after a click.

## 2026-11-28 — Add the Web Reminder Delivery Port and Persisted Opt-In
Why:        The schedule builder needs a channel: an opt-in that survives reloads, a permission handshake that never nags, and delivery that cannot double-fire when a tab is reopened — with the layering rule that `src/storage` may not import…
Changed:    `src/storage/reminderScheduler.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/app/ports/reminders.tsx`, `src/app/ports/__tests__/remindersPort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/reminderScheduler.ts` must contain `deliverDueReminders`, `pedigree.reminders.v1` — *Delivery must stay a single, watermark-guarded path: a second notifier or an uncapped key ring either double-fires or grows storage without bound.*
- `src/app/ports/reminders.tsx` must contain `buildReminderSchedule`, `deliverDueReminders` — *The app layer is the only place allowed to import both halves; losing either import means the schedule and its channel drifted apart.*

**Restoration Playbook if Overwritten:**
1. Do not move delivery into `@features/reminders` and do not import `@features` from `src/storage`: the app port is the permitted composition point.
2. Keep the tag equal to the reminder key — it is what makes a re-open replace, not duplicate, the same notification.

## 2026-11-28 — Cover the Crash Logger Config, Toasts and Retention
Why:        The crash logger only got exercised incidentally, yet it decides what survives a dying tab: which messages are kept, how long, what a breeder sees as a toast, and whether the next boot reports an unclean exit.
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `statements:`, `branches:` — *The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the crash-logger…*
- `src/storage/__tests__/crashLogger.test.ts` must contain `import 'fake-indexeddb/auto'`, `writeEmergencySessionTraceSync`, `QuotaExceededError` — *The IDB shim, the synchronous trace write and the quota reclassification are the three behaviours that only exist because a crash destroys the normal async path.*

**Restoration Playbook if Overwritten:**
1. Import `fake-indexeddb/auto` first: `listDiagnosticLogs`, pruning and clearing all open the verbose store, and without the shim the IDB branches silently fall back to the ring buffer.
2. `isMemoryLikeError` only classifies strings and `Error` instances — a plain object stringifies to "[object Object]", so pass a real `RangeError`.
3. The config storage key is private; seed it with `updateDiagnosticConfig(...)` and then find the `diagnostic`-named key instead of hard-coding it.

## 2026-11-28 — Carry Reminders and Shared Files Across the Android Boundary
Why:        The web half of reminders and file ingress only matters if the shell can actually act on it: a phone must wake up for a reminder with the app closed, and a .json backup shared from another app must reach the app instead of being ignored.
Changed:    `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderNotifications.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderWorker.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/build.gradle.kts`, `scripts/verify-android.ts`, `src/native/pedigreeBridge.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt` must contain `SCHEDULE_REMINDERS`, `enqueueUniqueWork` — *Unique work per reminder key is what keeps a re-sent schedule from stacking duplicate wake-ups; a plain enqueue would fire the same chore twice.*
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt` must contain `OPEN_EXTERNAL_FILE`, `MAX_PAYLOAD_BYTES` — *The envelope type is the contract with the incoming-file port, and the size cap is what stops a shared multi-gigabyte file from being base64-ed into the bridge.*
- `src/native/pedigreeBridge.ts` must contain `onIncomingFile`, `scheduleNativeReminders` — *Both halves of the new boundary live on the singleton bridge; losing either leaves the Kotlin side talking to nobody.*
- `src/app/ports/incomingFile.tsx` must contain `readBytes`, `nativeIncomingFilePort` — *The port must keep decode logic out of components: file bytes arrive already parsed, once, through the injectable port.*

**Restoration Playbook if Overwritten:**
1. Keep reminder biology out of Kotlin: the shell receives absolute fire instants, never lead-day rules.
2. POST_NOTIFICATIONS is the only permission the wrapper may add; verify:android fails on anything else, deliberately.
3. If incoming files ever need to exceed the 4 MiB base64 cap, add a same-origin staging route in PedigreeAssetPathHandler rather than raising the cap.

## 2026-11-28 — Cover the Crash Logger Boot Wiring and Memory Sampler
Why:        IMP-174 covered everything the crash logger does once an entry exists, but the one call that starts it — `installGlobalCrashHandlers()` in `src/main.tsx` — and the heap sampler it schedules were never executed in CI, so a broken listener…
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `statements:`, `branches:` — *The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the boot-wiring…*
- `src/storage/__tests__/crashLoggerGlobals.test.ts` must contain `installGlobalCrashHandlers`, `'unhandledrejection'`, `pedigree_session_heartbeat_v1` — *The install call, the rejection listener and the heartbeat key are the three pieces that prove this suite exercises the boot path rather than the helpers alongside it.*

**Restoration Playbook if Overwritten:**
1. `handlersInstalled` is module state, so the install can only happen once per module instance: keep these tests in their own file (each file gets a fresh registry) and call `installGlobalCrashHandlers()` from `beforeEach` — every call after the first is the early return being asserted.
2. Spy on `console.error`/`console.warn` before the first install: the logger binds the originals at install time, so a later spy is never called and the captured output lands in the test report.
3. jsdom reports no `performance.memory` and no `navigator.storage`, so stub both with `Object.defineProperty`. The quiet verbose snapshot is throttled to five minutes, so advance `Date.now` between tests or only the first quiet sample is recorded.
4. Clear the intervals with `markCleanSessionExit()` after the file; the heartbeat and memory watchdogs are real `setInterval` handles otherwise.

## 2026-11-28 — Folder READMEs Are Gated, Starting With `src/utils`
Why:        The layer READMEs are the map a reuser reads before extracting anything, and nothing kept them honest: `src/utils` had no README at all, a README could silently omit a module or cite a file that had been moved, and the reminders barrel…
Changed:    `src/utils/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `src/features/reminders/index.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-readmes.ts` must contain `never named`, `exists in no folder`, `TEST_FILE`, `ELISION` — *Both failure modes and the two leniencies are the whole gate: dropping any of them lets a README silently lose a module or cite a moved file.*
- `package.json` must contain `"verify:readmes": "tsx scripts/verify-readmes.ts"`, `npm run verify:readmes` — *A gate without an npm entry point is not run by anyone, and it must stay chained into the umbrella `verify` command.*
- `.github/workflows/ci.yml` must contain `npm run verify:readmes` — *CI must run the README gate too, or the local umbrella is the only place that notices README drift.*
- `src/utils/README.md` must contain `webFileActions.ts`, `webPdfActions.ts`, `swap boundary`, `utils: ['engine']` — *The import rule and the two swap files are the facts a reuser cannot infer from the code, which is why the README exists at all.*
- `src/features/reminders/index.ts` must contain `Delivery belongs`, `IMP-170` — *The header must keep scheduling and delivery apart and point at the entry that records the split; a barrel that claims delivery is a trap for the next person wiring a channel.*

**Restoration Playbook if Overwritten:**
1. Numbered elisions need the same prefix on both sides (`part-01.ts` … `part-05.ts`); a mismatched prefix is not expanded, and the modules it hid then fail as `never named`.
2. Citations of `*.test.ts(x)` are exempt by design: folder READMEs point at tests that live in another layer (the features and registry READMEs both do).
3. The gate only checks folders that already ship a README; requiring a README for every layer is the wider follow-up recorded as IMP-178.
4. If a README fails as never naming a module, add the module name to the README — never exempt the file in the gate.

## 2026-11-28 — Every Layer Ships a README
Why:        IMP-177 only checked folders that already shipped a README, so `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native` — the half of the tree a contributor actually edits — had no map at all, and a citation could be…
Changed:    `src/domain/README.md`, `src/app/README.md`, `src/components/README.md`, `src/hooks/README.md`, `src/native/README.md`, `src/hooks/workspaceStore/README.md`, `src/storage/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-readmes.ts` must contain `every layer documents the modules it owns`, `'docs',`, `is a layer with no README.md` — *The per-layer requirement and the source-only owned set are the two things that stop the covered half of the tree shrinking back to a handful of folders.*
- `src/domain/README.md` must contain `models.ts`, `upgradeGate.ts`, `improvements/README.md` — *The purchase record, the release gate and the registry pointer are the pieces a reuser needs first; losing them makes the domain map useless.*
- `src/app/README.md` must contain `pedigreeAppWiring.ts`, `ports/` — *The wiring module and the ports boundary are the whole point of the app layer; without them the README would not describe a composition root.*
- `src/components/README.md` must contain `HerdScreen.tsx`, `ui-storage-coupling-budget.json` — *The screen catalog and the UI coupling budget are what keep components presentational instead of quietly reaching into storage.*
- `src/hooks/README.md` must contain `useWorkspaceStore.ts`, `workspaceStore/README.md` — *The hook is the only public surface and the slices have their own README; a reader must be sent to both.*
- `src/native/README.md` must contain `pedigreeBridge.ts`, `Correlated replies` — *The bridge module and the request/reply correlation rule are the contract the wrappers implement.*

**Restoration Playbook if Overwritten:**
1. The layer list is derived from the directories in `src/`, so a new layer is covered the moment it exists — no list to update.
2. Each catalog line mirrors the module's `PART 1 — FOR HUMANS` header, so `verify:dual-audience` and a reader see the same sentence.
3. If a layer README fails as never naming a module, add the module to the catalog; never add the folder to an exemption.

## 2026-11-28 — Honour ?route= Deep Links and Ship Matching App Shortcuts
Why:        QR codes, app shortcuts and share targets all emit a ?route= deep link, but the app parsed it and then landed on the pinned species anyway — so every outward link silently went to the wrong screen.
Changed:    `src/domain/deepLinkRoutes.ts`, `src/domain/__tests__/deepLinkRoutes.test.ts`, `src/hooks/useWorkspaceStore.ts`, `vite.config.ts`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/src/main/res/xml/shortcuts.xml`, `android-wrapper/app/src/main/res/values/strings.xml`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/deepLinkRoutes.ts` must contain `DEEP_LINKABLE_ROUTE_NAMES`, `resolveDeepLinkableRouteName` — *One allowlist, one guard: a second list in the shell or in the manifest is how the two drift apart and a shortcut starts opening a screen that no longer exists.*
- `src/hooks/workspaceStore/useStartupHydration.ts` must contain `resolveDeepLinkableRouteName` — *If the boot branch stops consulting the guard, ?route= silently falls back to the pinned landing screen again — the exact bug this entry fixes.*
- `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt` must contain `ACTION_OPEN_ROUTE`, `DEEP_LINKABLE_ROUTES` — *The shell must validate before it forwards: an unchecked route string reaches the WebView as a query the app may not understand.*

**Restoration Playbook if Overwritten:**
1. Keep the Kotlin DEEP_LINKABLE_ROUTES set in step with the TypeScript list; both carry a comment saying so.
2. Adding a route here means it must render with nothing preselected. Animal/cage/chore screens belong in the id-parameter branch, not this list.

## 2026-11-28 — Cover the Import & Export Hub Backup and Restore Paths
Why:        The hub is where a breeder gets their barn out of the app and back in again, yet only the CSV exporter had ever executed: the JSON and ZIP downloads, the raw SQLite export, the encryption guard and the restore preview/confirm path were all…
Changed:    `vitest.config.ts`, `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.*
- `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` must contain `downloadTextChunks`, `inspectBackupArchiveOffThread`, `Confirm & Merge Into Workspace` — *The chunk downloader, the inspection worker and the confirm control are the three seams that make this a test of the hub contract rather than of the download or restore…*

**Restoration Playbook if Overwritten:**
1. The hub renders one hidden file input per import route; the merge input is the first, the replace input the second. Fire `change` with a `File` built from real bytes so the handler reaches `readBlobAsText`.
2. Mock `offThreadWorkerClient` through `importOriginal` and override only the ZIP builders and `inspectBackupArchiveOffThread`: the nested importer and vault panels import the rest of that module and break on a partial mock.
3. jsdom reports a low-memory device, so a complete-archive click first shows the caution alert — click `Try .ZIP Export Anyway` before asserting the temp-OPFS download.
4. This repo has no jest-dom matchers: assert `(await screen.findByRole("status")).textContent` rather than `toHaveTextContent`.

## 2026-11-28 — Say Which Plan a Chat Is Actually Working On
Why:        Several chats share one repo and one docs/plans directory. A PENDING list that cannot tell "nobody is on this" from "someone is mid-flight" makes it impossible to know which handoff is safe to pick up.
Changed:    `GEMINI.md`, `prompts/master_system_prompt.md`, `scripts/verify-plans.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-plans.ts` must contain `HELD_BY`, `held_by` — *The hold marker is only worth trusting if a malformed one fails a gate; otherwise a typo silently returns a claimed plan to PENDING.*
- `GEMINI.md` must contain `PLANS:`, `held_by:` — *The status block is generated from this rule, not from memory: losing the HELD bullet loses the subsection on every future turn.*

**Restoration Playbook if Overwritten:**
1. Keep the HELD line conditional — printing an empty HELD: on every turn defeats its purpose.
2. A finished plan is deleted, not marked: a hold on a file with no open steps is a gate failure.

## 2026-11-28 — Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts
Why:        The species hub is the screen a breeder opens every morning, and the parts that were never executed are the parts they touch first: reordering the module cards, switching the chore list to the scheduler, and marking a palpation or a birth…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'`, `'src/storage/**'` — *The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.*
- `src/components/__tests__/speciesDashboardHub.render.test.tsx` must contain `Chore view mode`, `Record `, `reorderSpeciesHubBlocks` — *The view-mode trap (no list filter while the scheduler is shown), the birth tray control and the drag reorder callback are the three seams that make this a test of the hub…*

**Restoration Playbook if Overwritten:**
1. The Gantt child is mocked at `../BarnSchedulerGantt`: the boundary under test is the lazy/Suspense wrapper handing it the hub task list, and the scheduler has its own suites.
2. jsdom has no layout engine, so `Element.prototype.scrollIntoView` is stubbed once for the calendar-highlight test instead of wrapping it in a cast.
3. The feed block heading is `Feed Inventory & Lot Ledger (n)` while its reorder group says `Feed & Lot Ledger` — address the section by the heading and the arrows by the group label.
4. Two `Add Testing Data` buttons exist on an empty hub (the ready card and the settings section); take the first rather than assuming a unique name.

## 2026-11-28 — Cover the Pedigree Explorer Depth, Zoom and Parent Assignment
Why:        The pedigree chart is the record breeders use to prove lineage, and the controls that build it had never been executed: the depth switcher, the zoom frame, the drill-down trail and the dialog that fills a missing parent.…
Changed:    `vitest.config.ts`, `src/components/__tests__/pedigreeExplorer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The floors this entry earned are now pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the pedigree suite…*
- `src/components/__tests__/pedigreeExplorer.render.test.tsx` must contain `Assign Parent`, `Expand generation 4 plus ancestors`, `Zoom in pedigree` — *The parent dialog, the lazy branch boundary and the zoom contract are the three seams that make this a test of the explorer rather than another mount smoke test.*

**Restoration Playbook if Overwritten:**
1. The herd is a hand-built chain so every slot is predictable; the subject must carry both `sireId` and `damId` or the chart renders only the root card and every slot turns into a Link button at generation 1.
2. Gen-3 ancestors come from the depth-3 neighbourhood probe: with `onLoadPedigreeNeighborhood` supplied, the map is walked breadth-first to depth 3, so only a slot that has a real animal produces a branch toggle that can fetch.
3. `FounderAndHeritabilityPanel` is mocked at its lazy boundary; it has its own suite and its tables would double every name in the document.
4. jsdom reports a zero-width viewport, so Fit clamps to the 240px minimum and the label lands on 22% for the 3-generation canvas.

## 2026-11-28 — Leave the Standalone Engine Package Unbuilt Until a Project Needs It
Why:        The next project does not need the framework gutted out of this repo, so packaging it now would buy ceremony without a consumer — while the readiness work that makes extraction cheap later is already done and gated.
Changed:    `ROADMAP.md`, `scripts/rehearse-engine-extraction.ts`, `scripts/verify-layers.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `ROADMAP.md` must contain `Deferred by owner` — *The decision has to be readable where the next planner looks, otherwise the deferral gets re-litigated as an unfinished TODO.*
- `scripts/rehearse-engine-extraction.ts` must contain `verify` — *The deferral keeps its value only while the isolation gate keeps running; removing that gate would make the extraction estimate a guess again.*

**Restoration Playbook if Overwritten:**
1. Un-defer by creating the package against the gated tree, not by relaxing a layer rule to make the move fit.
2. If the gate is ever deleted, expect extraction to surface reach-backs that were previously impossible to introduce.

## 2026-11-28 — Pin A One-Line Chat Status In AGENTS.md
Why:        The owner tracks this work from the chat title on a phone, where a long, stale or missing title means re-reading a whole reply to learn what is happening.…
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `## 7. Chat Title Status Line (Required)`, `STATUS: <state of the work now>`, `One line, ≤ 45 characters in total` — *Without the heading, the length cap and the topic-then-plan shape, the line degrades back to long, stale, unlabelled prose that cannot be pasted into a chat title.*

**Restoration Playbook if Overwritten:**
1. The line belongs after `ALIGNED` and the `GEMINI.md` pending status, not before them: those two are asserted by the master prompt and by existing tests, while this line is a presentation convention.
2. The 45-character cap is a phone-width budget for the topic part, not a style preference — a longer line is truncated in the chat title on the owner’s device and loses the part that says what is happening. IMP-320 keeps the fixed plan parenthetical outside that budget.
3. Rewriting on movement is the point: a line left unchanged after the work moved is worse than no line, because it reports a finished step as current.

## 2026-11-28 — Close Every Reply With The Next Owner Action
Why:        A reply that ends on a summary leaves the owner to work out whether anything is waiting on them — a token to add, a run to check, a decision to make — and the honest answer was usually buried in the middle of the prose or missing entirely.
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `## 8. Turn-End Handoff Line (Required)`, `Need from you: <one concrete action, decision or answer>`, `Need from you: nothing.` — *The heading and both literal forms are the whole rule; without the `nothing.` case, models pad a finished job with invented asks, and without the concrete form they revert to "let…*

**Restoration Playbook if Overwritten:**
1. Three separate lines, three separate jobs — `STATUS:` (now), `PENDING:`/`HELD:` (plan state), `Need from you:` (next owner action). Collapsing them is how the next-action line disappears again.
2. `Need from you: nothing.` is a valid, expected ending; a rule that only allows asks produces busywork on finished tasks.
3. State the blocking item first: a list of options at the end of a long reply is read as optional, and the real blocker gets skipped.

## 2026-11-28 — Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log
Why:        The herd list is the screen a breeder works in every day: the search box decides which animal is found, the bulk bar decides which records are archived or deleted, and the cage-side form is the only place a weight or a medication…
Changed:    `vitest.config.ts`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the herd suite still has…*
- `src/components/__tests__/herdRegistry.render.test.tsx` must contain `Select All Shown`, `Confirm Delete (4)`, `Save Entry`, `Withdrawal (2)` — *The select-all path, the two-step delete, the care-log submit and the withdrawal filter are the four contracts this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. The care-log form is only on the animal page, so the tests render with selectedAnimalId set and the herdById map carrying that id; without the map entry the list view renders instead.
2. The weight assertion derives its expected grams through resolveSpeciesWeightUnit so a species-level unit override does not silently change the expectation; the input label carries the short unit.
3. Number inputs declare min and max (withdrawal 365, FAMACHA 5), and jsdom blocks an out-of-range submit before the handler runs, so clamp behaviour is asserted through valid values rather than values the browser refuses to submit.
4. Row order is read from the row buttons in document order; the log delete button is picked by index, so the fixture log array is the source of truth for which id is expected.

## 2026-11-28 — Exempt the Identity the Repository Declares for Itself From the PII Scan
Why:        The hygiene and preflight checks require every human name, email and personal handle to be scrubbed, but the repository has to author its own commits as somebody: a future audit following `core-hygiene.md` Track B literally would redact…
Changed:    `package.json`, `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `"author": "` — *The exemption resolves the maintainer from this field, so dropping it would leave the checks exempting nobody while every prompt still claimed to exempt someone.*
- `prompts/preflight/uni/run/core-hygiene.md` must contain `Declared Maintainer Identity (Exempt)`, ``author` field in `package.json``, `Attribution is not a PII finding` — *Track B keeps its shape only if all three survive: the heading that marks item 0, the field it resolves the identity from, and the line that forbids rewriting authorship.…*

**Restoration Playbook if Overwritten:**
1. The identity lives in `package.json` `author` and nowhere else. The prompts and preflight steps reference the field, so a change of maintainer is one metadata edit, never a prompt rewrite.
2. Never restore a literal name into the prompt: it is reused across repositories, and a hardcoded maintainer would exempt the wrong person while looking correct here.
3. Never satisfy a PII finding by editing commit authorship or the local git config — the exemption exists precisely so attribution survives an audit.
4. The carve-out is repeated in three preflight files because each one is read on its own; if the exemption wording changes, update `core-hygiene.md` and all three together.

## 2026-11-28 — Scan for Real Addresses and Contributor Identity, Not Just Names
Why:        Every check that guarded identity said only "personal legal names", so a street line, PO box, hometown, county or postal code — the owner's or a contributor's — could be committed without any check calling it PII, even though a real…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/run/core-hygiene.md` must contain `real city/state`, `every contributor`, `never exempt` — *The address rule is the whole change: a real city/state pair has to be a finding on its own, it has to name contributors as well as the owner, and it has to stay outside the…*

**Restoration Playbook if Overwritten:**
1. A real city/state pair is a finding with no street address beside it — do not reintroduce the assumption that an address needs a street number to identify someone.
2. The synthetic forms are the escape hatch: `123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`. Replacing a real address with a different real one is not a fix.
3. Never widen the declared-identity exemption to cover an address: attribution is the author name and its noreply email, nothing else.
4. The preamble exists twice (`pf-launcher-uni.md` and its clean template) because `preflight:lint` compares them; edit both or the reset path silently reverts the rule.

## 2026-11-28 — One Hygiene List, With Preflight Pointing at It
Why:        The hygiene rules were copied into four separate prompts, so one policy change took four passes across five files and every pass could miss a copy — and a preflight step read on its own never saw a rule that had been added to…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/run/core-hygiene.md` must contain `This list is the only copy`, `Local Paths & Machine Names`, `real city/state` — *The prompt has to claim sole ownership of the list and keep both halves that preflight used to duplicate: the address rule and the local-path rule.*
- `prompts/preflight/uni/run/audit.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The audit is where hygiene is grepped, so it must send the reader to the list; the forbidden terms catch a well-meaning contributor pasting the rules back in.*
  - Forbidden regression: `personal legal names`, `real postal addresses`
- `prompts/preflight/uni/run/release-check.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The release gate runs last; a local copy of the rules there would drift silently until a release failed for a rule nobody had updated.*
  - Forbidden regression: `personal legal names`, `real postal addresses`
- `prompts/preflight/uni/human-review-needed.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *This is the human step that reads commit messages, the most likely place for someone to restate the rules by hand.*
  - Forbidden regression: `personal legal names`, `real postal addresses`
- `prompts/preflight/uni/pf-launcher-uni.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The preamble is the rule every run reads first; if it enumerates its own version, the instructions above the steps disagree with the prompt they point at.*
  - Forbidden regression: `personal legal names`, `real postal addresses`
- `prompts/preflight/uni/templates/pf-launcher-uni-clean.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The clean template re-arms the launcher and `preflight:lint` compares the two preambles, so a reset must not restore the duplicated wording.*
  - Forbidden regression: `personal legal names`, `real postal addresses`

**Restoration Playbook if Overwritten:**
1. If a preflight step needs a hygiene rule, add it to `prompts/preflight/uni/run/core-hygiene.md` Track B and leave the step pointing at the file. Reintroducing an enumerated list is the regression this entry exists to prevent.
2. The pointer is one line on purpose: a summary of the categories is fine, a copy of the rules is not.
3. `preflight:lint` compares `pf-launcher-uni.md` and `templates/pf-launcher-uni-clean.md`; edit both preambles together or the reset path wins.

## 2026-11-28 — Keep the PII Scan on Committed Content, Not User Records
Why:        The hygiene rules never said what they applied to, so the honest reading was "all data" — wrong in both directions: it left the shipped sample dataset unexamined as data, and it implied a breeder's own records were a problem, when holding…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/run/core-hygiene.md` must contain `Scope: committed content only`, `committed versus entered`, `src/domain/sampleData.ts` — *Without the scope line the track reads as "all data": the sample dataset goes unexamined while a user's own records look like a finding, which is the one outcome that would make…*

**Restoration Playbook if Overwritten:**
1. The scope paragraph is what stops a future agent from satisfying the check by making breeder fields optional or stripping real values out of an imported file. Those are regressions, not fixes.
2. A future automated scan may read committed paths only. Anything that opens a user database, an exported backup or a runtime store is out of bounds.
3. The shipped sample dataset stays fictional: named rabbitries, farms and animals that do not exist, never a real breeder's records with the names swapped.

## 2026-11-28 — Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track
Why:        The hygiene rules were a standalone prompt in `prompts/` that nothing enforced: only preflight pointed at them, and the one step that applied them (`attribution-audit`) sat on the release track, so an ordinary sweep never ran it — and this…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/read/core-hygiene-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"id": "core-hygiene"`, `"type": "REUSABLE"` — *The step entry is what makes the audit run: remove it from the manifest and the launcher simply stops scheduling the single list of safety rules.*
- `prompts/preflight/uni/run/core-hygiene.md` must contain `This list is the only copy`, `prompts/preflight/uni/run/read/core-hygiene-readme.md`, `OK [core-hygiene] clean` — *The step has to stay the single copy, keep the mate link `preflight:lint` requires, and keep a pass signal a later run can record.*
- `prompts/preflight/uni/run/read/core-hygiene-readme.md` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The readmate and its prompt must link to each other or the lint gate fails the whole preflight folder.*
- `prompts/preflight/uni/pf-launcher-uni.md` must contain `sweep track, not the release track` — *The launcher is what a runner reads first; without the note, the next tidy-up can move the step back behind a release gate and silently switch the audit off again.*

**Restoration Playbook if Overwritten:**
1. The step must stay REUSABLE and on the preflight track. Moving it back to `track: release` is exactly how it stopped running in the first place.
2. If `preflight:lint` reports a missing mate readme, restore `prompts/preflight/uni/run/read/core-hygiene-readme.md` — never delete the step to clear the error.
3. Do not move the prompt back to top-level `/prompts/` for visibility: the Prompts Directory lists the whole tree (`IMP-193`), and top level would still lose the lint and wiring guarantees.
4. Run `npm run preflight:gen -- --write` after any manifest edit: the launcher, release runner, wiring table and clean template are all rendered from it, and `preflight:lint` fails on drift.

## 2026-11-28 — List Every Prompt in the Directory, Including the Preflight Step Library
Why:        The Prompts Directory exists to show what prompts this repository has, but it only globbed the top level of `/prompts`. Every preflight step prompt lives under `prompts/preflight/uni/`, so twenty-two working prompts were invisible on that…
Changed:    `src/domain/promptsCatalog.ts`, `src/components/PromptsDirectoryScreen.tsx`, `vite.config.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/promptsCatalog.ts` must contain `isCataloguedPromptPath`, `PROMPTS_CATALOG_NON_PROMPT_SEGMENTS` — *One exported predicate decides what the directory lists; if a second, drifting copy of that rule appears, the screen and the disk scanner can disagree about the same folder.*
- `src/components/PromptsDirectoryScreen.tsx` must contain `import.meta.glob('/prompts/**/*.md'` — *The recursive glob is what puts the preflight prompts on the screen; narrowing it back to `/prompts/*` silently hides twenty-two of them again.*
- `vite.config.ts` must contain `collectPromptFiles` — *The disk scanner feeds the Force Refresh path and the shipped `prompts-manifest.json`; a non-recursive scan would make Refresh claim files disappeared.*
- `src/domain/__tests__/promptsCatalog.test.ts` must contain `prompts/preflight/uni/run/core-hygiene.md`, `expect(paths).toEqual(`, `expect(stepPrompts).toHaveLength(` — *The inventory test is the only thing that fails when a prompt is added or the glob stops reaching it, so it must name a real preflight step and keep the total pinned.…*

**Restoration Playbook if Overwritten:**
1. Keep the glob recursive and keep `isCataloguedPromptPath` as the single selection rule. Widening or narrowing one without the other is how the screen and the disk scan start disagreeing.
2. The readmes (`read/`, `*-readme.md`), the pristine launcher template and the JSON schema doc are excluded on purpose: they are documentation companions, and listing them would show one preflight step three times.
3. A new prompt added under `prompts/preflight/uni/` needs no code change — it appears on the next build or Force Refresh. Only the inventory test needs the new path added.
4. If a new preflight file deserves better copy than the fallback, add a `CURATED_PROMPT_DESCRIPTIONS` entry keyed by its full `relativePath` (`prompts/preflight/uni/…`).

## 2026-11-28 — Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run
Why:        The preflight had grown into a pile of loose files, step prompts, readmes, scripts, schemas and a template sitting directly in `prompts/preflight/`, mixed in with the prompts folder itself.…
Changed:    `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/preflight.config.json`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `package.json`, `.github/workflows/preflight.yml`, `AGENTS.md`, `.github/WORKFLOWS_GUIDE.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"file": "run/core-hygiene.md"` — *The manifest is the source of truth the generator and the linter both read; a step still pointing at `run-uni/` would render a launcher that names a file that does not exist.*
- `prompts/preflight/uni/scripts/gen-preflight.mjs` must contain `const ROOT = 'prompts/preflight/uni'` — *The generator writes the launcher, release runner, wiring table and clean template; a stale root silently regenerates them over the old layout.*
- `prompts/preflight/uni/scripts/preflight-lint.mjs` must contain `const runDir = join(root, 'run')` — *The linter is what fails when a step loses its mate readme; pointed at the wrong folder it would pass an empty set and stop protecting anything.*
- `src/domain/promptsCatalog.ts` must contain `prompts/preflight/uni/pf-launcher-uni.md` — *The curated description is keyed by full path; a stale key means the launcher drops back to a scraped summary on the Prompts Directory.*
- `src/domain/__tests__/promptsCatalog.test.ts` must contain `prompts/preflight/uni/run/core-hygiene.md` — *The inventory test is what notices that the recursive walk stopped reaching the step prompts after a move.*

**Restoration Playbook if Overwritten:**
1. Move the whole tree back together, never a piece: `prompts/preflight/uni/*` is one kit and every script path is written against it.
2. After any move, run `npm run preflight:gen -- --write` (regenerates launcher, release runner, wiring, clean template), then `npm run preflight:lint`, then `npm run regen:ledgers`.
3. `package.json` preflight scripts, `.github/workflows/preflight.yml` and `AGENTS.md` each name the tree explicitly — they are the three places that break silently outside the linter.
4. Do not turn the Prompts Directory into "everything under preflight": the exclusion rules are what keep readmes, the clean template and the JSON schema doc from being listed as prompts.

## 2026-11-28 — Cover the Economics Ledger, Yield and Project-Book Tabs
Why:        The economics workspace is the money record: what a litter cost, what a harvested pen returned, and what a 4-H book owes its reader. Every one of its tables, filters and two-step deletes was unexecuted, so a filter that hid a receipt or a…
Changed:    `vitest.config.ts`, `src/components/__tests__/economicsLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the economics suite still…*
- `src/components/__tests__/economicsLedger.render.test.tsx` must contain `General Facility Ledger (2)`, `Save Processing Log`, `Save Project Book`, `Confirm` — *The ledger table, the harvest form, the project book and the destructive confirmation are the four contracts this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. The cents parser is local to the screen, so the expected amount is the literal 4550 rather than a domain helper; the weight parser is shared and asserted through resolveSpeciesWeightUnit.
2. The empty processing draft already carries a scheduled date, so the scheduled-date error only fires after the date input is explicitly cleared.
3. Currency assertions stay off formatted money strings because the KPI tiles and rows format independently; the suite asserts the row labels and counts instead.
4. The modal is only reachable with role dialog once the header button opens it; the delete confirmation renders inline in the row, not in a dialog.

## 2026-11-28 — Bring @types/node Up To The Installed Node Major
Why:        The types package trailed the runtime by two majors (`@types/node` 22 while the toolchain runs Node 24), so anything touching `node:fs`, `node:path` or the ACAO/preview tooling was typed against APIs two generations old.…
Changed:    `package.json`, `package-lock.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `"@types/node": "^26` — *The pin is the whole change; a stray downgrade would quietly re-type the tooling against Node 22 APIs and nobody would notice until a new script fails on an API the types never…*

**Restoration Playbook if Overwritten:**
1. If the editor or `tsc` reports errors that only appear under the newer types, fix the call site; do not pin the types back below 26 unless the runtime is also downgraded.
2. This is a devDependency only: it never ships in `dist/`, so a failed bump cannot affect the published PWA.
3. Re-run `tsc --noEmit`, `npm test` and `npm run build` after any further types change; the suite is the brake, not the changelog.

## 2026-11-28 — Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts
Why:        A judge reads this screen to know which bids are still open, which contracts are unsigned, what the weekend actually paid, and who the host club secretary is.…
Changed:    `vitest.config.ts`, `src/components/__tests__/judgeNotebook.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the judge suite still has…*
- `src/components/__tests__/judgeNotebook.render.test.tsx` must contain `Mark Bid Accepted`, `Save Assignment`, `Save Expense`, `Save Club Contact` — *The quick bid patch and the three editors are the contracts this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. The notebook only renders its workspace when settings.enableJudgeNotebook is true; the gate test passes the flag off with no records to see the activation card instead.
2. The shared submit lock keeps an editor button reading Saving... during its post-settle cooldown, so the second editor in a test waits for the real button name before clicking it.
3. Club cards render their assignment count inside the sanctioning-body line, so the count is matched as a substring rather than an exact string.
4. The fixture keeps two shows on the same dates, but the date-conflict banner needs a pair the detector recognises; the suite does not assert that banner.

## 2026-11-28 — Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client
Why:        A copy of this repository could not run beside another dev server. `npm run dev` pinned `--port=3000` in the script, which overrode `vite.config.ts`, so a busy port silently moved the listener to 3001 while the config, the docs and the…
Changed:    `package.json`, `vite.config.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `"dev": "vite"` — *The pinned port flag was the lock: it outranks `vite.config.ts`, so changing the port meant editing the script. Keeping the script bare is what makes the config authoritative.*
- `vite.config.ts` must contain `process.env.PORT`, `name: 'strip-vite-hmr-client'` — *The env-driven port is the reusability half; the strip plugin is the only place `hmr: false` can be enforced on the page, since Vite injects the client regardless of that flag.*

**Restoration Playbook if Overwritten:**
1. Do not put `--port` or `--host` back into the `dev` script; set `PORT` instead, or change the default in `vite.config.ts` where host and port already live.
2. If HMR is ever turned back on, the strip plugin must go in the same change, or the app will run without its client.
3. The remaining preview WebSocket errors come from the harness bridging its own reload socket to port 3000; check that the served HTML has no `@vite/client` script before blaming the app.

## 2026-11-28 — Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots
Why:        The installed app could only receive a backup through its own file picker, so tapping a backup in a file manager or sharing one from another app did nothing even though the manifest already advertised shortcuts and deep links.
Changed:    `vite.config.ts`, `src/sw.ts`, `src/domain/shareTargetInbox.ts`, `src/app/ports/incomingFile.tsx`, `src/components/ImportExportHubScreen.tsx`, `public/screenshots/app-wide.png`, `public/screenshots/app-narrow.png`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `vite.config.ts` must contain `strategies: 'injectManifest'`, `share_target:`, `file_handlers:` — *Both ingress surfaces and the worker strategy they depend on are declared in one place; losing any of them silently removes a way into the app.*
- `src/sw.ts` must contain `self.__WB_MANIFEST`, `handleSharedFiles` — *The literal manifest injection point is what injectManifest searches for, and without it the build fails rather than shipping a worker with an empty precache.*

**Restoration Playbook if Overwritten:**
1. Never answer the share-target POST in generated mode: generateSW cannot, and the browser will show a blank page instead of the app.
2. If the launchQueue consumer is ever removed, file_handlers must come out of the manifest in the same change, or "Open with" becomes a dead entry.

## 2026-11-28 — Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab
Why:        The feed ledger is the only record of which mill lot went into which pen, so a filter that hid a low-stock or recall-flagged batch, a delete that fired without confirmation, or a recall note that saved as the wrong flag would quietly break…
Changed:    `vitest.config.ts`, `src/components/__tests__/feedLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the feed suite still has…*
- `src/components/__tests__/feedLedger.render.test.tsx` must contain `Confirm Recall Flag`, `Save Feed Batch`, `Save Feed Allocation` — *The recall flag save and the two editors are the contracts this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. The allocation form preselects the first batch with stock left, so the batch select already holds b1 on mount; the empty-selection branch only renders when the species has no batches at all.
2. The quantity input is required with min 0.01 and step 0.25, so jsdom rejects round numbers as a step mismatch and silently blocks the submit; the suite enters values like 25.01 to reach the save path.
3. The purge button reads Purging... while its submit lock is busy, so a second purge in one test has to wait for the button name rather than click by the original label.
4. The allocation target label for a litter uses the herd names, not the breeding record's cached dam/sire names.

## 2026-11-28 — Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row
Why:        Three pushes in a row landed after another writer had already taken the next improvement id, and each round cost a fetch, a merge and a renumber.…
Changed:    `src/domain/improvementRegistry.ts`, `scripts/verify-improvements.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `export const IMPROVEMENT_ID_MAX_SKIP = 10;`, `export function findImprovementIdViolations(` — *The allowance is the whole point: without the exported function the rule is prose again, and without the constant nobody can see the limit without reading the loop.*
- `scripts/verify-improvements.ts` must contain `findImprovementIdViolations(IMPROVEMENTS_REGISTRY)` — *A rule the gate never calls is a comment. The call site in the verifier is what makes a duplicate or an eleven-id jump fail `npm run verify`.*
- `src/domain/__tests__/improvementRegistry.test.ts` must contain `withIds(['IMP-001', 'IMP-012'])`, `withIds(['IMP-001', 'IMP-013'])` — *These two neighbouring cases pin the boundary: ten skipped ids pass, eleven fail. Widening the allowance silently would make both expectations meaningless.*
- `src/domain/improvements/README.md` must contain `IMPROVEMENT_ID_MAX_SKIP` — *Authors read this file before touching the registry, so the tolerance has to be where they look, not only in the verifier output.*

**Restoration Playbook if Overwritten:**
1. Ids stay append-only anchors: a merged entry is never renumbered, and a new one may skip a claimed number but not reuse it.
2. If the ten-id limit ever proves too tight, change `IMPROVEMENT_ID_MAX_SKIP` and the two boundary tests in the same change — never one without the other.
3. A gap long enough to trip the gate is visible in the message as `IMP-0NN…IMP-0MM`; fill it with backfilled work or record why it is gone rather than loosening the rule on the spot.

## 2026-11-28 — Cover the Animal Editor Status Transitions, Listing, Guards and Delete
Why:        The animal editor is where a rabbit becomes sold, deceased or culled, where it is listed in the showcase, and where a pedigree link or a reused tattoo is either caught or silently written.…
Changed:    `vitest.config.ts`, `src/components/__tests__/animalEditor.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the editor suite cannot outlive the…*
- `src/components/__tests__/animalEditor.deep.render.test.tsx` must contain `Offload to OPFS /archives`, `Confirm Over-Capacity & Save`, `Yes, Delete` — *The offload prompt, the capacity confirmation and the two-step delete are the irreversible paths this suite exists to protect.*

**Restoration Playbook if Overwritten:**
1. The tattoo field label comes from the species id labels, so for Rabbit the label is Ear Tattoo / Tag ID rather than the generic Tattoo.
2. The retired-offload prompt only opens when onSave returns an id, opfsSupported is true and onOffloadRetiredAnimal is provided; without all three the editor just closes.
3. A sex change is blocked only when recorded offspring already point at the animal as sire or dam, so the fixture links the kit to the buck before clicking the female option.
4. The over-capacity guard compares the typed cage label against the occupancy summary, so the pen has to exist in speciesCages with a capacity smaller than its occupants.

## 2026-11-28 — Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff
Why:        The platform-capabilities handoff finished with one milestone nobody in this environment could run — the native app lock — plus ingress code that had only been inspected inside a build, never exercised in an installed browser.…
Changed:    `docs/plans/handoff-platform-device-verification.yaml`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-android.ts` must contain `'android.permission.INTERNET'`, `'android.permission.POST_NOTIFICATIONS'` — *The permission footprint is a literal allowlist, so the parked lock can only add USE_BIOMETRIC by editing this list deliberately — a manifest permission added without that edit…*

**Restoration Playbook if Overwritten:**
1. Do not fold these back into a capabilities-style handoff: the gate is hardware, so the file has to stay open and deletable independently of the code milestones around it.
2. Never land the lock without the fallback path — no enrolment, no available prompt and repeated cancellation all have to open the app, or the feature can lock a breeder out of their own herd.
3. The ingress proof is only real on a built copy: the dev server serves a stand-in worker, so a passing click-through there proves nothing about `src/sw.ts`.

## 2026-11-28 — Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially
Why:        Storage recovery was the one failure area with real code and no adversarial proof: the helper that retries after QuotaExceededError was tested, but the callers that decide which cache gets purged, which write counts as primary, and whether…
Changed:    `src/storage/__tests__/quotaRecovery.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/quotaRecovery.test.ts` must contain `purges the temp hook and the fallback snapshot before retrying a failed primary write`, `keeps the fallback snapshot when the failed write was not the primary database`, `propagates a mid-transaction abort that is not a quota error without touching caches`, `retries a signal-carrying request that throws TypeError without the signal` — *These four cases are the decisions this suite exists to protect — which cleanup a failed write triggers, that a non-primary write leaves the fallback alone, that a non-quota abort…*

**Restoration Playbook if Overwritten:**
1. The fallback snapshot is only deleted when the failing batch contains the primary database key and not the fallback key, so a test that writes both in one call must expect no delete.
2. The diagnostic logger persists to its own IndexedDB store through the same fake factory; the write harness has to ignore non-sqlite stores or it counts the recovery log as a retry.
3. Web-lock timeouts are real timers bounded by the `timeoutMs` option (minimum 10ms), so the never-granted-lock case asserts a resolved task rather than faking clock advance.

## 2026-11-28 — Prove Every Historical SQLite user_version Migrates Forward
Why:        The schema has grown to v9, but the migration gate had only ever been proven from v0 on a single table: no test built a database at the versions between, so a version that silently skipped the add-column pass — or a column whose default…
Changed:    `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/webSqliteAdapter.ts` must contain `export const SQLITE_SCHEMA_VERSION = 10`, `export const SQLITE_SCHEMA_ALTER_COLUMNS` — *The matrix builds its fixtures from these two exports; without them the test would have to duplicate the ALTER list, and a new migration column could ship without the suite seeing…*
- `src/storage/__tests__/schemaMigrations.test.ts` must contain `migrates a user_version`, `never downgrades a database stamped by a newer build`, `leaves the legacy rows queryable when a migration fails` — *These three cases are the contract: every historical version converges, a newer database is never downgraded, and a failed migration still leaves the rows the pre-reset dump would…*

**Restoration Playbook if Overwritten:**
1. Fixture drift is expressed by dropping the tail of `SQLITE_SCHEMA_ALTER_COLUMNS`, so `LEGACY_FIXTURES` values are counts, not versions of record: bump `SQLITE_SCHEMA_VERSION` and add the new version’s entry or the first case fails by name.
2. `ALTER TABLE … DROP COLUMN` needs SQLite 3.35+; the bundled sql.js currently reports 3.54.1, so a downgrade of that dependency would break fixture construction, not the migration itself.
3. The suite pins `SQLITE_SCHEMA_VERSION` to 9 on purpose: a schema bump must be a deliberate edit that also extends the ladder, never a silently enlarged loop.

## 2026-11-28 — Pin the Native Bridge Wire Contract in One Executable Spec
Why:        The phone and desktop bridge protocol was written down three times in prose — the Android wrapper README, the Apple bridge contract and the iOS storage contract — but nothing executed it, so a frame shape, a reply id or an origin rule…
Changed:    `src/engine/bridge/__tests__/bridgeConformance.test.ts`, `src/native/pedigreeBridge.test.ts`, `scripts/verify-android.ts`, `apple-wrapper/BRIDGE_CONTRACT.md`, `ios-wrapper/BRIDGE_CONTRACT.md`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/bridge/__tests__/bridgeConformance.test.ts` must contain `sends one correlated metadata frame and then the exact byte view`, `falls back to an inline base64 frame on a pre-116 WebView`, `resolves each concurrent request only with the reply that carries its own id`, `skips a handler that throws` — *These four cases are the contract: the two-frame export, the legacy fallback that keeps the same request id, id-based correlation when replies arrive out of order, and a broken…*
- `src/native/pedigreeBridge.test.ts` must contain `accepts the asset origin and the opaque "null" origin for native frames`, `falls back to the asset origin when the document origin is opaque` — *The engine layer cannot name a domain, so the receiving-side origin rules live in the shell adapter suite; these two cases are the acceptance half that the old rejection-only test…*
- `scripts/verify-android.ts` must contain `Bridge conformance spec pins the wire protocol and the origin guard`, `BRIDGE_CONFORMANCE_SPEC` — *The gate is what makes the pointers in both wrapper contracts real: without it the spec could be deleted and the documentation would keep claiming coverage it no longer has.*

**Restoration Playbook if Overwritten:**
1. Fixtures stay neutral on purpose: `@engine` files may not contain a domain word even in a test, so a filename like `chart.pdf` is required — the layer gate fails on `pedigree`/`barn`/`herd` and friends.
2. The spec and the shim suite move together: the engine spec covers the sending contract, the shim suite covers the origin guard, and `npm run verify:android` checks that both still assert their half.
3. The iOS reply receiver is a global (`__platformBridgeStorageReceive`) installed lazily on the first `invokeStorageBridge` call; `destroy()` is what removes it, so a test that stubs `webkit` must destroy the bridge or the global leaks into the next case.
4. The timeout case runs on fake timers with the timeout set to 50ms and advances past it; the reply path resolves synchronously, so there is no polling to add.

## 2026-11-28 — Prove the PWA Update Governor State Machine
Why:        The update governor decides when a deployed release replaces the running app, but only the happy path was ever asserted: a waiting worker surfaced, one controllerchange reload, a pinned policy, a revoked release and a schema jump.…
Changed:    `src/storage/__tests__/pwaUpdateManager.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/pwaUpdateManager.test.ts` must contain `applies at most one swap when two presses race the same waiting update`, `refuses a schema jump until a verified backup is recorded`, `attaches one controllerchange listener no matter how often the guard is installed`, `reports offline without touching the network` — *These four are the failure modes that cost data or trust: a double swap, a schema jump taken without a backup, a duplicate reload, and a check that leaves the device while…*
- `src/storage/pwaUpdateManager.ts` must contain `if (refreshing) return`, `setState({ applying: true })` — *The suite is only meaningful while those two guards exist: the per-document reload latch and the applying latch are what make the single-reload and single-swap cases true instead…*

**Restoration Playbook if Overwritten:**
1. The fixture schema version must come from `CURRENT_BACKUP_SCHEMA_VERSION`, not a literal: a hardcoded 9 silently becomes a two-version jump when the backup schema moves, and every allowed-update case starts failing as `requires_verified_backup`.
2. The governor keeps module-level state, so every case resets it and the connectivity state; the persisted-policy case re-imports the module with `vi.resetModules()` because the policy is read once at load.
3. `initPwaUpdater` auto-checks inside `onRegisteredSW` when the policy is auto, so a lifecycle test sets notify before init or its request counters include that first check.
4. A stubbed `navigator.serviceWorker` needs `addEventListener`, because init installs the controllerchange guard from it by default.
5. Two tabs cannot be simulated in one module instance — the latches are per document. The suite asserts the two properties that keep a second tab from reloading twice (one listener per install, one swap under racing presses); a real two-tab check stays device-gated.

## 2026-11-28 — Turn the Bundle Budgets Into Hard Measured Ratchets
Why:        `verify:chunks` only failed on a new circular chunk import, so the other ways a release gets slower shipped silently: one more chunk per feature, one more static edge, a lazy chunk quietly pulled into the boot path, a fat chunk, or a…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-chunk-graph.ts` must contain `boot closure gained`, `precache size`, `--write-budget` — *The boot allowlist failure, the precache ceiling and the documented re-measure flag are the three parts a future cleanup would most plausibly drop while the visible cycle check…*
- `scripts/chunk-budget.json` must contain `"largestChunkKiB"`, `"precacheEntries"`, `"boot"` — *The budget file is the ratchet’s data; without the per-chunk ceiling, the precache count and the boot closure in it, the gate would only be checking counts that rarely move.*

**Restoration Playbook if Overwritten:**
1. Re-measure only from a fresh `npm run build`: the script warns when `dist/assets` is older than `src/`, and a stale build bakes the wrong numbers into the budget.
2. The budget is exact, so a legitimate size change (a new screen, a dependency bump) needs `npm run verify:chunks -- --write-budget` in that same commit, with the diff read first — that is the point of a ratchet, not a nuisance to bypass.
3. Precache sizes are the on-disk sum, not the plugin’s compressed estimate in the build log (which prints a smaller figure); do not mix the two when editing the file by hand.
4. A boot-chunk addition is almost always a missing `lazy()`: check the entry chunk’s static imports before adding the name to the allowlist.

## 2026-11-28 — Redact the Support Bundle Before It Leaves the Device
Why:        The support bundle is built to be e-mailed to a maintainer, but the only scrubbing on the way out was base64-image removal and truncation. A log line carrying a breeder’s e-mail, a phone number, an absolute folder path or a passphrase…
Changed:    `src/domain/supportBundle.ts`, `src/storage/__tests__/supportBundleRedaction.test.ts`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/supportBundle.ts` must contain `[email redacted]`, `[path redacted]`, `[secret redacted]` — *The three markers are the visible half of the contract; deleting a rule while the bundle still builds is the failure mode this pins.*
- `src/storage/__tests__/crashLoggerRetention.test.ts` must contain `kept under pressure`, `pedigree_emergency_trace_v1` — *The trim-to-one write and the session-trace fallback are the two memory-pressure paths a cleanup would most plausibly drop, because the friendly cap test still passes without them.*

**Restoration Playbook if Overwritten:**
1. Redaction is export-only: the in-app log keeps full detail so the diagnostics screen still shows what happened. Do not move these rules into `logDiagnosticEvent`, which would make the app unhelpful to the person holding the phone.
2. Order matters — paths are replaced before phones, so digit runs inside a path can never be read as a number to call. A new rule goes before the phone rules and needs a case that asserts both its marker and a survivor.
3. Do not redact the app’s own `supportEmail`, ids, ISO timestamps or byte sizes: a bundle that ate the timestamp is worse than one with a stray word in it, and reviewers reject them.
4. The retention constants live in `crashLogger.ts` (`MAX_RING_ENTRIES` 60, `MAX_IDB_ENTRIES` 500, 7-day default from `getDiagnosticConfig()`). Changing one needs the cap and prune cases updated in the same commit.

## 2026-11-28 — Cover the Print Preview Option Rails, Logo Upload and File-Action States
Why:        Every printable pedigree, binder and cage card leaves through the print preview modal, and its rails are the last place a breeder can fix an orientation, a colour preset, a barn logo or a batch layout before committing paper.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/printPreview.controls.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the preview suite cannot outlive the…*
- `src/components/__tests__/printPreview.controls.render.test.tsx` must contain `Could Not Download .HTM File`, `Native print could not be started`, `Upload Workspace Logo` — *The failure banner, the native-print fallback and the logo entry point are the three paths this suite exists to keep from regressing into a silent no-op.*

**Restoration Playbook if Overwritten:**
1. The rails are fully controlled by props, so the suite renders a stateful harness: clicking a preset with no parent feeding the new value back leaves the UI unchanged and the assertion meaningless.
2. The diagnostic and image-optimiser ports are swapped with setDiagnosticsPort / setImageOptimizerPort; mocking the whole modules would cut off any other surface that imports them.
3. The platform bridge is replaced wholesale so the same modal runs as a browser whose window.print throws and as an android-webview whose native spooler refuses.
4. Labels repeat across rails — Show Weights, Include Coat Genotypes and the breeder contact input each appear more than once — so assertions scope with within() on the owning toolbar instead of screen queries.
5. The remove-logo button is named by its aria-label (Remove barn logo), not its visible Clear Logo text, and the hidden file input is reached by the aria-label Upload breeder logo for pedigree header.

## 2026-11-28 — Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths
Why:        The CRM workspace is where a buyer becomes a waitlist rank, a hold becomes a deposit, and a deposit becomes a completed sale with a printable agreement.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/clientCrm.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *The component floors are pinned by the newest entry to raise them (IMP-212); this entry proves the gate still declares a components area, so the CRM write-path suite cannot be…*
- `src/components/__tests__/clientCrm.deep.render.test.tsx` must contain `depositPaidCents: 3234`, `markAnimalSold: false`, `Contacted Today` — *The deposit arithmetic, the hand-off toggles and the reminder check-in are the three writes whose silent regression would cost a breeder money, so the suite pins them by value.*

**Restoration Playbook if Overwritten:**
1. The reminder cards only exist when a due date is in range, so the fixture carries a deposit due date and a waitlist follow-up in the past; both reminder kinds then render and their quick actions are reachable.
2. The payment modal opens with the deposit remainder pre-filled, and the submitted total is the existing depositPaidCents plus the parsed amount — assert the sum, not the input.
3. The client delete button is icon-only (no accessible name), so the directory test takes the last button in the card; the waitlist and reservation deletes do have Delete/Confirm Delete text.
4. The waitlist CSV writes the entry’s stored clientName, not the saved-client name shown in the row, so a fixture without clientName exports Buyer while the UI shows the linked contact — assert CSV content on breed/budget, not on the buyer name.
5. The hand-off sale refuses to close on a false result but stays locked for 250 ms afterwards, so a refused-then-retried flow belongs in a separate render.

## 2026-11-28 — Move Every Coverage Floor Up to What the Suite Actually Holds
Why:        The global floors were cut when the developer console and the importer panel had no tests at all, and the per-area floors were one point under the numbers of that older run.…
Changed:    `vitest.config.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `src/domain/**`, `src/components/**`, `src/storage/**`, `src/hooks/**`, `src/engine/**` — *Losing an area glob turns its share of the suite back into global average, which is exactly how one area’s gains pay for another’s gaps.*
- `vitest.config.ts` must contain `thresholds: {`, `statements: ` — *The global numbers are pinned here, once, by the newest entry to raise them: an older entry that also pinned them would break on every raise and train the next hand to edit…*

**Restoration Playbook if Overwritten:**
1. Measure from a full `npm run verify:coverage`, never from a filtered run: a single area looks far better than the suite it belongs to, and the floors are suite-wide.
2. Read the per-area numbers from `coverage/coverage-summary.json` (the reporter is kept for this) rather than re-deriving them by hand from the text table.
3. Floors sit one point under the measurement, rounded down. Never lower one to make a change pass; add the test, or register the module as deliberately uncovered in the plan that introduces it.
4. A new top-level area needs its own glob and floor in the same commit that creates its first file, or its code silently joins the global average.

## 2026-11-28 — Write Down What Every Depth Gate Fails On
Why:        The handoff added a gate per concern — bundle ceilings, coverage floors, the Android bridge spec check, and a registry invariant for every new suite — but the only place that said which gate fails on what was the handoff itself, which is…
Changed:    `docs/decisions/0002-platform-depth-gates.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `docs/decisions/0002-platform-depth-gates.md` must contain `--write-budget`, `verify:android`, `vitest.config.ts` — *Those three name the re-measure path, the static Android gate and the coverage floors; losing them turns the page into prose that no longer matches what CI enforces.*
- `docs/README.md` must contain `0002-platform-depth-gates.md` — *An ADR that is not on the documentation map is an ADR nobody finds.*

**Restoration Playbook if Overwritten:**
1. When a gate is added, renamed or retired, edit the table in the same commit: a stale row is worse than no row, because it promises enforcement that no longer exists.
2. `MODULES.md` is generated — run `npx tsx scripts/list-modules.ts --write`; `npm run verify:modules` fails on a hand edit.
3. `EXTRACTION_INVENTORY.md` is hand-kept: after adding a source file, list it in its section and update the heading count, or the classification stops being 100%.
4. The numbers themselves live in `scripts/chunk-budget.json`, `vitest.config.ts` and the registry entries; this page explains what they mean, so do not duplicate the values.

## 2026-11-28 — Cover the External Importer Staging Guards and Review Queue
Why:        The external importer is the only door through which another app’s records enter the barn, and the review queue is where a breeder decides what to overwrite, archive or attach.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *A later entry pins the current numbers, so this one only guards the shape: the component floor must keep existing, because without it the importer review-queue suite could be…*
- `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` must contain `MAX_EXTERNAL_IMPORT_FILES`, `csvColumnMapping`, `createPlaceholderAncestorsForUnlinked` — *The staging caps, the column remap options and the unresolved-parent toggle are the three review decisions whose silent loss would let an import write records the breeder never…*

**Restoration Playbook if Overwritten:**
1. Stage files with fireEvent.change on the hidden input; the panel clears the input value itself, so a second change with the same name exercises the duplicate-replacement branch.
2. For the byte caps, define a File’s size property instead of allocating megabytes; the guard runs before any read, so the fake size is enough.
3. Remember the species filter matches substrings — getByLabelText(/Male Term/) also matches the Female Term input, so pass the exact label string.
4. The photo path needs setImageOptimizerPort with a typed fake returning BatchImportPhotoResult; reset it in afterEach because the port is module-level.
5. Both the importer and the image-compression notice render role="alert", so assert on the message text when a photo batch has proven the notice rendered.

## 2026-11-29 — Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions
Why:        The diagnostics panel is where a breeder recovers from a wedged database, a full disk or a lost session, and where a support bundle copies private barn data off the device.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the diagnostics suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx` must contain `DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db`, `Continue Despite Low Quota`, `Include photos` — *The rebuild phrase gate, the quota caution and the photo-inclusion checkbox are the three consent points that decide whether private data leaves the device or a destructive…*

**Restoration Playbook if Overwritten:**
1. Swap the port with setDiagnosticsPort({...browserDiagnosticsPort, ...overrides}) and reset it in afterEach; the panel reads config, logs and summary through that single module-level port.
2. Quota gates come from the mocked verifyStorageQuotaForDiagnosticAction, so one mutable state field (ok/confirm/blocked) drives the blocked, caution and clean paths without real storage.
3. The heavy-bundle caution needs deviceCapability with tier 1 and a snapshot that has at least one animal photo, because it only asks when photos would be embedded.
4. Unchecking the photo checkbox keeps the label mounted (it is inside the barn-data toggle), so assert .checked === false instead of the label disappearing.
5. The improvements log is a dynamic import of the real registry; wait for the All (n) milestone button rather than a fixed tick after opening it.

## 2026-11-29 — Rename the App to The Free Pedigree Project
Why:        The project was renamed, so every place the old display name appeared — app UI, page title and social metadata, About dialog, settings, exports, docs and the Android store listing — had to read The Free Pedigree Project instead.
Changed:    `index.html`, `src/App.tsx`, `src/app/appConfig.interface.ts`, `src/components/AboutModal.tsx`, `public/404.html`, `metadata.json`, `package.json`, `README.md`, `AGENTS.md`, `fastlane/metadata/android/en-US/full_description.txt`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `index.html` must contain `<title>The Free Pedigree Project`, `"name": "The Free Pedigree Project"`, `<meta property="og:site_name" content="The Free Pedigree Project" />` — *The page title and social tags are what search engines, link previews and the installed PWA show, so the new name has to be there and the old one must not creep back in a later…*
- `src/app/appConfig.interface.ts` must contain `appName: overrides?.appName ?? 'The Free Pedigree Project'` — *This is the single default every screen, export and about dialog reads the app name from; a stale default would rename the app everywhere at once.*
- `src/components/AboutModal.tsx` must contain `The Free Pedigree Project` — *The About dialog is the in-app identity statement a breeder sees when checking the version, so it must carry the current name.*
- `public/404.html` must contain `The Free Pedigree Project - GitHub Pages SPA Fallback` — *The Pages fallback page is the second surface the name appears on, and the improvement registry pins this exact banner as a drift check.*
- `src/storage/sqliteIdbPersistence.ts` must contain `IDB_DB_NAME = 'pedigree_local_db'` — *The canonical name is the only database the app opens; IMP-257 retired the pre-rename copy path once the owner confirmed no install has ever held data under the old name.*

**Restoration Playbook if Overwritten:**
1. Run `npm run verify:naming` first: it is the mechanical form of the old grep and prints every `file:line` whose spelling is not a backticked history citation. For a manual sweep, `grep -rIn` over `src/` and `index.html` for each retired word still works; a hit means the rename regressed and the owning file needs the new name again.
2. Keep every persisted identifier declared once and read from there — `IDB_DB_NAME`, `FORMAT_TAG_PREFIX` and `PEDIGREE_VAULT_FORMAT_TAG`. IMP-257 deleted the pre-rename constants those declarations used to be paired with, so a rename is now an edit to the declaration and its consumers in the same change.
3. If `src/App.tsx` or `index.html` is edited again, regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit or the boot-lock test fails.

## 2026-11-29 — Clear the Old Brand From Identifiers, Metadata and Download Names
Why:        A sweep for the old name turned up four places the rename missed because the string was not always written cleanly: a JSX sentence split across two lines, an iCalendar producer id with no space, the app slug, and the filenames and…
Changed:    `src/components/DevelopmentScreen.tsx`, `src/app/pedigreeAppWiring.ts`, `src/app/appConfig.interface.ts`, `src/domain/importers/csvStarterTemplate.ts`, `src/storage/vetDocsFolder.ts`, `src/storage/localSyncChannels.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/DevelopmentScreen.tsx` must contain `used by The Free` — *This sentence is why the sweep was needed: the name was split over two JSX lines, so a line-based rename walked past it. The forbidden token catches the exact shape coming back.*
  - Forbidden regression: `APIs used by Community`
- `src/app/pedigreeAppWiring.ts` must contain `-//pedigree//calendar//EN` — *The iCalendar producer id is the one brand string with no space in it, so both a text search and a naive replace missed it.…*
  - Forbidden regression: `-//The Free Pedigree Project//BarnTasks//EN`
- `src/app/appConfig.interface.ts` must contain `appId: overrides?.appId ?? 'pedigree'` — *The app slug is an internal identity that no screen renders, so it is clipped to `pedigree` instead of carrying a product name (IMP-219).*
- `src/domain/importers/csvStarterTemplate.ts` must contain `'free-pedigree-starter-template.csv'` — *A starter template lands in the user downloads folder under this name, so it is public branding rather than an internal id — the class of identifier IMP-219 deliberately leaves…*
- `src/storage/vetDocsFolder.ts` must contain `'pedigree-vet-pdfs'` — *The File System Access picker id is only a key the browser remembers, never text on screen, so it takes the short `pedigree-` clip (IMP-219).*

**Restoration Playbook if Overwritten:**
1. Search for the old brand with `grep -rIn "community" --include=*.ts --include=*.tsx src` and classify each hit before renaming: brand strings belong to this entry, the ordinary word (community-service notes, community watch, GitHub community operations) does not.
2. Do not rename the persisted format tags or IndexedDB database names as part of a display rename; old backups carry the old tags and old installs hold the old database names. That move is IMP-218, and it is only safe because of the legacy constants and the copy migration it added.
3. The picker ids (`pedigree-vet-pdfs`, `pedigree-backup-sync`) are internal: changing one only makes the browser forget which folder was chosen last, because the stored directory handle is keyed separately, so existing grants keep working.

## 2026-11-29 — Move Persisted Storage and Export Names to the New Brand
Why:        The rename deliberately stopped at the display layer, so the app still opened databases under the old brand and wrote backups headed with the old tag prefix.…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/sqliteIdbPersistence.ts` must contain `IDB_DB_NAME = 'pedigree_local_db'` — *The herd database opens under one name only; IMP-257 removed the copy-from-legacy path because no device has ever written the pre-rename database.*
  - Forbidden regression: `LEGACY_IDB_DB_NAME`
- `src/domain/formatTags.ts` must contain `FORMAT_TAG_PREFIX = 'pedigree-'`, `formatTagMatches` — *Writers and readers go through the canonical prefix and this one matcher; IMP-257 deleted the pre-rename prefix because no backup was ever written under it.*
  - Forbidden regression: `LEGACY_FORMAT_TAG_PREFIX`
- `src/domain/encryptedExport.ts` must contain `ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'` — *Passphrase-encrypted archives are the hardest files to recover by hand, so the envelope value stays declared in one place;…*
  - Forbidden regression: `LEGACY_ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'`
- `src/storage/localSyncChannels.ts` must contain `SYNC_IDB_NAME = 'pedigree_sync_v1'`, `TAB_SYNC_CHANNEL_NAME = 'pedigree_tab_sync_v1'` — *The sync database is renamed by copy, while the BroadcastChannel is renamed outright because two tabs of the same build only ever need to agree with each other.*
- `src/domain/calendarExport.ts` must contain `@pedigree.local`, `pedigree-task:` — *Both are identity keys: once a device or Google account has synced an event, changing them makes the next sync create a duplicate instead of updating it.…*

**Restoration Playbook if Overwritten:**
1. Never rename a `pedigree_*` database or `pedigree-*` format tag by editing its literal alone while installs exist that wrote the old spelling; IMP-257 removed the legacy constants because nothing ever shipped under the pre-rename names, and reintroducing them needs real user data behind the rename.
2. There is no IndexedDB rename migration in the tree any more: IMP-257 deleted `src/storage/indexedDbMigration.ts` and its test together with the copy path. A genuine future rename reintroduces that helper alongside the migration, not before it.
3. The iCalendar UID domain and the Google event-id salt are frozen at `@pedigree.local` / `pedigree-task:`: they key events, so a later rename duplicates every synced event instead of moving it.

## 2026-11-29 — Clip Internal Identifiers Down to the Content-Neutral Pedigree Token
Why:        The owner drew the line at anything a user sees: a download name keeps the full brand, but every identifier only the app or the browser reads — databases, locks, channels, format tags, the app slug, folder-picker ids, calendar identity…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/storage/vetDocsFolder.ts`, `src/app/appConfig.interface.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/calendarExport.ts`, `src/domain/encryptedExport.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/formatTags.ts` must contain `FORMAT_TAG_PREFIX = 'pedigree-'` — *Writers and readers share the one short prefix, so export and import cannot drift apart; the pre-rename spelling is gone entirely (IMP-257).*
- `src/storage/sqliteIdbPersistence.ts` must contain `IDB_DB_NAME = 'pedigree_local_db'` — *The herd database has one declaration and one on-disk name; the pre-rename name it used to copy from was retired in IMP-257.*
- `src/domain/importers/csvStarterTemplate.ts` must contain `'free-pedigree-starter-template.csv'` — *This is the boundary marker: a user download keeps the product name while internal ids are clipped, so a future sweep must not clip this one too.*
- `src/domain/__tests__/binder.test.ts` must contain `'free-pedigree-archive.zip'` — *A downloaded archive filename stands for what the user sees in their downloads folder, so the test fixture keeps the branded spelling.*
- `src/domain/calendarExport.ts` must contain `@pedigree.local`, `pedigree-task:` — *The UID domain and event-id salt are identity keys, renamed once here before any install synced a calendar; the forbidden tokens stop the old keys coming back and duplicating…*

**Restoration Playbook if Overwritten:**
1. Draw the line at the user: a string that appears in a download name, a screen or a file the user opens keeps the product name, while an id only code or the browser reads takes the `pedigree` token.
2. The five IndexedDB names and the fifteen format tags each have one canonical declaration and no legacy constant since IMP-257; a rename edits that declaration and its consumers in the same change.
3. Do not put a brand prefix back into the calendar UID domain or event-id salt: they key events, so a second rename duplicates every one already synced.

## 2026-11-29 — Take the Barn Binder Export Down to the Content-Neutral Binder
Why:        The owner is stripping their own content out of the codebase so the framework can eventually be published on its own. The printable export was still called the "Barn Binder", a name built from a livestock word, so it comes down to plain…
Changed:    `src/domain/binder.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/__tests__/carrierGenetics.test.ts`, `src/domain/__tests__/exportersRegistry.test.ts`, `src/domain/__tests__/showResults.test.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `fastlane/metadata/android/en-US/full_description.txt`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/binder.ts` must contain `generateSpeciesBinderHtml`, `BinderOptions` — *The module, its public types and its generator are the identifiers every other layer imports; the forbidden spellings are exactly what this rename exists to remove.*
  - Forbidden regression: `BarnBinder`, `barnBinder`, `Barn Binder`
- `src/domain/exporters/registry.ts` must contain `id: 'binder-htm'`, `exporterId: 'binder-htm'` — *The exporter id is what the hub runs and what every result reports back, so the descriptor and its payload return must keep the same short id.*
  - Forbidden regression: `barn-binder-htm`
- `src/domain/__tests__/binder.test.ts` must contain `generateSpeciesBinderHtml`, `'cedar-ridge-workspace-rabbit-binder-2026-11-16.htm'` — *The suite is the only place that pins the generated download filename and the automatic ZIP inclusion, so it moves and stays asserted with the module.*

**Restoration Playbook if Overwritten:**
1. Keep the printed document, its exporter and its module on the same word: a "Binder" that still imports `barnBinder` is the content leak this entry removes.
2. The `barn` / `Barn` left in this area belongs to settings — `barnName`, `BarnSettings`, "Barn Section", "Barn Color Picker" — and moves only with the barn-store rename, never by a blanket search-and-replace over binder output.
3. Build the filename through `buildBinderFileName`; the archive path stays `binder/*.htm` and takes no product or content prefix.

## 2026-11-29 — Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names
Why:        With the printable export renamed, the owner asked for every remaining barn-named feature module that is not the store to be clipped too, so the scary application-state rename is the only barn work left.…
Changed:    `src/domain/alerts.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/scheduler.ts`, `src/components/BenchScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/SchedulerGantt.tsx`, `src/domain/__tests__/alerts.test.ts`, `src/domain/__tests__/bench.test.ts`, `src/domain/__tests__/journal.test.ts`, `src/domain/__tests__/scheduler.test.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/models.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `src/components/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-barn-store-rename.yaml`
Status:     active

**Automated Invariants Checked:**
- `src/domain/bench.ts` must contain `BENCH_BCS_PRESETS`, `BenchFocusMode` — *The quick-tap presets and focus modes are what the bench screen and store call, so both the module and its constants must keep the clipped names.*
  - Forbidden regression: `BARN_BENCH`, `BarnBench`, `barnBench`
- `src/domain/journal.ts` must contain `JournalEntry` — *The journal engine and the entry type it reads name the same feature; a half-rename leaves the store importing a module path that no longer exists.*
  - Forbidden regression: `BarnJournal`, `barnJournal`
- `src/domain/scheduler.ts` must contain `SchedulerSummary`, `GanttLane` — *The Gantt timeline model and its summary are consumed by the scheduler drawer and the store; the forbidden spellings are the content names this entry removes.*
  - Forbidden regression: `BarnScheduler`, `barnScheduler`
- `src/domain/alerts.ts` must contain `evaluateSpeciesCagesOccupancy` — *Species alert evaluation is imported by the dashboard through this module path, so the file keeps its evaluator and loses the content prefix.*
  - Forbidden regression: `barnAlerts`
- `src/components/routes/bench.tsx` must contain `BenchScreen` — *The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.*
  - Forbidden regression: `BarnBenchScreen`, `BarnJournalScreen`
- `src/components/routes/journal.tsx` must contain `JournalScreen` — *The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.*
  - Forbidden regression: `BarnBenchScreen`, `BarnJournalScreen`

**Restoration Playbook if Overwritten:**
1. Keep the module, the symbol and the test file on one word per feature: `bench`, `journal`, `scheduler`, `alerts`. A screen that still imports `barnJournal` is the leak this entry removed.
2. The store layer still owns `BarnSettings`, `BarnTask`, `BarnDatabaseSnapshot`, `barnName`, `BarnStore*` and the persisted `barn_settings` / `barn_palette` keys; do not sweep those from a module rename — they are `handoff-barn-store-rename.yaml`.
3. Any edit to `src/App.tsx` needs its SHA-256 regenerated in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change, or the boot-lock test fails.

## 2026-11-29 — Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed
Why:        The owner spotted two leftovers the sweep had walked past: the calendar export still carried the full product name in its iCalendar metadata and a `barn-task` UID prefix, and the store-contract test, snapshot and doc still had barn in…
Changed:    `src/domain/calendarExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/exporters/registry.ts`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `docs/contracts/store-contract.md`, `scripts/verify-contract-changelog.ts`, `scripts/README.md`, `src/hooks/README.md`, `src/hooks/workspaceStore/README.md`, `src/hooks/workspaceStore/storeFacades.ts`, `README.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-barn-store-rename.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/calendarExport.ts` must contain `PRODID:-//pedigree//calendar//EN`, ``UID:pedigree-task-`, `pedigree-task:` — *The producer id, the event UID prefix and the Google event-id salt are the calendar identity keys; all three now carry the bare `pedigree` token and the old spellings must not…*
  - Forbidden regression: `UID:barn-task-`, `PRODID:-//The Free Pedigree Project`, `barn-tasks`
- `src/app/pedigreeAppWiring.ts` must contain `prodId: '-//pedigree//calendar//EN'`, `buildPedigreeTasksIcsFeed` — *The modular wiring builds the second ICS feed; it must match the calendar engine on the producer id and on the exported builder name.*
  - Forbidden regression: `BarnTasks`, `buildBarnTasksIcsFeed`
- `src/domain/exporters/registry.ts` must contain `'all-pedigree-tasks'` — *The hub builds the multi-task ICS filename here; it must use the same neutral token as the single-task hint, or the same calendar exports under two naming schemes.*
  - Forbidden regression: `'all-barn-chores'`
- `scripts/verify-contract-changelog.ts` must contain `storeContract.keys.json`, `docs/contracts/store-contract.md` — *The gate resolves the snapshot and the doc by literal path; renaming the artifacts without moving the constants turns the contract check into a missing-file failure.*
  - Forbidden regression: `barnStoreContract`, `barn-store-contract`
- `docs/contracts/store-contract.md` must contain `## Changelog`, `- Keys: 201`, `commitBenchEntry` — *The renamed contract doc keeps its declared key count and the changelog line that explains the bench key rename, so the gate still proves the snapshot is intentional.*

**Restoration Playbook if Overwritten:**
1. The calendar identity keys are frozen again at `@pedigree.local`, `pedigree-task-` and `pedigree-task:`. Another rename duplicates every event that already synced, so change them only with an explicit decision and a dedupe plan.
2. The contract is three moving parts — the test, the snapshot and the doc — plus `scripts/verify-contract-changelog.ts`. Rename them together; a partial rename fails `verify:contract` with a missing file rather than a hash mismatch.
3. `barnName` / `BarnTask` around the calendar code belong to `handoff-barn-store-rename.yaml`; do not clip them from a calendar edit.

## 2026-11-29 — Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass
Why:        Before the store work starts, the owner asked for one more pass over the non-content layers for animal and livestock vocabulary that is not the word barn — rabbitry, stable, the common species names — in case something leaked in before the…
Changed:    `src/engine/index.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/index.ts` must contain `nothing specific to one content domain` — *The engine entry header is the first thing a reader or extractor sees; it must state the domain-free promise without using a domain word, and the plural is what slipped through…*
  - Forbidden regression: `specific to animals`
- `src/domain/__tests__/modularLayerArchitecture.test.ts` must contain `rabbitry`, `animals?`, `walkNonTestTsFiles('src/features')` — *The widened pattern and the feature-folder audit are the durable part of this sweep: without them the next plural or species word leaks in exactly as animals did.*

**Restoration Playbook if Overwritten:**
1. When adding a term to the scanner, write the stem with an explicit plural (`animals?`, `rabbits?`); a bare `animal` cannot see "animals", which is how the engine header stayed green.
2. Never add `does`, `ram`, `kid` or `stable` to the pattern: they are ordinary code words and would fail innocent comments. Search for them by hand instead, as this pass did.
3. Only `src/engine/`, `src/features/` and `src/utils/` must stay free of these words. `src/domain/`, `src/components/`, `src/hooks/` and the domain-coupled `src/storage/` adapters are allowed to name livestock concepts.

## 2026-11-29 — Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current
Why:        The owner suspected the LEGACY_ entries were tied to legacy-browser or older-device support and asked for a deep dive before deciding. If they were not, the duplicate envelope constants were to collapse to one format that becomes the…
Changed:    `src/app/pedigreeAppWiring.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/pedigreeAppWiring.ts` must contain `ENCRYPTED_ENVELOPE_FORMAT` — *The app must consume the domain format constant, not own a second literal; IMP-229 then deleted the pre-rename tag entirely, so the app reads exactly one value.*
  - Forbidden regression: `PEDIGREE_ENCRYPTED_ENVELOPE_FORMAT`, `PEDIGREE_LEGACY_ENCRYPTED_ENVELOPE_FORMAT`, `LEGACY_ENCRYPTED_ENVELOPE_FORMAT`
- `src/domain/encryptedExport.ts` must contain `ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'` — *This module is the only place the envelope value is written down; IMP-229 removed the pre-rename tag once the owner confirmed no encrypted file from this app has ever existed…*
- `src/domain/syncAndExports.ts` must contain `generateEvansPedigreeHtml` — *The Evans printable is the only generator that abbreviated the output format and reversed the noun order; keeping the rename stops the family from splitting again.*
  - Forbidden regression: `generateEvansHtmPedigree`
- `src/features/backup-vault/portableVault.ts` must contain `'engine-portable-vault-v1'` — *The portable-vault envelope tag is a persisted id that used the reserved word core; it was never released, so it is safe to keep on the layer vocabulary rather than the old core…*
  - Forbidden regression: `core-portable-vault-v1`

**Restoration Playbook if Overwritten:**
1. The envelope format is declared once, in `src/domain/encryptedExport.ts`. Never re-export a copy under an app prefix — the app shadowed the domain constant for exactly that reason and the legacy spelling then lived in two places.
2. The pre-rename `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` reader was deleted in IMP-229: no encrypted file from this app has ever existed outside it, so the tag had nothing to read. Add a reader only for a tag some device actually wrote.
3. If legacy browser or device support ever needs a name, it is not this one: that work lives in the device capability advice and the module fallback, and none of the LEGACY_* constants describe a browser.
4. The Evans printable was assembled without a real exported fixture, so treat its markup assertions as self-consistent rather than verified against a genuine external file. A real sample is still the missing proof.

## 2026-11-29 — Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot
Why:        The owner explained that "core" was adopted for the framework and engine layers when modularity work began, before the possible Core Pedigree offshoot made the word a brand risk.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/engine/primitives/index.ts`, `src/domain/moduleCatalog.ts`, `src/components/HelpDocumentationModal.tsx`, `scripts/list-modules.ts`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/moduleCatalog.ts` must contain `'engine-non-content'`, `'engine-foundation'`, `verifyNoContentNamesInReusableModules` — *The catalog bucket names render into MODULES.md and gate the framework set; leaving core in the bucket ids would put the reserved word back in generated docs on the next…*
  - Forbidden regression: `'core-non-content'`, `'core-foundation'`, `verifyNoContentNamesInCoreModules`
- `src/engine/primitives/index.ts` must contain `'./deviceCapabilityProfile'` — *The engine barrel is the import surface every layer uses; the module must stay on the engine vocabulary or the old name returns through the barrel.*
  - Forbidden regression: `'./deviceCapabilityCore'`
- `src/engine/README.md` must contain `Content-Agnostic Engine` — *The engine README is what an extractor reads first; its title is the one line that must not reinstate the reserved word as the layer name.*
  - Forbidden regression: `Content-Agnostic Core`
- `src/components/HelpDocumentationModal.tsx` must contain `App Features`, `'app'` — *The help tab is user-facing, so "Core Features" could read as a Core Pedigree surface; the filter id moved with the label so the two cannot drift apart.*
  - Forbidden regression: `Core Features`
- `src/engine/storage/resilientStorageAdapter.ts` must contain `PORTABLE_STORAGE_BUNDLE_FORMAT`, `'engine-storage-bundle'` — *One bundle tag, written and read: IMP-259 deleted the pre-rename reader once the owner confirmed no export exists to restore from.*
  - Forbidden regression: `format: 'core-storage-bundle'`
- `src/engine/storage/lanWebRtcTransport.ts` must contain `engine-lan-chunk-v1`, `engine-lan-sync` — *These are the engine defaults only; the production domain channel passes its own chunk kind, so this rename is invisible on the wire and must not silently come back.*
  - Forbidden regression: `core-lan-chunk-v1`, `core-lan-sync`

**Restoration Playbook if Overwritten:**
1. The reserved word is core: layer code, catalogs and user-facing labels use engine, framework or feature. Ordinary English ("core app", "core loci", processor cores) and third-party APIs (`__TAURI__.core`) are not naming decisions and stay.
2. `cp-lan-chunk-v1` in `src/storage/p2pLanChannel.ts` is a live wire tag, not a leftover: an old device emits it, so changing it needs a receive-side acceptance list and a decision about one-way compatibility first.
3. `prompts/preflight/uni/run/core-hygiene.md` and its readme carry DO_NOT_REMOVE and are generated from `prompts/preflight/uni/manifest/preflight.manifest.json`; renaming that step means editing the manifest and regenerating, not renaming the files by hand.
4. Build chunk names are frozen in `scripts/chunk-cycle-allowlist.json`; renaming a chunk in `vite.config.ts` without renaming its allowlist entries fails `verify:chunks` against the fresh build.
5. Historical ledger prose keeps whatever the code was called when the entry was written. Only paths, invariants and live docs move.

## 2026-11-29 — Stop the Development Screen Refreshing State After It Has Gone
Why:        The full coverage run of the naming sweep exited non-zero on two unhandled rejections instead of a failing test, and an unhandled rejection must not be waved through as flakiness.
Changed:    `src/components/DevelopmentScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/DevelopmentScreen.tsx` must contain `mountedRef.current = false`, `if (!mountedRef.current) return;` — *Both async refreshers set state after an await; without the guard a resolved promise can dispatch into an environment that no longer exists, which is exactly the unhandled…*

**Restoration Playbook if Overwritten:**
1. Any async refresh that ends in a state setter needs a liveness check after its last await, not just a dependency array. `useEffect` cleanup alone does not stop an already-queued promise.
2. Treat an unhandled rejection with two passing test files as a real failure: coverage and instrumentation change timing, so a race that hides in `npm test` can surface in `verify:coverage` without any assertion changing.

## 2026-11-29 — Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary
Why:        With the framework sweep finished, the owner picked `workspace` as the neutral word for the application-state layer and asked to start the store rename with the slices that do not touch `useBarnStore.ts`, which another chat still owns.
Changed:    `src/index.css`, `src/components/PrintPreviewModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/domain/syncAndExports.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/binder.ts`, `src/domain/batchPrint.ts`, `src/domain/breederShowcase.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/showDocuments.ts`, `src/storage/README.md`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/index.css` must contain `--workspace-canvas`, `--workspace-border`, `#workspace-print-stage` — *The token declarations and the print-stage rules are the anchor for 5,000-odd references; a single reverted token silently falls back to no colour, which no compiler catches.*
  - Forbidden regression: `--barn-canvas`, `--barn-border`, `#barn-print-stage`
- `src/components/PrintPreviewModal.tsx` must contain `workspace-print-stage`, `meta[name="workspace-preserve-accent-ink"]` — *This module writes the stage element and reads the accent-ink marker, so producer and reader must be renamed together or colour-accurate printing silently turns off.*
  - Forbidden regression: `barn-print-stage`, `barn-preserve-accent-ink`
- `src/domain/shareablePedigreeCard.ts` must contain `.workspace-name` — *The generated card carries its own inline stylesheet and class names; a half-renamed pair renders an unstyled name line with no other symptom.*
  - Forbidden regression: `.barn-name`
- `src/components/SpeciesDashboardScreen.tsx` must contain `pedigree-task-` — *These row ids are only looked up by `getElementById` and the scroll-into-view helper, so a divergence between the id and the lookup fails silently rather than throwing.*
  - Forbidden regression: `barn-task-`
- `src/storage/README.md` must contain `The `StorageAdapter` contract` — *The README named a contract that never existed; an extractor reading it would look for a type the tree does not export.*
  - Forbidden regression: `BarnStorageAdapter`

**Restoration Playbook if Overwritten:**
1. The vocabulary is `workspace`. Layer code, tokens and CSS class names use it; product names ("Barn Bench", "Barn Settings", "My Barn") are labels, not identifiers, and keep their barn wording.
2. Tokens and class names have no compatibility story because nothing outside the running document sees them: `--arm-*`, `--barn-*` and the print classes are rebuilt from source on every load. Persisted names are the opposite and are handled separately.
3. A generated document's `<meta>` marker is only renamed when its reader moves too. `workspace-preserve-accent-ink` is queried by `PrintPreviewModal`; `workspace-page-orientation` has no reader, so deleting or renaming it is safe.
4. `data-preserve-accent-ink` is a DOM attribute set at print time, not a persisted marker, and carries no content word. Do not fold it into the meta rename by pattern.
5. Still barn-named on purpose and owned by `docs/plans/handoff-barn-store-rename.yaml`: `useBarnStore` and `src/hooks/barnStore/`, `BarnSettings` / `BarnDatabaseSnapshot` / `BarnTask` / `BarnStore*` / `BarnHealth*`, `barnName`, and the persisted `barn_tasks` / `barn_name` / `barn_settings` / `barn_palette` keys.

## 2026-11-29 — Give the Evans Pedigree Export Its Own File-Name Builder
Why:        The owner asked for the Evans naming convention to be fixed, leaving the output verification for another day.
Changed:    `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/exporters/registry.ts` must contain `buildEvansPedigreeFileName` — *An exporter that builds its own template is how the Evans name drifted from the family once already; the registry should call the document module, not re-derive the name.*
  - Forbidden regression: `${depth}gen-${`
- `src/domain/syncAndExports.ts` must contain `export function buildEvansPedigreeFileName(` — *The builder must live with the generator it names, so a change to the document and a change to its file name land in one file.*
- `src/domain/__tests__/syncAndExports.test.ts` must contain `buildEvansPedigreeFileName(subject, 3, '2026-11-16')` — *The date slug parameter exists so the name can be asserted without freezing the clock; an untested builder is how a template rename goes unnoticed.*

**Restoration Playbook if Overwritten:**
1. Every document generator owns its own `build<Document>FileName` helper and takes an optional date slug (`buildBinderFileName`, `buildShareablePedigreeCardFileName`, and now `buildEvansPedigreeFileName`). Add the next one the same way rather than templating it inside the exporter registry.
2. File-name slugs follow the card builder order: tattoo, then name, then id, then a literal fallback. Keep that order so the same animal produces the same name across documents.
3. The Evans output itself is still unverified against a real exported file; its markup assertions prove self-consistency only.

## 2026-11-29 — Delete the Pre-Rename Encrypted Envelope Reader
Why:        IMP-224 kept the pre-rename envelope tag because an older encrypted backup might exist somewhere. The owner stated that nobody has ever been in possession of an encrypted file from this app, which removes that premise.
Changed:    `src/domain/encryptedExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/encryptedExport.ts` must contain `ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'` — *The envelope value is declared once and read once; keeping a second accepted tag here is how the deletion silently reacquires a compatibility path nobody needs.*
  - Forbidden regression: `LEGACY_ENCRYPTED_ENVELOPE_FORMAT`
- `src/app/pedigreeAppWiring.ts` must contain `expectedFormat: ENCRYPTED_ENVELOPE_FORMAT` — *The app-level ZIP extractor is the path a user actually hits when restoring an encrypted backup, so it must not carry a second tag the domain layer no longer defines.*
  - Forbidden regression: `LEGACY_ENCRYPTED_ENVELOPE_FORMAT`

**Restoration Playbook if Overwritten:**
1. A legacy tag earns a reader only when some device could hold a file carrying it. This one could not: the owner confirmed no encrypted file from this app exists outside it, and the tag was never the value that shipped.
2. The five `LEGACY_IDB_*` database constants were retired in IMP-257 once the copy path went and no install could hold the pre-rename name. What remains a legacy reader is `LEGACY_BACKUP_SINK_*` and the ledger lists: those describe storage this app wrote on real devices, and deleting them would strand a user's data.
3. If encrypted exports later need a rename, follow `formatTags.ts`: writers emit the canonical tag, readers accept the pre-rename spelling, and a fixture proves an old file still restores.

## 2026-11-29 — Cover the Breeding Logger, Litter Ledger and Outcome Workflow
Why:        Breeding is the screen that decides which animals are paired, when a litter is due, what gets recorded in the herd and which chores are scheduled after a birth.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/breedingScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the breeding suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/breedingScreen.deep.render.test.tsx` must contain `allow duplicate`, `Shift 1 uncompleted post-birth chore`, `Input: Total Litter` — *The duplicate-tattoo override, the stale-chore shift flag and the average-vs-total milestone mode are the three decisions whose silent loss would write wrong herd records or leave…*

**Restoration Playbook if Overwritten:**
1. Select parents through the labelled selects; once Include Archived is on, both become role="combobox" inputs with aria-label `Search Dam (Doe)`, so a label query works before the toggle and a combobox query after it.
2. Quick-add toggles are two buttons with the same name, so take getAllByRole("button", { name: /Or type new/ })[0] for the sire; a successful quick-add resets the logger back to the herd select, which is what the post-save assertion checks.
3. The stale-chore shift checkbox only appears when the candidate birth date moves a linked AFTER_BIRTH chore; fixture a Weaning task whose title starts with "Wean " and whose dueDateIso is deliberately off the profile wean interval.
4. A tattoo conflict is produced by typing an existing female tattoo into draft row #1; saving is blocked until the override input reads exactly "override".
5. The save-refused message renders only inside the offspring-drafts panel, so without drafts assert the dialog stays open rather than looking for the storage text.
6. Weight milestones are entered in the species weight unit; assert totalWeightGrams as avgWeightGrams times the live count when the row is in average mode.

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `export interface WorkspaceSettings`, `export interface WorkspaceSnapshot`, `export interface WorkspaceTask` — *These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.*
  - Forbidden regression: `export interface BarnSettings`, `export interface BarnDatabaseSnapshot`, `export interface BarnTask`
- `src/domain/syncAndExports.ts` must contain `rawSettings.workspaceName || rawSettings.warrenName`, `typeof rawSettings.workspaceNameOnboarded === 'boolean'` — *A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import.*
- `src/domain/syncOutbox.ts` must contain `const fieldName = op.field_name;`, `settings as unknown as Record<string, unknown>` — *A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.*
- `src/storage/sqliteRowMappers.ts` must contain `String(sRow.workspace_name)`, `extraSettings.workspaceNameOnboarded` — *The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.*
- `src/storage/opfsStorage.ts` must contain `snapSettings?.workspaceName`, `parsed.workspaceName`, `JSON.stringify(next)` — *The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in…*

**Restoration Playbook if Overwritten:**
1. Rename the TypeScript layer, never the stored one: `barn_tasks`, `barn_name`, `barn_settings`, `barn_palette` and the `extra_settings_json` keys stay exactly as they are, and the row mappers translate.
2. Every reader that can meet pre-rename data keeps both spellings: backup JSON, the sync allowlist plus its apply mapping, the OPFS archive listing, and the prior-use sentinel.
3. The remaining barn cluster is the hook: `useBarnStore`, `src/hooks/barnStore/` and the `BarnStore*` types. Rename them together, keep `storeContract.keys.json` byte-identical, and raise its coverage rather than lowering it.

## 2026-11-29 — Pages Publishes Only On A Manual Press, So No Push Can Publish
Why:        The owner does not want a push to the development trunk to publish the half-finished build real people are served: AI Studio can only write to `main`, so `main` is always in the middle of something.
Changed:    `.github/workflows/deploy-pages.yml`, `docs/WORKFLOW_DEPLOYMENT.md`
Status:     active

**Automated Invariants Checked:**
- `.github/workflows/deploy-pages.yml` must contain `workflow_dispatch`, `build_type`, `needs.guard.outputs.deploy` — *Any push trigger - `main` or `release` - turns a commit into a live publish; publishing is a manual press because this copy becomes the release branch.*
  - Forbidden regression: `  push:`

**Restoration Playbook if Overwritten:**
1. Keep publishing manual: `workflow_dispatch` only, with no `push` trigger - not `main`, not `release`.
2. Do not remove the `guard` job or its `needs.guard.outputs.deploy` conditions: they are what keeps a repository without an Actions-served Pages site green instead of permanently red.
3. Publishing is the `release` promotion in `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` followed by a manual run; never push development work to `release` to see it live.

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `export interface WorkspaceSettings`, `export interface WorkspaceSnapshot`, `export interface WorkspaceTask` — *These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.*
  - Forbidden regression: `export interface BarnSettings`, `export interface BarnDatabaseSnapshot`, `export interface BarnTask`
- `src/domain/syncAndExports.ts` must contain `rawSettings.workspaceName || rawSettings.warrenName`, `typeof rawSettings.workspaceNameOnboarded === 'boolean'` — *A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import.*
- `src/domain/syncOutbox.ts` must contain `const fieldName = op.field_name;`, `settings as unknown as Record<string, unknown>` — *A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.*
- `src/storage/sqliteRowMappers.ts` must contain `String(sRow.workspace_name)`, `extraSettings.workspaceNameOnboarded` — *The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.*
- `src/storage/opfsStorage.ts` must contain `snapSettings?.workspaceName`, `parsed.workspaceName`, `JSON.stringify(next)` — *The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in…*

**Restoration Playbook if Overwritten:**
1. Rename the TypeScript layer, never the stored one: `barn_tasks`, `barn_name`, `barn_settings`, `barn_palette` and the `extra_settings_json` keys stay exactly as they are, and the row mappers translate.
2. Every reader that can meet pre-rename data keeps both spellings: backup JSON, the sync allowlist plus its apply mapping, the OPFS archive listing, and the prior-use sentinel.
3. The remaining barn cluster is the hook: `useBarnStore`, `src/hooks/barnStore/` and the `BarnStore*` types. Rename them together, keep `storeContract.keys.json` byte-identical, and raise its coverage rather than lowering it.

## 2026-11-29 — Rename the State Hook and Its Slices to the Workspace Vocabulary
Why:        Last slice of the rename: the hook that owns every action, its 28 slice files and the types consumers annotate with were still called the barn store, and the contract gate hard-coded the old filename.
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `docs/contracts/store-contract.md`, `src/domain/improvements/registry-part-05.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `export function useWorkspaceStore(`, `export type WorkspaceStore =` — *Consumers type against the exported store shape and the folder path; a leftover old import or type name re-splits the surface the contract snapshot protects.*
  - Forbidden regression: `useBarnStore`, `from './barnStore/`
- `src/hooks/__tests__/storeContract.test.ts` must contain `useWorkspaceStore.ts`, `storeContract.keys.json` — *The gate parses the hook literal by path; if the path and the snapshot drift apart the gate silently compares two empty sets and stops protecting the 200 keys.*
- `src/hooks/__tests__/storeContract.keys.json` must contain `"updateSettings"`, `"activeSpeciesData"` — *The snapshot is the consumer-facing half of the contract; renaming the file must never edit this content.*

**Restoration Playbook if Overwritten:**
1. Move the hook and the whole slice folder together, then the two store test files, and point the contract gate at the new path in the same change; the snapshot content is frozen.
2. Rename the `BarnStore*` and `BarnHealth*` types with the file so no consumer annotates with a name that no longer exists.
3. Registry pins, rationale keys and the module catalog follow the path; run `npm run regen:ledgers` and `npx tsx scripts/list-modules.ts --write` rather than editing generated files.

## 2026-11-29 — One Node.js Version: `.nvmrc` Feeds Every Workflow
Why:        Repeated attempts to move the app to Node 26 kept finding Node 22 still in place; the owner asked what was still calling 22 and why.
Changed:    `.nvmrc`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/workflows/build-android-apk.yml`, `.github/workflows/security-audit.yml`, `.github/workflows/reusable-build.yml`, `.github/workflows/reusable-android-apk.yml`, `.github/workflows/reusable-release.yml`
Status:     active

**Automated Invariants Checked:**
- `.nvmrc` must contain `26` — *The single declaration of the Node.js major every workflow, editor and local shell resolves; it has to match the `@types/node` major the app compiles against.*
  - Forbidden regression: `22`
- `.github/workflows/ci.yml` must contain `node-version-file: .nvmrc` — *A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.*
  - Forbidden regression: `node-version: "22"`, `node-version: '22'`
- `.github/workflows/preflight.yml` must contain `node-version-file: .nvmrc` — *A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.*
  - Forbidden regression: `node-version: "22"`, `node-version: '22'`
- `.github/workflows/release.yml` must contain `node-version-file: .nvmrc` — *The release build must run on the same major the app is compiled and tested against, and that major lives in `.nvmrc`.*
  - Forbidden regression: `node-version: "22"`, `node-version: '22'`
- `.github/workflows/build-android-apk.yml` must contain `node-version-file: .nvmrc` — *The APK ships the bundle this job builds; a different Node major here is a different bundle from the one CI verified.*
  - Forbidden regression: `node-version: "22"`, `node-version: '22'`
- `.github/workflows/security-audit.yml` must contain `node-version-file: .nvmrc` — *A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.*
  - Forbidden regression: `node-version: "22"`, `node-version: '22'`
- `.github/workflows/reusable-build.yml` must contain `node-version-file:`, `default: ".nvmrc"` — *Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.*
  - Forbidden regression: `node-version:`, `default: "22"`
- `.github/workflows/reusable-android-apk.yml` must contain `node-version-file:`, `default: ".nvmrc"` — *Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.*
  - Forbidden regression: `node-version:`, `default: "22"`
- `.github/workflows/reusable-release.yml` must contain `node-version-file:`, `default: ".nvmrc"` — *Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.*
  - Forbidden regression: `node-version:`, `default: "22"`

**Restoration Playbook if Overwritten:**
1. Declare the runtime once: `.nvmrc` plus `engines.node` in `package.json`; never add a `node-version:` literal to a workflow again.
2. Point every `actions/setup-node` step at `node-version-file: .nvmrc`, and keep the reusable workflows taking a `node-version-file` input rather than a version string.
3. Keep the Node major equal to the `@types/node` major, or the typecheck compiles against APIs the runner does not have.

## 2026-11-29 — Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder
Why:        The health reference library is how a breeder reaches a trusted manual, opens a vet PDF that lives outside the app, and remembers that folder is not in the barn backup.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/healthReferencePanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the health reference suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/healthReferencePanel.deep.render.test.tsx` must contain `readVetPdfFromHandle`, `capped at 250 files`, `Open PDF File(s)` — *The PDF read path, the scan cap and the direct-file picker are the three surfaces that touch a user device outside the app database;…*

**Restoration Playbook if Overwritten:**
1. Mock the app-layer port (`../../app/ports/vetDocsFolder`) with importOriginal spread so type re-exports stay intact, then override every function the panel calls with a hoisted state holder; that keeps the storage singleton and the real folder out of the test.
2. The panel reads the port status once on mount and then subscribes; a re-render is not enough to pick up a changed status fixture, so unmount and mount again for a second permission state.
3. Wrap the object-URL APIs with defineProperty in beforeEach; jsdom has no createObjectURL, and the preview cleanup assertion depends on a stable blob URL.
4. Restricted sources matching a guide domain are removed from the visible wiki list before any click, so the blocked-link branch cannot be reached through the UI; do not fake it by bypassing the list filter.
5. The Mark Backed Up Today button recomputes the reminder through the real domain evaluator and can hide the snooze banner, so click Snooze before marking backed up.
6. Wait for the initial folder status copy before asserting anything that depends on status being non-null, such as the Clear button that only renders when a saved location note exists.

## 2026-11-29 — Point the Architecture Docs at the Current Type and Adapter Names
Why:        The rename is only finished if the documents a new contributor reads first describe the code that exists now; two of them still named types that no longer exist and one named an interface that never did.
Changed:    `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `ARCHITECTURE.md` must contain ``models.ts`: Canonical entities (`WorkspaceSettings``, `Defines the `StorageAdapter` contract` — *These two lines are the first description of the domain models and the storage contract a contributor reads; a stale or invented type name sends them looking for a symbol that is…*
  - Forbidden regression: `BarnStorageAdapter`, `BarnSettings`
- `EXTRACTION_INVENTORY.md` must contain `Alpha 2 `StorageAdapter` contract`, ``WorkspaceSnapshot`` — *The inventory is the extraction map; a contract name that does not exist makes the extraction read as if the storage boundary were already branded.*
  - Forbidden regression: `BarnStorageAdapter`, `BarnDatabaseSnapshot`

**Restoration Playbook if Overwritten:**
1. Describe the interface that exists: `StorageAdapter` in `src/storage/storageAdapter.ts`. Never reintroduce `BarnStorageAdapter`; it was never a symbol in this tree.
2. Keep the live docs on the current vocabulary (`WorkspaceSettings`, `WorkspaceSnapshot`, `WorkspaceTask`); `docs/archive/aistudio-exports/` is a historical record and stays as written.

## 2026-11-29 — Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo
Why:        Photos are the part of an import a breeder sees immediately, and the HerdBoss staging path — manifest rows, inline `Photo` columns, folder tokens, suffix matching, deferred attachments — was the last large uncovered block in…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/herdBossPhotoStaging.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/__tests__/herdBossPhotoStaging.test.ts` must contain `exports/PD1/front.jpg`, `exports/TP2/front.jpg`, `deferredMediaSampleNames`, `companion HerdBoss Photos .ZIP` — *The two folder paths are the regression for the shared-photo defect; the deferred-sample list and the missing-archive warning are the counters that stop a lost photo from being…*
- `src/domain/importers/herdBossImporter.ts` must contain `claimedByOtherAnimal` — *Removing this guard silently restores one image being staged onto two animals as their primary photo, which no other test notices.*
- `vitest.config.ts` must contain `'src/domain/**': { statements:`, `thresholds: {` — *The domain floors this slice raised, and the global floors it measured against, pinned once in the newest entry so a later ratchet edits one place;…*

**Restoration Playbook if Overwritten:**
1. Probe the importer before asserting: a lone photo becomes primary even when the folder match did not ask for it, and deferred sample names list non-image attachments before orphan images because attachments are collected during the archive walk.
2. The resolution order is exact path, then suffix path, then basename with hint tokens. A shared basename is only safe because `claimedByOtherAnimal` excludes entries another animal took; do not remove that filter to make a match succeed, or the wrong photo returns.
3. A `Photo` column splits on `;`, `|`, newlines and commas that precede a filename-looking token; the first token of a primary column is the one that gets `isPrimary`.
4. The importer never parses workbooks: binary spreadsheets are refused and pointed at the universal importer, so an `.xlsx` case belongs in that importer suite, not here.

## 2026-11-29 — Cover HerdBoss Re-Import Merges and the Breeder Vocabulary
Why:        Every other HerdBoss suite imports into an empty barn. The path that actually runs for a breeder who re-exports and re-imports is the merge preview: the importer must recognise the animal already in the barn, keep its id instead of…
Changed:    `src/domain/__tests__/herdBossMergePreview.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/__tests__/herdBossMergePreview.test.ts` must contain `'Tag / Tattoo'`, `weightGrams`, `Original HerdBoss photo files (7)`, `Recorded sex/status in HerdBoss: wether` — *These four strings are the merge match, the contradiction naming, the photo note and the castration note; without them a re-import can duplicate or overwrite a breeder record…*

**Restoration Playbook if Overwritten:**
1. An existing animal stores canonical values: `sex` is `BiologicalSex`, and a fixture that stores the raw archive word (`Doe`) makes the importer report a conflict that the real barn would never have.
2. Conflicts come from `buildAnimalContradictions` in `conflictResolver.ts`, keyed by the importer as `{ animalId, matchedBy, existingAnimal, incomingAnimal, contradictions }`; `matchedBy` carries the column family that matched (`Tag / Tattoo` here).
3. The photo note shows five filenames and appends `(+N more)` for the rest, in staged order; it is opt-in through `appendDeferredImageFilenamesToNotes`.
4. The three warnings are exclusive: binary-only archives get the spreadsheet message, media without tables get the companion-ZIP message, and anything else that matched nothing gets the inspect-manifest message.

## 2026-11-29 — Cover the Species Schedule Editor, Milestone Rules and Breed Overrides
Why:        This modal is the only place a breeder can change a species gestation and weaning offsets, rename the birth/sex/offspring vocabulary, edit the master task milestone rules and add per-breed overrides.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/speciesEditorModal.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the species editor suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/speciesEditorModal.deep.render.test.tsx` must contain `Save Breed Override`, `Remove Empty Species`, `Confirm Remove Horse` — *The breed-override save, the empty-species removal gate and the confirmed delete are the three writes that change schedules or remove a species;…*

**Restoration Playbook if Overwritten:**
1. The modal’s onSave is awaited behind useAsyncSubmitLock, so assert with vi.waitFor after submit; a synchronous expectation sees zero calls even though the component is working.
2. Drive the form with fireEvent.submit on the dialog form to bypass jsdom constraint validation when testing the blank-name rejection; the real submit button stays disabled only while saving.
3. Maturity inputs appear twice (species default and breed override), so match the full label text rather than a /Maturity Cutoff/ prefix.
4. A milestone label appears in the rule list, in the override offset grid and in the saved summary; use getAllByText when asserting it rendered.
5. The confirm-removal panel and the footer both carry a Cancel button, so choose the first match when dismissing the backup warning.
6. Even a refused save (false) leaves the dialog open; assert the dialog rather than the submit label, which reads Saving… during the post-settle cooldown.

## 2026-11-29 — Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary
Why:        Owner decision, on the record: nothing but temporary data has ever been entered and the first real herd goes in only after alpha 3 is tagged, so the persisted names can move now, in the one window where no live record exists, instead of…
Changed:    `src/storage/sqliteSchema.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/sqliteSnapshotReaders.ts`, `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/sqliteSchema.ts` must contain `CREATE TABLE IF NOT EXISTS workspace_settings (`, `CREATE TABLE IF NOT EXISTS workspace_tasks (`, `workspace_name TEXT NOT NULL` — *This DDL is shared with the native SQLite adapters; a legacy table name reappearing here would create an empty table beside the renamed one and silently empty a herd.*
  - Forbidden regression: `CREATE TABLE IF NOT EXISTS barn_settings`, `CREATE TABLE IF NOT EXISTS barn_tasks`
- `src/storage/webSqliteAdapter.ts` must contain `SQLITE_SCHEMA_VERSION = 10`, `renameLegacyTable('barn_settings', 'workspace_settings')`, `tableColumnsCache.clear()`, `UPDATE workspace_settings SET id = 'workspace_settings'` — *The rename must run before the DDL, must be existence-guarded so a second boot is a no-op, and must invalidate the column cache or the ALTER pass re-adds a column that already…*
- `src/storage/__tests__/schemaMigrations.test.ts` must contain `ALTER TABLE workspace_settings RENAME TO barn_settings`, `toBe(10)` — *The matrix is the only proof that a pre-rename database survives; if the fixtures stop being built with the old names the rename path is never exercised again.*

**Restoration Playbook if Overwritten:**
1. A persisted name is a data contract even in the window before real data: rename through `applySchemaMigrations` before the DDL, guard on the old table existing and the new one not, and keep the forward-only matrix building its fixtures with the old names.
2. Never recreate the legacy table or drop the rename step while any database written by an earlier build may still open; `CREATE TABLE IF NOT EXISTS` beside an unrenamed table is silent data loss.
3. The file formats keep their old-key readers (`barnName`, `barnNameOnboarded`); only the tables and the settings row moved.

## 2026-11-29 — Cover the Workspace Store Pedigree Neighborhood Load
Why:        `useWorkspaceStore` is the largest uncovered file in `src/` (1,776 statements dark) and the coverage row that owns it was reassigned here when the `/engine` and use-barn chats closed.…
Changed:    `src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx` must contain `queryPedigreeNeighborhood`, `['E', 'F']`, `clamps the requested depth to eight` — *The adapter delegation, the offloaded-parent hydration and the depth clamp are the three ways this loader can show the wrong pedigree; removing any of them is silent.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/engine/**': { statements:` — *Shape tokens, not numbers: this slice established that the hooks area carries its own floor, and the newest entry that raises it owns the value.…*

**Restoration Playbook if Overwritten:**
1. The startup health repair (`repairBarnDataHealth`) drops a `sireId` / `damId` that points at an animal absent from the snapshot, and it writes the repaired snapshot back before the loader runs. A fixture that models an offloaded parent must include the parent stub, or the link disappears and the archive is never consulted.
2. Inside `loadPedigreeNeighborhood` the snapshot comes from `snapshotRef`, not from the rendered `snapshot` state, so assert against what the loader returns rather than what the hook renders.
3. Offloaded archives are read once per mounted store (`loadedPedigreeArchiveKeysRef`); the ancestor cache is a 256-entry LRU keyed by animal id. A second walk must not re-read the archive, which is what the two-call assertion pins.
4. The OPFS mock in this suite replaces only `isOpfsSupported` and `loadOpfsHerdArchive` through `importOriginal`; keep it that way so the boot path still gets the real helpers.

## 2026-11-29 — Exclude the Diagnostics Ledger From the Precache and Cache It on First Use
Why:        Owner instruction: keep the app running lean and pre-optimised in case it is ever exposed. The ledger is a developer-monitoring surface, not a livestock feature, and a slower first open of it is accepted.…
Changed:    `vite.config.ts`, `src/sw.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vite.config.ts` must contain `globIgnores`, `'**/improvement-registry-*.js'`, `'**/rationales-*.js'` — *The exclusion is the saving; dropping either pattern puts ~700 KiB of ledger prose back into every install.*
- `src/sw.ts` must contain `diagnostics-chunks`, `CacheFirst` — *Without the runtime route the excluded chunks would be uncacheable, so the panel would need a network on every open rather than only the first.*

**Restoration Playbook if Overwritten:**
1. Keep the exclusion and the CacheFirst route together: one without the other means either the install weight returns or the panel loses offline access entirely.
2. Test the panel once online, then offline, before trusting either half; a first-ever offline open is expected to fail and is the accepted trade recorded here.
3. If the ledger must be precached again, supersede this entry rather than editing the pattern quietly, and re-measure the precache budget in the same commit.

## 2026-11-29 — Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes
Why:        The Backup Sync folder is where a copy of each expiring vault backup lands before the local one is pruned, so its four actions decide whether an off-device copy exists.…
Changed:    `src/hooks/__tests__/backupSyncFolderActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/backupSyncFolderActions.test.tsx` must contain `pedigree-vault-archive`, `Folder permission was not granted.`, `skippedReason: 'permission_required'`, `Could not sync vault backups` — *These are the four outcomes a breeder acts on — where backups land, a refused permission, a folder needing re-authorization and a failing flush;…*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. The folder actions live in `src/storage/localSyncChannels.ts`; only `flushOpfsBackupsToSyncFolder` comes from `opfsStorage`. Mocking the wrong module leaves the real channel running and the test passes on a no-OPFS environment for the wrong reason.
2. The store exposes `reauthorizeBackupSyncFolder` and `disconnectBackupSyncFolder`, not the internal `...Action` names; calling a non-existent key throws a TypeError that looks like a store bug.
3. Sync-now forks on `skippedReason`: `permission_required`, `not_configured`, otherwise "already empty or up to date"; a thrown flush is caught and returned as `{ pushed: 0, failed: 0 }`.

## 2026-11-29 — Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets
Why:        The developer console is the last line of defence when storage, sync or an update misbehaves, and every button on it talks to a port a real browser can refuse or throw from.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/developmentScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the developer console suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/developmentScreen.deep.render.test.tsx` must contain `Run Export Canary Probe`, `Arm Destructive Controls`, `Record Validated Event` — *The canary, the destructive arming gate and the validated diagnostic trigger are the three controls that can misreport storage health or erase data;…*

**Restoration Playbook if Overwritten:**
1. The console renders every panel collapsed, so click Open All Sections once at the start of a test instead of opening a dozen headers; it also switches to the combined workspace where all four tabpanels exist.
2. Mock the app-layer ports with importOriginal spread. Replacing getDiagnosticsPort wholesale breaks DiagnosticsAndSupportPanel, which needs getDiagnosticConfig from the real port.
3. The OPFS namespace buttons sit beside a description paragraph that mentions the same paths, so find the button by role and text prefix rather than by text.
4. Port mocks must be re-primed in beforeEach: clearAllMocks keeps implementations, but any mockResolvedValueOnce chain is consumed by the previous test.
5. Async handlers are wrapped in useAsyncSubmitLock and awaited, so assert with waitFor or findBy; a synchronous check sees nothing.
6. The destructive lab renders no phrase inputs until armed, and a failed reset deliberately keeps the typed phrase so the owner can retry.

## 2026-11-29 — Cover the Growth, Rate of Gain and Litter Survival Lab
Why:        The growth lab is the only screen that charts rate of gain across animals and reports dam and sire litter survival, and it writes the species goal curve.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds:`, `'src/components/**'` — *This entry carries the current component floors; without them the growth lab suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx` must contain `Save Goal Curve`, `Largest Litter Cohort`, `Log / Edit Litter Weights` — *The goal-curve write, the cohort preset and the litter-outcome handoff are the three actions here that change stored data or navigate away;…*

**Restoration Playbook if Overwritten:**
1. The lab takes an ActiveSpeciesData slice, not a snapshot. Reuse the breeding screen test’s builder shape, including the herd and photo maps and the three record counts.
2. Default selection is data-driven: only animals with a birth date and a weigh-in or profile weight are preselected, so a fixture without care logs renders an empty chart instead of failing.
3. In ADG mode the first point of each series has a null segment and is not drawn; inspect a later point when asserting the readout.
4. The "No … records match this filter" line splits its interpolated species name across text nodes, so match document.body.textContent rather than a single text node.
5. Animal names repeat in the picker, the chart and the table; use getAllByText or the labelled point buttons instead of getByText.
6. The goal-curve save is awaited behind useAsyncSubmitLock, so assert the callback with waitFor and a typed two-argument mock.

## 2026-11-29 — Cover the personal barn journal timeline, editor and exports
Why:        The journal is where a breeder records kindlings, show prep and health notes, and it is the only screen that can rewrite an entry in place from the timeline.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/journalScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `thresholds: {`, `'src/components/**': { statements:` — *This entry carries the current component floors; without them the journal suite could be deleted while the gate still passed at the old, lower numbers.*
- `src/components/__tests__/journalScreen.deep.render.test.tsx` must contain `Create Journal Entry`, `Reset All Filters`, `Confirm` — *Creating an entry, resetting a dead-end filter and confirming a delete are the three paths here that write or destroy stored data;…*

**Restoration Playbook if Overwritten:**
1. The screen takes an ActiveSpeciesData slice; set journalEntries on it and keep herdById populated or linked-animal chips disappear.
2. The vi.mock factories must not capture module-scope consts (hoisting), so route the download spy through a function declaration or a mockClear in beforeEach as this suite does.
3. jsdom blocks a required-field submit, so drive the empty-entry guard with fireEvent.submit on the dialog form rather than clicking the submit button.
4. normalizeJournalTags keeps the first spelling it sees, so a "Coat, spring, Coat" input saves as Coat and spring.
5. Entry titles repeat as headings and in aria-labels; scope queries with within(article) via the level-3 heading.
6. Star, pin and checklist clicks all funnel through the keyed action lock, so await waitFor on the callback count instead of asserting synchronously.

## 2026-11-29 — Finish the content-word sweep: Workspace, Facility and Bench everywhere
Why:        The storage layer had already been renamed to workspace, but the product still read like the original rabbitry: the entry screen was Barn Bench, the settings said Barn Identity, backups announced a Barn, exports and calendar events…
Changed:    `src/App.tsx`, `index.html`, `vite.config.ts`, `src/app/appConfig.interface.ts`, `src/domain/models.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/sqliteRowMappers.ts`, `src/domain/sqliteRowWriters.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/calendarExport.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/themePalette.ts`, `src/domain/facilityBoard.ts`, `src/domain/sampleData.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `workspaceName: 'My Workspace'`, `'Maintenance',` — *The workspace default and the task category are persisted values; if either drifts back to the old content word a fresh database starts with vocabulary the rest of the product no…*
- `src/domain/bench.ts` must contain `Bench Weight Check`, `Bench Note` — *These two titles are written into saved care logs, so they are the strings most likely to be restored by a well-meaning copy-paste from an old branch.*
- `src/domain/pedigreePrintStyles.ts` must contain `Classic Sage`, `My Theme` — *The print presets are shown in the style picker and stamped into generated documents; a rename that misses them leaves the old word on every printed pedigree.*

**Restoration Playbook if Overwritten:**
1. Treat the three vocabulary senses separately when editing copy: Workspace is the data container, Facility is a physical place, Bench is the entry screen. A blanket replace produces sentences like "your global Workspace preferences" in places that meant a building.
2. Do not rename the legacy backup keys barnName/barnNameOnboarded, the HerdBoss aliases barn/barnname, or the v10 migration in webSqliteAdapter: they read or rewrite older formats and schemas, and renaming them breaks restores and the migration fixture in schemaMigrations.test.ts.
3. The backup scope token is now workspace, so any fixture that still says barn in a scope field is stale; the type is a two-value union and tsc points at every site.
4. Filename defaults compare the workspace name against "my workspace" with a space, not a hyphen. That sentinel decides whether exports are prefixed pedigree- or with the workspace slug.
5. Both boot-locked files changed here; regenerate BOOT_ENTRY_LOCK_CHECKSUMS for src/App.tsx and index.html in the same commit or modularLayerArchitecture.test.ts fails with the old hash.

## 2026-11-29 — Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks
Why:        A chore sent to a calendar has three possible destinations — a downloaded .ics file, the system calendar app, or the breeder's Google Calendar — and the consequences of getting it wrong only surface later, at the appointment the breeder…
Changed:    `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx` must contain `Device is offline —`, `Google session unavailable —`, `Could not reach Google Calendar —`, `Added 1 to Google Calendar; saved offline .ICS fallback for remaining` — *These four are the sentences a breeder acts on when Google is unreachable, offline, or only partly saved; losing one leaves the fallback untested and the calendar silently empty.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/components/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. Offline is produced with `setManualOfflineMode(true)` from `storageProtection` and cleared with `resetConnectivityStateForTests()`. Do not partially mock that module: the store imports a dozen boot probes from it and a partial mock turns the initial load into a hang rather than a failure.
2. The Google client is imported dynamically inside each action, so the mock is a whole-module `vi.mock`; it must still export `initGoogleCalendarAuth`, because the startup effect calls it whenever the snapshot selects Google delivery and a missing export rejects that promise silently.
3. The per-task fallback sentence is the shipped wording, prefix and standard sentence run together: `Added 1 to Google Calendar; saved offline .ICS fallback for remaining Downloaded 2 calendar events (.ICS) with alarm.` Assert it as it reads rather than tidying it here.
4. `confirmGoogleCalendarSync` needs a snapshot and a queued sync; queue it by calling `exportTasksToCalendar` first, then set or clear `getGoogleCalendarAccessToken` to choose the session branches. It always clears `pendingCalendarSync` before falling back.

## 2026-11-29 — Reword the copy the vocabulary sweep left stiff
Why:        A browser walk of the renamed screens showed places where Workspace had landed on a physical thing or stacked three synonyms: the Bench called a pen row a "Workspace Row / Section", the feed form offered "General Facility", onboarding…
Changed:    `src/App.tsx`, `src/components/BenchScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/ClientCrmScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/BenchScreen.tsx` must contain `Quick Updates`, `Row / Section` — *The eyebrow and the filter label are the two pieces of Bench copy that named a show order and a building; a revert would quietly restore both.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `Active Species`, `Farm & Breeder Details` — *The status ribbon previously labelled the active species as the active workspace, which is a wrong fact rather than a style choice.*

**Restoration Playbook if Overwritten:**
1. When a label describes a pen, row, bin or building, it is Facility or plain Row / Section, never Workspace. Workspace is the records, not the place.
2. Do not stack synonyms: one onboarding prompt, one Workspace Name field, no "Rabbitry, or Farm" tail.
3. The Settings status ribbon shows the active species, so its label is Active Species even though the surrounding section is Workspace Identity.

## 2026-11-29 — Cover the Platform Import Write and the Archived Herd Bundle Restore Paths
Why:        Two store paths can silently lose a breeder record set. The external-import write is the only step between a reviewed preview and the barn, and the archived herd bundle actions hold the last copy of an offloaded herd — restoring,…
Changed:    `src/hooks/__tests__/platformImportApply.test.tsx`, `src/hooks/__tests__/archivedHerdBundles.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/platformImportApply.test.tsx` must contain `import complete: 2 animals (3 parent links), 1 breedings, 1 logs.`, `Could not import HerdBoss data: disk full`, `applyPlatformImportPreview` — *The receipt is the only record of what an import took in, and the refusal path is what proves the barn is left untouched; losing either leaves the write untested.*
- `src/hooks/__tests__/archivedHerdBundles.test.tsx` must contain `Archived herd bundle could not be loaded or verified.`, `Deleted archive bundle from OPFS /archives.`, `offloadedArchiveKey` — *A restore that cannot read its bundle, a deleted archive, and the stubs that point at it are the three ways an offloaded herd is lost or resurrected; all three are pinned here.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. The memory adapter declares `seed` / `read` / `writes` but does not implement them, so `adapter.read()` is a TypeError; compare state with `await adapter.loadSnapshot()`.
2. applyPlatformImportPreview writes once through `replaceSnapshot`, so a spy on that method is how the refusal path is exercised without a real storage failure.
3. The archive suite mocks only `loadOpfsHerdArchive`, `deleteOpfsHerdArchive` and `readOpfsHerdArchiveBlob`; the merge in `domain/backupVault` stays real, which is what makes the restored counts meaningful.
4. Restore reloads a fresh base through `adapter.loadSnapshot` before merging, so a test that seeds the adapter after mount must wait for the reload or it will assert on the first base.

## 2026-11-29 — Cover the Photo Footprint Measurement and Cleanup Actions
Why:        Photos are the largest thing a barn stores, and the Recovery panel offers four actions against them: measure, drop the ones no animal owns, recompress the oversized ones, and swap full-resolution payloads for their thumbnails.…
Changed:    `src/hooks/__tests__/photoMaintenanceActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/photoMaintenanceActions.test.tsx` must contain `Photo check finished — zero orphan attachments found.`, `No full-resolution photo payloads needed compacting.`, `All animal photos already fit cleanly inside the active optimization preset.` — *These three are the no-op answers a breeder sees most often; if one changes the panel would claim work it did not do, so each is pinned.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/engine/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. Photo payloads are measured from the data URL when it is present, so a fixture that sets only `storedBytes` can disagree with the report; set both when the exact byte total matters.
2. The cleanup actions run a pre-check on the in-memory snapshot before hydrating, which is why the nothing-to-do cases touch neither the adapter nor the safety backup. Assert equality on `loadSnapshot()` rather than on a writes list, which this adapter does not implement.

## 2026-11-29 — Register the native file ingress the shell already implements
Why:        Opening a backup, an import bundle or a database with Pedigree from Files, or sharing one from another app, did nothing at all: the installed APK answered only the launcher intent.…
Changed:    `android-wrapper/app/src/main/AndroidManifest.xml`, `scripts/verify-android.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `android-wrapper/app/src/main/AndroidManifest.xml` must contain `android.intent.action.VIEW`, `android.intent.action.SEND`, `application/vnd.sqlite3` — *Without these filters the exported activity only answers the launcher, so IncomingFileBridge never runs no matter what the user taps in Files or the share sheet.*
- `scripts/verify-android.ts` must contain `Shell advertises the file ingress it implements` — *The static check is the thing that would have caught the missing filters; dropping it re-opens the same silent gap.*

**Restoration Playbook if Overwritten:**
1. The manifest filters restrict by mimeType only; Android may report a .sqlite as application/octet-stream, which is why that type is listed explicitly.
2. ACTION_VIEW filters are scoped to the content scheme: IncomingFileBridge rejects file:// URIs on purpose and records INCOMING_FILE_SCHEME_REJECTED.
3. Payloads over 4 MiB still arrive, but as metadata only (MAX_PAYLOAD_BYTES); the page decides whether to ask for the file again.
4. The activity stays singleTop, so a second share lands in onNewIntent rather than recreating the WebView.
5. All three file types are proven on hardware; the share-sheet POST path is the one ingress still unexercised.

## 2026-11-29 — Cover Chore Completion, Rescheduling and Care-Log Writes
Why:        The daily loop is ticking chores off, moving them to another day and writing care history. A care entry that carries a weight or a leg updates the animal in the same write, so a half-finished save would leave the chore list, the log and…
Changed:    `src/hooks/__tests__/taskAndCareLogWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/taskAndCareLogWrites.test.tsx` must contain `Could not update task completion: write failed`, `Weight Check logged.`, `Could not save Weight Check entry: write failed` — *The two failure messages are what a breeder sees when a save is refused, and the receipt is what confirms the log landed; losing any of them would leave the refusal path untested.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. The memory adapter proxies unknown methods, so methods it does not define (including `saveTask` and `saveCareLog`) are not own properties and `vi.spyOn` refuses them; assign a throwing function and put the original back afterwards.
2. Failure messages run through quota and memory classification: an error whose text mentions quota becomes the full-device message, so use an unrelated message when the test is about the generic branch.
3. A care log with a weight or a leg writes the animal in the same mutation; assert both records, because a check that only reads the log would pass on a half-completed save.

## 2026-11-29 — Cover Delta Operation Merge and the Wiped-Recovery Actions
Why:        Delta sync is how another device reaches this barn, and the wiped-recovery panel is what a breeder sees when the database came back empty. Applying a delta twice must not double-apply it, and starting fresh has to say plainly what it…
Changed:    `src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx` must contain `Merged 1 field operation(s) cleanly with zero collisions.`, `Delta sync checked — no new remote operations needed applying.`, `No OPFS vault backup found to restore.` — *The merge receipts and the empty-sync answer are what tells a breeder whether their other device reached this barn; losing them leaves delta sync untested in both directions.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/engine/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. Outbox retention drops operations older than its window before they are persisted, so an idempotency test must stamp its operation with the current time; a fixed 2026-01 timestamp makes the second import look new.
2. The wiped-recovery rebuild only clears the barn when the adapter implements `rebuildCleanDatabase`; the memory adapter does not, so its `initialize` fallback returns the same data and the test stubs the rebuild explicitly.
3. Restore-with-no-backup is answered from the OPFS listing, which is the only part of that action mocked here; the restore itself lives in `useOpfsVaultActions` and is not exercised by this suite.

## 2026-11-29 — Cover Species Removal and Animal Migration
Why:        Removing a species profile or moving animals between species rewrites which profile every animal belongs to. The dangerous cases — a species that still holds records, the last species left — have to be refused before anything is written,…
Changed:    `src/hooks/__tests__/speciesAdminWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/speciesAdminWrites.test.tsx` must contain `Only empty species can be fully removed (Goat still has 1 record).`, `At least one species must remain in your workspace.`, `Moved 2 animals to Sheep.` — *The two refusals are what protects a barn from losing a species with records and from losing its last species;…*
- `vitest.config.ts` must contain `'src/hooks/**': { statements: `, `'src/engine/**': { statements: ` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. The record-count refusal runs before the last-profile rule, so a single-species barn with animals is told about the records, not the count of profiles; assert the order if either message is ever reworded.
2. Removal only moves the active species and route when the removed profile was the one open; a test that removes a different species should assert those stay untouched.
3. Migration returns null rather than throwing on a refused write, so the caller keeps its dialog; assert both the null and the untouched animals.

## 2026-11-29 — Retire the Pre-Rename Brand Spellings
Why:        The project used to carry an older brand name. A partial rename had already moved the display name and most internal ids onto the content-neutral `pedigree` token, but the storage databases, format tags, vault tag, OCR boilerplate list and…
Changed:    `src/domain/formatTags.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/p2pSyncProtocol.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/sqliteIdbPersistence.ts` must contain `IDB_DB_NAME = 'pedigree_local_db'` — *The main database opens under its canonical name only; a legacy constant or a copy-from hop here is what would reopen the old spelling.*
  - Forbidden regression: `LEGACY_IDB_DB_NAME`
- `src/storage/capturedIdeasStore.ts` must contain `IDEAS_IDB_NAME = 'pedigree_ideas_v1'` — *Captured ideas are the one store a user writes without noticing; the old database name coming back would send new writes to a name the app no longer reads.*
  - Forbidden regression: `LEGACY_IDEAS_IDB_NAME`
- `src/domain/formatTags.ts` must contain `FORMAT_TAG_PREFIX = 'pedigree-'` — *One canonical prefix and one matcher is what keeps every writer and reader of backups, vaults, cohorts and canaries on the same tag.*
  - Forbidden regression: `LEGACY_FORMAT_TAG_PREFIX`
- `src/app/pedigreeAppWiring.ts` must contain `PEDIGREE_VAULT_FORMAT_TAG = 'pedigree-vault-v1'` — *The portable vault is the widest restore path; accepting the retired tag again would re-introduce the compatibility branch this change removed.*

**Restoration Playbook if Overwritten:**
1. Each store opens its canonical database name directly; do not reintroduce a LEGACY_*_IDB_NAME constant or a resolveMigratedIndexedDbName call unless a release with real user data actually shipped under an older name.
2. formatTagMatches is a strict equality check on purpose: a new tag needs a writer change and a reader change in the same commit, and no tag may be silently widened again.
3. The generic resolveMigratedIndexedDbName helper and src/storage/__tests__/indexedDbMigration.test.ts are deleted with the legacy names: nothing imported them once the copy path went, and dead code is not a foundation for the next rename.

## 2026-11-29 — Gate the Retired Pre-Rename Brand Spelling
Why:        IMP-257 removed the last of the old two-token brand from storage keys, format tags, the vault tag, OCR and sync, but nothing stopped a later edit from typing the old name back in.…
Changed:    `scripts/verify-naming.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/namingPolicy.ts` must contain `RETIRED_BRAND_PATTERN`, `ALLOW_MARKER`, `docs/archive/` — *The rule has to exist with its archive exemption and marker intact; deleting or hollowing it out would let the retired spelling return unnoticed.*
- `package.json` must contain `"verify:naming": "tsx scripts/verify-naming.ts"` — *A gate nobody runs protects nothing: the npm script is what puts it inside `npm run verify` and the CI chain.*

**Restoration Playbook if Overwritten:**
1. Do not widen the allowlist to silence a hit: a real database name, tag, host or fixture belongs on the canonical `pedigree` token, and prose that genuinely needs the phrase takes the `naming-gate: allow` marker, which shows up in review.
2. The gate reads tracked files only, so an untracked draft is invisible to it; add the file to git to have CI check it.

## 2026-11-29 — Cover the Diagnostics Repairs and Species Cleanup Writes
Why:        The repair, reconnect and cache-purge buttons are what a breeder presses when the database looks wrong, and the sample-herd and wipe buttons are what they press when the data is wrong.…
Changed:    `src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx` must contain `Database health repair complete (2 fix(es) applied safely with zero data loss).`, `Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact).`, `Could not restore factory defaults: disk full` — *The repair receipt is the only confirmation that fixes were applied without data loss, the purge receipt is the only statement of what survived a cache wipe, and the failed-reset…*
- `vitest.config.ts` must contain `'src/hooks/**': { statements: `, `'src/engine/**': { statements: ` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*

**Restoration Playbook if Overwritten:**
1. The memory adapter's `seed`/`read`/`writes` helpers are declared on its interface but never implemented by the proxy it returns; seed through `replaceSnapshot` and read the rendered snapshot after `act`, or the test dies on `is not a function`.
2. Damage the health fixture after boot: the deferred startup auto-repair already fixes repairable issues, so the test seeds a damaged snapshot into the adapter and pulls it in with `resetDatabaseConnection` before calling the repair.
3. The pre-recovery ZIP builder needs OPFS and a Worker, so it is mocked; the download is mocked too, and the failed-build test asserts the purge still ran without a retained backup.

## 2026-11-29 — Finish the Pre-Rename Cleanup and Strip It From Every Artifact
Why:        The owner confirmed there is no pre-existing database, print or export anywhere, so nothing needs backward compatibility. That removed the last justification for the compatibility readers left in the tree and for the retired spelling still…
Changed:    `src/domain/namingPolicy.ts`, `src/domain/__tests__/namingPolicy.test.ts`, `scripts/verify-naming.ts`, `src/storage/localSyncChannels.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `docs/decisions/0003-retire-pre-rename-storage-names.md`, `CHANGELOG.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/localSyncChannels.ts` must contain `BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder'` — *One folder-handle key and one meta key: a fallback reader for a build that never shipped is dead compatibility surface.*
  - Forbidden regression: `backup_sink_folder`
- `src/engine/storage/resilientStorageAdapter.ts` must contain `PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle'` — *The portable bundle is written and read under one tag; accepting the pre-rename tag would restore data this app never produced.*
  - Forbidden regression: `core-storage-bundle`
- `src/domain/namingPolicy.ts` must contain `ALLOW_MARKER`, `ARCHIVE_DIR` — *The three exemptions live in one tested module; losing the marker or the archive path would either block history or widen the gate.*

**Restoration Playbook if Overwritten:**
1. Do not reintroduce a compatibility reader without a shipped release that actually wrote the old value; the premise is recorded in `docs/decisions/0003-retire-pre-rename-storage-names.md`.
2. An exemption for a line of prose is the `naming-gate: allow` marker, never a new rule branch: the marker shows up in review and in `git grep`.

## 2026-11-29 — Chunk Budgets Get Measured Headroom for the Registry
Why:        `verify:chunks` passed only because every budget sat exactly on its measured value: largest chunk 676 KiB against a 676 cap, precache 7,171 KiB against 7,171, boot 31 chunks / 1,189 KiB against the same.…
Changed:    `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxChunks"`, `"maxKiB"`, `"dataChunkKiB"` — *The boot ceilings must not move with the data allowance: a raise there would let a shared-sanitizer import pull `fflate` into the boot path silently, which is exactly the…*

**Restoration Playbook if Overwritten:**
1. Only `largestChunkKiB` and `precacheKiB` were widened; `chunkCount`, `staticEdges` and the boot allowlist are unchanged. Re-measure with `npm run build && npm run verify:chunks -- --write-budget` only after reading the diff, and never let a boot chunk appear without an explicit decision.
2. Ledger prose grows the data budget (`dataChunkKiB`), never `largestChunkKiB` or `precacheKiB` — those two now measure code only (IMP-273).
3. If the registry data chunk grows past its allowance, prefer keeping ledger prose lean over widening; the 95% warning in `verify-chunk-graph.ts` is the reminder that a budget has drifted from what the build actually needs.

## 2026-11-29 — Clip Long Prose in the Two Generated Ledgers
Why:        `IMPROVEMENTS.md` reached 605 KiB of rendered prose for 238 entries and `PROMPT_CHANGES.md` 24 KiB for 21, most of it multi-sentence motivation and rationale repeated on every entry, which makes the log unreadable on the device it is read…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/ledgerContract.ts` must contain `LEDGER_PROSE_LIMITS`, `export function clipLedgerProse` — *Both ledgers must clip through one helper; a second copy of the sentence-boundary rule is how the two generated logs drift apart again.*

**Restoration Playbook if Overwritten:**
1. Clip only motivation prose: the invariant checks and the numbered playbook steps are the recovery value of the ledger, and the header line states where the whole text still lives.
2. Re-measure rather than guess before changing a limit: a 400-character playbook cap was simulated and saved nothing, because the steps were already under it.

## 2026-11-29 — Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec
Why:        The feed-inventory CSV export defined its own RFC-4180 escaper, so a supplier name, lot note or brand typed as `=HYPERLINK(...)` reached a spreadsheet as a live formula while every other export in the app neutralised it.…
Changed:    `src/engine/codecs/csvCells.ts`, `src/engine/codecs/textFormats.ts`, `src/engine/primitives/sanitization.ts`, `src/domain/feedInventory.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/feedInventory.ts` must contain `from '@engine/codecs/csvCells'`, `escapeCsvCell` — *The import is the fix and the local definition is the regression: a private escaper here silently drops the formula-injection guard from the feed ledger again.*
  - Forbidden regression: `function escapeCsvCell(`
- `src/engine/codecs/csvCells.ts` must contain `sanitizeCsvFormulaCell`, `escapeCsvCellWithLimit` — *This module exists because it has no dependencies: adding a ZIP, DOM or Node import here re-inflates the boot closure that made the original one-line fix impossible.*
  - Forbidden regression: `from 'fflate'`, `from 'node:`, `document.`, `window.`

**Restoration Playbook if Overwritten:**
1. `@engine/codecs/csvCells` is the single source of truth for cell escaping; `textFormats` and `primitives/sanitization` re-export it, so importers keep working but new boot-path code should import the leaf module directly.
2. If the boot closure gains a chunk again, check whether the importer reaches `fflate` through `primitives/sanitization`; the fix is to keep cell escaping dependency-free, not to widen the boot allowlist.
3. The static-edge budget was widened 621 → 632 for the new leaf module; cycles stayed at 25, so a rise there is a different problem.

## 2026-11-29 — Give the App Shell One Spelling per Route Name
Why:        `src/App.tsx` spelled each of the 18 screen ids as a bare string at every navigation site: 53 `setRoute(...)` calls, 56 `route ===`/`!==` comparisons, the keyboard-shortcut map, both navigation tables and three species shortcuts.…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/App.tsx` must contain `ROUTES.herd` — *The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.*
  - Forbidden regression: `setRoute('home')`, `setRoute('settings')`, `route === 'importExport'`
- `src/components/routes/index.tsx` must contain `export const ROUTES = {` — *The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.*
  - Forbidden regression: `setRoute('home')`, `setRoute('settings')`, `route === 'importExport'`

**Restoration Playbook if Overwritten:**
1. `ROUTES` is the only place `src/App.tsx` spells a route id. Adding a screen means adding it to `WorkspaceRoute`, `ROUTE_LABELS` and `ROUTES`, then using `ROUTES.<name>` everywhere else.
2. The `satisfies Record<WorkspaceRoute, WorkspaceRoute>` clause is the guard: it fails the typecheck when a route is missing from the map, so do not loosen it to `Record<string, string>`.
3. `src/App.tsx` is boot-locked — regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change and re-run `npm run build && npm run verify:chunks`, because it sits in the boot closure.

## 2026-11-29 — Unify the Three Drifted ISO Date Parsers
Why:        `parseIsoUtcMs` existed three times — growth analytics, pedigree analytics and report generators — with three validations; the report copy skipped `.trim()`, so a padded date parsed in analytics but not in reports.
Changed:    `src/domain/models.ts`, `src/domain/growthAnalytics.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/reportGenerators.ts`, `src/domain/__tests__/modelsDateParsing.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `export function parseIsoUtcMs`, `Number.isFinite(ms) ? ms : null` — *One parser, one contract: `null` for anything that is not a real calendar date.*
- `src/domain/reportGenerators.ts` must contain `parseIsoUtcMs` — *A local copy here is what dropped `.trim()` and split report ranges from analytics.*
  - Forbidden regression: `function parseIsoUtcMs(`
- `src/domain/growthAnalytics.ts` must contain `parseIsoUtcMs` — *Growth charts must read the same date contract as reports, not a copy.*
  - Forbidden regression: `function parseIsoUtcMs(`
- `src/domain/pedigreeAnalytics.ts` must contain `parseIsoUtcMs` — *Pedigree age maths must read the same date contract as reports, not a copy.*
  - Forbidden regression: `function parseIsoUtcMs(`

**Restoration Playbook if Overwritten:**
1. `parseIsoUtcMs` lives in `src/domain/models.ts` beside `addDaysIso`; the three consumers import it, so a "fix" that adds a local copy is the regression.
2. The boot ceiling is 31 chunks / 1,190 KiB after IMP-244; a rise there means something new became eager, not that the budget needs another KiB.

## 2026-11-29 — Collapse Ten Species-Switch Reset Effects Into One Hook
Why:        Ten screens hand-copied the same "reset local state when the active species changes" effect, each resetting a different field set, and three carried `eslint-disable-line react-hooks/exhaustive-deps` because their reset read values it never…
Changed:    `src/utils/useSpeciesReset.ts`, `src/components/BenchScreen.tsx`, `src/components/FacilityPenBoard.tsx`, `src/components/CoatExplorerSandbox.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/utils/useSpeciesReset.ts` must contain `export function useSpeciesReset`, `resetRef.current = reset`, `[speciesName]` — *The ref is why no caller needs a suppression: listing `reset` instead would re-run the reset on every render.*
  - Forbidden regression: `[speciesName, reset]`
- `src/components/GrowthAndSurvivalLab.tsx` must contain `useSpeciesReset(` — *The suppressed-dependency reset is the bug this hook removed; a re-added disable is a regression.*
  - Forbidden regression: `eslint-disable-line react-hooks/exhaustive-deps`

**Restoration Playbook if Overwritten:**
1. `useSpeciesReset(speciesName, reset)` is the only species-switch trigger; a new screen passes its own reset closure rather than copying an effect and its dependency array.
2. The hook must stay a leaf React module — importing store or domain code into it pulls the species-reset chunk into every screen that resets anything.

## 2026-11-29 — Classify the Comment-Only Catches That Stated No Reason
Why:        The audit counted 245 comment-only `catch` blocks in the persistence and diagnostics layer; the ones whose comment did not say why swallowing was safe were the short list nobody had read.…
Changed:    `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/storage/lanWebRtcTransport.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webImageOptimizer.ts`, `src/utils/webFileActions.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/opfsStorage.ts` must contain `treat it as absent and rebuild it from the archive directory below` — *A corrupt index must read as "rebuild me", not as an empty archive list — the comment is the only place that distinction is written down.*
  - Forbidden regression: `// Rebuild below if index JSON corrupted`

**Restoration Playbook if Overwritten:**
1. A comment-only `catch` must name both halves: what was swallowed and where the safe continuation lives. "Fall through" is not a reason and hides which branch protects the data.
2. Classification, not deletion: the audit §6.2 table is the record of why each site is safe. Re-read the code before changing a comment that claims a fallback exists.

## 2026-11-29 — Gate Every Optional Storage Member Behind a Capability Flag
Why:        `IStorageAdapter` declared `batch`, `beginTransaction`, `flush` and `close` as optional, so OPFS and the native bridge simply lacked them and the next caller would get a silent no-op instead of an error.…
Changed:    `src/engine/storage/storageAdapter.interface.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/nativeBridgeStorageAdapter.ts`, `src/engine/storage/sqliteWasmStorageAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/__tests__/storageOperationParity.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/storage/storageAdapter.interface.ts` must contain `supportsFlush: boolean`, `supportsClose: boolean`, `export function hasStorageOperation`, `export function assertStorageOperation` — *A flag without the helper invites a direct `adapter.flush` probe again; the pair is what makes the absence loud.*
- `src/engine/storage/nativeBridgeStorageAdapter.ts` must contain `supportsFlush: false`, `supportsClose: false` — *The native bridge has no flush or close, and the iOS path must say so rather than appear to buffer.*

**Restoration Playbook if Overwritten:**
1. Never add a no-op `batch`/`flush`/`close` to a backend to "achieve parity": a no-op that looks implemented is the failure this change removes.
2. Gate optional members with `hasStorageOperation(adapter, op)` and use `assertStorageOperation` where a skipped write is a correctness bug; never probe `adapter.flush` directly.
3. `storageOperationParity.test.ts` is the ratchet — a new backend that implements `flush` must set `supportsFlush: true` or the suite fails.

## 2026-11-29 — One Engine Page Shell for 21 Export Documents
Why:        The audit found `return `<!DOCTYPE html>` 21 times across 12 domain modules: every printable export re-typed the doctype, head, charset/color-scheme meta, title, style and body wrapper by hand, so charset spelling, meta order and…
Changed:    `src/engine/render/htmlDocument.ts`, `src/engine/render/__tests__/htmlDocument.test.ts`, `src/domain/showDocuments.ts`, `src/domain/syncAndExports.ts`, `src/domain/reportGenerators.ts`, `src/domain/batchPrint.ts`, `src/domain/judgeNotebook.ts`, `src/domain/journal.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/breederShowcase.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/binder.ts`, `src/domain/economicsLedger.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/render/htmlDocument.ts` must contain `export function renderHtmlDocument`, `<style>${styles}</style>`, `<body>${body}</body>` — *The shell must keep inserting styles and body verbatim and stay import-free: a dependency here is pulled into boot through the two boot-resident exporters.*
  - Forbidden regression: `from '`
- `vite.config.ts` must contain `engine[\\/]render[\\/]htmlDocument` — *The shell must stay grouped into the existing boot chunk: as a standalone shared module it adds a boot chunk and 1 KiB, which is what the guardrail exists to prevent.*
- `src/domain/batchPrint.ts` must contain `from '@engine/render/htmlDocument'` — *Five of the 21 builders live here; an inlined doctype means one pipeline quietly left the shared shell.*
  - Forbidden regression: `<!DOCTYPE html>`
- `src/domain/binder.ts` must contain `from '@engine/render/htmlDocument'` — *The binder carries the largest CSS block and the conditional accent-ink meta line; both must go through the shell unchanged.*
  - Forbidden regression: `<!DOCTYPE html>`

**Restoration Playbook if Overwritten:**
1. Every printable document renders through `renderHtmlDocument`; a new exporter passes `title`, `styles`, `body` and only the head lines that actually differ (`language`, `charset`, `metaTags`).
2. Do not reformat the `styles`/`body` template literals inside a builder: they are inserted verbatim and their whitespace is part of the exported bytes.
3. If an exporter needs a head element the shell cannot express, extend the shell rather than inlining a doctype again — `grep -rn "<!DOCTYPE html>" src` must stay at one hit.

## 2026-11-29 — Split the Care-Log Mutations Out of the Workspace Store
Why:        `useWorkspaceStore` is a 6,101-line function returning 187 keys, and every fix around it is risky because one edit can move any of them. The care-log block is the clearest first seam: three mutations that share one animal weight/leg…
Changed:    `src/hooks/workspaceStore/useCareLogActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/careLogActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useCareLogActions.ts` must contain `export function useCareLogActions`, `addCareLogAction`, `commitBenchEntryAction`, `deleteCareLogAction` — *The weight/leg cascade lives beside the care-log write only because these three actions are the only writers of both.*
- `src/hooks/useWorkspaceStore.ts` must contain `useCareLogActions({` — *A reintroduced inline `addCareLog` copy would silently diverge from the cascade the slice tests pin.*
  - Forbidden regression: `const addCareLog = useCallback(`

**Restoration Playbook if Overwritten:**
1. Care-log writes go through `useCareLogActions`; the store owns the queue, revisions, outbox and reload, the slice owns the cascade.
2. Keep the adapter dependency narrow (`CareLogAdapterPort`). Widening it back to `StorageAdapter` makes the slice untestable without the 86-member double.
3. Q7 continues one section at a time: run `npm run verify:contract` plus the hook suites after each slice, and never move the frozen return literal.

## 2026-11-29 — One Move Rule for Species Cards and Species-Hub Blocks
Why:        Reordering a species card and reordering a block on the species hub were two copies of the same eight-line up/down/top computation, living two hundred lines apart inside the 5,900-line store function.…
Changed:    `src/hooks/workspaceStore/useSpeciesOrdering.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesOrdering.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSpeciesOrdering.ts` must contain `export function moveItemInOrder`, `reorderSpeciesCardsUnqueued`, `moveSpeciesHubBlockAction` — *One move rule only: `moveItemInOrder` is the only place the boundary math may live, and its no-op return stays `null` so a boundary move writes nothing.*
- `src/hooks/useWorkspaceStore.ts` must contain `useSpeciesOrdering({` — *An inline card-mover again would bypass the shared boundary check that keeps no-op moves from writing.*
  - Forbidden regression: `const moveSpeciesCard = useCallback(`

**Restoration Playbook if Overwritten:**
1. Both orderings go through `moveItemInOrder`; a `null` result means "skip the write", and that is what stops a boundary move from rewriting the whole profile list.
2. Card order is one batched profile write plus a reload; hub order is a settings patch — do not merge the two storage paths.
3. Keep the hub-block map key trimmed and lower-cased; `normalizeSpeciesHubBlockOrder` re-adds every missing block.

## 2026-11-29 — Settings Writes Leave the Store Function
Why:        Every settings toggle in the app ran through one callback that carried the whole write protocol inline: revision bump, adapter write, outbox diff, pedigree-depth mirror, snapshot ref update, render-state update and toast.…
Changed:    `src/hooks/workspaceStore/useSettingsActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/settingsActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSettingsActions.ts` must contain `export async function updateSettingsInternalAction`, `togglePinSpeciesLandingAction`, `setSnapshot((prev) => (prev ? { ...prev, settings: updated } : prev))` — *The ref alone is not enough: settings must also reach the rendered tree, and the one line that does it is easy to lose in a rewrite.*
- `src/hooks/useWorkspaceStore.ts` must contain `useSettingsActions({` — *A second inline settings-writer would drift from the tested protocol (rev bump, outbox diff, both snapshot copies).*
  - Forbidden regression: `const updateSettingsInternal = useCallback(`

**Restoration Playbook if Overwritten:**
1. Settings writes always: bump `_rev`, write the adapter, record the field diff, mirror `defaultGenerations`, update ref AND render state, then toast unless silent.
2. `updateSettingsInternal` is the queue-already-held variant; `updateSettings` wraps it in `enqueueStoreMutation`. Callers inside another queued task must use the internal one.
3. The landing pin is just a settings patch plus a message; the pinned comparison is case-insensitive via `isSameSpecies`.

## 2026-11-29 — Species Profile Writes Get Their Own Slice
Why:        Saving a target-weight curve, saving a memo pad and deleting a species were three near-identical inline write protocols in the store, and the delete path mixed user-facing guards with cleanup that is easy to forget (clearing a landing pin…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileWrites.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileWrites.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSpeciesProfileWrites.ts` must contain `export async function deleteSpeciesProfileAction`, `countAllSpeciesRecords`, `goHome` — *Removal must keep its records guard, and the slice may never import from the store it is split out of — that is the cycle the narrowed `goHome` port exists to avoid.*
  - Forbidden regression: `from '../../hooks/useWorkspaceStore'`
- `src/hooks/useWorkspaceStore.ts` must contain `useSpeciesProfileWrites({` — *A second inline delete would bypass the safety snapshot and the pin cleanup that the removal path owns.*
  - Forbidden regression: `const deleteSpeciesProfile = useCallback(`

**Restoration Playbook if Overwritten:**
1. Species writes always bump the revision, record the field diff and reload; the delete path uses `__delete__` outbox ops instead.
2. Never remove a species with records or the last one; always take `saveSafetyRollingBackup` first.
3. After a removal: clear the landing pin when it named this species, and fall back to another species plus `home` when the active one was removed.

## 2026-11-29 — Ledger Prose Stops Moving the Code Budgets
Why:        Every recorded fix adds its prose to the improvement registry, and because that chunk counted as code, every fix also needed a measured raise of `largestChunkKiB` and `precacheKiB`.…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/chunk-budget.json` must contain `"dataChunks"`, `"improvement-registry"`, `"dataChunkKiB"`, `"dataChunkKiB"` — *Without the declaration the registry prose silently re-enters the code budgets and the per-entry raise treadmill returns.*
- `scripts/verify-chunk-graph.ts` must contain `isDataChunk`, `dataChunkKiB`, `no data chunks declared` — *The exclusion must stay implemented — and declaring no data chunk is an error, not a default — or the split is cosmetic.*

**Restoration Playbook if Overwritten:**
1. Data chunks are named by base name (hash stripped) in `dataChunks`; a chunk listed there is excluded from `largestChunkKiB` and `precacheKiB` and measured by `dataChunkKiB` (plus `dataPrecacheKiB` when it is precached) instead.
2. The registry is cached on first use, not precached (IMP-243); never put it back into the precache to make these numbers move, and never count it as code again.
3. Code caps stay at exact measured values; only the data allowance carries headroom, and it is the one to widen when prose genuinely grows.

## 2026-11-29 — Emit Each Registry Part as Its Own Lazy Data Chunk
Why:        The data-chunk split stopped ledger prose from moving the code budgets, but the whole ledger still arrived in one chunk when diagnostics opened. The parts should load as their own chunks so no single file carries every entry and the data…
Changed:    `vite.config.ts`, `scripts/chunk-budget.json`
Status:     active

**Automated Invariants Checked:**
- `vite.config.ts` must contain `'improvement-registry-part-01'`, `'improvement-registry-part-05'` — *Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.*

**Restoration Playbook if Overwritten:**
1. A sixth part needs a matching chunk rule with the same priority and the `improvement-registry-part-06` name, so the data-chunk prefix and precache ignore still cover it.
2. Never move the facade or `ledgerContract` into a part chunk: that was the split that failed chunk init before.

## 2026-11-30 — The Suggestions Backlog Protection Is Now a Checked Invariant
Why:        The backlog was marked never-delete with a line-1 flag and a prose note, but nothing failed if a sync or cleanup pass dropped them; `verify:plans` only ever saw an empty backlog. The protection was a comment, not a check.
Changed:    `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `docs/plans/suggestions-backlog.md` must contain `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->`, `this file is permanent project documentation` — *The line-1 marker is what keeps an automated sync from deleting the file; the note is what keeps a human from clearing it.*

**Restoration Playbook if Overwritten:**
1. Put `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->` back on line 1 of `docs/plans/suggestions-backlog.md`.
2. Restore the **Protection Flag** note: this file is permanent project documentation, never a finished `handoff-*` / `plan-*` file to delete, and an empty list is its correct resting state.
3. Removing completed items from the list below is still the only edit that empties it; never delete, move, rename or clear the file itself.

## 2026-11-30 — The Crash Log Stays Capped While the App Is Open
Why:        The 500-entry and 3/7/14-day crash-log caps looked enforced, but only at boot and on a settings change, so an app left open for days kept appending to IndexedDB with nothing pruning it. A "bounded" log was bounded by the next restart.
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerWritePruning.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/crashLogger.ts` must contain `RETENTION_PRUNE_EVERY_N_WRITES`, `scheduleRetentionPrune()`, `retentionPruneInFlight` — *Without the write counter the prune runs only at boot and on a config change, so a long session grows past the cap again.*
- `src/storage/__tests__/crashLoggerWritePruning.test.ts` must contain `prunes the IndexedDB store back to the 500-entry cap`, `drops entries older than the retention window without waiting for a restart` — *Both limits need a test that keeps logging inside one session — a boot-time prune passes a weaker test.*

**Restoration Playbook if Overwritten:**
1. Every verbose-store write calls `scheduleRetentionPrune()`, which prunes once the counter reaches `RETENTION_PRUNE_EVERY_N_WRITES` (25) and no prune is already in flight.
2. Keep the boot prune in `installGlobalCrashHandlers` and the config-change prune in `updateDiagnosticConfig`; the write counter supplements them, it does not replace them.
3. The ring buffer already trims itself on every write; this counter is about the IndexedDB store, which is where a long session accumulates entries.

## 2026-11-30 — Species Backups and Migration Leave the Store Function
Why:        Downloading one species as a dated ZIP and moving animals to another species were the last two species-wide actions still inline in the 5,900-line store hook, so the only way to test either without a mounted React store was an end-to-end…
Changed:    `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesBackupAndMigration.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` must contain `export async function migrateAnimalsSpeciesAction`, `saveSafetyRollingBackup(currentSnapshot)`, `replaceSnapshot(result.snapshot)` — *A whole-species rewrite must take the safety snapshot first and never import the store it was split out of.*
  - Forbidden regression: `from '../../hooks/useWorkspaceStore'`
- `src/hooks/useWorkspaceStore.ts` must contain `useSpeciesBackupAndMigration({` — *A second inline migration would skip the safety snapshot and the selection cleanup the slice owns.*
  - Forbidden regression: `const migrateAnimalsSpecies = useCallback(`

**Restoration Playbook if Overwritten:**
1. Species export hydrates the rendered snapshot with its photos, builds the ZIP off-thread and downloads it; it must never write to the workspace.
2. Migration is one queued task: safety snapshot, `migrateAnimalsToSpecies`, `replaceSnapshot`, snapshot-level outbox delta, then clear any selection that changed species, reload and toast.
3. The ZIP builder and `speciesMigration` stay on dynamic imports; making either static changes the boot chunk graph.

## 2026-11-30 — Entity Adapters and Their CRUD Calls Leave the Store Function
Why:        The animal, photo and cage write paths were still wired by hand inside the 5,700-line store hook: three adapter facades, the two animal CRUD sub-hooks and the conflict-alert acknowledgements sat between the species migration block and the…
Changed:    `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/entityAdapters.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useEntityAdapters.ts` must contain `export async function ignoreAnimalConflictsAction`, `export async function restoreAnimalConflictAlertAction`, `export async function assignAnimalToCageAction` — *The conflict and location writes must stay plain port-driven functions that never import the store they were split out of, or the test path and the store path drift apart again.*
  - Forbidden regression: `from '../../hooks/useWorkspaceStore'`
- `src/hooks/useWorkspaceStore.ts` must contain `useEntityAdapters({` — *A second inline conflict handler would write the animal without the summary recomputation the slice owns.*
  - Forbidden regression: `const ignoreAnimalConflicts = useCallback(`

**Restoration Playbook if Overwritten:**
1. Conflict acknowledgements merge or drop kinds, recompute the conflict summary for the row, then write, record the outbox diff, reload and toast; never skip the summary or the reload.
2. The three adapter facades stay `useMemo` with only `adapterRef` in the dependency list: their identity must not move when the adapter instance is replaced on a reload.
3. Cage save/delete stay on `entityCrudController`; anything with cross-entity effects (feed batches, show legs) belongs in its own controller, not here.

## 2026-11-30 — Breeding Writes and the Task Save Leave the Store Function
Why:        The breeding section of the store hook still wired the six-method breeding adapter by hand, called `useBreeding`, and carried the task save with its calendar hand-off, so the one place a new chore is offered to Google Calendar was only…
Changed:    `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/breedingAndTasks.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useBreedingAndTasks.ts` must contain `export async function saveTaskAction`, `afterSave: async ({ row: task, prev, snapshot: currentSnapshot })`, `export function downloadOfflineIcsForTasksAction` — *The calendar hand-off only exists on a new dated chore; loosening that condition would re-offer every saved chore to the calendar, and the export path must stay one shared…*
- `src/hooks/useWorkspaceStore.ts` must contain `useBreedingAndTasks({` — *A second inline task save would drop the calendar hand-off or the queue/revision/outbox order the controller guarantees.*
  - Forbidden regression: `const saveTask = useCallback(`

**Restoration Playbook if Overwritten:**
1. A new chore with a due date is offered to the calendar only when `autoAddNewTasks` and `includeManualTasks` are both on: Google Calendar queues a confirmation when online, everything else downloads the `.ICS` with the offline fallback copy.
2. Breeding cascades stay in `useBreeding`; this slice only supplies the adapter facade, the species and the pending-calendar setter, so a cascade change belongs there, not here.
3. `downloadOfflineIcsForTasks` is shared with the calendar screen: keep it one function and keep its `cancelled` branch silent apart from the cancel notice.

## 2026-11-30 — Workspace Store Split: Species Purges and Task Calendar Surface
Why:        Q7 of the code-spaghetti audit left `useWorkspaceStore` as one 6,030-line function, and the coverage handoff still had three species-purge actions no test file named.…
Changed:    `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesDataActions.test.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSpeciesDataActions.ts` must contain `seedAllPredefinedSpeciesAction`, `deleteSpeciesNonTestingDataAction`, `deleteAllSpeciesRecordsAction` — *The three purges must stay named exports so the coverage suite can drive them without mounting the store.*
- `src/hooks/workspaceStore/useTaskCalendarActions.ts` must contain `confirmGoogleCalendarSyncAction`, `rescheduleTaskAction` — *Splitting the calendar surface must not move delivery back into the store.*

**Restoration Playbook if Overwritten:**
1. A slice takes the shared `SliceCorePorts` bundle and adds only its own narrow adapter port; never pass the 86-member `StorageAdapter` into a slice.
2. Whole-snapshot actions keep using `replaceSnapshot` and share the removed-photo and cleared-selection cleanup helpers; record-level actions keep the revision → outbox → reload order.
3. Keep the dynamic imports for sample data, scheduler and the Google client so the store’s eager graph does not grow.
4. After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.

## 2026-11-30 — Workspace Store Split: Shows, Collections and Sync Surface
Why:        The last three groups still inside `useWorkspaceStore` were the show/feed writes, the dozen record collections that all share one save/delete shape, and every device-transfer action.…
Changed:    `src/hooks/workspaceStore/useShowAndFeedActions.ts`, `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useShowAndFeedActions.ts` must contain `saveShowAction`, `applyShowLegDeltasAction` — *A show placement and its leg deltas must stay one action, so a save can never publish legs that disagree with the placement.*
- `src/hooks/workspaceStore/useCollectionActions.ts` must contain `saveLedgerEntry`, `importBackupArchiveBytes` — *Every collection save still goes through the same revision → outbox → reload order; backup import must stay in this slice so it keeps using the same queue.*
- `src/hooks/workspaceStore/useSyncActions.ts` must contain `importDeltaOperations`, `createAndVerifyPreUpgradeBackup` — *The delta import is the only writer of remote operations and the pre-upgrade backup is the only path that verifies before it promises safety.*

**Restoration Playbook if Overwritten:**
1. Slices take the shared `SliceCorePorts` bundle and add only their own narrow ports; never pass the 86-member `StorageAdapter`.
2. The sync slice never owns the write queue: `enqueueStoreMutation` and the outbox helpers arrive through `SliceCorePorts`, so retry policy has one home.
3. The background scheduler ref is published by one effect; keep it next to the `useSyncActions` call so it cannot read the scheduler before the call runs.
4. After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.

## 2026-11-30 — Module Status Is the Single Visibility Gate for Screens, Routes and Chunks
Why:        The module registry listed which modules ship, but nothing read it: flipping a module to `hidden` left its navigation item, keyboard shortcut, shortcut-help row, footer hint, dashboard card, hub block and lazy route chunk all reachable.
Changed:    `src/app/appConfig.ts`, `src/app/README.md`, `src/engine/primitives/appConfig.ts`, `src/domain/deepLinkRoutes.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/hydrogen_module_gating.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/ModuleHider.ts` must contain `export function isAppRouteEnabled`, `isModuleEnabled(config, routeId)` — *One predicate is what makes a hidden module disappear everywhere; a second route list in the shell is how a card and a shortcut end up disagreeing.*
- `src/App.tsx` must contain `isAppRouteEnabled(store.route) ? store.route : ROUTES.home`, `isAppRouteEnabled(entry.route)` — *The guarded `route` is what stops a hidden screen rendering (and fetching its chunk); without it the store route wins the first render.*
- `src/components/SpeciesDashboardScreen.tsx` must contain `isAppRouteEnabled(moduleId)`, `HUB_BLOCK_MODULE_IDS` — *Cards and hub blocks are the loudest surface: a hidden module that still shows a card sends the owner to a screen the app will bounce back from.*
- `src/components/herd/HerdCareJournal.tsx` must contain `isAppRouteEnabled('healthReference')` — *The animal page is the second place a vet asks for a care guide; a hidden library must not leave a launcher that opens nothing.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `isAppRouteEnabled('healthReference') && onOpenHealthReference`, `Health Library` — *Settings exposes the library twice (header action and backup section); gating only one leaves a second door into a hidden module.*
- `src/domain/deepLinkRoutes.ts` must contain `isRouteEnabled?: (route: DeepLinkableRouteName) => boolean` — *A `?route=` link to a shelved screen must be rejected at resolution, before the shell has a route to normalise.*

**Restoration Playbook if Overwritten:**
1. Keep `isAppRouteEnabled` as the only route-visibility check; add a new screen by registering its module id in `src/app/appConfig.ts` instead of branching in `App.tsx`.
2. A module id doubles as its workspace route id, so `isAppRouteEnabled('bench')` and `moduleEnabled('bench')` answer the same question.
3. A module with no route (the wiki library, the binder print modal) needs a launcher gate wherever it opens; the route guard cannot see it.
4. Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.

## 2026-11-30 — The Pages Publication Pipeline Is a Gated Invariant, Not Prose
Why:        In the home repository this code publishes the live Pages site on `release`, and `deploy-pages.yml` is Bun-only because an npm/Node switch broke Pages builds before.…
Changed:    `scripts/verify-pages-publication.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-pages-publication.ts` must contain `oven-sh/setup-bun@v2`, `actions/deploy-pages@v4`, `workflow_dispatch` — *The gate must keep requiring Bun, the Pages deploy action and a real manual dispatch trigger, or the guardrail can be emptied while still passing.*
- `.github/workflows/deploy-pages.yml` must contain `oven-sh/setup-bun@v2`, `bun install`, `bun scripts/verify-site-identity.ts` — *The live Pages workflow must keep Bun and its site-identity step: an npm/Node switch is what broke Pages builds before.*

**Restoration Playbook if Overwritten:**
1. Keep Bun and the three Pages actions in `deploy-pages.yml`; if Pages ever moves to Actions-only permanently, change the workflow and this gate together in a request that names them.
2. Never modernise the Pages path to npm/Node - that switch is what broke Pages builds before.

## 2026-11-30 — Storage Housekeeping Is Its Own Store Slice
Why:        The photo-footprint, health-repair and database-reset actions are the most destructive code in `useWorkspaceStore`, each writing behind a safety backup, yet they sat inline in the god hook and only the diagnostics panel calls them.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts`, `src/hooks/__tests__/diagnosticsMaintenance.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `useDiagnosticsMaintenance({`, `resetSelections: () => {` — *The store must delegate maintenance to the slice and keep the reset-selection wiring, or a clean rebuild leaves a stale selected animal.*
  - Forbidden regression: `const analyzePhotoStorageFootprint = useCallback(`
- `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` must contain `export interface DiagnosticsMaintenanceStoragePort`, `purgeCorruptedCachesAndRecoverAction`, `rebuildCleanDatabase`, `saveSafetyRollingBackup` — *The destructive actions, their safety backup and the clean-rebuild path must stay in the slice; dropping the port would push adapter calls back inline.*
- `src/hooks/__tests__/diagnosticsMaintenance.test.ts` must contain `pruneOrphanAnimalPhotosAction`, `purgeCorruptedCachesAndRecoverAction` — *The orphan-prune and cache-recovery paths are the only proof those destructive branches stay exercised.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *This is the newest measurement; the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. Keep the store delegating to `useDiagnosticsMaintenance`; if a maintenance action grows state of its own, add it to the slice and widen the port, not the store.
2. Every action here must keep taking a safety rolling backup before a destructive write, and the photo modules must stay dynamically imported so the boot chunk graph does not grow.

## 2026-11-30 — Species Selection Is a Derived, Tested Slice
Why:        The species view every screen consumes was derived inline in `useWorkspaceStore` across two banner sections, so the isolation rules — which route counts as outside a species, which records belong to it, which animal gets a COI figure —…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSpeciesSelection.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/__tests__/speciesSelection.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `useSpeciesSelection({`, `extends SpeciesBaseData`, `export type { WorkspaceRoute } from` — *The store must delegate species derivation and keep the public route/type re-export, or screens importing WorkspaceRoute from the store break.*
  - Forbidden regression: `const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);`
- `src/hooks/workspaceStore/useSpeciesSelection.ts` must contain `buildSpeciesBaseData`, `buildSpeciesConflictSummary`, `buildSpeciesCoiMap`, `NON_SPECIES_ROUTES` — *The three builders are the only place species isolation and the COI targeting rules live; inlining them back into the store removes the tests that pin them.*
- `src/hooks/workspaceStore/workspaceRoutes.ts` must contain `export type WorkspaceRoute`, `export const NON_SPECIES_ROUTES` — *Route vocabulary must stay a leaf module; importing it from the store would close the slice-to-store cycle again.*
- `src/hooks/__tests__/speciesSelection.test.ts` must contain `buildSpeciesBaseData`, `buildSpeciesConflictSummary`, `buildSpeciesCoiMap` — *These fixtures are the only proof that a non-species route returns empty collections and that a duplicate tattoo counts as an active conflict.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. Keep the three builders pure and port-free; if the store needs a new derived collection, add it to `SpeciesBaseData` and its selector here rather than in the store.
2. Never import `useWorkspaceStore` from a slice: shared route vocabulary belongs in `workspaceRoutes.ts`, because a slice-to-store import closes a cycle the layer gate rejects.

## 2026-11-30 — Any Registered Module Can Be Hidden, Framework or Content
Why:        The owner needs to ship a build with half-finished modules switched off while the code stays in place, so the hiding unit cannot reserve some ids — every registration, framework or content, route-backed or not, has to answer to `status:…
Changed:    `src/app/appConfig.ts`, `src/App.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/ModuleHider.ts` must contain `APP_MODULES.some(`, `module.status === 'active'`, `LEGACY_FEATURE_MODULE_IDS.map` — *The legacy switches must stay a render of the registry; a second hardcoded `enabled: true` is how a hidden module keeps answering on.*
- `src/App.tsx` must contain `const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined` — *One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.*
- `src/components/routes/home.tsx` must contain `onOpenImportExportHub={openHubDoor}` — *One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.*
- `src/components/__tests__/moduleGating.render.test.tsx` must contain `isModuleEnabled(config, moduleId)`, `pre-registry feature switches` — *The sweep is the proof that hiding is category-blind; it fails the moment a registration is exempted or the two switches drift apart.*

**Restoration Playbook if Overwritten:**
1. Never add a `hideable` flag, an always-on list or a category exception: a module the owner cannot hide is a module that cannot ship half-finished.
2. Read every new module-owned launcher through `isAppRouteEnabled` or an opener derived from it, and pass `undefined` instead of a callback that no-ops.
3. Keep `features` derived from `APP_MODULES`; if a legacy caller needs a new switch, register the module instead of adding a fourth list.
4. Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.

## 2026-11-30 — Backup Hydration Is Its Own Tested Slice
Why:        Backup status, export hydration, the native-vault mirror and the pre-destructive safety snapshot sat in the store between the species derivation and the pedigree lookup.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupExports.ts`, `src/hooks/__tests__/backupExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `useBackupExports({`, `Pedigree neighbourhood lookup` — *The store must delegate backup hydration and keep the pedigree section boundary, or two copies of the export path drift.*
  - Forbidden regression: `const hydrateSnapshotForExport = useCallback(`
- `src/hooks/workspaceStore/useBackupExports.ts` must contain `hydrateSnapshotForExportAction`, `saveSafetyRollingBackupAction`, `mirrorSnapshotToNativeVaultIfWrappedAction` — *These three functions are the only export/safety path; inlining them back removes the blank-target and no-bridge tests that pin the fallbacks.*
- `src/hooks/__tests__/backupExports.test.ts` must contain `hydrateSnapshotForExportAction`, `saveSafetyRollingBackupAction` — *The blank-target fallback and the three-copy safety write are the parts most likely to be broken by an innocent refactor.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. Keep both backup writers in this slice: an export that skips `hydrateSnapshotForExport` loses full-res photos, and a destructive action that skips `saveSafetyRollingBackup` has no undo.
2. A missing native bridge must stay a soft no-op; only the rolling and OPFS copies decide whether a backup succeeded.

## 2026-11-30 — Pedigree Lookup Is Its Own Slice
Why:        Loading a pedigree walked three storage tiers inline in the store — the adapter recursion, the bounded LRU of ancestors and the OPFS archive bundles — and the same function also drove the branch-ancestor check.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/usePedigreeLookup.ts`, `src/hooks/__tests__/pedigreeLookup.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `usePedigreeLookup({`, `Snapshot reload` — *The store must delegate pedigree lookup and keep the reload boundary, or two ancestor-cache owners drift apart.*
  - Forbidden regression: `const loadPedigreeNeighborhood = useCallback(`
- `src/hooks/workspaceStore/usePedigreeLookup.ts` must contain `loadPedigreeNeighborhoodAction`, `checkPedigreeBranchesHaveAncestorsAction`, `loadedArchiveKeysRef` — *The three-tier lookup and the once-per-session archive rule live here; inlining them back removes the tests that pin the fallbacks.*
- `src/hooks/__tests__/pedigreeLookup.test.ts` must contain `loadPedigreeNeighborhoodAction`, `checkPedigreeBranchesHaveAncestorsAction` — *The depth clamp, SQL delegation and in-memory parent fallback are the parts a refactor can silently change.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. Keep the adapter recursion first and the snapshot walk as its fallback; removing either breaks offline pedigrees.
2. Keep the archive-key set in the store: reading the same OPFS bundle twice per session is the regression this slice exists to prevent.

## 2026-11-30 — Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window
Why:        The diagnostics store promised 3/7/14-day retention while two of its own writers filled it: the 30-second heap sampler logged a fresh warning on every tick above 75%, and the 5-minute verbose heartbeat was persisted as a `memory` entry, so…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `docs/code-spaghetti-audit.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/crashLogger.ts` must contain `PRESSURE_LOG_COOLDOWN_MS`, `shouldLogPressureSample`, `MAX_IN_MEMORY_DEBUG_ENTRIES`, `RETENTION_PRUNE_EVERY_N_WRITES`, `store.index('timestampMs')` — *Removing any one of these puts the heartbeat and the 30-second sampler back in front of real errors in a 500-entry window, or returns the prune to a full-store read.*
- `src/domain/supportBundle.ts` must contain `mailto:${email ? encodeURIComponent(email) : ''}`, `none configured` — *The draft must keep opening with an empty To field while no support address exists, and must say so in the body.*

**Restoration Playbook if Overwritten:**
1. Pressure logs are edge-triggered: a band change logs immediately, a repeat waits out the 10-minute cooldown, and a quiet sample never resets the band (that would flap around the 75% threshold).
2. Debug-level entries are memory-only by design; `listDiagnosticLogs()` merges the 30-entry buffer back in, so the diagnostics screen and the support bundle still show the trend without spending a persisted slot.
3. The entry cap is enforced by an index cursor walk from the newest end on every prune; never reintroduce `getAll()` pruning, which reads megabytes at the cap.
4. No support address is configured yet: the draft is intentionally unaddressed (the address is a framework/hosting concern, not an app constant), and the body tells the user to add the one they were given.

## 2026-11-30 — Framework Capabilities Are Gated Inside the Hub and Settings
Why:        The owner ships builds with half-finished import/export, sync and calendar capabilities switched off, so hiding one of those modules has to remove its panels, tabs and buttons — not just its route — or a shelved feature stays runnable from…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/components/SchedulerGantt.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `docs/code-spaghetti-audit.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/ImportExportHubScreen.tsx` must contain `const EXPORTER_MODULE_IDS`, `const csvImportEnabled = isAppRouteEnabled('csv-importer')`, `const peerSyncEnabled = isAppRouteEnabled('p2p-sync')` — *The hub is where every framework capability becomes a button; a predicate missing here leaves a hidden module fully usable.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `const calendarModuleEnabled = isAppRouteEnabled('ics-calendar')`, `const peerSyncModuleEnabled = isAppRouteEnabled('p2p-sync')` — *Settings holds the second door into the calendar and sync modules; gating only the hub would leave its subunit and preview notice behind.*
- `src/components/SchedulerGantt.tsx` must contain `p2pSyncEnabled?: boolean`, `p2pSyncEnabled && showP2pDrawer` — *The scheduler drawer pairs devices over the LAN; leaving it ungated keeps the peer-sync module reachable from a content screen.*
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `ImportExportHubScreen framework-module gating`, `HIDDEN_MODULES.add('csv-exporter')` — *The test is what proves a framework flip reaches the hub instead of only unmounting its route.*

**Restoration Playbook if Overwritten:**
1. Gate a new framework capability at the surface that renders it, not only at its route: the hub and Settings never pass through route resolution.
2. Map a new external exporter to its owning module in `EXPORTER_MODULE_IDS`; an unmapped card falls back to `importExport` and survives its module being hidden.
3. Keep native JSON/ZIP/SQLite backup and restore ungated: hiding a format module must never remove the owner’s disaster recovery.
4. Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.

## 2026-11-30 — Store Facades Get Their First Consumer
Why:        The nine store facades covered the whole store surface and were imported by nothing, so App.tsx still wired the species dashboard field by field and the only record of which store key feeds which callback lived in that boot-locked file.…
Changed:    `src/components/speciesDashboardStoreProps.ts`, `src/App.tsx`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

**Automated Invariants Checked:**
- `src/components/speciesDashboardStoreProps.ts` must contain `export function buildSpeciesDashboardScreenProps`, `from '../hooks/workspaceStore/storeFacades'` — *The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the dashboard.*
- `src/components/routes/dashboard.tsx` must contain `buildSpeciesDashboardScreenProps({` — *The shell passes the builder its sources, not the 46 dashboard attributes; a hand-wired block coming back is the state this entry replaces.*
  - Forbidden regression: `onCompleteBreedingTask={store.completeBreedingTaskWithOutcome}`
- `src/hooks/workspaceStore/useTaskCalendarActions.ts` must contain `from './useBreedingAndTasks'` — *One .ICS implementation only: the calendar slice imports the shared function instead of carrying its own copy.*
  - Forbidden regression: `function downloadOfflineIcsForTasksAction`

**Restoration Playbook if Overwritten:**
1. A screen props builder lives in `src/components/` and takes the facade Picks plus the shell callbacks; `src/app/` cannot host it because app may not import hooks or components.
2. `downloadOfflineIcsForTasksAction` lives in `useBreedingAndTasks.ts`; the calendar slice and the task lists both import it, so a message change happens once.
3. Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever the dashboard block changes, then re-run `npm run build` and `npm run verify:chunks`.

## 2026-11-30 — Backup File Transfers Are Their Own Slice
Why:        The last four backup entry points — platform import apply, SQLite export, pre-restore inspection and SQLite import — were inline in a store that already delegated every backup meta, rolling copy and sync action.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/__tests__/backupFileTransfers.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `useBackupFileTransfers({`, `Backups, restores and wipe recovery` — *The store must delegate the four file entry points and keep the backups section marker, or the import and export paths grow back inline.*
  - Forbidden regression: `const exportSqliteBytes = useCallback(`
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` must contain `exportSqliteBytesAction`, `inspectSqliteRestoreBytesAction`, `importSqliteBytesAction`, `Pre-SQLite-import safety snapshot` — *The empty-export guard and the pre-import safety snapshot are the only things standing between a bad file and the herd; they live here with the tests that pin them.*
- `src/hooks/__tests__/backupFileTransfers.test.ts` must contain `Blocked empty SQLite export`, `saveSafetyRollingBackup` — *The guard, the safety-backup ordering and the failure path are the parts a refactor can silently drop.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. The empty-export guard compares the serialized animal count with the live snapshot; dropping it ships a blank database over a full herd when a save is still in flight.
2. A SQLite import replaces the workspace, so the safety rolling backup must be written before the adapter is asked to accept the bytes; a platform import is a merge and relies on the conflict resolver instead.
3. `exportSqliteBytes` waits for the write queue first — that wait is the reason the empty-export guard rarely fires in practice, not an alternative to it.

## 2026-11-30 — Admin Page: The Hide List Read Back as a Chart
Why:        Before publishing a Pages release the owner flips modules to `hidden` in `src/app/ModuleHider.ts` so half-finished work ships dark, but nothing showed what the registry actually contained: the id list, what each module does, whether it is…
Changed:    `src/components/AdminScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/app/adminModuleReference.ts`, `src/app/__tests__/adminModuleReference.test.ts`, `src/app/ModuleHider.ts`, `src/app/README.md`, `src/components/README.md`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/adminModuleReference.ts` must contain `ADMIN_MODULE_REFERENCE`, `buildAdminModuleChart`, `Is this even a thing?` — *The Admin chart must keep deriving from the registry (`ADMIN_MODULE_REFERENCE` + `buildAdminModuleChart`) and keep the third hide outcome spelled as the release question it…*
- `src/app/moduleHiderIds.ts` must contain `export type AppModuleId`, `'admin',` — *`AppModuleId` is what makes the chart impossible to leave incomplete, and `admin` must stay in the framework list so the page appears in its own hide list instead of being an…*
- `src/components/routes/index.tsx` must contain `admin: adminRoute` — *The admin cluster’s route ids stay in the one route table, so hiding one word still removes the pages it owns instead of leaving orphan doors.*
- `src/components/routes/admin.tsx` must contain `AdminScreen` — *Admin keeps its screen and door handlers in its own route module, so the chart of the hide list is still reachable without the shell naming it.*

**Restoration Playbook if Overwritten:**
1. The chart is a view of the registry, never a second list: add or remove a module in `FRAMEWORK_MODULE_IDS` / `CONTENT_MODULE_IDS` and `tsc` fails until `ADMIN_MODULE_REFERENCE` has exactly one matching row.
2. The Admin page must stay read-only. It documents the hide list so a release review can see it; a toggle that writes visibility would split the one-word edit the workflow depends on and desynchronise it from the reviewed diff.
3. New admin tools are cards on this screen with their own route, not new tabs inside Settings; the Settings launcher is gated on `isAppRouteEnabled('admin')` so hiding the module removes both.
4. Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.

## 2026-11-30 — The Hide List Becomes the Module Hider, With a Written Contract
Why:        One concept had four names — `appConfig.ts`, `APP_MODULES` with `status: hidden`, `isModuleEnabled` / `isAppRouteEnabled`, and “the hide list” in the new Admin copy — so the owner could not recall what it was called and a second hide…
Changed:    `src/app/ModuleHider.ts`, `src/app/README.md`, `src/app/adminModuleReference.ts`, `src/app/index.ts`, `src/app/pedigreeAppConfig.ts`, `src/app/pedigreeAppWiring.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/ModuleHider.ts` must contain `MODULE_HIDER_BEHAVIOUR`, `Hiding is a **surface** switch` — *The name and the contract are the point: hiding removes surfaces and never module code, and `MODULE_HIDER_BEHAVIOUR` is the copy the page and the README both render.*
- `src/components/ModuleReferenceScreen.tsx` must contain `MODULE_HIDER_BEHAVIOUR`, `Hiding removes`, `Hiding leaves alone` — *The page must render the behaviour lists rather than restating them, or it will drift from the Module Hider it is describing.*
- `src/app/README.md` must contain `## The Module Hider`, `**Hides:**`, `**Keeps:**` — *A folder README is where the next reader looks for the difference between hiding and disabling; both halves must stay named.*
- `src/app/adminModuleReference.ts` must contain `MODULE_HIDER_BEHAVIOUR`, `neither served nor precached` — *The contract is prose, so it lives with the other chart copy on the lazy Admin route; moving it back into `ModuleHider.ts` adds it to the boot chunk, which is what the split…*

**Restoration Playbook if Overwritten:**
1. Keep the two-sided contract in `MODULE_HIDER_BEHAVIOUR`: if a later change starts dropping a hidden module's chunk from the build, the `keeps` list changes in that commit or the README becomes a lie.
2. The Admin page and the README are a read-back of the Module Hider, never a second switch — hiding stays one word in `src/app/ModuleHider.ts` so the release diff reviews it.
3. `@engine/primitives/appConfig` stays content-agnostic; the Module Hider is an app-layer name, not an engine contract.

## 2026-11-30 — Admin Owns the Prompts Directory and the Suggestion Backlog
Why:        The owner wants the admin surfaces to be one switch: with the module that holds the Admin pages hidden, the Prompts Directory and the Suggestion Backlog should go with it, together with anything else that is only for their own use or a…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/app/__tests__/moduleHider.test.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `MODULE_OWNERS`, `prompts: 'admin',`, `suggestions: 'admin',` — *The ownership map is the single switch: a reader must be able to see which cluster follows `admin` without reading the shell.*
- `src/app/adminModuleReference.ts` must contain `Follows Admin`, `Suggestion Backlog it owns` — *The chart is what a release review reads, so the owned rows must say they follow Admin instead of implying their own status is the whole answer.*
- `src/components/AdminScreen.tsx` must contain `all three screens and their shortcuts together` — *The page states that the toolkit is one cluster; without that sentence a reader would expect hiding `prompts` alone to be the way to take it down.*

**Restoration Playbook if Overwritten:**
1. Ownership lives in `MODULE_OWNERS`, not in the engine contract: a child is open only while its owner is, so one word in `FRAMEWORK_MODULE_IDS` closes the whole cluster.
2. Do not re-add a Settings launcher for an owned screen — Admin is the one entry point, which is what makes the single switch true.
3. Any surface that can open an owned screen must read `isAppRouteEnabled` for it (Developer does), or hiding the owner leaves a dead button behind.

## 2026-11-30 — Herd Registry Props Builder, and Tests for the Facade Seam
Why:        The herd registry was the second screen wired field by field in `src/App.tsx` — 37 attributes, three of them adapters and a settings patch — and the first builder had no test, so the two things a type cannot catch there (which species name…
Changed:    `src/components/herdScreenStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

**Automated Invariants Checked:**
- `src/components/herdScreenStoreProps.ts` must contain `export function buildHerdScreenProps`, `from '../hooks/workspaceStore/storeFacades'` — *The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the herd registry.*
- `src/components/routes/index.tsx` must contain `ROUTE_VIEWS` — *The shell passes the builder its sources, not the herd registry attributes; the hand-wired block coming back is the state this entry replaces.*
  - Forbidden regression: `requestedConflictFocusNonce={store.requestedHerdConflictNonce}`
- `src/components/__tests__/speciesDashboardStoreProps.test.tsx` must contain `toHaveBeenCalledWith(SPECIES`, `showHomeSummaryGrid: false }, { silent: true }` — *The species forwarding and the silent settings patch are the two wrappers a type cannot protect; the test is what stops them drifting.*

**Restoration Playbook if Overwritten:**
1. Screen props builders live in `src/components/` and take only the facades that screen reads; a screen that reads no shell key leaves the shell facade out of its input type.
2. Pin adapter behaviour with spies typed through `vi.fn<SpeciesDashboardStore['key']>()` against a mounted store, never against a cast stub.
3. Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.

## 2026-11-30 — The OPFS Leaf Helpers Skip the App Facade
Why:        The structural-debt handoff names `opfsTempStream` as the single module behind most of the circular chunk edges, because every storage consumer that only wanted `isOpfsSupported` or the safe close/flush helpers imported the Pedigree…
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/archiveAndImport.worker.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/localSyncChannels.ts` must contain `safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream'` — *The sync channel only closes and flushes handles; reaching those helpers through the app facade is what put pedigree domain code on its side of the chunk boundary.*
- `src/storage/storageProtection.ts` must contain `import { isOpfsSupported } from '@engine/storage/opfsStream'` — *A storage guard that asks one capability question must not pull the entry chunk in to answer it, so the probe comes from the engine leaf.*

**Restoration Playbook if Overwritten:**
1. Leaf helpers live in `@engine/storage/opfsStream`; the app facade `src/storage/opfsTempStream.ts` is for the temp-file API that needs pedigree UUIDs, so a consumer that needs only capability or handle hygiene imports the engine directly.
2. A ratchet row is deleted in the same change that removes its cycle; never re-add one because a later edit made the facade look convenient again.
3. Boot is untouched by this slice: re-run `npm run build && npm run verify:chunks` after a repoint and compare 31 chunks / 1,216 KiB before touching `scripts/chunk-budget.json`.

## 2026-11-30 — The Verify Sweep Runs the Suite Once, Locally and in CI
Why:        `npm run verify` ran the whole vitest suite as `npm test` and then again inside `verify:coverage`, and `ci.yml` repeated the same pair, so every sweep spent about half its time executing the same files twice for one coverage number.
Changed:    `.github/workflows/ci.yml`, `package.json`, `AGENTS.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `npm run lint && npm run verify:improvements`, `npm run verify:coverage` — *One test execution per sweep: the coverage gate already runs every test file, so the verify chain must not call the bare test script again.*
  - Forbidden regression: `npm run lint && npm test &&`
- `.github/workflows/ci.yml` must contain `npm run verify:coverage`, `npm run verify:improvements` — *CI still has to run the suite and block a merge on a failing test; the coverage step does both in one execution.*
  - Forbidden regression: `run: npm test`
- `AGENTS.md` must contain `with the full suite running once inside `verify:coverage`` — *The documented shortcut has to describe what the sweep actually runs, or the next reader reintroduces the second run.*
- `scripts/chunk-budget.json` must contain `"chunkCount"`, `"staticEdges"`, `"largestChunkKiB"`, `"precacheKiB"`, `"maxKiB"`, `"dataChunkKiB"` — *Every registry entry grows the data chunk, so the ceiling is re-measured here whenever an entry lands; the numbers stay shapes so the next entry does not break them.*

**Restoration Playbook if Overwritten:**
1. Keep one test execution per sweep. A plain suite run is `verify:coverage`; do not reintroduce a bare `npm test` beside it in either the verify chain or `ci.yml`.
2. A new gate belongs in the verify chain and as its own `ci.yml` step, but never as a second full suite run — the coverage gate already executes every test file.

## 2026-11-30 — The Plan Status Is One Line, Not a Name List
Why:        The owner reads the chat title and the first lines on a phone, half a screen wide. The startup status listed every open plan filename on every reply, which cost tokens each turn and still left one question unanswered: which handoff is this…
Changed:    `scripts/verify-plans.ts`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-plans.ts` must contain `PLANS mine=`, `--mine`, `--verbose` — *The default output is rendered on every reply, so it carries counts and this chat's topic only; the names live behind --verbose where the tokens are worth spending.*
- `GEMINI.md` must contain `PLANS:`, `held_by:` — *The startup line is generated from the gate rather than remembered, so the protocol and the script cannot disagree about what is open or held.*

**Restoration Playbook if Overwritten:**
1. The status line stays one line: it is rendered on every reply, so a filename list belongs behind `--verbose`, never in the default output.
2. `mine` is derived from `held_by` alone; a chat that works a plan without claiming it will read `none`, so claim on the first edit and drop the hold when the plan finishes or is handed off.

## 2026-11-30 — Diagnostics Show Their Retention and Honor a Saved Support Address
Why:        The capability existed but nothing surfaced it: the panel showed a stored-log count with no cap or window beside it, the support address field was discarded on every panel reload, a cleared pressure band left the last warning dangling, and…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/crashLogger.ts` must contain `normalizeSupportEmail`, `openCursor(null, 'prev')`, `MAX_IDB_ENTRIES` — *Dropping the address normalizer or the capped cursor read brings back a discarded recipient and a full-store read.*
- `src/domain/supportBundle.ts` must contain `MAX_BUNDLE_LOG_ENTRIES` — *Without the cap a mail bundle grows with the store; 200 newest entries explain a failure without shipping everything.*

**Restoration Playbook if Overwritten:**
1. The recipient is the address the user was given, never a constant: empty stays valid and must keep opening an unaddressed draft.
2. The bundle cap belongs in `buildRedactedContext`, so text, JSON and ZIP output cannot disagree about how many rows they carry.
3. Pressure recovery is logged once per cleared band, next to the verbose heartbeat, so an episode has an end line.

## 2026-11-30 — The Sync Outbox and Conflict Log Can No Longer Grow Forever
Why:        Both IndexedDB stores in the zero-cloud sync path were append-only with no ceiling: a device that kept syncing collected every operation and every conflict, and each append or read materialised the whole store.
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/localSyncChannels.ts` must contain `MAX_SYNC_OUTBOX_OPERATIONS`, `MAX_SYNC_CONFLICT_ENTRIES`, `selectExportedOperationsToTrim`, `recordExportedSyncOperations`, `Sync Outbox Is Full` — *Removing either constant returns the store to unbounded growth, and losing the exported proof or the selector turns the trim back into data loss.*

**Restoration Playbook if Overwritten:**
1. The conflict log is a review record, not user data: keep the newest 200 and drop the oldest inside the append transaction.
2. The outbox trim may only drop local operations whose logical counter a written delta file already carried; an over-cap outbox with nothing proven exported keeps everything and warns.
3. Do not raise either cap to hide a trim: a store at the ceiling means the outbox is not draining, which is the real fault.

## 2026-11-30 — Milestones Are Progress Notes, Not Stopping Points
Why:        The handoff policy read as a checkpoint: agents paused at each milestone to run the full gates and commit, and the backlog gate was being read as a project-wide lock instead of the owner intake rule.
Changed:    `GEMINI.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `GEMINI.md` must contain `not a stopping point` — *Without this the execution policy reads as permission to halt at every milestone again.*
- `prompts/resume_backlog_plan_prompt.md` must contain `not a stopping point` — *The resume workflow is where the checkpoint wording used to make a green milestone end the run.*
- `docs/plans/suggestions-backlog.md` must contain `not a global rule` — *The gate must say it is the owner intake rule, or agents keep treating an open handoff as a lock on unrelated repair work.*

**Restoration Playbook if Overwritten:**
1. Keep the gate one-at-a-time for the owner intake of new ideas; it never blocks maintenance, tests or repairs.
2. A milestone writes progress into the handoff and the next one starts immediately; gates, registry entry and commit land once per run.

## 2026-11-30 — Developer Console Props Builder
Why:        The developer console is the one screen that can overwrite, repair and purge the whole workspace, and its wiring was the longest block left in `src/App.tsx`: 36 attributes spanning six facets of the store.…
Changed:    `src/components/developmentScreenStoreProps.ts`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

**Automated Invariants Checked:**
- `src/components/developmentScreenStoreProps.ts` must contain `export function buildDevelopmentScreenProps`, `from '../hooks/workspaceStore/storeFacades'` — *The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the developer console.*
- `src/components/routes/development.tsx` must contain `buildDevelopmentScreenProps({` — *The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.*
  - Forbidden regression: `onRepairDatabaseHealth={store.runHealthCheckAndRepair}`

**Restoration Playbook if Overwritten:**
1. Screen props builders live in `src/components/` and take only the facades that screen reads; the shell keeps the snapshot, the active species and its own navigation callbacks.
2. The developer console writes workspace-wide state: keep `runHealthCheckAndRepair`, `purgeCorruptedCachesAndRecover` and the three reset actions in the data and species facades, never inline in the shell.
3. Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.

## 2026-11-30 — Screens Reach the Store Only Through the Facades
Why:        The store facades were advice, not a rule: a component could still import `useWorkspaceStore` for a type or a key no facade claimed, so the seam depended on reviewers noticing. The owner asked for it to be enforceable.
Changed:    `src/hooks/workspaceStore/storeFacades.ts`, `scripts/verify-facades.ts`, `package.json`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/herdScreenStoreProps.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-facades.ts` must contain `STORE_IMPORT`, `workspaceStore/storeFacades`, `verify:facades` — *The seam is only real if a component cannot walk around it, so the rule lives in a gate with no allowlist rather than in a reviewer's memory.*
- `src/hooks/workspaceStore/storeFacades.ts` must contain `ActiveSpeciesData`, `WorkspaceRoute` — *A screen that only names a shape should not import the store module to do it; exporting the shapes here keeps the facade the single door.*
- `package.json` must contain `verify:facades` — *A gate outside the verify chain is a suggestion, so verify:facades is chained next to the other boundary checks.*

**Restoration Playbook if Overwritten:**
1. A component takes its data from the facades; a shape it merely names is exported from the facade module too, never imported from the store.
2. A new screen adds a `*StoreProps.ts` builder that reads the facade Picks and returns `ComponentProps<typeof Screen>`, which is the only place the store key to prop mapping belongs.
3. Tests stay exempt: they build a real store to render against, which is the opposite direction from a component reaching into one.

## 2026-11-30 — The Last App Config Compat Shim Is Gone
Why:        `src/app/pedigreeAppConfig.ts` was a 22-line re-export of `@app/ModuleHider` kept for pre-registry importers; after the Module Hider rename it was the only remaining double name for the same registry.
Changed:    `src/app/ModuleHider.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/app/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useWorkspaceStore.ts` must contain `'../app/ModuleHider'` — *One name per registry: the store reads the module that owns the registrations rather than a compat re-export of it.*
- `src/app/README.md` must contain `ModuleHider.ts` — *The folder README names every module in it; a retired shim that stays documented is a shim the next reader will import.*
  - Forbidden regression: `pedigreeAppConfig.ts`

**Restoration Playbook if Overwritten:**
1. One name per registry: an importer reads `@app/ModuleHider`, and a compat re-export is not re-added to spare an import edit.
2. If an external consumer needs the old path, it needs a deprecation note and a removal date — not a silent second door.

## 2026-11-30 — Import and Export Formats Are Separate Modules
Why:        The owner hides half-finished formats one at a time. A single document-export or csv-exporter switch took five unrelated formats with it, so a broken Evans import could only be shelved by hiding every spreadsheet and JSON import too.
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/domain/importers/registry.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`, `docs/code-spaghetti-audit.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `'herdboss'`, `'evans-importer'`, `'evans-export'` — *A coarse module re-added here would collapse the per-format switches again.*
- `src/app/adminModuleReference.ts` must contain `id: 'herdboss'`, `id: 'report-dto'` — *The Admin chart is a Record over AppModuleId, so every format module must stay described with its real hide effect.*
- `src/components/ImportExportHubScreen.tsx` must contain `const EXPORTER_MODULE_IDS`, `const IMPORTER_MODULE_FLAGS` — *Every format card and every importer entry must resolve its owning module through these lists.*
- `src/domain/importers/registry.ts` must contain `EvansPedigreeImporter`, `UniversalPedigreeImporter` — *Two importers share one parser but stay separately registered, which is what lets each be hidden on its own.*
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `HIDDEN_MODULES.add('herdboss')`, `HIDDEN_MODULES.add('evans-importer')` — *The test is what proves a per-format flip reaches the hub and the importer selector.*

**Restoration Playbook if Overwritten:**
1. Keep HerdBoss one module: its importer and transfer bundle are a single round trip.
2. Give each new format its own module id, map it in `EXPORTER_MODULE_IDS` or `IMPORTER_MODULE_FLAGS`, and add its row to `ADMIN_MODULE_REFERENCE` with the real hide effect.
3. The shared pedigree parser takes a scope argument. Add a format branch behind that scope, not a runtime module lookup in `src/domain/`.
4. Render the external importer while any importer module is active, and keep the OCR scanner tied to the queue it stages into.

## 2026-11-30 — The Two Static Audits Are Preflight Steps, Not Pasted Text
Why:        The structural and low-RAM audits existed only as prompt text pasted into a chat, so every run invented its own scope, output path and wording — and a read-only audit is exactly the kind of step that must not start from scratch each time.
Changed:    `prompts/preflight/uni/run/spaghetti-audit.md`, `prompts/preflight/uni/run/memory-audit.md`, `prompts/preflight/uni/run/read/spaghetti-audit-readme.md`, `prompts/preflight/uni/run/read/memory-audit-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"id": "spaghetti-audit"`, `"id": "memory-audit"` — *The manifest is the single source of truth for the launcher: dropping either id removes the step from every generated file at once.*
- `prompts/preflight/uni/run/spaghetti-audit.md` must contain `Read-Only Lock`, `SPAGHETTI: FLAG`, `reports/spaghetti-audit.md` — *The lock line and the report path are the whole contract: without them the step starts editing source or writes nowhere reproducible.*
- `prompts/preflight/uni/run/memory-audit.md` must contain `Read-Only Lock`, `MEMORY: FLAG`, `reports/memory-audit.md` — *Same contract for the memory audit, plus its own triage wording so the two audits cannot overwrite each other's status line.*
- `src/domain/promptsCatalog.ts` must contain `'reports'` — *Audit output is not a prompt: without the exclusion the Prompts Directory lists reports as executable instructions and the inventory test fails.*

**Restoration Playbook if Overwritten:**
1. Keep both steps read-only. A finding is reported and returned; fixing it is a separate request with its own diff and gates.
2. Commit the two report files with the step. The launcher halts a run whose tree starts dirty, so an untracked report blocks every later step.
3. Never copy module or step counts into `pf-launcher-uni-readme.md` by hand: `gen-preflight.mjs` renders them, and a hand-copied number goes stale the next time a step is added.

## 2026-11-30 — The Module Unit Has Its Own Page
Why:        The owner asked for the module chart to leave the Admin page and become a page of its own, linked from the Admin tool list, with a quick jump to the framework and content halves — the Admin page was carrying a full registry table it could…
Changed:    `src/components/ModuleReferenceScreen.tsx`, `src/components/AdminScreen.tsx`, `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/App.tsx`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/components/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `modules: 'admin'`, `'modules',` — *A page added to the owner cluster must follow the same switch, so it is registered and owned like the two screens beside it instead of being a fourth thing to hide by hand.*
- `vite.config.ts` must contain `dataHealthCheck|animalConflicts` — *The cycle the ratchet named is fixed by grouping its members, not by an allowlist row, so the two files travel in one chunk and the edges between them disappear.*
- `src/components/ModuleReferenceScreen.tsx` must contain `buildAdminModuleChart`, `aria-controls`, `scrollIntoView` — *The jump bar targets the two group sections by id and scrolls in place; filtering would shrink the summary line and make the halves impossible to compare.*
- `src/components/AdminScreen.tsx` must contain `onOpenModules`, `Module reference` — *Admin is read as a tool list, so the chart belongs one door away, where it can be long without hiding the tools.*
- `src/components/routes/modules.tsx` must contain `ModuleReferenceScreen = lazyNamedRoute`, `id: 'modules'` — *The module reference is a route with its own lazy screen, not a page Admin renders in place, which is what keeps it hidden with the cluster it belongs to.*

**Restoration Playbook if Overwritten:**
1. Admin stays a list of doors: a new operator surface is a card that opens an existing screen, never a table rendered in place.
2. A page owned by the admin cluster is registered in `FRAMEWORK_MODULE_IDS` and listed in `MODULE_OWNERS` as `admin`, so one word still hides the whole toolkit.
3. The module chart reads `buildAdminModuleChart()` only; the copy for a module lives in `@app/adminModuleReference`, where the compiler requires an entry per registered id.

## 2026-11-30 — Post-Alpha-3 Agent-Platform Ergonomics Handoff: Per-Entry Registry Files, Gate-Chain Parity, and Run-Sized Slices
Why:        Put every follow-up into one handoff, size its checkpoints for whichever agent platform runs it, and stop the concurrent-chat merge treadmill at its cause before starting the work.
Changed:    `docs/plans/handoff-repo-ergonomics.yaml`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `IMPROVEMENTS.md`, `MODULES.md`, `scripts/chunk-budget.json`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvements/entries/index.ts` must contain `NEW_ENTRIES`, `IMP_310` — *The per-entry write path is the fix. Losing the export or the entry list puts new work back on the shared file.*
- `src/domain/improvementRegistry.ts` must contain `NEW_ENTRIES` — *The facade must spread the per-entry modules after the legacy parts, or a new entry never reaches the ledger.*
- `src/domain/improvements/README.md` must contain `entries/index.ts` — *The documented append target has to name the per-entry file, or the next reader recreates the conflict on registry-part-05.ts.*
- `AGENTS.md` must contain `fewest steps that still fit a single run` — *The slice rule is the portable part of the handoff: every agent platform reads AGENTS.md, and none of them reads a plan file it was not told to open.*

**Restoration Playbook if Overwritten:**
1. A new entry is a new file: create `src/domain/improvements/entries/imp-<id>.ts` exporting one `ImprovementEntry` named `IMP_<id>`, add it to `entries/index.ts`, then run `npm run regen:ledgers`. Never append to `registry-part-01..05` again.
2. Size a handoff by runs, not by tasks: one checkpoint per slice, each slice finishable inside one agent run with its gates. If a slice cannot finish, write the remainder into its own row instead of adding a checkpoint.
3. Re-measure `scripts/chunk-budget.json` after any entry lands; the data chunk moves with registry prose and the ceiling is never guessed.

## 2026-11-30 — Report Body Switch Split into 28 Named Report Builders
Why:        The audit backlog flagged `buildReportBody` as a single 2,475-line function, and it was one: a 28-case switch whose cases ran 48 to 128 lines each, so every reader and every diff had to page through all 28 report templates to see one.
Changed:    `src/domain/reportGenerators.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-311.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/reportGenerators.ts` must contain `interface ReportBodyHelpers {`, `return birthCalendarMarksReport(ctx, helpers);`, `case 'crm-reservations-deposits-report':` — *A case body pasted back into the switch is the state this entry replaces; the builder call is what keeps one report template readable on its own.*
  - Forbidden regression: `case 'birth-calendar-marks': {`

**Restoration Playbook if Overwritten:**
1. Report templates live beside the dispatcher in `src/domain/reportGenerators.ts`; a new template is one `case` key plus one builder, never an inline body.
2. Shared filtering goes through `ReportBodyHelpers`; a builder that needs a new shared closure adds it to the interface and to the single construction site in `buildReportBody`.
3. Verify a mechanical move by comparing bodies against `git show HEAD:<path>` rather than by eye, then re-run `npm run lint`, the report suites and `npm run build && npm run verify:chunks`.

## 2026-11-30 — The Rescue Dump Streams Rows Instead of Holding Every Store
Why:        The memory audit found the corruption-recovery dump taking the single largest allocation in the app at the worst possible moment: a low-RAM phone already failing a migration, where an out-of-memory here strands the very data the dump…
Changed:    `src/storage/opfsStorage.ts`, `src/engine/storage/opfsStream.ts`, `src/engine/primitives/crypto.ts`, `src/storage/__tests__/opfsStorage.test.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-312.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/opfsStorage.ts` must contain `storeBatches: readObjectStoresInBatches(`, `RAW_DUMP_CURSOR_BATCH = 200` — *The rescue must stay batched: reading every store with getAll() again restores the critical allocation the memory audit reported.*
- `src/engine/primitives/crypto.ts` must contain `export function createSha256Stream`, `return stream.digestHex();` — *One SHA-256 implementation: the digest recorded in the dump metadata must be produced by the same function the vault verifier uses.*

**Restoration Playbook if Overwritten:**
1. Keep the IndexedDB rescue on `storeBatches`. The exported `stores` argument remains for callers that already hold rows in memory, but a new caller must stream.
2. Change the header and the trailer together if the dump format moves: the writer emits `{"…","stores":{` first and `}}` last, with commas only between stores and between batches of the same store.
3. A dump that fails mid-write must abort the writer and remove the partial file, never leave a truncated `.json` that looks like a backup.

## 2026-11-30 — Sweep/CI Parity Gate, verify:build Aggregate, and the Two Gates CI Never Ran
Why:        Make the sweep and CI prove the same thing, without pinning another string that a rename or a comment can satisfy.
Changed:    `scripts/verify-sweep-parity.ts`, `package.json`, `.github/workflows/ci.yml`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `"verify:sweep-parity"`, `"verify:build"`, `npm run verify:sweep-parity` — *The parity gate has to be in the chain it polices, and `verify:build` is the aggregate the post-build checks are reached through.*
- `.github/workflows/ci.yml` must contain `npm run verify:sweep-parity`, `npm run verify:versions`, `npm run verify:facades` — *CI runs the parity gate itself, and the two gates it silently skipped now run there; deleting either line puts the hole back.*
- `scripts/verify-sweep-parity.ts` must contain `BUILD_ONLY`, `npm test`, `workflowCommands` — *The build-only allowlist is the only sanctioned exception, the bare-suite rule is the duplicate this plan was cut to prevent, and the YAML reader is what makes it a command-list…*

**Restoration Playbook if Overwritten:**
1. A new gate belongs in the `verify` chain and in `ci.yml` in the same change — parity fails otherwise. A gate that needs `dist/` goes in `BUILD_ONLY` with its reason and stays out of the chain.
2. Run `npm run verify:sweep-parity` after editing either list; it names the gate and the direction of the drift.
3. `npm run verify:build` is the post-build pair (build, then the chunk graph); the Pages subpath build and site-identity stay in CI because they need `--base`.

## 2026-11-30 — One normalizeRecordStamps Helper Replaces Five Copied Stamp Blocks
Why:        The spaghetti audit found the same six-line `_rev` / `createdAt` / `updatedAt` coercion copied five times across journal, judge notebook and mileage normalisers, so a change to the stamp rule had five places to miss.
Changed:    `src/domain/models.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/__tests__/recordStamps.test.ts`, `src/domain/improvements/entries/imp-314.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `export function normalizeRecordStamps(`, `Number.isFinite(rev) && rev >= 0` — *One stamp rule: without the finite/non-negative guard a corrupt `_rev` reaches storage and sync ordering breaks.*
- `src/domain/journal.ts` must contain `...normalizeRecordStamps(obj, ts)` — *The call site is the dedupe: a copied block coming back here means the rule has two owners again.*

**Restoration Playbook if Overwritten:**
1. A new record normaliser spreads `normalizeRecordStamps(obj, ts)`; it does not re-type the three stamp checks.
2. A record type that needs a different revision rule (for example `_rev > 0`) keeps its own inline block and says why in a comment.
3. This slice must stay behaviour-neutral: the normaliser suites are the check, not a manual read of the diff.

## 2026-11-30 — Every Format Off Still Leaves the Native Backup Doors
Why:        The owner ships builds with every import and export format switched off, so the one thing that must never disappear with them is the app’s own JSON, ZIP and SQLite backup and restore.…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `docs/code-spaghetti-audit.md`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/__tests__/backupExportSurfaces.render.test.tsx` must contain `keeps every native JSON, ZIP and SQLite door with all format modules off`, `HIDDEN_MODULES.add('report-dto')`, `Download Raw` — *This case is the only guard that a future format module cannot take the native disaster-recovery doors with it.*
- `src/app/moduleHiderIds.ts` must contain `export const FRAMEWORK_MODULE_IDS` — *The id was retired as an app module; re-adding it without a surface brings the inert switch back.*
  - Forbidden regression: `'document-export',`
- `src/app/adminModuleReference.ts` must contain `id: 'herdboss'` — *The chart is a Record over AppModuleId, so a row cannot outlive its registration.*
  - Forbidden regression: `id: 'document-export'`

**Restoration Playbook if Overwritten:**
1. Hide every format module in the test when adding one: the native backup doors must stay, and the assertion names each button rather than counting panels.
2. A retired module id leaves the registry, the legacy feature list and the Admin chart together, and its old invariants are repointed at a live id instead of deleted.
3. The @features/document-export engine is the print pack, not an app module; do not delete it to retire the id.

## 2026-11-30 — Generated Registry Index & Regenerated Ledgers: The Append Collision Stops at the Last Shared Line
Why:        Finish the per-entry write path: two chats still had to add their import and symbol to the one hand-maintained entries/index.ts, and every landing still hand-resolved the generated ledger, MODULES.md and the chunk budget.
Changed:    `scripts/registry-entries.ts`, `scripts/install-git-hooks.mjs`, `scripts/post-git-merge.sh`, `.gitattributes`, `.githooks/post-merge`, `.githooks/post-rewrite`, `src/domain/improvements/entries/imp-317.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/README.md`, `src/domain/improvementRegistry.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/registry-entries.ts` must contain `NEW_ENTRIES`, `ENTRIES_DIR`, `--fix-ids` — *The generator is what makes the index a build product: without it the import list is the shared append target the per-entry split was meant to remove.*
- `src/domain/improvements/entries/index.ts` must contain `GENERATED by`, `NEW_ENTRIES` — *A hand-edited index is a shared file again, so the header must keep saying it is generated and the export must keep the name the registry spreads.*
- `src/domain/improvementRegistry.ts` must contain `...NEW_ENTRIES` — *An entry the assembler never spreads is logged nowhere the ledger can see it; this spread is the join between the per-file modules and the public registry.*
- `package.json` must contain `"verify:entries": "tsx scripts/registry-entries.ts --check"`, `"prepare": "node scripts/install-git-hooks.mjs"` — *`verify:entries` is the gate that catches a stale index or a duplicate id, and `prepare` is the only place that installs the merge driver in a fresh clone.*
- `.gitattributes` must contain `merge=ours`, `MODULES.md` — *Without the attribute a render conflict is a hand merge again; with it the hook regenerates the file from the merged registry.*
- `scripts/install-git-hooks.mjs` must contain `core.hooksPath`, `merge.ours.driver` — *`merge=ours` and the hooks are inert until a clone defines the driver and the hooks path, and a fresh clone has neither.*

**Restoration Playbook if Overwritten:**
1. Keep a new entry in its own `src/domain/improvements/entries/imp-<NNN>.ts` module and regenerate the index with `npm run regen:entries`; never edit `entries/index.ts` or append to a `registry-part-0N.ts` file by hand.
2. Keep `.gitattributes` `merge=ours` on `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md`, `scripts/install-git-hooks.mjs` on `prepare`, and the `post-merge` / `post-rewrite` hooks calling `scripts/post-git-merge.sh`, so a render conflict is regenerated instead of resolved.
3. Keep `verify:entries` in `npm run verify` and in `.github/workflows/ci.yml`: a stale index must fail rather than silently drop an entry from the ledger.

## 2026-11-30 — The SQLite Migration Rescue Streams Its Tables Instead of SELECT * Into Memory
Why:        The memory audit rerun found the same peak-allocation shape one engine over: when `applySchemaMigrations` throws, the SQLite path ran `SELECT * FROM animals` and `SELECT * FROM species_profiles` through `queryObjects`, so both tables were…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/webSqliteAdapter.ts` must contain `storeBatches: this.streamSalvageStoreBatches()`, `queryObjectBatchesFromDb(this.db` — *The rescue must stay streamed: a `SELECT *` back into `stores:` restores the CRIT the rerun reported.*
- `src/storage/sqliteSnapshotReaders.ts` must contain `export function* queryObjectBatchesFromDb`, `stmt.free();` — *One statement per table, freed in `finally`: a leaked prepared statement pins the page cache for the rest of the session.*

**Restoration Playbook if Overwritten:**
1. A whole-table read on a recovery path uses `queryObjectBatchesFromDb`; `queryObjectsFromDb` stays for bounded lookups that genuinely need the array.
2. Every caller of `dumpRawRecordsToOpfsRecoveryBackup` either passes a snapshot or `storeBatches` — the `stores:` argument is for callers that already hold rows, and no rescue path should.
3. Keep the snapshot preference: a readable snapshot is the richer artifact, and the streamed raw dump is the fallback, not the first choice.

## 2026-11-30 — Settings Says Which Build You Are Running
Why:        The owner could not tell a freshly opened build from the old copy a service worker or a stale preview was still serving, and asked for a small version entry at the very top of Settings that admits when the site is out of date.
Changed:    `src/components/AdminBuildStamp.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `vite.config.ts`, `src/components/README.md`, `src/components/__tests__/adminBuildStamp.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vite.config.ts` must contain `function buildManifestPlugin`, `fileName: 'build.json'` — *The manifest emitter is the only source of the running build id; without it the stamp has nothing true to report.*
- `src/components/AdminBuildStamp.tsx` must contain `RUNNING_BUILD_ENTRY`, `build.json`, `isAppRouteEnabled('admin')` — *The stamp reads the manifest at runtime and stays admin-gated, so an ordinary screen cannot turn a stale build into a user-visible claim.*
- `src/components/SettingsAndSyncScreen.tsx` must contain `<AdminBuildStamp />` — *Settings is where support asks a person what build they are on, so the stamp has to be reachable from there.*

**Restoration Playbook if Overwritten:**
1. The running build is identified by the entry chunk file name, never by a value baked into the bundle: the same build must be able to tell itself apart from another build without a rebuild.
2. `build.json` stays out of the precache glob. A cached answer would let the oldest copy on a device report itself as current, which is the one failure this entry exists to prevent.
3. The stamp is an admin surface: gate it on `isAppRouteEnabled('admin')` like every other operator view, and make no claim when the manifest is unreachable.

## 2026-11-30 — Snapshot Reload Earns Its Own Slice
Why:        Q7 is splitting the 200-key workspace store into one module per behaviour. Snapshot reload was the largest block left inside the hook: two reload paths, a cross-tab subscription, the prior-use sentinel and the freeze/visible trim, all…
Changed:    `src/hooks/workspaceStore/useSnapshotReload.ts`, `src/hooks/__tests__/snapshotReload.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useSnapshotReload.ts` must contain `export function useSnapshotReload`, `reloadFromAdapterSilently`, `reconcileReloadSelections` — *Both reload paths must stay in this module: the cross-tab and freeze-resume effects call the silent one, and the slice-core port is the full one.*
- `src/hooks/useWorkspaceStore.ts` must contain `const { reloadFromAdapter, reloadFromAdapterSilently } = useSnapshotReload({`, `reloadFromAdapter,` — *The hook must be built before `sliceCorePorts`; a later call would hand the slices a stale reload and the memo would capture an undefined port.*
- `src/hooks/__tests__/snapshotReload.test.ts` must contain `drops every selection whose record vanished in the reload` — *The reload is the only place a deleted record can empty the user selection; losing this case lets a deleted animal stay open on another device.*

**Restoration Playbook if Overwritten:**
1. Keep the silent reload reading snapshot, outbox and conflicts in one `Promise.all`, and keep `clearPhotoCache` and both ancestor caches cleared before the new snapshot is published.
2. Keep the selection re-validation after the snapshot is set, and keep it functional-update based — it must re-read the previous id, not a value captured at render time.
3. Never move `reloadFromAdapter` out of the slice-core port bundle: every mutating slice calls it to refresh after a write.

## 2026-11-30 — Idle Backup and Export Canary Leave the Store
Why:        The same Q7 pass needs the last self-contained background effect out of `useWorkspaceStore`: the idle monthly OPFS backup and the export canary scheduler, which reach nothing else in the hook except the snapshot, the in-flight guard, the…
Changed:    `src/hooks/workspaceStore/useIdleMaintenance.ts`, `src/hooks/__tests__/idleMaintenance.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/useIdleMaintenance.ts` must contain `export function useIdleMaintenance`, `assertForegroundOrPause('Monthly OPFS Backup')`, `shouldRunIdleMaintenance` — *The pause checks before the backup and before the canary are what keep this effect from writing while the app is backgrounded on a phone.*
- `src/hooks/useWorkspaceStore.ts` must contain `useIdleMaintenance({`, `hasSnapshot: hasSnapshotReady` — *The store owns the snapshot gate and the in-flight ref; the effect must be called with them rather than reading module state.*
- `src/hooks/__tests__/idleMaintenance.test.ts` must contain `never writes a backup while wiped storage is being recovered` — *Writing a monthly backup over a workspace that is being recovered from wiped storage is the one destructive outcome this gate exists to prevent.*

**Restoration Playbook if Overwritten:**
1. Keep the effect visibility-guarded on entry and after each phase: a hidden tab must not start or continue the backup.
2. Keep `backgroundMaintenanceInFlightRef` as the single-flight guard shared with the store, and clear it in `finally` on every path.
3. Never let the canary failure throw: a failed read-back sets `exportCanaryWarning` and continues.

## 2026-11-30 — Reserve the Next Improvement Id Against Main Before Writing the Entry
Why:        Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id.…
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/types.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-322.json`, `src/domain/improvements/entries/imp-322.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `export function nextFreeImprovementId(`, `Math.max(highest, Number(match[1]))` — *One arithmetic function keeps allocation and its test honest; a second copy in a script would drift the moment a claim or a ref source is added.*
- `scripts/improvement-id.ts` must contain `case 'claim':`, `origin/main`, `randomUUID()` — *The claim command is the reservation itself, and it has to read main (or a fetch of it) and mint a token, or it reserves a number someone already took with no way to prove which…*
- `scripts/registry-entries.ts` must contain `const CLAIMED_ID_FLOOR = 322;`, `...claimedNumbers(),`, `entry.claimToken !== token` — *Claims in the used set stop allocation from reusing a reservation, and the token comparison is the only thing that stops an author from writing an entry on a number another chat…*
- `src/domain/improvements/README.md` must contain `Reserve the id first`, `claims/IMP-NNN.json`, `claimToken` — *The README is what an author reads before touching the registry; the reservation and the token have to be step one there, not a footnote.*

**Restoration Playbook if Overwritten:**
1. Reserve before writing: `npm run improvements:id -- claim`, push the claim file to main, then write `entries/imp-<NNN>.ts` with that `claimToken` and run `npm run regen:entries` plus `npm run regen:ledgers`.
2. If a claim push is rejected, fetch main and rerun the claim; the rejection means another claim or entry landed first, and the tool picks the next free number from the refreshed base.
3. When `verify:entries` reports a token mismatch, the id is someone else\u2019s reservation: claim a fresh id, rename the module, and keep the prose rather than overwriting the other entry.
4. A merge queue is not the fix here: it needs an organisation-owned repository, and this repo is pushed directly; reserve-first, an immediate claim push and a token-checked entry are what remove the renumber.

## 2026-11-30 — The Tool Signs Its Own Phase Exit
Why:        The owner pointed out that freebuff is named in both the Phase A and Phase B brackets and is meant to pass through both in one run, yet every run restarted at the top of Phase A.…
Changed:    `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/sweep-status.mjs`, `prompts/preflight/uni/scripts/state-facts.mjs`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/preflightPhasePassthrough.test.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/scripts/preflight-log.mjs` must contain `PHASE_A_EXIT`, `PHASE_B_EXIT`, `PHASE_REARMED`, `phaseStatus` — *The writer is the fix: without these the exit fields exist only as prose and the gate reads a state no runner wrote.*
- `prompts/preflight/uni/scripts/sweep-status.mjs` must contain `phaseStatus`, `nextMissingStepId` — *Phase completeness and the next runnable step are answered in one place, so the writer, the reader and the release guard cannot disagree.*
- `prompts/preflight/uni/scripts/state-facts.mjs` must contain `phaseAScopeHash`, `anchorSummary`, `retiredStepIds` — *Both scripts import these facts; a second copy is how the writer and reader drift apart again.*
- `src/domain/__tests__/preflightPhasePassthrough.test.ts` must contain `PHASE_A_EXIT`, `PHASE_REARMED`, `sweep_incomplete` — *The pass-through claim is only real if a test drives the actual script and reads the state it wrote.*
- `prompts/preflight/uni/pf-launcher-uni.md` must contain `Written by the tool` — *The launcher must stop asking a runner to hand-edit the state, or it reintroduces the gap the writer closed.*

**Restoration Playbook if Overwritten:**
1. A phase exit is written by the tool that logged the last step of that phase, never by a runner editing `docs/handoff-state.json` by hand.
2. Completeness is answered once: `phaseStatus`/`sweepStatus` in `sweep-status.mjs`, with retired single-use steps excluded because their prompt lines are gone.
3. The branch and version a run is filed under come from the run itself; a mismatch re-arms both phases rather than attributing new work to the old branch.
4. A pass-through claim is covered by a test that drives the real script: a freebuff run that finishes Phase A must leave `ai_studio_status` completed and the cursor on the first runnable Phase B step.

## 2026-11-30 — The Sync Stores Read by Cursor, and the Copy Toast Clears Its Timer
Why:        The memory audit listed three `getAll()` reads in the sync layer: the outbox read, the conflict-log trim that read every payload before deciding what to delete, and the conflict review list handed to an operator screen.…
Changed:    `src/storage/localSyncChannels.ts`, `src/components/FeedLedgerScreen.tsx`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`
Rejected:   Capping the outbox read instead of its write-side trim: a short read followed by a rewrite would drop pending operations a delta file never carried.
Status:     active

**Automated Invariants Checked:**
- `src/storage/localSyncChannels.ts` must contain `const req = tx.objectStore(STORE_OUTBOX).openCursor();`, `const trimReq = store.openCursor();`, `MAX_SYNC_CONFLICT_REVIEW_ROWS` — *A `getAll()` back into any of the three reads restores the peak the memory audit reported.*
- `src/components/FeedLedgerScreen.tsx` must contain `copiedPhoneTimerRef`, `clearTimeout(copiedPhoneTimerRef.current)` — *The copy toast must keep its timer in a ref and clear it, or a fast navigation leaves the entry id retained.*

**Restoration Playbook if Overwritten:**
1. Re-introduce `getAll()` only with a measured ceiling the caller can prove; the cursor shapes here are the bounded versions.
2. Keep conflict retention at `MAX_SYNC_CONFLICT_ENTRIES` and the review read at the same cap so a legacy store cannot return more rows than the log is allowed to keep.

## 2026-11-30 — Suite Isolation Trial Measured and Kept Off: 59s Faster, 16 Files Share Module State
Why:        Take the two S3 items to a measured decision rather than a half-built change, and leave the numbers where the next run will look.
Changed:    `vitest.config.ts`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `isolate: true`, `S3b trial measured` — *The trial result has to survive next to the setting, or the next agent re-runs the same 126-second experiment and ships 16 red files.*

**Restoration Playbook if Overwritten:**
1. To retry isolation: flip `isolate: false`, run the full suite, and expect 16 files to fail on shared state; triage them file by file before it can ship — the setting is a 59-second win, not a free one.
2. To split registry prose: `summary`, `userIntent` and `restorePlaybook` are a third of the chunk, and the ledger renderer reads them synchronously — that render path is the thing to change first.

## 2026-11-30 — Unused Exports Dropped From the Thirteen Modules That Held the Most
Why:        The audit backlog claimed roughly 155 dead exports. That number was never measured, so the first job was to count them: an export whose name appears in no other module of `src/` or `scripts/`, and which no `export *` barrel re-exports, is…
Changed:    `src/domain/cloudAppFolderSync.ts`, `src/domain/geneticsEngine.ts`, `src/domain/alerts.ts`, `src/domain/healthReference.ts`, `src/domain/native/pedigreeBridge.ts`, `src/domain/breedingCalendar.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/developmentGuardrails.ts`, `src/domain/growthAnalytics.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/cloudAppFolderSync.ts` must contain `const DEFAULT_CLOUD_ROLLING_RETENTION_COUNT` — *These constants are read only inside their module; re-exporting them puts a knob back on the API that nothing turns.*
  - Forbidden regression: `export const DEFAULT_CLOUD_ROLLING_RETENTION_COUNT`, `export const CLOUD_DELTA_FILE_PREFIX`
- `src/domain/geneticsEngine.ts` must contain `interface LocusDefinition` — *A local type explains the module; an exported one promises other layers may depend on it.*
  - Forbidden regression: `export interface LocusDefinition`, `export interface InheritanceMode`

**Restoration Playbook if Overwritten:**
1. Re-run the measurement before trusting any dead-export count: parse exported identifiers, search every other file for the name, and subtract the names reachable through an `export *` barrel.
2. Drop the `export` keyword and keep the declaration; deleting the code is a separate decision that needs its own evidence that the value is unused, not merely unexported.
3. A name that becomes needed again is exported again in the change that needs it, not pre-emptively.

## 2026-11-30 — Dead-Export Sweep Finished: Every Unreachable Name Is Module-Private
Why:        The earlier slice only took the thirteen modules holding eight or more unreachable exports, which left 344 names in 141 modules still advertising themselves as shared API.…
Changed:    `src/domain/backupVault.ts`, `src/domain/carrierGenetics.ts`, `src/domain/pairingMatrix.ts`, `src/domain/improvements/entries/imp-328.ts`, `src/domain/improvements/entries/README.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/pairingMatrix.ts` must contain `const TOP_BOTTLENECK_LIMIT` — *The limits are read inside the matrix builder only; exporting them invites a second source of truth for the same number.*
  - Forbidden regression: `export const TOP_BOTTLENECK_LIMIT`
- `src/domain/carrierGenetics.ts` must contain `const SPECIES_CARRIER_TRAIT_PRESETS` — *A preset table is data this module owns; a public name would let callers mutate the shape of the disclosure feature from outside.*
  - Forbidden regression: `export const SPECIES_CARRIER_TRAIT_PRESETS`

**Restoration Playbook if Overwritten:**
1. Re-run the measurement before adding an `export`: a name is public API only when another module names it or a barrel re-exports it.
2. Keep the declaration when removing the keyword; deleting the value needs separate evidence that nothing reads it.
3. When a name really is needed outside again, export it in that change and add the consumer in the same commit so the measurement stays honest.

## 2026-11-30 — Device Capability Engine Pinned by Tests
Why:        The audit backlog named modules no test refers to. This one decides which device tier the app believes it is running on, and therefore how much data it keeps and which images it compresses, so a quiet mistake here shows up as a slow…
Changed:    `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `src/domain/improvements/entries/imp-329.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/__tests__/deviceCapabilityProfile.test.ts` must contain `classifyGenericDeviceCapability`, `evaluateGenericWorkloadForTier`, `utilizationPercent).toBe(999)` — *The three-tier table and the workload ceiling are the parts a refactor would quietly change; naming them keeps the test from shrinking to a smoke check.*

**Restoration Playbook if Overwritten:**
1. A behavioural rule worth keeping belongs in this file as an assertion on the exported function, not in a comment on the implementation.
2. When a tier boundary moves, change the boundary and the assertion in one commit so the test documents the new rule rather than the old one.
3. Keep the module pure: these tests call the functions directly, with no DOM or storage doubles.

## 2026-11-30 — Hidden Modules Leave the Build, Not Just the Menu
Why:        Hiding a module took its screens off the app but still shipped and precached its code; the owner asked for hidden modules to be left out at build time, so a hidden screen costs nothing and cannot be served offline.
Changed:    `src/app/moduleHiderIds.ts`, `src/app/ModuleHider.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `vite.config.ts`, `package.json`, `.github/workflows/ci.yml`, `src/app/adminModuleReference.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/README.md`, `scripts/README.md`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `MODULE_STATUS`, `HIDDEN_MODULE_IDS` — *The leaf is the one place a module is switched off and the one list the build plugin reads; splitting the status word away from it puts hiding back in two places that can disagree.*
- `scripts/vite-plugin-omit-hidden-screens.ts` must contain `apply: 'build'`, `hidden-omitted.json` — *Build-only keeps `npm run dev` honest about the code it still serves, and the emitted manifest is what lets the gate check a build instead of trusting the plugin.*
- `scripts/verify-hidden-omission.ts` must contain `hiddenRouteIdsFor`, `precacheKiB` — *Ownership has to be applied on both sides or hiding admin ships its child screens, and a gate that only looks at file names would pass while the weight stayed cached.*
- `vite.config.ts` must contain `omitHiddenScreensPlugin()`, `moduleHiderIds` — *An unregistered plugin never runs, and without the manual chunk group the leaf became a 31st boot chunk for ids the shell already loads.*

**Restoration Playbook if Overwritten:**
1. Keep a module switch in `MODULE_STATUS` (`src/app/moduleHiderIds.ts`) and keep that file import-free: `vite.config.ts` and the plugin load it from Node, where `@engine/*` does not resolve.
2. Keep the omission plugin build-only and keep `verify:hidden-omission` beside `verify:chunks`: a hidden screen that is stubbed but still served, or served but not stubbed, is the failure this pair exists to catch.
3. Keep `MODULE_HIDER_BEHAVIOUR`, the chart legend, the `hideNote` suffix and both READMEs saying that hiding drops code at the next build, that `npm run dev` still serves it, and that an installed copy cannot re-enable a module the build left out.

## 2026-11-30 — Claim Handoffs Per Chat and Score Quiet Holds Free
Why:        After the merge-collision work, the owner asked which handoffs were free and got the honest but useless answer that the repo could only see markers: a plan with no `held_by:` might still be someone’s, and a hold left by a chat that walked…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `docs/plans/claims/handoff-component-decomposition.json`, `docs/plans/claims/handoff-merge-collisions.json`, `docs/plans/claims/handoff-opfs-storage.json`, `docs/plans/claims/handoff-repo-ergonomics.json`, `src/domain/improvements/claims/IMP-332.json`, `src/domain/improvements/entries/imp-332.ts`, `GEMINI.md`, `AGENTS.md`, `package.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/planClaims.ts` must contain `export const PLAN_HOLD_QUIET_HOURS = 8;`, `state: 'unclaimed'`, `state: 'orphan-claim'` — *The window and the two contradiction states are the whole rule; loosening any of them silently turns a stale marker back into a live hold.*
- `scripts/verify-plans.ts` must contain `const claim = claims.get(planName) ?? null;`, `quiet.push({ file, label: hold[1], ageHours: verdict.ageHours });`, `[verify:plans] QUIET` — *Reading the claim beside the marker, and pushing a stale one into `quiet` instead of `held`, is what makes the count mean someone is on it rather than someone wrote a line.*
- `scripts/plan-claim.ts` must contain `case 'touch':`, `setHeldBy(plan, mine)`, `heartbeatAt: now` — *The marker and the claim are written by one command and refreshed by one command, so the two cannot drift the way a hand-edited pair would.*
- `GEMINI.md` must contain `plans:claim`, `quiet=<n>` — *An agent that never reads the claim command leaves unclaimed markers behind, which the gate then refuses — the protocol has to name the command, not just the key.*

**Restoration Playbook if Overwritten:**
1. Start on a handoff with `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>`; it writes `held_by:` and the claim together.
2. Run `touch --plan <topic>` on later runs. Eight hours without a heartbeat is quiet, which frees the plan for someone else by design.
3. Finish, abandon or hand off with `release --plan <topic>`; `verify:plans` fails on a finished plan that still has a claim.
4. Delete a claim by hand only beside a plan file you are deleting; the gate reports a claim naming no plan.

## 2026-11-30 — The Store Split Ends Where the Contract Begins
Why:        Batch 3 of the Q7 workspace-store split: close the series instead of queueing another round. What remained after the reload, idle and shell-effect extractions is state, wiring and the return literal — slicing further would move the…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-333.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/workspaceStore/README.md` must contain `What stays in the store`, `Slicing stops at the contract` — *The boundary is the only thing that keeps this from being sliced again in six months: state, the port bundle, the wiring calls and the return literal stay, because moving any of…*
- `src/hooks/useWorkspaceStore.ts` must contain `Public surface: the 200-key contract consumed through the store context`, `const sliceCorePorts = useMemo<SliceCorePorts>(` — *These two markers are the bottom of the store: the port bundle every slice is wired with and the return literal the contract freezes.…*

**Restoration Playbook if Overwritten:**
1. Add behaviour as a sub-hook in `src/hooks/workspaceStore/` and wire it in the store; do not grow the store body, and do not move `sliceCorePorts` into a slice — every slice depends on that bundle and its position in the hook.
2. Keep the return literal and `storeContract.keys.json` frozen at 200 keys; a new key needs a facade decision and a contract changelog entry, not a patch to the test fixture.
3. Keep the persistence primitives (`enqueueStoreMutation`, `nextEntityRev`, `recordOutboxOps`, `replaceSyncOperationsWithRetention`, the max-rev index) in the store: they are the ordering guarantee every slice write relies on.

## 2026-11-30 — Close the Workspace Store Split at the Wiring Boundary
Why:        The Q7 store split had one step left, and it was deliberately not another slice: with the snapshot reload and the shell effects already out, what remained was state, ports, wiring and the return literal.…
Changed:    `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeSliceBoundary.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSyncOutbox.ts`, `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`, `src/hooks/__tests__/cloudOAuthCallbackEffect.test.tsx`, `docs/plans/handoff-workspace-store-slices.yaml`, `src/domain/improvements/claims/IMP-334.json`, `src/domain/improvements/entries/imp-334.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/storeSliceBoundary.test.ts` must contain `const MAX_INLINE_LINES = 80;`, `const BOUNDARY_BLOCKS = new Set(['sliceCorePorts']);`, `REQUIRED_INLINE_BLOCKS` — *A ceiling with no named exception would force the port bundle out of the store, and a scan with no floor could pass by measuring nothing.*
- `src/hooks/workspaceStore/README.md` must contain `The boundary (the split is closed)`, `No new body in the store.` — *The next author reads the map before adding a slice; the closure and the rule have to be on that page, not only in a test failure message.*

**Restoration Playbook if Overwritten:**
1. Check the closure with `npx vitest run src/hooks/__tests__/storeSliceBoundary.test.ts`; a failure names the block and its line range.
2. New behaviour goes in a slice under `src/hooks/workspaceStore/` with tests beside it; the store may gain a wiring call and a key, never a body.
3. When a key genuinely changes, update `storeContract.keys.json` and `docs/contracts/store-contract.md` together and run `npm run verify:contract`.
4. Re-measure with `npm run build` then `npm run verify:chunks`; only `--write-budget` may move the ceilings, and the raise is stated in the commit that needs it.

## 2026-11-30 — Hold a Parent Handoff and Its Secondary Plans Together
Why:        Claims fixed the case where nobody had reserved a plan, but not the case where one chat splits a large project into a second handoff: the parent could be released or go quiet while its child was still open, so another chat could pick the…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-335.json`, `src/domain/improvements/entries/imp-335.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/planClaims.ts` must contain `export const PLAN_NAME`, `export function childClaimProblem(`, `one chat holds a parent and its secondary plans` — *The one rule that makes a split safe is that the parent stays held by the same chat; putting it in the same pure module as the quiet window keeps the CLI and the gate from…*
- `scripts/plan-claim.ts` must contain `--parent`, `refreshed with its child`, `--with-children` — *Claiming, touching and releasing the pair are three different moments where the link can be lost; each one is handled by the command the agent already runs.*
- `scripts/verify-plans.ts` must contain `childClaimProblem({`, `are in a parent cycle` — *A parent that reads free while its child is open is exactly the collision this closes, so the gate has to check the link on every run instead of trusting the claim command.*
- `GEMINI.md` must contain `--parent handoff-<parent>`, `--with-children` — *An agent that splits a plan without the parent flag leaves a child whose parent reads free; the protocol has to name the flag where the split is described.*

**Restoration Playbook if Overwritten:**
1. When a project needs a second file, claim the child with `--parent handoff-parent`; the command claims or re-affirms the parent for the same label and prints both.
2. Run `touch` on the child, not only on the parent: it refreshes both heartbeats, which is what keeps the pair live through a long child run.
3. Release the child when it finishes; release a parent only with `--with-children`, which takes the pair down together.
4. If `verify:plans` reports a child whose parent is quiet, touch the child rather than the parent — one command fixes both.

## 2026-11-30 — OPFS Leaf Pinned by Fake-Handle Tests
Why:        IMP-298 repointed every OPFS consumer at the engine leaf and left that module with no test at all, so the code that decides whether a large export survives a full disk was the least proven path in storage.…
Changed:    `src/engine/storage/__tests__/opfsStream.test.ts`, `docs/plans/handoff-opfs-storage.yaml`, `src/domain/improvements/entries/imp-336.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/storage/__tests__/opfsStream.test.ts` must contain `setOpfsRootResolverForTest`, `writeTempOpfsFileStreamed`, `name: 'QuotaExceededError'` — *A leaf test that stopped using the root resolver would have to reach for a real browser, and the quota case is the only proof that a full disk still returns the file.*

**Restoration Playbook if Overwritten:**
1. Drive the module through `setOpfsRootResolverForTest`; a case that needs a real OPFS handle is a device check and belongs in the platform handoff, not here.
2. Reset in `afterEach` (resolver null plus `resetOpfsProbesForTests`) — the handle and temp-file registries are module state shared across cases.
3. Assert the guard rather than the call: close-once, flush counting and the quota retry are the behaviours a regression shows up in.

## 2026-11-30 — The Improvement Ledger Stays Append-Only: Rolling Churn Section Declined
Why:        With the granularity floor landed, one option from that review was still open: a rolling section that would collapse the older `workflow-polish` and `ci-tooling` entries into a single re-written block, on the theory that meta entries are…
Changed:    `prompts/master_system_prompt.md`, `src/domain/improvements/README.md`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `src/domain/improvements/granularity.ts`, `IMPROVEMENTS.md`
Rejected:   A rolling churn section for `workflow-polish` and `ci-tooling` in `IMPROVEMENTS.md` — older entries in those two categories collapsed into one block that is rewritten as new meta work lands. Declined on the repo's own terms: it rewrites the presentation of appended history, which the append-only rule forbids; it cannot be hand-kept, because `regen-ledgers.ts` renders the whole file and `verify:improvements` fails on any drift; and it does not reduce the measured cost — entries per commit and id collisions — which the granularity floor and `claims/` already address. The only compliant form is a deterministic block produced by the renderer, and nothing has asked for one.
Status:     active

**Automated Invariants Checked:**
- `prompts/master_system_prompt.md` must contain `never hand-edit them`, `the ledger is append-only` — *Both halves of the ruling live in the canonical prompt: the ledger is a render, and the only place to fix granularity is the entry that has not been written yet.*
- `src/domain/improvements/README.md` must contain `Append, never renumber`, `existing entries are never rewritten` — *The folder README is what a chat reads before logging; a rolling section is only impossible while that rule is still there to read.*
- `scripts/regen-ledgers.ts` must contain `evaluateLedgerFreshness` — *Whole-file freshness is the mechanism that makes a hand-kept section fail instead of drifting silently, so the gate has to keep comparing the entire ledger.*
- `src/domain/improvements/granularity.ts` must contain `auditGranularity`, `GRANULARITY_DEFAULTS` — *The advisory audit is the compliant answer to the same complaint; if it is ever removed, the declined option comes back with no cheaper alternative on the table.*
- `scripts/verify-improvements.ts` must contain `auditGranularity`, `never fails the gate` — *The audit is printed by the verifier and must stay advisory — advice that can fail a landing is a gate, and a gate on history is the rolling section under another name.*

**Restoration Playbook if Overwritten:**
1. Do not reintroduce a rolling or per-category summary block by hand: `npm run verify` re-renders the ledger and reports every line that drifts.
2. If a discoverability aid is ever genuinely needed, implement it in `scripts/regen-ledgers.ts` as a deterministic block so the same freshness check covers it, and say which request asked for it.
3. Keep the granularity floor in place: entries per outcome plus `claims/` is the fix for growth and id collisions, not a change to how already-appended history is displayed.

## 2026-11-30 — Land on Main Before Asking for the Next Handoff
Why:        The close-out line kept ending with an offer to start another handoff, which read as if the run were finished while its work still had to be pushed and merged.…
Changed:    `AGENTS.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-338.json`, `src/domain/improvements/entries/imp-338.ts`, `IMPROVEMENTS.md`
Status:     superseded by IMP-383

**Automated Invariants Checked:**
- `AGENTS.md` must contain `Landing Authority`, `A handoff is finished`, `Never offer, claim or start another handoff` — *The closing line is the only place the owner sees what the run needs; if it offers more work while commits are unlanded, the run looks finished when it is not.*
- `GEMINI.md` must contain `Landing Authority, then the next claim`, `finish that landing before claiming anything new` — *Claiming is how a new handoff starts, so the landing rule has to sit next to the claim rules rather than only in the turn-end formatting section.*

**Restoration Playbook if Overwritten:**
1. Finish the checks first, then push the run’s commits to `main` (or merge the branch) through the repo’s own process before writing the closing line.
2. Fetch `origin/main` and confirm the commit or its merge is in history; if the push was rejected, fetch, merge, re-run the affected gates, and land the merge commit.
3. Close with the landing step as `Need from you:` when it is not landed; offer the next handoff only once `origin/main` contains the work.

## 2026-11-30 — Alpha 3 Notes Stop Claiming the Unbuilt QR Exchange
Why:        The Alpha 3 changelog, store notes, in-app release notes, architecture guide and roadmap all said device-to-device QR exchange had shipped. Nothing in `src/` can scan or receive a QR code — only generate one — so a release built on those…
Changed:    `CHANGELOG.md`, `public/version.json`, `fastlane/metadata/android/en-US/changelogs/2.txt`, `docs/ARCHITECTURE_GUIDE.md`, `README.md`, `ROADMAP.md`, `src/app/adminModuleReference.ts`, `src/engine/primitives/qrCodec.ts`, `src/domain/qrCode.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `docs/plans/handoff-structural-debt.yaml`, `docs/plans/handoff-engine-extraction.yaml`, `docs/plans/handoff-v3-pin-readiness.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/milestones.ts` must contain `targetRelease: '0.1.0-alpha.4'`, `human-level testing`, `'automated-tested-modules'` — *The retargeted QR item, the human-testing caveat and the tested-module list are the three things a later roadmap tidy-up would drop; naming them keeps the release list honest.*
- `src/app/adminModuleReference.ts` must contain `'LAN device-to-device sync'`, `never transfers a herd` — *The chart is where a reader decides what hiding `p2p-sync` removes; without the LAN wording and the QR caveat the row reads as the unbuilt QR exchange and the label drifts back.*
- `src/domain/__tests__/milestones.test.ts` must contain `human-level testing`, `'alpha-4'`, `'alpha-5'` — *The shelved versions are only preserved if a test reads them; without this the V4/V5 records can vanish in a refactor and nobody notices.*

**Restoration Playbook if Overwritten:**
1. A release note names only what a user can do in that build. If the receive path is missing, the feature is planned, whatever the roadmap says.
2. When a module moves onto a release list because a suite drives it, say "automated-tested, human testing pending" in the same breath — otherwise the list reads as verified.
3. Shelve work in the milestone registry instead of deleting it, so the intent survives the triage and V4 has somewhere to pick it up.

## 2026-11-30 — Hidden-Module Releases Pass Their Gates and Report What Still Ships
Why:        The next release hides six or seven modules, and the measured 7-id build failed `verify:chunks` on a boot chunk leaving the closure while the omission gate stayed silent about a hidden module that has no route.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/hidden-omission-plan.ts`, `scripts/verify-hidden-omission.ts`, `src/app/ModuleHider.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/moduleHiderIds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `scripts/README.md`, `ROADMAP.md`, `artifacts/hidden-judge-lands-on-all-species.png`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-chunk-graph.ts` must contain `HIDDEN_MODULE_IDS.length > 0`, `budgetWarnings.push`, `boot allowlist` — *A hidden-module build legitimately boots fewer chunks, so removals must warn while anything is hidden; an addition must keep failing, and with nothing hidden the allowlist must…*
- `scripts/verify-hidden-omission.ts` must contain `hiddenContentModulesWithoutRoute` — *A hidden content module with no route omits no screen; without the warning, a manifest listing six of seven hidden ids reads as a bug instead of the documented behaviour.*
- `scripts/verify-hidden-omission.ts` must contain `HIDDEN_MODULE_IDS.length === 0` — *The PASS line must read the hide list, not the omission manifest: hiding only route-less modules omits no screen, and reporting that as “nothing hidden” hides a real flip in the…*
- `src/app/ModuleHider.ts` must contain `build switch`, `precache` — *The file a release reviewer opens first must not describe hiding as surface-only; the build plugin drops a hidden screen from the bundle and the precache.*
- `scripts/hidden-omission-plan.ts` must contain `CONTENT_IDS.has(id)` — *Only content modules can be screenless surprises — framework plumbing such as `ocr-parser` is expected to have no route, and warning about it would train the reader to ignore the…*

**Restoration Playbook if Overwritten:**
1. Treat the boot allowlist as a ceiling for removals only while `HIDDEN_MODULE_IDS` is non-empty; the all-active budget stays exact so an unexplained boot change still fails.
2. Re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget` only after the hidden set for a release is settled, and never to silence an addition.
3. Keep the screenless-content notice in `verify:hidden-omission`: removing shared domain code is a data-layer refactor, not something the omission plugin can do.

## 2026-11-30 — Granularity Advice Compares Working Files, Not Ledger Bookkeeping
Why:        An audit of the day the granularity floor landed showed the advisory naming pairs that had nothing to do with each other: IMP-276 (suggestions-backlog protection) "shares 50% of its files" with IMP-185 (the chat status line).…
Changed:    `src/domain/improvements/granularity.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/improvements/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Scoring by containment (`shared / smaller file list`): it held the store-split pair IMP-278 ~ IMP-270 at 0.60, but on 2026-11-30 it also flagged 22 pairs, including old entries with no shared outcome (IMP-283 ~ IMP-074 at 0.67, where IMP-074 is nine days older). Jaccard over working files at 0.5 keeps the clusters this audit cares about with far less noise, so the simpler metric was kept.
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvements/granularity.ts` must contain `IGNORED_OVERLAP_PATHS`, `isIgnoredOverlapPath`, `sharedWorkingFiles`, `minSharedFiles`, `overlapThreshold: 0.5` — *All five pieces are the fix: drop bookkeeping, keep working files, require two of them, and keep the half-the-work ratio.…*
- `src/domain/improvements/README.md` must contain `working-file overlap`, `never fails a gate` — *The folder README is where a chat reads what the advisory measures; it has to say that bookkeeping is excluded and that the advice is still not a gate.*

**Restoration Playbook if Overwritten:**
1. Keep the ignored-path list about bookkeeping only: if a real source path is added there, every series built on that path stops being detected.
2. Re-measure before moving the threshold: the 0.5 floor was kept because the real clusters sit at 0.50–0.67 of working files while the bookkeeping-only pairs sit at 0, and lowering it to 0.4 was measured too — 13 fold-in notes instead of 8, on unrelated older entries.
3. Keep `minSharedFiles` at 2 or higher; a single shared file is an import, not a series.

## 2026-11-30 — Boot Relock, Handoff Index, Generated Inventory Counts and Sweep Hygiene: the S4 Tools
Why:        Remove the four manual steps the plan named, each of which had already produced a wrong number in the repo, and make their rules gates instead of prose.
Changed:    `scripts/relock-boot.ts`, `scripts/handoff-list.ts`, `scripts/verify-inventory.ts`, `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `"relock:boot"`, `"handoff:list"`, `"verify:inventory"`, `"verify:sweep-hygiene"`, `npm run verify:inventory`, `npm run verify:sweep-hygiene` — *The two gates must stay in the chain they police, and the two tools are reached by the names the docs give; `verify:sweep-parity` refuses a chain gate CI never runs, so the ci.yml…*
- `.github/workflows/ci.yml` must contain `npm run verify:inventory`, `npm run verify:sweep-hygiene` — *CI runs both gates, so a stale inventory count or a fixed /tmp path fails a pull request rather than a sweep nobody repeats.*
- `scripts/verify-inventory.ts` must contain `buildModuleCatalog`, `Non-Test Files`, `--write` — *The counts come from the catalog that already feeds MODULES.md; a re-typed number is the drift this gate exists to catch.*
- `scripts/relock-boot.ts` must contain `BOOT_ENTRY_LOCK_CHECKSUMS`, `--write` — *Read-only by default and opt-in to write, so a stale hash is reported with its replacement instead of being silently pinned.*
- `scripts/verify-sweep-hygiene.ts` must contain `mkdtemp`, `engines.node` — *A named /tmp file is what made one sweep report another process result, and the Node range is what CI and the package must agree on.*

**Restoration Playbook if Overwritten:**
1. Ranked follow-ups this handoff handed off (in order of value per run): (1) LEGACY REGISTRY EMIGRATION — move the ~230 entries out of `registry-part-01..05` into `entries/`, one gate run per part, with a decision per entry about its inline rationales; wait until the per-entry write path has been stable for a release. (2) LAZY REGISTRY PROSE — prose is 338 KiB of 1,020 KiB of registry source (33%), so move `summary`, `userIntent` and `restorePlaybook` behind a lazily resolved per-id module, but change the synchronous ledger render first, because that is the blocker. (3) SUITE ISOLATION — `isolate: false` measured 126s against 185s with 16 of 228 files red on shared module state (fake-indexeddb, module singletons, timers); triage file by file before it ships. (4) PARSED STRUCTURAL GATES — convert the old substring-token guards to parsed assertions with a new `requiredCommands` invariant kind, writing the Pages and release wiring ones around the rule that those files are never edited. (5) INVENTORY NARRATIVE — the counts are generated now, but the classification sections are still hand-written; decide whether the narrative stays hand-maintained before generating more of it.
2. Not started and deliberately not planned in detail: publishing the extracted package, the starter template, and the sql.js to sqlite-wasm OPFS swap. They live in `handoff-v4-engine-extraction.yaml`; this plan only made pursuing them cheaper.
3. After a sanctioned boot edit: `npm run relock:boot` to see the new hash, `npm run relock:boot -- --write` to pin it in both places, then `npm run build && npm run verify:chunks`.
4. After moving or deleting a module: `npx tsx scripts/verify-inventory.ts --write` rewrites the counts, but the gate still fails until the section bullet is added or deleted — the list is what the count is counted from.
5. When picking up a plan: `npm run handoff:list` for title, next action, last commit and blocker; `npm run plans:claim -- list` for who holds what and how stale the heartbeat is.

## 2026-11-30 — Photo Hydration Needs Ids, and the Vault Backup Streams Instead of Stringifying Twice
Why:        The memory audit's last snapshot WARNs: an id-less photo hydration read every full-resolution data URL in one map, and the vault path held two or three serialized copies of a photo-bearing snapshot (stringify, then hash over a fresh UTF-8…
Changed:    `src/engine/primitives/jsonStream.ts`, `src/engine/primitives/crypto.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/storageAdapter.ts`, `src/domain/backupVault.ts`, `src/engine/__tests__/jsonStream.test.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/__tests__/pedigreeLazyFetch.test.ts`
Rejected:   Capping the id-less photo reads to a page: a partially hydrated map silently looks complete to the caller, so the unbounded mode was removed instead of bounded.
Status:     active

**Automated Invariants Checked:**
- `src/storage/webSqliteAdapter.ts` must contain `if (!photoIds || photoIds.length === 0) return out;`, `if (!batchIds || batchIds.length === 0) return out;`, `if (!entryIds || entryIds.length === 0) return out;` — *An id-less call that reaches the table again restores the whole-photo-table hydration peak the audit reported.*
- `src/domain/backupVault.ts` must contain `createVaultBackupJsonStream`, `iterateJsonTextChunks`, `sha256HexTextStream` — *The streamed envelope is only bounded while it iterates the snapshot in chunks; stringifying it first brings back the copies.*
- `src/engine/primitives/jsonStream.ts` must contain `export function* iterateJsonTextChunks` — *The streamed document must concatenate to `JSON.stringify(value)` byte for byte, or stored checksums stop matching on load.*

**Restoration Playbook if Overwritten:**
1. Never re-add a no-id branch to the batch photo readers: page ids in from the screen and let each read take chunks of 200.
2. Keep the streaming vault write on `writeChunksToOpfsDir`; it re-runs the chunk producer on a QuotaExceededError retry, so the producer must stay re-callable.
3. Validate `iterateJsonTextChunks` against `JSON.stringify` (including `undefined` members and Dates) before trusting a new streamed payload with a checksum.

## 2026-11-30 — OPFS Vault Retention Pinned at Its Boundary
Why:        The vault already had cap tests for monthly, pre-upgrade and recovery dumps, but nothing pinned the boundary itself (exactly at the cap, one past it), nothing exercised the pre_reset kind, and the exported MAX_* constants looked…
Changed:    `src/storage/__tests__/opfsStorage.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/opfsStorage.test.ts` must contain `retention decisions`, `policy.preResetCap`, `MAX_PRE_RESET_OPFS_BACKUPS` — *These three strings are the boundary rule, the kind that was never exercised and the declared-constant finding; losing any of them turns the block back into a count check.*

**Restoration Playbook if Overwritten:**
1. Save through `saveOpfsVaultBackup` with `policyOverride` so the case states its caps instead of inheriting whatever device tier the test host is detected as.
2. Mock `Date.now` to walk the clock forward; the vault orders strictly by `createdAtIso`, so identical timestamps make the "oldest is pruned" assertion meaningless.
3. If the MAX_* constants ever become the enforcement source, replace the tier-equality case with real assertions on the enforcement path.

## 2026-11-30 — V4 List Schedules Claim Safety And A Handoff Landing Check
Why:        A review of this project’s follow-ups found two that should be done immediately after the Alpha 3 tag: registry claim safety (prune deletes a claim by number, so a live reservation below the newest id can vanish;…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Adding either item to the Alpha 3 tag: the pin is one row from done, its constraints forbid new work, and its numbers must come from gates run on the tag commit — so landing tooling now would invalidate the verified tree to ship something no user can see. A new planning document was rejected too: the milestone registry is already where the V3 triage shelved work, and a second list would drift from it.
Status:     active

**Automated Invariants Checked:**
- `src/domain/milestones.ts` must contain `claim-safety`, `handoff-landing-check`, `0.1.0-alpha.4` — *The two items and their target release are the whole change: dropping either id removes scheduled work, and a target other than Alpha 4 would silently promote tooling into the…*
- `src/domain/__tests__/milestones.test.ts` must contain `claim-safety`, `handoff-landing-check` — *The V4 record is only preserved if a test reads it; without this the two items can vanish in a refactor and nobody notices until the friction returns.*

**Restoration Playbook if Overwritten:**
1. Keep both items at `0.1.0-alpha.4`: the Alpha 3 pin is release-copy truth and verification only, and neither item changes anything a user sees.
2. Keep the descriptions specific — claim pruning by token and a command that checks conflict markers, renders and `origin/main` — because a vague roadmap row ("improve the registry") cannot be scheduled or verified.
3. When either lands, follow `supersededBy` rather than deleting the row: the V4 record is how the next cycle remembers why the tooling moved.

## 2026-11-30 — A Quiet Hold Is Adoptable and a Live Hold Has an Owner
Why:        The owner read the two gaps in plain English and said the first one already drove them nuts: `verify:plans` scores a claim past the eight-hour window free and puts it back in the free list, but `claim` still refused with "claimed by X —…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/planClaims.ts` must contain `resolveClaim`, `holdOwnershipProblem`, `planHoldExpiryHours` — *All three are the rule: adoption is what makes a quiet hold match the gate, ownership is what stops a mistyped plan name freeing another chat’s work, and the expiry warning is…*
- `scripts/plan-claim.ts` must contain `fetchBase`, `newestClaim`, `RELEASE_REASONS`, `holdOwnershipProblem` — *The CLI is where a stale local view used to overwrite a pushed claim; reading the base branch, choosing the newer claim, and refusing a foreign label unless forced are the four…*
- `docs/plans/claims/README.md` must contain `A quiet hold belongs to whoever claims it next`, `only act on a hold whose label matches` — *The README is what a chat reads before claiming; if it still says a quiet hold is refused, the documented rule and the tool disagree again.*

**Restoration Playbook if Overwritten:**
1. Keep adoption tied to `PLAN_HOLD_QUIET_HOURS`: if the window changes, adoption and the gate move together or a plan becomes free-but-unclaimable again.
2. Keep `--force` the only override for another chat’s hold, and keep it printing whose hold it breaks; silently relaxing the label check brings back the accidental release.
3. Leave the release reason in the printed line and the commit message. Storing it in a shared file would recreate the merge treadmill the per-plan claims removed.

## 2026-11-30 — The Ledger Render Takes Prose From a Resolved Map, Byte-Identical
Why:        The synchronous render was the blocker the previous handoff recorded: prose cannot move behind a dynamic import while the ledger renderer reads it off the entry. Establish the contract first, prove it changes nothing, then move data.
Changed:    `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `docs/plans/handoff-registry-prose-split.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `loadImprovementsProse`, `prose?: ImprovementProseMap`, `proseText.restorePlaybook` — *The async loader, the optional map on the renderer and the playbook read are the three halves of the seam; without the last one the legacy branch silently keeps reading the entry…*
- `src/domain/__tests__/improvementRegistry.test.ts` must contain `renders a byte-identical ledger from the lazily resolved prose map` — *This is the proof that lets S2–S4 move prose: a render through the map must equal the inline render, character for character.*
- `src/components/DiagnosticsAndSupportPanel.tsx` must contain `loadImprovementsProse()`, `formatImprovementsMarkdown(undefined, rationales, prose)` — *The panel is the only in-app consumer; if it stops awaiting the loader its download silently falls back to the entry fields and the split would ship a stale copy.*

**Restoration Playbook if Overwritten:**
1. Keep the map optional: a synchronous Node caller (regen-ledgers, verify-improvements) passes nothing today, and S2 gives it a disk reader rather than making the renderer async.
2. Any new ledger renderer takes the same `ImprovementProseMap`; never read `summary`, `userIntent` or `restorePlaybook` off an entry inside a render path again.
3. The byte-identity test is the gate for every later prose move: run it first when a slice relocates fields, because a change in whitespace there is a change in the generated ledger.

## 2026-11-30 — Make the Site Crawlable: Static First Paint, Real Links, Clean Crawl Surface
Why:        A crawlability audit measured the shipped site the way a search engine does and found the crawl preflight closing both steps as OK while the shell carried one character of body text, the app offered no link for a crawler to follow, and a…
Changed:    `index.html`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `scripts/siteIdentity.ts`, `vite.config.ts`, `public/robots.txt`, `public/llms.txt`, `public/sitemap.xml`, `public/404.html`, `src/components/__tests__/moduleGating.render.test.tsx`, `EXTRACTION_INVENTORY.md`, `prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/claims/IMP-348.json`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

**Automated Invariants Checked:**
- `index.html` must contain `pedigree-static-intro`, `<h1>The Free Pedigree Project</h1>`, `%SITE_VERSION%`, `"@type": "WebSite"` — *The static intro is the only content a non-rendering crawler can index; losing it puts the indexable URL back to zero characters, and the WebSite node is what separates an app…*
- `src/App.tsx` must contain `href={routeHrefFor(item.id, import.meta.env.BASE_URL)}` — *The anchors are the crawlable link graph; reverting navigation to plain buttons removes every edge a crawler can follow, which is the defect this entry exists to close.*
  - Forbidden regression: `onClick={() => handlePrimaryNavClick(item.id)}`
- `public/robots.txt` must contain `Disallow: %SITE_BASE%assets/prompts-manifest.json`, `Sitemap: %SITE_URL%sitemap.xml`, `User-agent: GPTBot` — *The token form keeps the block correct on a subpath build; a bare `Disallow: /` would de-index the whole app.*
  - Forbidden regression: `Disallow: /`
- `public/404.html` must contain `<meta name="robots" content="noindex" />`, `%SITE_BASE%` — *Without `noindex` the redirect stub is indexable thin content, and dropping the tokenised redirect breaks the Pages SPA fallback.*
- `public/llms.txt` must contain `%SITE_URL%`, `AGPL-3.0-or-later` — *The token form is what keeps the summary correct on a subpath build, and the licence line is the one claim a copy of this file must not lose.*
- `scripts/siteIdentity.ts` must contain `'llms.txt'` — *`llms.txt` is copied verbatim out of `public/`, so leaving it out of `SITE_IDENTITY_PUBLIC_FILES` ships literal `%SITE_URL%` tokens where the links should be.*

**Restoration Playbook if Overwritten:**
1. Keep the static intro inside `#root`: React replaces it on mount, and the inline guard removes it on `load` so a slow boot cannot leave it above the app. Removing it from the markup returns the site to a JavaScript-only shell.
2. Keep navigation as anchors with `?route=` hrefs. Do not convert back to buttons to "simplify" the click handler — that is the link graph.
3. Re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` whenever `index.html` or `src/App.tsx` changes; the lock is what makes an accidental entry edit fail loudly.
4. Keep `Disallow` tokenised and keep `noindex` on the 404 stub; `verify:site-identity` does not catch either.
5. Do not treat the open findings as fixed: verification needs the owner's Search Console account, and a multi-URL surface needs path routes plus prerendering that keeps `?route=` working for QR codes, share targets and the Android wrapper.

## 2026-11-30 — The Chat Title Names The Topic, Then The Plan
Why:        The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line…
Changed:    `AGENTS.md`, `src/domain/improvements/entries/imp-349.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `STATUS: <state of the work now>`, `One line, ≤ 45 characters in total` — *The worked example and the topic budget are the rule; without them the title drifts back to free-form step prose or grows until the plan name is what the phone truncates.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-350 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Keep the plan name a fixed suffix: the topic carries the budget, so trimming `handoff - coverage - ratchet` to fit breaks the paste-ready title the owner relies on.
2. Write the file name with its dashes spaced, not a prose description — `handoff - coverage - ratchet`, never `the coverage work`.

## 2026-11-30 — A Wiped or Corrupted Herd Comes Back Instead of Vanishing
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the ways it can go wrong all look the same on screen: a missing blob, a corrupted header, another tab’s newer write, or the browser having wiped the site’s storage.…
Changed:    `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-350.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/webSqliteAdapterRecovery.test.ts` must contain `rebuilds a real SQLite file from the JSON mirror`, `pauses auto-seed on a corrupt file with no mirror`, `rebuildCleanDatabase drops the herd, reseeds` — *These are the three silent failures: a herd that never came back, a seed that overwrote the last copy, and a reset that left an unreadable file.*
- `vitest.config.ts` must contain `'src/storage/**': { statements:` — *Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-351 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Seed the mirror or the corrupt bytes directly in the fake IndexedDB map: the adapter’s own mirror write is fire-and-forget and rate-limited, so a test that races it is flaky for the wrong reason.
2. Assert the reason on `getWipedRecoveryContext()` and the exact bytes left on disk, not just the returned snapshot — a shell returned without the context hides the pause from the recovery UI.
3. For an “empty” store, clear the species profiles too: the recovery branch is guarded on animals and species being empty together, so the default fixture never reaches it.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — The Silent Startup Repairs Reach The Disk
Why:        After the first screen paints the store keeps working on the herd: it repairs a parent link that points at an animal that is gone, trims old resolved sync conflicts, asks the browser for a permanent storage lock and reloads the herd when…
Changed:    `src/hooks/__tests__/deferredMaintenanceEffects.test.tsx`, `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-351.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/deferredMaintenanceEffects.test.tsx` must contain `repairs a parent link that points at a missing animal and persists the repair`, `prunes resolved sync conflicts past the window and keeps an open one`, `swaps in another tab’s herd and falls back to a species that still exists` — *These are the three silent failures: a repair that never reached the disk, a review log that never shrank, and a screen that stayed stale after another tab saved.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:` — *Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *This is the newest measurement; the next slice that moves the registry prose updates these numbers here and turns them back into shape tokens.*

**Restoration Playbook if Overwritten:**
1. Seed the conflict rows into `fake-indexeddb` through `saveSyncConflictInIdb` before mounting: the deferred pass only runs after the first paint, so rows written after boot are never read by it.
2. Assert the adapter’s stored snapshot for a repair, not the rendered one — the store repairs `snapshotRef` and the UI copy would still look right if the write had been skipped.
3. Fire the captured cross-tab handlers inside `act` and wait for the snapshot swap: the reload is queued, so the handler returning is not the reload finishing.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — The Herd Survives a SQLite That Will Not Start
Why:        Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module.…
Changed:    `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts`, `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `src/storage/webSqliteAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-352.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts` must contain `sql.js refused to initialise in this session`, `Ephemeral In-Memory Store (Private/Restricted Mode)`, `keeps the original photo bytes when a later save only carries the thumbnail` — *The engine mock is what reaches the fallback at all, the engine name is what the About screen shows, and the photo merge is the one write that can silently destroy bytes the user…*
- `src/storage/__tests__/webSqliteAdapterCollections.test.ts` must contain `pedigree graph queries`, `terminates on a parent cycle and clamps an oversized depth to eight generations`, `refuses to grow past the record cap` — *A pedigree walk that loops on corrupt parent links or grows without a cap freezes the tab; these three cases are the guards, so renaming them must fail the ledger gate.*
- `src/storage/webSqliteAdapter.ts` must contain `else if (this.fallbackSnapshot) {`, `const MAX_RECORDS = 512;` — *Dropping the fallback branch turns every save in a session without SQLite into a no-op, and dropping the cap lets a wide pedigree request read the table forever.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.*
- `vitest.config.ts` must contain `'src/storage/**': { statements:`, `thresholds: {` — *Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Mock the engine, not the browser: hiding IndexedDB still boots in-memory SQLite, so only a refusing sql.js reaches the JSON fallback.
2. Assert what the user gets back (the photo bytes, the loaded snapshot, the pedigree answer), never an internal fallback field.
3. Seed at least 513 animals for the record cap and 70 distinct parents for the chunking: the interesting branch only opens past those bounds.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — The Backup Sync Folder Answers Before It Writes
Why:        The Backup Sync folder is the one place the app writes outside its own sandbox, and the status around it is easy to get wrong: a folder that was never picked, a permission the browser took back after a restart, and a write that failed all…
Changed:    `src/storage/__tests__/localSyncChannelsFolderSync.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-353.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/localSyncChannelsFolderSync.test.ts` must contain `reads only peer deltas and writes its own delta plus the master snapshot`, `stops scanning after the peer-file batch limit`, `skips encrypted peers without a passphrase and decrypts them when it matches` — *These three cases are the whole point of the folder channel: peer-only reads, a bounded scan, and encrypted deltas that stay locked without the passphrase.*
- `src/storage/__tests__/localSyncChannelsFolderSync.test.ts` must contain `'pedigree-vault-archive:true'`, `Archive sync file handle does not support createWritable().` — *The archive subfolder is where expiring backups are offloaded, and the failed write is the one path that must never look like a successful push.*
- `src/storage/__tests__/localSyncChannelsFolderSync.test.ts` must contain `resumes a persisted folder sync only while permission is granted`, `reason: 'permission_required', folderName: 'Farm Sync'` — *A resume that ignores a revoked permission would write into a folder the user has taken away; the reason and folder name are what the screen shows.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The budget file must keep a data-chunk ceiling of its own; the number is re-measured by `--write-budget`, so pinning the key keeps this invariant true across every ratchet instead…*
- `vitest.config.ts` must contain `'src/storage/**': { statements:`, `thresholds: {` — *Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Reach the handle paths through `setBackupSyncHandleForTest`: fake IndexedDB refuses to clone a handle that carries functions, so a stored one silently falls back to no record.
2. Assert the user-visible outcome (files written, status fields, skip reasons) rather than internal flags, and drop the test override before checking what disconnect left behind.
3. Build directory handles from plain objects with `kind`, `entries()` and `getFileHandle()`; that is the whole File System Access surface these paths touch.
4. Keep the archive push and the flat-handle push as separate cases: a handle without `getDirectoryHandle` writes in place, which is a different file path from the archive subfolder.

## 2026-11-30 — Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade
Why:        A show result edits the animal that earned the legs, a feed allocation consumes the lot it was charged to and can top up the cage, and the biosecurity purge deletes tag photos while keeping the lot numbers.…
Changed:    `src/hooks/__tests__/showAndFeedActions.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-354.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/showAndFeedActions.test.ts` must contain `Selected feed batch no longer exists.`, `Biosecurity auto-purge is set to Manual Only (0 days).`, `Feed allocation removed and batch stock restored.` — *These are the refusals and receipts a breeder sees around feed stock; losing them would leave the abort, the manual-only window and the restore path untested.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:`, `'src/components/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.*
- `src/hooks/workspaceStore/useShowAndFeedActions.ts` must contain `export async function saveShowAction`, `purgeExpiredFeedTagPhotosPure` — *The suite drives these two entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-355 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`); assert on those, not on the camelCase names `createOutboxOperation` accepts.
2. The biosecurity purge needs a photo payload, an indexed lot number and a capture date past the window; a fixture missing any of those exercises a skip branch instead of the purge.
3. An allocation edit never re-deducts stock, and the cage top-up is gated on `syncLinkedCageFeed` plus a cage target; assert the batch and cage writes separately so a half-applied cascade is visible.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area's floor alone when nothing in that area moved.

## 2026-11-30 — The Flat Collections Are Tested Where They Normalise and Tombstone
Why:        Every breeder record outside the animal/litter core — money, clients, reservations, wool, mileage, journal, judges and CRM reminders — is saved through the same `saveEntityRecord` path with its own normaliser.…
Changed:    `src/hooks/__tests__/collectionActions.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-355.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/collectionActions.test.tsx` must contain `Saved waitlist entry #1 for Ada Lovelace.`, `Saved reservation SA-0004 (Ada Lovelace).`, `Added Master Task: Call about deposit` — *These receipts prove the normalisers, the agreement numbering and the CRM task name are still asserted, not just the row shape.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:`, `'src/components/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.*
- `src/hooks/workspaceStore/useCollectionActions.ts` must contain `export function useCollectionActions`, `createCrmReminderTask` — *The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-356 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Assert the persisted row, not the draft: builders trim, default and clamp, so a fixture that already looks clean proves nothing. Keep the blank and invalid inputs in the test.
2. Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`) even though `createOutboxOperation` accepts camelCase.
3. A reservation save only cascades to its waitlist entry for an Active/Matched row and a status other than Cancelled/Inquiry Hold; test both sides or the skip branch stays dark.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — Sync Orchestration Is Tested Where It Moves a Barn Between Devices
Why:        LAN reconciliation, cloud app-folder sync, the verified pre-upgrade backup and the archive/restore actions are the paths a breeder trusts with the only copy of a herd.…
Changed:    `src/hooks/__tests__/syncOrchestration.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-356.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/syncOrchestration.test.tsx` must contain `LAN P2P merged 1 op(s) cleanly.`, `Verified Pre-Upgrade Safety Backup saved (1 animals`, `Deleted archive bundle from OPFS /archives.` — *These receipts prove the peer merge, the verified backup and the archive cleanup are still asserted instead of only their returned values.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:`, `'src/components/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.*
- `src/hooks/workspaceStore/useSyncActions.ts` must contain `export function useSyncActions`, `reconcileP2pOutboxOps` — *The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-357 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Keep `mergeDeltaOperations` real in these tests: the applied counts and conflict rows are the guarantee, and stubbing the merge would only test the stub.
2. The background cloud tick must never toast or report an error; if a test needs to observe the failure, observe the returned result, not the UI setters.
3. `buildDeltaFilePayload` is snake_case (`device_id`) and filters to the exporting device, so a peer-authored op in the fixture proves the filter rather than padding the count.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — Every SQLite Collection Is Saved and Read Back, Not Just Mapped
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the adapter writes every table through its own SQL and row mapper. A column that stops being written, a batch writer that mislabels a row or a delete that leaves the row…
Changed:    `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-357.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/webSqliteAdapterCollections.test.ts` must contain `round-trips animals, photos and both delete paths`, `inspectRawSqliteBytes`, `importRawSqliteBytes` — *The photo/delete round trip and the raw-byte export-inspect-import path are the two places a regression would silently lose herd data.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:`, `'src/components/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.*
- `src/storage/webSqliteAdapter.ts` must contain `export class WebSqliteAdapter`, `async importRawSqliteBytes` — *These are the class and the raw-import entry point the suite drives; a rename must fail the ledger gate rather than leave the tests pointing at nothing.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-358 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Keep the sql.js database real: the stubbed IndexedDB layer only holds the bytes, so the SQL, row mappers and snapshot readers are what the assertions exercise.
2. Read the settings row before saving and reuse its id; a fresh id appends a second `workspace_settings` row and `LIMIT 1` keeps returning the original.
3. Assert the row after a load, not the value passed to the writer — the mappers normalise dates, photo payloads and defaults on the way back out.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right
Why:        Two silent failures sit in the store. An export can serialise before the last writes land and hand back a database with no animals, which a breeder then trusts as their backup.…
Changed:    `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-358.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx` must contain `swaps in the imported herd, clears backup markers`, `reloads from the adapter when another tab commits`, `opens the scanned animal profile from a QR deep link` — *These are the three silent failures: an untrusted backup, a restore that did not take, and a scan that landed on the wrong screen.*
- `src/hooks/workspaceStore/useBackupFileTransfers.ts` must contain `const exportSqliteBytes = useCallback`, `const importSqliteBytes = useCallback` — *The suite drives these exact seams; a rename must fail the ledger gate instead of leaving the tests pointing at nothing.*
- `src/hooks/workspaceStore/useSnapshotReload.ts` must contain `subscribeCrossTabDbCommits` — *The store still subscribes to cross-tab commits and the suite drives that subscription, so a rename must fail the ledger gate.*
- `vitest.config.ts` must contain `'src/hooks/**': { statements:`, `'src/storage/**': { statements:` — *Shape tokens, not numbers: IMP-357 owns the current floors, so an older pin would break the next ratchet.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-348 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Keep the store mounting for real: only the raw byte boundary is stubbed, so the safety backup, settings clean-up and selection pruning run as shipped.
2. Assert the message a breeder sees, not an internal flag — a silently swallowed restore failure is exactly the bug this slice exists to catch.
3. Set the deep link with history.replaceState before mounting; the store reads location.search once during boot and then cleans the query away.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — Private Browsing Keeps Working Instead of Failing Every Save
Why:        With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session.…
Changed:    `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-359.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts` must contain `boots the sample herd in memory and says the session is ephemeral`, `still exports a real SQLite file from memory`, `imports raw SQLite bytes into a second ephemeral tab` — *Mode detection, a usable export and a working restore are the three promises Private Browsing makes to a breeder.*
- `src/storage/webSqliteAdapter.ts` must contain `isEphemeralMode()`, `ephemeralMode = true` — *The suite exists to pin the ephemeral branch; if the flag or its setter disappears the tests would silently exercise the disk path instead.*
- `vitest.config.ts` must contain `'src/storage/**': { statements:`, `'src/hooks/**': { statements:` — *Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *Shape token, not a number: IMP-349 owns the current ceiling, so the next ratchet edits one place rather than history.*

**Restoration Playbook if Overwritten:**
1. Stub `indexedDB` to undefined rather than deleting it: the adapter probes the global and jsdom keeps its own window reference.
2. Assert the mode flag and the epoch together; the in-memory seed counts as the first write, so an epoch of 0 would mean the seed never happened.
3. Keep the export assertion on the real `SQLit` header — a JSON fallback dressed up as a database is exactly the bug this guards.
4. Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.

## 2026-11-30 — Owner Checks Instead Of A Blocking Human Gate
Why:        The livetest of the phase pass-through showed the release tail still stopping at `release-check-p2` because the human gate is not something a runner can satisfy.…
Changed:    `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `docs/HUMAN_ACK.md`, `docs/human-ack-signoffs.json`, `.github/workflows/release.yml`, `.github/workflows/ci.yml`, `package.json`, `src/domain/__tests__/humanAck.test.ts`, `src/domain/improvements/entries/imp-360.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/scripts/human-ack.mjs` must contain `HUMAN_ACK_OPEN`, `HUMAN_ACK_STALE`, `openItems`, `signItemsOfStep` — *The queue, its gate and its freshness check live in one script; splitting them is how the checklist and the state start disagreeing.*
- `prompts/preflight/uni/scripts/preflight-log.mjs` must contain `OWNER_CHECK`, `signItemsOfStep` — *The writer is where the run stopped; it must record the gate and tick the rows when a person really signed, not park the cursor.*
- `prompts/preflight/uni/scripts/preflight-state.mjs` must contain `human_open`, `next_human` — *The reader reports the open rows so the status line can nag; it must never turn them into a blocked reason, or the run stops again.*
- `docs/HUMAN_ACK.md` must contain `HUM-1`, `HUM-6` — *Every owner check is rendered into the committed checklist; an item that exists only in a prompt module is one nobody ticks.*
- `.github/workflows/release.yml` must contain `allow_unacked`, `human-ack.mjs --check` — *The release button is the only thing that can publish, so the signature belongs there — with an explicit override rather than a silent pass.*
- `src/domain/__tests__/humanAck.test.ts` must contain `HUMAN_ACK_OPEN`, `HUMAN_ACK_STALE`, `OWNER_CHECK` — *The claim is only real if a test drives the gate and reads the state the writer left behind.*

**Restoration Playbook if Overwritten:**
1. A human-gated step records `awaiting_human` and advances; it never holds `resume_cursor`, and nothing in the sweep treats an unsigned row as unfinished work.
2. Owner checks are declared once, in the prompt module between `HUMAN_ITEMS_START` and `HUMAN_ITEMS_END`, and rendered into `docs/HUMAN_ACK.md`; never duplicate the text in the manifest or hand-edit the doc (`npm run verify:human-ack`).
3. The gate belongs to the manual release workflow (`allow_unacked` is the explicit override), not to the agent run, because publishing is what a person actually decides.
4. Sign with `npm run human-ack -- sign <id> --note "<what you checked>"`; `--human-signoff` on the state writer ticks every row of that step at the same time, so `completed` and the checklist cannot drift.

## 2026-11-30 — The Operator Documents Are Readable Inside Admin
Why:        The pre-release sweep existed only as a Google Doc and the agent rules only as a prompt file, so checking either meant leaving the app; the owner asked for the converted document to be reachable from Admin and to vanish with the Admin…
Changed:    `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `src/app/adminDocs/AGENT_EXPECTATIONS.md`, `src/components/AdminScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/AdminScreen.tsx` must contain `PRE_RELEASE_VERIFICATION_MARKDOWN`, `AGENT_EXPECTATIONS_MARKDOWN`, `?raw` — *The `?raw` imports are what keep the prose in the Admin chunk; a route or a lazy import would move it into a chunk that loads without the module.*
- `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` must contain `## Phase 1`, `## Phase 5`, `Legacy browser` — *The five phases and the legacy matrix are the document; a partial conversion would read as a different procedure.*

**Restoration Playbook if Overwritten:**
1. The source of truth is the owner’s Google Doc: re-export it and re-convert rather than editing the copy in place, so the repo page and the original stay the same text.
2. Keep the pages under `src/app/adminDocs/`; moving them to `docs/` fails `verify:layers`.
3. After editing either page, re-run the Admin screen test — it opens both cards and renders them, so a broken import shows up there rather than only in the browser.

## 2026-11-30 — `MarkdownLite` Renders The Operator Pages Instead Of Their Source
Why:        Opening either documentation page from Admin showed `# Pre-Release Browser & Device Verification`, literal `**bold**`, flattened pipe tables and backticks, which is a source file rather than a page the owner can read.
Changed:    `src/components/MarkdownLite.tsx`, `src/components/__tests__/markdownLite.render.test.tsx`, `src/components/AdminScreen.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `scripts/chunk-budget.json`
Rejected:   A Markdown library (`marked`, `markdown-it`, ~40 KiB) and `dangerouslySetInnerHTML`: the page set uses four constructs, the bundles are budgeted, and HTML injection would need a sanitiser to be safe with text an agent later edits.
Status:     active

**Automated Invariants Checked:**
- `src/components/MarkdownLite.tsx` must contain `INLINE_PATTERN_SOURCE`, `new RegExp(INLINE_PATTERN_SOURCE`, `PART 1 — FOR HUMANS` — *The per-call regex is the fix for the frozen modal: a shared `/g` pattern has its lastIndex reset by the recursive call and never terminates.*
- `src/components/__tests__/markdownLite.render.test.tsx` must contain `once-freezing path`, `without hanging` — *Those two cases are the regression guard; without them the freeze is only caught by opening the modal by hand.*

**Restoration Playbook if Overwritten:**
1. Keep the per-call regex and its comment: the freeze came from a shared global regex whose lastIndex the recursive call reset.
2. Do not add a Markdown package to fill a gap — extend this file, which is what keeps the chunk budget flat; unsupported nesting degrades to text on purpose.
3. Run `npx vitest run src/components/__tests__/markdownLite.render.test.tsx`; a reintroduced shared regex shows up as a timeout, not a failed assertion.

## 2026-11-30 — The Claim-Protocol Remainder Moves To The V4 List
Why:        Two checkpoints were still open in `handoff-claim-protocol` when the Alpha 3 pin reached its tag row: CP3 (a command that proves a commit is on `origin/main`) and CP4 (parent-chain, duplicate-topic, instruction invariants and the archived…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-claim-protocol.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/milestones.ts` must contain `claim-relationships`, `handoff-landing-check`, `verify:landed` — *The item id is where CP4 is scheduled, and `verify:landed` is where CP3 lives; dropping either deletes work that no longer exists in any plan file.*
- `src/domain/__tests__/milestones.test.ts` must contain `claim-relationships`, `verify:landed` — *A deleted plan is only safe to delete while a test reads the list that inherited its rows; without this the remainder can vanish in a refactor unnoticed.*

**Restoration Playbook if Overwritten:**
1. Keep both remainders at `0.1.0-alpha.4`: neither changes anything a user sees, and the Alpha 3 line had already been pinned.
2. Keep each row specific — a command that checks `origin/main` ancestry, a parent chain the gate can follow — because a vague roadmap row cannot be scheduled or verified.
3. When either lands, follow `supersededBy` rather than deleting the item; this list is the only record of why the handoff was retired rather than finished.

## 2026-11-30 — Agent Rule Files Are Checked, Not Trusted
Why:        An audit found that the six platform copies of the project rules had drifted from `AGENTS.md` — retired `PENDING:`/`HELD:` openers, no turn-end line, no logging destination — and that `prompts/master_system_prompt.md` told every platform…
Changed:    `scripts/verify-agent-config.ts`, `package.json`, `.github/workflows/ci.yml`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/__tests__/promptsCatalog.test.ts`, `metadata.json`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-agent-config.ts` must contain `id: 'layers'`, `AGENTS_BUDGET_BYTES = 40 * 1024`, `teaches the retired` — *The layer boundary and the one-ending check are the two rules the audit found unenforced; deleting either check leaves the file that says it verifies them, which is worse than no…*
- `GEMINI.md` must contain `@domain/*`, `@app/*` — *Gemini and AI Studio read this file instead of `AGENTS.md`; without the boundary line the layout rule is unenforced on the platform that imports the repo most often.*
- `package.json` must contain `verify:agent-config` — *A gate outside the `verify` chain runs only when someone remembers it, which is the failure mode the gate exists to remove.*
- `.clinerules` must contain `## Quick Non-Negotiables`, `@domain/*`, `Need from you:` — *Cline reads only this file, so the boundary rule, the reporting protocol and the turn-end line all have to be here; the flat bullet list was the copy that drifted first.*
- `.roorules` must contain `## Quick Non-Negotiables`, `@domain/*`, `Need from you:` — *Roo Code reads this root file and nothing else here, so losing the heading or the boundary rule silently unenforces both on that platform — the pair is no longer a copy of…*

**Restoration Playbook if Overwritten:**
1. Re-run `npx tsx scripts/verify-agent-config.ts` after any edit to a rule file: it names the file and the missing rule, so the fix is the printed line, not a rewrite of the file.
2. Keep the ending check prohibitive-aware: `Never end a run with `Complete:`…` is the fix, an imperative `End tasks with only `Complete:` is the defect.
3. Raise the `AGENTS.md` budget only with a measured size in the entry, and move detail into `docs/` behind a pointer before raising it again.

## 2026-12-01 — The Recovery Path Is Tested, Not Just Written
Why:        Every breeder-facing promise in `src/storage/opfsStorage.ts` leans on a read-back path that no suite exercised: restore your own backup, open an archived herd after the folder index was lost, and salvage what is left of a database whose…
Changed:    `src/storage/__tests__/opfsStorageSalvage.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/opfsStorageSalvage.test.ts` must contain `readOpfsVaultBackupRawJson`, `rebuilds a lost or corrupt archive index`, `dumpIndexedDbDatabaseToOpfs`, `inspectOpfsNamespaces` — *These four cover the promises that only matter after a failure; a suite that drops one of them still passes and still reads as full recovery coverage.*
- `vitest.config.ts` must contain `'src/storage/**': { statements:` — *The storage floor is the number this suite earned; leaving it at 70 lets a later slice remove the recovery suite without the gate noticing.…*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The entry prose is registry data, so the data-chunk ceiling has to move with it; the pin belongs to the newest entry only.*

**Restoration Playbook if Overwritten:**
1. Restore the read-back cases before the write cases: a delete that reports success and a reader that returns null afterwards is the pair that proves the index and the file both moved.
2. For the index rebuild, delete `archives-index.json` through the in-memory tree rather than writing a fake: the rebuild path only runs when the index is genuinely absent or unparsable.
3. Keep the salvage-dump assertions on the parsed JSON, not the metadata alone — a streamed dump that loses a batch still returns a plausible byte size and checksum.

## 2026-12-01 — One Suite Run Per Sweep, and a Sweep Table the Parity Gate Can Police
Why:        The owner asked for row 4 of the sweep table to be folded into the aggregate so nobody runs the test suite twice, and for a check that a CI gate cannot go missing from the sweep table again — `verify:hidden-omission` had been one.
Changed:    `scripts/verify-sweep-parity.ts`, `AGENTS.md`, `scripts/README.md`, `src/domain/improvements/claims/IMP-374.json`, `src/domain/__tests__/sweepParity.test.ts`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-sweep-parity.ts` must contain `Phase 1`, `SWEEP_ONLY`, `the full-sweep table`, `sweepRows` — *The third leg is only real while it reads the Phase 1 section, can name the one gate the sweep runs that CI does not, and reports drift in the table rather than in a list nobody…*
- `AGENTS.md` must contain `| 8c | Hidden modules |`, `with the full suite running once inside` — *The hidden-module gate needs its own row because no aggregate covers it, and the aggregate row must keep saying that the suite runs once inside `verify:coverage` — that sentence…*
- `src/domain/__tests__/sweepParity.test.ts` must contain `npm test`, `verify:hidden-omission`, `is not satisfied by prose` — *The two failures this leg exists for — a gate CI runs with no step, and a second suite run — are only trustworthy while a test proves the check fails on them, and the prose case…*
- `scripts/README.md` must contain `never names a gate CI runs` — *The gate table is where a sweep author learns what the check does; it claimed the sweep-document comparison before the code made it, and now has to keep describing it.*

**Restoration Playbook if Overwritten:**
1. Add a gate to the `verify` chain and to `ci.yml` together, then name it in the Phase 1 table — `npm run verify:sweep-parity` fails from whichever of the three lists is missing it.
2. A build-only gate is not covered by the aggregate row: `BUILD_ONLY` exempts it from the chain, so it needs its own Phase 1 step, and the sweep-table leg is what refuses the omission.
3. Never reintroduce a bare `npm test` step, in the table or the chain: `verify:coverage` runs every test file once, and the parity gate now reads the sweep table for the second execution.
4. `preflight:lint` is the only sweep command CI does not run, because `preflight.yml` owns it; it lives in `SWEEP_ONLY` with that reason rather than in a silent skip.

## 2026-12-01 — The Preflight Scripts Folder Keeps Its Lowercase Rule
Why:        `npm run preflight:lint` failed on `main` with `Uppercase name: prompts/preflight/uni/scripts/README.md`. Every file under `prompts/preflight/` must be lowercase — that tree is copied to other machines and platform prompt fetchers are…
Changed:    `prompts/preflight/uni/scripts/readme.md`, `docs/README.md`
Status:     active

**Automated Invariants Checked:**
- `docs/README.md` must contain `prompts/preflight/uni/scripts/readme.md` — *The docs index is the only prose pointer to the script documentation; repointing it is what keeps the rename from leaving a dead link behind.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The newest entry pins the shape of the data budget, not its number: the ceiling is derived from the registry source size, so no ledger entry has to move this token.*
- `prompts/preflight/uni/scripts/readme.md` must contain `preflight-lint.mjs`, `No dependencies.` — *The linter name and the zero-dependency rule are what a reader opens this file for; if it loses either it no longer documents the folder it sits in.*

**Restoration Playbook if Overwritten:**
1. Run `npm run preflight:lint` after adding any file under `prompts/preflight/`: it names the offending path, and the fix is the filename, not an exception in the linter.
2. Keep folder documentation in the prompts tree under a lowercase name; `README.md` is fine in `src/`, `docs/` and `scripts/`, which the linter does not scan.

## 2026-12-01 — A Release Is A Manual Dispatch, Not A Pushed Tag
Why:        The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the…
Changed:    `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md`, `README.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/read/release-check-readme.md`, `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `docs/plans/handoff-v3-pin-readiness.yaml`, `src/domain/releaseCopyAudit.ts`, `src/domain/__tests__/releaseCopyAudit.test.ts`, `scripts/audit-docs.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `docs/HOW_TO_CREATE_A_RELEASE.md` must contain `every release is a manual dispatch`, `Never push a `v*.*.*` tag` — *This is the guide a future reader opens first; without the owner decision at the top it drifts back into describing a tag push as the way to release.*
- `README.md` must contain `Manual dispatch only — never push a `v*` tag` — *The workflow table is what most readers see before they ever open the release guide, and it used to name the tag trigger as a supported path.*
- `prompts/preflight/uni/human-review-needed.md` must contain `Do not push the tag yourself` — *The sign-off step is the last instruction a human follows before releasing; an instruction to push the tag there is the one place the mistake would actually be made.*
- `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` must contain `Never pin it with a pushed tag`, `## Phase 5` — *This file is rendered inside Admin → Pre-release verification, so its Phase 5 wording is the release instruction an operator actually reads there;…*
- `prompts/preflight/uni/run/release-check.md` must contain `created by the release dispatch`, `never push it` — *The tag-mechanics bullet is the prompt an agent follows at release time; without the owner of the tag named there, a passing version check reads as permission to tag the commit…*
- `src/domain/__tests__/releaseCopyAudit.test.ts` must contain `fails on each way a page can tell a reader to push the tag`, `passes on the warnings this repo keeps`, `finds nothing in the rendered Admin page and prompt corpus on this tree` — *The gate is only as good as the proof it bites: the first two cases are the instruction/warning pair the owner asked for, and the last one fails `npm test` if the real surfaces…*
- `scripts/audit-docs.ts` must contain `findPushTagInstructions`, `RELEASE_COPY_SCOPES`, `rendered copy telling a reader to push a tag` — *The two scopes are the copies the app renders, the negation rule is what separates a warning from an instruction, and the section title is what puts the finding in the report;…*

**Restoration Playbook if Overwritten:**
1. Keep the release path described as one manual press: `workflow_dispatch` with the version in the form, never a local `git tag` + `git push`.
2. The `push: tags: v*.*.*` trigger stays (owner decision 2026-12-01: leave the workflows exactly as they are), so keep the "never push a tag" warnings as the safeguard; drop them only if the owner later removes the trigger.
3. Do not describe the release as automatic in any surface: the owner dispatches it, and `docs/HUMAN_ACK.md` rows are ticked at that same press.

## 2026-12-01 — Sweep Hygiene Says When the Running Node Major Is Not the One .nvmrc Names
Why:        A local sweep reported PASS on Node 24 for a tree whose `.nvmrc` and `engines.node` both say 26, because the two files CI and the package compare are text and neither was compared with the interpreter doing the work.…
Changed:    `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`
Rejected:   Failing the gate on a running-major mismatch: it would turn an AI Studio or sandbox boot on another major into a red chain with no way to pass locally, and the mismatch is advisory information rather than repo drift.
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-sweep-hygiene.ts` must contain `process.versions.node`, `WARN`, `mkdtemp` — *The warning is only real while the gate reads the running runtime; keeping it out of `problems` is what makes it a warn rather than a fail.*

**Restoration Playbook if Overwritten:**
1. On a mismatch, install the `.nvmrc` major (this tree used Node 26.14.0 LTS into a scratch prefix, never the repo) and re-run the chain before trusting a green result.
2. Keep the running-major line a warning: promoting it to a failure blocks every sweep on a host the tree does not control, which is the reason AI Studio boots still work.
3. `.nvmrc` stays a bare major; `verify:sweep-hygiene` compares majors only, so a patch bump needs no edit.

## 2026-12-01 — The Prune Warning, the Flush Result and the Vault-Index Self-Heal Are Checked
Why:        The warning that tells a breeder an old local backup rolled off without an off-device copy is stored as a JSON row in `localStorage`, and nothing tested what happens when that row is unreadable, written by an older version, or accumulated…
Changed:    `src/storage/__tests__/opfsStoragePruneWarning.test.ts`, `src/storage/__tests__/opfsStorageSalvage.test.ts`, `scripts/chunk-budget.json`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/opfsStoragePruneWarning.test.ts` must contain `readOpfsPruneSyncWarning`, `flushOpfsBackupsToSyncFolder`, `manualCap: 1` — *The real-prune case is the only one that reaches the writer; a reader-only suite passes while the count-accumulation branch stays dark.*
- `src/storage/__tests__/opfsStorageSalvage.test.ts` must contain `vault-index.json`, `recovery-pre-reset-20260101.json`, `dumpRawRecordsToOpfsRecoveryBackup` — *These are the self-heal and recovery-failure contracts: a lost or corrupt index must be rebuilt from the backup files (kind, counts, version and checksum derived per file) while…*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The newest entry pins the measured data-chunk ceiling; older entries carry the shape token so the next ratchet edits one place.*

**Restoration Playbook if Overwritten:**
1. Assert the stored row through the public reader, not `localStorage` directly: the reader is what normalises a stranger row, and a direct `getItem` assertion keeps the normalisation untested.
2. For the prune writer, drive a real save past the cap with `policyOverride`; a hand-written warning row cannot reach the accumulation branch.
3. Delete or corrupt `vault-index.json` inside the OPFS mock and read through `listOpfsVaultBackups`: that public door is what the screens use, and it rebuilds the index only when the reader finds no usable rows.
4. Inject the unwritable-dump failure through `createInMemoryOpfsMock({ onCreateWritable })` rather than stubbing `writeFileToOpfsDir`: the thrown write is what makes `dumpRawRecordsToOpfsRecoveryBackup` answer null and leave the vault list empty.

## 2026-12-01 — The Per-File Entries Stop Carrying Their Own Prose
Why:        The registry payload grows with every entry because prose is the bulk of it. Establish the seam in S1, then move the per-file entries first so the pattern — and the gate that proves the ledger did not change — is settled before the five…
Changed:    `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/imp-310.ts`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `scripts/registry-entries.ts`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/domain/__tests__/improvementRegistry.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `await import('./improvements/prose')`, `IMPROVEMENTS_PROSE[entry.id]` — *The dynamic import is the whole point of the slice: without it the prose rides in the data chunk again, and without the map lookup `loadImprovementsProse()` returns nothing for a…*
- `scripts/registry-entries.ts` must contain `INLINE_PROSE = /^\s+(summary|userIntent|restorePlaybook):/m` — *Eleven entries written with four-space keys kept a full duplicate of their prose beside the module, because the old pattern only matched two spaces;…*
- `scripts/registry-entries.ts` must contain `INLINE_PROSE`, `renderProseIndex`, `PROSE_INDEX_FILE` — *These are the three halves of the new gate: it detects a prose field left inline, generates `prose/index.ts`, and fails when that generated index drifts.*
- `src/domain/improvements/entries/imp-310.ts` must contain `export const IMP_310: ImprovementEntry` — *A per-file entry never carries prose again; the forbidden token is what catches a hand-written entry that skips the prose module.*
  - Forbidden regression: `  summary:`
- `src/domain/__tests__/improvementRegistry.test.ts` must contain `renders a byte-identical ledger from the lazily resolved prose map` — *Re-hydrating the entries from the resolved map must still render the same ledger and recovery bundle, which is the byte-identity proof the later legacy moves rely on.*
- `src/domain/improvements/registry-part-01.ts` must contain `export const REGISTRY_PART_01: ImprovementEntry[]` — *S3 moved IMP-001…IMP-017 prose into `improvements/prose/`; these tokens catch a merge that restores the old inline shape and quietly puts the prose back in the part chunk.*
  - Forbidden regression: `    summary:`, `    userIntent:`, `    restorePlaybook:`
- `src/domain/improvements/registry-part-02.ts` must contain `export const REGISTRY_PART_02: ImprovementEntry[]` — *Same guard for IMP-018…IMP-034: the frozen parts keep ids, titles, files and invariants; only their prose moved, and the ledger render proved byte-identical.*
  - Forbidden regression: `    summary:`, `    userIntent:`, `    restorePlaybook:`
- `src/domain/improvements/registry-part-03.ts` must contain `export const REGISTRY_PART_03: ImprovementEntry[]` — *S4 moved IMP-035…IMP-051 prose out; the token guards against an inline field returning to the frozen part.*
  - Forbidden regression: `    summary:`, `    userIntent:`, `    restorePlaybook:`
- `src/domain/improvements/registry-part-04.ts` must contain `export const REGISTRY_PART_04: ImprovementEntry[]` — *Same guard for IMP-052…IMP-068, whose prose now lives in `improvements/prose/`.*
  - Forbidden regression: `    summary:`, `    userIntent:`, `    restorePlaybook:`
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":`, `"ledger-prose"` — *`dataChunkKiB` keeps its shape token because its ceiling is derived from registry source, and `"ledger-prose"` must stay listed in `dataChunks` — the moment the lazy prose chunk…*

**Restoration Playbook if Overwritten:**
1. Restore the dynamic import: `loadImprovementsProse()` must read `./improvements/prose`, which is what keeps prose out of the data chunk; a static import there puts it back.
2. Re-add the gate rather than the data: `scripts/registry-entries.ts` fails on inline prose and on a stale `prose/index.ts`, so a missing prose module is a failed check, not a silent empty ledger block.
3. Keep `ImprovementEntry` prose optional and render through `prose?.[entry.id] ?? inlineProse(entry)`; making the fields required again forces prose back onto every entry module.

## 2026-12-01 — WCAG 2.2 AA Remediation — Measured Contrast, One Heading Per Route, Live Route Titles
Why:        The 2026-11-30 accessibility audit scored the live build 66/100 and named six blocking AA defects: a muted-text token failing 4.5:1 in both themes, 1.77:1 control borders, four routes with no h1, one static document title for every route,…
Changed:    `src/engine/primitives/themeColor.ts`, `src/domain/themePalette.ts`, `src/index.css`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/useRouteChrome.ts`, `src/components/RouteHeading.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/JudgeNotebookScreen.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/ModuleReferenceScreen.tsx`, `src/utils/useAccessibleDialog.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/components/BreedingScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/SpeciesMemoScreen.tsx`, `scripts/verify-a11y-targets.ts`, `scripts/verify-reflow.ts`, `scripts/verify-reflow-browser.ts`, `scripts/reflow-browser-sample.ts`, `src/domain/__tests__/reflowBrowserSample.test.ts`, `scripts/verify-sweep-parity.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/primitives/themeColor.ts` must contain `controlBorder`, `mixHexColor(ink, surface, 0.3)` — *Both themes derive muted text and the control boundary from these weights; raising either back toward the surface token is exactly the regression that produced 3.14:1 text.*
- `src/index.css` must contain `--workspace-control-border`, `forced-colors: active`, `.flex-wrap > *:not([class*='min-w-'])`, `label:has(> input[type='checkbox'])` — *The static pre-hydration values and the forced-colors block are the only places a high-contrast or non-JS paint gets a usable boundary;…*
- `src/components/RouteHeading.tsx` must contain `SHELL_HEADING_ROUTES`, `useRouteChrome` — *The shell heading is what gives five routes an h1 without each screen inventing one; removing it silently restores the 1.3.1 finding.*
- `src/utils/useAccessibleDialog.ts` must contain `inertBackground`, `bodyEl.style.overflow = 'hidden'` — *aria-modal alone leaves the page behind reachable by pointer and Tab; the inert sweep and scroll lock are the behavioural half of the dialog contract.*
- `scripts/verify-reflow.ts` must contain `SWEPT_ROUTES`, `MAX_DECLARED_FLOOR`, `min-w-0` — *The reflow sweep needs a rendered layout, so the gate carries the contract it found: a flex-1 form control must state its shrink policy, and the swept route list is pinned against…*
- `src/components/BenchScreen.tsx` must contain `flex-1 min-w-0 min-h-[46px]` — *An input cannot shrink below its intrinsic width by default, so dropping min-w-0 pushes the weight shortcut button out of the 320px reflow viewport and the shell clips it;…*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The data chunk is still named and its last measurement recorded, but the ceiling is derived from the registry source size, so this pin is the shape of the budget and not a number…*

**Restoration Playbook if Overwritten:**
1. Fix contrast at the token: re-run the measured pair list in both themes before touching a component, or the same defect returns on one screen at a time.
2. Keep the control-border token separate from the divider token; merging them either makes every card heavy or leaves controls at 1.77:1.
3. Keep the shell h1 for the five heading-less routes and `useRouteChrome` together — a title that changes without focus moving is only half of 2.4.2.
4. Keep the inert sweep and scroll lock in `useAccessibleDialog`; every dialog in the app inherits them from that one hook.

## 2026-12-01 — An Unpushed Claim Fails the Entry Gate Instead of Costing a Renumber
Why:        Two entries in one session were renumbered because main claimed IMP-373 and IMP-376 first: the claim files existed only in this worktree, so no concurrent chat could see the reservation and the protocol silently protected nothing.…
Changed:    `scripts/registry-entries.ts`, `scripts/improvement-id.ts`
Rejected:   Pushing the claim automatically inside `improvements:id -- claim`: the agent shell has no repository credentials (pushes go through a separate authenticated channel), and a command that publishes on its own would put commits on main that no run reviewed.
Status:     active

**Automated Invariants Checked:**
- `scripts/registry-entries.ts` must contain `claimIsPublished`, `origin/main`, `FETCH_HEAD` — *The check is only real while it reads a fetched remote ref; dropping either ref turns an unpublished claim back into a silent one.*
- `scripts/improvement-id.ts` must contain `NOT RESERVED YET` — *The claim command has to say the file protects nothing locally; the quiet "push before writing" line was the wording this session read past twice.*

**Restoration Playbook if Overwritten:**
1. Reserve, push the claim on its own commit, fetch, then write the entry — that order is what the gate enforces, and skipping the push costs the id, not just a warning.
2. If the gate reports a claim missing from main, push `src/domain/improvements/claims/IMP-NNN.json` alone and re-run; do not renumber to dodge it, because the id is still unpushed.
3. Keep the no-remote-ref case a warning: a shallow CI checkout has no `origin/main`, and failing there would redden every pull request.

## 2026-12-01 — Each Half of verify Names the Half It Did Not Run
Why:        Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a green half look like a full verification: the gates half ended on its last gate and said nothing about the…
Changed:    `AGENTS.md`, `package.json`, `scripts/README.md`, `.github/workflows/ci.yml`, `src/domain/improvements/prose/imp-382.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `package.json` must contain `Coverage floor NOT run by this command`, `Gate half NOT run by this command` — *The whole honesty fix is the two printed lines; a future tidy-up of either script that drops its trailing print silently restores a green half that reads like a full pass.*
- `AGENTS.md` must contain `report coverage as *not run*`, `git worktree add /tmp/baseline-<sha> <sha>`, `A budget a merge raised is re-recorded, not blamed on the local fix` — *These three are the runner reality the split half runs into, and each was written because an agent guessed wrong in a live session: a five-minute cloud shell that cannot finish…*
- `scripts/README.md` must contain `quoted as a full pass` — *The scripts index is where a reader learns what each half proves; it must keep saying that neither green half is the full verification.*

**Restoration Playbook if Overwritten:**
1. Keep each notice inside its own half (both scripts, never `verify`): only a half that cannot know the other outcome should say it is outstanding, otherwise the wording has to guess which context it is in.
2. Write the notice without the `npm run <script>` form. `verify:sweep-parity` expands a chain body by matching exactly that pattern, so a notice phrased that way would be counted as a gate and fail the parity check with a phantom duplicate.
3. Do not "fix" the split by merging the halves again: each one has to fit a five-minute shell, and the notice is what keeps the short half honest.
4. Phrase each notice as what its own command did not do ("not run by this command"), never as what has not happened yet: under `npm run verify` both halves run, so a "not yet" line about the gates prints after the gates have already passed.

## 2026-12-01 — Landing Authority — Any Agent Commits, Pushes and Merges to `main`
Why:        Every rule file made a landing the owner’s move, so an agent that had already run the gates still stopped and asked for a push it was perfectly capable of doing.…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `scripts/verify-agent-config.ts`, `scripts/README.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-383.json`, `src/domain/improvements/entries/imp-383.ts`, `src/domain/improvements/prose/imp-383.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `Landing Authority`, `may commit, push and merge to `main``, `never by force-push` — *The grant plus its two strongest guardrails: a paraphrase that drops the force-push ban or the merge-in rule is a weaker policy than the owner set.*
- `GEMINI.md` must contain `Landing Authority, then the next claim`, `commit, push and merge to `main`` — *Claiming a new handoff is the step that used to be blocked on an unlanded run, so the authority has to sit beside the claim rules, not only in the turn-end section.*
- `prompts/master_system_prompt.md` must contain `gate row on the landed tip`, `§8 Landing Authority` — *The release rule used to end at “the gate row on the tip plus the handoff”, which reads as an unlanded stop; the landed-tip wording is what keeps the owner-only tag rule from…*
- `prompts/start_new_backlog_prompt.md` must contain `Land the work on `main` yourself (§8 Landing Authority)` — *The backlog prompts are read as the whole procedure by some runs, so their wrap-up has to land the work and report the SHA rather than hand the landing back.*
- `prompts/resume_backlog_plan_prompt.md` must contain `Land the work on `main` yourself (§8 Landing Authority)` — *The resume prompt is the one a second run reads to finish a half-done plan, so it has to land that run too rather than hand the landing back.*
- `scripts/verify-agent-config.ts` must contain `id: 'landing'`, `Landing Authority` — *Eight platform copies are only as good as the gate that reads them; remove this invariant and six of them can quietly go back to asking for permission.*
- `scripts/verify-agent-config.ts` must contain `id: 'landed-row'`, `CLOSEOUT_FILES`, `Prepare the gate row and hand off` — *The 2026-12-01 sweep fixed the six platform release bullets and both backlog prompts by hand; without the `landed-row` invariant, the `CLOSEOUT_FILES` needles and the…*

**Restoration Playbook if Overwritten:**
1. Keep the landing authority in `AGENTS.md` §8 ahead of the close-out bullets — every platform file repeats the same sentence and §8 is canonical.
2. Keep `release`, `deploy-pages.yml` and `release.yml` out of the grant: the authority covers `main` only, never live hosting.
3. Run `npm run verify:agent-config` after editing any rule file; it names the platform file that lost the rule.

## 2026-12-01 — The Registry Data Ceiling Is Derived, Not Re-Pinned
Why:        Recording a fix in the improvement registry kept turning `main` red. Every entry adds prose to a lazily loaded registry chunk, the chunk sat at a budget somebody had measured by hand, and the next entry pushed it over until a person raised…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-375.ts`, `scripts/README.md`, `docs/plans/handoff-merge-collisions.yaml`, `docs/plans/handoff-structural-debt.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-chunk-graph.ts` must contain `DATA_CHUNK_SOURCE_RATIOS`, `typescriptSourceBytes`, `dataChunkCeilings` — *The derivation is the whole change: without the ratio, the source walk or the derived ceiling the gate falls back to comparing against a number somebody has to remember to raise.*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":`, `"dataChunks": [` — *The chunk is still named and its last measurement still recorded, so a reader can see what the ceiling was derived against; the number is no longer what the gate enforces.*
- `scripts/README.md` must contain `derived from the registry source size` — *The script table is where an author looks before editing a budget; it has to say that a ledger entry needs no such edit.*
- `src/components/speciesDashboardStoreProps.ts` must contain `bindSpeciesDashboardActions` — *That plan instructed a chat to adopt or delete a layer three builders already import; the corrected premise is why it was adopted instead of deleted.…*

**Restoration Playbook if Overwritten:**
1. Remember the ceiling is derived: never re-add a numeric `dataChunkKiB` token to a registry entry, and never raise `scripts/chunk-budget.json` to make one entry pass.
2. When the gate does fail, it means chunk growth outran registry source growth — split or lazy-load what grew. `DATA_CHUNK_SOURCE_RATIO` is the escape hatch for a deliberate bundler change, and raising it is a script edit with a measured reason in the commit.
3. The source sum excludes `improvements/prose/` on purpose: after the prose split those strings ship in the separate `ledger-prose` chunk, so counting them would let a prose move inflate a ceiling it no longer feeds.

## 2026-12-01 — Tagging And Releasing Stay With The Owner
Why:        The owner tags and releases through personal procedures of their own, and an agent run offered to tag `v0.1.0-alpha.3` after a green gate row. The release guides already described one manual dispatch, but no rule file told an assistant…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-385.ts`, `src/domain/improvements/prose/imp-385.ts`, `EXTRACTION_INVENTORY.md`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `Releases and tags are the owner's own procedures`, ``git push --tags`` — *This is the canonical wording every platform copy defers to; if it goes, the platform bullets have nothing to point at.*
- `scripts/verify-agent-config.ts` must contain `id: 'release-owner'`, `needles: ['git tag', 'Run workflow']` — *The gate is what keeps the rule in all eight rule files; a prose-only rule is the drift this entry exists to stop.*
- `prompts/master_system_prompt.md` must contain `Releases and Tags Are Owner-Only`, `it never offers to tag` — *Platforms that load the master prompt before `AGENTS.md` must meet the same limit, including the close-out line that used to offer the tag.*

**Restoration Playbook if Overwritten:**
1. Restore the rule in `AGENTS.md` first and then the platform copies: a platform file that loses it is the one an agent actually reads.
2. Keep the gate invariant in step with the wording — `verify:agent-config` fails on a missing needle, so change both together.
3. Do not re-add an offer to tag to any close-out line, and do not dispatch `release.yml` from an agent run: the owner presses it.

## 2026-12-01 — The Cage Prompt, the Show Vault, the Editors, the Settings Row and the Facility Board Are Checked
Why:        Two of the screen's silent risks are decisions rather than layout: filling a pen past its capacity and entering a show while an animal is still inside a medication withdrawal window.…
Changed:    `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `scripts/chunk-budget.json`
Rejected:   Driving the cage path from the default board view: the quick-assign select and its confirm panel only exist in the list view, so the suite switches the housing toggle first instead of asserting on `FacilityPenBoard`. Submitting the new-location form through `fireEvent.submit` rather than a button click, because the capacity and maintenance-interval boxes are typed below/above their own min/max and the browser refuses that click before the handler runs.
Status:     active

**Automated Invariants Checked:**
- `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx` must contain `Assign Anyway`, `Medication Withdrawal Overlaps Show Date`, `Save Show Anyway`, `Attach E-Leg Photo`, `Maximum 6 e-leg certificates per animal per show reached.`, `Compressing...`, `Add Location`, `Save Location`, `Edit label for`, `Remove location`, `Pinned as Startup Page`, `pre-remove-species`, `Remove Empty `, `Close migration modal`, `Clear Non-Testing Data (`, `pre-remove-non-testing`, `Close full-screen facility board`, `QR Cage Cards — ` — *These labels are the ask-first, vault, location-editor, settings and housing contracts: lose them and the suite passes while the screen over-fills a pen, saves an entry inside a…*
- `scripts/chunk-budget.json` must contain `"dataChunkKiB":` — *The data-chunk ceiling is derived from the registry source (IMP-384), so this entry keeps the shape token and lets `--write-budget` re-measure it instead of pinning a number that…*

**Restoration Playbook if Overwritten:**
1. Switch the housing view to List before querying the assign select: the board view has no select, and a suite written against the board silently covers nothing.
2. Build the herd fixture with `status: 'Active'` and an explicit `cageLocation`: `isCageOccupyingAnimal` drops any other status, so a copied sample animal can leave the candidate list empty and the select unrendered.
3. For the withdrawal conflict, give the care log a `withdrawalDays` that clears after the default show date instead of hand-writing an alert; the conflict is derived from the care log map the screen builds.
4. Hand the vault a fake through `setImageOptimizerPort` (jsdom has no canvas) and query the file input by `input[type="file"]`: its accessible name is the label text, which becomes `Compressing...` while an upload is in flight.
5. The settings section renders in both the ready card and the main hub, so a case that blanks animals, breedings and tasks still finds it; its record counts come from `activeData` (`testingRecordCount`, `totalRecordCount`) while the non-testing count is computed from the snapshot, so overriding props alone cannot make the non-testing path appear.
6. On the ready card both the card and the settings row render Add Testing Data, so query the settings controls by their unique confirm labels instead.
7. Submit the new-location form with `fireEvent.submit(form)`, not a Save Location click, when the case is about the handler clamps: jsdom applies the number inputs' own min/max like a browser, so a 0 capacity or a 400-day interval never reaches the handler through a click.
8. To reach the non-testing clear panel, pass a `snapshot` whose animals carry non-`seed-` ids: `nonTestingCount` is `countSpeciesNonTestingRecords(snapshot, name)`, so overriding `activeData` alone never renders the button. Keep `activeData` in step with that snapshot so the herd counts stay coherent.
9. The batch cage-card preview arrives through a lazy `PrintPreviewModal`: await `findByRole('dialog', { name }, { timeout: 5000 })` and close it with its `Close preview` button. `QR Cards` only renders while `facilityBoardModel.totals.totalOccupants > 0`, so the fixture needs animals with an explicit `cageLocation` matching a cage.

## 2026-12-01 — The Scan Engine Is Ours, And The Preview Cannot Run Script
Why:        A deep audit of the site found that `createWorker("eng", 1, { logger })` passed no `workerPath`/`corePath`/`langPath`, so tesseract.js used its `cdn.jsdelivr.net` defaults: the scanner downloaded third-party JavaScript and 3 MB of English…
Changed:    `src/storage/ocrEngineAssets.ts`, `public/ocr/worker.min.js`, `public/ocr/tesseract-core-simd-lstm.wasm.js`, `public/ocr/eng.traineddata.gz`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/__tests__/ocrEngineAssets.test.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/sw.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/dependabot.yml`, `README.md`, `THIRD_PARTY_NOTICES.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/ocrEngineAssets.ts` must contain `workerBlobURL: false`, `ocr/` — *The library keeps a jsDelivr default in its own bundle; the explicit paths plus blob-URL off are the only thing that stops a remote worker load.*
- `src/components/PrintPreviewModal.tsx` must contain `sandbox="allow-same-origin"`, `referrerPolicy="no-referrer"` — *Removing the sandbox puts every generated document back on the app origin with IndexedDB in reach of one escaping miss.*
- `src/sw.ts` must contain `SHARE_INBOX_MAX_FILE_BYTES`, `ocr-engine` — *The share target is the one path that buffers a body before page code runs, and the engine cache is what makes the second scan work offline.*
- `.github/workflows/ci.yml` must contain `permissions:` — *A workflow with no permissions block inherits the repository default, and this one runs on fork pull requests.*
- `.github/dependabot.yml` must contain `package-ecosystem: github-actions` — *Advisory response is not a control while alerts are off and nothing opens a PR; the actions ecosystem is the one that can change what CI executes.*

**Restoration Playbook if Overwritten:**
1. Restore public/ocr/ (worker, LSTM SIMD core and eng.traineddata.gz) from the tesseract.js and @tesseract.js-data packages named in THIRD_PARTY_NOTICES.md; without them the scanner shows its manual-entry fallback instead of loading a CDN.
2. Re-apply OCR_ENGINE_PATHS to every createWorker call: a call site that omits it silently restores the jsDelivr default.
3. Re-add sandbox="allow-same-origin" and referrerPolicy="no-referrer" to the preview iframe; without them any escaping miss executes with the app origin.
4. Restore the ocr/** globIgnore and the ocr-engine CacheFirst route together: one without the other either bloats the precache or breaks offline scans.

## 2026-12-01 — A Hand-Resolved Merge Rebuilds the Renders Before It Commits
Why:        Two merges in one session were resolved by hand and committed with `git commit`, which fires `post-merge` for neither, so the committed IMPROVEMENTS.md and MODULES.md were the pre-merge renders.…
Changed:    `.githooks/pre-commit`, `scripts/post-git-merge.sh`, `scripts/install-git-hooks.mjs`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/__tests__/postGitMergeHook.test.ts`
Rejected:   Waiting for `npm run verify` to catch it: verify runs after the commit exists, so the red lands on main instead of the commit — which is exactly how two merges reddened main in one session.
Status:     active

**Automated Invariants Checked:**
- `.githooks/pre-commit` must contain `post-git-merge.sh --stage` — *The hook is the only thing that rebuilds the renders on a commit that is not a merge; without it the post-merge path is the whole guard again.*
- `scripts/post-git-merge.sh` must contain `--stage`, `git add -- IMPROVEMENTS.md PROMPT_CHANGES.md MODULES.md`, `STALE RENDERS`, `exit 1` — *Rendering without staging leaves the fresh files dirty, so the commit still carries the stale render it was meant to replace.…*
  - Forbidden regression: `node_modules missing — run`, `|| true`
- `src/domain/__tests__/postGitMergeHook.test.ts` must contain `STALE RENDERS`, `node_modules is missing` — *The missing-dependency path is the one that left a stale ledger in the tree, so the real hook is driven in a throwaway repository with no `node_modules`, with a failing render…*

**Restoration Playbook if Overwritten:**
1. Keep the rebuild in `pre-commit` on every commit: it is idempotent, it costs a few seconds, and it is the only hook a hand-resolved merge fires.
2. If a commit ever lands with a stale render anyway, run `npm run regen:ledgers` and `npx tsx scripts/list-modules.ts --write` and commit the result — never hand-edit either file.
3. A clone that never ran `npm run prepare` has no hooks at all; CI still runs `verify`, so the guard degrades from immediate to after-the-push rather than disappearing.
4. The hook needs `node_modules`: a merge or commit made before `npm ci` now ends with the `STALE RENDERS` block instead of a quiet stale ledger. Install, run the render it names, then commit.

## 2026-12-01 — A Merged Plan Hold Rebuilds Its Marker From the Claim
Why:        Two chats can be on different handoffs and both land, and the repo already regenerates its rendered ledgers after a merge for exactly that reason.…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `src/domain/improvementClaims.ts`, `src/domain/__tests__/improvementClaims.test.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `scripts/post-git-merge.sh`, `AGENTS.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `GEMINI.md`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-389.json`, `src/domain/improvements/entries/imp-389.ts`, `src/domain/improvements/prose/imp-389.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/planClaims.ts` must contain `holdMarkerRepair`, `reason: 'stale'` — *The repair is one pure rule, so the CLI, the hook and the gate cannot disagree about which half wins; deleting it makes the marker writable by two chats again.*
- `scripts/plan-claim.ts` must contain `case 'reconcile'`, `holdMarkerRepair` — *Without the command the only cure for a divergent pair is a hand edit of another chat's marker, which is the collision this removes.*
- `scripts/post-git-merge.sh` must contain `scripts/plan-claim.ts reconcile`, `improvement-id.ts reconcile` — *The hook is what makes it automatic: a merge that never calls reconcile ships the stale marker and `verify:plans` fails on main for every chat.*
- `scripts/verify-plans.ts` must contain `plans:claim -- reconcile` — *The gate still refuses a divergent pair, but it now names the one command that repairs it instead of asking the reader which side is stale.*
- `src/domain/improvementClaims.ts` must contain `claimTokenRepair`, `claimReconcilePlan`, `claimPrunePlan`, `CLAIM_PRUNE_GRACE_MS` — *The second pair this entry covers: an id claim and its entry repeat the same token in two files, so the rule that only a mismatch writes — and that the entry wins — has to stay…*
- `scripts/improvement-id.ts` must contain `case 'reconcile'`, `claimReconcilePlan`, `sweepAbandonedClaims` — *Without the command the only cure for a drifted token is a hand edit of a claim file, and `verify:entries` names a repair nobody can run.…*

**Restoration Playbook if Overwritten:**
1. Keep the claim authoritative: it is machine-written and carries the heartbeat, so `holdMarkerRepair` rewrites the marker and never the claim JSON.
2. Keep the reconcile call in `scripts/post-git-merge.sh` next to the ledger regeneration; without it a merge ships the stale pair and `verify:plans` fails on `main`.
3. Run `npm run plans:claim -- reconcile` by hand after resolving a plan-file merge conflict, then commit the rewritten markers in the same commit.

## 2026-12-01 — The Full Suite Uses Both Cores Instead of One
Why:        `npm run verify` had grown past what a five-minute shell runs comfortably — the gates half is seconds, but the coverage half alone approached the cap — and the fast half of the split could be reported as a full pass.…
Changed:    `vitest.config.ts`, `src/domain/improvements/prose/imp-392.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

**Automated Invariants Checked:**
- `vitest.config.ts` must contain `maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1))` — *Deleting the line silently returns the suite to the one worker vitest picks from the core count on a two-core machine, which is the 275s run this replaced.*
- `vitest.config.ts` must contain `isolate: true` — *The faster worker count is only safe while each test file still gets its own module world; turning isolation off to win more seconds fails 16 files on shared state.*

**Restoration Playbook if Overwritten:**
1. Re-measure before changing the number: time `verify:coverage` with the cap absent and present on the same tree, because the win comes from the second core and a one-core runner gains nothing.
2. Keep the cap. Raising it to "all cores" is what a bigger machine tempts you into, and each extra fork is another jsdom world competing for the same memory.
3. Do not switch the pool to threads for speed: it surfaced a timezone-order failure, so the failure would arrive disguised as a flake in a suite that is meant to be deterministic.

## 2026-12-01 — Settings Gets A Store-Facade Builder Like The Other Three Screens
Why:        Every other screen had its props built by one named builder, so the shell no longer knew which store key fed which prop — Settings was the exception, and it was the largest hand-wired block left.…
Changed:    `src/components/settingsScreenStoreProps.ts`, `src/components/__tests__/settingsScreenStoreProps.test.tsx`, `src/components/README.md`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-393.json`, `src/domain/improvements/entries/imp-393.ts`, `src/domain/improvements/prose/imp-393.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/settingsScreenStoreProps.ts` must contain `buildSettingsScreenProps`, `calendarModuleEnabled ? store.exportTasksToCalendar : undefined` — *The calendar gate is the one decision in this mapping that is not a rename: moving it into the shell would make the screen's launcher depend on who renders it, which is what the…*
- `src/components/routes/settings.tsx` must contain `buildSettingsScreenProps({` — *The settings route keeps one spread and no per-prop mapping; a hand-added attribute beside it is the regression this entry measures.…*
- `src/components/__tests__/settingsScreenStoreProps.test.tsx` must contain `describe('buildSettingsScreenProps'`, `calendarModuleEnabled: false` — *The off-state of the calendar module is the only branch a typecheck cannot prove; without this case a dropped gate still compiles.*

**Restoration Playbook if Overwritten:**
1. Keep the `ics-calendar` gate inside `buildSettingsScreenProps`; a caller that decides it re-introduces the shell knowledge the seam removes.
2. Keep `src/App.tsx` down to one `{...buildSettingsScreenProps({...})}` spread for the settings route, and re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` with `npm run relock:boot -- --write` in the same commit as any edit there.
3. Run `npm run verify:facades` and `npm run verify:contract` after touching a builder: the first proves the screen still reaches the store through the facades, the second proves the 200-key store contract did not move.

## 2026-12-01 — The Brand Faces Ship With The App, Not With A CDN
Why:        `index.html` fetched Fraunces, Plus Jakarta Sans and JetBrains Mono from `fonts.googleapis.com` behind the usual `media="print"` / `onload="this.media='all'"` trick.…
Changed:    `public/fonts/fraunces-latin.woff2`, `public/fonts/plus-jakarta-sans-latin.woff2`, `public/fonts/jetbrains-mono-latin.woff2`, `public/fonts/OFL.txt`, `src/index.css`, `index.html`, `src/sw.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/rationales.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `THIRD_PARTY_NOTICES.md`, `scripts/chunk-budget.json`, `prompts/preflight/uni/run/audit.md`, `.github/workflows/ci-reusable.yml`
Status:     active

**Automated Invariants Checked:**
- `index.html` must contain `/fonts/plus-jakarta-sans-latin.woff2`, `/fonts/fraunces-latin.woff2` — *The forbidden pair is the whole point: a CDN `<link>` reintroduced "just for a new weight" would pass every other gate in the repository.*
  - Forbidden regression: `fonts.googleapis.com`, `fonts.gstatic.com`
- `src/index.css` must contain `@font-face`, `font-display: swap`, `unicode-range`, `fraunces-latin.woff2`, `plus-jakarta-sans-latin.woff2`, `jetbrains-mono-latin.woff2` — *All three families must keep a self-hosted face with a latin `unicode-range`; without the range a non-latin glyph is claimed by the subset and renders as tofu, and nothing else in…*
- `src/sw.ts` must contain `precacheAndRoute` — *A runtime font cache is dead weight once the files are precached, and its presence would re-open the third-party route it was written for.*
  - Forbidden regression: `google-fonts-cache`, `fonts.googleapis`
- `THIRD_PARTY_NOTICES.md` must contain `SIL Open Font License 1.1`, `public/fonts/OFL.txt` — *Self-hosting turns a runtime load into a redistribution, so the licence text must travel with the app; the notices previously claimed the app shipped no web fonts.*

**Restoration Playbook if Overwritten:**
1. Keep the `@font-face` family names identical to the three Tailwind custom properties in `src/index.css` — the swap is invisible only because `--font-display`, `--font-sans` and `--font-mono` still name the same families.
2. Keep the `unicode-range` on every face. The files are latin subsets, and the range is what lets a Cyrillic or CJK name fall through to the platform stack instead of rendering as tofu.
3. When adding a weight, re-download the variable subset with a wider range rather than adding a second `@font-face`: the whole file is 27-66 KiB and a second block duplicates the axis.
4. Verify the subpath build, not just the root one: `public/` paths inside CSS depend on Vite prepending `base`, and only the `/Pedigree/` build proves the faces load from the deployment path.
5. After any build that changes the precache set, re-record `scripts/chunk-budget.json` with `npm run verify:chunks -- --write-budget`; the 132 KiB of fonts is a real ceiling move, not noise.

## 2026-12-01 — The Ledger Prose Is Data, Not The Largest Code Chunk
Why:        Two landings in a row left `main` red on the chunk budget because both sides had written their own `largestChunkKiB`, and the number that moved was always ledger prose.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-384.ts`, `src/domain/improvements/entries/imp-390.ts`
Status:     active

**Automated Invariants Checked:**
- `scripts/chunk-budget.json` must contain `"ledger-prose"` — *The prose chunk is data only while the budget names it; without the entry its bytes count as code and the next ledger landing needs a hand-raise again.*
- `scripts/verify-chunk-graph.ts` must contain `DATA_CHUNK_SOURCE_RATIOS`, `dataChunkCeilings`, `typescriptSourceBytes` — *The derived per-chunk ceiling is the whole point: a later edit that re-pins a number, or drops the source walk, puts the per-entry budget edit back on the write path.*

**Restoration Playbook if Overwritten:**
1. Re-measure, do not re-pin: run `npm run build` then `npm run verify:chunks`, and compare each data chunk against the ceiling printed beside it. The printed source KiB × ratio is the cap; the recorded `dataChunkKiB` is only a measurement.
2. If `ledger-prose` does cross its ceiling, split the prose index into more than one lazy chunk or move prose out of the bundle entirely — raising the ratio is a deliberate script edit with a measured reason, never a per-entry fix.
3. Keep `ledger-prose` in `dataChunks`: dropping it puts the prose bytes back into `largestChunkKiB`, and the next entry needs a hand-raised budget again.

## 2026-12-01 — Export And Import Labels Name What They Act On
Why:        A click-through found five export buttons labelled only by file extension, an uploaded spreadsheet titled "ZIP #1" under a HerdBoss heading, a merge dialog that showed counts without saying whether the existing animal survives, and a…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/domain/syncAndExports.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/ImportExportHubScreen.tsx` must contain `A matched record is replaced only when the file copy is newer` — *The extension alone labelled every spreadsheet and every pedigree document the same; the registry name is the only thing that separates them — the button itself now lives in…*
- `src/components/importExport/ExportersSection.tsx` must contain `exp.name` — *The exporter button label is the one place the registry name reaches the owner; after the section moved out of the hub screen this is where that contract has to hold.*
- `src/components/ExternalImporterPanel.tsx` must contain `'Staged Files'`, `'File'` — *Without the universal-importer branch the tray calls a staged .csv a ZIP again, which is what the audit reported.*
- `src/domain/__tests__/exportersRegistry.test.ts` must contain `distinct display name`, `new Set(names).size` — *Two exporters may share an extension but never a name; this is the check that keeps a future exporter from collapsing two buttons into one label.*

**Restoration Playbook if Overwritten:**
1. Restore `Export ${exp.name} (${exp.formatExtension})` in ImportExportHubScreen so the registry name reaches the button; the extension alone is what merged five exporters into one label.
2. Keep the `importer.id === 'universal-pedigree'` branch in ExternalImporterPanel. The HerdBoss importer really does accept both a 2-ZIP export and a CSV, so only its ZIP wording was wrong — do not rename its Source Platform.
3. Keep the newer-copy sentence beside the merge impact counts: the counts describe what is added and matched, not what is overwritten, and the merge only replaces a matched record when the incoming `updatedAt` is later.

## 2026-12-01 — Every Restore Path Refuses A Newer File, From One Guard
Why:        The alpha.3 hardening pass added forward-schema refusals to JSON restore, SQLite import and vault envelopes, and a fresh review asked what a file from a newer build does everywhere else.…
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/archiveInspector.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/workspaceStore/startupSchemaNotice.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/engine/primitives/crypto.ts`, `src/domain/improvements/entries/imp-397.ts`, `src/domain/improvements/prose/imp-397.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `src/domain/__tests__/backupVault.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/__tests__/archiveInspector.test.ts`, `src/domain/__tests__/schemaStampGuard.test.ts`, `src/hooks/__tests__/newerSchemaNotice.test.ts`, `src/hooks/__tests__/newerSchemaNoticeStore.test.ts`, `src/hooks/__tests__/startupSchemaNotice.test.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/support/newerSchemaDatabase.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `export function readDeclaredSchemaVersion(`, `export function assertSchemaNotFromFuture(` — *The guard needs one owner: the archive ZIP path was missed precisely because three surfaces each read the stamp their own way.*
- `src/domain/backupVault.ts` must contain `function validateArchiveBundleRoot(`, `assertSchemaNotFromFuture(declaredSchemaVersion` — *The synthetic `pedigree-backup` root built from an archive bundle is where a newer bundle used to become a current one.*
- `src/hooks/workspaceStore/startupSchemaNotice.ts` must contain `export function resolveBannerMessage(`, `export function resolveBannerDismissal(` — *The notice shares one banner slot with real errors, so the precedence and the dismissal rule must live in one pure place instead of being re-derived in the store and in App.tsx.*
- `src/storage/webSqliteAdapter.ts` must contain `getNewerSchemaNotice(): string | null`, `assertDatabaseNotFromFuture` — *Boot still opens a database from a newer build, so the notice is the only thing standing between the user and editing into a loss.*

**Restoration Playbook if Overwritten:**
1. Keep the guard in `models.ts` the only one: a surface that reads `_schemaVersion` by hand is the surface that will be missed next time.
2. When a restore path builds a synthetic `pedigree-backup` root, carry the source stamp into it — that is exactly how an archive bundle used to become current.
3. Never turn the checksum requirement back into "verify when present" for current-schema files: missing and mismatched must fail the same way.
4. Keep the BOM strip ahead of the size check and `JSON.parse`, and keep the boot notice wired to `useStartupHydration` so an older build warns before it edits.

## 2026-12-01 — A Hidden Build May Shorten A Cycle, Never Invent One
Why:        The owner asked for the Module Hider to be stress-tested against real builds. Three flips — an admin cascade, all fifteen content modules, and a route-less framework module — showed `verify:chunks` failing on hidden builds for two reasons…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-cycle-rules.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/chunkCycleRules.test.ts`, `package.json`, `scripts/README.md`, `src/domain/improvements/entries/imp-398.ts`, `src/domain/improvements/prose/imp-398.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/chunk-cycle-rules.ts` must contain `shrunkIntoFrozen`, `a frozen cycle shortened by a hidden build`, `stale allowlist entry, allowed because` — *The subset rule and the stale-entry warning are one mechanism: deleting either leaves the gate reporting a hidden-build failure it says it allows, and dropping the subset test…*
- `scripts/verify-chunk-graph.ts` must contain `classifyCycles`, `cycleOutcome.failureCount` — *A gate that stopped calling the rule would pass every hidden build while the rule sat there tested and unused; the wiring is as load-bearing as the rule itself.*
- `scripts/verify-hidden-builds.ts` must contain `admin-cascade`, `all-content`, `route-less` — *The three flips are the scenarios a hidden release actually takes: an owned-screen cascade, every content module, and route-less plumbing.…*

**Restoration Playbook if Overwritten:**
1. If a hidden build reports a cycle naming chunks no allowlisted entry contains together, that is a real graph change: group the members (see `domain-foundations` in vite.config.ts) and re-check all-active, because grouping moves which simple cycle gets reported.
2. `--write-allowlist` writes the all-active cycle set only; run it with every module active, never from a tree that is hiding screens.

## 2026-12-01 — Handoff Sync — Check `main` At The Start And Land Each Block
Why:        Agents run concurrently in this repo, and the owner watched the same work being solved twice because an agent held a handoff measured against a main that had already moved, or kept a finished block unlanded until the end of the run.…
Changed:    `scripts/handoff-sync.ts`, `scripts/plan-claim.ts`, `src/domain/planClaims.ts`, `src/domain/improvements/entries/imp-399.ts`, `src/domain/improvements/claims/IMP-399.json`, `package.json`, `scripts/README.md`, `scripts/post-git-merge.sh`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/handoff-sync.ts` must contain `--allow-unlanded`, `origin/main`, `baseSha` — *Unlanded commits are a failure by default at handoff start and at every block boundary, with `--allow-unlanded` as the only named exception, and the baseSha comparison is what…*
- `scripts/plan-claim.ts` must contain `syncBeforeClaim`, `baseSha` — *A claim is the moment a handoff starts, so the refusal has to live there rather than in prose: without it, a plan is claimed from a stale tree and its steps describe code main…*
- `AGENTS.md` must contain `Sync at each block boundary`, `npm run handoff:sync`, `block boundary` — *The canonical wording sits beside the landing authority: block-boundary landing is the behaviour, `handoff:sync` is the check every platform copy names.*
- `scripts/verify-agent-config.ts` must contain `id: 'block-landing'` — *Eight platform copies repeat the rule; the gate is what fails when one of them drops the sync step and starts landing a whole handoff at the end again.*

**Restoration Playbook if Overwritten:**
1. Keep `handoff:sync` read-only: it fetches and reports, and never merges, commits or pushes on its own behalf.
2. Keep the refusal in `plans:claim` rather than a warning — a claim is the point where a stale tree becomes a stale plan.
3. Keep the check strict everywhere: an unlanded commit fails `handoff:sync` at handoff start and at a block boundary alike, and `--allow-unlanded` is only for a mid-block look, never for a boundary.

## 2026-12-01 — The Built Page Carries A Hashed CSP, And A Report Has Somewhere To Land
Why:        The audit left four Highs that were all repository settings plus one that looked like code: no CSP on the shipped origin. It had been recorded as blocked on the inline boot guard, but that guard is only a problem for a hand-written policy…
Changed:    `scripts/vite-plugin-csp.ts`, `vite.config.ts`, `SECURITY.md`, `docs/THREAT_MODEL.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/vite-plugin-csp.ts` must contain `'wasm-unsafe-eval'`, `sha256-`, `object-src 'none'`, `base-uri 'self'` — *sql.js cannot instantiate without wasm-unsafe-eval, the inline-script hashes are what keep unsafe-inline out of script-src, and dropping object-src or base-uri re-opens paths the…*
- `vite.config.ts` must contain `cspMetaPlugin()` — *A policy that is not installed in the build is documentation: the plugin is the only thing that puts the meta tag into dist, and it is registered for builds only.*
- `SECURITY.md` must contain `Supported versions`, `Private vulnerability reporting` — *The preflight step looks for a supported-version table and a disclosure route; without them a reporter has nowhere to send a finding.*
- `docs/THREAT_MODEL.md` must contain `CSP posture`, `Owner settings a commit cannot change` — *The posture section is what a later run compares the shipped policy against, and the owner-settings table is where the six settings a commit cannot create are recorded with the…*

**Restoration Playbook if Overwritten:**
1. Keep the CSP build-only: a meta tag in `index.html` applies to `npm run develop` too, where the HMR client is inline and would be blocked, and it would re-lock the boot hash on every policy tweak.
2. A new host belongs in `connect-src` in `scripts/vite-plugin-csp.ts` **and** in the egress allowlist in `docs/THREAT_MODEL.md` §4 — the two lists are the same claim from two directions.
3. Never add `unsafe-inline` back to `script-src`: move the code into a module, or let the plugin hash it. The plugin fails the build when it cannot find a hash, which is the guard against a silent regression.
4. Private vulnerability reporting is still disabled on the repository; `SECURITY.md` tells a reporter to ask for it, and §10 of the threat model names the page.

## 2026-12-01 — An Imported Animal Has To Name Itself
Why:        A third-party or hand-edited JSON file should not be able to inflate the herd with rows nobody can identify. The audit reached this by merging a two-field record and watching it appear as "Unnamed";…
Changed:    `src/domain/importedAnimalCompleteness.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/domain/__tests__/importedAnimalCompleteness.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/importedAnimalCompleteness.ts` must contain `isIdentifiableImportedAnimal`, `partitionIdentifiableImportedAnimals` — *One rule, one place: the importer, the toast and the test read the same predicate, so a later "allow blank names" tweak cannot diverge between them.*
- `src/hooks/workspaceStore/backupImportController.ts` must contain `partitionIdentifiableImportedAnimals`, `describeSkippedImportedAnimals` — *The merge branch is where an anonymous record used to install; filtering there keeps every other import path honest without touching replace semantics.*

**Restoration Playbook if Overwritten:**
1. Keep the name-or-tattoo rule in `importedAnimalCompleteness.ts` rather than inlining a check in the controller: the tester, the importer and the toast all read it, and a duplicated rule is how the importer and its message drift apart.
2. Do not extend the gate to sex or birth date without measuring what real HerdBoss and CSV exports carry — those fields are genuinely blank in farm spreadsheets, and rejecting on them would drop records the audit never complained about.
3. The replace path intentionally still installs what the file says: a restore is meant to reproduce the file, and the safety snapshot is the escape hatch there.

## 2026-12-01 — An Open Plan Is the Next Request, Not "Nothing"
Why:        A run ended with `Need from you: nothing.` after landing a slice of this chat's own open plan — accurate about decisions, wrong about the next turn: the owner had to ask why nothing was needed when the plan clearly continued.…
Changed:    `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-402.json`, `src/domain/improvements/entries/imp-402.ts`, `src/domain/improvements/prose/imp-402.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Rejected:   Silencing the handoff line entirely while a plan is open: that loses the one place a stale hold, a missing secret or a device test is reported, which is what the line exists for.
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `An open plan this chat still holds is the next request.`, `never "no next turn needed"` — *This is the sentence an agent reads at close-out; without it §8 offers "nothing" and "the next request to type" as equals and a slice that landed picks the wrong one.*
- `prompts/master_system_prompt.md` must contain `is the next request to type (`continue`), not an offer` — *The master prompt outranks the platform files, so the exception has to be there too or a model reading it first still treats the next row as an offer it must not make.*
- `GEMINI.md` must contain `Need from you: continue — next slice:` — *The worked example is what models copy; with only the "nothing" example in the file, the wrong line is the one demonstrated.*

**Restoration Playbook if Overwritten:**
1. Keep the three copies aligned: the rule in `AGENTS.md` §8, the exception in the master prompt, and both worked examples in `GEMINI.md`.
2. Do not turn this into "always ask whether to continue": an offer of a *new* handoff is still forbidden, and a released plan still closes with `nothing`.
3. Run `npm run verify:agent-config` and `npm run verify:prompts` after editing any of the three files; the second also re-renders `PROMPT_CHANGES.md`.

## 2026-12-01 — A Merge Checks Main Before It Lands
Why:        `main` in this project moves every few minutes, and parallel chats kept landing commits that were red on arrival: a claim token naming a different claim's token, an entry saved under the previous id, a new prompt with stale count pins, a…
Changed:    `scripts/pre-merge-check.ts`, `scripts/handoff-sync.ts`, `scripts/README.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `src/domain/README.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/pre-merge-check.ts` must contain `worktree`, `--detach`, `verify:gates`, `FETCH_HEAD`, `process.exitCode`, `core.excludesFile`, `Cannot find (?:module|package)`, `stale local install` — *The gates must run on a checkout of the fetched commit, in a worktree that is detached and removed again; running them in the working tree is exactly the post-merge reading this…*
- `package.json` must contain `pre-merge:check`, `scripts/pre-merge-check.ts` — *The command is the interface: a script that only exists as a file is the one nobody runs before merging.*
- `scripts/handoff-sync.ts` must contain `pre-merge:check`, `--no-fetch`, `process.exit(2)`, `FETCH_HEAD` — *The check runs itself when `origin/main` is ahead, so a merge is never started blind: `--no-fetch` reuses the sync fetch that already happened (and `FETCH_HEAD` is what that fetch…*
- `scripts/README.md` must contain `pre-merge:check` — *Every gate in this repo is listed with what it fails on, and a check that never appears in that table is invisible to the next agent that reads the repo instead of the chat.*

**Restoration Playbook if Overwritten:**
1. Run it before every merge of `origin/main`, not after a rejected push: `npm run pre-merge:check`. Exit 1 means the merge will carry those gates in; they are still yours to repair before anything lands, so fix them before merging rather than after.
2. Never let it run the gates in the working tree — the whole value is that the tree being checked is the one being merged. The `--detach` worktree plus the temp-directory path is what guarantees that; keep both.
3. The gate list is parsed out of `scripts["verify:gates"]` in `package.json`, split on `&&`, so a new gate added to the chain is checked for free and flags such as `audit:docs -- --check` survive. A hardcoded list here would go stale silently.
4. It symlinks `node_modules` rather than installing, so it measures gate state and not dependency state: a `Cannot find module` for a package the fetched `package.json` declares is marked `STALE` and ends the run with exit 2 naming `npm ci`. Do not widen that branch — an undeclared missing module, or one failure among others, stays a real red, and the exit code must stay 2 so a stale install is never read as green. After a lockfile change, a dependency-level failure means nothing until `npm ci` has run in the real tree — and because a symlink is not matched by a `.gitignore` `node_modules/` entry, the gates run with a per-process `core.excludesFile` naming it, or `verify:agent-config` calls the fetched tree dirty and reports a red it does not have.
5. Keep the coverage floor out. `verify:coverage` takes minutes and this check is meant to sit inside a single shell call; the post-merge `npm run verify` is where the floor belongs.
6. The automatic wiring spawns this with `--no-fetch` and only when `behind > 0`: reusing the sync fetch and skipping a merge-free tree is what keeps `handoff:sync` at about twenty seconds. In `handoff-sync.ts` anything other than exit 0 or 1 becomes the sync's own exit 2 — collapsing that into a warning or a PASS is the one change that would make the wiring worse than none.

## 2026-12-01 — The Owner Queue Has One Page, and a Gate That Keeps It Honest
Why:        After the site, preflight, test and handoff review, the owner asked for all of the person-only items to be gathered in one place that is easy to work from, reachable from the Admin page, with checkboxes to mark what is already done, and…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/AdminScreen.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `scripts/verify-human-register.ts`, `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/human-ack.d.mts`, `package.json`, `.github/workflows/ci.yml`, `src/components/README.md`, `src/domain/README.md`
Rejected:   A fourth lazy route for the page: it would need a new module id, an `App.tsx` edit with a boot-SHA re-pin, one more chunk and a chunk-budget re-pin, all for an owner-only surface that is hidden with `admin` anyway. It is rendered in place, with its own "Back to Admin", and the tick state stays a local convenience rather than a record.
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-human-register.ts` must contain `HUMAN_REGISTER_OWNER_CHECKS`, `HUM_ITEM_PATTERN`, `OPEN_STEP_PATTERN`, `renderOwnerChecksRegion` — *The three legs are the whole currency contract: owner-check wording, the prompt copy it mirrors, and a tracked plan that still has open work.…*
- `src/domain/humanAttentionRegister.ts` must contain `HUMAN_REGISTER_REVIEWED_ON`, `HUMAN_REGISTER_OWNER_CHECKS`, `HUMAN_OWNER_CHECKS_START` — *The reviewed date, the owner-check export and its generated-region markers are what the page reads and the gate re-renders;…*
- `src/components/AdminScreen.tsx` must contain `HumanAttentionRegisterPage`, `Human attention` — *The entry point is the Admin tool card. Removing it leaves an unreachable page and a dead lazy import in the admin chunk.*

**Restoration Playbook if Overwritten:**
1. Keep the anchors narrow: an evidence substring that survives a reworded file proves nothing, so rewrite the row when the file changes rather than widening the anchor.
2. Keep four sections apart: the owner rows, the read-only agent queue, the owner-check mirror and the gate are each edited for a different reason.
3. When a tracked plan closes, update the row in the same run — the gate is designed to fail there, not to be silenced.

## 2026-12-01 — Browser Identity, Install Path and the Per-Platform Option Matrix
Why:        The device tiers told a user exactly how much their hardware could hold, but browser advice stopped at "older browser version" and an iOS-only install dialog.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/components/DeviceCapabilityCard.tsx`, `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `EXTRACTION_INVENTORY.md`, `src/engine/README.md`
Status:     active

**Automated Invariants Checked:**
- `src/engine/primitives/deviceCapabilityProfile.ts` must contain `buildBrowserRuntimeReport`, `detectBrowserIdentity`, `firefox-android`, `ios-third-party`, `brandVersionMajor`, `parseBrandVersionMajor`, `brandVersionFromHints`, `crios\/` — *The brand × platform split is the whole change: collapsing it back to one browser name is exactly the defect that made "Firefox" advice wrong on three platforms at once.*
- `src/domain/deviceCapability.ts` must contain `buildBrowserRuntimeReport`, `BrowserRuntimeReport` — *Components read the guidance through the domain facade; a direct engine import from the card would break the layer rule the extraction gate enforces.*
- `src/storage/deviceCapabilityDetector.ts` must contain `displayModeStandalone`, `braveHint`, `brandPlatform` — *Identity needs signals a user agent cannot give: whether the app is already installed, Brave’s Chrome-shaped UA, and the client-hint platform that survives UA reduction.*
- `src/components/DeviceCapabilityCard.tsx` must contain `browserReport`, `This Browser`, `Browser Paths` — *The matrix is the user-facing half: without the current-browser marker and the option list the card is back to a single opaque warning.*

**Restoration Playbook if Overwritten:**
1. Keep identity separate from compatibility: `assessGenericBrowserCompatibility()` may flag an old engine, but install path and guidance must come from the resolved surface, because the same engine behaves differently on iOS, Android and desktop.
2. When a browser changes its install flow (Firefox desktop pinning, Safari Add to Dock, Android WebAPK rules), edit the surface profile in `BROWSER_RUNTIME_SURFACES` and its tests together; the card renders that table verbatim.
3. Never let an installed or native-shell surface offer an install step: `buildBrowserRuntimeReport()` returns `install: null` and an "Already installed" action, and `isInstalled` must include both `display-mode: standalone` and the native bridge probes.

## 2026-12-01 — Loading The Three Binding Rules Is A Step, Not A Hope
Why:        A full session followed `AGENTS.md` — its §6 edit discipline, its ledger protocol, its boot-lock checksums, its rendered-file rules, its landing authority — for hundreds of tool calls, renumbered a colliding ledger id three times, landed…
Changed:    `scripts/agent-rules.ts`, `scripts/verify-agent-config.ts`, `package.json`, `AGENTS.md`, `GEMINI.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `<SYSTEM_RULES_DIRECTIVE>`, `prompts/master_system_prompt.md`, `npm run rules:load` — *This is the file most agents actually receive, so the one sentence that sends them to the other two documents has to name the command that loads them;…*
- `GEMINI.md` must contain `prompts/master_system_prompt.md`, `npm run rules:load` — *A platform that loads only its own file must still be told the other two exist — and that the load leaves a receipt the gate compares, so skipping it is detectable rather than…*
- `scripts/verify-agent-config.ts` must contain `RULES_CHAIN`, `RULES_RECEIPT`, `rules receipt ${rulesReceipt}` — *The chain needles and the receipt comparison are the whole gate: dropping either one leaves a check that passes whether or not the rules were ever loaded.*
- `scripts/agent-rules.ts` must contain `RECEIPT_PATH`, `sha256`, `PROTOCOL`, `--load` — *The receipt must be a digest of the files as loaded, written outside the tree; anything that writes it into the repo turns a per-session receipt into a committed artifact that the…*
- `package.json` must contain `"rules:load": "tsx scripts/agent-rules.ts --load"` — *The three documents cite `npm run rules:load` by name, and `verify:agent-config` resolves every cited script — so removing the command fails the gate instead of leaving the rule…*

**Restoration Playbook if Overwritten:**
1. Keep the receipt in `/tmp` and out of git: it describes one sandbox's session, and a committed receipt becomes evidence the next session inherits for a load it never performed.
2. Do not weaken a stale receipt to a warning. The case it exists for is a landed change that moved the rules under a running chat — the session then quotes a retired protocol for the rest of the run, which is exactly how `Complete: [Task Name]` outlived its replacement.
3. An absent receipt must stay a skip: CI checks out a fresh tree and never runs a session, so failing there would make the gate unrunnable in the one place it must run on every push.
4. When adding a fourth binding document, add it to `RULES` in `scripts/agent-rules.ts` *and* to `RULES_CHAIN` in `scripts/verify-agent-config.ts`; the gate only checks the pointers it knows, and a document missing from `RULES_CHAIN` is a pointer that can rot silently.
5. Never raise `AGENTS_BUDGET_BYTES` to fit a sentence: the budget is what keeps the always-loaded file readable in one request. Move detail into `docs/` and leave the pointer.

## 2026-12-01 — A Reload Returns To The Screen You Left
Why:        A refresh, a phone screen-off, or an OS memory reclaim should not cost the user their place. The audit found the address bar always rewrote to `/`, so a copied URL always pointed at Home and a reload always dropped the workflow;…
Changed:    `src/hooks/useLastRouteMemory.ts`, `src/components/RouteHeading.tsx`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/__tests__/useLastRouteMemory.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/hooks/useLastRouteMemory.ts` must contain `resolveDeepLinkableRouteName`, `pedigree:lastRoute` — *The remembered value goes through the same allowlist as a deep link, so a stale or hand-edited key cannot route the shell to a screen this build does not ship.*
- `src/hooks/workspaceStore/useStartupHydration.ts` must contain `readRememberedRoute`, `deepTarget.hasDeepLink` — *Restoring must never outrank a link: a share target that names an animal decides the screen, and an emergency reset restores nothing.*

**Restoration Playbook if Overwritten:**
1. Keep the allowlist: `readRememberedRoute` must resolve through `resolveDeepLinkableRouteName`, or a stale key from an older build routes the app to a screen that no longer exists.
2. Do not let restoration outrank a link. `deepTarget.hasDeepLink` and `deepTarget.emergencyReset` both suppress it; a share target that names an animal, cage or chore picks the screen itself.
3. Storage failures stay silent by design — private mode and quota errors must leave the app on its normal landing screen, never block boot.

## 2026-12-01 — The Sweep Asks Whether The Answers Changed, Not Just Whether The Code Is Tidy
Why:        The owner asked which general topic the preflight collection was missing. The evaluation found the collection thorough on structure, hygiene, security and publishing, and empty on behaviour: nothing verified that the app still computes the…
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/run/regression-check.md`, `prompts/preflight/uni/run/read/regression-check-readme.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/promptsCatalog.ts`, `src/domain/improvements/claims/IMP-409.json`, `src/domain/improvements/entries/imp-409.ts`, `src/domain/improvements/prose/imp-409.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/promptsCatalog.ts` must contain `'readme.md'` — *A readme beside the prompts is documentation, not instructions anyone runs: the catalog test counts what this suffix list excludes, so a root `README.md` entering the catalog is a…*
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"id": "regression-check"`, `"phase": "A"` — *The step is scheduled from the manifest and nowhere else, so a hand-added launcher line would be overwritten by the next `preflight:gen --write`;…*
- `prompts/preflight/uni/run/regression-check.md` must contain `Track A — Expectation Integrity`, `UNVERIFIED: derived`, `deferred_gates`, `UPGRADE: schema` — *Three of these are the whole design: expectation churn is the cheap detector, `UNVERIFIED: derived` is what stops a snapshot regenerated by the run from counting as evidence, and…*
- `prompts/preflight/uni/run/read/regression-check-readme.md` must contain `## Part 1: Plain-English Guide`, `expectation-diff` — *A step whose readme does not say what it is not gets re-scoped by the next reader into a second backup round trip; the dual-audience halves are also a lint gate.*
- `src/domain/__tests__/promptsCatalog.test.ts` must contain `'prompts/preflight/uni/run/regression-check.md'`, `toHaveLength(40)`, `toHaveLength(30)`, `toHaveLength(37)` — *The prompts catalogue is an exact inventory, so a new step prompt must appear in the literal list and the step count;…*

**Restoration Playbook if Overwritten:**
1. Re-run `npm run preflight:lint` and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` after any edit: the launcher line, wiring table and pristine template are renders, and a hand edit is overwritten by the next `--write`.
2. Keep the step read-only. It reports into `reports/regression-audit.md` and `_triage.md` only; a fix needs its own request, diff and gate run, exactly like `spaghetti-audit` and `memory-audit`.
3. Keep the ownership boundary: if a rule starts being restated here (secrets, PII, licences, heap shape, version alignment), point at the owning step instead — two copies of a rule is the drift this ledger exists to prevent.
4. If `origin/main` moves, regenerate the prompts catalogue pins from the merged tree (`npm test -- promptsCatalog`) rather than trusting the numbers in this entry.

## 2026-12-01 — One Module Per Route, Outside The Boot-Locked Shell
Why:        Every new screen meant editing the shell that boots the app, which is the one file the repository asks agents not to change casually, and each of those edits needed a hash re-pin and a full gate run.…
Changed:    `src/App.tsx`, `src/components/routes/index.tsx`, `src/components/routes/types.ts`, `src/components/ShellModals.tsx`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/components/__tests__/moduleGating.render.test.tsx`
Status:     active

**Automated Invariants Checked:**
- `src/App.tsx` must contain `ROUTE_VIEWS[route].render(routeContext)` — *The shell mounting `ROUTE_VIEWS[route]` is what keeps a new screen out of `src/App.tsx`; a lazy screen declared or imported here puts the boot-SHA re-pin back on every screen…*
  - Forbidden regression: `lazyNamedRoute`
- `src/components/routes/index.tsx` must contain `ROUTE_VIEWS: Record<WorkspaceRoute, RouteView>`, `ROUTE_LABELS: Record<WorkspaceRoute, string>` — *Both records are total over `WorkspaceRoute`, so a new route id without a module or a label fails the typecheck instead of rendering nothing.*
- `scripts/hidden-omission-plan.ts` must contain `ROUTE_DIRECTORY`, `loadRouteSources`, `importer` — *The hider reads the route folder, not `src/App.tsx`; reverting to the shell parse would leave every hidden module shipping its screen while the gate still passed.*

**Restoration Playbook if Overwritten:**
1. Add or move a screen only inside `src/components/routes/`: the module exports its `id`, label and `render`, and `routes/index.tsx` gains one row in `ROUTE_VIEWS` and `ROUTE_LABELS`. Do not move a `lazyNamedRoute` back into `src/App.tsx`.
2. `npm run relock:boot` should report `src/App.tsx` as `ok` after a screen change. If it reports `CHANGED`, the screen work reached the boot file and the split was undone somewhere.
3. The hidden-omission gate needs the route module’s `lazyNamedRoute` screen; a route module with no lazy screen fails the build with the module path, so a hidden screen can never quietly ship.

## 2026-12-01 — A Pedigree Link Table Is Not A Second Herd
Why:        A user who exports their herd and imports it back expects the herd to survive the trip. Landing in a workspace where every animal’s sex is gone and 42 parent warnings are waiting is worse than a plain error, because the data looks imported…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/importers/herdBossImporter.ts` must contain `(?:pedigree|lineage|parent|ancestor)s?`, `'pedigree_links'` — *The pedigree rule matches on separators rather than `\b`: `_` is a word character in JS, so `\bpedigree\b` silently skipped `pedigree_links.csv` and everything downstream…*
- `src/domain/__tests__/exportersRegistry.test.ts` must contain `classification === 'animals'`, `classification === 'pedigree_links'` — *One animals table per bundle is the assertion that would have failed before the fix: two of them meant the link rows rebuilt the animals they reference with no sex and no birth…*

**Restoration Playbook if Overwritten:**
1. Keep the pedigree rule’s separator matching: any rule keyed on a word that can be followed by `_` (as in `pedigree_links`, `parent_links`) needs it, because `\b` cannot see across an underscore.
2. If a future table ever needs the animals heuristic and a link table classification both, prefer classifying it as the link table and letting it enrich the existing records rather than rebuilding them: a second pass over the same ids silently replaces richer data with a narrower row.
3. Verify with the round trip, not the single table: `runExternalExporter('herdboss-transfer-bundle', …)` into `HerdBossImporter.parse` and then `analyzeWorkspaceAnimalConflicts` — a one-table fixture was exactly what hid this bug, since `animals.csv` alone parses correctly.

## 2026-12-01 — A Busy Plan Without A Claim Is Reported As Worked
Why:        The owner manual-verified that a handoff was in use by another agent while the claim report listed it as unclaimed, and asked for the reporting of claimed handoffs to be fixed rather than the plan taken.
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-activity.ts`, `scripts/verify-plans.ts`, `scripts/plan-claim.ts`, `docs/plans/claims/README.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/planClaims.ts` must contain `PLAN_ACTIVITY_WINDOW_HOURS`, `planWorkedUnclaimed`, `planWorkedByAnother` — *The window and the predicate are the whole reporting rule; inlining either into a script would put the same number in two places and let the gate and the CLI disagree about what…*
- `scripts/verify-plans.ts` must contain `WORKED-UNCLAIMED`, `planWorkedByAnother`, `has a [WIP] step but no claim` — *Dropping the advisory line returns an unclaimed-but-active plan to looking free, which is the collision this entry exists to stop;…*
- `scripts/plan-activity.ts` must contain `--no-merges`, `reflog`, `planTouches` — *One path-filtered log with `--no-merges` plus the reflog is what keeps the report at three git calls and keeps a landing merge from counting as an edit;…*
- `scripts/plan-claim.ts` must contain `planTouches`, `formatTouchedAge` — *`list` must enumerate every open plan rather than only claims, and `claim` must warn before taking a plan edited minutes ago;…*

**Restoration Playbook if Overwritten:**
1. Keep the window tied to `PLAN_HOLD_QUIET_HOURS`: two different lengths would make "worked" and "quiet" disagree about the same hold.
2. Keep `null` meaning unknown. A shallow CI checkout cannot date a plan file, and guessing "free" there is the bug this entry fixes.
3. Keep the `WORKED-UNCLAIMED` line advisory. The hard failure is the `[WIP]` row, which is a claim in prose; everything else is a warning at the decision point.

## 2026-12-01 — The HMR Client Stops Dialling A Socket It Was Never Given
Why:        A console that cries wolf on every reload trains people to ignore it, and this preview deliberately runs without live reload so the iframes do not flicker.…
Changed:    `vite.config.ts`
Status:     active

**Automated Invariants Checked:**
- `vite.config.ts` must contain `stubViteHmrClientPlugin`, `'/@vite/client'`, `createHotContext` — *Removing the script tag is not enough: the refresh runtime imports `injectQuery` from this module, so the only place the socket can be refused is the module itself.…*

**Restoration Playbook if Overwritten:**
1. Do not delete the HTML strip when adding the stub, and do not delete the stub when the strip is in place: the tag removal is what stops a future Vite version from re-adding it to the page, while the stub is what stops modules that import the client from dialling out.
2. If a stub export is ever missing, the failure is a runtime `undefined is not a function` in dev only — check the real client’s export list before assuming a bundling bug: today it is `ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle`.
3. Verify with the served module, not the page: `curl /@vite/client | grep -c "new WebSocket"` must be 0, and a load of the preview host must show an empty console in the browser log.

## 2026-12-01 — A Rule File Must Be One Document Before A Gate May Call It Green
Why:        The owner asked what had allowed a session to work for hundreds of tool calls without opening `prompts/master_system_prompt.md`, and then pointed out that the gate built in response never touched three of the reasons given: nothing marked…
Changed:    `scripts/verify-agent-config.ts`, `scripts/agent-rules.ts`, `prompts/README.md`, `.clinerules`, `.cursor/rules/project.mdc`, `.roorules`, `.windsurfrules`, `CLAUDE.md`, `.github/copilot-instructions.md`
Rejected:   Deleting the four superseded `master_system_prompt_old_*` copies so the folder has one candidate: removal of prompt history is the owner’s call, and an index answers the ambiguity without losing the record. Moving the marker check into a new standalone gate was rejected too — it belongs in the gate that already reads every rule file.
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-agent-config.ts` must contain `CONFLICT_MARKER`, `conflictScope`, `RULES_INDEX`, `id: 'rules-load'` — *Presence of text is not coherence: a conflicted file carries both sides, so every needle check passes while no platform can follow the result.…*
- `prompts/README.md` must contain `master_system_prompt.md`, `not binding`, `npm run rules:load` — *Four files in that folder are named `master_system_prompt`, and the superseded copies are the larger ones — a listing alone points at the wrong file.…*
- `scripts/agent-rules.ts` must contain `const CORE`, `The binding core` — *The core is printed before the documents, not instead of them: the load has to be cheap enough to be worth doing, or the reason to skip it survives the gate.*

**Restoration Playbook if Overwritten:**
1. Never resolve a rule-file conflict by keeping one side: the sides are usually bullets that both belong (`Landing Authority` and `Release Are Owner-Only` are not alternatives). Reconcile to the union, then re-run `verify:agent-config`.
2. Keep the marker sweep over every path the gate reads, not just the eight platform files: the archive-and-close-out paths are the ones nothing else parses.
3. Keep `CORE` a summary with the documents named. If it grows into a fourth rulebook, the folder has the same problem the index was written to solve.
4. Do not add `prompts/README.md` to `RULES_CHAIN`: that list feeds the rules receipt, and the index is not one of the loaded documents — a fourth receipt entry fails every session that ran `rules:load` before the index existed.
5. When a platform file is added, it inherits every invariant including `rules-load`; add the command line in the same commit or the gate fails with a message naming the file.

## 2026-12-01 — Hold The OCR Parser Out Of This Release
Why:        The owner said the OCR module is not ready for the upcoming version and asked for it to be put on the hide list rather than left visible.
Changed:    `src/app/moduleHiderIds.ts`, `src/domain/improvements/entries/imp-416.ts`, `src/domain/improvements/prose/imp-416.ts`, `src/domain/improvements/claims/IMP-416.json`, `src/components/ImportExportHubScreen.tsx`, `scripts/vite-plugin-omit-hidden-payloads.ts`, `scripts/verify-hidden-omission.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `'ocr-parser': 'hidden',` — *One word is the whole switch for a route-less module: flipping it back puts the scanner launcher in front of keepers again, and this release has no proof the parser reads real…*

**Restoration Playbook if Overwritten:**
1. Flip `ocr-parser` back to `active` in `MODULE_STATUS` and rebuild; no other file needs to change, because the launcher gate is already in place.
2. Do not add it to the screen-omission plugin: it has no route, so a stub would leave the shared pipeline imports unresolved. Only its entry in `MODULE_BUILD_PAYLOADS` matters, and flipping the status back restores `dist/ocr/` on the next build with no other edit.
3. Before re-enabling, run the parser against a real pedigree card and a real vet document end to end — the module is registered `tested` for its unit suite, not for field accuracy.

## 2026-12-01 — A Twelve-URL Crawl Surface: Prerendered Path Routes, Real 404s and an Indexability Gate
Why:        The crawl audit scored the site 74/100 and named the two remaining blocks: one indexable URL for eleven screens, and verification evidence only the owner can supply.…
Changed:    `index.html`, `src/App.tsx`, `src/domain/routePaths.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/sw.ts`, `src/components/PromptsDirectoryScreen.tsx`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-site-identity.ts`, `scripts/verify-indexability.ts`, `scripts/indexnow.mjs`, `vite.config.ts`, `public/sitemap.xml`, `public/robots.txt`, `.github/workflows/ci.yml`, `AGENTS.md`, `scripts/verify-sweep-parity.ts`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

**Automated Invariants Checked:**
- `scripts/prerender.ts` must contain `export async function emitPrerenderedPages`, `'BreadcrumbList'`, `routeHrefFor` — *The prerender emitter is the whole multi-URL surface: losing it leaves one indexable URL and the eleven screens back to query views, and dropping the breadcrumb leaves the…*
- `index.html` must contain `<!-- PRERENDER_INTRO_START -->`, `<!-- PRERENDER_JSONLD_START -->`, `<!-- PRERENDER_VERIFICATION_START -->` — *The markers are the contract the emitter rewrites: without them a build either fails loudly or ships twelve copies of the landing page, and the verification region is where the…*
- `public/sitemap.xml` must contain `%SITE_URL%herd/`, `%SITE_URL%importExport/` — *The sitemap is the indexable URL budget; a single `<loc>` is the finding this entry exists to close, so the twelve tokenised entries must stay.*
- `src/sw.ts` must contain `isAppNavigation`, `routeNameFromPathname`, `status: 404` — *A catch-all navigation fallback answered every unknown path with the shell at status 200, which is the soft-404 the crawl audit recorded;…*
- `public/robots.txt` must contain `Disallow: %SITE_BASE%assets/prompts-manifest.json` — *The prompt corpus is a developer artifact, not a page: moving it under `assets/` only keeps it out of the crawl path while the block and the on-demand fetch both stay.*
- `scripts/verify-indexability.ts` must contain `MIN_TEXT_CHARS = 300`, `MAX_REACHABLE_BYTES` — *The gate is the code half of the verification dimension: without its text floor and crawl-budget ceiling a future build could shrink the pages back to a shell and still read as…*
- `scripts/siteIdentity.ts` must contain `GOOGLE_SITE_VERIFICATION`, `BingSiteAuth.xml`, `INDEXNOW_KEY` — *The ownership proof must come from the build environment, never the tree: a committed verification value is a leaked secret, and a placeholder file is a failed verification the…*

**Restoration Playbook if Overwritten:**
1. Keep the prerender emitter writing one page per `DEEP_LINKABLE_ROUTE_NAMES` entry; collapsing it back to one page returns the site to a single indexable URL and a thin-content penalty.
2. Keep the `PRERENDER_INTRO_*`, `PRERENDER_JSONLD_*` and `PRERENDER_VERIFICATION_*` markers in `index.html`: the emitter and the verification injection fail loudly without them, and a missing marker is a build failure rather than a silently unprerendered page.
3. Keep the worker navigation handler per path. A catch-all fallback answers an unknown address with the app shell at 200, which is the soft-404 the audit recorded.
4. Keep `?route=` working: QR codes, calendar/share links, app shortcuts and the Android wrapper all emit it. It must canonicalise in-process, never redirect, because the wrapper feeds it straight into the WebView.
5. Re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` whenever `index.html` or `src/App.tsx` changes.
6. Verification values come from build secrets only. Never commit a `google-site-verification` value, `msvalidate.01` value, `BingSiteAuth.xml` or an IndexNow key; a missing secret must produce no tag and no file rather than a placeholder.

## 2026-12-01 — The Reflow Sweep Measures the Screens It Names
Why:        The owner could not tell whether this gate worked: CI was green but nothing local had ever seen it green, because this sandbox has no root and Chromium will not start without its system libraries, so every run printed `BLOCKED` and exited…
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/verify-reflow.ts`, `scripts/README.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-reflow-browser.ts` must contain `DEEP_LINKABLE_ROUTE_NAMES`, `routeTitles`, `firstReadableLine`, `browser process exited`, `ROUTE_TITLES name` — *Measured coverage has to be the coverage a link can reach: `DEEP_LINKABLE_ROUTE_NAMES` narrows the sweep to the screens a fresh profile can open, because `?route=` silently falls…*
- `scripts/verify-reflow.ts` must contain `SWEPT_ROUTES`, `DEEP_LINKABLE_ROUTE_NAMES`, `link-openable route(s)` — *The pinned sweep list has to agree with what the browser can measure in both directions: a route that becomes deep-linkable and is missing from `SWEPT_ROUTES` fails until it is…*
- `scripts/README.md` must contain `verify:reflow-browser`, `DEEP_LINKABLE_ROUTE_NAMES` — *A gate whose table row still promises "every route in ROUTE_TITLES" is how the sweep came to be trusted for coverage it never had;…*

**Restoration Playbook if Overwritten:**
1. Do not widen the route list back to all of `ROUTE_TITLES`. A name no `?route=` link can open is answered with the dashboard, so measuring it measures the dashboard — that is the eight-screen overcount this entry removed. Keep `home` plus `DEEP_LINKABLE_ROUTE_NAMES`, and keep the title assertion that proves which screen answered.
2. Add a screen by adding it to `ROUTE_TITLES`; add it to `DEEP_LINKABLE_ROUTE_NAMES` only if a link, QR code or app shortcut should open it with nothing preselected; then sweep it and add it to `SWEPT_ROUTES` in `scripts/verify-reflow.ts`. That gate fails until the pinned list and the link-openable set agree, in both directions.
3. Keep the `ROUTE_TITLES` reader counting its keys. `judge` is written `"Judge's Notebook"` with double quotes, and the single-quote-only reader dropped the route from the sweep without a word; a title in a form the reader does not understand must fail the gate, not shrink it.
4. Run it locally only after the browser can start. Without root this means downloading the OS packages with `apt-get download` and unpacking them with `dpkg-deb -x` into a prefix, then exporting `LD_LIBRARY_PATH` for that prefix; Chromium also needs fontconfig to see real fonts (`FONTCONFIG_FILE` naming a config whose `<dir>` entries point at the extracted fonts), or it aborts inside Skia on the bench route with `SkFontMgr_FontConfigInterface.cpp ... Not implemented` and the sweep reports a dead browser. CI does the same job with `npx playwright install --with-deps chromium`.
5. A local `BLOCKED` run is the repo's missing-tool contract and exits 0 — it is not a pass. Never quote a BLOCKED run as evidence that layouts reflow; install the browser, or read the CI job. Under `CI` the gate hard-fails instead, and now says which library is missing rather than only that something was closed.
6. Keep the crash path failing. A browser that exits mid-sweep must name the route and viewport and the count taken, and the run must not be able to reach its PASS line: `measured !== expected` is the guard that makes an early stop a failure rather than a shorter green sweep.

## 2026-12-01 — A Cancelled Folder Picker Says So Instead Of Looking Untouched
Why:        A button that does nothing when you dismiss its dialog is indistinguishable from a button that is broken, and the fix must not cry error at someone who simply changed their mind.…
Changed:    `src/components/ImportExportHubScreen.tsx`
Status:     active

**Automated Invariants Checked:**
- `src/components/ImportExportHubScreen.tsx` must contain `syncNeutral`, `'AbortError'` — *Cancelling `showDirectoryPicker()` rejects with `AbortError`, and the handler used to drop that rejection on the floor: no banner, no feedback, and the busy flag already reset, so…*

**Restoration Playbook if Overwritten:**
1. The three statuses are mutually exclusive by construction: the handler clears `syncError`, `syncFeedback` and `syncNeutral` together at the start of an attempt and sets exactly one of them, so do not add a fourth banner without also clearing it — a stale neutral line beside a fresh error is worse than no line.
2. Do not fold `AbortError` into the error branch. `syncError` renders `role="alert"` in the terracotta tint, which would tell a person their cancel was a failure; the neutral banner is the classified outcome, not a suppressed error.
3. The other directory-picker entry points (`configureBackupSyncFolder` / `reauthorizeBackupSyncFolder` through the backup-sync hook) were not part of this row; if one of them is found to swallow `AbortError` the same way, fix it in that hook rather than by widening this component branch.

## 2026-12-01 — A Current iPhone Is Not An Old Browser
Why:        The owner photographed the production build on an iPhone 15 in Safari and asked for the browser to be fixed: only the alert box was wrong, because the capability card already identified the browser and called it the best available option.
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/__tests__/deviceCapability.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/engine/primitives/deviceCapabilityProfile.ts` must contain `const isOutdatedBrowser = outdatedReasons.length > 0;` — *A feature gap is not age. iOS Safari on every version fails the canvas WebP probe by design, so folding that probe into the version list makes "Older Browser Compatibility Mode"…*
  - Forbidden regression: `outdatedReasons.push('Browser canvas lacks WebP encoding`, `outdatedReasons.push('Browser lacks hardware createImageBitmap`
- `src/domain/__tests__/deviceCapability.test.ts` must contain `keeps a capability gap out of the outdated verdict on a current iPhone` — *The regression this guards is invisible on desktop Chromium, which supports WebP encoding: only an iOS user agent with both probes false shows it, so the test pins that exact…*

**Restoration Playbook if Overwritten:**
1. Re-adding a capability probe to `outdatedReasons` restores the false positive; the forbidden substrings in the entry make `verify:improvements` fail if either returns.
2. If a probe ever should count as age, prove it first: a version floor is testable from a user agent, a silent-failure probe is not — pin the browser and version where it fails and add the reason behind that check.
3. The banner needs no edit to disappear or return: it renders from `isOutdatedBrowser`, so the fix lives entirely in the assessment.

## 2026-12-01 — A Waived Owner Row Is Carried, Not Deleted
Why:        The owner said plainly that the personal to-do rows will not be done for this version, did not want them deleted because later versions still owe them, and asked for them to be marked done-for-this-version or bypassed so the release can…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `scripts/verify-human-register.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/humanAttentionRegister.ts` must contain `carriedTo: '0.1.0-alpha.4'`, `except: Object.freeze(['release-dispatch'])`, `HUMAN_REGISTER_BYPASSED_ROW_IDS` — *A waiver must keep the rows and name the version that still owes them. Dropping `carriedTo` turns the waiver into a deletion, and dropping `except` waives the one press only the…*
- `scripts/verify-human-register.ts` must contain `waived for`, `Bypass: except names` — *The gate counts the waived rows and refuses an `except` id that is not a tickable row, so a typo cannot silently waive nothing.…*
- `src/domain/milestones.ts` must contain `waived for this pin`, `allow_unacked` — *The release list must say human testing was waived rather than passed, and name the dispatch setting that powers the waiver.…*

**Restoration Playbook if Overwritten:**
1. To put a row back in the queue, remove it from nothing — it is already listed: drop it from `HUMAN_REGISTER_BYPASS.except` instead, which re-waives it, and add it back to `except` to return it to the queue.
2. To un-waive the whole pin, delete `HUMAN_REGISTER_BYPASS` and the two page imports; the gate then fails on the missing constant, which is the intended signal to re-derive the queue by hand rather than by memory.
3. Never tick a row to clear the page: a tick is a claim that the work happened, and `release.yml` still prints the owner checks — the waiver is the `allow_unacked` setting at dispatch, not a tick.

## 2026-12-02 — The Crash Screen Says Why The Workspace Copy Is Missing
Why:        The crash screen exists to rescue the user’s data, and it was silently shipping an empty support bundle when its own rescue read failed: support could not tell an empty workspace from a broken read, and the user had nothing to report…
Changed:    `src/components/CrashErrorBoundary.tsx`, `src/storage/storageProtection.ts`, `src/domain/supportBundle.ts`, `src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx`, `src/domain/improvements/claims/IMP-422.json`, `src/domain/improvements/entries/imp-422.ts`, `src/domain/improvements/prose/imp-422.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/CrashErrorBoundary.tsx` must contain `Support snapshot unavailable`, `snapshotOmissionReason`, `omissionReason` — *The crash screen is the last surface that can tell the user their records were not attached; the omission reason and its diagnostic are what stop an unreadable backup from reading…*
- `src/domain/supportBundle.ts` must contain `Workspace Data:     Omitted —`, `snapshotOmissionReason` — *The report is the member a support reader actually opens, so the omission has to be printed there rather than inferred from a missing data file.*
- `src/storage/storageProtection.ts` must contain `Rolling snapshot backup could not be read`, `logDiagnosticEvent` — *A rolling backup that fails to read is data loss the caller must be able to see; returning null without a diagnostic is the swallow this entry closes.*
- `src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx` must contain `Support snapshot unavailable`, `Workspace Data:     Omitted —`, `no rolling backup was found` — *The test holds both halves of the contract: the diagnostic is recorded and the bundle names the omission, so neither half can be dropped in a later refactor.*

**Restoration Playbook if Overwritten:**
1. Keep the fallback order adapter first, rolling backup second — the omission reason is the only addition to that path.
2. Keep `Support snapshot unavailable` on the `logDiagnosticEvent` call and `Workspace Data:     Omitted —` in `formatSupportReportText`: the render test asserts both, and they are the only record that the bundle is incomplete.
3. A real read failure in `loadRollingSnapshotBackup` must stay logged; returning `null` without a diagnostic is the regression this entry exists to prevent.

## 2026-12-02 — Every Way the Export Canary Fails Now Says Why
Why:        The owner asked for the coverage ratchet to keep moving while a broader token was being minted, and the plan named this file's canary paths as its next slice.
Changed:    `src/storage/__tests__/opfsExportCanary.test.ts`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/opfsExportCanary.test.ts` must contain `'OPFS canary probe could not be read back after writing.'`, `'Canary format header mismatch after OPFS read-back.'`, `vi.stubGlobal('document'`, `shouldRunExportCanary` — *Each substring pins one branch that was dark: the empty read-back, the verifier-supplied reason, the hidden-tab skip (a stubbed document, because the suite runs in node) and the…*

**Restoration Playbook if Overwritten:**
1. Keep the hidden-tab case on `vi.stubGlobal('document', …)`: the storage suites run in the node environment, so referencing `document` directly throws before the guard under test is reached.
2. Keep the empty read-back and format cases driven through `corruptCanaryReads`, which wraps the in-memory root so the write is real and only the read-back is transformed; faking the whole OPFS would test the fake instead of the canary.
3. If `runOpfsExportCanary` gains a policy argument, re-measure before touching any floor — the skip-heavy-ZIP flag is still uncovered because the tier comes from `detectCurrentDeviceCapability()` and cannot be driven honestly from this suite.

## 2026-12-02 — The Rules Keep Their Meaning And Lose Their Wall
Why:        The owner said assistants had started hesitating at the reading list because the master prompt and its associated files had grown long, and asked how to optimise and improve those files — plus the very long page files such as index.html —…
Changed:    `AGENTS.md`, `GEMINI.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/README.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `docs/agent/AGENT_READING_MAP.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `gate row on the landed tip` — *Two pointers and one rule. A moved section that leaves no pointer is a deleted rule, so the pointer is pinned beside the surviving hard stop;…*
- `GEMINI.md` must contain `docs/agent/PLAN_LIFECYCLE.md`, `PLANS: mine=`, `npm run handoff:sync` — *The file Gemini auto-loads must still teach the status line, the block-boundary sync and where the claim mechanics went — otherwise the pointer is the only copy a Gemini session…*
- `docs/agent/AGENT_READING_MAP.md` must contain `Skip these`, `40,960 B`, `npm run rules:load` — *The map is only worth having if it names what to skip, states the budget the always-loaded file is held to, and points at the one command that proves the rules were loaded.…*

**Restoration Playbook if Overwritten:**
1. To undo the split, move the body of `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md` back under the live-hosting section of `AGENTS.md` and the body of `docs/agent/PLAN_LIFECYCLE.md` back under `GEMINI.md` § Startup Check, then delete the pointers. Expect `verify:agent-config` to pass either way: it checks that the pointers and needles exist, not which file holds the prose.
2. Never shrink these files by deleting a rule. The pinned tokens (`Hosting plumbing is live infrastructure`, `An explicit request is required`, `Releases and tags are the owner's own procedures`, `held_by:`, `--parent handoff-<parent>`, `--with-children`) are checked by `verify:improvements` and `verify:prompts` precisely because a rewrite dropped them once.
3. The next candidates, in this order, are `index.html` (31,326 B with 456 lines of inline preflight script and 165 lines of inline CSS, boot-locked and needing `npm run relock:boot -- --write`) and `src/components/SpeciesDashboardScreen.tsx` (4,835 lines, protected by the Alpha 2 no-unrequested-refactor rule and so needing an explicit request).

## 2026-12-02 — The Boot Guard And First-Paint CSS Leave The Boot-Locked Page
Why:        After the rules files were slimmed down, the owner named index.html as the next long file to improve and said to proceed as I saw fit.
Changed:    `index.html`, `public/boot/guard.js`, `public/boot/first-paint.css`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-425.json`, `src/domain/improvements/entries/imp-425.ts`, `src/domain/improvements/prose/imp-425.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `index.html` must contain `/boot/guard.js`, `/boot/first-paint.css`, `PRERENDER_INTRO_START` — *The two external tags and the prerender marker are the whole split: a missing script tag loses the crash screen, a missing stylesheet ships an unstyled first paint, and a missing…*
- `public/boot/guard.js` must contain `pedigree_boot_crash_ts`, `MAX_CRASHES`, `.pedigree-static-intro` — *The moved file must still own the crash-window bookkeeping and the static-intro cleanup; an extraction that keeps the tag but drops these is a silently weaker boot guard.*
- `public/boot/first-paint.css` must contain `.pedigree-preflight-card`, `.pedigree-static-intro` — *Both first-paint surfaces are styled here — the no-JavaScript card and the crawlable introduction — so this sheet is what keeps them readable before React runs.*

**Restoration Playbook if Overwritten:**
1. To undo the split, paste the body of `public/boot/guard.js` back between `<script>` and `</script>` in the same place in `index.html`, and the body of `public/boot/first-paint.css` back inside a `<style>` block where the stylesheet link now sits; then delete the two files and run `npm run relock:boot -- --write` followed by `npm run build` and `npm run verify:chunks`.
2. Keep the guard a classic, synchronous, non-deferred script after `#root`: it registers the error and rejection handlers and inspects the boot markers before `/src/main.tsx` runs, so a module import or a `defer` attribute changes when the crash screen can see a failure.
3. Do not drop the two inline JSON-LD blocks: `scripts/vite-plugin-csp.ts` refuses to emit a policy with no inline hash, and those blocks are what keep `script-src` hash-based.
4. If either preflight file is removed, the precache count falls by one per file — re-record the budget with `npx tsx scripts/verify-chunk-graph.ts --write-budget` instead of editing `scripts/chunk-budget.json` by hand.

## 2026-12-02 — The Largest Registry Part Starts Giving Its Entries Their Own Files
Why:        The owner asked which long files still needed work, then asked for those targets to be put into a handoff so they can be worked one by one, and for me to start on one.
Changed:    `docs/plans/handoff-file-size.yaml`, `scripts/audit-layers.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-069.ts`, `src/domain/improvements/entries/imp-078.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/claims/IMP-426.json`, `src/domain/improvements/entries/imp-426.ts`, `src/domain/improvements/prose/imp-426.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `...NEW_ENTRIES` — *The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be;…*
  - Forbidden regression: `registry-part-05`
- `src/domain/improvements/entries/imp-069.ts` must contain `export const IMP_069: ImprovementEntry`, `id: 'IMP-069'` — *The migrated module is what the registry now imports for that entry — if its export name or id drifts, the registry either fails to compile or silently shows the wrong record…*

**Restoration Playbook if Overwritten:**
1. To undo one migrated entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05`, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must be unchanged again, which is the same proof that the move in the other direction was lossless.
2. Never edit an entry while moving it: not the id, not the title, not an invariant, not a `files` path. If the ledger render changes, an entry or its prose was altered in transit — fix that rather than accepting the new render.
3. Keep `prose/imp-NNN.ts` in place and untouched during the move; `verify:entries` fails when an entry has no prose module or when a prose module has no entry behind it.
4. Add the inventory bullet for each migrated file before running `npx tsx scripts/verify-inventory.ts --write`, otherwise the counts and the bullet list disagree and the gate names the missing bullet.

## 2026-12-02 — Zero Circular Chunks: Ownership Fixed At The Import, Allowlist Emptied
Why:        The owner queued the structural-debt handoff for after the v3 tag; this run picked it up and worked its first block.
Changed:    `vite.config.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/importers/conflictResolver.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/improvements/claims/IMP-427.json`, `src/domain/improvements/entries/imp-427.ts`, `src/domain/improvements/prose/imp-427.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/chunk-cycle-allowlist.json` must contain `[]` — *The ratchet is empty because the graph is: a cycle key can only come back as a new failure, never as a re-recorded allowance.*
  - Forbidden regression: `<->`
- `scripts/chunk-budget.json` must contain `"chunkCount": 114`, `"staticEdges": 630` — *Both fell with the fix, so they are pinned at the measured value: the next slice must move them down deliberately rather than inherit headroom.…*
- `src/storage/offThreadWorkerClient.ts` must contain `from '@engine/storage/opfsStream'` — *Importing the facade here is what made offThreadWorkerClient and storage-sqlite import each other; the engine module carries the same helpers without the domain generator.*
  - Forbidden regression: `'./opfsTempStream'`
- `src/storage/capturedIdeasStore.ts` must contain `from '@engine/storage/opfsStream'` — *The ideas store only needs OPFS read/purge helpers, so the facade import was a one-way edge into the sqlite chunk for no behaviour.*
  - Forbidden regression: `'./opfsTempStream'`
- `src/domain/importers/conflictResolver.ts` must contain `isSampleTestingId` — *A production importer that pulls the 3,000-line demo generator cannot be reasoned about separately; the predicate lives in models.ts.*
  - Forbidden regression: `from '../sampleData'`
- `vite.config.ts` must contain `sqliteIdbPersistence`, `sqliteRowMappers`, `taskMaster`, `cloudAppFolderSync` — *The four groupings are the fix for the remaining cycles; dropping one from its group rebuilds the cycle without failing a type check.*

**Restoration Playbook if Overwritten:**
1. To undo, restore the six module placements in `vite.config.ts` (the `storage-sqlite` and `domain-foundations` `test` patterns) and point `offThreadWorkerClient`, `capturedIdeasStore` and `conflictResolver` back at their previous imports; then run `npm run build` and `npm run verify:chunks -- --write-allowlist` to re-record whatever cycles that reintroduces.
2. Keep the `storage/opfsTempStream` facade in place: it wires the domain UUID generator for the worker entry (`archiveAndImport.worker.ts`), which is why it still exists after the two callers moved.
3. Re-record budgets only from a build: `npx tsx scripts/verify-chunk-graph.ts --write-budget`, never a hand edit, and never add an allowlist row to make a cycle pass.

## 2026-12-02 — One Claim Rule Every Platform Reads, And A Gate That Compares Wording
Why:        The owner asked for the audit to be more than a report: push the prompt revision, fix the three HIGH findings properly rather than restating them, and land it all on main.
Changed:    `AGENTS.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`, `.github/instructions/engine-and-features.instructions.md`, `.github/instructions/android-wrapper.instructions.md`, `scripts/verify-agent-config.ts`, `prompts/master_system_prompt.md`, `src/domain/improvements/claims/IMP-428.json`, `src/domain/improvements/entries/imp-428.ts`, `src/domain/improvements/prose/imp-428.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `plans:claim -- claim|touch|release`, `8-hour window`, `--force` — *The canonical claim bullet: without the release path and the heartbeat, a hold either never frees or frees silently, which is the collision the rule exists to stop.*
- `.cursor/rules/project.mdc` must contain `- **Claim before you start`, `PLAN_LIFECYCLE.md` — *A copy with the claim command but no lifecycle pointer leaves the child-claim and release mechanics unreadable on that platform.*
- `scripts/verify-agent-config.ts` must contain `AGREED_BULLETS`, `SCOPED_FILES`, `CONTRADICTIONS`, `BINDING_FILES`, `statement` — *The five new checks are the fix: word-for-word agreement, scoped-carrier pointers, reversed instructions, the binding carrier set, and a statement test that refuses a hard stop…*
- `prompts/master_system_prompt.md` must contain `plans:claim -- claim|touch|release`, `8-hour window`, `--force`, `BOOT_ENTRY_LOCK_CHECKSUMS` — *Every platform loads this file and Aider loads it on every request; it was outside AGENT_FILES, so an agent that trusted it learned no claim rule while the gate stayed green.*
- `.cursor/rules/engine-and-features.mdc` must contain `**Canonical source:** `AGENTS.md` §3` — *A path-scoped file with no canonical pointer survives an edit to AGENTS.md §3 while still teaching the old boundary.*
- `.github/instructions/android-wrapper.instructions.md` must contain `**Canonical source:** `AGENTS.md` §2` — *Same failure mode on the wrapper side; §2 is where the thin-shell rule lives, so the pointer names that section rather than a generic file.*

**Restoration Playbook if Overwritten:**
1. To undo the claim rule, remove the claim bullet from the seven copies and `AGENTS.md` §8 and drop `AGREED_BULLETS` and the `claim` invariant from `scripts/verify-agent-config.ts`; the old gate will then accept a carrier that never teaches the protocol.
2. To undo the scoped coverage, remove `SCOPED_FILES` and the 1d-scoped loop from the gate, and delete the `**Canonical source:**` line from the four `.mdc` / `.instructions.md` files.
3. To undo the contradiction check only, delete `CONTRADICTIONS` and loop 1g; keep `AGREED_BULLETS`, because it is what stops a paraphrase from weakening the claim rule.
4. After any edit to the gate, run `npm run rules:load` (the receipt digests `AGENTS.md`, `GEMINI.md` and the master prompt) and then `npm run verify:agent-config`.

## 2026-12-02 — The Species Hub Takes The Store Facades, Not Forty-Six Props
Why:        The builders stopped the shell from knowing which store key fed which prop, but the screen still received forty-six callbacks it could not distinguish from the shell's own, and every new panel prop had to be threaded through the builder…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/routes/dashboard.tsx`, `src/components/__tests__/support/dashboardStoreStub.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/README.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-429.json`, `src/domain/improvements/entries/imp-429.ts`, `src/domain/improvements/prose/imp-429.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/SpeciesDashboardScreen.tsx` must contain `store: SpeciesDashboardStore;`, `} = bindSpeciesDashboardActions(store, snapshot);` — *The screen takes the facade door and asks the seam for its adapter calls; the optional flat action prop is what the old forty-six-attribute interface looked like, so its return is…*
  - Forbidden regression: `onCompleteBreedingTask?: (`
- `src/components/speciesDashboardStoreProps.ts` must contain `export type SpeciesDashboardStore = Pick<`, `export function bindSpeciesDashboardActions`, `from '../hooks/workspaceStore/storeFacades'` — *The screen's door is a Pick of the store rather than the whole surface, and the adapters live in one exported function: accepting `WorkspaceStore` here would put every key back in…*
- `src/components/routes/dashboard.tsx` must contain `buildSpeciesDashboardScreenProps({` — *The route hands the builder its sources; the species the hub is on now comes from the store, so a route-level species name would be a second copy of it.*
  - Forbidden regression: `activeSpeciesName`
- `src/components/__tests__/speciesDashboardStoreProps.test.tsx` must contain `toHaveBeenCalledWith(SPECIES`, `showHomeSummaryGrid: false }, { silent: true }` — *The species forwarding and the silent settings patch are the two adapters a typecheck cannot protect; the test is what stops them drifting after the move into the screen.*
- `src/components/__tests__/support/dashboardStoreStub.ts` must contain `export function buildDashboardStoreStub` — *One stub for the four render suites keeps the facade door honest: a store key the hub gains or loses fails to compile here before any suite runs.*

**Restoration Playbook if Overwritten:**
1. Keep `SpeciesDashboardStore` a `Pick` of the facades, never a widening to `WorkspaceStore`: the narrow type is what makes the stub and the screen agree on the hub's surface.
2. Keep the adapters in `bindSpeciesDashboardActions`; a `void` wrapper written inline at a call site is how one action ends up maintained as two copies.
3. Run `npm run verify:facades` and `npm run verify:contract` after touching the seam, and the five hub suites (`speciesDashboardStoreProps`, `speciesDashboardHub`, `speciesDashboardCageAndShow`, `moduleGating`, `screensSmoke`) before landing.

## 2026-12-02 — The Import/Export Hub Gets Its Store Builder Too
Why:        Finish the structural-debt handoff completely: the chunk-cycle ratchet was already emptied, and the remaining row was the facade adoption, whose dashboard half landed concurrently as IMP-429.
Changed:    `src/components/importExportHubStoreProps.ts`, `src/components/routes/importExport.tsx`, `src/components/README.md`, `MODULES.md`, `src/domain/humanAttentionRegister.ts`, `docs/plans/handoff-structural-debt.yaml`, `src/domain/improvements/claims/IMP-430.json`, `src/domain/improvements/entries/imp-430.ts`, `src/domain/improvements/prose/imp-430.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/routes/importExport.tsx` must contain `buildImportExportHubStoreProps({` — *The route hands the builder its sources, not the 25 hub attributes; the hand-wired settings patch coming back is the state this entry replaces.*
  - Forbidden regression: `onUpdateSettings={(patch, options) => {`
- `src/components/importExportHubStoreProps.ts` must contain `export function buildImportExportHubStoreProps`, `export type ImportExportHubStore = Pick<`, `from '../hooks/workspaceStore/storeFacades'` — *The door must stay a narrow Pick mapped through the facades; accepting the whole store would put every key back in reach of the hub, which is what the facade gate exists to stop.*

**Restoration Playbook if Overwritten:**
1. To undo, put the 25 attributes back in `src/components/routes/importExport.tsx` and delete `src/components/importExportHubStoreProps.ts`, then regenerate `MODULES.md` with `npx tsx scripts/list-modules.ts --write` and drop the README row.
2. Keep the settings patch wrapped in `void`: `updateSettings` returns a promise and the hub prop type is `void`, so a direct pass-through would change what the screen receives even though the call is the same.
3. Leave the three slice providers in the route. Moving them into the builder turns a selection seam into a component tree and gives the hub provider state it never asked for.

## 2026-12-02 — Seventy-Six More Fixes Leave the Largest Registry Part
Why:        The owner asked for the remaining long files to be worked through from a handoff, starting wherever I chose; this is the second slice of the first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-079.ts`, `src/domain/improvements/entries/imp-155.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-431.json`, `src/domain/improvements/entries/imp-431.ts`, `src/domain/improvements/prose/imp-431.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `...NEW_ENTRIES` — *The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be;…*
  - Forbidden regression: `registry-part-05`
- `src/domain/improvements/entries/imp-155.ts` must contain `export const IMP_155: ImprovementEntry`, `id: 'IMP-155'` — *The last id in the slice is the one a scripted move is most likely to truncate; pinning its export and id proves the range closed cleanly.*

**Restoration Playbook if Overwritten:**
1. To undo a single entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05` between the ids on either side, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must come back unchanged, which is the same proof in the other direction.
2. Never let a move renumber an id or edit a prose module: `verify:improvements` compares the ledger against the registry, and the only acceptable diff after a migration slice is the count lines and the new slice entry.
3. The move is a dedent, not a reformat — if a migrated object stops matching its original minus two spaces per line, fix the migration rather than the ledger.
4. Keep the inventory bullets and the counts in step: add the bullets first, then run `npx tsx scripts/verify-inventory.ts --write`, or the gate names the file whose count disagrees.

## 2026-12-02 — Another Seventy-Seven Fixes Leave the Largest Registry Part
Why:        The owner asked for the remaining long files to be worked through from a handoff; this is the third slice of its first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-156.ts`, `src/domain/improvements/entries/imp-232.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-432.json`, `src/domain/improvements/entries/imp-432.ts`, `src/domain/improvements/prose/imp-432.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `...NEW_ENTRIES` — *The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be;…*
  - Forbidden regression: `registry-part-05`
- `src/domain/improvements/entries/imp-232.ts` must contain `export const IMP_232: ImprovementEntry`, `id: 'IMP-232'` — *The last id of the slice is where a scripted range is most likely to stop early; pinning its export and id proves the range closed on the id it claimed to.*

**Restoration Playbook if Overwritten:**
1. To undo one entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05` between its neighbours, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must come back unchanged.
2. A move never renumbers an id and never edits a prose module — if the ledger changes beyond the counts and the slice entry, an object was altered in transit, so fix the migration rather than accepting the render.
3. Add the inventory bullets before `npx tsx scripts/verify-inventory.ts --write`, or the gate names the file whose count disagrees.

## 2026-12-02 — The Last Registry Part Is Deleted, Not Just Shrunk
Why:        The owner asked for the remaining long files to be worked through from a handoff; this closes its first row by deleting the largest file in the repository.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-233.ts`, `src/domain/improvements/entries/imp-309.ts`, `src/domain/improvements/entries/imp-379.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/claims/IMP-433.json`, `src/domain/improvements/entries/imp-433.ts`, `src/domain/improvements/prose/imp-433.ts`, `docs/plans/handoff-file-size.yaml`, `AGENTS.md`, `GEMINI.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `...NEW_ENTRIES` — *The assembler is the one place a retired part could be re-attached; forbidding its path there keeps the deletion real, while `...NEW_ENTRIES` proves the per-file entries are still…*
  - Forbidden regression: `registry-part-05`
- `src/domain/improvements/entries/index.ts` must contain `GENERATED by `npm run regen:entries`` — *With every legacy part gone this generated index is the whole registry; a hand edit here would be an entry that no module owns.*

**Restoration Playbook if Overwritten:**
1. To bring a part back, create `registry-part-05.ts` exporting `REGISTRY_PART_05: ImprovementEntry[]`, paste the objects in id order, re-add its import and spread in `src/domain/improvementRegistry.ts`, and delete the `entries/imp-NNN.ts` modules it takes over; then run `npm run regen:entries` and `npm run regen:ledgers` — the render must be unchanged, which is the proof either direction of a move.
2. `verify:entries` rejects a duplicate id across parts and modules, so never add an object to a new part without deleting the module that holds it.
3. Keep `AGENTS.md` and `GEMINI.md` pointing at `entries/imp-<NNN>.ts`: a rule that still says `registry-part-*.ts` sends the next chat to a file whose last entry already moved.
4. If a retired part is ever re-attached, IMP-426 and IMP-431 fail first — that is the guard working, not a broken entry: update those invariants to name the new structure and record why in a new entry.

## 2026-12-02 — The Crash Logger Says When Its Own Storage Fails
Why:        A support bundle is only as honest as the logger behind it: when the logger cannot persist, prune or clear, the history it hands over is incomplete and nothing said which part was missing.…
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerSelfReporting.test.ts`, `src/domain/improvements/claims/IMP-434.json`, `src/domain/improvements/entries/imp-434.ts`, `src/domain/improvements/prose/imp-434.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/crashLogger.ts` must contain `reportLoggerSelfFailure`, `fallbackConsoleError = origConsoleError`, `Diagnostic entry could not be persisted to IndexedDB`, `Diagnostic history could not be cleared` — *The logger cannot report through the channel it just failed on: the fallback binding must be captured before the interceptor installs, the re-entrancy flag must stay, and the…*
- `src/storage/__tests__/crashLoggerSelfReporting.test.ts` must contain `could not be persisted`, `could not be read`, `pruning failed`, `could not be cleared` — *One test per storage arm keeps the failure observable: a broken IndexedDB must reach the console once, resolve the public function, and never feed its own message back into the…*

**Restoration Playbook if Overwritten:**
1. Keep `reportLoggerSelfFailure` as the only channel for a failure inside this module: calling `console.error` there re-enters the interceptor, and calling `logDiagnosticEvent` retries the write that just failed.
2. Keep `fallbackConsoleError = origConsoleError` before `console.error` is reassigned in `installGlobalCrashHandlers`; that ordering is what makes the fallback the pre-interception writer.
3. Keep the per-message suppression and the `reportingFallback` flag — a permanently broken store must not flood the console, and a console that throws must not turn a lost log line into the crash.

## 2026-12-02 — The Species Dashboard Sheds Three Sections
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx`, `src/components/speciesDashboard/CertificateLightbox.tsx`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-435.json`, `src/domain/improvements/entries/imp-435.ts`, `src/domain/improvements/prose/imp-435.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/SpeciesDashboardScreen.tsx` must contain `from './speciesDashboard/SpeciesPulseStrip'` — *The hub still imports the pulse strip from its own module; inlining it again puts the summary back inside the screen this entry split.*
- `src/components/speciesDashboard/SpeciesPulseStrip.tsx` must contain `export function SpeciesPulseStrip(` — *The strip must stay an exported component so the hub mounts it as a child; without the export the split becomes dead files beside a regrown body.*
- `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx` must contain `export function SpeciesAttentionAlerts(` — *The attention alerts keep one component of their own, so the hub has a single place for the alerts it shows instead of three ad-hoc blocks.*

**Restoration Playbook if Overwritten:**
1. Keep `SpeciesPulseStrip` receiving `onNavigate` and the summary values rather than reading the store: it is a presentational strip, and a store hook there re-couples the screen to storage.
2. Keep `CertificateLightbox` taking the accessible-dialog ref: focus trapping, Escape and backdrop close live in that hook, not in the component.
3. The reorder board and the show editor stay in the screen on purpose; a 40-prop interface would be worse than the file.

## 2026-12-02 — The Herd Screen Sheds Its Care Journal and Print Pieces
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/HerdScreen.tsx`, `src/components/herd/HerdCareJournal.tsx`, `src/components/herd/HerdBatchPrintPreview.tsx`, `src/components/herd/WeightTrendSvg.tsx`, `src/components/herd/HerdLegLightbox.tsx`, `src/components/herd/HerdModalSuspenseBoundary.tsx`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/entries/imp-283.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-436.json`, `src/domain/improvements/entries/imp-436.ts`, `src/domain/improvements/prose/imp-436.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/HerdScreen.tsx` must contain `HerdCareJournal`, `HerdBatchPrintPreview` — *The registry must compose the modules it was split into; a screen that stops importing them is a screen that regrew the body the split removed.*
- `src/components/herd/HerdCareJournal.tsx` must contain `export function HerdCareJournal(` — *The care journal stays its own exported component, so the registry mounts it rather than re-implementing the list inline.*
- `src/components/herd/HerdBatchPrintPreview.tsx` must contain `export function HerdBatchPrintPreview(`, `generateBatchPrintHtml` — *The preview must keep calling the shared batch-print builder, so what the user previews and what the download contains stay one renderer.*

**Restoration Playbook if Overwritten:**
1. Keep `HerdCareJournal` presentational: the submit lock, log type and form state stay in the screen so the care/health/BCS/ultrasound branches share one source of truth.
2. The animal page, the herd list card and the bulk-action bar stay where they are; each reads dozens of the screen's own states and splitting them would multiply the interface, not the readability.
3. Batch printing must still clean up hydrated photos on close — the `onClose` prop carries the same three resets the two inline lambdas did.

## 2026-12-02 — Three Three-Thousand-Line Screens Each Lose a Section
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/development/DestructiveResetLab.tsx`, `src/components/importExport/ExportersSection.tsx`, `src/components/economics/ledgerDrafts.ts`, `src/domain/improvements/entries/imp-396.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-437.json`, `src/domain/improvements/entries/imp-437.ts`, `src/domain/improvements/prose/imp-437.ts`
Status:     active

**Automated Invariants Checked:**
- `src/components/DevelopmentScreen.tsx` must contain `DestructiveResetLab` — *The destructive reset lab stays a mounted child of the console rather than a copy of its confirmations inside the shell.*
- `src/components/importExport/ExportersSection.tsx` must contain `export function ExportersSection(`, `exp.name` — *The exporters list renders from the registry entries (`exp.name`), so adding an exporter stays data instead of markup edits.*
- `src/components/economics/ledgerDrafts.ts` must contain `export function ledgerToDraft(` — *Draft building leaves the screen with `ledgerToDraft` exported, so the ledger form and the imported rows share one mapping.*

**Restoration Playbook if Overwritten:**
1. `DestructiveResetLab` is presentational on purpose: the arming flag and confirmation phrases stay in the screen, so the reset can only fire from one place.
2. `ExportersSection` keeps the `hub-section-exporters` id and the `${baseId}-…` ids; deep links and tests address those.
3. `ledgerDrafts` holds pure conversions only — no React, no storage — which is why it can be tested without mounting the screen.

## 2026-12-02 — The Domain Trio Splits Off Its Clients, Reports and Cage Cards
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncAndExports.ts`, `src/domain/models/clientRecords.ts`, `src/domain/reportGenerators/reportTypes.ts`, `src/domain/reportGenerators/exportFormats.ts`, `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/rationales.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-438.json`, `src/domain/improvements/entries/imp-438.ts`, `src/domain/improvements/prose/imp-438.ts`
Status:     active

**Automated Invariants Checked:**
- `src/domain/models.ts` must contain `from './models/clientRecords'` — *The client records live in their own module and models re-exports the shape; a second local definition is exactly the drift the split removes.*
- `src/domain/reportGenerators/exportFormats.ts` must contain `export function exportReportToCsv(` — *CSV export stays one function, so a new report format cannot ship a second, divergent serialiser.*
- `src/domain/syncAndExports/thermalCageCard.ts` must contain `export function generateThermalCageCardHtml(` — *The thermal cage card keeps one renderer for the printed card, the dashboard preview and the batch sheet.*

**Restoration Playbook if Overwritten:**
1. Every moved symbol is re-exported from its original module: an import that suddenly needs the new path is a broken seam, not a tidy-up.
2. A moved group must not import the module it came from — that is why report types moved before the serialisers that need them.
3. The per-report builders stayed in `reportGenerators.ts`; they share a private context and helper set, so moving them is a refactor rather than a move.

## 2026-12-02 — The Coverage Gate Gets Its First Measured Verdict
Why:        The owner asked for the coverage gate to be measured on the landed tree instead of left as a silent gap, with any genuine shortfall fixed as narrowly as possible.
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-439.json`, `src/domain/improvements/entries/imp-439.ts`, `src/domain/improvements/prose/imp-439.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/domain/improvementRegistry.ts` must contain `'src/App.tsx': 'ae9855839177a5f3b32b80ad729e3cc115fbc2108b8a64874ce793af8d9d4e10'` — *The boot lock must name the App.tsx that is actually on disk; the test compares the recorded checksum against the file, so this invariant only has to prove the App.tsx row still…*
- `src/domain/improvements/rationales.ts` must contain `'IMP-438#src/domain/models.ts#1'`, `'IMP-436#src/components/herd/HerdCareJournal.tsx#1'` — *Every invariant needs an explanation the registry test can resolve; these two keys stand for the fourteen that the extraction entries and their retargeted legacy invariants were…*

**Restoration Playbook if Overwritten:**
1. Recompute `BOOT_ENTRY_LOCK_CHECKSUMS` for a changed shell file with `sha256sum src/App.tsx` and paste the hash; never silence `modularLayerArchitecture.test.ts` instead, since that test is the only thing that notices an unrecorded shell edit.
2. When an invariant moves file or a new one is added, add its explanation to `src/domain/improvements/rationales.ts` in the same commit — the key is `${entryId}#${filePath}#${ordinalForThatFile}` and `improvementRegistry.test.ts` fails on a missing one.
3. Keep `verify:coverage` as the only coverage gate: the per-area shards drop the floors on purpose, so a green shard is a report, not a verdict.

## 2026-12-02 — The Phone Stops Zooming, Sinking And Reloading Itself
Why:        After the owner confirmed the bottom-bar label fix on both his phone and the built-in browser, he asked what else the mobile handling was getting wrong, then told me to patch every finding in one pass, self-solve what I could, and then…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-440.ts`, `src/domain/improvements/prose/imp-440.ts`, `src/domain/improvements/claims/IMP-440.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/index.css` must contain `max(16px, 1em)`, `env(safe-area-inset-bottom, 0px)`, `overscroll-behavior-y: contain` — *The zoom floor, the inset arithmetic and the pull-to-refresh guard are all one-liners in this file: delete any of them and the phone regresses silently, because nothing else in…*
- `src/App.tsx` must contain `safe-area-top`, `safe-area-nav`, `safe-area-content`, `min-h-dvh` — *The classes are only useful where the shell applies them — header, bottom bar, content wrapper — and `min-h-screen` is the 100vh form that is taller than the visible area on…*
  - Forbidden regression: `min-h-screen`
- `index.html` must contain `viewport-fit=cover`, `interactive-widget=resizes-content` — *Without `viewport-fit=cover` every `env(safe-area-inset-*)` resolves to 0 and the whole inset layer becomes dead CSS; the keyboard hint belongs beside it in the same meta tag.*
- `src/domain/improvementRegistry.ts` must contain `export const BOOT_ENTRY_LOCK_CHECKSUMS`, `'src/App.tsx'`, `'index.html'` — *The two edited entry files must stay pinned by their new hashes: the lock is what makes an accidental shell edit show up as a red gate instead of a background change.*

**Restoration Playbook if Overwritten:**
1. To undo the zoom floor only, delete the `@media (max-width: 767px)` rule in `src/index.css`; the fields fall back to the 12–14px they inherit. Do not instead set sizes on individual tags — that is the drift the single rule exists to prevent.
2. To undo the insets, remove `safe-area-top` from the header, `safe-area-nav safe-area-bottom` from the bottom bar and `safe-area-content` from the shell wrapper, and remove `viewport-fit=cover` from the viewport meta in the same change; leaving the meta behind would put the page under the notch with no compensation.
3. Any edit to `src/App.tsx` or `index.html` fails the boot-entry gate until `npx tsx scripts/relock-boot.ts --write` re-pins the SHA-256 and the new hash lands with the change; that is the guard working, not a broken build.
4. If a tall modal is still covered by the keyboard, the fix belongs in that modal (`max-height` in `dvh`, or a `visualViewport` inset) rather than in this entry: IMP-440 covers the shell and the controls, not every sheet.

## 2026-12-02 — The Species Hub Calls The Store At The Use Site, Not Through A Flat Action List
Why:        The facade door was the payoff, but a screen that must still ask a seam for a renamed store method has not stopped carrying a flat action list; it moved it one file over.…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/domain/improvements/claims/IMP-441.json`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/components/SpeciesDashboardScreen.tsx` must contain `await store.saveTask({`, `await store.assignAnimalToCage(`, `} = bindSpeciesDashboardActions(store, snapshot);` — *The screen reaches the store at the call site it uses; the seam answers only the calls that are not a rename, so a renamed store method must not come back as a prop-shaped binding.*
  - Forbidden regression: `onCompleteBreedingTask?: (`
- `src/components/speciesDashboardStoreProps.ts` must contain `export function bindSpeciesDashboardActions`, `export type SpeciesDashboardStore = Pick<` — *The seam keeps the species prefix, the migration result its modal cannot take, the .ICS title and the silent settings patch;…*
  - Forbidden regression: `onToggleTask:`
- `src/components/__tests__/speciesDashboardStoreProps.test.tsx` must contain `Object.keys(actions).sort()`, `showHomeSummaryGrid: false }, { silent: true }` — *The surface pin names the six adapters, and the silent settings patch is the one adapter a typecheck cannot protect.*

**Restoration Playbook if Overwritten:**
1. Do not re-grow `bindSpeciesDashboardActions` into a list of renamed store methods: a `void` prefix belongs at the call site, and only an argument that must be derived or normalised belongs in the seam.
2. Keep `onMigrateAnimalsSpecies` in the seam while `SpeciesMigrationModal` accepts `Promise<void> | void`; `migrateAnimalsSpecies` answers `Promise<SpeciesMigrationResult | null>` and is not assignable without the wrapper.
3. Run `npm run verify:facades` and `npm run verify:contract` after touching the seam, and the five hub suites (`speciesDashboardStoreProps`, `speciesDashboardHub`, `speciesDashboardCageAndShow`, `moduleGating`, `screensSmoke`) before landing.

## 2026-12-02 — Preflight Coverage Fails When A Track, Report Or Gate Loses Its Owner
Why:        The owner asked for the whole preflight prompt collection, answered six scoping questions, and needed the steps, gates and reports to hold together while they were away from the keyboard.
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/manifest/manifest.schema.json`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/run/release-recovery.md`, `prompts/preflight/uni/run/platform-check.md`, `prompts/preflight/uni/run/data-lifecycle.md`, `prompts/preflight/uni/run/read/release-recovery-readme.md`, `prompts/preflight/uni/run/read/platform-check-readme.md`, `prompts/preflight/uni/run/read/data-lifecycle-readme.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-442.json`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `prompts/preflight/uni/manifest/preflight.manifest.json` must contain `"coverage": {`, `"a11y-setup": ["reports/a11y-baseline.md"]`, `"release-recovery"` — *The coverage block is the register the new lint rules read. Without it the report and triage checks do not fail, they skip, which is the drift this fix exists to stop;…*
- `prompts/preflight/uni/scripts/preflight-lint.mjs` must contain `coverage.reports`, `coverage.triage`, `coverage.excludedGates`, `coverage.staleDays`, `PREFLIGHT_LINT_FAILED` — *These four fields are read by the report, triage and gate rules: renaming one without the other silences a rule while every filename still matches, and `PREFLIGHT_LINT_FAILED` is…*
- `prompts/preflight/uni/reports/_triage.md` must contain `A11Y:`, `CI:` — *The two families are the durable line a run verdict survives in; with them gone the report has no family and the a11y/CI track can vanish without breaking a structural check.*

**Restoration Playbook if Overwritten:**
1. Restore the manifest, schema, lint, step files and reports from git as one set: the steps, the `coverage` register and the lint rules were written against each other, and a partial restore leaves a rule that names a step which no longer exists.
2. Keep the report pointers stable: `reports/a11y-baseline.md`, `reports/a11y-check.md` and `reports/ci-health.md` are the paths a completed step and the lint both resolve, so moving one without the other breaks the pointer in the direction the lint checks.
3. Keep `release-recovery` free of `human_signoff`: the recovery step is agent-executable by design, and its owner rows live in `release-plan`'s `HUMAN_ITEMS` block instead; making it a gate would put a human in the way of a recovery.
4. Keep the new steps' browser rows marked `UNVERIFIED` until a real sweep writes them: `reports/a11y-baseline.md` and `reports/a11y-check.md` were rebuilt from the two machine gates, and claiming a browser pass that did not happen is the defect the report contract exists to prevent.
5. Run `npm run preflight:gen -- --write` after any manifest edit, then `npm run preflight:lint`; the launcher, template and `pf-release-uni.md` are derived, and a hand edit there fails `verify:readmes`.

## 2026-12-02 — A Shared File Says Whether It Arrived
Why:        Sharing five photos into the app and seeing none is indistinguishable from a broken app when nothing anywhere says what happened. The worker is the only code that sees the share body, so the record had to be produced there — and it had to…
Changed:    `src/sw.ts`, `src/domain/shareTargetIntake.ts`, `src/domain/__tests__/shareTargetIntake.test.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `src/domain/improvements/claims/IMP-443.json`, `src/domain/improvements/entries/imp-443.ts`, `src/domain/improvements/prose/imp-443.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/sw.ts` must contain `handleSharedFiles`, `describeShareIntake`, `SHARE_INTAKE_MESSAGE_TYPE`, `client.postMessage`, `SHARE_INBOX_MAX_FILE_BYTES` — *The worker is the only code that sees a share body, so the console line, the client postMessage and the intake call have to stay in the one handler that runs before the redirect.*
- `src/domain/shareTargetIntake.ts` must contain `intakeSharedFiles`, `describeShareIntake`, `'unreadable-body'`, `'storage-failure'`, `skippedCount` — *The intake must return refusals as values: the worker still owes the user a redirect, and a thrown storage error would replace the import hub with an error page.*
- `src/app/ports/incomingFile.tsx` must contain `applyShareIntakeNotice`, `installShareIntakeObserver`, `Share intake:` — *The page converts the worker notice into a diagnostics entry and collects parked files at once, which is the only record a user or support reader can reach after an empty inbox.*
- `src/domain/__tests__/shareTargetIntake.test.ts` must contain `unreadable-body`, `storage-failure`, `too-large`, `text-only` — *These cases are the whole refusal matrix, and the worker cannot be booted in a test: without them a future refactor can silently turn every refusal back into an empty inbox.*
- `src/app/ports/__tests__/incomingFilePort.test.ts` must contain `applyShareIntakeNotice`, `Share intake:` — *The notice handler is judged by the diagnostic it records, so an accepted and a refused share each have a test that fails if the page stops listening.*

**Restoration Playbook if Overwritten:**
1. Keep `intakeSharedFiles` returning a result rather than throwing: the worker still has to answer with its 303, so a refusal must be a value the redirect can carry past.
2. Keep the `[sw]` console line and the `postMessage` in the same path as the parking: they are the only evidence a failed share leaves, and the page-side `applyShareIntakeNotice` is what turns them into a diagnostics entry.
3. Keep the size caps (`SHARE_INBOX_MAX_FILE_BYTES` / `SHARE_INBOX_MAX_TOTAL_BYTES`) in `src/sw.ts`: IMP-387 pins them there, and they are the only limit applied before page code runs.
4. Never put a file name, path or the shared text into `describeShareIntake`: the sentence is copied into diagnostics and into a `postMessage` payload.

## 2026-12-02 — The Drive and OneDrive Transports and the PKCE Hand-Off Are Checked
Why:        Cloud backup is the one feature where a silent bug costs the owner the herd, and the two halves that touch the network had no test: the four existing cases ran the orchestrator through injected transports, so a wrong Drive URL, a multipart…
Changed:    `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/storage/cloudAppFolderSync.ts`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-444.json`, `src/domain/improvements/entries/imp-444.ts`, `src/domain/improvements/prose/imp-444.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/storage/__tests__/cloudAppFolderSync.test.ts` must contain `createGoogleDriveAppFolderTransport`, `createOneDriveAppRootTransport`, `startCloudOAuthPkceRedirect`, `consumeCloudOAuthPkceCallback`, `uploadType=multipart` — *The injected-transport cases pass while every real request line stays dark; these are the factories and the PKCE pair that a stubbed `fetch` has to reach for the suite to mean…*
- `src/storage/cloudAppFolderSync.ts` must contain `CloudSyncTransportError`, `code_challenge_method` — *A transport failure must stay a classified `CloudSyncTransportError` — the circuit breaker reads `classification`, so a plain `Error` would silently stop tripping it — and the…*
- `vitest.config.ts` must contain `'src/storage/**': { statements: 75`, `branches: 65`, `functions: 74` — *The newest entry pins the measured storage floor; older entries keep the shape token so the next ratchet edits one place.…*

**Restoration Playbook if Overwritten:**
1. Stub `fetch` with `vi.stubGlobal` returning real `Response` objects, and read the call back with `fetchMock.mock.calls[0]`; `fetchWithTimeout` spreads the init it receives, so the method, headers and body are all observable there.
2. A 204 cannot carry a body: build delete stubs with `new Response(null, { status: 204 })` or the constructor throws `Invalid response status code 204` before the transport ever sees it.
3. To drive the timeout branch, stub `fetch` as a promise that rejects when `init.signal` aborts, then `vi.useFakeTimers()` and `await vi.advanceTimersByTimeAsync(20_001)`; start the assertion as a promise first so the rejection is not unhandled.
4. This suite runs in the node environment, so `window` must be stubbed whole for PKCE: `{ crypto: globalThis.crypto, location: { origin, pathname, href, assign }, history: { replaceState } }`. `getSafeSessionStorage` reads `globalThis.sessionStorage` first, which is why the blocked-storage case swaps that object for one whose `setItem` throws.
5. A 403 is only a quota trip when the write flag is set or the body names quota; `insufficientPermissions` in the body is the path that returns `forbidden_403_other`, so a classification case needs both bodies.
6. Assert the memory-only rule by reading `hasCloudSyncMemoryToken` and `getCloudSyncClientState().settings`, never the persisted JSON alone: the token is supposed to be absent from both storages, and only the settings are allowed to persist.

## 2026-12-02 — Stub A Hidden Module’s Panel Out Of The Build
Why:        After the payload channel landed, the owner asked for the hiding module to be finished properly — that everything the hidden module owns leaves the build, not just its files.
Changed:    `src/app/moduleHiderIds.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/adminModuleReference.ts`, `src/domain/improvements/entries/imp-445.ts`, `src/domain/improvements/prose/imp-445.ts`, `src/domain/improvements/claims/IMP-445.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/app/moduleHiderIds.ts` must contain `MODULE_BUILD_STUBS`, `'ocr-parser': [` — *The stub row is the whole code channel for a route-less module: dropping it silently restores the 60 KiB panel in the hub chunk while the module still reads as hidden.*

**Restoration Playbook if Overwritten:**
1. Flip `ocr-parser` back to `active` in `MODULE_STATUS` and rebuild; the panel returns with the launcher, and `MODULE_BUILD_STUBS` simply stops applying.
2. Only name a module in `MODULE_BUILD_STUBS` when one screen alone imports it — stubbing code that other active screens also import would blank those screens too, because the redirect is by specifier, not by caller.
3. After changing a stub row, rebuild before running `verify:hidden-omission`: the gate reads `dist/hidden-omitted.json`, so a declared stub that no longer matches the tree is reported as a stale build rather than a code fault.

## 2026-12-02 — Landscape, Tap Delay, Keyboards And The Launch Flash
Why:        After the mobile ergonomics pass landed, the owner asked for every follow-up it reported to be finished in one go — one commit, one deploy, proven on the deployed build rather than in the source — including the launch plates, with the…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/hooks/useKeyboardInset.ts`, `src/hooks/__tests__/useKeyboardInset.test.ts`, `src/components/CalendarIntegrationModals.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `public/splash/320x568@2x.png`, `public/splash/375x667@2x.png`, `public/splash/375x812@3x.png`, `public/splash/390x844@3x.png`, `public/splash/393x852@3x.png`, `public/splash/414x896@2x.png`, `public/splash/414x896@3x.png`, `public/splash/428x926@3x.png`, `public/splash/430x932@3x.png`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-446.ts`, `src/domain/improvements/prose/imp-446.ts`, `src/domain/improvements/claims/IMP-446.json`, `CHANGELOG.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `src/index.css` must contain `safe-area-inset-left, 0px`, `touch-action: manipulation`, `--kb-inset, 0px` — *The landscape gutters, the double-tap fix and the keyboard arithmetic live only here; nothing in the components repeats them, so removing one silently regresses a phone behaviour.*
- `src/App.tsx` must contain `safe-area-header`, `safe-area-inline`, `useKeyboardInset` — *The utilities are inert until the shell applies them — header, content column, bottom bar — and the variable they read is published by the hook mounted beside them.*
- `index.html` must contain `apple-touch-startup-image`, `/splash/390x844@3x.png`, `viewport-fit=cover` — *A launch plate that is not linked is dead weight, and `viewport-fit=cover` is what makes every `env(safe-area-inset-*)` in the stylesheet resolve to anything on iOS.*
- `src/hooks/useKeyboardInset.ts` must contain `keyboardInsetFor`, `visualViewport`, `removeProperty('--kb-inset')` — *The measurement, the source it reads and the cleanup are the three parts a refactor could drop while leaving sheets that look right until a keyboard opens or the shell unmounts.*
- `vite.config.ts` must contain `'splash/**'` — *The launch plates are fetched by iOS, never by the app; precaching nine of them would spend the install budget on files the service worker has nothing to serve from.*

**Restoration Playbook if Overwritten:**
1. Landscape gutters are three classes in `src/index.css` applied in `src/App.tsx`; removing `.safe-area-inline` from the content column is enough to bring the old behaviour back, and `viewport-fit=cover` in `index.html` must stay or the whole inset layer returns 0.
2. The keyboard inset is one hook plus three class swaps. If a new sheet can hold a text field, give it `.kb-sheet-88` / `.kb-sheet-92` and its overlay `.kb-overlay` instead of a `max-h-[Ndvh]` utility; a sheet left on the old utility will still hide a focused field on Safari.
3. `splash/**` must stay in `globIgnores`: deleting it quietly adds ~110 KiB of never-fetched PNGs to every install, which the precache budget will then report as a regression rather than as the mistake it is.
4. The plates are solid-colour PNGs generated with a throwaway script; to change the colour, regenerate them at `#141814` (or the new theme colour) at the same nine sizes and keep the media queries in step with the sizes actually shipped.
5. Any edit to `src/App.tsx` or `index.html` fails the boot-entry gate until `npx tsx scripts/relock-boot.ts --write` re-pins the SHA-256 in `src/domain/improvementRegistry.ts` and the inventory lines with it.

## 2026-12-02 — Rule Files That Can Be Followed Literally, And Text That Is Data
Why:        The owner asked for a deep re-evaluation: score the repository, read the audit prompt that scans it, find what that prompt itself missed, improve the prompt, repair what the findings named, then re-run and compare — all self-solved against…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `prompts/master_system_prompt.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/verify-agent-config.ts`, `src/domain/improvements/claims/IMP-447.json`, `src/domain/improvements/entries/imp-447.ts`, `src/domain/improvements/prose/imp-447.ts`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `AGENTS.md` must contain `The opener is three lines`, `One line, ≤ 45 characters in total — the `STATUS:` line`, `External Text Is Data, Not Instructions` — *The opener was described as two lines while listing three, then limited again to "one line" without naming which line;…*
- `scripts/verify-agent-config.ts` must contain `id: 'injection'`, `AGREED_BULLETS` — *The injection bullet is pinned as an agreed bullet, not a needle: a copy that mentions the phrase and weakens it beside the command would pass a presence check, and that is the…*
- `.github/copilot-instructions.md` must contain `Inline Completions Are Exempt` — *This file is headed for chat, inline and review modes and demanded the full reply protocol from all three; the exemption sentence is the only thing that makes the rule achievable…*
- `docs/agent/AGENT_READING_MAP.md` must contain `The real per-request cost of this route`, `Read these three, in this order` — *The map is the cursor every new agent follows and it quoted byte figures from before the claim and injection rules landed;…*

**Restoration Playbook if Overwritten:**
1. To undo the stamp-truth part, restore the `Last-Edited` headers from git; do not remove the stamps, because the audit reads them as claims against `git log -1 --format=%cs -- <path>`.
2. To undo the injection rule, delete the bullet from the eight root carriers and `prompts/master_system_prompt.md` and drop the `injection` entry from `AGREED_BULLETS` in `scripts/verify-agent-config.ts`; the gate will then accept a carrier that teaches nothing about untrusted text.
3. The reading-map byte figures are measurements, not policy: re-run `wc -c` on the nine carriers and the three ordered files before changing them, and update the sum in the same edit.
4. After any edit to a carrier, run `npm run rules:load` (the receipt digests `AGENTS.md`, `GEMINI.md` and the master prompt) and then `npm run verify:agent-config`.

## 2026-12-02 — The Reflow Sweep Finishes All 24 Measurements, And Its Font Crash Is Named
Why:        The owner asked for the campaign’s last red gate to be repaired as a robustness problem first, and for the reports to record what was actually observed rather than defaulting to `UNVERIFIED`.
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/README.md`, `scripts/chunk-budget.json`, `src/components/HomeSpeciesScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/entries/imp-448.ts`, `src/domain/improvements/prose/imp-448.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-448.json`, `IMPROVEMENTS.md`
Status:     active

**Automated Invariants Checked:**
- `scripts/verify-reflow-browser.ts` must contain `LAUNCH_ARGS`, `measureRoute`, `applyUserFontConfig`, `fontFailureHint`, `--disable-dev-shm-usage` — *A sweep that shares one browser cannot survive the first page that kills the process: `measureRoute` is the per-route process and its `finally` close, `LAUNCH_ARGS` carries the…*
- `prompts/preflight/uni/reports/ci-health.md` must contain `REFLOW-BROWSER: PASS`, `24/24 measurements`, `PERF: baseline recorded` — *The report is the durable half of the gate: a future run compares against `24/24` and the recorded LCP/TBT/CLS baseline, so a regression to `3 of 24` or to `UNVERIFIED` is visible…*
- `prompts/preflight/uni/reports/a11y-check.md` must contain `24/24 rendered measurements`, `measured, PASS`, `KNOWN-OPEN: 1` — *The a11y report must say which rows the rendered sweep actually answered; replacing those rows with `UNVERIFIED` again would hide that the 320 px pass measured titles, headings…*

**Restoration Playbook if Overwritten:**
1. Keep the per-route launch: sharing one browser is the defect, not an optimisation. `measureRoute` must keep its `finally { browser.close() }`, or one dead page takes the remaining routes with it again.
2. Keep `LAUNCH_ARGS` (`--no-sandbox --disable-dev-shm-usage --disable-gpu`) and `applyUserFontConfig`: a CI runner has both a system fontconfig and fonts, a minimal container may have neither, and without the user `fonts.conf` fallback Skia aborts with `FATAL SkFontMgr_FontConfigInterface.cpp:163] Not implemented` on the first screen that needs a fallback.
3. The retry is bounded at two attempts and a failure is recorded per route rather than thrown: a real layout defect must appear in the problems list beside the measured routes, not stop the run before the list exists.
4. Do not remove the font hint from the failure message: `fonts-dejavu-core` (or `FONTCONFIG_FILE` pointing at a font directory) is the fix, and a bare `Target page, context or browser has been closed` costs the next reader the whole diagnosis again.
5. Re-run `npm run build` before the gate and record the sweep count in `reports/ci-health.md`: the report is compared against `24/24` and the LCP/TBT/CLS baseline, so a regression is visible there even when CI is green.
