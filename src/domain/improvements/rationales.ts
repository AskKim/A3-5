/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The longer explanation of why each recorded fix exists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Why each invariant exists, keyed `${entryId}#${filePath}#${ordinalForThatFile}`.
 *
 * Documentation, not runtime logic: entries stay lean and this module loads only when the
 * explanations are needed (markdown/JSON export, `npm run verify:improvements` messages)
 * instead of on every diagnostics visit.
 */

import type { ImprovementRationaleMap } from './types';
export const INVARIANT_RATIONALES: Record<string, string> = {
  'IMP-622#scripts/pre-merge-check.ts#1':
    'Keeps bounded-parallel gate execution (--parallel) intact so the merge train completes verify:gates within the 40s window without weakening exit codes or deterministic reporting.',
  'IMP-622#scripts/registry-entries.ts#1':
    'Keeps --auto-claim and MERGE_TRAIN=1 auto-renumbering intact so concurrent branches colliding on IMP-NNN are resolved deterministically during merge-train draining.',
  'IMP-622#scripts/merge-train.ts#1':
    'Pins the FIFO drainQueue engine, failed-* quarantine naming, and merge-integrity.json regeneratedPaths lookup so real conflicts are never silently overwritten.',
  'IMP-622#.github/workflows/land-queue.yml#1':
    'Keeps the single-writer queue-* workflow serialized (cancel-in-progress: false) with full git history (fetch-depth: 0) required by verify:merge-integrity.',
  'IMP-622#scripts/land.ts#1':
    'Keeps npm run land enqueuing queue-<ts>-<sha> and polling merge-train status by default.',
  'IMP-621#scripts/regen-agent-config.ts#1':
    'Pins the 24,000 B AGENTS.md cap, 6,000 B digest-carrier cap, and renderAll entrypoint so generated carriers cannot grow past platform truncation limits or drift from their single-source inputs.',
  'IMP-621#scripts/verify-agent-config.ts#1':
    'Pins the lowered 24,000 B AGENTS.md budget, delta-only invariant exemptions, and exact-freshness check against renderAll so hand-edits or stale carriers fail the gate immediately.',
  'IMP-621#scripts/verify-sweep-parity.ts#1':
    'Keeps verify:sweep-parity pointed at docs/agent/FULL_SWEEP_RUNBOOK.md instead of AGENTS.md after the Full Sweep table moved out of AGENTS.md.',
  'IMP-621#scripts/agent-rules.ts#1':
    'Ensures `npm run rules:load` prints the full reply protocol including NOW: and EXISTING INCOMPLETE: matching AGENTS.md §7.',
  'IMP-068#docs/agent/AI_STUDIO_FAST_BOOT.md#1':
    'The fast-boot detail moved verbatim out of AGENTS.md §0 into this page when AGENTS.md was cut under Antigravity\'s 24,000 B cap; AGENTS.md keeps the master-prompt directive, the reply shape and the pointer.',
  'IMP-082#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The three-phase full-sweep routine moved verbatim out of AGENTS.md into this runbook when AGENTS.md was cut under Antigravity\'s 24,000 B cap; the contract is unchanged, only its file is.',
  'IMP-385#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The owner-only release-procedure detail moved verbatim out of AGENTS.md into this runbook when AGENTS.md was cut under Antigravity\'s 24,000 B cap; the rule is unchanged, only its file is.',
  'IMP-424#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The live-hosting topology pointer moved verbatim out of AGENTS.md into this runbook when AGENTS.md was cut under Antigravity\'s 24,000 B cap; the pointer is unchanged, only its file is.',
  'IMP-455#docs/agent/RULE_DETAILS.md#1':
    'The measured verify:coverage timing and not-run reporting rule moved verbatim out of AGENTS.md into this page when AGENTS.md was cut under Antigravity\'s 24,000 B cap; the rule is unchanged, only its file is.',
  'IMP-470#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The full-sweep phases pointer moved verbatim out of AGENTS.md into this runbook when AGENTS.md was cut under Antigravity\'s 24,000 B cap; the pointer is unchanged, only its file is.',
  'IMP-618#docs/agent/CORE_DIGEST.md#1':
    'The EXISTING INCOMPLETE handoff-status clause moved into the generated core digest so non-AGENTS.md carriers keep carrying it without duplicating rules.',
  'IMP-618#AGENTS.md#1':
    'The quiet=<n> hold-staleness and two-fast-checks rules live canonically in AGENTS.md and are no longer duplicated in the delta-only FREEBUFF.md carrier.',
  'IMP-618#FREEBUFF.md#1':
    'This page is the copy a Freebuff session actually reads, so it has to keep naming `AGENTS.md` as canonical, stay free of the retired "main is unprotected" bullet, and carry the handoff-status clause — the clause is what makes a stripped reply visible instead of silent.',
  'IMP-618#docs/agent/AGENT_READING_MAP.md#1':
    'The reading map is the budget of record for rule additions: a Freebuff session pays four files, and the three-file sum the page used to quote understated the route by exactly the carrier it was describing.',
  'IMP-605#src/domain/__tests__/backupArchiveGuards.test.ts#1':
    'The size guards are the only thing between a mis-picked multi-gigabyte file and a tab that dies, and a writer that throws mid-stream must reject the archive rather than leave a half-written backup looking complete.',
  'IMP-605#src/domain/__tests__/universalPedigreeImporterResiduals.test.ts#1':
    'A keeper zips up what the registry sent them, which is often a zip of zips; the nested payload has to import as one table, and the photo beside it must never be counted as a second one.',
  'IMP-605#src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts#1':
    'The entry ceiling is the memory guard that stops a zip bomb before it inflates, so both the exact limit and one past it are pinned, plus a nested archive that unpacks past it is refused by the reader itself.',
  'IMP-605#src/engine/storage/__tests__/sqliteWasmStorageAdapterBranches.test.ts#1':
    'The adapter has to refuse a byte array that is not a database before handing it to SQLite, and its filters, transactions and reopen path are what a restore from a backup relies on.',
  'IMP-605#src/storage/__tests__/crashLoggerCorruptState.test.ts#1':
    'A crash log is read after things already went wrong, so the config, ring, heartbeat and emergency trace are exercised in their damaged shapes, which is exactly the state a support reader will find them in.',
  'IMP-605#src/storage/__tests__/crashLoggerPressure.test.ts#1':
    'The memory watchdog is the one part of the crash log that runs unattended every thirty seconds; a band change must speak, a repeat inside the cooldown must not, and the clearing line is what closes the episode in the log.',
  'IMP-605#src/storage/__tests__/localSyncChannelsFolderPush.test.ts#1':
    'Background offload must never open a permission prompt or write into a half-connected folder, so every decline reason is pinned alongside the successful archive write and the plain download fallback.',
  'IMP-605#src/storage/__tests__/localSyncChannelsResiduals.test.ts#1':
    'Dropping outbox work is only safe when a delta file already carried it, so the cap is asserted from both sides: keep everything unexported, trim only what a peer already has.',
  'IMP-605#src/utils/__tests__/canvasUtilsBranches.test.ts#1':
    'Every photo the keeper adds goes through these helpers, so the clamps, the no-canvas fallback, the decode failure and the released-canvas throw are all pairs the UI has to survive without losing the picture.',
  'IMP-605#src/utils/__tests__/useVirtualWindowBranches.test.ts#1':
    'The window is what decides which rows exist in the DOM; an empty or short list, a scroll past the end and a viewport resize must all compute a window rather than render nothing or everything.',
  'IMP-001#src/App.tsx#1':
    'Global dismissible/snoozable reminder banner alerts breeders when real edits are unbacked.',
  'IMP-001#src/components/ImportExportHubScreen.tsx#1':
    'Import/Export Hub exports must show live backup timestamps and record external exports immediately.',
  'IMP-001#src/components/settings-sync/BackupInstallShortcutsSection.tsx#1':
    'The backup warning and its one-click route into the hub are read on the backup panel, so the fast path is asserted where the button the owner presses actually lives.',
  'IMP-001#src/domain/backupStatus.ts#1':
    'Backup freshness evaluator and human-readable timestamp formatters must stay intact.',
  'IMP-001#src/domain/syncAndExports.ts#1':
    'Clean filenames (`pedigree-backup-YYYY-MM-DD.json`) and top-level `barnSummary` prevent messy exports.',
  'IMP-001#src/hooks/useWorkspaceStore.ts#1':
    'Store must track `lastBackupMeta` and expose `recordBackupExport`/`snoozeBackupReminder`.',
  'IMP-002#src/components/SpeciesDashboardScreen.tsx#1':
    'Species hub safety controls must offer 1-click timestamped safety backups before destructive wipes.',
  'IMP-002#src/domain/sampleData.ts#1':
    'Non-testing purge must isolate user records cleanly without deleting starter sample rows.',
  'IMP-002#src/domain/syncAndExports.ts#1':
    'Pre-removal species JSON exports require distinct timestamped filenames and reason metadata.',
  'IMP-002#src/hooks/workspaceStore/useSpeciesDataActions.ts#1':
    'Store must persist non-testing purges via batch operations and clear stale caches.',
  'IMP-003#src/components/HomeSpeciesScreen.tsx#1':
    'Home cards must consume `alerts.ts` directly rather than drifting inline logic.',
  'IMP-003#src/domain/alerts.ts#1':
    'Pure alert evaluation rules ensure group-clear signatures reappear only when new due tasks arrive.',
  'IMP-003#src/domain/models.ts#1':
    '`alerts.ts` uses `pluralizeSpeciesLabel` to format arriving-offspring labels cleanly.',
  'IMP-003#src/hooks/useWorkspaceStore.ts#1':
    'Store must persist ignored task IDs and cleared group signatures per species.',
  'IMP-004#src/domain/models.ts#1':
    'Delimiter-aware prefix helper handles hyphens/colons (`OR-Ruby`) and case-insensitive duplicate checks.',
  'IMP-004#src/hooks/useWorkspaceStore.ts#1':
    'Litter offspring auto-creation in `updateBreedingOutcome` must respect the species default prefix.',
  'IMP-005#src/components/HerdScreen.tsx#1':
    'Herd screen uses `SpeciesMigrationModal` and paginates large rosters at 50 rows per page.',
  'IMP-005#src/components/SpeciesDashboardScreen.tsx#1':
    'Species Hub exposes hub-level backup, migration, and safety-backed deletion controls.',
  'IMP-005#src/components/herd/herdSelectors.ts#1':
    'The virtual window is sliced by `sliceVisibleHerdAnimals`, so a 50-row page shows exactly the rows the scroller asked for.',
  'IMP-005#src/domain/speciesMigration.ts#1':
    'Cross-species migration preserves ancestor/descendant links and moves photos/logs/breedings/tasks cleanly.',
  'IMP-005#src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts#1':
    'The migration slice delegates to the tested `migrateAnimalsToSpecies` engine.',
  'IMP-006#src/domain/importers/herdBossNormalization.ts#1':
    'CSV `Archived` / `Active` flags must map cleanly to `Archived` instead of collapsing into `Retired` or `Active`.',
  'IMP-006#src/domain/models.ts#1':
    'Canonical Archived status and importer helpers must stay exported from `models.ts`.',
  'IMP-007#src/domain/pedigreeCalculator.ts#1':
    'Cycle guard prevents stack overflow if an imported pedigree has an ancestral loop.',
  'IMP-007#src/main.tsx#1':
    'Dev mode must unregister lingering service workers and clear caches instead of registering Workbox.',
  'IMP-007#src/storage/webSqliteEntityWrites.ts#1':
    'Single-transaction SQLite batch methods prevent O(N) disk/IDB flushes on bulk edits.',
  'IMP-007#vite.config.ts#1':
    'Workbox devOptions enabled=true inside preview iframes causes stale chunk/SW crash loops on mobile.',
  'IMP-008#.env.example#1':
    'Omitting `VITE_BASE_PATH` and `DISABLE_HMR` from `.env.example` prevents AI Studio from prompting for unconfigured env vars.',
  'IMP-008#.github/workflows/ci.yml#1':
    'CI must block merges if tests, improvement invariants, TypeScript, or builds break.',
  'IMP-008#.github/workflows/deploy-pages.yml#1':
    'GitHub Pages deployment strictly requires Bun and passes dynamic --base on CLI.',
  'IMP-008#package.json#1':
    'Standard npm scripts power local & CI verification.',
  'IMP-008#vite.config.ts#1':
    'Hardcoding `basePath = \\\\\'/\\\\\'`, `hmr: false`, and `watch: null` prevents AI Studio from prompting for `VITE_BASE_PATH` or `DISABLE_HMR`.',
  'IMP-008#vite.config.ts#2':
    'Relative PWA manifest fields ensure installability on both root (/) and GitHub Pages subpaths (/Pedigree/).',
  'IMP-009#src/domain/dataHealthCheck.ts#1':
    'Health scan & self-repair logic protects against orphaned pointers or malformed rows.',
  'IMP-009#src/domain/supportBundle.ts#1':
    'Diagnostic ZIP generator packages device info, crash logs, and DB health safely.',
  'IMP-009#src/main.tsx#1':
    'Root mount must remain wrapped in `CrashErrorBoundary` with global handlers active.',
  'IMP-010#src/domain/backupArchive.ts#1':
    'ZIP archive builder/parser handles combined data + real image directory trees.',
  'IMP-010#src/domain/syncOutbox.ts#1':
    'Field-level sync outbox prevents whole-record overwrites across peer devices.',
  'IMP-011#scripts/verify-improvements.ts#1':
    'CLI script verifies actual workspace source files against registry invariants.',
  'IMP-011#src/domain/improvementRegistry.ts#1':
    'Core registry and pure export/verification helpers must remain intact.',
  'IMP-012#src/App.tsx#1':
    'Render a non-blocking recovery UI if snapshot loading fails instead of trapping users on a loading skeleton.',
  'IMP-012#src/hooks/useWorkspaceStore.ts#1':
    'Startup must import normalizeRufusLevel, isolate secondary boot promises, and log corrective recovery actions.',
  'IMP-012#src/hooks/workspaceStore/useStorageStatus.ts#1':
    'Startup must keep settling independent storage reads together instead of failing the first paint on one of them.',
  'IMP-012#src/hooks/workspaceStore/useSyncOutbox.ts#1':
    'A failed outbox hydration is what leaves a device with records but no queued writes; the corrective-action log line is how that recovery is visible afterwards.',
  'IMP-012#src/storage/webSqliteAdapter.ts#1':
    'Malformed SQLite row JSON must auto-recover cleanly and record a diagnostic log entry.',
  'IMP-012#src/utils/googleCalendarClient.ts#1':
    'Calendar auth hooks must initialize cleanly offline without external Firebase dependencies before React mounts.',
  'IMP-013#src/components/external-importer/ImportReviewSection.tsx#1':
    'The review region is where the staged archive is read, so its progress bar is the accessible signal that parsing is alive.',
  'IMP-013#src/components/external-importer/ArchiveStagingSection.tsx#1':
    'Keeps parse error calculation pure and surfaces the accessible alert where the files are staged.',
  'IMP-013#src/domain/importers/registry.ts#1':
    'Registers the Universal Pedigree importer alongside HerdBoss.',
  'IMP-013#src/domain/importers/universalPedigreeImporter.ts#1':
    'Universal importer handles Evans HTML, multi-generation spreadsheets, nested JSON, and unsupported binary warnings.',
  'IMP-013#src/domain/pedigreeCalculator.ts#1':
    'Direct ancestor counting guards against circular ancestry loops.',
  'IMP-013#src/engine/codecs/archiveAndCsvUtils.ts#1':
    'Handles UTF-16LE/BE, Windows-1252, Excel serial dates, and calendar validation without crashing.',
  'IMP-014#src/App.tsx#1':
    'Root shell renders non-blocking import conflict banners with direct Locate Conflicted Animals action.',
  'IMP-014#src/components/AnimalEditorModal.tsx#1':
    'Single-animal editor must warn on same-sex duplicate tattoos and require explicit override typing.',
  'IMP-014#src/components/HerdScreen.tsx#1':
    'The screen still offers the conflicts-first sort and the setter that switches to it, so a conflicted herd stays reachable from the list controls.',
  'IMP-014#src/components/herd/AnimalProfileView.tsx#1':
    'The herd page still surfaces and compares duplicate-tattoo peers, now from the profile module that renders the animal page.',
  'IMP-014#src/components/herd/herdSelectors.ts#1':
    'The conflicts-first sort compares `getConflictSortPriority` before names, so the most conflicted animal leads without reordering ties.',
  'IMP-014#src/domain/animalConflicts.ts#1':
    'Core conflict detection, override confirmation, and summary logic must remain intact.',
  'IMP-014#src/domain/dataHealthCheck.ts#1':
    'Database health checks must report duplicate within-species tattoos and parent sex mismatches.',
  'IMP-014#src/hooks/useWorkspaceStore.ts#1':
    'Store must emit post-import conflict alerts and persist per-animal ignored conflict flags.',
  'IMP-015#src/App.tsx#1':
    'Root shell runs `useDeviceCapability()` and passes controller to Home and Settings.',
  'IMP-015#src/components/DeviceCapabilityCard.tsx#1':
    'Shared tier banner respects Home vs Settings tier-specific close/reopen rules.',
  'IMP-015#src/components/external-importer/ImportMappingSection.tsx#1':
    'The importer evaluates incoming record counts against the host device capability tier before the mapping step asks for more memory.',
  'IMP-015#src/components/HomeSpeciesScreen.tsx#1':
    'Home onboarding displays device capability card on startup.',
  'IMP-015#src/components/SettingsAndSyncScreen.tsx#1':
    'Settings exposes upper Device Capability section with persistent Tier 1–2 status and reopen control.',
  'IMP-015#src/domain/deviceCapability.ts#1':
    'Pure 5-tier classification, dismissal rules, and workload evaluator must remain intact.',
  'IMP-015#src/storage/deviceCapabilityDetector.ts#1':
    'Per-device hardware signal collector and localStorage dismissal hook isolate device state from portable backups.',
  'IMP-016#src/App.tsx#1':
    'Secondary routes in `App.tsx` must stay lazily loaded inside `RouteErrorBoundary` + `Suspense`.',
  'IMP-016#src/components/routes/index.tsx#1':
    'One total view map is what keeps every route lazily loaded after the split: a route with no entry cannot render, and the shell never imports a screen itself.',
  'IMP-016#src/utils/lazyRoute.tsx#1':
    'Named-export lazy wrapper, single chunk retry, and route error boundary prevent blank-screen crashes.',
  'IMP-017#src/components/AnimalPhotoGallery.tsx#1':
    'Photo gallery and lightbox fetch full-resolution images lazily while displaying thumbnails immediately.',
  'IMP-017#src/components/external-importer/useExternalImporterBindings.tsx#1':
    'The importer unpacks and parses staged archives asynchronously off-thread with request sequencing; the sequence ref lives where the parsing is started.',
  'IMP-017#src/hooks/useWorkspaceStore.ts#1':
    'Store loads lightweight snapshots, caches hydrated photos, hydrates rolling/export snapshots, and streams off-thread ZIP archives via OPFS /tmp.',
  'IMP-017#src/hooks/workspaceStore/useDiagnosticsMaintenance.ts#1':
    'The off-thread ZIP builder is reached through this slice now; keep the streaming export path wired or large backups fall back to blocking serialisation.',
  'IMP-017#src/hooks/workspaceStore/usePhotoCache.ts#1':
    'The bounded photo cache and its loaders now live in the barn-store photo slice; losing them there would silently disable on-demand full-resolution hydration.',
  'IMP-017#src/storage/archiveAndImport.worker.ts#1':
    'Dedicated module worker runs heavy ZIP builds/extractions and importer parsing off the UI thread.',
  'IMP-017#src/storage/offThreadWorkerClient.ts#1':
    'Worker client strips base64 images before cloning snapshots and falls back gracefully when `Worker` is unavailable.',
  'IMP-017#src/storage/photoHydration.ts#1':
    'Bounded LRU cache and batch hydration helpers keep full-res base64 strings out of steady-state RAM.',
  'IMP-017#src/storage/webSqliteAdapter.ts#1':
    'SQLite adapter supports thumbnail-only snapshot loads, on-demand photo reads, and non-destructive dehydrated writes.',
  'IMP-018#src/App.tsx#1':
    'App shell must mount WipedStorageRecoveryModal, Export Canary alerts, and 1-click Save to Vault on backup banners.',
  'IMP-018#src/components/ArchivedHerdsModal.tsx#1':
    'Archived Herds modal must support searching, downloading, deleting, and restoring offloaded Sold/Deceased bundles.',
  'IMP-018#src/components/UnifiedBackupVaultPanel.tsx#1':
    'Settings UI must unify OPFS vault backups and IndexedDB rolling snapshots in one clean recovery panel.',
  'IMP-018#src/components/WipedStorageRecoveryModal.tsx#1':
    'Blocking wiped-storage recovery dialog must offer latest OPFS restore, local file upload, and explicit two-step Start Fresh.',
  'IMP-018#src/domain/backupVault.ts#1':
    'Pure TypeScript OPFS vault envelopes, schema migration, canary verification, and pedigree-stub-safe archive bundling must remain intact.',
  'IMP-018#src/hooks/useWorkspaceStore.ts#1':
    'Barn store must orchestrate unified OPFS/IDB vault actions, archive offload/restore, idle canary checks, and wiped-storage recovery.',
  'IMP-018#src/hooks/workspaceStore/useIdleMaintenance.ts#1':
    'The idle backup and canary moved out of the store; the vault-orchestration guard follows the tokens to the module that now runs them.',
  'IMP-018#src/storage/opfsStorage.ts#1':
    'OPFS `/tmp`, `/backups`, `/archives` persistence, boot sweeps, QuotaExceededError retries, wiped detection, and IDB rescue dumps must stay wired.',
  'IMP-018#src/storage/webSqliteAdapter.ts#1':
    'SQLite adapter must pause sample seeding on wiped returning storage, create pre-upgrade snapshots, and update prior-use sentinels.',
  'IMP-019#public/boot/guard.js#1':
    'ES5 pre-flight guard, 3-in-60s crash-loop circuit breaker, and ?emergency_reset=true recovery hatch must remain intact.',
  'IMP-019#src/components/ImportExportHubScreen.tsx#1':
    'Heavy .ZIP exports must warn Tier 1/outdated browsers and offer Database-Only .JSON fallback without photo hydration.',
  'IMP-019#src/domain/deviceCapability.ts#1':
    'Pure TypeScript browser compatibility classifier and Tier 1/outdated ZIP caution gate must remain intact.',
  'IMP-019#src/storage/pwaUpdateManager.ts#1':
    'Manual Service Worker update gate and single-reload controllerchange handshake must remain intact.',
  'IMP-019#src/utils/es2018Shims.ts#1':
    'Zero-bloat ES2018 runtime shims prevent missing globalThis/allSettled/fromEntries crashes on 2018 browsers.',
  'IMP-019#src/utils/webFileActions.ts#1':
    'Clipboard fallback for restricted/older browser contexts must remain available.',
  'IMP-019#vite.config.ts#1':
    'Vite build must target ES2018 / Safari 12+ (2018+ browsers) with manual prompt SW activation.',
  'IMP-020#src/components/AnimalEditorModal.tsx#1':
    'Animal editor modal Save/Delete actions must prevent rapid double-tap duplicate animals.',
  'IMP-020#src/components/AsyncErrorToastHost.tsx#1':
    'Global non-blocking toast stack must render auto-dismissing minor notices, sticky error alerts, and severity-only Tap to Resume controls.',
  'IMP-020#src/components/HerdScreen.tsx#1':
    'Care log form and inline quick animal actions must prevent duplicate writes cleanly.',
  'IMP-020#src/components/SpeciesDashboardScreen.tsx#1':
    'Species hub chore/cage/show forms and silent per-row chore toggles must prevent rapid double-tap races.',
  'IMP-020#src/hooks/useWorkspaceStore.ts#1':
    'Store mutations must run sequentially without interleaving outbox/SQLite writes and surface storage errors without dropping typed form inputs.',
  'IMP-020#src/hooks/workspaceStore/useSnapshotReload.ts#1':
    'The freeze listener moved with the snapshot reload; the pause guard follows it so a later store trim cannot delete the background-pause path.',
  'IMP-020#src/storage/backgroundFreezeCoordinator.ts#1':
    'Single-source background freeze coordinator must manage cooperative pauses, auto-resume clean tasks, and hold severity tasks until acknowledged.',
  'IMP-020#src/storage/crashLogger.ts#1':
    'Uncaught rejections and QuotaExceeded writes must fall back to bounded sessionStorage emergency traces and emit deduplicated non-blocking error toasts.',
  'IMP-020#src/storage/localSyncChannels.ts#1':
    'Folder Sync must close IDB handles deterministically on abort, checkpoint progress on hide, and support foreground resume.',
  'IMP-020#src/utils/useAsyncSubmitLock.ts#1':
    'Synchronous ref-based double-submit locks must gate same-frame double taps and always unlock in finally.',
  'IMP-021#src/App.tsx#1':
    'Root shell tracks open dialogs via subscribeOpenDialogCount (superseding rAF MutationObserver in IMP-052) and guards O/I/S/H/D/R/B/P/? shortcuts cleanly.',
  'IMP-021#src/components/CarrierTraitCombobox.tsx#1':
    'Carrier trait combobox must expose aria-activedescendant and full keyboard navigation.',
  'IMP-021#src/components/external-importer/PlatformSpeciesSelector.tsx#1':
    'The default species combobox must support keyboard traversal and close on focus blur, so the selector owns the option refs and the active-descendant wiring.',
  'IMP-021#src/components/SearchableParentPicker.tsx#1':
    'Searchable parent picker must expose aria-activedescendant and full keyboard navigation.',
  'IMP-021#src/domain/syncAndExports/thermalCageCard.ts#1':
    'PDF snapshot DTO exports must include cleared and ancestral lineage carrier disclosures.',
  'IMP-021#src/utils/comboboxNav.ts#1':
    'Pure combobox index-stepping helper powers keyboard traversal across all custom listboxes.',
  'IMP-022#public/status.json#1':
    'Remote killswitch manifest must expose allowUpdates and revokedVersions lists.',
  'IMP-022#public/version.json#1':
    'Release version manifest must expose current appVersion, schemaVersion, and minDirectUpgradeSchema floor.',
  'IMP-022#src/components/pedigree/usePedigreeScreenBindings.tsx#1':
    'Interactive pedigree chart must lazy-expand Gen 4+ branches on demand without losing focus or keyboard access.',
  'IMP-022#src/domain/backupVault.ts#1':
    'Pre-upgrade safety backups must emit _schemaVersion-stamped envelopes and verify SHA-256 round-trip integrity.',
  'IMP-022#src/domain/pedigreeCalculator.ts#1':
    'Pure branch viewport helper keeps initial 4–6 gen DOM compact while preserving full-depth export slots.',
  'IMP-022#src/domain/upgradeGate.ts#1':
    'Pure pre-flight Upgrade Gate evaluates revoked builds, paused updates, Safe-Harbor schema floors, and schemaDelta>=2 backup gates.',
  'IMP-022#src/storage/pwaUpdateManager.ts#1':
    'PWA updater enforces persisted auto/notify/pinned policies and uncached Upgrade Gate checks before posting SKIP_WAITING.',
  'IMP-022#src/storage/storageProtection.ts#1':
    'Connectivity governor combines Manual App Offline Mode with a timed AbortController captive-portal probe.',
  'IMP-022#src/sw.ts#1':
    'Service worker navigation fallback must never intercept or precache uncached version.json / status.json manifests on root or subpaths.',
  'IMP-023#src/App.tsx#1':
    'Root shell renders non-blocking Clock Drift Nudge Banner when drift reaches threshold.',
  'IMP-023#src/components/ImportExportHubScreen.tsx#1':
    'Import/Export Hub must require Pre-Restore Inspector confirmation and expose opt-in backup/sync encryption.',
  'IMP-023#src/domain/archiveInspector.ts#1':
    'Dry-run pre-restore inspector summarizes species, conflicts, and replace/merge impact before DB writes.',
  'IMP-023#src/domain/calendarExport.ts#1':
    'Deterministic [a-v0-9] Google Calendar IDs prevent duplicate calendar events on retry/sync.',
  'IMP-023#src/domain/encryptedExport.ts#1':
    'Pure encrypted envelope framing and ZIP wrapper/extractor must remain intact.',
  'IMP-023#src/domain/photoMaintenance.ts#1':
    'Pure photo storage footprint analyzer, orphan cleaner, and thumbnail compactor must stay DOM-free.',
  'IMP-023#src/domain/syncOutbox.ts#1':
    'Monotonic record_rev ensures newer same-entity edits win even when a device clock rewinds.',
  'IMP-023#src/storage/passphraseCrypto.ts#1':
    'Client-side PBKDF2-SHA256 + AES-256-GCM encryption runs strictly with memory-only passphrases.',
  'IMP-023#src/storage/storageProtection.ts#1':
    'Server Date skew capture compensates timestamps and flags drift >= 5 minutes cleanly.',
  'IMP-023#src/utils/googleCalendarClient.ts#1':
    'Google Calendar push must update existing events via PUT when deterministic ID returns HTTP 409.',
  'IMP-024#src/App.tsx#1':
    'Root shell tracks session-scoped Home withdrawal dismissal and Herd filter navigation.',
  'IMP-024#src/components/AnimalEditorModal.tsx#1':
    'AnimalEditorModal must require soft confirmation before saving Sold or Flagged-for-Cull stock under active withdrawal.',
  'IMP-024#src/components/HerdScreen.tsx#1':
    'HerdScreen must display active withdrawal countdowns, filter tab, sort, and profile alert banner.',
  'IMP-024#src/components/HomeSpeciesScreen.tsx#1':
    'Home species cards must surface closable session-scoped withdrawal safety alerts.',
  'IMP-024#src/components/SpeciesDashboardScreen.tsx#1':
    'Show entry form must warn when selected animals have medication withdrawals overlapping eventDateIso.',
  'IMP-024#src/components/herd/herdSelectors.ts#1':
    '`withdrawal_soonest` sorts on the map built by `buildWithdrawalByAnimalMap`, so countdown order cannot drift from the banner that shows it.',
  'IMP-024#src/domain/alerts.ts#1':
    'Pure withdrawal countdown evaluator and safety conflict helpers must remain intact and DOM-free.',
  'IMP-025#src/components/AnimalPhotoGallery.tsx#1':
    'Photo gallery must avoid rendering broken <img src=""> tags for metadata-only synced photo placeholders.',
  'IMP-025#src/domain/backupArchive.ts#1':
    'Photos-Only ZIP merge must hydrate blobs onto metadata-only photo placeholders without overwriting newer metadata.',
  'IMP-025#src/domain/speciesMigration.ts#1':
    'Cross-species migration must advance `_rev` counters on every migrated or created record.',
  'IMP-025#src/domain/syncAndExports.ts#1':
    'Barn snapshot merges must rehydrate blobs onto metadata-only photos without losing existing local blobs.',
  'IMP-025#src/domain/syncOutbox.ts#1':
    'Sync outbox must strip binary blobs on photo creates and support snapshot diffing for bulk migrations.',
  'IMP-025#src/hooks/useWorkspaceStore.ts#1':
    'Store must clear sync/backup-reminder state on resets/replaces and enqueue metadata-only photo & migration outbox ops.',
  'IMP-025#src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts#1':
    'Migration must emit its snapshot-level outbox delta through `diffSnapshotsToSyncOperations`.',
  'IMP-026#src/components/hub/useHubBackupActions.ts#1':
    'The four archive and backup export handlers keep `archiveExportLock.runLocked` around them, so a double-tap cannot start two exports, and the pause they record uses the skew-adjusted clock.',
  'IMP-026#src/components/hub/useHubImportActions.ts#1':
    '`getAdjustedNowMs` stays the source of the paused-at timestamp, so a device whose clock drifted still records the pause against the server-adjusted time.',
  'IMP-026#src/domain/upgradeGate.ts#1':
    'Upgrade-gate HTTP Date skew calculation must default to clock-skew-aware nowEpochMs().',
  'IMP-026#src/storage/pwaUpdateManager.ts#1':
    'Version/status manifest checks must propagate HTTP Date skew and record adjusted timestamps.',
  'IMP-027#src/components/HerdScreen.tsx#1':
    'Herd roster list must virtualize rows via useVirtualWindow with HERD_PAGE_SIZE pre-layout fallback.',
  'IMP-027#src/components/ReportsScreen.tsx#1':
    'Reports table must virtualize displayed rows while exporting full filtered sets to CSV and Print.',
  'IMP-027#src/components/pedigree/usePedigreeScreenBindings.tsx#1':
    'Pedigree screen must scope initial tree to Gen 0–3 and hydrate Gen 4+ on branch expand or print.',
  'IMP-027#src/domain/pedigreeCalculator.ts#1':
    'Branch summaries must surface externally detected Gen 4+ ancestors before full depth is loaded in RAM.',
  'IMP-027#src/hooks/useWorkspaceStore.ts#1':
    'Barn store must cache lazily fetched SQLite/OPFS pedigree ancestors in a bounded LRU map.',
  'IMP-027#src/storage/webSqliteAdapter.ts#1':
    'SQLite adapter must provide cycle-safe bounded BFS pedigree queries and lightweight branch-existence probes.',
  'IMP-027#src/utils/useVirtualWindow.ts#1':
    'Zero-dependency ES2018 scroll virtualizer must remain intact with guarded ResizeObserver cleanup.',
  'IMP-028#src/components/AnimalEditorModal.tsx#1':
    'Animal editor must display live cage occupancy feedback and soft confirmation before saving an over-capacity assignment.',
  'IMP-028#src/components/HomeSpeciesScreen.tsx#1':
    'Home species cards must surface an actionable alert when any species cage exceeds capacity.',
  'IMP-028#src/components/SpeciesDashboardScreen.tsx#1':
    'Cages & Pens cards must show occupancy ratios, quick occupant assignment/unassignment, inline edit, and over-capacity alerts.',
  'IMP-028#src/domain/alerts.ts#1':
    'Pure occupancy counting and capacity warning evaluation must remain in pure TS core with species isolation.',
  'IMP-028#src/domain/binderSections.ts#1':
    'Printable Binder cage table must show occupancy/capacity ratios and over-capacity markers.',
  'IMP-028#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose queued FIFO assignAnimalToCage mutation updating _rev and syncOutbox.',
  'IMP-029#src/components/SpeciesEditorModal.tsx#1':
    'Species Editor must allow configuring optional per-breed gestation, weaning, rebreed, maturity, and milestone day overrides.',
  'IMP-029#src/components/SpeciesHubBlocks.tsx#1':
    'Species Hub task list must support one-click Palpation & Birth Check checkoffs and inline post-birth chore shifting on active pairings.',
  'IMP-029#src/domain/models.ts#1':
    'SpeciesProfile must carry optional BreedScheduleOverride entries normalized deterministically in pure TypeScript.',
  'IMP-029#src/domain/taskMaster.ts#1':
    'Breed override resolution, AFTER_BIRTH task date recalculation, and Missed breeding task cleanup helpers must remain pure and reusable.',
  'IMP-029#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose queued FIFO mutations for post-birth task recalculation and one-click breeding task outcome checkoffs with cleanup.',
  'IMP-029#src/storage/webSqliteSchema.ts#1':
    'SQLite schema and migrations must persist species breedOverrides across reloads.',
  'IMP-030#src/App.tsx#1':
    'Root shell must route, lazy-load, and link banners/shortcuts cleanly to ImportExportHubScreen.',
  'IMP-030#src/components/ImportExportHubScreen.tsx#1':
    'Hub screen must organize System Backup, Native & External Imports, and Exporters cleanly.',
  'IMP-030#src/components/SettingsAndSyncScreen.tsx#1':
    'Settings must link cleanly into all sections of the Import/Export Hub without duplicating forms.',
  'IMP-030#src/components/hub/HubBackupPanel.tsx#1':
    'Section 01 keeps mounting `UnifiedBackupVaultPanel`, so the vault card and its restore actions stay one surface with the backup card above it.',
  'IMP-030#src/components/hub/HubImportsPanel.tsx#1':
    'Section 02 keeps mounting `ExternalImporterPanel`, so the native and external import entry points stay on the hub instead of drifting onto another screen.',
  'IMP-030#src/domain/exporters/exporterTypes.ts#1':
    'Pure TypeScript exporter interface contracts must remain DOM-free for cross-platform reuse.',
  'IMP-030#src/domain/exporters/registry.ts#1':
    'Non-native exporter catalog must keep built-in formats and extensible registry hooks intact.',
  'IMP-030#src/hooks/workspaceStore/workspaceRoutes.ts#1':
    'The route union moved to a leaf module; the import/export route token must travel with it so the hub stays reachable.',
  'IMP-031#src/components/external-importer/ArchiveStagingSection.tsx#1':
    'The staging tray is where the starter template download belongs, beside the files it is meant to fix.',
  'IMP-031#src/components/external-importer/ImportMappingSection.tsx#1':
    'The mapping section carries the interactive column mapper and the unresolved parent-link warnings it produces.',
  'IMP-031#src/domain/importers/csvColumnMapper.ts#1':
    'Pure TS column mapper must resolve aliases, sample cells, and user overrides cleanly.',
  'IMP-031#src/domain/importers/csvStarterTemplate.ts#1':
    'Pure TS starter CSV template generator must remain DOM-free with standard pedigree headers.',
  'IMP-031#src/domain/importers/universalPedigreeImporter.ts#1':
    'Universal importer must perform two-pass parent resolution and surface column mapping & unresolved Sire/Dam links.',
  'IMP-032#src/domain/backupArchive.ts#1':
    'Streaming fflate Zip/ZipPassThrough/ZipDeflate builders decode and flush one entry at a time incrementally.',
  'IMP-032#src/domain/syncAndExports.ts#1':
    'Pure TypeScript backup JSON chunk generator prevents allocating monolithic strings for photo-heavy backups.',
  'IMP-032#src/storage/offThreadWorkerClient.ts#1':
    'Off-thread worker bridge streams ZIP chunks straight to OPFS /tmp and falls back gracefully without Worker or OPFS.',
  'IMP-032#src/storage/opfsTempStream.ts#1':
    'Worker-safe OPFS /tmp chunk streamer must remain free of React/DOM imports and close writables in try/finally.',
  'IMP-032#src/utils/webFileActions.ts#1':
    'All printable, shareable, and streamed browser exports stage via OPFS /tmp when supported and clean up deterministically.',
  'IMP-033#src/App.tsx#1':
    'Root shell must lazy-load DevelopmentScreen inside Suspense + DevelopmentErrorBoundary.',
  'IMP-033#src/components/DevelopmentErrorBoundary.tsx#1':
    'Developer & Troubleshooting screen must stay isolated in a dedicated Error Boundary so faulty diagnostics cannot crash herd/breeding views.',
  'IMP-033#src/components/DevelopmentScreen.tsx#1':
    'The Development screen must include a permanent non-closeable Tier/Memory Hierarchy block and multi-step armed safeguards for destructive actions.',
  'IMP-033#src/components/SettingsAndSyncScreen.tsx#1':
    'Settings must link cleanly to The Development while keeping routine barn preferences and original DeviceCapabilityCard intact.',
  'IMP-033#src/components/development/CapabilityMatrix.tsx#1':
    'The permanent tier matrix keeps its data attribute and comparison table in its own module, so the reference cannot be dropped from the console while the shell still compiles.',
  'IMP-033#src/components/routes/development.tsx#1':
    'The developer console still mounts inside its own error boundary and Suspense, so a diagnostics failure keeps its exit paths instead of blanking the shell.',
  'IMP-033#src/domain/developmentGuardrails.ts#1':
    'Pure TS developer guardrails module must stay DOM-free and enforce quota evaluations, strict input validation/sanitization, and confirmation phrases.',
  'IMP-033#src/storage/storageProtection.ts#1':
    'Browser storage adapter must execute OPFS + IndexedDB quota pre-flight checks and log low-headroom diagnostics.',
  'IMP-034#src/App.tsx#1':
    'Root shell must lazy-load BenchScreen under route === bench with keyboard shortcut K.',
  'IMP-034#src/components/BenchScreen.tsx#1':
    'Barn Bench screen must guard async commits against double-taps, check cage capacity on moves, and auto-advance cleanly.',
  'IMP-034#src/components/routes/bench.tsx#1':
    'Bench stays a lazily loaded route of its own; a bench screen pulled into the shell would put the fastest-entry tool back in the boot bundle.',
  'IMP-034#src/domain/bench.ts#1':
    'Pure TS Barn Bench queue builder, commit planner, and auto-advance selector must remain DOM-free and species-isolated.',
  'IMP-034#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose the bench route and queued atomic commitBenchEntry action with outbox sync ops.',
  'IMP-034#src/hooks/workspaceStore/useCareLogActions.ts#1':
    'The Barn Bench commit plan is built beside the care-log write it feeds; this token proves the queue still goes through the shared planner.',
  'IMP-034#src/hooks/workspaceStore/workspaceRoutes.ts#1':
    'The bench route moved to a leaf module; the token must stay in the union or the bench screen cannot be reached.',
  'IMP-034#src/storage/webSqliteEntityWrites.ts#1':
    'Transactional batch CareLog persistence prevents multi-flush overhead when logging combined bench entries.',
  'IMP-035#src/components/HerdScreen.tsx#1':
    'HerdScreen multi-select bulk bar must launch batch print previews and clean up hydrated photos on close.',
  'IMP-035#src/components/herd/HerdBatchPrintPreview.tsx#1':
    'The batch print button opens this module: it must keep calling the shared batch-print builder, or the preview and the downloaded sheet come from two different renderers.',
  'IMP-035#src/components/herd/HerdBulkActionBar.tsx#1':
    'The bulk bar still offers the multi-select Batch Print entry point and calls the same openBatchPrintPreview handler.',
  'IMP-035#src/domain/batchPrint.ts#1':
    'Pure TS batch print engine must remain DOM-free and support cage cards, 4-up mini sheets, 4x6 photo cards, and stacked pedigrees.',
  'IMP-035#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose bounded on-demand batch photo hydration without retaining full-res images in reactive snapshot RAM.',
  'IMP-036#src/components/FacilityPenBoard.tsx#1':
    'Visual Hutch-Row & Pasture Board must display grouped pens, feedlot controls, maintenance checkoffs, and QR cage card printing.',
  'IMP-036#src/components/SpeciesDashboardScreen.tsx#1':
    'Species dashboard Cages & Pens block must mount FacilityPenBoard alongside compact list view, full-screen board modal, and QR card print preview.',
  'IMP-036#src/domain/batchPrint.ts#1':
    '8-up batch cage cards must support scannable QR profile codes via includeQrCodes.',
  'IMP-036#src/domain/facilityBoard.ts#1':
    'Pure TS facility board grouping, feedlot rollups, and UTC calendar maintenance evaluators must remain DOM-free.',
  'IMP-036#src/domain/qrCode.ts#1':
    'Pure TS offline QR encoder, vector SVG renderer, and deep-link helpers must remain zero-DOM and self-contained.',
  'IMP-036#src/domain/syncAndExports/thermalCageCard.ts#1':
    'One thermal cage card renderer only: the herd screen, the dashboard preview and the printed sheet all read this module, so a second copy is the drift this pin catches.',
  'IMP-036#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'The scanned animal and cage ids are resolved once, at startup, from the QR deep link; the slice owns that branch now, so the token moved with it.',
  'IMP-036#src/storage/webSqliteSchema.ts#1':
    'SQLite cages table and idempotent migrations must persist housing type, feedlot inventory, and maintenance schedule columns.',
  'IMP-037#src/components/PairingComparisonMatrix.tsx#1':
    'Breeding Lab comparison matrix UI must render anchor/candidate selectors, sort/filter controls, coat genetics notice, and Load in Logger wiring.',
  'IMP-037#src/domain/pairingMatrix.ts#1':
    'Pure TS multi-candidate comparison matrix must share one species COI evaluator, run carrier lineage + Punnett simulations, and remain zero-DOM.',
  'IMP-038#src/components/ColoredGenotypeDisplay.tsx#1':
    'Reusable provenance renderer must style Sire, Dam, Offspring, Manual, and Unverified alleles with accessible labels and legend.',
  'IMP-038#src/components/HerdScreen.tsx#1':
    'HerdScreen Genetics & Allele Inference card must display color-coded allele provenance and uncommitted inference previews.',
  'IMP-038#src/components/pedigree/usePedigreeScreenBindings.tsx#1':
    'PedigreeScreen must wire Dim Unique convergence spotlighting, ARBA registration flags, and color-coded node alleles.',
  'IMP-038#src/domain/geneticsEngine.ts#1':
    'Pure TS allele provenance classifier must support Mendelian elimination, offspring inference, X-linked loci, and custom species isolation without DOM dependencies.',
  'IMP-038#src/domain/pedigreeAnalysis.ts#1':
    'Pure TS pedigree convergence and ARBA registration evaluator must scope ARBA rules to Rabbit/Cavy Gen 0–3 nodes and remain zero-DOM.',
  'IMP-039#src/domain/models.ts#1':
    'BarnSettings must persist optional breederLogoDataUrl and models.ts must expose pure ARBA lbs.oz dot notation formatters.',
  'IMP-039#src/domain/pdfExporter.ts#1':
    'Pure TS offline PDF 1.4 generator must emit valid PDF binaries with JPEG XObjects and zero DOM dependencies.',
  'IMP-039#src/domain/syncAndExports.ts#1':
    'generateEvansPedigreeHtml must support Landscape/Portrait @page sizing, ARBA lbs.oz dot weights, and header logo rendering.',
  'IMP-040#src/domain/exporters/registry.ts#1':
    'Exporters registry must expose Shareable Pedigree Card (.HTML) alongside 8-gen Evans .HTM.',
  'IMP-040#src/domain/models.ts#1':
    'models.ts must separate 3–6G startup defaults from on-demand 3–8G PedigreeGenerationDepth.',
  'IMP-040#src/domain/pedigreePrintStyles.ts#1':
    'Pure TS print preset engine must define color, border, and layout presets locked to #FFFFFF paper.',
  'IMP-040#src/domain/shareablePedigreeCard.ts#1':
    'Pure TS shareable HTML pedigree card generator must render zero-DOM self-contained cards with collapsible Gen 4–8 ancestry.',
  'IMP-040#src/storage/webSqliteAdapter.ts#1':
    'SQLite neighborhood loader must fetch up to 8 generations with expanded ancestor node cap (512).',
  'IMP-041#src/components/HerdScreen.tsx#1':
    'HerdScreen profile must display GC progress bar, show history, E-Leg vault lightbox, and forward shows/careLogs to formal prints.',
  'IMP-041#src/components/SpeciesDashboardScreen.tsx#1':
    'Species Hub must expose the accessible Show & Results Editor Modal, multi-award toggles, E-Leg photo vault uploader, and lightbox viewer.',
  'IMP-041#src/components/pedigree/usePedigreeScreenBindings.tsx#1':
    'PedigreeScreen must surface show honors and forward shows/careLogs to all pedigree exports.',
  'IMP-041#src/domain/binderSections.ts#1':
    'Binder must include structured show placements, judge notes, E-Leg cert numbers, and E-Leg photo thumbnails.',
  'IMP-041#src/domain/models.ts#1':
    'Canonical show award codes, E-Leg attachment types, and ShowEvent.results schema must stay intact.',
  'IMP-041#src/domain/pdfExporter.ts#1':
    'Offline PDF 1.4 pedigrees must render show legs/GC status, awards, points, and ancestor honors.',
  'IMP-041#src/domain/reportGenerators/reports/stockReports.ts#1':
    'Male/Female reports must aggregate show wins, points, combined legs, and Grand Champion progress automatically.',
  'IMP-041#src/domain/shareablePedigreeCard.ts#1':
    'Shareable pedigree cards must badge show legs, GC eligibility, awards, and points.',
  'IMP-041#src/domain/showResults.ts#1':
    'Pure TS show results normalization, XSS-safe E-Leg attachment sanitization, leg delta reconciliation, and GC progress calculation must remain zero-DOM.',
  'IMP-041#src/domain/syncAndExports.ts#1':
    'Evans .HTM pedigrees and JSON backups must carry structured ShowEvent.results and display show honors.',
  'IMP-041#src/hooks/useWorkspaceStore.ts#1':
    'Store show save/delete mutations must normalize results and reconcile Animal.legsCount deltas atomically.',
  'IMP-041#src/storage/webSqliteEntityWrites.ts#1':
    'SQLite shows table and idempotent schema migration must persist and normalize results_json.',
  'IMP-041#src/storage/webSqliteSchema.ts#1':
    "The `results_json` column is part of the shipped schema, so the invariant now names it in `src/storage/webSqliteSchema.ts` where the column list and the ALTER pass live; the adapter half of the same promise keeps `normalizeShowResults`.",
  'IMP-042#src/components/CoatExplorerSandbox.tsx#1':
    'Breeding Lab Coat Explorer Sandbox UI must remain strictly ephemeral (no persistence writes) with What-If Single & Cross modes and ColorGeneticsNotice.',
  'IMP-042#src/domain/geneticsEngine.ts#1':
    'Pure TS Coat Explorer Sandbox evaluator and hypothetical animal shell builder must remain zero-DOM and custom-species isolated.',
  'IMP-043#src/components/GrowthAndSurvivalLab.tsx#1':
    'GrowthAndSurvivalLab UI must expose Comparative Rate of Gain charts with goal/cohort overlays and Litter Survival & Parent Curves.',
  'IMP-043#src/domain/growthAnalytics.ts#1':
    'Pure TS growth, seasonal litter survival, cohort benchmark, and comparative ADG engine must stay zero-DOM.',
  'IMP-043#src/domain/models.ts#1':
    'Target weight curve points and litter weight-gain milestone types/normalizers must remain intact on SpeciesProfile and BreedingRecord.',
  'IMP-043#src/domain/reportGenerators.ts#1':
    'Reports catalog and generator must expose Litter Survival & Parent Performance Report.',
  'IMP-043#src/hooks/useWorkspaceStore.ts#1':
    'Store must persist species target weight curves, litter milestones, and launch preselected multi-animal growth comparisons.',
  'IMP-043#src/storage/webSqliteSchema.ts#1':
    'SQLite schema and idempotent migrations must persist species target curves and breeding litter milestones.',
  'IMP-044#src/components/feed-ledger/useFeedLedgerBindings.tsx#1':
    'FeedLedgerScreen must provide purchase/OCR scanning, intake allocations, lot traceability, and offline manufacturer contacts.',
  'IMP-044#src/components/routes/feed.tsx#1':
    'Feed stays a lazily loaded route of its own, so the OCR and tag-lot tools leave the boot bundle and the route is still reachable by shortcut F.',
  'IMP-044#src/domain/feedInventory.ts#1':
    'Pure TS lot OCR parser, lot-gated biosecurity purge transform, lot traceability, and CSV exporter must stay zero-DOM.',
  'IMP-044#src/domain/feedManufacturerDirectory.ts#1':
    'Bundled offline manufacturer emergency & recall directory must stay accessible with zero network.',
  'IMP-044#src/domain/models.ts#1':
    'FeedBatch, FeedAllocation, and 30/60/90/0 biosecurity purge window options must remain intact in core models.',
  'IMP-044#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose species-isolated feed ledger mutations, cage stock sync, and idle biosecurity auto-purge.',
  'IMP-044#src/storage/feedTagOcr.ts#1':
    'Feed tag OCR must decode and analyze full-resolution images BEFORE compact image compression.',
  'IMP-044#src/storage/webSqliteEntityWrites.ts#1':
    'SQLite persistence schema and adapter methods must store and hydrate feed batches and intake allocations.',
  'IMP-045#src/components/external-importer/useExternalImporterBindings.tsx#1':
    'The importer must accept staged OCR PlatformImportPreview drafts for full conflict resolution and WebP photo optimization, so the draft prop and its clear callback stay in the bindings that resolve the preview.',
  'IMP-045#src/components/PedigreeOcrScannerPanel.tsx#1':
    'Scanner UI must offer camera/photo/PDF capture, editable 15-slot 3-generation review, and staging into Import Review Queue.',
  'IMP-045#src/components/hub/HubImportsPanel.tsx#1':
    '`<PedigreeOcrScannerPanel>` stays mounted beside the external importer, so a scanned pedigree page still lands in the staged preview that feeds the import.',
  'IMP-045#src/domain/importers/pdfScanExtractor.ts#1':
    'Pure TS offline PDF vector text (`BT...ET`) and embedded `/DCTDecode` JPEG extractor must remain zero-DOM.',
  'IMP-045#src/domain/importers/pedigreeOcrParser.ts#1':
    'Pure TS 2D tree/line pedigree parser and Import Review Queue preview bridge must stay zero-DOM and deterministic.',
  'IMP-045#src/storage/pedigreeOcrScanner.ts#1':
    'Browser OCR runner must lazy-load Tesseract worker with bounded timeout, native TextDetector precheck, and soft offline manual fallback.',
  'IMP-046#src/components/EconomicsLedgerScreen.tsx#1':
    'EconomicsLedgerScreen must provide general ledger + receipt photos, meat/pelt yields, and 4-H/FFA project record books.',
  'IMP-046#src/components/routes/economics.tsx#1':
    'The economics ledger stays a lazily loaded route of its own, so receipts and yield maths are fetched only when the ledger is opened.',
  'IMP-046#src/domain/economicsLedger.ts#1':
    'Pure TS economics margins, yield analytics, CSV exporters, and printable youth completion report builder must remain zero-DOM.',
  'IMP-046#src/domain/models.ts#1':
    'LedgerEntry, ProcessingLog, and YouthProjectBook domain models and normalizers must remain intact.',
  'IMP-046#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose species-isolated economics, processing, and 4-H/FFA project mutations with delta outbox sync.',
  'IMP-046#src/storage/webSqliteEntityWrites.ts#1':
    'SQLite persistence schema v4 and adapter CRUD methods must store and hydrate ledger entries, processing logs, and youth project books.',
  'IMP-047#AGENTS.md#1':
    'Workspace agent rules must lock the PWA against non-React rewrites.',
  'IMP-047#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt#1':
    'Android PrintBridge must render self-contained HTML in a hardened offscreen WebView with landscape/portrait PrintAttributes.',
  'IMP-047#src/domain/archiveInspector.ts#1':
    'Pre-restore dry-run inspection must count v3/v4 feed, ledger, processing, and youth records.',
  'IMP-047#src/domain/exporters/registry.ts#1':
    'HerdBoss Transfer Tables (.ZIP) and Breed Registry & Show Worksheets (.CSV) must stay active ready exporters.',
  'IMP-047#src/domain/speciesMigration.ts#1':
    'Cross-species migrations must move linked feedBatches and feedAllocations.',
  'IMP-047#src/features/document-export/printStagePresenters.ts#1':
    'The print-stage presenters must keep extracting @media print rules and reporting the document orientation that native print consumes.',
  'IMP-047#src/utils/webFileActions.ts#1':
    'Share .HTM capability must stay detectable from the host, so a native wrapper can offer Share even when navigator.share is absent.',
  'IMP-048#AGENTS.md#1':
    'AGENTS.md must explicitly define the hybrid wrapper boundary and forbid Kotlin rewrites during bootability recovery.',
  'IMP-048#ARCHITECTURE.md#1':
    'ARCHITECTURE.md must define the thin Kotlin WebView shell vs mandatory React PWA architecture.',
  'IMP-048#README.md#1':
    'Root README must immediately clarify that the web app stays React + Vite + TypeScript and android-wrapper/ is only a thin container.',
  'IMP-048#android-wrapper/README.md#1':
    'android-wrapper/ must explicitly warn readers that it is only a thin WebView container.',
  'IMP-048#android-wrapper/app/build.gradle.kts#1':
    'Android Gradle config must mark itself as a thin WebView shell packaging the React PWA.',
  'IMP-048#index.html#1':
    'HTML entry point must carry an explicit guard comment against converting the PWA into Kotlin.',
  'IMP-048#metadata.json#1':
    'AI Studio metadata.json must state that the web app is a React + Vite + TypeScript PWA.',
  'IMP-048#package.json#1':
    'package.json description must identify the React + Vite + TypeScript PWA stack and thin hybrid wrapper.',
  'IMP-049#src/components/ClientCrmScreen.tsx#1':
    'ClientCrmScreen must render reminders, reservation/deposit tracking, ranked waitlist matching, client directory, and printable sales agreements.',
  'IMP-049#src/components/client-crm/WaitlistTab.tsx#1':
    'The ranked waitlist and its stock matching moved verbatim into the Client CRM waitlist panel; promote-to-hold still opens the reservation editor with the chosen match, so the CRM still matches unreserved stock in one click.',

  'IMP-049#src/components/routes/crm.tsx#1':
    'The CRM stays a lazily loaded route of its own, so buyer, waitlist and reservation code is not part of what every species load pays for.',
  'IMP-049#src/domain/clientCrm.ts#1':
    'Pure TS CRM financial evaluation, automated follow-up reminders, waitlist matching, CSV export, and printable Sales Agreement generator must stay zero-DOM.',
  'IMP-049#src/domain/models.ts#1':
    'ClientContact, WaitlistEntry, and AnimalReservation domain models and normalizers must remain intact.',
  'IMP-049#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose species-isolated CRM mutations, atomic sale completion, and reminder task creation with delta outbox sync.',
  'IMP-049#src/storage/webSqliteEntityWrites.ts#1':
    'SQLite schema v5 and adapter CRUD methods must store and hydrate CRM contacts, waitlist entries, and reservations.',
  'IMP-050#src/components/BreedingScreen.tsx#1':
    'BreedingScreen must expose Breeding Certificate preview controls.',
  'IMP-050#src/components/HerdScreen.tsx#1':
    'HerdScreen must still provide the Pet-Sale Birth Certificate preview and import the WoolHarvestPanel that IMP-050 added.',
  'IMP-050#src/components/SpeciesDashboardScreen.tsx#1':
    'SpeciesDashboardScreen must expose Show Entry Form and Remark Cards print/email previews directly from ShowEvents.',
  'IMP-050#src/components/WoolHarvestPanel.tsx#1':
    'WoolHarvestPanel must provide lazy-loaded Wool / Fiber logging and IAGARB 100-pt judging scorecards.',
  'IMP-050#src/components/herd/AnimalProfileView.tsx#1':
    'The herd page still mounts WoolHarvestPanel and wires onSaveWoolHarvest, now from the profile module the screen composes.',
  'IMP-050#src/domain/alternativeCertificates.ts#1':
    'Pure TS Pet-Sale Birth Certificate (no breeder contact/pricing) and Breeding Certificate generators must remain zero-DOM and XSS-safe.',
  'IMP-050#src/domain/models.ts#1':
    'WoolHarvest and IagarbScorecard domain models and normalizers must remain intact.',
  'IMP-050#src/domain/pedigreePrintStyles.ts#1':
    'Family Portrait and IAGARB German Angora pedigree presets must stay registered.',
  'IMP-050#src/domain/showDocuments.ts#1':
    'Pure TS ARBA Show Entry Form, emailable plain-text/mailto dispatchers, and 4-up/1-up Remark Card generators must remain zero-DOM.',
  'IMP-050#src/domain/woolFiber.ts#1':
    'Pure TS IAGARB 100-point rubric, 325g/90-day performance yield normalization, and harvest summary calculators must stay zero-DOM.',
  'IMP-050#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose species-isolated wool harvest mutations with delta outbox sync.',
  'IMP-050#src/storage/webSqliteEntityWrites.ts#1':
    'SQLite schema v6 must store and hydrate wool_harvests cleanly.',
  'IMP-051#src/components/FounderAndHeritabilityPanel.tsx#1':
    'FounderAndHeritabilityPanel must render subject founder balance, herd bottleneck ledger, and cohort h² SVG trends.',
  'IMP-051#src/components/SchedulerGantt.tsx#1':
    'SchedulerGantt must render interactive drag/resize Gantt lanes, smart escalations, and LAN P2P sync controls.',
  'IMP-051#src/components/SpeciesHubBlocks.tsx#1':
    'SpeciesDashboardScreen must expose List/Gantt chore view switching and mount lazy-loaded SchedulerGantt.',
  'IMP-051#src/components/pedigree/PedigreeFounderAnalytics.tsx#1':
    'PedigreeScreen must lazy-mount FounderAndHeritabilityPanel in pedigree mode.',
  'IMP-051#src/domain/p2pSyncProtocol.ts#1':
    'Pure TS LAN P2P CP-LAN1 signaling codec, wire delta framing, and reconciliation summary helpers must remain intact.',
  'IMP-051#src/domain/pedigreeAnalytics.ts#1':
    'Pure TS founder contribution, effective founders fe, founder-loss ledger, and heritability h² calculators must remain zero-DOM.',
  'IMP-051#src/domain/scheduler.ts#1':
    'Pure TS Gantt timeline builder, UTC span shift/resize helpers, and critical-task escalation engine must remain zero-DOM.',
  'IMP-051#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose serialized mutations for Gantt rescheduling, smart priority escalation, and P2P outbox reconciliation.',
  'IMP-051#src/storage/p2pLanChannel.ts#1':
    'Zero-server WebRTC DataChannel (iceServers: []) and Sync Folder reconciliation bridge must remain wired.',
  'IMP-051#src/storage/webSqliteSchema.ts#1':
    'SQLite barn_tasks table must persist and hydrate startDateIso across reloads.',
  'IMP-052#.env.example#1':
    'Keep .env.example present with zero secret placeholders to satisfy IMP-008.',
  'IMP-052#.github/workflows/build-android-apk.yml#1':
    'Android APK CI must force NODE_ENV=production so jsx-dev-runtime never ships in APK assets.',
  'IMP-052#index.html#1':
    'Brand faces ship from public/fonts and no Google Fonts CDN is contacted, so the page keeps its typeface offline and exposes no third-party font request.',
  'IMP-052#public/boot/guard.js#1':
    'Preflight must allow Safari Lockdown/Private Ephemeral Mode, and the brand faces must stay self-hosted: IMP-376 replaced the async Google Fonts link with precached local files, so a font CDN reference is now a regression rather than a performance note.',
  'IMP-052#src/App.tsx#1':
    'Root shell must mark boot stable after store hydration, track dialogs via subscription, and guard CalendarSyncConfirmModal.',
  'IMP-052#src/components/AnimalPhotoGallery.tsx#1':
    'Photo gallery lazy hydration must guard duplicate requests via refs instead of self-retriggering effect deps.',
  'IMP-052#src/engine/binaryEncoding.ts#1':
    'Pure TS binary/base64/dataURL encoding helpers must stay decoupled from fflate and DOM.',
  'IMP-052#src/hooks/useWorkspaceStore.ts#1':
    'Store must defer non-critical startup probes, scope syncOperations state to sync routes, and dynamic-import cold modules.',
  'IMP-052#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'The pre-restore inspection must stay a dynamic import on the path that calls it, so a settings screen never pays for the archive inspector.',
  'IMP-052#src/hooks/workspaceStore/useWorkspaceShellEffects.ts#1':
    'The outbox is hydrated only on the routes that render it; the guard follows the predicate into the slice so the scope cannot be lost.',
  'IMP-052#src/storage/storageProbes.ts#1':
    'Shared callback registry avoids circular dynamic import warnings for opfsStorage.',
  'IMP-052#src/storage/webSqliteAdapter.ts#1':
    'SQLite migrations must be version-gated, PRAGMA-checked, atomic, and memory-bounded during pre-upgrade backups.',
  'IMP-052#src/storage/webSqliteSchema.ts#1':
    "The atomic-migration tokens (`PRAGMA table_info(`, `BEGIN TRANSACTION;`, `ROLLBACK;`) live in the extracted migration module, so this invariant names them in `src/storage/webSqliteSchema.ts`; the adapter half still proves the lightweight snapshot load.",
  'IMP-052#src/utils/useAccessibleDialog.ts#1':
    'Dialog count subscription replaces document.body MutationObserver in App.tsx.',
  'IMP-052#src/utils/webFileActions.ts#1':
    'Small (<512 KB) iOS standalone PWA shares must bypass OPFS /tmp staging to preserve tap gesture activation.',
  'IMP-052#vite.config.ts#1':
    'Rolldown code-splitting must isolate vendor chunks and consolidate lucide-react micro-chunks.',
  'IMP-053#.github/workflows/release.yml#1':
    'GitHub tag releases must verify version sync and package + attach both the PWA ZIP and Android WebView APKs with SHA-256 checksums.',
  'IMP-053#prompts/master_system_prompt.md#1':
    'Master System Prompt must enforce deleting wrapped-up plan files and logging every significant boot/load/memory change in IMPROVEMENTS.md.',
  'IMP-053#src/engine/codecs/archiveAndCsvUtils.ts#1':
    'Excel serial date decoding must use explicit Date.UTC calendar offset math instead of raw millisecond addition.',
  'IMP-053#src/hooks/workspaceStore/collectionClientRegisterActions.ts#1':
    'The lazy import is the boundary: client and CRM stores must keep loading on demand rather than riding the workspace store boot chunk.',
  'IMP-053#src/hooks/workspaceStore/collectionFinanceActions.ts#1':
    'The ledger and CRM modules must stay dynamic imports wherever their caller lives, or the cold-start split this entry protects is lost.',
  'IMP-053#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'The conflict resolver is cold code; the platform import keeps importing it lazily from the slice it lives in.',
  'IMP-053#src/hooks/workspaceStore/useCareLogActions.ts#1':
    'The bench module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
  'IMP-053#src/hooks/workspaceStore/useShowAndFeedActions.ts#1':
    'The feed inventory module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
  'IMP-053#src/hooks/workspaceStore/useSyncActions.ts#1':
    'The P2P protocol module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
  'IMP-053#src/hooks/workspaceStore/useTaskCalendarActions.ts#1':
    'The scheduler module must stay a dynamic import wherever its caller lives, or the cold-start split this entry protects is lost.',
  'IMP-053#src/storage/offThreadWorkerClient.ts#1':
    'Idle archive/import Web Workers must terminate promptly on background hide/pagehide to release mobile RAM.',
  'IMP-053#tsconfig.json#1':
    'Targeted strict TypeScript checks must remain enabled to catch implicit-any and untyped catch regressions before release.',
  'IMP-054#src/components/AnimalEditorModal.tsx#1':
    'Animal editor must expose For-Sale toggle, asking price, and buyer-facing listing notes.',
  'IMP-054#src/components/HerdScreen.tsx#1':
    'Herd screen must expose For-Sale filter pill and live PrintPreviewModal catalog toggles.',
  'IMP-054#src/components/ImportExportHubScreen.tsx#1':
    'Import/Export Hub must hydrate photos on Tier 2+ devices for breeder-showcase-html exports.',
  'IMP-054#src/components/SettingsAndSyncScreen.tsx#1':
    'Barn settings must expose public showcase contact info and catalog tagline.',
  'IMP-054#src/domain/breederShowcase.ts#1':
    'Pure TypeScript zero-server showcase HTML + stock sheet generator must stay decoupled from DOM.',
  'IMP-054#src/domain/exporters/registry.ts#1':
    'Import/Export Hub exporter registry must retain breeder-showcase-html.',
  'IMP-054#src/domain/inputSanitization.ts#1':
    'Showcase website links must enforce strict http/https protocol sanitization.',
  'IMP-054#src/domain/models.ts#1':
    'Animal For-Sale eligibility helper and BarnSettings showcase contact fields must stay intact.',
  'IMP-054#src/domain/workspaceBackupParsing.ts#1':
    'The two renamed marketplace fields have to survive the move into the parser module: an older backup that still says breederEmail or askingPriceCents must import without losing the seller contact or the asking price.',
  'IMP-054#src/storage/webSqliteSchema.ts#1':
    'SQLite schema v7+ must persist and migrate For-Sale columns and contact settings atomically.',
  'IMP-055#src/App.tsx#1':
    'App shell must lazy-load HealthReferenceModal, surface periodic external PDF folder backup reminders, and pass launcher handlers to screens.',
  'IMP-055#src/components/HealthReferencePanel.tsx#1':
    'Lazy health reference modal must route external links through IPlatformBridge and deterministically revoke PDF blob URLs.',
  'IMP-055#src/components/HerdScreen.tsx#1':
    'Animal Health Journal must expose contextual Health Wikis & Vet PDFs launcher.',
  'IMP-055#src/components/SettingsAndSyncScreen.tsx#1':
    'Barn Settings must expose Health Reference Wikis & Local Vet PDF Folder launcher.',
  'IMP-055#src/components/SpeciesDashboardScreen.tsx#1':
    'Species Dashboard must expose quick Health Wikis & Vet PDFs launcher.',
  'IMP-055#src/components/settingsScreenStoreProps.ts#1':
    'Settings lost its own launcher attribute when the props moved into a builder (IMP-393); without this pin the health library could quietly stop being offered from Settings while every species screen still compiles.',
  'IMP-055#src/domain/healthReference.ts#1':
    'Pure TypeScript health wiki directory and external PDF folder backup reminder evaluator must remain DOM-free and strict https:// validated.',
  'IMP-055#src/hooks/useWorkspaceStore.ts#1':
    'Factory reset and sync-state wipe flows must clear stored vet PDF handles and metadata.',
  'IMP-055#src/storage/localSyncChannels.ts#1':
    'Shared IDB sync_handles accessors allow vetDocsFolder persistence without bumping the IDB schema version.',
  'IMP-055#src/storage/vetDocsFolder.ts#1':
    'Vet PDF folder adapter must persist read-only directory handles, scan PDFs safely, track backup acknowledgments, and support full factory reset cleanup.',
  'IMP-056#src/components/HealthReferencePanel.tsx#1':
    'Health Reference panel must enforce restricted source checks at click time and let users view/manage restricted sources.',
  'IMP-056#src/domain/healthReference.ts#1':
    'House Rabbit Society must remain on the built-in restricted wiki sources list and excluded from curated health wiki links.',
  'IMP-056#src/storage/vetDocsFolder.ts#1':
    'Custom restricted wiki sources must persist locally without allowing built-in restricted entries to be deleted.',
  'IMP-057#index.html#1':
    'Root HTML document language must declare English USA (`en-US`).',
  'IMP-057#src/components/HealthReferencePanel.tsx#1':
    'Health Reference panel must surface preferred source badges, language requirements, and preferred source management.',
  'IMP-057#src/domain/healthReference.ts#1':
    'Preferred sources (Merck, global federal ag/vet agencies, global universities) and configurable multi-language English filtering must remain intact.',
  'IMP-057#src/domain/models.ts#1':
    'Application code and translation baseline must remain explicitly typed as English (United States) `en-US`.',
  'IMP-057#src/storage/vetDocsFolder.ts#1':
    'Custom preferred wiki sources and multi-language wiki filters must persist locally with built-in locking.',
  'IMP-057#vite.config.ts#1':
    'PWA web app manifest must declare `lang: "en-US"`.',
  'IMP-058#src/components/routes/journal.tsx#1':
    'The journal stays a lazily loaded route of its own; the shell keeps the route id and never the screen, so the note editor is not in boot.',
  'IMP-058#src/domain/breedingCalendar.ts#1':
    'Pure TypeScript moon-phase, holiday, and monthly calendar computation must stay DOM-free and UTC-deterministic.',
  'IMP-058#src/domain/journal.ts#1':
    'Personal Barn Journal search, grouping, tag normalization, and exports must remain DOM-free and AST-sanitized.',
  'IMP-058#src/domain/mileageTaxLog.ts#1':
    'IRS mileage tax deduction calculations and formula/HTML-escaped annual exports must remain pure TypeScript.',
  'IMP-058#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose persisted CRUD mutators for mileage logs and journal entries.',
  'IMP-058#src/storage/weatherForecast.ts#1':
    'Optional Open-Meteo 7-day forecast client must respect connectivity checks, cache TTL, and reset clearing.',
  'IMP-058#src/storage/webSqliteAdapter.ts#1':
    'SQLite schema must create and migrate mileage_logs and journal_entries tables atomically.',
  'IMP-059#src/components/JudgeNotebookScreen.tsx#1':
    'JudgeNotebookScreen must provide the opt-in gate, conflict alerts, financial tabs, and printable contract preview.',
  'IMP-059#src/components/judge/JudgePrintPreviews.tsx#1':
    'Both printable previews (annual summary and judging agreement) must stay mounted through PrintPreviewModal, which the shell renders only while the corresponding flag is set.',
  'IMP-059#src/components/routes/judge.tsx#1':
    'The Judge’s Notebook stays a lazily loaded route of its own, so an optional module costs nothing until a judge opens it.',
  'IMP-059#src/domain/judgeNotebook.ts#1':
    'Pure TypeScript Judge Notebook conflict checks, mileage/expense calculations, CSV exports, and XSS-safe HTML contracts must remain DOM-free.',
  'IMP-059#src/domain/models.ts#1':
    'BarnSettings must preserve the optional enableJudgeNotebook flag alongside Judge domain interfaces.',
  'IMP-059#src/hooks/useWorkspaceStore.ts#1':
    'Store must expose outbox-tracked CRUD mutators for Judge clubs, assignments, and expenses.',
  'IMP-059#src/storage/sqliteSnapshotReaders.ts#1':
    'Snapshot reads must hydrate enableJudgeNotebook from barn_settings, since the settings row is now mapped in the snapshot readers.',
  'IMP-059#src/storage/webSqliteAdapter.ts#1':
    'SQLite schema v9 must create and migrate judge_clubs, judge_assignments, and judge_expenses.',
  'IMP-059#src/storage/webSqliteSchema.ts#1':
    "The version stamp is now defined in `src/storage/webSqliteSchema.ts`, so this invariant names `SQLITE_SCHEMA_VERSION = 10` there; the adapter half still names the three judge tables it clears and rehydrates.",
  'IMP-060#src/App.tsx#1':
    'App shell must display the persistent global 403/507 quota circuit breaker warning banner and wire cloud sync state into ImportExportHubScreen and SettingsAndSyncScreen.',
  'IMP-060#src/components/CloudAppFolderSyncPanel.tsx#1':
    'Cloud App-Folder Sync panel must provide opt-in provider/token controls, tight-storage chunk indicators, and circuit breaker reset actions.',
  'IMP-060#src/components/routes/importExport.tsx#1':
    'The hub route still receives the live cloud-sync state, so the persistent 403/507 circuit-breaker warning cannot disappear with the move.',
  'IMP-060#src/domain/cloudAppFolderSync.ts#1':
    'Pure TypeScript incremental delta chunk planner, HTTP 403/507 classifier, circuit breaker state machine, and rolling backup pruner must remain DOM-free.',
  'IMP-060#src/hooks/useWorkspaceStore.ts#1':
    'Store must schedule non-blocking background cloud delta sync after outbox commits and expose manual sync, reset-and-retry, and warning dismissal controls.',
  'IMP-060#src/storage/cloudAppFolderSync.ts#1':
    'Cloud app-folder transport must keep OAuth tokens strictly in JS memory, isolate appDataFolder/approot, and never block or roll back local IndexedDB writes.',
  'IMP-061#src/components/DevelopmentScreen.tsx#1':
    'DevelopmentScreen must keep the title header open with an Open All Sections toggle, make all 15 subunits collapsible, and surface OPFS inspection, snapshot footprint, browser compatibility matrix, and live handle telemetry.',
  'IMP-061#src/components/development/ConsoleWorkspaceTabs.tsx#1':
    'The workspace switcher owns the tab labels, so renaming a workspace is one edit in one file rather than a sweep across the console.',
  'IMP-061#src/components/development/DevelopmentHeader.tsx#1':
    'The header owns the console title and the back-to-settings control, so the old brand cannot reappear in the shell while the header still renders the current one.',
  'IMP-061#src/components/routes/importExport.tsx#1':
    'The hub route still receives the live outbox and backup-folder status, so the developer console’s telemetry is wired from the route that renders it.',
  'IMP-061#src/domain/developmentGuardrails.ts#1':
    'Pure TypeScript developer console tab registry, 15-subunit collapsible state helpers, and 20-collection snapshot footprint calculator must remain DOM-free.',
  'IMP-061#src/storage/opfsStorage.ts#1':
    'OPFS storage adapter must expose read-only namespace inspection across /tmp, /backups, and /archives alongside live OPFS handle counters.',
  'IMP-061#src/storage/storageProbes.ts#1':
    'Storage probes must expose live IDB connection/transaction, BroadcastChannel, and Web Lock resource counts for runtime inspection.',
  'IMP-062#.github/workflows/build-android-apk.yml#1':
    'Android APK CI must install devDependencies without NODE_ENV=production and apply NODE_ENV=production strictly to the Vite production build step.',
  'IMP-062#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt#1':
    'The Android wrapper hands the WebView a scoped asset URL, so the handler that maps it is the one place the path rules are kept.',
  'IMP-062#src/domain/backupVault.ts#1':
    'backupVault.ts must import binary encoding helpers directly from binaryEncoding.ts instead of pulling backupArchive.ts into the startup graph.',
  'IMP-062#src/features/document-export/printStagePresenters.ts#1':
    'Print stage mounting must strip executable tags, inline event handlers and dangerous URLs before any surface inserts printable HTML into the page.',
  'IMP-062#src/storage/webSqliteAdapter.ts#1':
    'Primary IndexedDB writes must catch QuotaExceededError, purge OPFS /tmp and non-essential fallback caches, and retry once before failing.',
  'IMP-062#vite.config.ts#1':
    'Rolldown codeSplitting must isolate app storage, backup, domain, and registry chunks with includeDependenciesRecursively: false so no chunk exceeds 500 kB.',
  'IMP-063#src/components/CrashErrorBoundary.tsx#1':
    'CrashErrorBoundary mounts at root and must load formatTimestampedBackupSlug dynamically on click rather than eagerly pulling syncAndExports into startup.',
  'IMP-063#src/components/DevelopmentErrorBoundary.tsx#1':
    'DevelopmentErrorBoundary mounts in App.tsx and must load formatTimestampedBackupSlug dynamically on click rather than eagerly pulling syncAndExports into startup.',
  'IMP-063#vite.config.ts#1':
    'Dev preview must strip multi-megabyte base64 inline sourcemaps and resolve lucide-react icons directly without pre-bundling all 1,600+ icons so mobile Chrome preview iframes do not OOM.',
  'IMP-064#.github/workflows/deploy-pages.yml#1':
    'deploy-pages.yml must deploy from both main and release branches and verify SEO artifacts.',
  'IMP-064#index.html#1':
    'index.html must maintain canonical, OpenGraph, Twitter card, and Schema.org structured data for SEO.',
  'IMP-064#package.json#1':
    'package.json must state the official GitHub Pages homepage URL and stay the single authored source for every derived URL.',
  'IMP-064#public/404.html#1':
    'public/404.html must provide client-side route fallback for GitHub Pages.',
  'IMP-064#public/robots.txt#1':
    'public/robots.txt must guide search crawlers to the sitemap.',
  'IMP-064#public/sitemap.xml#1':
    'public/sitemap.xml must define the canonical GitHub Pages location through the build-time site URL token.',
  'IMP-065#public/boot/guard.js#1':
    'Pre-boot guard must separate transient module fetch/504 glitches from real ES2018 browser incompatibility and recover via cooldown-guarded reload.',
  'IMP-065#src/main.tsx#1':
    'Dev startup must reload cleanly once if a stale Service Worker controller intercepted the initial boot.',
  'IMP-065#src/utils/lazyRoute.tsx#1':
    'Lazy route loader and RouteErrorBoundary must detect stale chunk / 504 errors and perform a guarded clean reload instead of retrying a permanently rejected ES module entry.',
  'IMP-065#vite.config.ts#1':
    'Dev sourcemap stripping must only remove trailing EOF comments and skip Content-Length mutation on encoded responses.',
  'IMP-066#android-wrapper/app/build.gradle.kts#1':
    'Android wrapper must preserve minSdk = 26 and Gradle property parameterization.',
  'IMP-066#ios-wrapper/BRIDGE_CONTRACT.md#1':
    'iOS WKWebView SQLite storage bridge protocol must remain documented for native Apple shell implementations.',
  'IMP-066#src/app/moduleHiderIds.ts#1':
    'PEDIGREE_APP_CONFIG must stay lightweight so useBarnStore startup does not pull ZIP or SQLite WASM engines.',
  'IMP-066#src/app/pedigreeAppWiring.ts#1':
    '@app/pedigreeAppWiring.ts is the sole composition layer connecting domain configs to @features/* and @engine/*.',
  'IMP-066#src/engine/bridge/desktopBridgeAdapter.ts#1':
    'Desktop Electron/Tauri runtime detection must remain dependency-free in @engine/bridge.',
  'IMP-066#src/engine/bridge/platformBridge.ts#1':
    'PlatformBridge must support correlated iOS WKWebView storage replies and unified safe URL/desktop/Android routing.',
  'IMP-066#src/engine/primitives/crypto.ts#1':
    'Shared FNV-1a and SHA-256 primitives must live in @engine/primitives.',
  'IMP-066#src/engine/primitives/sanitization.ts#1':
    'Shared pure sanitization helpers must live in @engine/primitives without DOM/Node or domain dependencies.',
  'IMP-066#src/engine/storage/nativeBridgeStorageAdapter.ts#1':
    'NativeBridgeStorageAdapter must verify caps.hasNativeBridge is active instead of accepting unbacked iOS signals.',
  'IMP-066#src/engine/storage/resilientStorageAdapter.ts#1':
    'createResilientStorageAdapter must strictly route ios-wkwebview through native bridge storage rather than evictable IndexedDB/OPFS.',
  'IMP-066#src/features/backup-vault/portableVault.ts#1':
    'Decoupled SHA-256 verified portable vault must remain domain-agnostic in @features/backup-vault.',
  'IMP-066#src/features/csv-exporter/csvExporter.ts#1':
    'Decoupled CSV exporter must remain domain-agnostic in @features/csv-exporter.',
  'IMP-066#src/features/document-export/htmlPrintPackage.ts#1':
    'Printable HTML packager must dispatch through IPlatformBridge without domain coupling.',
  'IMP-066#src/features/ics-calendar/icsBuilder.ts#1':
    'RFC 5545 calendar builder must accept generic events without livestock domain coupling.',
  'IMP-066#src/features/ocr-parser/ocrTextPipeline.ts#1':
    'OCR line/field extraction pipeline must remain schema-driven and domain-agnostic.',
  'IMP-067#EXTRACTION_INVENTORY.md#1':
    'Extraction inventory must record that the temporary root plans were absorbed and classify 100% of non-test source files.',
  'IMP-067#src/app/pedigreeAppWiring.ts#1':
    '@app/pedigreeAppWiring.ts must inject Pedigree defaults into pure @engine/primitives helpers.',
  'IMP-067#src/domain/improvementRegistry.ts#1':
    'Boot-entry SHA-256 lock checksums must remain registered to protect active boot stability.',
  'IMP-067#src/engine/codecs/archiveAndCsvUtils.ts#1':
    'archiveAndCsvUtils.ts must depend solely on content-agnostic @engine/primitives contracts.',
  'IMP-067#src/engine/primitives/index.ts#1':
    'Pure content-agnostic Phase 2 primitives must stay exported from @engine/primitives.',
  'IMP-067#src/utils/es2018Shims.ts#1':
    'Reusable ES2018 shims must stay free of domain-specific internal marker names.',
  'IMP-067#src/utils/lazyRoute.tsx#1':
    'lazyRoute.tsx must expose parameterized reload defaults and domain-neutral fallback UI copy.',
  'IMP-068#.npmrc#1':
    '.npmrc must disable npm audit and funding network calls to accelerate cold AI Studio dependency installation.',
  'IMP-068#AGENTS.md#1':
    'AGENTS.md must enforce reading master_system_prompt.md, fast-boot skip rules on GitHub import, and compact 2-line initial screen output.',
  'IMP-068#vite.config.ts#1':
    'Vite must skip gzip size reporting on build and avoid eagerly pre-bundling lazy tesseract.js during dev startup.',
  'IMP-069#src/app/PlatformBridgeContext.tsx#1':
    'UI components must consume IPlatformBridge via React Context rather than importing concrete pedigreeBridge.',
  'IMP-069#src/app/pedigreeAppWiring.ts#1':
    'Composition root must wire runtime defaults and route iOS WKWebView SQLite persistence through NativeBridgeStorageAdapter.',
  'IMP-069#src/storage/webSqliteAdapter.ts#1':
    'WebSqliteAdapter must support an injected IStorageAdapter backing store for iOS anti-eviction routing.',
  'IMP-069#src/utils/webFileActions.ts#1':
    'webFileActions.ts must stay decoupled from concrete pedigreeBridge globals.',
  'IMP-070#package.json#1':
    'package.json must expose verify:engine for isolated framework compilation checks.',
  'IMP-070#src/domain/__tests__/modularLayerArchitecture.test.ts#1':
    'Automated boundary suite must fail on any circular dependency or src/utils/* storage import.',
  'IMP-070#src/storage/webSqliteAdapter.ts#1':
    'WebSqliteAdapter must never silently drop writes into ephemeral mode when backingStore is configured without IndexedDB.',
  'IMP-070#src/utils/webFileActions.ts#1':
    'Extractable UI utilities in src/utils/ must never import legacy pedigree-domain modules from src/storage/.',
  'IMP-070#tsconfig.engine.json#1':
    'Isolated tsconfig.engine.json profile (npm run verify:engine) proves the extractable framework compiles with zero domain/app/storage dependencies.',
  'IMP-071#.github/workflows/ci.yml#1':
    'CI must run the layer audit and the isolated engine typecheck.',
  'IMP-071#package.json#1':
    'package.json must expose verify:layers.',
  'IMP-071#src/engine/codecs/textFormats.ts#1':
    'CSV and ICS encoders must have a single shared implementation.',
  'IMP-071#src/engine/index.ts#1':
    'The engine must never import from the domain layer.',
  'IMP-072#.github/workflows/ci.yml#1':
    'CI must run the isolated engine extraction rehearsal.',
  'IMP-072#package.json#1':
    'package.json must expose verify:extraction for isolated engine extraction rehearsal.',
  'IMP-072#scripts/rehearse-engine-extraction.ts#1':
    'Extraction rehearsal must compile engine, features, and utils without domain/app/storage.',
  'IMP-073#.github/workflows/build-android-apk.yml#1':
    'Android APK workflow must enforce layer boundary and engine extraction gates.',
  'IMP-073#.github/workflows/deploy-pages.yml#1':
    'GitHub Pages deployment workflow must enforce layer boundary and engine extraction gates.',
  'IMP-073#src/storage/webSqliteAdapter.ts#1':
    'SQLite WASM prepared statements in queryObjectsFromDb must always be freed in a finally block.',
  'IMP-073#src/utils/canvasUtils.ts#1':
    'Shared canvas/blob decode and OCR preprocessing helpers must remain centralized in src/utils/canvasUtils.ts.',
  'IMP-074#src/App.tsx#1':
    'App.tsx must wire the Admin entry point and still track return routing for PromptsDirectoryScreen, which now opens from Admin.',
  'IMP-074#src/components/AboutModal.tsx#1':
    'AboutModal must present app details, offline architecture, and AGPL-3.0 license.',
  'IMP-074#src/components/settings-sync/SettingsOverviewPanel.tsx#1':
    'SettingsAndSyncScreen must include the title header, quick links for about, developer and help, and the About prompts link gated on that owned module.',
  'IMP-074#src/components/settingsScreenStoreProps.ts#1':
    'The Admin entry point moved from the shell\\\\\'s settings block into the builder (IMP-393); the prop-level pin follows it so a builder that forgets it cannot compile as if Admin were reached from somewhere else.',
  'IMP-075#index.html#1':
    'index.html must include the standard mobile-web-app-capable meta tag.',
  'IMP-075#package.json#1':
    'Unused autoprefixer must not be re-introduced under Tailwind CSS v4 (@tailwindcss/vite).',
  'IMP-075#src/components/PWAInstallButton.tsx#1':
    'PWAInstallButton.tsx must use standard React 19 function component signatures.',
  'IMP-075#src/engine/binaryEncoding.ts#1':
    'binaryEncoding.ts must use pure RFC 3629 UTF-8 fallbacks instead of deprecated Annex B escape/unescape globals.',
  'IMP-075#tsconfig.json#1':
    'Obsolete decorator and JS-interop compiler flags must stay removed from strict TS config.',
  'IMP-075#vite.config.ts#1':
    'Vite config must use explicit Node built-in protocol imports (node:path).',
  'IMP-076#src/index.css#1':
    'Legacy browsers must receive vh viewport fallbacks and reduced backdrop-filter/motion GPU load.',
  'IMP-076#src/storage/deviceCapabilityDetector.ts#1':
    'useDeviceCapability must toggle pedigree-low-power for constrained/outdated browsers with unmount cleanup.',
  'IMP-076#src/storage/weatherForecast.ts#1':
    'Weather forecast fetches must guard AbortController on legacy browsers and always clear timers in finally blocks.',
  'IMP-076#src/utils/es2018Shims.ts#1':
    'Zero-dependency ES2018 runtime shims must cover queueMicrotask, Object.hasOwn, replaceAll, and .at() with graceful frozen-host handling.',
  'IMP-077#src/components/settings-sync/BackupInstallShortcutsSection.tsx#1':
    'The backup and install subunit keeps its own heading, so the consolidated section name is asserted on the panel that renders it.',
    // Client CRM split (IMP-601): one entry per panel, in panel order.
  'IMP-077#src/components/settings-sync/SettingsOverviewPanel.tsx#1':
    'The Open All / Collapse All control and the jump navigation sit in the top panel, so the collapse state and the jump handler are asserted there rather than in the screen that mounts the panel.',
  'IMP-077#src/components/settings-sync/SpeciesStandardsSection.tsx#1':
    'The standards subunit keeps its own heading, so the consolidated section name is asserted on the panel that renders it.',
  'IMP-077#src/components/settings-sync/settingsSyncTypes.tsx#1':
    'SettingsAndSyncScreen must provide consolidated subunits, section jump navigation, collapsible subunits defaulting to collapsed except top_overview, and an Open All control near the title.',
  'IMP-078#docs/agent/HANDOFF_PROTOCOL.md#1':
    'GEMINI.md must emit NO PENDING WORK when no incomplete plan or handoff exists and avoid legacy wording.',
  'IMP-078#package.json#1':
    'package.json must expose unified npm run verify and zero-dependency preflight:lint across coding platforms.',
  'IMP-078#prompts/master_system_prompt.md#1':
    'Master System Prompt must stay aligned with GEMINI.md NO PENDING WORK notice and three-layer boundaries.',
  'IMP-078#prompts/start_new_backlog_prompt.md#1':
    'Backlog prompts must point at the improvement registry and its generated ledgers (src/domain/improvements/), never the removed src/core/ path or the retired hand-edited improvementRegistry.ts.',
  'IMP-079#prompts/preflight/uni/run/modularity-check.md#1':
    'modularity-check.md must remain protected, concisely titled, and marked as reusable across repositories.',
  'IMP-079#prompts/preflight/uni/run/reusability-check.md#1':
    'reusability-check.md must remain protected, concisely titled, and marked as reusable across repositories.',
  'IMP-079#scripts/audit-layers.ts#1':
    'audit-layers.ts must audit hooks/ and components/ without false positives from comments or string literals.',
  'IMP-079#src/engine/primitives/crypto.ts#1':
    'Shared FNV-1a 32-bit base36 hash helper must stay in pure crypto primitives rather than duplicated across importers.',
  'IMP-079#src/engine/primitives/sanitization.ts#1':
    'Shared escapeRegExp and slugifySegment primitives must remain in @engine/primitives/sanitization.',
  'IMP-079#src/utils/googleCalendarClient.ts#1':
    'googleCalendarClient singleton hooks must expose resetGoogleCalendarClientConfiguration for isolated testing.',
  'IMP-079#src/utils/lazyRoute.tsx#1':
    'lazyRoute singleton configuration must expose resetLazyRouteDefaults for isolated tests and multi-instance reuse.',
  'IMP-079#src/utils/webFileActions.ts#1':
    'webFileActions singleton configuration must expose resetWebFileConfiguration for test and bridge teardown.',
  'IMP-080#src/domain/calendarExport.ts#1':
    'calendarExport must import sha256HexPure from @engine/primitives/crypto rather than backupVault.',
  'IMP-080#src/domain/journal.ts#1':
    'journal must import CSV primitives from @engine/codecs/textFormats rather than domain csvExport.',
  'IMP-080#src/domain/models.ts#1':
    'Lightweight boot constants and normalizers must live in models.ts so initial boot does not pull heavy backupVault, sampleData, or geneticsEngine modules.',
  'IMP-080#src/storage/opfsStorage.ts#1':
    'opfsStorage must dynamically import backupVault only when OPFS vault/archive files are actively read or written.',
  'IMP-080#src/storage/webSqliteAdapter.ts#1':
    'webSqliteAdapter must parallelize sql.js WASM init with IndexedDB reads and lazy-load sampleData only when seeding empty storage.',
  'IMP-080#vite.config.ts#1':
    'devLucideDirectImportPlugin must resolve lucide-react v1+ ESM entry (.mjs) so Vite dev startup does not trigger a 2,100+ icon request waterfall.',
  'IMP-081#package.json#1':
    'package.json must expose prompt recovery verification and module split listing/checking scripts.',
  'IMP-081#prompts/preflight/uni/run/core-hygiene.md#1':
    'core-hygiene.md must remain protected and cover both core content-free naming and PII scrubbing.',
  'IMP-081#src/domain/moduleCatalog.ts#1':
    'moduleCatalog.ts must split src/ modules into Core/Non-Content vs Content-Specific and enforce zero content tokens in core filenames.',
  'IMP-081#src/domain/promptRegistry.ts#1':
    'promptRegistry.ts must maintain automated invariant checks and recovery markdown generation for /prompts/*.',
  'IMP-082#AGENTS.md#1':
    'AGENTS.md must keep the three-phase full-sweep contract so future sweeps stay comprehensive.',
  'IMP-082#EXTRACTION_INVENTORY.md#1':
    'EXTRACTION_INVENTORY.md must classify every non-test storage file, including the SQLite row mapper and writer split modules, so inventory coverage stays at 100%.',
  'IMP-082#MODULES.md#1':
    'MODULES.md must stay regenerated from src/ so the module catalog lists the split SQLite row modules and the state hook.',
  'IMP-082#src/hooks/useWorkspaceStore.ts#1':
    'useBarnStore must read the non-standard Chromium performance.memory API through a typed interface instead of `as any`, per the repo-wide no-type-escapes rule.',
  'IMP-083#android-wrapper/README.md#1':
    'The wrapper README must document the real build path and the JDK 17 + Android SDK prerequisite.',
  'IMP-083#android-wrapper/app/build.gradle.kts#1':
    'The wrapper must stage dist/ into assets/www and fail preBuild when the WebView asset root has no index.html, instead of packaging a shell that renders nothing.',
  'IMP-083#android-wrapper/gradle/wrapper/gradle-wrapper.properties#1':
    'The Gradle wrapper must stay pinned to the same 8.13 distribution CI installs, so local and CI builds resolve identically.',
  'IMP-083#package.json#1':
    'package.json must expose the Android static gate and keep it chained into `npm run verify`.',
  'IMP-083#scripts/verify-android.ts#1':
    'The static Android gate must remain intact so wrapper and version drift fail on a machine without the Android SDK.',
  'IMP-084#.github/workflows/preflight.yml#1':
    'preflight.yml must keep a literal input default (never an expression, which GitHub rejects without starting a job) while still resolving the current branch at step level.',
  'IMP-084#package.json#1':
    'The preflight CLI entry points the workflow runs must stay available in package.json.',
  'IMP-085#.github/workflows/deploy-pages.yml#1':
    'Pages keeps deploying from main and release with Bun and its SEO assertions, while the guard decides whether Actions may deploy at all.',
  'IMP-085#.github/workflows/security-audit.yml#1':
    'The audit must trigger on the lockfile this project actually uses; bun.lock does not exist here.',
  'IMP-086#src/domain/improvementRegistry.ts#1':
    'The registry must keep one public surface even though its entries are split across part modules and its prose lives elsewhere.',
  'IMP-086#src/domain/improvements/types.ts#1':
    'Shared types must stay available so part modules can be typed without importing the registry, and rationale must stay optional for entries that carry it inline.',
  'IMP-086#vite.config.ts#1':
    'The facade and its entry parts must stay in one chunk; splitting them produced a circular chunk pair that threw "not iterable" when the improvements panel opened.',
  'IMP-087#.github/workflows/ci.yml#1':
    'CI must run the chunk gate on the real build output; running it locally without a fresh dist proves nothing.',
  'IMP-087#.github/workflows/deploy-pages.yml#1':
    'The Pages workflow can deploy without CI, so it must run the chunk gate on the bundle it is about to publish.',
  'IMP-087#package.json#1':
    'The gate needs a stable npm entry point for CI and the sweep.',
  'IMP-087#scripts/verify-chunk-graph.ts#1':
    'The gate must exist, keep its ratchet file, and keep ignoring dynamic imports while inspecting static ones.',
  'IMP-088#vite.config.ts#1':
    'Superseded by IMP-243 on the owner instruction; that entry pins the exclusion and the runtime cache that replaced it.',
  'IMP-089#src/hooks/__tests__/storeContract.keys.json#1':
    'The snapshot is the record of the public surface; deleting it or trimming it to a stub would let a decomposition drop actions unnoticed.',
  'IMP-089#src/hooks/__tests__/storeContract.test.ts#1':
    'The contract must keep comparing against its snapshot, keep its sanity floor, and keep refusing spread/computed keys.',
  'IMP-089#src/hooks/useWorkspaceStore.ts#1':
    'Consumers and slices must be able to type against the exported store shape rather than re-deriving it.',
  'IMP-090#src/hooks/__tests__/photoCacheBudget.test.ts#1':
    'The slice keeps the guard rails that made it safe to move: monotonic sizing and the preserved non-finite behaviour.',
  'IMP-090#src/hooks/workspaceStore/photoCacheBudget.ts#1':
    'The extracted slice must keep its public surface so the hook and any future slice share one policy.',
  'IMP-090#src/hooks/workspaceStore/usePhotoCache.ts#1':
    'The photo-cache slice must consume the extracted budget policy rather than re-deriving cache sizes, which would let the two drift.',
  'IMP-091#src/hooks/__tests__/backupReminder.test.ts#1':
    'These three cases encode the behaviour a future refactor is most likely to break: blocked storage, explicit zero versus absent, and corrupt values.',
  'IMP-091#src/hooks/useWorkspaceStore.ts#1':
    'The hook must consume the slice rather than re-inline storage keys, which is how the four duplicated blocks appeared in the first place.',
  'IMP-091#src/hooks/workspaceStore/backupReminder.ts#1':
    'The storage keys and both policy functions live only here now; losing either key would silently reset reminders for existing installs.',
  'IMP-092#src/hooks/__tests__/backupReminderActions.test.ts#1':
    'The two easy-to-break behaviours: the default snooze length and skipping settings writes when no snapshot is loaded.',
  'IMP-092#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining either callback would undo the extraction and split the ownership of reminder behaviour again.',
  'IMP-092#src/hooks/workspaceStore/useBackupReminderActions.ts#1':
    'The actions and their dependency contract must stay in this slice; the plain bodies are what make the behaviour testable.',
  'IMP-093#src/hooks/__tests__/photoCache.test.ts#1':
    'The two behaviours most likely to regress: adapter failures must not break print preview, and feed/ledger keys must not collide with animal photo ids.',
  'IMP-093#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining a loader would fork the cache lookup order and reopen the drift this extraction closed.',
  'IMP-093#src/hooks/workspaceStore/usePhotoCache.ts#1':
    'The loaders and the budgeted cache construction must stay in this slice; the plain `*With` bodies are the only testable record of the lookup order.',
  'IMP-094#src/hooks/__tests__/alertDismissals.test.ts#1':
    'The count-toasted message and the blank-signature no-op are the two behaviours most likely to drift; both are user-visible.',
  'IMP-094#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining a dismissal callback forks the map merge and silently changes when the alert returns.',
  'IMP-094#src/hooks/workspaceStore/useAlertDismissals.ts#1':
    'The three merges and the species-key normaliser are the only record of which dismissal survives and under which key; inlining them again would hide the rule inside a callback.',
  'IMP-095#src/hooks/__tests__/cloudSyncActions.test.ts#1':
    'Memory-only tokens are a privacy promise, and persisting settings before redirecting is what lets the OAuth callback find its provider.',
  'IMP-095#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining an auth control would split the settings write from the state mirror and can strand a token without an enabled provider.',
  'IMP-095#src/hooks/workspaceStore/useCloudSyncActions.ts#1':
    'The provider label and the injectable client port are what keep the four actions testable; recreating the label inline is how OneDrive and Drive toasts drift apart.',
  'IMP-096#src/hooks/__tests__/opfsVaultActions.test.ts#1':
    'Those two tests are the guard rails for the restore: the order of side effects, and the deliberate exception after storage was wiped (there is nothing left to back up).',
  'IMP-096#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining restore would separate the safety snapshot from the replace, which is the one ordering that prevents a failed restore from destroying the only copy of a barn.',
  'IMP-096#src/hooks/workspaceStore/useOpfsVaultActions.ts#1':
    'The injected storage port is what lets the restore path be tested without a real OPFS; the unqueued restore is what keeps the wiped-recovery path from deadlocking on the mutation lock.',
  'IMP-097#src/hooks/__tests__/syncConflictDismissal.test.ts#1':
    'Dismissal must write before it mutates UI state, and it must never touch winning/losing values — those two facts are what make it a dismissal rather than a resolution.',
  'IMP-097#src/hooks/useWorkspaceStore.ts#1':
    'Dismissal is the quiet path: it must not grow a delta operation or a toast of its own, which is exactly what re-inlining it next to resolve invites.',
  'IMP-097#src/hooks/workspaceStore/useSyncConflictDismissal.ts#1':
    'Both cleared-conflict paths must build the same resolved record; a local `resolved: true` guess in either caller is how the list and IndexedDB drift apart.',
  'IMP-098#src/hooks/__tests__/syncConflictResolution.test.ts#1':
    'Those are the two ways this path can corrupt sync state: stale op-log replacement and a half-applied resolution marked clean.',
  'IMP-098#src/hooks/useWorkspaceStore.ts#1':
    'Resolution rewrites snapshot and op log together; re-inlining it invites a caller that does only one of the two.',
  'IMP-098#src/hooks/workspaceStore/useSyncConflictResolution.ts#1':
    'The hydrated check is what stops resolution from replacing the in-memory op log with a stale reloaded one; removing it silently drops operations from the sync index.',
  'IMP-099#src/hooks/__tests__/rollingBackupActions.test.ts#1':
    'Order is the safety contract, and the species difference from the OPFS path is deliberate — asserting it stops a future “unify these two” edit from changing behaviour.',
  'IMP-099#src/hooks/useWorkspaceStore.ts#1':
    'Re-inlining the rolling restore would let it drift from the OPFS ordering, which is the pair users rely on when one storage backend fails.',
  'IMP-099#src/hooks/workspaceStore/useRollingBackupActions.ts#1':
    'Both restore paths must strip `lastBackupMeta` and the reminder snooze; a local copy of that cleaning step is how a restored backup immediately triggers “backup overdue” again.',
  'IMP-100#src/hooks/__tests__/opfsArchiveOffload.test.ts#1':
    'Selections must not survive an offload that removed their animal, and a browser without OPFS must keep the animals in the Archived tab rather than pretending to offload.',
  'IMP-100#src/hooks/useWorkspaceStore.ts#1':
    'Offload deletes live animals; re-inlining it next to snapshot state invites reading React state instead of the adapter and archiving the wrong barn.',
  'IMP-100#src/hooks/workspaceStore/useOpfsArchiveOffload.ts#1':
    'The lazy bundle builder keeps `backupVault` and its ZIP code out of the main chunk; a static import here would silently undo that split.',
  'IMP-101#src/hooks/__tests__/storeContract.keys.json#1':
    'The contract snapshot must stay byte-identical through facade work — facades are type-level and may never add, rename or reorder a key.',
  'IMP-101#src/hooks/workspaceStore/storeFacades.ts#1':
    'The coverage assertion is the whole point: without it the facades silently fall behind the store and stop describing the surface.',
  'IMP-102#src/hooks/__tests__/animalsCrud.test.ts#1':
    'Those two tests pin the destructive-delete ordering and the archive-to-offload hand-off, the two paths where a regression loses user data.',
  'IMP-102#src/hooks/workspaceStore/useAnimalsCrud.ts#1':
    'A concurrent edit must keep rejecting the save rather than silently overwrite a remote change; that check lives in the save action and nowhere else.',
  'IMP-102#src/hooks/workspaceStore/useEntityAdapters.ts#1':
    'Re-inlining save would separate the `_rev` bump from the outbox diff, which is how rows and sync operations drift apart.',
  'IMP-103#docs/decisions/0001-destructive-restore.md#1':
    'The ordering is a contract, and an ADR is what stops a future path from quietly doing it differently.',
  'IMP-103#src/hooks/workspaceStore/restoreOrchestrator.ts#1':
    'Verification without a rollback is worse than none: it detects a bad restore and still leaves the user with it.',
  'IMP-103#src/hooks/workspaceStore/useOpfsVaultActions.ts#1':
    'The OPFS path must not clean and replace on its own again — that is how the two restore paths drifted apart the first time.',
  'IMP-104#src/components/WipedStorageRecoveryModal.tsx#1':
    'The input is visually hidden, so the label is the only thing that names it for assistive tech.',
  'IMP-104#src/hooks/__tests__/animalsCrud.test.ts#1':
    'Storage-full is a normal state on a phone; the save path must report it rather than toast success over a failed write.',
  'IMP-104#vite.config.ts#1':
    'A blanket host allow lets any hostname reach the dev server; the env allowlist is the supported way to admit a preview origin.',
  'IMP-105#docs/plans/suggestions-backlog.md#1':
    'The backlog file itself has to say that it is a one-at-a-time scratch pad behind an open-work gate, or the next reader treats an empty list as an invitation.',
  'IMP-105#prompts/resume_backlog_plan_prompt.md#1':
    'The resume path is the one that decides what to work on when no plan exists; it must see handoffs before falling through to the starter.',
  'IMP-105#prompts/start_new_backlog_prompt.md#1':
    'Without the handoff branch the precheck only guards plans, which is exactly how an unfinished handoff got abandoned for a fresh backlog item.',
  'IMP-106#src/hooks/__tests__/photoMutations.test.ts#1':
    'Those two are the invariants a future “simplify photos” edit is most likely to break.',
  'IMP-106#src/hooks/workspaceStore/useEntityAdapters.ts#1':
    'Re-inlining delete would separate the primary-promotion step from the delete, leaving an animal with no cover photo.',
  'IMP-106#src/hooks/workspaceStore/usePhotoMutations.ts#1':
    'Photo binaries must never enter the sync log, and the primary rule must stay one-per-animal — both are silent corruption when they drift.',
  'IMP-107#src/hooks/__tests__/breeding.test.ts#1':
    'These two guard the cleanup and the precondition that keeps a wrong-date recalculation from silently moving chores.',
  'IMP-107#src/hooks/workspaceStore/useBreeding.ts#1':
    'A breeding write that forgets to clear or shift its chores leaves the barn showing work for a litter that will never arrive.',
  'IMP-107#src/hooks/workspaceStore/useBreedingAndTasks.ts#1':
    'Re-inlining any one breeding callback would split the date coupling that this module exists to hold together.',
  'IMP-108#src/hooks/__tests__/storePorts.test.ts#1':
    'A rejected mutation that kills the queue silently freezes every later write in the session.',
  'IMP-108#src/hooks/workspaceStore/storePorts.ts#1':
    'A second revision allocator or counter source would let two writers mint the same revision for one entity.',
  'IMP-109#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The rule has to live in the always-loaded rules, not in a single handoff: a finished handoff is deleted, so a rule parked only in one disappears with it.',
  'IMP-109#prompts/resume_backlog_plan_prompt.md#1':
    'Without the continuity rule the resume workflow hands back after every verified milestone — the exact behaviour this entry exists to prevent.',
  'IMP-110#src/domain/syncRetention.ts#1':
    'Retention is a policy decision, not a storage detail; it has to stay a pure, testable function.',
  'IMP-110#src/hooks/workspaceStore/useSyncOutbox.ts#1':
    'Without the prune on the rewrite path the outbox silently returns to unbounded growth, which is exactly the regression this entry exists to prevent — and the policy stays in the hooks chunk, never the storage chunk.',
  'IMP-111#src/hooks/__tests__/syncConflictBulkResolve.test.ts#1':
    'The single-merge property is the entire point of this action and is invisible from the outside.',
  'IMP-111#src/hooks/workspaceStore/useSyncConflictResolution.ts#1':
    'A bulk path that loops the single resolver would silently reintroduce one full merge per conflict.',
  'IMP-112#src/domain/__tests__/mergeDeltaProperties.test.ts#1':
    'The seeds must stay fixed: a random seed turns a reproducible failure into an intermittent one.',
  'IMP-113#src/components/hub/HubSyncPanel.tsx#1':
    'The review log keeps both bulk controls (`Keep all applied`, `Use all alternate`) beside the per-row resolution, because the bulk path is only reachable if a control is there.',
  'IMP-113#src/hooks/workspaceStore/useSyncConflictResolution.ts#1':
    'The list form is the only route to the single-merge path; without it the bulk buttons silently fall back to one merge per conflict.',
  'IMP-114#docs/contracts/store-contract.md#1':
    'The doc is the gate’s only input; without the declared count, hash and a changelog section the gate has nothing to compare.',
  'IMP-114#package.json#1':
    'A gate that is not in `npm run verify` is a gate nobody runs.',
  'IMP-115#package.json#1':
    'The floor only holds if the pipeline runs it.',
  'IMP-115#vitest.config.ts#1':
    'A provider without thresholds reports coverage and enforces nothing — the exact state this entry replaces.',
  'IMP-116#src/hooks/workspaceStore/restoreOrchestrator.ts#1':
    'Instrumentation that is not on the shared restore path measures nothing, because every restore goes through this function.',
  'IMP-116#src/utils/perfTiming.ts#1':
    'The ring bound is what keeps instrumentation from becoming its own memory leak.',
  'IMP-117#src/domain/syncConflictExpiry.ts#1':
    'The resolved check is the safety property: expiring an open conflict destroys an undecided choice.',
  'IMP-117#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'A planner nobody calls leaves the log growing forever — the state this entry replaces.',
  'IMP-118#src/components/DevelopmentScreen.tsx#1':
    'User-visible copy must not reintroduce the section title as a page name.',
  'IMP-118#src/components/routes/development.tsx#1':
    'The old settings-section title was the page name by accident; keeping it out of the route table is the point of this entry. The route label moved out of the boot shell with IMP-410.',
  'IMP-119#.github/workflows/ci.yml#1':
    'CI must run the site-identity gate right after the subpath build, while that build is still in dist.',
  'IMP-119#.github/workflows/deploy-pages.yml#1':
    'The Pages deploy must gate on the real base_path it is publishing, not one inferred from source.',
  'IMP-119#package.json#1':
    'The site-identity gate needs a stable npm entry point for CI.',
  'IMP-119#scripts/siteIdentity.ts#1':
    'Every emitted site URL, base path and sitemap date must be resolved from one authored homepage value plus the build base path rather than repository-specific literals.',
  'IMP-119#scripts/verify-site-identity.ts#1':
    'A gate must compare the emitted canonical, robots sitemap, sitemap location and 404 redirect against the build base instead of trusting the token substitution.',
  'IMP-119#vite.config.ts#1':
    'The site-identity plugin must stay registered in Vite so dev HTML and the built public assets share one URL source.',
  'IMP-120#src/components/DevelopmentScreen.tsx#1':
    'The screen file anchors the rename; if it disappears the rest of the renames are dangling.',
  'IMP-120#src/components/routes/development.tsx#1':
    'The route key was the last place the old section title survived in code.',
  'IMP-120#src/domain/developmentGuardrails.ts#1':
    'The guardrails module carries the page policy; it must stay findable under the new name.',
  'IMP-121#src/components/ImportExportHubScreen.tsx#1':
    'The hub reads conflicts from the slice; re-adding the props restarts prop drilling for the next screen.',
  'IMP-121#src/hooks/workspaceStore/syncConflictSlice.tsx#1':
    'The slice is the only place the open-conflict list is derived; losing it re-introduces per-render filtering.',
  'IMP-122#package.json#1':
    'Appending means registry plus regeneration; without the command the documented workflow cannot be followed.',
  'IMP-122#scripts/verify-improvements.ts#1':
    'A ledger checked only for its header still drifts; the improvement verifier must compare the file with the registry render.',
  'IMP-122#scripts/verify-prompts.ts#1':
    'The prompt changelog is generated too — stale prose there is exactly the drift this gate exists to catch.',
  'IMP-122#src/domain/ledgerContract.ts#1':
    'The header, the entry-shape gate and the freshness comparison must stay in one module, or the two ledgers drift apart again.',
  'IMP-123#src/components/ImportExportHubScreen.tsx#1':
    'The hub reads vault state from the slice; reinstating optional vault props restarts prop drilling.',
  'IMP-123#src/hooks/workspaceStore/vaultSlice.tsx#1':
    'The slice is the only place the vault counts are derived; losing it hands the panels back their per-render filtering.',
  'IMP-124#src/components/ImportExportHubScreen.tsx#1':
    'The hub reads sync state from the slice; reinstating optional sync props restarts prop drilling.',
  'IMP-124#src/hooks/workspaceStore/syncStateSlice.tsx#1':
    'The slice is the only place the outbox count is derived; losing it hands the sync panel back its per-render length.',
  'IMP-125#src/hooks/useWorkspaceStore.ts#1':
    'The store must read the memoised selectors; the inline derivation is what this item removed.',
  'IMP-125#src/hooks/workspaceStore/speciesSelectors.ts#1':
    'The rev signature is what makes reuse safe; losing it either drops the memo or serves stale rows.',
  'IMP-126#src/hooks/workspaceStore/restoreOrchestrator.ts#1':
    'All restores share this path, so the flush belongs here rather than in each caller.',
  'IMP-126#src/hooks/workspaceStore/speciesSelectors.ts#1':
    'The generation is the only guard between a restore and a stale list; losing it silently reintroduces the hazard.',
  'IMP-126#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'Imports bypass the restore orchestrator and need their own flush.',
  'IMP-127#src/hooks/__tests__/support/memoryStorageAdapter.ts#1':
    'A shallow adapter that hands back the same object would hide the identity bugs the harness exists to catch.',
  'IMP-127#src/hooks/__tests__/workspaceStoreIntegration.test.tsx#1':
    'Without the jsdom environment or a real render the file silently degrades to the same unit-level coverage it replaces.',
  'IMP-128#src/domain/snapshotChecksum.ts#1':
    'Volatile payload exclusion is what keeps checksum verification from failing every real restore.',
  'IMP-128#src/hooks/workspaceStore/restoreOrchestrator.ts#1':
    'A restore path without the checksum gate only proves the row count survived.',
  'IMP-128#src/hooks/workspaceStore/useOpfsVaultActions.ts#1':
    'Every restore plan must opt into the checksum check, or the default leaves it off.',
  'IMP-129#src/domain/ledgerContract.ts#1':
    'The shape gate must require only the fields every kept prompt version has, and the header must say Supersedes is optional.',
  'IMP-129#src/domain/promptRegistry.ts#1':
    'Prompts must opt in without a Supersedes line and keep the shared `superseded by <entry>` status, or the two ledgers diverge again.',
  'IMP-130#scripts/verify-prompts.ts#1':
    'A helper nothing calls is not a gate — the prompt verifier must run it and fail on it.',
  'IMP-130#src/domain/promptRegistry.ts#1':
    'The formatter falls back to the legacy block whenever the opt-in is incomplete; without this check that fallback is silent again.',
  'IMP-131#README.md#1':
    'The front page is where a new contributor gets the command list; a stale list sends them to a subset of the gates.',
  'IMP-131#docs/README.md#1':
    'The index is only useful if it reaches the contract, the module maps and the generated-file rule.',
  'IMP-131#scripts/README.md#1':
    'The build-dependent gates and the one writing command are exactly the ones people forget.',
  'IMP-131#src/hooks/workspaceStore/README.md#1':
    'The two rules that cause data loss when forgotten, plus the gate that guards the key surface.',
  'IMP-132#src/storage/__tests__/opfsVaultCorruption.test.ts#1':
    'A corrupt backup must fail loudly and an evicted user must still be recognised; both are data-loss paths if untested.',
  'IMP-132#src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts#1':
    'The quota-retry and VersionError-reset branches are the ones that silently regress when an adapter is refactored.',
  'IMP-133#.github/workflows/ci.yml#1':
    'A gate that only runs locally is advice; CI has to fail on prompt drift before a merge lands.',
  'IMP-133#src/domain/improvementRegistry.ts#1':
    'The same hole existed for improvements: without the pinned list, a new entry with no `decidedOn` rendered a legacy block and passed.',
  'IMP-133#src/domain/promptRegistry.ts#1':
    'A new prompt revision must not be able to render legacy by omission; only the pinned IDs may skip the opt-in, and a stale pin must fail.',
  'IMP-134#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'The hub reads three slice contexts; dropping one provider breaks the screen for every caller, and the exporter list is the surface users export through.',
  'IMP-134#src/components/__tests__/tierARecoveryAndEditor.render.test.tsx#1':
    'A recovery or delete that fires without its confirm step is the most expensive rendering regression in the app.',
  'IMP-134#src/hooks/__tests__/speciesSwitch.render.test.tsx#1':
    'Species isolation is the domain invariant; a switch that keeps the old selection leaks one herd into another.',
  'IMP-136#src/storage/sqliteSnapshotReaders.ts#1':
    'The lightweight-photo projection is the difference between a fast boot and a 40 MB snapshot read; it has to stay next to the readers that apply it.',
  'IMP-136#src/storage/webSqliteEntityWrites.ts#1': "IMP-136's entity-write half now names the extracted module where the save/delete methods moved.",
  'IMP-136#src/storage/webSqliteAdapter.ts#1':
    'The adapter must keep delegating snapshot reads and batch mutations instead of growing a second copy of either loop.',
  'IMP-137#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The status line is the first thing a run reports; if it can name only one file, a second open handoff stays invisible.',
  'IMP-137#prompts/resume_backlog_plan_prompt.md#1':
    'The resume path decides when a run is finished, so the all-files scan and the re-scan rule have to live there.',
  'IMP-137#prompts/start_new_backlog_prompt.md#1':
    'The backlog gate is the other place that can start unrelated work while a handoff is still open.',
  'IMP-138#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'Only a click that reaches the download layer proves the exporter runs; asserting the registry list alone would pass with every exporter broken.',
  'IMP-138#vitest.config.ts#1':
    'The ratchet is the only thing that stops an untested module from diluting the render and storage gains; a floor left below the measurement is a silent allowance. These tokens track the latest ratchet, raised with IMP-146.',
  'IMP-139#src/domain/__tests__/improvementRegistry.test.ts#1':
    'The improvement pins need the same ratchet, or a `decidedOn`-less entry passes simply by being added to the list.',
  'IMP-139#src/domain/__tests__/promptRegistry.test.ts#1':
    'The pin list is the only exemption from the opt-in; without a frozen snapshot a new PRM ID can be appended and skip the gate silently.',
  'IMP-140#src/hooks/useWorkspaceStore.ts#1':
    'The store must keep delegating to the controllers rather than re-growing inline CRUD bodies or a second import install order.',
  'IMP-140#src/hooks/workspaceStore/backupImportController.ts#1':
    'A destructive replace must always take the safety snapshot, strip backup bookkeeping and reset sync state; that order only stays correct while there is one implementation of it.',
  'IMP-140#src/hooks/workspaceStore/entityCrudController.ts#1':
    'Every flat collection must write through this one path; a collection that hand-rolls its own queue/revision/outbox order is how the copies drifted apart.',
  'IMP-141#src/hooks/useWorkspaceStore.ts#1':
    'The store must keep spreading the shared bundle into every slice instead of wiring one by hand.',
  'IMP-141#src/hooks/workspaceStore/entityCrudController.ts#1':
    'Cascades must run inside the same queue slot and operations batch as the row that caused them, or a crash between the two writes leaves related rows permanently out of step.',
  'IMP-141#src/hooks/workspaceStore/slicePorts.ts#1':
    'The shared bundle and its key list are the wiring contract; a slice that needs a new shared capability must take it from here, not from the store.',
  'IMP-141#src/hooks/workspaceStore/useShowAndFeedActions.ts#1':
    'Show leg maths stays one helper used by both save and delete (IMP-282).',
  'IMP-142#EXTRACTION_INVENTORY.md#1':
    'The inventory must not advertise deleted shims as available entry points.',
  'IMP-142#src/domain/backupVault.ts#1':
    'The vault must import encoding helpers straight from the engine module; the domain re-export that used to sit in between is gone.',
  'IMP-142#src/domain/importers/universalPedigreeImporter.ts#1':
    'Importers read archive/CSV helpers from the engine codec module, which is what makes the domain layer droppable later.',
  'IMP-143#src/domain/__tests__/improvementRegistry.test.ts#1':
    'Both gates are separate functions, so each needs its own value-validation test rather than one shared expectation.',
  'IMP-143#src/domain/__tests__/promptRegistry.test.ts#1':
    'The rejection has to be asserted, not assumed: the impossible month, the missing February day and the leap day pin the boundary.',
  'IMP-143#src/domain/improvementRegistry.ts#1':
    'The improvement gate needs the same two checks; otherwise only one ledger rejects impossible dates and dangling replacements.',
  'IMP-143#src/domain/ledgerContract.ts#1':
    'A regex-shaped date is not a real date; only a UTC round-trip rejects an impossible month or day while keeping leap days valid.',
  'IMP-143#src/domain/promptRegistry.ts#1':
    'The prompt gate has to validate the value it renders into the heading and resolve `supersededBy`, or a typo becomes a permanent dangling reference.',
  'IMP-144#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'That call sits inside the guarded tail of `refreshDiagnostics`, so a spy on it is the only signal React exposes: an update on an unmounted root is a silent no-op.',
  'IMP-145#scripts/audit-layers.ts#1':
    'The burn-down ledger must stay wired into the layer audit; unwiring it would let component coupling creep back unmeasured.',
  'IMP-145#src/components/PWAInstallButton.tsx#1':
    'The install button must consume the @app port rather than importing the storage layer directly.',
  'IMP-146#src/components/__tests__/screensSmoke.render.test.tsx#1':
    'These five screens carried the bulk of the zero-coverage statements; a mount that silently disappears would take thousands of statements back to unexecuted.',
  'IMP-146#vitest.config.ts#1':
    'Global floors plus per-area floors are what stop a new untested screen from riding on the tested domain layer; a missing area floor reopens that trade.',
  'IMP-147#src/components/SuggestionsBacklogScreen.tsx#1':
    'The screen must keep reading the offline idea list through the @app port rather than importing capturedIdeasStore directly.',
  'IMP-148#src/components/__tests__/animalEditor.render.test.tsx#1':
    'The editor is the only write path for animal records; a suite that stops asserting the save draft or the cancel path would leave that path unverified.',
  'IMP-148#vitest.config.ts#1':
    'The ratchet is the only automated guard that the feed/judge/editor/importer gains cannot be spent by an untested module; the numeric floors live in the newest ratchet entry.',
  'IMP-149#src/hooks/__tests__/storeContract.keys.json#1':
    'The public key stays part of the frozen 200-key surface even though its implementation now lives in barnStore/.',
  'IMP-149#src/hooks/useWorkspaceStore.ts#1':
    'The species save must stay in its own slice; the hook is a composer and must not take the rename cascade back inline.',
  'IMP-150#src/hooks/__tests__/storeContract.keys.json#1':
    'These keys survived a move of their implementation, which is exactly what the frozen snapshot is there to prove.',
  'IMP-150#src/hooks/useWorkspaceStore.ts#1':
    'The notice closures and the sale workflow must stay in their slices; recreating them inline would put the `return {` literal back in the business of building behaviour.',
  'IMP-151#src/components/AsyncErrorToastHost.tsx#1':
    'The toast host must keep reading notices through the port; a direct crashLogger import would restore the UI→storage edge and bypass the injectable.',
  'IMP-151#src/components/CrashErrorBoundary.tsx#1':
    'A class error boundary cannot use a React context, so its diagnostics must go through the module-level port that tests can replace.',
  'IMP-152#src/components/__tests__/developmentConsole.render.test.tsx#1':
    'The phrase gate is the only thing between an operator and a wiped barn; a suite that stops asserting the lock, the wrong-phrase arm and the executed purge would leave that guard unverified.',
  'IMP-152#src/components/__tests__/externalImporterPanel.render.test.tsx#1':
    'Imports are the only way external records enter the barn; the stub keeps the test on the panel contract, and the commit assertion is what proves the parsed preview is what gets merged.',
  'IMP-152#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: per-area thresholds for components and storage must keep existing, because without them the two suites could be deleted while the global gate still passed.',
  'IMP-153#package.json#1':
    'The gate only protects the suite while it is inside `npm run verify`; a standalone script nobody calls catches nothing.',
  'IMP-153#scripts/verify-plans.ts#1':
    'Removing the failure path or the printed fix would let a finished file pass silently again, which is exactly the state this entry exists to prevent.',
  'IMP-154#src/components/AnimalEditorModal.tsx#1':
    'Photo compression is a capability, not a storage call: the editor must keep using the injectable optimiser.',
  'IMP-155#src/components/PrintPreviewModal.tsx#1':
    'Print failures are logged and toasted through the port, which keeps the modal renderable in tests without the offline log store.',
  'IMP-155#src/components/hub/useHubImportActions.ts#1':
    'The import handlers raise their async errors through `getDiagnosticsPort`, so a failed import is recorded in the crash log rather than only toasted.',
  'IMP-156#scripts/ui-storage-coupling-budget.json#1':
    'The ledger is a ratchet: an empty array is the finished state, and any new edge belongs in an @app port instead.',
  'IMP-156#src/components/DevelopmentScreen.tsx#1':
    'The developer console reads storage, OPFS, worker and PWA state through ports, so it renders in tests without the storage layer.',
  'IMP-157#src/components/__tests__/speciesPanels.render.test.tsx#1':
    'These three assertions are the only proof that the clear-notes gate, the tab switch and the harvest form actually render; dropping them would leave the suite counting mounts instead of behaviour.',
  'IMP-157#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, because without them the suites could be deleted while the global gate still passed.',
  'IMP-158#src/App.tsx#1':
    'The shell must keep the home mount and its own skeleton fallback; the screen itself belongs to src/components/routes/home.tsx, so a screen edit no longer re-pins the boot SHA.',
  'IMP-158#src/components/routes/home.tsx#1':
    'A static home import puts the largest remaining screen back in the entry chunk; the home route keeps its lazy declaration in its own module (moved out of the boot shell by IMP-410).',
  'IMP-158#src/domain/improvementRegistry.ts#1':
    'The boot-entry lock only protects the shell while its checksum matches the file; a shell edit that forgets to regenerate this line fails the boot-lock test.',
  'IMP-159#scripts/rehearse-engine-extraction.ts#1':
    'The extraction rehearsal must name the reach-back check, or a framework test can quietly re-acquire a component dependency.',
  'IMP-160#src/components/__tests__/healthAndSettingsPanels.render.test.tsx#1':
    'These assertions are the only proof that the guide filter widens, the identity field writes through and the add-species handoff is consumed; without them the suite would only count mounts.',
  'IMP-160#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the two suites could be deleted while the global gate still passed.',
  'IMP-161#src/storage/webSqliteRuntime.ts#1':
    'A static import of sql.js or its WASM URL puts the 58 KB vendor-sql chunk back in the modulepreload graph and starts the WASM download with the boot shell; both must stay dynamic imports resolved on the first storage call.',
  'IMP-162#src/components/__tests__/reportsJournalBench.render.test.tsx#1':
    'These three assertions are the only proof that the catalog really switches species, the bench writes through its commit callback and the journal filters actually run.',
  'IMP-162#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
  'IMP-163#src/components/__tests__/photoHomeMigration.render.test.tsx#1':
    'These assert the delete confirmation gate, the first-run barn naming write and the migration review step, which are the three irreversible-looking actions in the batch.',
  'IMP-163#src/storage/__tests__/pedigreeOcrGuards.test.ts#1':
    'The SVG refusal is a security guard and the manual-page fallback is the recovery path for an unreadable PDF; losing either assertion leaves both unverified.',
  'IMP-163#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
  'IMP-164#src/engine/storage/__tests__/lanWebRtcTransport.test.ts#1':
    'The handshake, the chunk framing and the not-open guard are the transport contract; without them the tests would only prove the module imports.',
  'IMP-164#src/storage/__tests__/weatherForecast.test.ts#1':
    'The manual-offline branch, the HTTP failure branch and the real cache key are the three places where a silent change would quietly break offline behaviour for users.',
  'IMP-164#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
  'IMP-165#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'This is the only place the rule is stated in full; without the explicit-request clause an agent working in a dev copy treats the live deploy path as scaffolding and deletes or retargets it.',
  'IMP-165#CLAUDE.md#1':
    'The one-line non-negotiables are what inline editors load; dropping this bullet silently narrows the rule back to the long files they never read.',
  'IMP-165#GEMINI.md#1':
    'GEMINI.md is loaded alongside AGENTS.md on every task, so the short form must stay to catch agents that only read the handoff rules.',
  'IMP-166#src/storage/__tests__/weatherForecast.test.ts#1':
    'The tests pin the user-visible copy and the exact browser error shape that triggered the fix, so a message change is a deliberate test edit.',
  'IMP-166#src/storage/weatherForecast.ts#1':
    'Both catch blocks must keep routing through the helper; a direct `err.message` return would bring back the raw browser string the fix exists to remove.',
  'IMP-167#src/components/__tests__/weatherDrawer.render.test.tsx#1':
    'The mount test, the failing-refresh test and the exact Refresh control are the three things that make this a drawer test rather than a copy of the storage test.',
  'IMP-168#src/components/PrintPreviewModal.tsx#1':
    'The modal must keep consuming the feature presenters instead of re-inlining its own copy of the CSS scoping and sanitising rules.',
  'IMP-168#src/features/document-export/printStagePresenters.ts#1':
    'The presenters are the shared contract for printable surfaces; losing either symbol sends the UI back to a component-local copy.',
  'IMP-169#src/components/__tests__/schedulerGantt.render.test.tsx#1':
    'The bar role, the escalation banner button and the manual-delta input are the three interactive surfaces this suite exists to protect.',
  'IMP-169#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the Gantt suite could be deleted while the global gate still passed.',
  'IMP-170#src/features/reminders/reminderSchedule.ts#1':
    'Every delivery channel transports this one pure schedule; if it grows a React hook or a storage import it can no longer run in a worker or a native bridge.',
  'IMP-171#src/components/__tests__/schedulerGantt.render.test.tsx#1':
    'The pixel-to-column constant, the cancel branch and the resize separator are the three pieces that make the drag tests exercise real commit logic instead of a click.',
  'IMP-171#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the pointer-coverage tests could be deleted while the global gate still passed.',
  'IMP-172#src/components/__tests__/schedulerGanttLan.render.test.tsx#1':
    'The port mock, the offer-code input and the connected-only push control are what make this a wiring test of the drawer rather than of the transport.',
  'IMP-172#vitest.config.ts#1':
    'The floors did not move in this change, so the entry only guards that the per-area thresholds still exist.',
  'IMP-173#src/app/ports/reminders.tsx#1':
    'The app layer is the only place allowed to import both halves; losing either import means the schedule and its channel drifted apart.',
  'IMP-173#src/storage/reminderScheduler.ts#1':
    'Delivery must stay a single, watermark-guarded path: a second notifier or an uncapped key ring either double-fires or grows storage without bound.',
  'IMP-174#src/storage/__tests__/crashLogger.test.ts#1':
    'The IDB shim, the synchronous trace write and the quota reclassification are the three behaviours that only exist because a crash destroys the normal async path.',
  'IMP-174#vitest.config.ts#1':
    'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the crash-logger suite cannot be deleted while the gate quietly stops checking anything.',
  'IMP-175#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt#1':
    'The envelope type is the contract with the incoming-file port, and the size cap is what stops a shared multi-gigabyte file from being base64-ed into the bridge.',
  'IMP-175#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt#1':
    'Unique work per reminder key is what keeps a re-sent schedule from stacking duplicate wake-ups; a plain enqueue would fire the same chore twice.',
  'IMP-175#src/app/ports/incomingFile.tsx#1':
    'The port must keep decode logic out of components: file bytes arrive already parsed, once, through the injectable port.',
  'IMP-175#src/native/pedigreeBridge.ts#1':
    'Both halves of the new boundary live on the singleton bridge; losing either leaves the Kotlin side talking to nobody.',
  'IMP-176#src/storage/__tests__/crashLoggerGlobals.test.ts#1':
    'The install call, the rejection listener and the heartbeat key are the three pieces that prove this suite exercises the boot path rather than the helpers alongside it.',
  'IMP-176#vitest.config.ts#1':
    'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the boot-wiring suite cannot be deleted while the gate quietly stops checking anything.',
  'IMP-177#.github/workflows/ci.yml#1':
    'CI must run the README gate too, or the local umbrella is the only place that notices README drift.',
  'IMP-177#package.json#1':
    'A gate without an npm entry point is not run by anyone, and it must stay chained into the umbrella `verify` command.',
  'IMP-177#scripts/verify-readmes.ts#1':
    'Both failure modes and the two leniencies are the whole gate: dropping any of them lets a README silently lose a module or cite a moved file.',
  'IMP-177#src/features/reminders/index.ts#1':
    'The header must keep scheduling and delivery apart and point at the entry that records the split; a barrel that claims delivery is a trap for the next person wiring a channel.',
  'IMP-177#src/utils/README.md#1':
    'The import rule and the two swap files are the facts a reuser cannot infer from the code, which is why the README exists at all.',
  'IMP-178#scripts/verify-readmes.ts#1':
    'The per-layer requirement and the source-only owned set are the two things that stop the covered half of the tree shrinking back to a handful of folders.',
  'IMP-178#src/app/README.md#1':
    'The wiring module and the ports boundary are the whole point of the app layer; without them the README would not describe a composition root.',
  'IMP-178#src/components/README.md#1':
    'The screen catalog and the UI coupling budget are what keep components presentational instead of quietly reaching into storage.',
  'IMP-178#src/domain/README.md#1':
    'The purchase record, the release gate and the registry pointer are the pieces a reuser needs first; losing them makes the domain map useless.',
  'IMP-178#src/hooks/README.md#1':
    'The hook is the only public surface and the slices have their own README; a reader must be sent to both.',
  'IMP-178#src/native/README.md#1':
    'The bridge module and the request/reply correlation rule are the contract the wrappers implement.',
  'IMP-179#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt#1':
    'The shell must validate before it forwards: an unchecked route string reaches the WebView as a query the app may not understand.',
  'IMP-179#src/domain/deepLinkRoutes.ts#1':
    'One allowlist, one guard: a second list in the shell or in the manifest is how the two drift apart and a shortcut starts opening a screen that no longer exists.',
  'IMP-179#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'If the boot branch stops consulting the guard, ?route= silently falls back to the pinned landing screen again — the exact bug this entry fixes.',
  'IMP-180#src/components/__tests__/importExportHubBackupRestore.render.test.tsx#1':
    'The chunk downloader, the inspection worker and the confirm control are the three seams that make this a test of the hub contract rather than of the download or restore implementations.',
  'IMP-180#vitest.config.ts#1':
    'The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.',
  'IMP-181#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The status block is generated from this rule, not from memory: losing the HELD bullet loses the subsection on every future turn.',
  'IMP-181#scripts/verify-plans.ts#1':
    'The hold marker is only worth trusting if a malformed one fails a gate; otherwise a typo silently returns a claimed plan to PENDING.',
  'IMP-182#src/components/__tests__/speciesDashboardHub.render.test.tsx#1':
    'The view-mode trap (no list filter while the scheduler is shown), the birth tray control and the drag reorder callback are the three seams that make this a test of the hub contract rather than a mount smoke test.',
  'IMP-182#vitest.config.ts#1':
    'The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.',
  'IMP-183#src/components/__tests__/pedigreeExplorer.render.test.tsx#1':
    'The parent dialog, the lazy branch boundary and the zoom contract are the three seams that make this a test of the explorer rather than another mount smoke test.',
  'IMP-183#vitest.config.ts#1':
    'The floors this entry earned are now pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the pedigree suite still has to stay in place.',
  'IMP-184#ROADMAP.md#1':
    'The decision has to be readable where the next planner looks, otherwise the deferral gets re-litigated as an unfinished TODO.',
  'IMP-184#scripts/rehearse-engine-extraction.ts#1':
    'The deferral keeps its value only while the isolation gate keeps running; removing that gate would make the extraction estimate a guess again.',
  'IMP-185#AGENTS.md#1':
    'Without the heading, the length cap and the topic-then-plan shape, the line degrades back to long, stale, unlabelled prose that cannot be pasted into a chat title.',
  'IMP-186#AGENTS.md#1':
    'The heading and both literal forms are the whole rule; without the `nothing.` case, models pad a finished job with invented asks, and without the concrete form they revert to "let me know".',
  'IMP-187#src/components/__tests__/herdRegistry.render.test.tsx#1':
    'The select-all path, the two-step delete, the care-log submit and the withdrawal filter are the four contracts this suite exists to protect.',
  'IMP-187#vitest.config.ts#1':
    'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the herd suite still has to stay in place.',
  'IMP-188#package.json#1':
    'The exemption resolves the maintainer from this field, so dropping it would leave the checks exempting nobody while every prompt still claimed to exempt someone.',
  'IMP-188#prompts/preflight/uni/run/core-hygiene.md#1':
    'Track B keeps its shape only if all three survive: the heading that marks item 0, the field it resolves the identity from, and the line that forbids rewriting authorship. Without them the audit can scrub the maintainer out of the repository, or exempt whoever a stale literal happened to name.',
  'IMP-189#prompts/preflight/uni/run/core-hygiene.md#1':
    'The address rule is the whole change: a real city/state pair has to be a finding on its own, it has to name contributors as well as the owner, and it has to stay outside the declared-identity exemption.',
  'IMP-190#prompts/preflight/uni/human-review-needed.md#1':
    'This is the human step that reads commit messages, the most likely place for someone to restate the rules by hand.',
  'IMP-190#prompts/preflight/uni/pf-launcher-uni.md#1':
    'The preamble is the rule every run reads first; if it enumerates its own version, the instructions above the steps disagree with the prompt they point at.',
  'IMP-190#prompts/preflight/uni/run/audit.md#1':
    'The audit is where hygiene is grepped, so it must send the reader to the list; the forbidden terms catch a well-meaning contributor pasting the rules back in.',
  'IMP-190#prompts/preflight/uni/run/core-hygiene.md#1':
    'The prompt has to claim sole ownership of the list and keep both halves that preflight used to duplicate: the address rule and the local-path rule.',
  'IMP-190#prompts/preflight/uni/run/release-check.md#1':
    'The release gate runs last; a local copy of the rules there would drift silently until a release failed for a rule nobody had updated.',
  'IMP-190#prompts/preflight/uni/templates/pf-launcher-uni-clean.md#1':
    'The clean template re-arms the launcher and `preflight:lint` compares the two preambles, so a reset must not restore the duplicated wording.',
  'IMP-191#prompts/preflight/uni/run/core-hygiene.md#1':
    'Without the scope line the track reads as "all data": the sample dataset goes unexamined while a user\\\'s own records look like a finding, which is the one outcome that would make the app worse.',
  'IMP-192#prompts/preflight/uni/manifest/preflight.manifest.json#1':
    'The step entry is what makes the audit run: remove it from the manifest and the launcher simply stops scheduling the single list of safety rules.',
  'IMP-192#prompts/preflight/uni/pf-launcher-uni.md#1':
    'The launcher is what a runner reads first; without the note, the next tidy-up can move the step back behind a release gate and silently switch the audit off again.',
  'IMP-192#prompts/preflight/uni/run/core-hygiene.md#1':
    'The step has to stay the single copy, keep the mate link `preflight:lint` requires, and keep a pass signal a later run can record.',
  'IMP-192#prompts/preflight/uni/run/read/core-hygiene-readme.md#1':
    'The readmate and its prompt must link to each other or the lint gate fails the whole preflight folder.',
  'IMP-193#src/components/PromptsDirectoryScreen.tsx#1':
    'The recursive glob is what puts the preflight prompts on the screen; narrowing it back to `/prompts/*` silently hides twenty-two of them again.',
  'IMP-193#src/domain/__tests__/promptsCatalog.test.ts#1':
    'The inventory test is the only thing that fails when a prompt is added or the glob stops reaching it, so it must name a real preflight step and keep the total pinned. The invariant pins the assertions, not a literal count: a number here drifts on every added prompt and would force a registry edit just to add a step.',
  'IMP-193#src/domain/promptsCatalog.ts#1':
    'One exported predicate decides what the directory lists; if a second, drifting copy of that rule appears, the screen and the disk scanner can disagree about the same folder.',
  'IMP-193#vite.config.ts#1':
    'The disk scanner feeds the Force Refresh path and the shipped `prompts-manifest.json`; a non-recursive scan would make Refresh claim files disappeared.',
  'IMP-194#prompts/preflight/uni/manifest/preflight.manifest.json#1':
    'The manifest is the source of truth the generator and the linter both read; a step still pointing at `run-uni/` would render a launcher that names a file that does not exist.',
  'IMP-194#prompts/preflight/uni/scripts/gen-preflight.mjs#1':
    'The generator writes the launcher, release runner, wiring table and clean template; a stale root silently regenerates them over the old layout.',
  'IMP-194#prompts/preflight/uni/scripts/preflight-lint.mjs#1':
    'The linter is what fails when a step loses its mate readme; pointed at the wrong folder it would pass an empty set and stop protecting anything.',
  'IMP-194#src/domain/__tests__/promptsCatalog.test.ts#1':
    'The inventory test is what notices that the recursive walk stopped reaching the step prompts after a move.',
  'IMP-194#src/domain/promptsCatalog.ts#1':
    'The curated description is keyed by full path; a stale key means the launcher drops back to a scraped summary on the Prompts Directory.',
  'IMP-195#src/components/__tests__/economicsLedger.render.test.tsx#1':
    'The ledger table, the harvest form, the project book and the destructive confirmation are the four contracts this suite exists to protect.',
  'IMP-195#vitest.config.ts#1':
    'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the economics suite still has to stay in place.',
  'IMP-196#package.json#1':
    'The pin is the whole change; a stray downgrade would quietly re-type the tooling against Node 22 APIs and nobody would notice until a new script fails on an API the types never had.',
  'IMP-197#src/components/__tests__/judgeNotebook.render.test.tsx#1':
    'The quick bid patch and the three editors are the contracts this suite exists to protect.',
  'IMP-197#vitest.config.ts#1':
    'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the judge suite still has to stay in place.',
  'IMP-198#package.json#1':
    'The pinned port flag was the lock: it outranks `vite.config.ts`, so changing the port meant editing the script. Keeping the script bare is what makes the config authoritative.',
  'IMP-198#vite.config.ts#1':
    'The env-driven port is the reusability half; the strip plugin is the only place `hmr: false` can be enforced on the page, since Vite injects the client regardless of that flag.',
  'IMP-199#src/sw.ts#1':
    'The literal manifest injection point is what injectManifest searches for, and without it the build fails rather than shipping a worker with an empty precache.',
  'IMP-199#vite.config.ts#1':
    'Both ingress surfaces and the worker strategy they depend on are declared in one place; losing any of them silently removes a way into the app.',
  'IMP-200#src/components/__tests__/feedLedger.render.test.tsx#1':
    'The recall flag save and the two editors are the contracts this suite exists to protect.',
  'IMP-200#vitest.config.ts#1':
    'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the feed suite still has to stay in place.',
  'IMP-201#scripts/verify-improvements.ts#1':
    'A rule the gate never calls is a comment. The call site in the verifier is what makes a duplicate or an eleven-id jump fail `npm run verify`.',
  'IMP-201#src/domain/__tests__/improvementRegistry.test.ts#1':
    'These two neighbouring cases pin the boundary: ten skipped ids pass, eleven fail. Widening the allowance silently would make both expectations meaningless.',
  'IMP-201#src/domain/improvementRegistry.ts#1':
    'The allowance is the whole point: without the exported function the rule is prose again, and without the constant nobody can see the limit without reading the loop.',
  'IMP-201#src/domain/improvements/README.md#1':
    'Authors read this file before touching the registry, so the tolerance has to be where they look, not only in the verifier output.',
  'IMP-202#src/components/__tests__/animalEditor.deep.render.test.tsx#1':
    'The offload prompt, the capacity confirmation and the two-step delete are the irreversible paths this suite exists to protect.',
  'IMP-202#vitest.config.ts#1':
    'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the editor suite cannot outlive the ratchet it earned.',
  'IMP-203#scripts/verify-android.ts#1':
    'The permission footprint is a literal allowlist, so the parked lock can only add USE_BIOMETRIC by editing this list deliberately — a manifest permission added without that edit fails the gate instead of shipping silently.',
  'IMP-204#src/storage/__tests__/quotaRecovery.test.ts#1':
    'These four cases are the decisions this suite exists to protect — which cleanup a failed write triggers (the fallback mirror survives the purge and is deleted only after the retry commits, so a second failure still has a copy), that a non-primary write leaves the fallback alone, that a non-quota abort is not retried, and that a never-granted lock still lets the write through. Deleting or renaming one would drop the proof while the suite still passed.',
  'IMP-205#src/storage/__tests__/schemaMigrations.test.ts#1':
    'These three cases are the contract: every historical version converges, a newer database is never downgraded, and a failed migration still leaves the rows the pre-reset dump would salvage.',
  'IMP-205#src/storage/webSqliteSchema.ts#1':
    'The matrix builds its fixtures from these two exports; without them the test would have to duplicate the ALTER list, and a new migration column could ship without the suite seeing it.',
  'IMP-206#scripts/verify-android.ts#1':
    'The gate is what makes the pointers in both wrapper contracts real: without it the spec could be deleted and the documentation would keep claiming coverage it no longer has.',
  'IMP-206#src/engine/bridge/__tests__/bridgeConformance.test.ts#1':
    'These four cases are the contract: the two-frame export, the legacy fallback that keeps the same request id, id-based correlation when replies arrive out of order, and a broken back handler that cannot swallow the press. Deleting one would drop the proof while the suite still passed.',
  'IMP-206#src/native/pedigreeBridge.test.ts#1':
    'The engine layer cannot name a domain, so the receiving-side origin rules live in the shell adapter suite; these two cases are the acceptance half that the old rejection-only test never proved.',
  'IMP-207#src/storage/__tests__/pwaUpdateManager.test.ts#1':
    'These four are the failure modes that cost data or trust: a double swap, a schema jump taken without a backup, a duplicate reload, and a check that leaves the device while offline. Each maps to one guard in the governor, so deleting one would drop the proof rather than the noise.',
  'IMP-207#src/storage/pwaUpdateManager.ts#1':
    'The suite is only meaningful while those two guards exist: the per-document reload latch and the applying latch are what make the single-reload and single-swap cases true instead of incidental.',
  'IMP-208#scripts/chunk-budget.json#1':
    'The budget file is the ratchet’s data; without the per-chunk ceiling, the precache count and the boot closure in it, the gate would only be checking counts that rarely move.',
  'IMP-208#scripts/verify-chunk-graph.ts#1':
    'The boot allowlist failure, the precache ceiling and the documented re-measure flag are the three parts a future cleanup would most plausibly drop while the visible cycle check kept passing.',
  'IMP-209#src/domain/supportBundle.ts#1':
    'The three markers are the visible half of the contract; deleting a rule while the bundle still builds is the failure mode this pins.',
  'IMP-209#src/storage/__tests__/crashLoggerRetention.test.ts#1':
    'The trim-to-one write and the session-trace fallback are the two memory-pressure paths a cleanup would most plausibly drop, because the friendly cap test still passes without them.',
  'IMP-210#src/components/__tests__/printPreview.controls.render.test.tsx#1':
    'The failure banner, the native-print fallback and the logo entry point are the three paths this suite exists to keep from regressing into a silent no-op.',
  'IMP-210#vitest.config.ts#1':
    'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the preview suite cannot outlive the ratchet it earned.',
  'IMP-211#src/components/__tests__/clientCrm.deep.render.test.tsx#1':
    'The deposit arithmetic, the hand-off toggles and the reminder check-in are the three writes whose silent regression would cost a breeder money, so the suite pins them by value.',
  'IMP-211#vitest.config.ts#1':
    'The component floors are pinned by the newest entry to raise them (IMP-212); this entry proves the gate still declares a components area, so the CRM write-path suite cannot be deleted while the gate quietly stops checking anything.',
  'IMP-212#vitest.config.ts#1':
    'Losing an area glob turns its share of the suite back into global average, which is exactly how one areau2019s gains pay for anotheru2019s gaps.',
  'IMP-212#vitest.config.ts#2':
    'The global numbers are pinned here, once, by the newest entry to raise them: an older entry that also pinned them would break on every raise and train the next hand to edit history instead of reading it.',
  'IMP-213#docs/README.md#1':
    'An ADR that is not on the documentation map is an ADR nobody finds.',
  'IMP-213#docs/decisions/0002-platform-depth-gates.md#1':
    'Those three name the re-measure path, the static Android gate and the coverage floors; losing them turns the page into prose that no longer matches what CI enforces.',
  'IMP-214#src/components/__tests__/externalImporterPanel.deep.render.test.tsx#1':
    'The staging caps, the column remap options and the unresolved-parent toggle are the three review decisions whose silent loss would let an import write records the breeder never approved.',
  'IMP-214#vitest.config.ts#1':
    'A later entry pins the current numbers, so this one only guards the shape: the component floor must keep existing, because without it the importer review-queue suite could be deleted while the global gate still passed.',
  'IMP-215#src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx#1':
    'The rebuild phrase gate, the quota caution and the photo-inclusion checkbox are the three consent points that decide whether private data leaves the device or a destructive rebuild runs.',
  'IMP-215#vitest.config.ts#1':
    'This entry carries the current component floors; without them the diagnostics suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-216#index.html#1':
    'The page title and social tags are what search engines, link previews and the installed PWA show, so the new name has to be there and the old one must not creep back in a later template refresh.',
  'IMP-216#public/404.html#1':
    'The Pages fallback page is the second surface the name appears on, and the improvement registry pins this exact banner as a drift check.',
  'IMP-216#src/app/appConfig.interface.ts#1':
    'This is the single default every screen, export and about dialog reads the app name from; a stale default would rename the app everywhere at once.',
  'IMP-216#src/components/AboutModal.tsx#1':
    'The About dialog is the in-app identity statement a breeder sees when checking the version, so it must carry the current name.',
  'IMP-216#src/storage/sqliteIdbPersistence.ts#1':
    'The canonical name is the only database the app opens; IMP-257 retired the pre-rename copy path once the owner confirmed no install has ever held data under the old name.',
  'IMP-217#src/app/appConfig.interface.ts#1':
    'The app slug is an internal identity that no screen renders, so it is clipped to `pedigree` instead of carrying a product name (IMP-219).',
  'IMP-217#src/app/pedigreeAppWiring.ts#1':
    'The iCalendar producer id is the one brand string with no space in it, so both a text search and a naive replace missed it. IMP-222 clipped it the rest of the way to `pedigree`, and the old spelling stays forbidden so the content name cannot return.',
  'IMP-217#src/components/development/RuntimeSyncWorkspace.tsx#1':
    'This sentence is why the sweep was needed: the name was split over two JSX lines, so a line-based rename walked past it. The forbidden token catches the exact shape coming back.',
  'IMP-217#src/domain/importers/csvStarterTemplate.ts#1':
    'A starter template lands in the user downloads folder under this name, so it is public branding rather than an internal id — the class of identifier IMP-219 deliberately leaves carrying the product name.',
  'IMP-217#src/storage/vetDocsFolder.ts#1':
    'The File System Access picker id is only a key the browser remembers, never text on screen, so it takes the short `pedigree-` clip (IMP-219).',
  'IMP-218#src/domain/calendarExport.ts#1':
    'Both are identity keys: once a device or Google account has synced an event, changing them makes the next sync create a duplicate instead of updating it. They were renamed once, before any install synced a calendar (IMP-219), and must not move again.',
  'IMP-218#src/domain/encryptedExport.ts#1':
    'Passphrase-encrypted archives are the hardest files to recover by hand, so the envelope value stays declared in one place; the pre-rename spelling was deleted in IMP-229 because no encrypted file from this app has ever existed outside it.',
  'IMP-218#src/domain/formatTags.ts#1':
    'Writers and readers go through the canonical prefix and this one matcher; IMP-257 deleted the pre-rename prefix because no backup was ever written under it.',
  'IMP-218#src/storage/localSyncChannels.ts#1':
    'The sync database is renamed by copy, while the BroadcastChannel is renamed outright because two tabs of the same build only ever need to agree with each other.',
  'IMP-218#src/storage/sqliteIdbPersistence.ts#1':
    'The herd database opens under one name only; IMP-257 removed the copy-from-legacy path because no device has ever written the pre-rename database.',
  'IMP-219#src/domain/__tests__/binder.test.ts#1':
    'A downloaded archive filename stands for what the user sees in their downloads folder, so the test fixture keeps the branded spelling.',
  'IMP-219#src/domain/calendarExport.ts#1':
    'The UID domain and event-id salt are identity keys, renamed once here before any install synced a calendar; the forbidden tokens stop the old keys coming back and duplicating events.',
  'IMP-219#src/domain/formatTags.ts#1':
    'Writers and readers share the one short prefix, so export and import cannot drift apart; the pre-rename spelling is gone entirely (IMP-257).',
  'IMP-219#src/domain/importers/csvStarterTemplate.ts#1':
    'This is the boundary marker: a user download keeps the product name while internal ids are clipped, so a future sweep must not clip this one too.',
  'IMP-219#src/storage/sqliteIdbPersistence.ts#1':
    'The herd database has one declaration and one on-disk name; the pre-rename name it used to copy from was retired in IMP-257.',
  'IMP-220#src/domain/__tests__/binder.test.ts#1':
    'The suite is the only place that pins the generated download filename and the automatic ZIP inclusion, so it moves and stays asserted with the module.',
  'IMP-220#src/domain/binder.ts#1':
    'The module, its public types and its generator are the identifiers every other layer imports; the forbidden spellings are exactly what this rename exists to remove.',
  'IMP-220#src/domain/exporters/registry.ts#1':
    'The exporter id is what the hub runs and what every result reports back, so the descriptor and its payload return must keep the same short id.',
  'IMP-221#src/components/routes/bench.tsx#1':
    'The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.',
  'IMP-221#src/components/routes/journal.tsx#1':
    'The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.',
  'IMP-221#src/domain/alerts.ts#1':
    'Species alert evaluation is imported by the dashboard through this module path, so the file keeps its evaluator and loses the content prefix.',
  'IMP-221#src/domain/bench.ts#1':
    'The quick-tap presets and focus modes are what the bench screen and store call, so both the module and its constants must keep the clipped names.',
  'IMP-221#src/domain/journal.ts#1':
    'The journal engine and the entry type it reads name the same feature; a half-rename leaves the store importing a module path that no longer exists.',
  'IMP-221#src/domain/scheduler.ts#1':
    'The Gantt timeline model and its summary are consumed by the scheduler drawer and the store; the forbidden spellings are the content names this entry removes.',
  'IMP-222#docs/contracts/store-contract.md#1':
    'The renamed contract doc keeps its declared key count and the changelog line that explains the bench key rename, so the gate still proves the snapshot is intentional.',
  'IMP-222#scripts/verify-contract-changelog.ts#1':
    'The gate resolves the snapshot and the doc by literal path; renaming the artifacts without moving the constants turns the contract check into a missing-file failure.',
  'IMP-222#src/app/pedigreeAppWiring.ts#1':
    'The modular wiring builds the second ICS feed; it must match the calendar engine on the producer id and on the exported builder name.',
  'IMP-222#src/domain/calendarExport.ts#1':
    'The producer id, the event UID prefix and the Google event-id salt are the calendar identity keys; all three now carry the bare `pedigree` token and the old spellings must not come back, because a second rename duplicates already-synced events.',
  'IMP-222#src/domain/exporters/registry.ts#1':
    'The hub builds the multi-task ICS filename here; it must use the same neutral token as the single-task hint, or the same calendar exports under two naming schemes.',
  'IMP-223#src/domain/__tests__/modularLayerArchitecture.test.ts#1':
    'The widened pattern and the feature-folder audit are the durable part of this sweep: without them the next plural or species word leaks in exactly as animals did.',
  'IMP-223#src/engine/index.ts#1':
    'The engine entry header is the first thing a reader or extractor sees; it must state the domain-free promise without using a domain word, and the plural is what slipped through before.',
  'IMP-224#src/app/pedigreeAppWiring.ts#1':
    'The app must consume the domain format constant, not own a second literal; IMP-229 then deleted the pre-rename tag entirely, so the app reads exactly one value.',
  'IMP-224#src/domain/encryptedExport.ts#1':
    'This module is the only place the envelope value is written down; IMP-229 removed the pre-rename tag once the owner confirmed no encrypted file from this app has ever existed outside it.',
  'IMP-224#src/domain/syncAndExports.ts#1':
    'The Evans printable is the only generator that abbreviated the output format and reversed the noun order; keeping the rename stops the family from splitting again.',
  'IMP-224#src/features/backup-vault/portableVault.ts#1':
    'The portable-vault envelope tag is a persisted id that used the reserved word core; it was never released, so it is safe to keep on the layer vocabulary rather than the old core prefix.',
  'IMP-225#src/components/HelpDocumentationModal.tsx#1':
    'The help tab is user-facing, so "Core Features" could read as a Core Pedigree surface; the filter id moved with the label so the two cannot drift apart.',
  'IMP-225#src/domain/moduleCatalog.ts#1':
    'The catalog bucket names render into MODULES.md and gate the framework set; leaving core in the bucket ids would put the reserved word back in generated docs on the next regeneration.',
  'IMP-225#src/engine/README.md#1':
    'The engine README is what an extractor reads first; its title is the one line that must not reinstate the reserved word as the layer name.',
  'IMP-225#src/engine/primitives/index.ts#1':
    'The engine barrel is the import surface every layer uses; the module must stay on the engine vocabulary or the old name returns through the barrel.',
  'IMP-225#src/engine/storage/lanWebRtcTransport.ts#1':
    'These are the engine defaults only; the production domain channel passes its own chunk kind, so this rename is invisible on the wire and must not silently come back.',
  'IMP-225#src/engine/storage/resilientStorageAdapter.ts#1':
    'One bundle tag, written and read: IMP-259 deleted the pre-rename reader once the owner confirmed no export exists to restore from.',
  'IMP-226#src/components/DevelopmentScreen.tsx#1':
    'Both async refreshers set state after an await; without the guard a resolved promise can dispatch into an environment that no longer exists, which is exactly the unhandled rejection the coverage run caught.',
  'IMP-227#src/components/PrintPreviewModal.tsx#1':
    'This module writes the stage element and reads the accent-ink marker, so producer and reader must be renamed together or colour-accurate printing silently turns off.',
  'IMP-227#src/components/SpeciesDashboardScreen.tsx#1':
    'These row ids are only looked up by `getElementById` and the scroll-into-view helper, so a divergence between the id and the lookup fails silently rather than throwing.',
  'IMP-227#src/domain/shareablePedigreeCard.ts#1':
    'The generated card carries its own inline stylesheet and class names; a half-renamed pair renders an unstyled name line with no other symptom.',
  'IMP-227#src/index.css#1':
    'The token declarations and the print-stage rules are the anchor for 5,000-odd references; a single reverted token silently falls back to no colour, which no compiler catches.',
  'IMP-227#src/storage/README.md#1':
    'The README named a contract that never existed; an extractor reading it would look for a type the tree does not export.',
  'IMP-228#src/domain/__tests__/syncAndExports.test.ts#1':
    'The date slug parameter exists so the name can be asserted without freezing the clock; an untested builder is how a template rename goes unnoticed.',
  'IMP-228#src/domain/exporters/registry.ts#1':
    'An exporter that builds its own template is how the Evans name drifted from the family once already; the registry should call the document module, not re-derive the name.',
  'IMP-228#src/domain/syncAndExports.ts#1':
    'The builder must live with the generator it names, so a change to the document and a change to its file name land in one file.',
  'IMP-229#src/app/pedigreeAppWiring.ts#1':
    'The app-level ZIP extractor is the path a user actually hits when restoring an encrypted backup, so it must not carry a second tag the domain layer no longer defines.',
  'IMP-229#src/domain/encryptedExport.ts#1':
    'The envelope value is declared once and read once; keeping a second accepted tag here is how the deletion silently reacquires a compatibility path nobody needs.',
  'IMP-230#src/components/__tests__/breedingScreen.deep.render.test.tsx#1':
    'The duplicate-tattoo override, the stale-chore shift flag and the average-vs-total milestone mode are the three decisions whose silent loss would write wrong herd records or leave scheduled chores on the wrong dates.',
  'IMP-230#vitest.config.ts#1':
    'This entry carries the current component floors; without them the breeding suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-231#src/domain/models.ts#1':
    'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
  'IMP-231#src/domain/workspaceBackupParsing.ts#1':
    'The workspace-vocabulary rename is only safe if the reader accepts both names and a real boolean for the onboarding flag; anything stricter drops an existing workspace\\\\\'s name on restore.',
  'IMP-231#src/storage/opfsStorage.ts#1':
    'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
  'IMP-231#src/storage/sqliteRowMappers.ts#1':
    'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
  'IMP-232#.github/workflows/deploy-pages.yml#1':
    'Any push trigger - `main` or `release` - turns a commit into a live publish; publishing is a manual press because this copy becomes the release branch.',
  'IMP-233#src/domain/models.ts#1':
    'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
  'IMP-233#src/domain/workspaceBackupParsing.ts#1':
    'A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import. The reader moved here with IMP-475, so the pin follows the code.',
  'IMP-233#src/storage/opfsStorage.ts#1':
    'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
  'IMP-233#src/storage/sqliteRowMappers.ts#1':
    'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
  'IMP-234#src/hooks/__tests__/storeContract.keys.json#1':
    'The snapshot is the consumer-facing half of the contract; renaming the file must never edit this content.',
  'IMP-234#src/hooks/__tests__/storeContract.test.ts#1':
    'The gate parses the hook literal by path; if the path and the snapshot drift apart the gate silently compares two empty sets and stops protecting the 200 keys.',
  'IMP-234#src/hooks/useWorkspaceStore.ts#1':
    'Consumers type against the exported store shape and the folder path; a leftover old import or type name re-splits the surface the contract snapshot protects.',
  'IMP-235#.github/workflows/build-android-apk.yml#1':
    'The APK ships the bundle this job builds; a different Node major here is a different bundle from the one CI verified.',
  'IMP-235#.github/workflows/ci.yml#1':
    'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
  'IMP-235#.github/workflows/preflight.yml#1':
    'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
  'IMP-235#.github/workflows/release.yml#1':
    'The release build must run on the same major the app is compiled and tested against, and that major lives in `.nvmrc`.',
  'IMP-235#.github/workflows/reusable-android-apk.yml#1':
    'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
  'IMP-235#.github/workflows/reusable-build.yml#1':
    'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
  'IMP-235#.github/workflows/reusable-release.yml#1':
    'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
  'IMP-235#.github/workflows/security-audit.yml#1':
    'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
  'IMP-235#.nvmrc#1':
    'The single declaration of the Node.js major every workflow, editor and local shell resolves; it has to match the `@types/node` major the app compiles against.',
  'IMP-236#src/components/__tests__/healthReferencePanel.deep.render.test.tsx#1':
    'The PDF read path, the scan cap and the direct-file picker are the three surfaces that touch a user device outside the app database; losing their tests would leave copy and delete paths unguarded.',
  'IMP-236#vitest.config.ts#1':
    'This entry carries the current component floors; without them the health reference suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-237#ARCHITECTURE.md#1':
    'These two lines are the first description of the domain models and the storage contract a contributor reads; a stale or invented type name sends them looking for a symbol that is not in the tree.',
  'IMP-237#EXTRACTION_INVENTORY.md#1':
    'The inventory is the extraction map; a contract name that does not exist makes the extraction read as if the storage boundary were already branded.',
  'IMP-238#src/domain/__tests__/herdBossPhotoStaging.test.ts#1':
    'The two folder paths are the regression for the shared-photo defect; the deferred-sample list and the missing-archive warning are the counters that stop a lost photo from being silent.',
  'IMP-238#src/domain/importers/herdBossRunState.ts#1':
    'Removing this guard silently restores one image being staged onto two animals as their primary photo, which no other test notices.',
  'IMP-238#vitest.config.ts#1':
    'The domain floors this slice raised, and the global floors it measured against, pinned once in the newest entry so a later ratchet edits one place; older entries carry shape tokens.',
  'IMP-239#src/domain/__tests__/herdBossMergePreview.test.ts#1':
    'These four strings are the merge match, the contradiction naming, the photo note and the castration note; without them a re-import can duplicate or overwrite a breeder record silently.',
  'IMP-240#src/components/__tests__/speciesEditorModal.deep.render.test.tsx#1':
    'The breed-override save, the empty-species removal gate and the confirmed delete are the three writes that change schedules or remove a species; a renamed button should fail the suite rather than let those paths go unexercised.',
  'IMP-240#vitest.config.ts#1':
    'This entry carries the current component floors; without them the species editor suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-241#src/storage/__tests__/schemaMigrations.test.ts#1':
    'The matrix is the only proof that a pre-rename database survives; if the fixtures stop being built with the old names the rename path is never exercised again.',
  'IMP-241#src/storage/sqliteSchema.ts#1':
    'This DDL is shared with the native SQLite adapters; a legacy table name reappearing here would create an empty table beside the renamed one and silently empty a herd.',
  'IMP-241#src/storage/webSqliteSchema.ts#1':
    'The rename must run before the DDL, must be existence-guarded so a second boot is a no-op, and must invalidate the column cache or the ALTER pass re-adds a column that already exists.',
  'IMP-242#src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx#1':
    'The adapter delegation, the offloaded-parent hydration and the depth clamp are the three ways this loader can show the wrong pedigree; removing any of them is silent.',
  'IMP-242#vitest.config.ts#1':
    'Shape tokens, not numbers: this slice established that the hooks area carries its own floor, and the newest entry that raises it owns the value. Deleting the block is what this catches.',
  'IMP-243#src/sw.ts#1':
    'Without the runtime route the excluded chunks would be uncacheable, so the panel would need a network on every open rather than only the first.',
  'IMP-243#vite.config.ts#1':
    'The exclusion is the saving; dropping either pattern puts ~700 KiB of ledger prose back into every install.',
  'IMP-244#src/hooks/__tests__/backupSyncFolderActions.test.tsx#1':
    'These are the four outcomes a breeder acts on — where backups land, a refused permission, a folder needing re-authorization and a failing flush; removing any leaves a false belief that backups were copied.',
  'IMP-244#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-245#src/components/__tests__/developmentScreen.deep.render.test.tsx#1':
    'The canary, the destructive arming gate and the validated diagnostic trigger are the three controls that can misreport storage health or erase data; a renamed control should fail the suite rather than silently stop being exercised.',
  'IMP-245#vitest.config.ts#1':
    'This entry carries the current component floors; without them the developer console suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-246#src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx#1':
    'The goal-curve write, the cohort preset and the litter-outcome handoff are the three actions here that change stored data or navigate away; a renamed control should fail the suite rather than stop being exercised.',
  'IMP-246#vitest.config.ts#1':
    'This entry carries the current component floors; without them the growth lab suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-247#src/components/__tests__/journalScreen.deep.render.test.tsx#1':
    'Creating an entry, resetting a dead-end filter and confirming a delete are the three paths here that write or destroy stored data; a renamed control should fail the suite rather than stop being exercised.',
  'IMP-247#vitest.config.ts#1':
    'This entry carries the current component floors; without them the journal suite could be deleted while the gate still passed at the old, lower numbers.',
  'IMP-248#src/domain/bench.ts#1':
    'These two titles are written into saved care logs, so they are the strings most likely to be restored by a well-meaning copy-paste from an old branch.',
  'IMP-248#src/domain/models.ts#1':
    'The workspace default and the task category are persisted values; if either drifts back to the old content word a fresh database starts with vocabulary the rest of the product no longer uses.',
  'IMP-248#src/domain/pedigreePrintStyles.ts#1':
    'The print presets are shown in the style picker and stamped into generated documents; a rename that misses them leaves the old word on every printed pedigree.',
  'IMP-249#src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx#1':
    'These four are the sentences a breeder acts on when Google is unreachable, offline, or only partly saved; losing one leaves the fallback untested and the calendar silently empty.',
  'IMP-249#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-250#src/components/BenchScreen.tsx#1':
    'The eyebrow and the filter label are the two pieces of Bench copy that named a show order and a building; a revert would quietly restore both.',
  'IMP-250#src/components/settings-sync/SettingsOverviewPanel.tsx#1':
    'The status ribbon previously labelled the active species as the active workspace, which is a wrong fact rather than a style choice.',
  'IMP-251#src/hooks/__tests__/archivedHerdBundles.test.tsx#1':
    'A restore that cannot read its bundle, a deleted archive, and the stubs that point at it are the three ways an offloaded herd is lost or resurrected; all three are pinned here.',
  'IMP-251#src/hooks/__tests__/platformImportApply.test.tsx#1':
    'The receipt is the only record of what an import took in, and the refusal path is what proves the barn is left untouched; losing either leaves the write untested.',
  'IMP-251#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-252#src/hooks/__tests__/photoMaintenanceActions.test.tsx#1':
    'These three are the no-op answers a breeder sees most often; if one changes the panel would claim work it did not do, so each is pinned.',
  'IMP-252#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-253#android-wrapper/app/src/main/AndroidManifest.xml#1':
    'Without these filters the exported activity only answers the launcher, so IncomingFileBridge never runs no matter what the user taps in Files or the share sheet.',
  'IMP-253#scripts/verify-android.ts#1':
    'The static check is the thing that would have caught the missing filters; dropping it re-opens the same silent gap.',
  'IMP-254#src/hooks/__tests__/taskAndCareLogWrites.test.tsx#1':
    'The two failure messages are what a breeder sees when a save is refused, and the receipt is what confirms the log landed; losing any of them would leave the refusal path untested.',
  'IMP-254#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-255#src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx#1':
    'The merge receipts and the empty-sync answer are what tells a breeder whether their other device reached this barn; losing them leaves delta sync untested in both directions.',
  'IMP-255#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-256#src/hooks/__tests__/speciesAdminWrites.test.tsx#1':
    'The two refusals are what protects a barn from losing a species with records and from losing its last species; the migration receipt is the only confirmation that the right animals moved.',
  'IMP-256#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-257#src/app/pedigreeAppWiring.ts#1':
    'The portable vault is the widest restore path; accepting the retired tag again would re-introduce the compatibility branch this change removed.',
  'IMP-257#src/domain/formatTags.ts#1':
    'One canonical prefix and one matcher is what keeps every writer and reader of backups, vaults, cohorts and canaries on the same tag.',
  'IMP-257#src/storage/capturedIdeasStore.ts#1':
    'Captured ideas are the one store a user writes without noticing; the old database name coming back would send new writes to a name the app no longer reads.',
  'IMP-257#src/storage/sqliteIdbPersistence.ts#1':
    'The main database opens under its canonical name only; a legacy constant or a copy-from hop here is what would reopen the old spelling.',
  'IMP-258#package.json#1':
    'A gate nobody runs protects nothing: the npm script is what puts it inside `npm run verify` and the CI chain.',
  'IMP-258#src/domain/namingPolicy.ts#1':
    'The rule has to exist with its archive exemption and marker intact; deleting or hollowing it out would let the retired spelling return unnoticed.',
  'IMP-259#src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx#1':
    'The repair receipt is the only confirmation that fixes were applied without data loss, the purge receipt is the only statement of what survived a cache wipe, and the failed-reset message is what proves a refused factory reset leaves the barn intact.',
  'IMP-259#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-260#src/domain/namingPolicy.ts#1':
    'The three exemptions live in one tested module; losing the marker or the archive path would either block history or widen the gate.',
  'IMP-260#src/engine/storage/resilientStorageAdapter.ts#1':
    'The portable bundle is written and read under one tag; accepting the pre-rename tag would restore data this app never produced.',
  'IMP-260#src/storage/localSyncChannels.ts#1':
    'One folder-handle key and one meta key: a fallback reader for a build that never shipped is dead compatibility surface.',
  'IMP-261#scripts/chunk-budget.json#1':
    'The boot ceilings must not move with the data allowance: a raise there would let a shared-sanitizer import pull `fflate` into the boot path silently, which is exactly the regression the Q1 attempt hit.',
  'IMP-262#src/domain/ledgerContract.ts#1':
    'Both ledgers must clip through one helper; a second copy of the sentence-boundary rule is how the two generated logs drift apart again.',
  'IMP-263#src/domain/feedInventory.ts#1':
    'The import is the fix and the local definition is the regression: a private escaper here silently drops the formula-injection guard from the feed ledger again.',
  'IMP-263#src/engine/codecs/csvCells.ts#1':
    'This module exists because it has no dependencies: adding a ZIP, DOM or Node import here re-inflates the boot closure that made the original one-line fix impossible.',
  'IMP-264#src/App.tsx#1':
    'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
  'IMP-264#src/components/routes/index.tsx#1':
    'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
  'IMP-265#src/domain/growthAnalytics.ts#1':
    'Growth charts must read the same date contract as reports, not a copy.',
  'IMP-265#src/domain/models.ts#1':
    'One parser, one contract: `null` for anything that is not a real calendar date.',
  'IMP-265#src/domain/pedigreeAnalytics.ts#1':
    'Pedigree age maths must read the same date contract as reports, not a copy.',
  'IMP-265#src/domain/reportGenerators.ts#1':
    'A local copy here is what dropped `.trim()` and split report ranges from analytics.',
  'IMP-266#src/components/GrowthAndSurvivalLab.tsx#1':
    'The suppressed-dependency reset is the bug this hook removed; a re-added disable is a regression.',
  'IMP-266#src/utils/useSpeciesReset.ts#1':
    'The ref is why no caller needs a suppression: listing `reset` instead would re-run the reset on every render.',
  'IMP-267#src/storage/opfsStorage.ts#1':
    'A corrupt index must read as "rebuild me", not as an empty archive list — the comment is the only place that distinction is written down.',
  'IMP-268#src/engine/storage/nativeBridgeStorageAdapter.ts#1':
    'The native bridge has no flush or close, and the iOS path must say so rather than appear to buffer.',
  'IMP-268#src/engine/storage/storageAdapter.interface.ts#1':
    'A flag without the helper invites a direct `adapter.flush` probe again; the pair is what makes the absence loud.',
  'IMP-269#src/domain/batchPrint.ts#1':
    'Five of the 21 builders live here; an inlined doctype means one pipeline quietly left the shared shell.',
  'IMP-269#src/domain/binder.ts#1':
    'The binder carries the largest CSS block and the conditional accent-ink meta line; both must go through the shell unchanged.',
  'IMP-269#src/engine/render/htmlDocument.ts#1':
    'The shell must keep inserting styles and body verbatim and stay import-free: a dependency here is pulled into boot through the two boot-resident exporters.',
  'IMP-269#vite.config.ts#1':
    'The shell must stay grouped into the existing boot chunk: as a standalone shared module it adds a boot chunk and 1 KiB, which is what the guardrail exists to prevent.',
  'IMP-270#src/hooks/useWorkspaceStore.ts#1':
    'A reintroduced inline `addCareLog` copy would silently diverge from the cascade the slice tests pin.',
  'IMP-270#src/hooks/workspaceStore/useCareLogActions.ts#1':
    'The weight/leg cascade lives beside the care-log write only because these three actions are the only writers of both.',
  'IMP-271#src/hooks/useWorkspaceStore.ts#1':
    'An inline card-mover again would bypass the shared boundary check that keeps no-op moves from writing.',
  'IMP-271#src/hooks/workspaceStore/useSpeciesOrdering.ts#1':
    'One move rule only: `moveItemInOrder` is the only place the boundary math may live, and its no-op return stays `null` so a boundary move writes nothing.',
  'IMP-272#src/hooks/useWorkspaceStore.ts#1':
    'A second inline settings-writer would drift from the tested protocol (rev bump, outbox diff, both snapshot copies).',
  'IMP-272#src/hooks/workspaceStore/useSettingsActions.ts#1':
    'The ref alone is not enough: settings must also reach the rendered tree, and the one line that does it is easy to lose in a rewrite.',
  'IMP-273#src/hooks/useWorkspaceStore.ts#1':
    'A second inline delete would bypass the safety snapshot and the pin cleanup that the removal path owns.',
  'IMP-273#src/hooks/workspaceStore/useSpeciesProfileWrites.ts#1':
    'Removal must keep its records guard, and the slice may never import from the store it is split out of — that is the cycle the narrowed `goHome` port exists to avoid.',
  'IMP-274#scripts/chunk-budget.json#1':
    'Without the declaration the registry prose silently re-enters the code budgets and the per-entry raise treadmill returns.',
  'IMP-274#scripts/verify-chunk-graph.ts#1':
    'The exclusion must stay implemented — and declaring no data chunk is an error, not a default — or the split is cosmetic.',
  'IMP-275#vite.config.ts#1':
    'Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.',
  'IMP-276#docs/plans/suggestions-backlog.md#1':
    'The line-1 marker is what keeps an automated sync from deleting the file; the note is what keeps a human from clearing it.',
  'IMP-277#src/storage/__tests__/crashLoggerWritePruning.test.ts#1':
    'Both limits need a test that keeps logging inside one session — a boot-time prune passes a weaker test.',
  'IMP-277#src/storage/crashLogger.ts#1':
    'Without the write counter the prune runs only at boot and on a config change, so a long session grows past the cap again.',
  'IMP-278#src/hooks/useWorkspaceStore.ts#1':
    'A second inline migration would skip the safety snapshot and the selection cleanup the slice owns.',
  'IMP-278#src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts#1':
    'A whole-species rewrite must take the safety snapshot first and never import the store it was split out of.',
  'IMP-279#src/hooks/useWorkspaceStore.ts#1':
    'A second inline conflict handler would write the animal without the summary recomputation the slice owns.',
  'IMP-279#src/hooks/workspaceStore/useEntityAdapters.ts#1':
    'The conflict and location writes must stay plain port-driven functions that never import the store they were split out of, or the test path and the store path drift apart again.',
  'IMP-280#src/hooks/useWorkspaceStore.ts#1':
    'A second inline task save would drop the calendar hand-off or the queue/revision/outbox order the controller guarantees.',
  'IMP-280#src/hooks/workspaceStore/useBreedingAndTasks.ts#1':
    'The calendar hand-off only exists on a new dated chore; loosening that condition would re-offer every saved chore to the calendar, and the export path must stay one shared function.',
  'IMP-281#src/hooks/workspaceStore/useSpeciesDataActions.ts#1':
    'The three purges must stay named exports so the coverage suite can drive them without mounting the store.',
  'IMP-281#src/hooks/workspaceStore/useTaskCalendarActions.ts#1':
    'Splitting the calendar surface must not move delivery back into the store.',
  'IMP-282#src/hooks/workspaceStore/collectionBackupImportActions.ts#1':
    'The archive import must stay reachable from the split hook module; moving it out of the store without this export would quietly drop .zip restore.',
  'IMP-282#src/hooks/workspaceStore/collectionFinanceActions.ts#1':
    'Every collection save still goes through the same revision → outbox → reload order; backup import must stay in this slice so it keeps using the same queue.',
  'IMP-282#src/hooks/workspaceStore/useShowAndFeedActions.ts#1':
    'A show placement and its leg deltas must stay one action, so a save can never publish legs that disagree with the placement.',
  'IMP-282#src/hooks/workspaceStore/useSyncActions.ts#1':
    'The delta import is the only writer of remote operations and the pre-upgrade backup is the only path that verifies before it promises safety.',
  'IMP-283#src/App.tsx#1':
    'The guarded `route` is what stops a hidden screen rendering (and fetching its chunk); without it the store route wins the first render.',
  'IMP-283#src/app/ModuleHider.ts#1':
    'One predicate is what makes a hidden module disappear everywhere; a second route list in the shell is how a card and a shortcut end up disagreeing.',
  'IMP-283#src/components/SpeciesDashboardScreen.tsx#1':
    'Cards and hub blocks are the loudest surface: a hidden module that still shows a card sends the owner to a screen the app will bounce back from.',
  'IMP-283#src/components/herd/HerdCareJournal.tsx#1':
    'The animal page is the second place a vet asks for a care guide; a hidden library must not leave a launcher that opens nothing.',
  'IMP-283#src/components/settings-sync/SettingsOverviewPanel.tsx#1':
    'Settings exposes the library twice (header action and backup section); gating only one leaves a second door into a hidden module.',
  'IMP-283#src/domain/deepLinkRoutes.ts#1':
    'A `?route=` link to a shelved screen must be rejected at resolution, before the shell has a route to normalise.',
  'IMP-284#.github/workflows/deploy-pages.yml#1':
    'The live Pages workflow must keep Bun and its site-identity step: an npm/Node switch is what broke Pages builds before.',
  'IMP-284#scripts/verify-pages-publication.ts#1':
    'The gate must keep requiring Bun, the Pages deploy action and a real manual dispatch trigger, or the guardrail can be emptied while still passing.',
  'IMP-285#scripts/chunk-budget.json#1':
    'This is the newest measurement; the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.',
  'IMP-285#src/hooks/__tests__/diagnosticsMaintenance.test.ts#1':
    'The orphan-prune and cache-recovery paths are the only proof those destructive branches stay exercised.',
  'IMP-285#src/hooks/useWorkspaceStore.ts#1':
    'The store must delegate maintenance to the slice and keep the reset-selection wiring, or a clean rebuild leaves a stale selected animal.',
  'IMP-285#src/hooks/workspaceStore/useDiagnosticsMaintenance.ts#1':
    'The destructive actions, their safety backup and the clean-rebuild path must stay in the slice; dropping the port would push adapter calls back inline.',
  'IMP-286#scripts/chunk-budget.json#1':
    'Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.',
  'IMP-286#src/hooks/__tests__/speciesSelection.test.ts#1':
    'These fixtures are the only proof that a non-species route returns empty collections and that a duplicate tattoo counts as an active conflict.',
  'IMP-286#src/hooks/useWorkspaceStore.ts#1':
    'The store must delegate species derivation and keep the public route/type re-export, or screens importing WorkspaceRoute from the store break.',
  'IMP-286#src/hooks/workspaceStore/useSpeciesSelection.ts#1':
    'The three builders are the only place species isolation and the COI targeting rules live; inlining them back into the store removes the tests that pin them.',
  'IMP-286#src/hooks/workspaceStore/workspaceRoutes.ts#1':
    'Route vocabulary must stay a leaf module; importing it from the store would close the slice-to-store cycle again.',
  'IMP-287#src/App.tsx#1':
    'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
  'IMP-287#src/app/ModuleHider.ts#1':
    'The legacy switches must stay a render of the registry; a second hardcoded `enabled: true` is how a hidden module keeps answering on.',
  'IMP-287#src/components/__tests__/moduleGating.render.test.tsx#1':
    'The sweep is the proof that hiding is category-blind; it fails the moment a registration is exempted or the two switches drift apart.',
  'IMP-287#src/components/routes/home.tsx#1':
    'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
  'IMP-288#scripts/chunk-budget.json#1':
    'Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.',
  'IMP-288#src/hooks/__tests__/backupExports.test.ts#1':
    'The blank-target fallback and the three-copy safety write are the parts most likely to be broken by an innocent refactor.',
  'IMP-288#src/hooks/useWorkspaceStore.ts#1':
    'The store must delegate backup hydration and keep the pedigree section boundary, or two copies of the export path drift.',
  'IMP-288#src/hooks/workspaceStore/useBackupExports.ts#1':
    'These three functions are the only export/safety path; inlining them back removes the blank-target and no-bridge tests that pin the fallbacks.',
  'IMP-289#scripts/chunk-budget.json#1':
    'Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.',
  'IMP-289#src/hooks/__tests__/pedigreeLookup.test.ts#1':
    'The depth clamp, SQL delegation and in-memory parent fallback are the parts a refactor can silently change.',
  'IMP-289#src/hooks/useWorkspaceStore.ts#1':
    'The store must delegate pedigree lookup and keep the reload boundary, or two ancestor-cache owners drift apart.',
  'IMP-289#src/hooks/workspaceStore/usePedigreeLookup.ts#1':
    'The three-tier lookup and the once-per-session archive rule live here; inlining them back removes the tests that pin the fallbacks.',
  'IMP-290#src/domain/supportBundle.ts#1':
    'The draft must keep opening with an empty To field while no support address exists, and must say so in the body.',
  'IMP-290#src/storage/crashLogger.ts#1':
    'Removing any one of these puts the heartbeat and the 30-second sampler back in front of real errors in a 500-entry window, or returns the prune to a full-store read.',
  'IMP-291#src/components/ImportExportHubScreen.tsx#1':
    'The hub is where every framework capability becomes a button; a predicate missing here leaves a hidden module fully usable.',
  'IMP-291#src/components/SchedulerGantt.tsx#1':
    'The scheduler drawer pairs devices over the LAN; leaving it ungated keeps the peer-sync module reachable from a content screen.',
  'IMP-291#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'The test is what proves a framework flip reaches the hub instead of only unmounting its route.',
  'IMP-291#src/components/settings-sync/useSettingsSyncBindings.tsx#1':
    'Settings holds the second door into the calendar and sync modules; gating only the hub would leave its subunit and preview notice behind.',
  'IMP-292#src/components/routes/dashboard.tsx#1':
    'The shell passes the builder its sources, not the 46 dashboard attributes; a hand-wired block coming back is the state this entry replaces.',
  'IMP-292#src/components/speciesDashboardStoreProps.ts#1':
    'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the dashboard.',
  'IMP-292#src/hooks/workspaceStore/useTaskCalendarActions.ts#1':
    'One .ICS implementation only: the calendar slice imports the shared function instead of carrying its own copy.',
  'IMP-293#scripts/chunk-budget.json#1':
    'Newest measurement: the next slice that moves the bundle updates these numbers here and turns them back into shape tokens.',
  'IMP-293#src/hooks/__tests__/backupFileTransfers.test.ts#1':
    'The guard, the safety-backup ordering and the failure path are the parts a refactor can silently drop.',
  'IMP-293#src/hooks/useWorkspaceStore.ts#1':
    'The store must delegate the four file entry points and keep the backups section marker, or the import and export paths grow back inline.',
  'IMP-293#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'The empty-export guard and the pre-import safety snapshot are the only things standing between a bad file and the herd; they live here with the tests that pin them.',
  'IMP-294#src/app/adminModuleReference.ts#1':
    'The Admin chart must keep deriving from the registry (`ADMIN_MODULE_REFERENCE` + `buildAdminModuleChart`) and keep the third hide outcome spelled as the release question it answers; replacing it with a hand-maintained list is the drift this screen exists to prevent.',
  'IMP-294#src/app/moduleHiderIds.ts#1':
    '`AppModuleId` is what makes the chart impossible to leave incomplete, and `admin` must stay in the framework list so the page appears in its own hide list instead of being an invisible shell route.',
  'IMP-294#src/components/routes/admin.tsx#1':
    'Admin keeps its screen and door handlers in its own route module, so the chart of the hide list is still reachable without the shell naming it.',
  'IMP-294#src/components/routes/index.tsx#1':
    'The admin cluster’s route ids stay in the one route table, so hiding one word still removes the pages it owns instead of leaving orphan doors.',
  'IMP-295#src/app/ModuleHider.ts#1':
    'The name and the contract are the point: hiding removes surfaces and never module code, and `MODULE_HIDER_BEHAVIOUR` is the copy the page and the README both render.',
  'IMP-295#src/app/README.md#1':
    'A folder README is where the next reader looks for the difference between hiding and disabling; both halves must stay named.',
  'IMP-295#src/app/adminModuleReference.ts#1':
    'The contract is prose, so it lives with the other chart copy on the lazy Admin route; moving it back into `ModuleHider.ts` adds it to the boot chunk, which is what the split avoids.',
  'IMP-295#src/components/ModuleReferenceScreen.tsx#1':
    'The page must render the behaviour lists rather than restating them, or it will drift from the Module Hider it is describing.',
  'IMP-296#src/app/adminModuleReference.ts#1':
    'The chart is what a release review reads, so the owned rows must say they follow Admin instead of implying their own status is the whole answer.',
  'IMP-296#src/app/moduleHiderIds.ts#1':
    'The ownership map is the single switch: a reader must be able to see which cluster follows `admin` without reading the shell.',
  'IMP-296#src/components/AdminScreen.tsx#1':
    'The page states that the toolkit is one cluster; without that sentence a reader would expect hiding `prompts` alone to be the way to take it down.',
  'IMP-297#src/components/__tests__/speciesDashboardStoreProps.test.tsx#1':
    'The species forwarding and the silent settings patch are the two wrappers a type cannot protect; the test is what stops them drifting.',
  'IMP-297#src/components/herdScreenStoreProps.ts#1':
    'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the herd registry.',
  'IMP-297#src/components/routes/index.tsx#1':
    'The shell passes the builder its sources, not the herd registry attributes; the hand-wired block coming back is the state this entry replaces.',
  'IMP-298#src/storage/localSyncChannels.ts#1':
    'The sync channel only closes and flushes handles; reaching those helpers through the app facade is what put pedigree domain code on its side of the chunk boundary.',
  'IMP-298#src/storage/storageProtection.ts#1':
    'A storage guard that asks one capability question must not pull the entry chunk in to answer it, so the probe comes from the engine leaf.',
  'IMP-299#.github/workflows/ci.yml#1':
    'CI still has to run the suite and block a merge on a failing test; the coverage step does both in one execution.',
  'IMP-299#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The documented shortcut has to describe what the sweep actually runs, or the next reader reintroduces the second run.',
  'IMP-299#package.json#1':
    'One test execution per sweep: the coverage gate already runs every test file, so the verify chain must not call the bare test script again.',
  'IMP-299#scripts/chunk-budget.json#1':
    'Every registry entry grows the data chunk, so the ceiling is re-measured here whenever an entry lands; the numbers stay shapes so the next entry does not break them.',
  'IMP-300#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The startup line is generated from the gate rather than remembered, so the protocol and the script cannot disagree about what is open or held.',
  'IMP-300#scripts/verify-plans.ts#1':
    'The default output is rendered on every reply, so it carries counts and this chat\\\\\'s topic only; the names live behind --verbose where the tokens are worth spending.',
  'IMP-301#src/domain/supportBundle.ts#1':
    'Without the cap a mail bundle grows with the store; 200 newest entries explain a failure without shipping everything.',
  'IMP-301#src/storage/crashLogger.ts#1':
    'Dropping the address normalizer or the capped cursor read brings back a discarded recipient and a full-store read.',
  'IMP-302#src/storage/localSyncChannels.ts#1':
    'Removing either constant returns the store to unbounded growth, and losing the exported proof or the selector turns the trim back into data loss.',
  'IMP-303#docs/agent/HANDOFF_PROTOCOL.md#1':
    'Without this the execution policy reads as permission to halt at every milestone again.',
  'IMP-303#docs/plans/suggestions-backlog.md#1':
    'The gate must say it is the owner intake rule, or agents keep treating an open handoff as a lock on unrelated repair work.',
  'IMP-303#prompts/resume_backlog_plan_prompt.md#1':
    'The resume workflow is where the checkpoint wording used to make a green milestone end the run.',
  'IMP-304#src/components/developmentScreenStoreProps.ts#1':
    'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the developer console.',
  'IMP-304#src/components/routes/development.tsx#1':
    'The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.',
  'IMP-305#package.json#1':
    'A gate outside the verify chain is a suggestion, so verify:facades is chained next to the other boundary checks.',
  'IMP-305#scripts/verify-facades.ts#1':
    'The seam is only real if a component cannot walk around it, so the rule lives in a gate with no allowlist rather than in a reviewer\\\\\'s memory.',
  'IMP-305#src/hooks/workspaceStore/storeFacades.ts#1':
    'A screen that only names a shape should not import the store module to do it; exporting the shapes here keeps the facade the single door.',
  'IMP-306#src/app/README.md#1':
    'The folder README names every module in it; a retired shim that stays documented is a shim the next reader will import.',
  'IMP-306#src/hooks/useWorkspaceStore.ts#1':
    'One name per registry: the store reads the module that owns the registrations rather than a compat re-export of it.',
  'IMP-307#src/app/adminModuleReference.ts#1':
    'The Admin chart is a Record over AppModuleId, so every format module must stay described with its real hide effect.',
  'IMP-307#src/app/moduleHiderIds.ts#1':
    'A coarse module re-added here would collapse the per-format switches again.',
  'IMP-307#src/components/ImportExportHubScreen.tsx#1':
    'Every format card and every importer entry must resolve its owning module through these lists.',
  'IMP-307#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'The test is what proves a per-format flip reaches the hub and the importer selector.',
  'IMP-307#src/domain/importers/registry.ts#1':
    'Two importers share one parser but stay separately registered, which is what lets each be hidden on its own.',
  'IMP-308#prompts/preflight/uni/manifest/preflight.manifest.json#1':
    'The manifest is the single source of truth for the launcher: dropping either id removes the step from every generated file at once.',
  'IMP-308#prompts/preflight/uni/run/memory-audit.md#1':
    'Same contract for the memory audit, plus its own triage wording so the two audits cannot overwrite each other\\\\\'s status line.',
  'IMP-308#prompts/preflight/uni/run/spaghetti-audit.md#1':
    'The lock line and the report path are the whole contract: without them the step starts editing source or writes nowhere reproducible.',
  'IMP-308#src/domain/promptsCatalog.ts#1':
    'Audit output is not a prompt: without the exclusion the Prompts Directory lists reports as executable instructions and the inventory test fails.',
  'IMP-309#src/app/moduleHiderIds.ts#1':
    'A page added to the owner cluster must follow the same switch, so it is registered and owned like the two screens beside it instead of being a fourth thing to hide by hand.',
  'IMP-309#src/components/AdminScreen.tsx#1':
    'Admin is read as a tool list, so the chart belongs one door away, where it can be long without hiding the tools.',
  'IMP-309#src/components/ModuleReferenceScreen.tsx#1':
    'The jump bar targets the two group sections by id and scrolls in place; filtering would shrink the summary line and make the halves impossible to compare.',
  'IMP-309#src/components/routes/modules.tsx#1':
    'The module reference is a route with its own lazy screen, not a page Admin renders in place, which is what keeps it hidden with the cluster it belongs to.',
  'IMP-309#vite.config.ts#1':
    'The cycle the ratchet named is fixed by grouping its members, not by an allowlist row, so the two files travel in one chunk and the edges between them disappear.',
  'IMP-310#docs/agent/RULE_DETAILS.md#1':
    'The slice rule is the portable part of the handoff: every agent platform reads AGENTS.md, and none of them reads a plan file it was not told to open.',
  'IMP-310#src/domain/improvementRegistry.ts#1':
    'The facade must spread the per-entry modules after the legacy parts, or a new entry never reaches the ledger.',
  'IMP-310#src/domain/improvements/README.md#1':
    'The documented append target has to name the per-entry file, or the next reader recreates the conflict on registry-part-05.ts.',
  'IMP-310#src/domain/improvements/entries/index.ts#1':
    'The per-entry write path is the fix. Losing the export or the entry list puts new work back on the shared file.',
  'IMP-311#src/domain/reportGenerators.ts#1':
    'A case body pasted back into the switch is the state this entry replaces; the builder call is what keeps one report template readable on its own.',
  'IMP-311#src/domain/reportGenerators/reportContext.ts#1':
    'The shared closures a builder may use are a typed interface in the report context module, so a new shared dependency is added in one place instead of being reached for inside a builder.',
  'IMP-312#src/engine/primitives/crypto.ts#1':
    'One SHA-256 implementation: the digest recorded in the dump metadata must be produced by the same function the vault verifier uses.',
  'IMP-312#src/storage/opfsStorage.ts#1':
    'The rescue must stay batched: reading every store with getAll() again restores the critical allocation the memory audit reported.',
  'IMP-313#.github/workflows/ci.yml#1':
    'CI runs the parity gate itself, and the two gates it silently skipped now run there; deleting either line puts the hole back.',
  'IMP-313#package.json#1':
    'The parity gate has to be in the chain it polices, and `verify:build` is the aggregate the post-build checks are reached through.',
  'IMP-313#scripts/verify-sweep-parity.ts#1':
    'The build-only allowlist is the only sanctioned exception, the bare-suite rule is the duplicate this plan was cut to prevent, and the YAML reader is what makes it a command-list comparison rather than a substring pin.',
  'IMP-314#src/domain/journal.ts#1':
    'The call site is the dedupe: a copied block coming back here means the rule has two owners again.',
  'IMP-314#src/domain/models.ts#1':
    'One stamp rule: without the finite/non-negative guard a corrupt `_rev` reaches storage and sync ordering breaks.',
  'IMP-315#src/app/adminModuleReference.ts#1':
    'The chart is a Record over AppModuleId, so a row cannot outlive its registration.',
  'IMP-315#src/app/moduleHiderIds.ts#1':
    'The id was retired as an app module; re-adding it without a surface brings the inert switch back.',
  'IMP-315#src/components/__tests__/backupExportSurfaces.render.test.tsx#1':
    'This case is the only guard that a future format module cannot take the native disaster-recovery doors with it.',
  'IMP-317#.gitattributes#1':
    'Without the attribute a render conflict is a hand merge again; with it the hook regenerates the file from the merged registry.',
  'IMP-317#package.json#1':
    '`verify:entries` is the gate that catches a stale index or a duplicate id, and `prepare` is the only place that installs the merge driver in a fresh clone.',
  'IMP-317#scripts/install-git-hooks.mjs#1':
    '`merge=ours` and the hooks are inert until a clone defines the driver and the hooks path, and a fresh clone has neither.',
  'IMP-317#scripts/registry-entries.ts#1':
    'The generator is what makes the index a build product: without it the import list is the shared append target the per-entry split was meant to remove.',
  'IMP-317#src/domain/improvementRegistry.ts#1':
    'An entry the assembler never spreads is logged nowhere the ledger can see it; this spread is the join between the per-file modules and the public registry.',
  'IMP-317#src/domain/improvements/entries/index.ts#1':
    'A hand-edited index is a shared file again, so the header must keep saying it is generated and the export must keep the name the registry spreads.',
  'IMP-318#src/storage/sqliteSnapshotReaders.ts#1':
    'One statement per table, freed in `finally`: a leaked prepared statement pins the page cache for the rest of the session.',
  'IMP-318#src/storage/webSqliteAdapter.ts#1':
    'The rescue must stay streamed: a `SELECT *` back into `stores:` restores the CRIT the rerun reported.',
  'IMP-319#src/components/AdminBuildStamp.tsx#1':
    'The stamp reads the manifest at runtime and stays admin-gated, so an ordinary screen cannot turn a stale build into a user-visible claim.',
  'IMP-319#src/components/SettingsAndSyncScreen.tsx#1':
    'Settings is where support asks a person what build they are on, so the stamp has to be reachable from there.',
  'IMP-319#vite.config.ts#1':
    'The manifest emitter is the only source of the running build id; without it the stamp has nothing true to report.',
  'IMP-320#src/hooks/__tests__/snapshotReload.test.ts#1':
    'The reload is the only place a deleted record can empty the user selection; losing this case lets a deleted animal stay open on another device.',
  'IMP-320#src/hooks/useWorkspaceStore.ts#1':
    'The hook must be built before `sliceCorePorts`; a later call would hand the slices a stale reload and the memo would capture an undefined port.',
  'IMP-320#src/hooks/workspaceStore/useSnapshotReload.ts#1':
    'Both reload paths must stay in this module: the cross-tab and freeze-resume effects call the silent one, and the slice-core port is the full one.',
  'IMP-321#src/hooks/__tests__/idleMaintenance.test.ts#1':
    'Writing a monthly backup over a workspace that is being recovered from wiped storage is the one destructive outcome this gate exists to prevent.',
  'IMP-321#src/hooks/useWorkspaceStore.ts#1':
    'The store owns the snapshot gate and the in-flight ref; the effect must be called with them rather than reading module state.',
  'IMP-321#src/hooks/workspaceStore/useIdleMaintenance.ts#1':
    'The pause checks before the backup and before the canary are what keep this effect from writing while the app is backgrounded on a phone.',
  'IMP-322#scripts/improvement-id.ts#1':
    'The claim command is the reservation itself, and it has to read main (or a fetch of it) and mint a token, or it reserves a number someone already took with no way to prove which claim an entry belongs to.',
  'IMP-322#scripts/registry-entries.ts#1':
    'Claims in the used set stop allocation from reusing a reservation, and the token comparison is the only thing that stops an author from writing an entry on a number another chat reserved.',
  'IMP-322#src/domain/improvementRegistry.ts#1':
    'One arithmetic function keeps allocation and its test honest; a second copy in a script would drift the moment a claim or a ref source is added.',
  'IMP-322#src/domain/improvements/README.md#1':
    'The README is what an author reads before touching the registry; the reservation and the token have to be step one there, not a footnote.',
  'IMP-323#prompts/preflight/uni/pf-launcher-uni.md#1':
    'The launcher must stop asking a runner to hand-edit the state, or it reintroduces the gap the writer closed.',
  'IMP-323#prompts/preflight/uni/scripts/preflight-log.mjs#1':
    'The writer is the fix: without these the exit fields exist only as prose and the gate reads a state no runner wrote.',
  'IMP-323#prompts/preflight/uni/scripts/state-facts.mjs#1':
    'Both scripts import these facts; a second copy is how the writer and reader drift apart again.',
  'IMP-323#prompts/preflight/uni/scripts/sweep-status.mjs#1':
    'Phase completeness and the next runnable step are answered in one place, so the writer, the reader and the release guard cannot disagree.',
  'IMP-323#src/domain/__tests__/preflightPhasePassthrough.test.ts#1':
    'The pass-through claim is only real if a test drives the actual script and reads the state it wrote.',
  'IMP-325#src/components/feed-ledger/useFeedLedgerBindings.tsx#1':
    'The copy toast must keep its timer in a ref and clear it, or a fast navigation leaves the entry id retained.',
  'IMP-325#src/storage/localSyncChannels.ts#1':
    'A `getAll()` back into any of the three reads restores the peak the memory audit reported.',
  'IMP-326#vitest.config.ts#1':
    'Superseded by IMP-619: keeps `isolate: true` at root while clean files opt into `node-shared`/`jsdom-shared` via `projects:`.',
  'IMP-327#src/domain/cloudAppFolderSync.ts#1':
    'These constants are read only inside their module; re-exporting them puts a knob back on the API that nothing turns.',
  'IMP-327#src/domain/geneticsEngine.ts#1':
    'A local type explains the module; an exported one promises other layers may depend on it.',
  'IMP-328#src/domain/carrierGenetics.ts#1':
    'A preset table is data this module owns; a public name would let callers mutate the shape of the disclosure feature from outside.',
  'IMP-328#src/domain/pairingMatrix.ts#1':
    'The limits are read inside the matrix builder only; exporting them invites a second source of truth for the same number.',
  'IMP-330#src/engine/__tests__/deviceCapabilityProfile.test.ts#1':
    'The three-tier table and the workload ceiling are the parts a refactor would quietly change; naming them keeps the test from shrinking to a smoke check.',
  'IMP-331#scripts/verify-hidden-omission.ts#1':
    'Ownership has to be applied on both sides or hiding admin ships its child screens, and a gate that only looks at file names would pass while the weight stayed cached.',
  'IMP-331#scripts/vite-plugin-omit-hidden-screens.ts#1':
    'Build-only keeps `npm run dev` honest about the code it still serves, and the emitted manifest is what lets the gate check a build instead of trusting the plugin.',
  'IMP-331#src/app/moduleHiderIds.ts#1':
    'The leaf is the one place a module is switched off and the one list the build plugin reads; splitting the status word away from it puts hiding back in two places that can disagree.',
  'IMP-331#vite.config.ts#1':
    'An unregistered plugin never runs, and without the manual chunk group the leaf became a 31st boot chunk for ids the shell already loads.',
  'IMP-332#docs/agent/HANDOFF_PROTOCOL.md#1':
    'An agent that never reads the claim command leaves unclaimed markers behind, which the gate then refuses — the protocol has to name the command, not just the key.',
  'IMP-332#scripts/plan-claim.ts#1':
    'The marker and the claim are written by one command and refreshed by one command, so the two cannot drift the way a hand-edited pair would.',
  'IMP-332#scripts/verify-plans.ts#1':
    'Reading the claim beside the marker, and pushing a stale one into `quiet` instead of `held`, is what makes the count mean someone is on it rather than someone wrote a line.',
  'IMP-332#src/domain/planClaims.ts#1':
    'The window and the two contradiction states are the whole rule; loosening any of them silently turns a stale marker back into a live hold.',
  'IMP-333#src/hooks/useWorkspaceStore.ts#1':
    'These two markers are the bottom of the store: the port bundle every slice is wired with and the return literal the contract freezes. A slice that reaches past them is a slice that owns state.',
  'IMP-333#src/hooks/workspaceStore/README.md#1':
    'The boundary is the only thing that keeps this from being sliced again in six months: state, the port bundle, the wiring calls and the return literal stay, because moving any of them moves the 200-key contract rather than behaviour.',
  'IMP-334#src/hooks/__tests__/storeSliceBoundary.test.ts#1':
    'A ceiling with no named exception would force the port bundle out of the store, and a scan with no floor could pass by measuring nothing.',
  'IMP-334#src/hooks/workspaceStore/README.md#1':
    'The next author reads the map before adding a slice; the closure and the rule have to be on that page, not only in a test failure message.',
  'IMP-335#docs/agent/HANDOFF_PROTOCOL.md#1':
    'An agent that splits a plan without the parent flag leaves a child whose parent reads free; the protocol has to name the flag where the split is described.',
  'IMP-335#scripts/plan-claim.ts#1':
    'Claiming, touching and releasing the pair are three different moments where the link can be lost; each one is handled by the command the agent already runs.',
  'IMP-335#scripts/verify-plans.ts#1':
    'A parent that reads free while its child is open is exactly the collision this closes, so the gate has to check the link on every run instead of trusting the claim command.',
  'IMP-335#src/domain/planClaims.ts#1':
    'The one rule that makes a split safe is that the parent stays held by the same chat; putting it in the same pure module as the quiet window keeps the CLI and the gate from inventing two versions of it.',
  'IMP-336#src/engine/storage/__tests__/opfsStream.test.ts#1':
    'A leaf test that stopped using the root resolver would have to reach for a real browser, and the quota case is the only proof that a full disk still returns the file.',
  'IMP-337#prompts/master_system_prompt.md#1':
    'Both halves of the ruling live in the canonical prompt: the ledger is a render, and the only place to fix granularity is the entry that has not been written yet.',
  'IMP-337#scripts/regen-ledgers.ts#1':
    'Whole-file freshness is the mechanism that makes a hand-kept section fail instead of drifting silently, so the gate has to keep comparing the entire ledger.',
  'IMP-337#scripts/verify-improvements.ts#1':
    'The audit is printed by the verifier and must stay advisory — advice that can fail a landing is a gate, and a gate on history is the rolling section under another name.',
  'IMP-337#src/domain/improvements/README.md#1':
    'The folder README is what a chat reads before logging; a rolling section is only impossible while that rule is still there to read.',
  'IMP-337#src/domain/improvements/granularity.ts#1':
    'The advisory audit is the compliant answer to the same complaint; if it is ever removed, the declined option comes back with no cheaper alternative on the table.',
  'IMP-338#AGENTS.md#1':
    'The closing line is the only place the owner sees what the run needs; if it offers more work while commits are unlanded, the run looks finished when it is not.',
  'IMP-338#docs/agent/HANDOFF_PROTOCOL.md#1':
    'Claiming is how a new handoff starts, so the landing rule has to sit next to the claim rules rather than only in the turn-end formatting section.',
  'IMP-339#src/app/adminModuleReference.ts#1':
    'The chart is where a reader decides what hiding `p2p-sync` removes; without the LAN wording and the QR caveat the row reads as the unbuilt QR exchange and the label drifts back.',
  'IMP-339#src/domain/__tests__/milestones.test.ts#1':
    'The shelved versions are only preserved if a test reads them; without this the V4/V5 records can vanish in a refactor and nobody notices.',
  'IMP-339#src/domain/milestones.ts#1':
    'The retargeted QR item, the human-testing caveat and the tested-module list are the three things a later roadmap tidy-up would drop; naming them keeps the release list honest.',
  'IMP-340#scripts/hidden-omission-plan.ts#1':
    'Only content modules can be screenless surprises — framework plumbing such as `ocr-parser` is expected to have no route, and warning about it would train the reader to ignore the notice.',
  'IMP-340#scripts/verify-chunk-graph.ts#1':
    'A hidden-module build legitimately boots fewer chunks, so removals must warn while anything is hidden; an addition must keep failing, and with nothing hidden the allowlist must stay exact or the ratchet stops ratcheting.',
  'IMP-340#scripts/verify-hidden-omission.ts#1':
    'A hidden content module with no route omits no screen; without the warning, a manifest listing six of seven hidden ids reads as a bug instead of the documented behaviour.',
  'IMP-340#scripts/verify-hidden-omission.ts#2':
    'The PASS line must read the hide list, not the omission manifest: hiding only route-less modules omits no screen, and reporting that as “nothing hidden” hides a real flip in the log.',
  'IMP-340#src/app/ModuleHider.ts#1':
    'The file a release reviewer opens first must not describe hiding as surface-only; the build plugin drops a hidden screen from the bundle and the precache.',
  'IMP-341#src/domain/improvements/README.md#1':
    'The folder README is where a chat reads what the advisory measures; it has to say that bookkeeping is excluded and that the advice is still not a gate.',
  'IMP-341#src/domain/improvements/granularity.ts#1':
    'All five pieces are the fix: drop bookkeeping, keep working files, require two of them, and keep the half-the-work ratio. Removing any one brings back the false alarms this entry measured.',
  'IMP-342#.github/workflows/ci.yml#1':
    'CI runs both gates, so a stale inventory count or a fixed /tmp path fails a pull request rather than a sweep nobody repeats.',
  'IMP-342#package.json#1':
    'The two gates must stay in the chain they police, and the two tools are reached by the names the docs give; `verify:sweep-parity` refuses a chain gate CI never runs, so the ci.yml half is enforced beside this.',
  'IMP-342#scripts/relock-boot.ts#1':
    'Read-only by default and opt-in to write, so a stale hash is reported with its replacement instead of being silently pinned.',
  'IMP-342#scripts/verify-inventory.ts#1':
    'The counts come from the catalog that already feeds MODULES.md; a re-typed number is the drift this gate exists to catch.',
  'IMP-342#scripts/verify-sweep-hygiene.ts#1':
    'A named /tmp file is what made one sweep report another process result, and the Node range is what CI and the package must agree on.',
  'IMP-343#src/domain/backupVault.ts#1':
    'The streamed envelope is only bounded while it iterates the snapshot in chunks; stringifying it first brings back the copies.',
  'IMP-343#src/engine/primitives/jsonStream.ts#1':
    'The streamed document must concatenate to `JSON.stringify(value)` byte for byte, or stored checksums stop matching on load.',
  'IMP-343#src/storage/webSqlitePhotoReads.ts#1':
    'An id-less call that reaches the table again restores the whole-photo-table hydration peak the audit reported.',
  'IMP-344#src/storage/__tests__/opfsStorage.test.ts#1':
    'These three strings are the boundary rule, the kind that was never exercised and the declared-constant finding; losing any of them turns the block back into a count check.',
  'IMP-345#src/domain/__tests__/milestones.test.ts#1':
    'The V4 record is only preserved if a test reads it; without this the two items can vanish in a refactor and nobody notices until the friction returns.',
  'IMP-345#src/domain/milestones.ts#1':
    'The two items and their target release are the whole change: dropping either id removes scheduled work, and a target other than Alpha 4 would silently promote tooling into the release that is already pinned.',
  'IMP-346#docs/plans/claims/README.md#1':
    'The README is what a chat reads before claiming; if it still says a quiet hold is refused, the documented rule and the tool disagree again.',
  'IMP-346#scripts/plan-claim.ts#1':
    'The CLI is where a stale local view used to overwrite a pushed claim; reading the base branch, choosing the newer claim, and refusing a foreign label unless forced are the four pieces that make the promise true.',
  'IMP-346#src/domain/planClaims.ts#1':
    'All three are the rule: adoption is what makes a quiet hold match the gate, ownership is what stops a mistyped plan name freeing another chatu2019s work, and the expiry warning is what stops a long run losing its own hold.',
  'IMP-347#src/domain/__tests__/improvementRegistry.test.ts#1':
    'This is the proof that lets S2–S4 move prose: a render through the map must equal the inline render, character for character.',
  'IMP-347#src/domain/improvementRegistry.ts#1':
    'The async loader, the optional map on the renderer and the playbook read are the three halves of the seam; without the last one the legacy branch silently keeps reading the entry field.',
  'IMP-348#index.html#1':
    'The static intro is the only content a non-rendering crawler can index; losing it puts the indexable URL back to zero characters, and the WebSite node is what separates an app page from a lookalike.',
  'IMP-348#public/404.html#1':
    'Without `noindex` the redirect stub is indexable thin content, and dropping the tokenised redirect breaks the Pages SPA fallback.',
  'IMP-348#public/llms.txt#1':
    'The token form is what keeps the summary correct on a subpath build, and the licence line is the one claim a copy of this file must not lose.',
  'IMP-348#public/robots.txt#1':
    'The token form keeps the block correct on a subpath build; a bare `Disallow: /` would de-index the whole app.',
  'IMP-348#scripts/siteIdentity.ts#1':
    '`llms.txt` is copied verbatim out of `public/`, so leaving it out of `SITE_IDENTITY_PUBLIC_FILES` ships literal `%SITE_URL%` tokens where the links should be.',
  'IMP-348#src/App.tsx#1':
    'The anchors are the crawlable link graph; reverting navigation to plain buttons removes every edge a crawler can follow, which is the defect this entry exists to close.',
  'IMP-349#AGENTS.md#1':
    'The worked example and the topic budget are the rule; without them the title drifts back to free-form step prose or grows until the plan name is what the phone truncates.',
  'IMP-349#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-350 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-350#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-351 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-350#src/storage/__tests__/webSqliteAdapterRecovery.test.ts#1':
    'These are the three silent failures: a herd that never came back, a seed that overwrote the last copy, and a reset that left an unreadable file.',
  'IMP-350#vitest.config.ts#1':
    'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
  'IMP-351#scripts/chunk-budget.json#1':
    'This is the newest measurement; the next slice that moves the registry prose updates these numbers here and turns them back into shape tokens.',
  'IMP-351#src/hooks/__tests__/deferredMaintenanceEffects.test.tsx#1':
    'These are the three silent failures: a repair that never reached the disk, a review log that never shrank, and a screen that stayed stale after another tab saved.',
  'IMP-351#vitest.config.ts#1':
    'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
  'IMP-352#scripts/chunk-budget.json#1':
    'This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.',
  'IMP-352#src/storage/__tests__/webSqliteAdapterCollections.test.ts#1':
    'A pedigree walk that loops on corrupt parent links or grows without a cap freezes the tab; these three cases are the guards, so renaming them must fail the ledger gate.',
  'IMP-352#src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts#1':
    'The engine mock is what reaches the fallback at all, the engine name is what the About screen shows, and the photo merge is the one write that can silently destroy bytes the user cannot retype.',
  'IMP-352#src/storage/webSqliteAdapter.ts#1':
    'Dropping the fallback branch turns every save in a session without SQLite into a no-op, and dropping the cap lets a wide pedigree request read the table forever.',
  'IMP-352#vitest.config.ts#1':
    'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
  'IMP-353#scripts/chunk-budget.json#1':
    'The budget file must keep a data-chunk ceiling of its own; the number is re-measured by `--write-budget`, so pinning the key keeps this invariant true across every ratchet instead of forcing a hand edit.',
  'IMP-353#src/storage/__tests__/localSyncChannelsFolderSync.test.ts#1':
    'These three cases are the whole point of the folder channel: peer-only reads, a bounded scan, and encrypted deltas that stay locked without the passphrase.',
  'IMP-353#src/storage/__tests__/localSyncChannelsFolderSync.test.ts#2':
    'The archive subfolder is where expiring backups are offloaded, and the failed write is the one path that must never look like a successful push.',
  'IMP-353#src/storage/__tests__/localSyncChannelsFolderSync.test.ts#3':
    'A resume that ignores a revoked permission would write into a folder the user has taken away; the reason and folder name are what the screen shows.',
  'IMP-353#vitest.config.ts#1':
    'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
  'IMP-354#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-355 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-354#src/hooks/__tests__/showAndFeedActions.test.ts#1':
    'These are the refusals and receipts a breeder sees around feed stock; losing them would leave the abort, the manual-only window and the restore path untested.',
  'IMP-354#src/hooks/workspaceStore/useShowAndFeedActions.ts#1':
    'The suite drives these two entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
  'IMP-354#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
  'IMP-355#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-356 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-355#src/hooks/__tests__/collectionActions.test.tsx#1':
    'These receipts prove the normalisers, the agreement numbering and the CRM task name are still asserted, not just the row shape.',
  'IMP-355#src/hooks/workspaceStore/collectionCrmReminderActions.ts#1':
    'Reminder creation lives with the CRM actions after the split; the store facade must keep delegating to it.',
  'IMP-355#src/hooks/workspaceStore/useCollectionActions.ts#1':
    'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
  'IMP-355#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
  'IMP-356#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-357 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-356#src/hooks/__tests__/syncOrchestration.test.tsx#1':
    'These receipts prove the peer merge, the verified backup and the archive cleanup are still asserted instead of only their returned values.',
  'IMP-356#src/hooks/workspaceStore/useSyncActions.ts#1':
    'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
  'IMP-356#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
  'IMP-357#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-358 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-357#src/storage/__tests__/webSqliteAdapterCollections.test.ts#1':
    'The photo/delete round trip and the raw-byte export-inspect-import path are the two places a regression would silently lose herd data.',
  'IMP-357#src/storage/webSqliteAdapter.ts#1':
    'These are the class and the raw-import entry point the suite drives; a rename must fail the ledger gate rather than leave the tests pointing at nothing.',
  'IMP-357#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
  'IMP-358#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-348 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-358#src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx#1':
    'These are the three silent failures: an untrusted backup, a restore that did not take, and a scan that landed on the wrong screen.',
  'IMP-358#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'The suite drives these exact seams; a rename must fail the ledger gate instead of leaving the tests pointing at nothing.',
  'IMP-358#src/hooks/workspaceStore/useSnapshotReload.ts#1':
    'The store still subscribes to cross-tab commits and the suite drives that subscription, so a rename must fail the ledger gate.',
  'IMP-358#vitest.config.ts#1':
    'Shape tokens, not numbers: IMP-357 owns the current floors, so an older pin would break the next ratchet.',
  'IMP-359#scripts/chunk-budget.json#1':
    'Shape token, not a number: IMP-349 owns the current ceiling, so the next ratchet edits one place rather than history.',
  'IMP-359#src/storage/__tests__/webSqliteAdapterEphemeral.test.ts#1':
    'Mode detection, a usable export and a working restore are the three promises Private Browsing makes to a breeder.',
  'IMP-359#src/storage/webSqliteAdapter.ts#1':
    'The suite exists to pin the ephemeral branch; if the flag or its setter disappears the tests would silently exercise the disk path instead.',
  'IMP-359#vitest.config.ts#1':
    'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
  'IMP-360#.github/workflows/release.yml#1':
    'The release button is the only thing that can publish, so the signature belongs there — with an explicit override rather than a silent pass.',
  'IMP-360#docs/HUMAN_ACK.md#1':
    'Every owner check is rendered into the committed checklist; an item that exists only in a prompt module is one nobody ticks.',
  'IMP-360#prompts/preflight/uni/scripts/human-ack.mjs#1':
    'The queue, its gate and its freshness check live in one script; splitting them is how the checklist and the state start disagreeing.',
  'IMP-360#prompts/preflight/uni/scripts/preflight-log.mjs#1':
    'The writer is where the run stopped; it must record the gate and tick the rows when a person really signed, not park the cursor.',
  'IMP-360#prompts/preflight/uni/scripts/preflight-state.mjs#1':
    'The reader reports the open rows so the status line can nag; it must never turn them into a blocked reason, or the run stops again.',
  'IMP-360#src/domain/__tests__/humanAck.test.ts#1':
    'The claim is only real if a test drives the gate and reads the state the writer left behind.',
  'IMP-369#src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md#1':
    'The five phases and the legacy matrix are the document; a partial conversion would read as a different procedure.',
  'IMP-369#src/components/AdminScreen.tsx#1':
    'The `?raw` imports are what keep the prose in the Admin chunk; a route or a lazy import would move it into a chunk that loads without the module.',
  'IMP-370#src/components/MarkdownLite.tsx#1':
    'The per-call regex is the fix for the frozen modal: a shared `/g` pattern has its lastIndex reset by the recursive call and never terminates.',
  'IMP-370#src/components/__tests__/markdownLite.render.test.tsx#1':
    'Those two cases are the regression guard; without them the freeze is only caught by opening the modal by hand.',
  'IMP-371#src/domain/__tests__/milestones.test.ts#1':
    'A deleted plan is only safe to delete while a test reads the list that inherited its rows; without this the remainder can vanish in a refactor unnoticed.',
  'IMP-371#src/domain/milestones.ts#1':
    'The item id is where CP4 is scheduled, and `verify:landed` is where CP3 lives; dropping either deletes work that no longer exists in any plan file.',
  'IMP-372#.clinerules#1':
    'Cline reads only this file, so the boundary rule, the reporting protocol and the turn-end line all have to be here; the flat bullet list was the copy that drifted first.',
  'IMP-372#.roorules#1':
    'Roo Code reads this root file and nothing else here, so losing the heading or the boundary rule silently unenforces both on that platform — the pair is no longer a copy of `.clinerules`, so it needs its own assertion.',
  'IMP-372#docs/agent/CORE_DIGEST.md#1':
    'Gemini and AI Studio read this file instead of `AGENTS.md`; without the boundary line the layout rule is unenforced on the platform that imports the repo most often.',
  'IMP-372#package.json#1':
    'A gate outside the `verify` chain runs only when someone remembers it, which is the failure mode the gate exists to remove.',
  'IMP-372#scripts/verify-agent-config.ts#1':
    'The layer boundary and the one-ending check are the two rules the audit found unenforced; deleting either check leaves the file that says it verifies them, which is worse than no gate.',
  'IMP-373#scripts/chunk-budget.json#1':
    'The entry prose is registry data, so the data-chunk ceiling has to move with it; the pin belongs to the newest entry only.',
  'IMP-373#src/storage/__tests__/opfsStorageSalvage.test.ts#1':
    'These four cover the promises that only matter after a failure; a suite that drops one of them still passes and still reads as full recovery coverage.',
  'IMP-373#vitest.config.ts#1':
    'The storage floor is the number this suite earned; leaving it at 70 lets a later slice remove the recovery suite without the gate noticing. The number itself now lives in IMP-444 so the next ratchet edits one place.',
  'IMP-374#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    'The hidden-module gate needs its own row because no aggregate covers it, and the aggregate row must keep saying that the suite runs once inside `verify:coverage` — that sentence is the instruction the deleted row used to contradict.',
  'IMP-374#scripts/README.md#1':
    'The gate table is where a sweep author learns what the check does; it claimed the sweep-document comparison before the code made it, and now has to keep describing it.',
  'IMP-374#scripts/verify-sweep-parity.ts#1':
    'The third leg is only real while it reads the Phase 1 section, can name the one gate the sweep runs that CI does not, and reports drift in the table rather than in a list nobody opens.',
  'IMP-374#src/domain/__tests__/sweepParity.test.ts#1':
    'The two failures this leg exists for — a gate CI runs with no step, and a second suite run — are only trustworthy while a test proves the check fails on them, and the prose case is what makes the command-cell rule load-bearing.',
  'IMP-375#docs/README.md#1':
    'The docs index is the only prose pointer to the script documentation; repointing it is what keeps the rename from leaving a dead link behind.',
  'IMP-375#prompts/preflight/uni/scripts/readme.md#1':
    'The linter name and the zero-dependency rule are what a reader opens this file for; if it loses either it no longer documents the folder it sits in.',
  'IMP-375#scripts/chunk-budget.json#1':
    'The newest entry pins the shape of the data budget, not its number: the ceiling is derived from the registry source size, so no ledger entry has to move this token.',
  'IMP-376#README.md#1':
    'The workflow table is what most readers see before they ever open the release guide, and it used to name the tag trigger as a supported path.',
  'IMP-376#docs/HOW_TO_CREATE_A_RELEASE.md#1':
    'This is the guide a future reader opens first; without the owner decision at the top it drifts back into describing a tag push as the way to release.',
  'IMP-376#prompts/preflight/uni/human-review-needed.md#1':
    'The sign-off step is the last instruction a human follows before releasing; an instruction to push the tag there is the one place the mistake would actually be made.',
  'IMP-376#prompts/preflight/uni/run/release-check.md#1':
    'The tag-mechanics bullet is the prompt an agent follows at release time; without the owner of the tag named there, a passing version check reads as permission to tag the commit itself.',
  'IMP-376#scripts/audit-docs.ts#1':
    'The two scopes are the copies the app renders, the negation rule is what separates a warning from an instruction, and the section title is what puts the finding in the report; three pinned sentences cannot cover two whole surfaces, and CI already runs this gate.',
  'IMP-376#src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md#1':
    'This file is rendered inside Admin → Pre-release verification, so its Phase 5 wording is the release instruction an operator actually reads there; a bare "pin the tag" step sends them to push one.',
  'IMP-376#src/domain/__tests__/releaseCopyAudit.test.ts#1':
    'The gate is only as good as the proof it bites: the first two cases are the instruction/warning pair the owner asked for, and the last one fails `npm test` if the real surfaces drift even when `audit:docs` is not run.',
  'IMP-377#scripts/verify-sweep-hygiene.ts#1':
    'The warning is only real while the gate reads the running runtime; keeping it out of `problems` is what makes it a warn rather than a fail.',
  'IMP-378#scripts/chunk-budget.json#1':
    'The newest entry pins the measured data-chunk ceiling; older entries carry the shape token so the next ratchet edits one place.',
  'IMP-378#src/storage/__tests__/opfsStoragePruneWarning.test.ts#1':
    'The real-prune case is the only one that reaches the writer; a reader-only suite passes while the count-accumulation branch stays dark.',
  'IMP-378#src/storage/__tests__/opfsStorageSalvage.test.ts#1':
    'These are the self-heal and recovery-failure contracts: a lost or corrupt index must be rebuilt from the backup files (kind, counts, version and checksum derived per file) while an empty, malformed or non-object file is skipped, and an unwritable dump must answer null. Lose them and the suite passes while a breeder sees an empty backup list or a false success.',
  'IMP-379#scripts/chunk-budget.json#1':
    '`dataChunkKiB` keeps its shape token because its ceiling is derived from registry source, and `"ledger-prose"` must stay listed in `dataChunks` — the moment the lazy prose chunk is dropped from that list it becomes the largest code chunk again and `largestChunkKiB` stops measuring code.',
  'IMP-379#scripts/registry-entries.ts#1':
    'Eleven entries written with four-space keys kept a full duplicate of their prose beside the module, because the old pattern only matched two spaces; this pin keeps the inline check indentation-agnostic.',
  'IMP-379#scripts/registry-entries.ts#2':
    'These are the three halves of the new gate: it detects a prose field left inline, generates `prose/index.ts`, and fails when that generated index drifts.',
  'IMP-379#src/domain/__tests__/improvementRegistry.test.ts#1':
    'Re-hydrating the entries from the resolved map must still render the same ledger and recovery bundle, which is the byte-identity proof the later legacy moves rely on.',
  'IMP-379#src/domain/improvementRegistry.ts#1':
    'The dynamic import is the whole point of the slice: without it the prose rides in the data chunk again, and without the map lookup `loadImprovementsProse()` returns nothing for a moved entry.',
  'IMP-379#src/domain/improvements/entries/imp-310.ts#1':
    'A per-file entry never carries prose again; the forbidden token is what catches a hand-written entry that skips the prose module.',
  'IMP-379#src/domain/improvements/registry-part-01.ts#1':
    'S3 moved IMP-001…IMP-017 prose into `improvements/prose/`; these tokens catch a merge that restores the old inline shape and quietly puts the prose back in the part chunk.',
  'IMP-379#src/domain/improvements/registry-part-02.ts#1':
    'Same guard for IMP-018…IMP-034: the frozen parts keep ids, titles, files and invariants; only their prose moved, and the ledger render proved byte-identical.',
  'IMP-379#src/domain/improvements/registry-part-03.ts#1':
    'S4 moved IMP-035…IMP-051 prose out; the token guards against an inline field returning to the frozen part.',
  'IMP-379#src/domain/improvements/registry-part-04.ts#1':
    'Same guard for IMP-052…IMP-068, whose prose now lives in `improvements/prose/`.',
  'IMP-380#scripts/chunk-budget.json#1':
    'The data chunk is still named and its last measurement recorded, but the ceiling is derived from the registry source size, so this pin is the shape of the budget and not a number the next ratchet has to edit.',
  'IMP-380#scripts/verify-reflow.ts#1':
    'The reflow sweep needs a rendered layout, so the gate carries the contract it found: a flex-1 form control must state its shrink policy, and the swept route list is pinned against ROUTE_TITLES so a new screen cannot ship unmeasured.',
  'IMP-380#src/components/BenchScreen.tsx#1':
    'An input cannot shrink below its intrinsic width by default, so dropping min-w-0 pushes the weight shortcut button out of the 320px reflow viewport and the shell clips it; the class pairing is the whole guard.',
  'IMP-380#src/components/RouteHeading.tsx#1':
    'The shell heading is what gives five routes an h1 without each screen inventing one; removing it silently restores the 1.3.1 finding.',
  'IMP-380#src/engine/primitives/themeColor.ts#1':
    'Both themes derive muted text and the control boundary from these weights; raising either back toward the surface token is exactly the regression that produced 3.14:1 text.',
  'IMP-380#src/index.css#1':
    'The static pre-hydration values and the forced-colors block are the only places a high-contrast or non-JS paint gets a usable boundary; the `:not([class*=min-w-])` guard is what stops the wrapping-flex containment rule from collapsing an icon-only button below the 24px target floor.',
  'IMP-380#src/utils/useAccessibleDialog.ts#1':
    'aria-modal alone leaves the page behind reachable by pointer and Tab; the inert sweep and scroll lock are the behavioural half of the dialog contract.',
  'IMP-381#scripts/improvement-id.ts#1':
    'The claim command has to say the file protects nothing locally; the quiet "push before writing" line was the wording this session read past twice.',
  'IMP-381#scripts/registry-entries.ts#1':
    'The check is only real while it reads a fetched remote ref; dropping either ref turns an unpublished claim back into a silent one.',
  'IMP-382#docs/agent/RULE_DETAILS.md#1':
    'These three are the runner reality the split half runs into, and each was written because an agent guessed wrong in a live session: a five-minute cloud shell that cannot finish `verify:coverage` (a timeout is not a pass), a base commit that needs building without `git stash -u` moving the owner\\\\\'s untracked work, and a bundle budget raised by another chat\\\\\'s merge. Losing a line here sends the next agent back to the same dead ends.',
  'IMP-382#package.json#1':
    'The whole honesty fix is the two printed lines; a future tidy-up of either script that drops its trailing print silently restores a green half that reads like a full pass.',
  'IMP-382#scripts/README.md#1':
    'The scripts index is where a reader learns what each half proves; it must keep saying that neither green half is the full verification.',
  'IMP-383#AGENTS.md#1':
    'The grant plus its two strongest guardrails: a paraphrase that drops the force-push ban or the merge-in rule is a weaker policy than the owner set.',
  'IMP-383#docs/agent/HANDOFF_PROTOCOL.md#1':
    'Claiming a new handoff is the step that used to be blocked on an unlanded run, so the authority has to sit beside the claim rules, not only in the turn-end section.',
  'IMP-383#prompts/master_system_prompt.md#1':
    'The release rule used to end at “the gate row on the tip plus the handoff”, which reads as an unlanded stop; the landed-tip wording is what keeps the owner-only tag rule from becoming an owner-only push again.',
  'IMP-383#prompts/resume_backlog_plan_prompt.md#1':
    'The resume prompt is the one a second run reads to finish a half-done plan, so it has to land that run too rather than hand the landing back.',
  'IMP-383#prompts/start_new_backlog_prompt.md#1':
    'The backlog prompts are read as the whole procedure by some runs, so their wrap-up has to land the work and report the SHA rather than hand the landing back.',
  'IMP-383#scripts/verify-agent-config.ts#1':
    'Eight platform copies are only as good as the gate that reads them; remove this invariant and six of them can quietly go back to asking for permission.',
  'IMP-383#scripts/verify-agent-config.ts#2':
    'The 2026-12-01 sweep fixed the six platform release bullets and both backlog prompts by hand; without the `landed-row` invariant, the `CLOSEOUT_FILES` needles and the retired-wording pattern, the next rewrite can put the unlanded handoff back in all nine places.',
  'IMP-384#scripts/README.md#1':
    'The script table is where an author looks before editing a budget; it has to say that a ledger entry needs no such edit.',
  'IMP-384#scripts/chunk-budget.json#1':
    'The chunk is still named and its last measurement still recorded, so a reader can see what the ceiling was derived against; the number is no longer what the gate enforces.',
  'IMP-384#scripts/verify-chunk-graph.ts#1':
    'The derivation is the whole change: without the ratio, the source walk or the derived ceiling the gate falls back to comparing against a number somebody has to remember to raise.',
  'IMP-384#src/components/speciesDashboardStoreProps.ts#1':
    'That plan instructed a chat to adopt or delete a layer three builders already import; the corrected premise is why it was adopted instead of deleted. The plan finished and was deleted (IMP-430), so the pin follows the code that proves the layer is in use.',
  'IMP-385#AGENTS.md#1':
    'This is the canonical wording every platform copy defers to; if it goes, the platform bullets have nothing to point at.',
  'IMP-385#prompts/master_system_prompt.md#1':
    'Platforms that load the master prompt before `AGENTS.md` must meet the same limit, including the close-out line that used to offer the tag.',
  'IMP-385#scripts/verify-agent-config.ts#1':
    'The gate is what keeps the rule in all eight rule files; a prose-only rule is the drift this entry exists to stop.',
  'IMP-386#scripts/chunk-budget.json#1':
    'The data-chunk ceiling is derived from the registry source (IMP-384), so this entry keeps the shape token and lets `--write-budget` re-measure it instead of pinning a number that a later entry would stale.',
  'IMP-386#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1':
    'These labels are the ask-first, vault, location-editor, settings and housing contracts: lose them and the suite passes while the screen over-fills a pen, saves an entry inside a withdrawal window, attaches certificates past the cap, stops saving a pen label and capacity, deletes a species dataset without its safety backup, offers to remove a species that cannot be removed, clears the real records without the non-testing backup, or stops opening the facility board and its batch cage cards.',
  'IMP-387#.github/dependabot.yml#1':
    'Advisory response is not a control while alerts are off and nothing opens a PR; the actions ecosystem is the one that can change what CI executes.',
  'IMP-387#.github/workflows/ci.yml#1':
    'A workflow with no permissions block inherits the repository default, and this one runs on fork pull requests.',
  'IMP-387#src/storage/ocrEngineAssets.ts#1':
    'The library keeps a jsDelivr default in its own bundle; the explicit paths plus blob-URL off are the only thing that stops a remote worker load.',
  'IMP-387#src/sw.ts#1':
    'The share target is the one path that buffers a body before page code runs, and the engine cache is what makes the second scan work offline.',
  'IMP-388#.githooks/pre-commit#1':
    'The hook is the only thing that rebuilds the renders on a commit that is not a merge; without it the post-merge path is the whole guard again.',
  'IMP-388#scripts/post-git-merge.sh#1':
    'Rendering without staging leaves the fresh files dirty, so the commit still carries the stale render it was meant to replace. The guard also has to fail instead of warn: with `node_modules` absent — or any step dying inside `|| true` — the merge printed success and left the pre-merge ledger in the tree, which is the dirty IMPROVEMENTS.md a resumed chat found.',
  'IMP-388#src/domain/__tests__/postGitMergeHook.test.ts#1':
    'The missing-dependency path is the one that left a stale ledger in the tree, so the real hook is driven in a throwaway repository with no `node_modules`, with a failing render step, and through `--stage`.',
  'IMP-389#scripts/improvement-id.ts#1':
    'Without the command the only cure for a drifted token is a hand edit of a claim file, and `verify:entries` names a repair nobody can run. The sweep has to run inside `claim`, or dead reservations are only ever cleared by hand.',
  'IMP-389#scripts/plan-claim.ts#1':
    'Without the command the only cure for a divergent pair is a hand edit of another chat\\\\\'s marker, which is the collision this removes.',
  'IMP-389#scripts/post-git-merge.sh#1':
    'The hook is what makes it automatic: a merge that never calls reconcile ships the stale marker and `verify:plans` fails on main for every chat.',
  'IMP-389#scripts/verify-plans.ts#1':
    'The gate still refuses a divergent pair, but it now names the one command that repairs it instead of asking the reader which side is stale.',
  'IMP-389#src/domain/improvementClaims.ts#1':
    'The second pair this entry covers: an id claim and its entry repeat the same token in two files, so the rule that only a mismatch writes — and that the entry wins — has to stay one tested function. Pruning deletes files, so it is the same shape: a claim whose entry landed, or whose reservation is still fresh, is kept — the `newestEntry` comparison it replaced deleted a live reservation.',
  'IMP-389#src/domain/planClaims.ts#1':
    'The repair is one pure rule, so the CLI, the hook and the gate cannot disagree about which half wins; deleting it makes the marker writable by two chats again.',
  'IMP-392#vitest.config.ts#1':
    'Superseded by IMP-619: keeps `Math.min(4, Math.max(2, availableParallelism()))` so 2-core VMs run 2 workers and 4-core CI runners use all 4 cores.',
  'IMP-392#vitest.config.ts#2':
    'The faster worker count is only safe while each test file still gets its own module world; turning isolation off to win more seconds fails 16 files on shared state.',
  'IMP-393#src/components/__tests__/settingsScreenStoreProps.test.tsx#1':
    'The off-state of the calendar module is the only branch a typecheck cannot prove; without this case a dropped gate still compiles.',
  'IMP-393#src/components/routes/settings.tsx#1':
    'The settings route keeps one spread and no per-prop mapping; a hand-added attribute beside it is the regression this entry measures. The spread moved out of the boot shell with IMP-410.',
  'IMP-393#src/components/settingsScreenStoreProps.ts#1':
    'The calendar gate is the one decision in this mapping that is not a rename: moving it into the shell would make the screen\\\\\'s launcher depend on who renders it, which is what the seam removes.',
  'IMP-394#THIRD_PARTY_NOTICES.md#1':
    'Self-hosting turns a runtime load into a redistribution, so the licence text must travel with the app; the notices previously claimed the app shipped no web fonts.',
  'IMP-394#index.html#1':
    'The forbidden pair is the whole point: a CDN `<link>` reintroduced "just for a new weight" would pass every other gate in the repository.',
  'IMP-394#src/index.css#1':
    'All three families must keep a self-hosted face with a latin `unicode-range`; without the range a non-latin glyph is claimed by the subset and renders as tofu, and nothing else in the suite would notice.',
  'IMP-394#src/sw.ts#1':
    'A runtime font cache is dead weight once the files are precached, and its presence would re-open the third-party route it was written for.',
  'IMP-395#scripts/chunk-budget.json#1':
    'The prose chunk is data only while the budget names it; without the entry its bytes count as code and the next ledger landing needs a hand-raise again.',
  'IMP-395#scripts/verify-chunk-graph.ts#1':
    'The derived per-chunk ceiling is the whole point: a later edit that re-pins a number, or drops the source walk, puts the per-entry budget edit back on the write path.',
  'IMP-396#src/components/external-importer/ArchiveStagingSection.tsx#1':
    'Without the universal-importer branch the tray calls a staged .csv a ZIP again, which is what the audit reported.',
  'IMP-396#src/components/hub/HubImportsPanel.tsx#1':
    'The import entry keeps the sentence that says a matched record is replaced only when the file copy is newer, so the merge policy is stated where the import is chosen.',
  'IMP-396#src/components/importExport/ExportersSection.tsx#1':
    'The exporter button label is the one place the registry name reaches the owner; after the section moved out of the hub screen this is where that contract has to hold.',
  'IMP-396#src/domain/__tests__/exportersRegistry.test.ts#1':
    'Two exporters may share an extension but never a name; this is the check that keeps a future exporter from collapsing two buttons into one label.',
  'IMP-397#src/domain/backupVault.ts#1':
    'The synthetic `pedigree-backup` root built from an archive bundle is where a newer bundle used to become a current one.',
  'IMP-397#src/domain/models.ts#1':
    'The guard needs one owner: the archive ZIP path was missed precisely because three surfaces each read the stamp their own way.',
  'IMP-397#src/hooks/workspaceStore/startupSchemaNotice.ts#1':
    'The notice shares one banner slot with real errors, so the precedence and the dismissal rule must live in one pure place instead of being re-derived in the store and in App.tsx.',
  'IMP-397#src/storage/webSqliteAdapter.ts#1':
    'Boot still opens a database from a newer build, so the notice is the only thing standing between the user and editing into a loss.',
  'IMP-398#scripts/chunk-cycle-rules.ts#1':
    'The subset rule and the stale-entry warning are one mechanism: deleting either leaves the gate reporting a hidden-build failure it says it allows, and dropping the subset test turns "may shorten a cycle" into "may invent one". They live in the pure module so `chunkCycleRules.test.ts` can pin them without a `dist/` build.',
  'IMP-398#scripts/verify-chunk-graph.ts#1':
    'A gate that stopped calling the rule would pass every hidden build while the rule sat there tested and unused; the wiring is as load-bearing as the rule itself.',
  'IMP-398#scripts/verify-hidden-builds.ts#1':
    'The three flips are the scenarios a hidden release actually takes: an owned-screen cascade, every content module, and route-less plumbing. Losing one silently narrows what a pre-release check claims to cover.',
  'IMP-399#AGENTS.md#1':
    'The canonical wording sits beside the landing authority: block-boundary landing is the behaviour, `handoff:sync` is the check every platform copy names.',
  'IMP-399#scripts/handoff-sync.ts#1':
    'Unlanded commits are a failure by default at handoff start and at every block boundary, with `--allow-unlanded` as the only named exception, and the baseSha comparison is what names a claim main has moved past; drop either and the check only reports the happy path.',
  'IMP-399#scripts/plan-claim.ts#1':
    'A claim is the moment a handoff starts, so the refusal has to live there rather than in prose: without it, a plan is claimed from a stale tree and its steps describe code main already changed.',
  'IMP-399#scripts/verify-agent-config.ts#1':
    'Eight platform copies repeat the rule; the gate is what fails when one of them drops the sync step and starts landing a whole handoff at the end again.',
  'IMP-400#SECURITY.md#1':
    'The preflight step looks for a supported-version table and a disclosure route; without them a reporter has nowhere to send a finding.',
  'IMP-400#docs/THREAT_MODEL.md#1':
    'The posture section is what a later run compares the shipped policy against, and the owner-settings table is where the six settings a commit cannot create are recorded with the page that changes them.',
  'IMP-400#scripts/vite-plugin-csp.ts#1':
    'sql.js cannot instantiate without wasm-unsafe-eval, the inline-script hashes are what keep unsafe-inline out of script-src, and dropping object-src or base-uri re-opens paths the policy exists to close.',
  'IMP-400#vite.config.ts#1':
    'A policy that is not installed in the build is documentation: the plugin is the only thing that puts the meta tag into dist, and it is registered for builds only.',
  'IMP-401#src/domain/importedAnimalCompleteness.ts#1':
    'One rule, one place: the importer, the toast and the test read the same predicate, so a later "allow blank names" tweak cannot diverge between them.',
  'IMP-401#src/hooks/workspaceStore/backupImportController.ts#1':
    'The merge branch is where an anonymous record used to install; filtering there keeps every other import path honest without touching replace semantics.',
  'IMP-402#AGENTS.md#1':
    'This is the sentence an agent reads at close-out; without it §8 offers "nothing" and "the next request to type" as equals and a slice that landed picks the wrong one.',
  'IMP-402#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The worked example is what models copy; with only the "nothing" example in the file, the wrong line is the one demonstrated.',
  'IMP-402#prompts/master_system_prompt.md#1':
    'The master prompt outranks the platform files, so the exception has to be there too or a model reading it first still treats the next row as an offer it must not make.',
  'IMP-403#package.json#1':
    'The command is the interface: a script that only exists as a file is the one nobody runs before merging.',
  'IMP-403#scripts/README.md#1':
    'Every gate in this repo is listed with what it fails on, and a check that never appears in that table is invisible to the next agent that reads the repo instead of the chat.',
  'IMP-403#scripts/handoff-sync.ts#1':
    'The check runs itself when `origin/main` is ahead, so a merge is never started blind: `--no-fetch` reuses the sync fetch that already happened (and `FETCH_HEAD` is what that fetch wrote, so a stale tracking ref cannot hide the pending merge), and a check that could not be evaluated has to fail the sync (`process.exit(2)`) rather than let a PASS line stand — an unevaluated gate run reported as green is the failure this tool exists to remove.',
  'IMP-403#scripts/pre-merge-check.ts#1':
    'The gates must run on a checkout of the fetched commit, in a worktree that is detached and removed again; running them in the working tree is exactly the post-merge reading this tool exists to replace, and reading the gate list from `verify:gates` is what stops the check from drifting from the real chain. `core.excludesFile` keeps the symlinked `node_modules` from being read as uncommitted work, which would make the fetched tree look red for a reason it does not have. The `Cannot find (?:module|package)` branch is what separates a stale local install from a red commit: a declared-but-uninstalled dependency must read as unevaluated (exit 2, `npm ci`), never as main failing a gate.',
  'IMP-404#scripts/verify-human-register.ts#1':
    'The three legs are the whole currency contract: owner-check wording, the prompt copy it mirrors, and a tracked plan that still has open work. Removing any one turns the page back into prose nobody checks.',
  'IMP-404#src/components/AdminScreen.tsx#1':
    'The entry point is the Admin tool card. Removing it leaves an unreachable page and a dead lazy import in the admin chunk.',
  'IMP-404#src/domain/humanAttentionRegister.ts#1':
    'The reviewed date, the owner-check export and its generated-region markers are what the page reads and the gate re-renders; deleting the markers turns the one-edit wording change back into two copies that drift.',
  'IMP-406#src/components/DeviceCapabilityCard.tsx#1':
    'The matrix is the user-facing half: without the current-browser marker and the option list the card is back to a single opaque warning.',
  'IMP-406#src/domain/deviceCapability.ts#1':
    'Components read the guidance through the domain facade; a direct engine import from the card would break the layer rule the extraction gate enforces.',
  'IMP-406#src/engine/primitives/deviceCapabilityProfile.ts#1':
    'The brand × platform split is the whole change: collapsing it back to one browser name is exactly the defect that made "Firefox" advice wrong on three platforms at once.',
  'IMP-406#src/storage/deviceCapabilityDetector.ts#1':
    'Identity needs signals a user agent cannot give: whether the app is already installed, Brave’s Chrome-shaped UA, and the client-hint platform that survives UA reduction.',
  'IMP-407#AGENTS.md#1':
    'This is the file most agents actually receive, so the one sentence that sends them to the other two documents has to name the command that loads them; without it the load rule survives only in whichever file an agent happens to open.',
  'IMP-407#GEMINI.md#1':
    'A platform that loads only its own file must still be told the other two exist — and that the load leaves a receipt the gate compares, so skipping it is detectable rather than deniable.',
  'IMP-407#package.json#1':
    'The three documents cite `npm run rules:load` by name, and `verify:agent-config` resolves every cited script — so removing the command fails the gate instead of leaving the rule files pointing at nothing.',
  'IMP-407#scripts/agent-rules.ts#1':
    'The receipt must be a digest of the files as loaded, written outside the tree; anything that writes it into the repo turns a per-session receipt into a committed artifact that the next session inherits as proof it never had.',
  'IMP-407#scripts/verify-agent-config.ts#1':
    'The chain needles and the receipt comparison are the whole gate: dropping either one leaves a check that passes whether or not the rules were ever loaded.',
  'IMP-408#src/hooks/useLastRouteMemory.ts#1':
    'The remembered value goes through the same allowlist as a deep link, so a stale or hand-edited key cannot route the shell to a screen this build does not ship.',
  'IMP-408#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'Restoring must never outrank a link: a share target that names an animal decides the screen, and an emergency reset restores nothing.',
  'IMP-409#prompts/preflight/uni/manifest/preflight.manifest.json#1':
    'The step is scheduled from the manifest and nowhere else, so a hand-added launcher line would be overwritten by the next `preflight:gen --write`; the id and the phase are what make it run every sweep in the cheapest bracket.',
  'IMP-409#prompts/preflight/uni/run/read/regression-check-readme.md#1':
    'A step whose readme does not say what it is not gets re-scoped by the next reader into a second backup round trip; the dual-audience halves are also a lint gate.',
  'IMP-409#prompts/preflight/uni/run/regression-check.md#1':
    'Three of these are the whole design: expectation churn is the cheap detector, `UNVERIFIED: derived` is what stops a snapshot regenerated by the run from counting as evidence, and `deferred_gates` is how a shell-less Phase A run hands the upgrade rehearsal to `backup-check` instead of claiming it.',
  'IMP-409#src/domain/__tests__/promptsCatalog.test.ts#1':
    'The prompts catalogue is an exact inventory, so a new step prompt must appear in the literal list and the step count; that is what makes "every prompt is catalogued" a check rather than a claim.',
  'IMP-409#src/domain/promptsCatalog.ts#1':
    'A readme beside the prompts is documentation, not instructions anyone runs: the catalog test counts what this suffix list excludes, so a root `README.md` entering the catalog is a regression rather than a new prompt.',
  'IMP-410#scripts/hidden-omission-plan.ts#1':
    'The hider reads the route folder, not `src/App.tsx`; reverting to the shell parse would leave every hidden module shipping its screen while the gate still passed.',
  'IMP-410#src/App.tsx#1':
    'The shell mounting `ROUTE_VIEWS[route]` is what keeps a new screen out of `src/App.tsx`; a lazy screen declared or imported here puts the boot-SHA re-pin back on every screen builder.',
  'IMP-410#src/components/ShellModals.tsx#1':
    'One Module Per Route, Outside The Boot-Locked Shell: src/components/ShellModals.tsx keeps lazyNamedRoute, the behaviour this slice pins.',  "IMP-545#src/domain/pdfExporter.ts#1":
    "The check is one invariant of IMP-545 (`The PDF Writer Byte Helpers And File Tail Are Two Modules`): the exporter must import `assemblePdfDocument` and return its result, and the forbidden `pdfChunks` name keeps the byte writer from growing back inside the exporter. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-545#src/domain/pdf/pdfDocument.ts#1":
    "The check is one invariant of IMP-545 (`The PDF Writer Byte Helpers And File Tail Are Two Modules`): `assemblePdfDocument` and the `%PDF-1.4` header are what make the object table, the trailer and the header one tested unit, so the file tail cannot drift apart from the bytes it counts. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-545#src/domain/pdf/pdfPrimitives.ts#1":
    "The check is one invariant of IMP-545 (`The PDF Writer Byte Helpers And File Tail Are Two Modules`): `toPdfAscii` and `isValidJpegImage` are the byte-level helpers that must stay in the primitives module, which is what keeps PDF escaping testable without building a whole document. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-546#src/domain/backupArchive.ts#1":
    "The check is one invariant of IMP-546 (`Both Backup Builders Share One Photo Layout`): `selectArchivePhotos`, `archivePhotoPlacement` and their single call site keep both builders laying photos out through one function, so the two archives cannot disagree about where a photo lands. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-547#src/hooks/workspaceStore/useSyncActions.ts#1': "The check is one invariant of IMP-547 (`One Dependency List For Both Delta-Sync Callbacks`): it names the tokens that keep that promise in `src/hooks/workspaceStore/useSyncActions.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-231#src/domain/syncOutbox/merge.ts#1': "The check is one invariant of IMP-231 (`Rename the Application-State Model Cluster to the Workspace Vocabulary`): it names the tokens that keep that promise in `src/domain/syncOutbox/merge.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-233#src/domain/syncOutbox/merge.ts#1': "The check is one invariant of IMP-233 (`Rename the Application-State Model Cluster to the Workspace Vocabulary`): it names the tokens that keep that promise in `src/domain/syncOutbox/merge.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-462#src/domain/syncOutbox/diffing.ts#1': "The check is one invariant of IMP-462 (`IMP-462`): it names the tokens that keep that promise in `src/domain/syncOutbox/diffing.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-548#src/domain/syncOutbox.ts#1': "The check is one invariant of IMP-548 (`The Sync Outbox Splits Into Its Diffing And Merge Halves`): it names the tokens that keep that promise in `src/domain/syncOutbox.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-548#src/domain/syncOutbox/diffing.ts#1': "The check is one invariant of IMP-548 (`The Sync Outbox Splits Into Its Diffing And Merge Halves`): it names the tokens that keep that promise in `src/domain/syncOutbox/diffing.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-548#src/domain/syncOutbox/merge.ts#1': "The check is one invariant of IMP-548 (`The Sync Outbox Splits Into Its Diffing And Merge Halves`): it names the tokens that keep that promise in `src/domain/syncOutbox/merge.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-410#src/components/routes/index.tsx#1':
    'Both records are total over `WorkspaceRoute`, so a new route id without a module or a label fails the typecheck instead of rendering nothing.',
  'IMP-411#src/domain/__tests__/exportersRegistry.test.ts#1':
    'One animals table per bundle is the assertion that would have failed before the fix: two of them meant the link rows rebuilt the animals they reference with no sex and no birth date.',
  'IMP-411#src/domain/importers/herdBossNormalization.ts#1':
    'The pedigree rule matches on separators rather than `\\\\b`: `_` is a word character in JS, so `\\\\bpedigree\\\\b` silently skipped `pedigree_links.csv` and everything downstream inherited an animals-shaped table.',
  'IMP-412#scripts/plan-activity.ts#1':
    'One path-filtered log with `--no-merges` plus the reflog is what keeps the report at three git calls and keeps a landing merge from counting as an edit; dropping either reverts to one call per plan or to flagging this chat own work.',
  'IMP-412#scripts/plan-claim.ts#1':
    '`list` must enumerate every open plan rather than only claims, and `claim` must warn before taking a plan edited minutes ago; both depend on this pair, so removing it silently restores the claims-only view.',
  'IMP-412#scripts/verify-plans.ts#1':
    'Dropping the advisory line returns an unclaimed-but-active plan to looking free, which is the collision this entry exists to stop; dropping the WIP failure lets the one unambiguous "someone is on this" row pass unclaimed.',
  'IMP-412#src/domain/planClaims.ts#1':
    'The window and the predicate are the whole reporting rule; inlining either into a script would put the same number in two places and let the gate and the CLI disagree about what "worked" means.',
  'IMP-414#src/app/devHmrClientStub.ts#1':
    'The stub module is what every JSX module and CSS import reaches through `/@vite/client`; a hot context that dials a socket would put the two per-load errors back.',
  'IMP-414#vite.config.ts#1':
    'Removing the script tag is not enough: the refresh runtime imports `injectQuery` from this module, so the only place the socket can be refused is the module itself. Keep the stub ahead of Viteu2019s transform middleware.',
  'IMP-415#prompts/README.md#1':
    'Four files in that folder are named `master_system_prompt`, and the superseded copies are the larger ones — a listing alone points at the wrong file. The index is the only thing that says which one binds.',
  'IMP-415#scripts/agent-rules.ts#1':
    'The core is printed before the documents, not instead of them: the load has to be cheap enough to be worth doing, or the reason to skip it survives the gate.',
  'IMP-415#scripts/verify-agent-config.ts#1':
    'Presence of text is not coherence: a conflicted file carries both sides, so every needle check passes while no platform can follow the result. The marker sweep, the index needles and the load-command invariant are the three ways that hole was open.',
  'IMP-416#src/app/moduleHiderIds.ts#1':
    'One word is the whole switch for a route-less module: flipping it back puts the scanner launcher in front of keepers again, and this release has no proof the parser reads real cards correctly.',
  'IMP-417#index.html#1':
    'The markers are the contract the emitter rewrites: without them a build either fails loudly or ships twelve copies of the landing page, and the verification region is where the ownership proof is injected from secrets.',
  'IMP-417#public/robots.txt#1':
    'The prompt corpus is a developer artifact, not a page: moving it under `assets/` only keeps it out of the crawl path while the block and the on-demand fetch both stay.',
  'IMP-417#public/sitemap.xml#1':
    'The sitemap is the indexable URL budget; a single `<loc>` is the finding this entry exists to close, so the twelve tokenised entries must stay.',
  'IMP-417#scripts/prerender.ts#1':
    'The prerender emitter is the whole multi-URL surface: losing it leaves one indexable URL and the eleven screens back to query views, and dropping the breadcrumb leaves the structured data thinner than the audit measured.',
  'IMP-417#scripts/siteIdentity.ts#1':
    'The ownership proof must come from the build environment, never the tree: a committed verification value is a leaked secret, and a placeholder file is a failed verification the owner would discover in the console.',
  'IMP-417#scripts/verify-indexability.ts#1':
    'The gate is the code half of the verification dimension: without its text floor and crawl-budget ceiling a future build could shrink the pages back to a shell and still read as green.',
  'IMP-417#src/sw.ts#1':
    'A catch-all navigation fallback answered every unknown path with the shell at status 200, which is the soft-404 the crawl audit recorded; the worker must keep resolving a path to its own shell and answer everything else with the 404 document.',
  'IMP-418#scripts/README.md#1':
    'A gate whose table row still promises "every route in ROUTE_TITLES" is how the sweep came to be trusted for coverage it never had; the row names the route set and the failures it actually reports.',
  'IMP-418#scripts/verify-reflow-browser.ts#1':
    'Measured coverage has to be the coverage a link can reach: `DEEP_LINKABLE_ROUTE_NAMES` narrows the sweep to the screens a fresh profile can open, because `?route=` silently falls back to the dashboard for every other name — the difference between measuring a screen and measuring the dashboard twelve times. `routeTitles` carries each route\\\'s own name and `ROUTE_TITLES name` is the assertion that the page answered to it, which is what turns that fallback into a failure instead of a pass. `firstReadableLine` and `browser process exited` are the readable half: a mid-sweep crash must name the route, the viewport and the count taken, not Playwright\\\'s bare "Target page, context or browser has been closed".',
  'IMP-418#scripts/verify-reflow.ts#1':
    'The pinned sweep list has to agree with what the browser can measure in both directions: a route that becomes deep-linkable and is missing from `SWEPT_ROUTES` fails until it is swept, and a `SWEPT_ROUTES` entry no `?route=` link can open fails too, because that entry claims a measurement the app would serve as the dashboard. The `link-openable route(s)` PASS line is where the routes nobody can link to are named, so a screen is never invisible by omission.',
  'IMP-419#src/components/hub/HubSyncPanel.tsx#1':
    'The neutral banner is a third state beside the error and feedback lines, so a cancelled folder picker reads as a choice rather than a failure.',
  'IMP-419#src/components/hub/useHubImportActions.ts#1':
    'The directory-sync handler classifies `AbortError` as a cancel instead of an error, because a cancel is not a failure and must not paint the terracotta alert.',
  'IMP-420#src/domain/__tests__/deviceCapability.test.ts#1':
    'The regression this guards is invisible on desktop Chromium, which supports WebP encoding: only an iOS user agent with both probes false shows it, so the test pins that exact combination (iOS 17.5, no WebP, no createImageBitmap) and expects an empty `outdatedReasons` with the WebP gap still listed.',
  'IMP-420#src/engine/primitives/deviceCapabilityProfile.ts#1':
    'A feature gap is not age. iOS Safari on every version fails the canvas WebP probe by design, so folding that probe into the version list makes "Older Browser Compatibility Mode" fire on the newest phone — the exact false positive a keeper reads as the app being broken. Version majors decide the verdict; a capability gap belongs in `unavailableFeatures`, where the card names what replaces it.',
  'IMP-421#scripts/verify-human-register.ts#1':
    'The gate counts the waived rows and refuses an `except` id that is not a tickable row, so a typo cannot silently waive nothing. Without it a stale waiver keeps a red page green after the rows it names have been renamed.',
  'IMP-421#src/domain/humanAttentionRegister.ts#1':
    'A waiver must keep the rows and name the version that still owes them. Dropping `carriedTo` turns the waiver into a deletion, and dropping `except` waives the one press only the owner can make — the queue then reads empty while nothing shipped.',
  'IMP-421#src/domain/milestones.ts#1':
    'The release list must say human testing was waived rather than passed, and name the dispatch setting that powers the waiver. Without both lines the milestone reads as human-tested when no person ever opened a module.',
  'IMP-422#src/components/CrashErrorBoundary.tsx#1':
    'The crash screen is the last surface that can tell the user their records were not attached; the omission reason and its diagnostic are what stop an unreadable backup from reading as an empty workspace.',
  'IMP-422#src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx#1':
    'The test holds both halves of the contract: the diagnostic is recorded and the bundle names the omission, so neither half can be dropped in a later refactor.',
  'IMP-422#src/domain/supportBundle.ts#1':
    'The report is the member a support reader actually opens, so the omission has to be printed there rather than inferred from a missing data file.',
  'IMP-422#src/storage/storageProtection.ts#1':
    'A rolling backup that fails to read is data loss the caller must be able to see; returning null without a diagnostic is the swallow this entry closes.',
  'IMP-423#src/storage/__tests__/opfsExportCanary.test.ts#1':
    'Each substring pins one branch that was dark: the empty read-back, the verifier-supplied reason, the hidden-tab skip (a stubbed document, because the suite runs in node) and the cooldown that only a recorded failure can prove. Delete one and the suite still reports green while the branch goes silent again.',
  'IMP-424#AGENTS.md#1':
    'Two pointers and one rule. A moved section that leaves no pointer is a deleted rule, so the pointer is pinned beside the surviving hard stop; `gate row on the landed tip` is pinned because it was the needle `verify:agent-config` lost when the block moved out.',
  'IMP-424#docs/agent/HANDOFF_PROTOCOL.md#1':
    'The file Gemini auto-loads must still teach the status line, the block-boundary sync and where the claim mechanics went — otherwise the pointer is the only copy a Gemini session gets and a stale one sends it to a page that no longer explains `touch`.',
  'IMP-424#docs/agent/AGENT_READING_MAP.md#1':
    'The map is only worth having if it names what to skip, states the budget the always-loaded file is held to, and points at the one command that proves the rules were loaded. Without those three it is a table of contents, which is what an agent already had.',
  'IMP-425#index.html#1':
    'The two external tags and the prerender marker are the whole split: a missing script tag loses the crash screen, a missing stylesheet ships an unstyled first paint, and a missing marker stops `scripts/prerender.ts` from emitting the twelve crawlable pages.',
  'IMP-425#public/boot/first-paint.css#1':
    'Both first-paint surfaces are styled here — the no-JavaScript card and the crawlable introduction — so this sheet is what keeps them readable before React runs.',
  'IMP-425#public/boot/guard.js#1':
    'The moved file must still own the crash-window bookkeeping and the static-intro cleanup; an extraction that keeps the tag but drops these is a silently weaker boot guard.',
  'IMP-426#src/domain/improvementRegistry.ts#1':
    'The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be; `...NEW_ENTRIES` keeps the check pointed at the line that carries every per-file entry.',
  'IMP-426#src/domain/improvements/entries/imp-069.ts#1':
    'The migrated module is what the registry now imports for that entry — if its export name or id drifts, the registry either fails to compile or silently shows the wrong record under the right title.',
  'IMP-427#scripts/chunk-budget.json#1':
    'Both fell with the fix, so they are pinned at the measured value: the next slice must move them down deliberately rather than inherit headroom. Re-recorded again on 2026-12-02 when the screen and domain splits took the graph to 115 chunks / 635 edges, then to 631 edges when the prompt corpus became its own `prompts-prose` data chunk — the ratchet only ever moves down, with one re-recorded exception: on 2026-12-03 the native bridge gained an import of `MAX_JSON_BACKUP_BYTES` so the incoming-file ceiling is derived from the import limit instead of invented, taking the graph to 681 edges.',
  'IMP-427#scripts/chunk-cycle-allowlist.json#1':
    'The ratchet is empty because the graph is: a cycle key can only come back as a new failure, never as a re-recorded allowance.',
  'IMP-427#src/domain/importers/conflictResolver.ts#1':
    'A production importer that pulls the 3,000-line demo generator cannot be reasoned about separately; the predicate lives in models.ts.',
  'IMP-427#src/storage/capturedIdeasStore.ts#1':
    'The ideas store only needs OPFS read/purge helpers, so the facade import was a one-way edge into the sqlite chunk for no behaviour.',
  'IMP-427#src/storage/offThreadWorkerClient.ts#1':
    'Importing the facade here is what made offThreadWorkerClient and storage-sqlite import each other; the engine module carries the same helpers without the domain generator.',
  'IMP-427#vite.config.ts#1':
    'The four groupings are the fix for the remaining cycles; dropping one from its group rebuilds the cycle without failing a type check.',
  'IMP-428#.cursor/rules/engine-and-features.mdc#1':
    'A path-scoped file with no canonical pointer survives an edit to AGENTS.md §3 while still teaching the old boundary.',
  'IMP-428#docs/agent/CORE_DIGEST.md#1':
    'A copy with the claim command but no lifecycle pointer leaves the child-claim and release mechanics unreadable on that platform.',
  'IMP-428#.github/instructions/android-wrapper.instructions.md#1':
    'Same failure mode on the wrapper side; §2 is where the thin-shell rule lives, so the pointer names that section rather than a generic file.',
  'IMP-428#AGENTS.md#1':
    'The canonical claim bullet: without the release path and the heartbeat, a hold either never frees or frees silently, which is the collision the rule exists to stop.',
  'IMP-428#prompts/master_system_prompt.md#1':
    'Every platform loads this file and Aider loads it on every request; it was outside AGENT_FILES, so an agent that trusted it learned no claim rule while the gate stayed green.',
  'IMP-428#scripts/verify-agent-config.ts#1':
    'The five new checks are the fix: word-for-word agreement, scoped-carrier pointers, reversed instructions, the binding carrier set, and a statement test that refuses a hard stop which names its token without stating the rule. Dropping any one returns the gate to needle presence.',
  'IMP-429#src/components/SpeciesDashboardScreen.tsx#1':
    'The screen takes the facade door and asks the seam for its adapter calls; the optional flat action prop is what the old forty-six-attribute interface looked like, so its return is the regression this pin catches.',
  'IMP-429#src/components/__tests__/speciesDashboardStoreProps.test.tsx#1':
    'The species forwarding and the silent settings patch are the two adapters a typecheck cannot protect; the test is what stops them drifting after the move into the screen.',
  'IMP-429#src/components/__tests__/support/dashboardStoreStub.ts#1':
    'One stub for the four render suites keeps the facade door honest: a store key the hub gains or loses fails to compile here before any suite runs.',
  'IMP-429#src/components/routes/dashboard.tsx#1':
    'The route hands the builder its sources; the species the hub is on now comes from the store, so a route-level species name would be a second copy of it.',
  'IMP-429#src/components/speciesDashboardStoreProps.ts#1':
    'The screen\\\\\'s door is a Pick of the store rather than the whole surface, and the adapters live in one exported function: accepting `WorkspaceStore` here would put every key back in reach of the hub.',
  'IMP-430#src/components/importExportHubStoreProps.ts#1':
    'The door must stay a narrow Pick mapped through the facades; accepting the whole store would put every key back in reach of the hub, which is what the facade gate exists to stop.',
  'IMP-430#src/components/routes/importExport.tsx#1':
    'The route hands the builder its sources, not the 25 hub attributes; the hand-wired settings patch coming back is the state this entry replaces.',
  'IMP-431#src/domain/improvementRegistry.ts#1':
    'The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be; `...NEW_ENTRIES` keeps the check pointed at the line that carries every per-file entry.',
  'IMP-431#src/domain/improvements/entries/imp-155.ts#1':
    'The last id in the slice is the one a scripted move is most likely to truncate; pinning its export and id proves the range closed cleanly.',
  'IMP-432#src/domain/improvementRegistry.ts#1':
    'The assembler is where a retired part would be re-attached, so forbidding its path there is the durable form of the guard the part-file token used to be; `...NEW_ENTRIES` keeps the check pointed at the line that carries every per-file entry.',
  'IMP-432#src/domain/improvements/entries/imp-232.ts#1':
    'The last id of the slice is where a scripted range is most likely to stop early; pinning its export and id proves the range closed on the id it claimed to.',
  'IMP-433#src/domain/improvementRegistry.ts#1':
    'The assembler is the one place a retired part could be re-attached; forbidding its path there keeps the deletion real, while `...NEW_ENTRIES` proves the per-file entries are still what the registry assembles.',
  'IMP-433#src/domain/improvements/entries/index.ts#1':
    'With every legacy part gone this generated index is the whole registry; a hand edit here would be an entry that no module owns.',
  'IMP-434#src/storage/__tests__/crashLoggerSelfReporting.test.ts#1':
    'One test per storage arm keeps the failure observable: a broken IndexedDB must reach the console once, resolve the public function, and never feed its own message back into the log.',
  'IMP-434#src/storage/crashLogger.ts#1':
    'The logger cannot report through the channel it just failed on: the fallback binding must be captured before the interceptor installs, the re-entrancy flag must stay, and the storage messages are the only record that the history is incomplete.',
  'IMP-435#src/components/SpeciesDashboardScreen.tsx#1':
    'The hub still imports the pulse strip from its own module; inlining it again puts the summary back inside the screen this entry split.',
  'IMP-435#src/components/speciesDashboard/SpeciesAttentionAlerts.tsx#1':
    'The attention alerts keep one component of their own, so the hub has a single place for the alerts it shows instead of three ad-hoc blocks.',
  'IMP-435#src/components/speciesDashboard/SpeciesPulseStrip.tsx#1':
    'The strip must stay an exported component so the hub mounts it as a child; without the export the split becomes dead files beside a regrown body.',
  'IMP-436#src/components/HerdScreen.tsx#1':
    'The registry must compose the modules it was split into; a screen that stops importing them is a screen that regrew the body the split removed.',
  'IMP-436#src/components/herd/HerdBatchPrintPreview.tsx#1':
    'The preview must keep calling the shared batch-print builder, so what the user previews and what the download contains stay one renderer.',
  'IMP-436#src/components/herd/HerdCareJournal.tsx#1':
    'The care journal stays its own exported component, so the registry mounts it rather than re-implementing the list inline.',
  'IMP-437#src/components/development/MaintenanceWorkspace.tsx#1':
    'The destructive reset lab stays a mounted child of the console rather than a copy of its confirmations inside the shell.',
  'IMP-437#src/components/economics/ledgerDrafts.ts#1':
    'Draft building leaves the screen with `ledgerToDraft` exported, so the ledger form and the imported rows share one mapping.',
  'IMP-437#src/components/importExport/ExportersSection.tsx#1':
    'The exporters list renders from the registry entries (`exp.name`), so adding an exporter stays data instead of markup edits.',
  'IMP-438#src/domain/models.ts#1':
    'The client records live in their own module and models re-exports the shape; a second local definition is exactly the drift the split removes.',
  'IMP-438#src/domain/reportGenerators/exportFormats.ts#1':
    'CSV export stays one function, so a new report format cannot ship a second, divergent serialiser.',
  'IMP-438#src/domain/syncAndExports/thermalCageCard.ts#1':
    'The thermal cage card keeps one renderer for the printed card, the dashboard preview and the batch sheet.',
  'IMP-439#src/domain/improvementRegistry.ts#1':
    'The boot lock must name the App.tsx that is actually on disk; the test compares the recorded checksum against the file, so this invariant only has to prove the App.tsx row still exists.',
  'IMP-439#src/domain/improvements/rationales.ts#1':
    'Every invariant needs an explanation the registry test can resolve; these two keys stand for the fourteen that the extraction entries and their retargeted legacy invariants were missing.',
  'IMP-440#index.html#1':
    'Without `viewport-fit=cover` every `env(safe-area-inset-*)` resolves to 0 and the whole inset layer becomes dead CSS; the keyboard hint belongs beside it in the same meta tag.',
  'IMP-440#src/App.tsx#1':
    'The classes are only useful where the shell applies them — header, bottom bar, content wrapper — and `min-h-screen` is the 100vh form that is taller than the visible area on Safari.',
  'IMP-440#src/domain/improvementRegistry.ts#1':
    'The two edited entry files must stay pinned by their new hashes: the lock is what makes an accidental shell edit show up as a red gate instead of a background change.',
  'IMP-440#src/index.css#1':
    'The zoom floor, the inset arithmetic and the pull-to-refresh guard are all one-liners in this file: delete any of them and the phone regresses silently, because nothing else in the app repeats them.',
  'IMP-441#src/components/SpeciesDashboardScreen.tsx#1':
    'The screen reaches the store at the call site it uses; the seam answers only the calls that are not a rename, so a renamed store method must not come back as a prop-shaped binding.',
  'IMP-441#src/components/__tests__/speciesDashboardStoreProps.test.tsx#1':
    'The surface pin names the six adapters, and the silent settings patch is the one adapter a typecheck cannot protect.',
  'IMP-441#src/components/speciesDashboardStoreProps.ts#1':
    'The seam keeps the species prefix, the migration result its modal cannot take, the .ICS title and the silent settings patch; a bare rename in that object is the flat action list growing back.',
  'IMP-442#prompts/preflight/uni/manifest/preflight.manifest.json#1':
    'The coverage block is the register the new lint rules read. Without it the report and triage checks do not fail, they skip, which is the drift this fix exists to stop; the report pointer is what ties a completed step to a durable artifact, and `release-recovery` is the step that carries the one-way clock.',
  'IMP-442#prompts/preflight/uni/reports/_triage.md#1':
    'The two families are the durable line a run verdict survives in; with them gone the report has no family and the a11y/CI track can vanish without breaking a structural check.',
  'IMP-442#prompts/preflight/uni/scripts/preflight-lint.mjs#1':
    'These four fields are read by the report, triage and gate rules: renaming one without the other silences a rule while every filename still matches, and `PREFLIGHT_LINT_FAILED` is the verdict that keeps an unowned track from reading like a pass.',
  'IMP-443#src/app/ports/__tests__/incomingFilePort.test.ts#1':
    'The notice handler is judged by the diagnostic it records, so an accepted and a refused share each have a test that fails if the page stops listening.',
  'IMP-443#src/app/ports/incomingFile.tsx#1':
    'The page converts the worker notice into a diagnostics entry and collects parked files at once, which is the only record a user or support reader can reach after an empty inbox.',
  'IMP-443#src/domain/__tests__/shareTargetIntake.test.ts#1':
    'These cases are the whole refusal matrix, and the worker cannot be booted in a test: without them a future refactor can silently turn every refusal back into an empty inbox.',
  'IMP-443#src/domain/shareTargetIntake.ts#1':
    'The intake must return refusals as values: the worker still owes the user a redirect, and a thrown storage error would replace the import hub with an error page.',
  'IMP-443#src/sw.ts#1':
    'The worker is the only code that sees a share body, so the console line, the client postMessage and the intake call have to stay in the one handler that runs before the redirect.',
  'IMP-444#src/storage/__tests__/cloudAppFolderSync.test.ts#1':
    'The injected-transport cases pass while every real request line stays dark; these are the factories and the PKCE pair that a stubbed `fetch` has to reach for the suite to mean anything.',
  'IMP-444#src/storage/cloudAppFolderSync.ts#1':
    'A transport failure must stay a classified `CloudSyncTransportError` — the circuit breaker reads `classification`, so a plain `Error` would silently stop tripping it — and the PKCE challenge must stay S256.',
  'IMP-444#vitest.config.ts#1':
    'This suite earned the storage floor and this entry pinned it; the number itself now lives in the newest entry (IMP-451) so the next ratchet edits one place. A floor is raised only in the commit that adds the tests earning it.',
  'IMP-445#src/app/moduleHiderIds.ts#1':
    'The stub row is the whole code channel for a route-less module: dropping it silently restores the 60 KiB panel in the hub chunk while the module still reads as hidden.',
  'IMP-446#index.html#1':
    'A launch plate that is not linked is dead weight, and `viewport-fit=cover` is what makes every `env(safe-area-inset-*)` in the stylesheet resolve to anything on iOS.',
  'IMP-446#src/App.tsx#1':
    'The utilities are inert until the shell applies them — header, content column, bottom bar — and the variable they read is published by the hook mounted beside them.',
  'IMP-446#src/hooks/useKeyboardInset.ts#1':
    'The measurement, the source it reads and the cleanup are the three parts a refactor could drop while leaving sheets that look right until a keyboard opens or the shell unmounts.',
  'IMP-446#src/index.css#1':
    'The landscape gutters, the double-tap fix and the keyboard arithmetic live only here; nothing in the components repeats them, so removing one silently regresses a phone behaviour.',
  'IMP-446#vite.config.ts#1':
    'The launch plates are fetched by iOS, never by the app; precaching nine of them would spend the install budget on files the service worker has nothing to serve from.',
  'IMP-447#.github/copilot-instructions.md#1':
    'This file is headed for chat, inline and review modes and demanded the full reply protocol from all three; the exemption sentence is the only thing that makes the rule achievable where it is loaded.',
  'IMP-447#AGENTS.md#1':
    'The opener was described as two lines while listing three, then limited again to "one line" without naming which line; the 45-character limit is the working title, so the rule must say so or a literal agent cannot satisfy both sentences.',
  'IMP-447#docs/agent/AGENT_READING_MAP.md#1':
    'The map is the cursor every new agent follows and it quoted byte figures from before the claim and injection rules landed; the sum of the three ordered files is the per-request cost the route actually costs.',
  'IMP-447#scripts/verify-agent-config.ts#1':
    'The injection bullet is pinned as an agreed bullet, not a needle: a copy that mentions the phrase and weakens it beside the command would pass a presence check, and that is the failure this entry fixes.',
  'IMP-448#prompts/preflight/uni/reports/a11y-check.md#1':
    'The a11y report must say which rows the rendered sweep actually answered; replacing those rows with `UNVERIFIED` again would hide that the 320 px pass measured titles, headings and accessible names, and the known-open count is what keeps the canvas and sorting gaps from disappearing into a green score.',
  'IMP-448#prompts/preflight/uni/reports/ci-health.md#1':
    'The report is the durable half of the gate: a future run compares against `24/24` and the recorded LCP/TBT/CLS baseline, so a regression to `3 of 24` or to `UNVERIFIED` is visible in the report rather than buried in a transcript.',
  'IMP-448#scripts/verify-reflow-browser.ts#1':
    'A sweep that shares one browser cannot survive the first page that kills the process: `measureRoute` is the per-route process and its `finally` close, `LAUNCH_ARGS` carries the container-safe flags, `applyUserFontConfig` keeps a fontconfig-less runner from aborting Skia, and `fontFailureHint` turns that abort into the install that fixes it instead of a bare closed browser.',
  'IMP-449#src/components/HerdScreen.tsx#1':
    'The screen takes the door and derives its snapshot slices; a flat `onSaveAnimal` adapter prop or the dead OPFS flag would put the forty attributes back.',
  'IMP-449#src/components/herdScreenStoreProps.ts#1':
    'The door is a `Pick` of the store, not the facade intersection, and the adapters live in one bind function: a widened facade or a flat action list is the shape this entry replaced.',
  'IMP-449#src/components/routes/herd.tsx#1':
    'The route keeps calling the narrowing builder, so the shell still hands the seam its facades rather than the screen the store.',
  'IMP-450#docs/AGENT_RULES_GENERATED_FILES.md#1':
    'The generated-files page is the canonical fold-in rule outside `AGENTS.md`; leaving it at same-category only would contradict the verifier.',
  'IMP-450#src/domain/__tests__/granularity.test.ts#1':
    'The widening is the part that could silently regress to same-category-only; the named case is what fails when it does.',
  'IMP-450#src/domain/__tests__/ledgerContract.test.ts#1':
    'The compact render is only safe while a test proves the contract entry no longer carries the invariant block that the registry and recovery bundle still own.',
  'IMP-450#src/domain/improvementRegistry.ts#1':
    'The topic index is rendered into the ledger from the catalogue, so a topic that exists only in code is invisible to the agent the log is written for.',
  'IMP-450#src/domain/improvements/README.md#1':
    'The folder README is what a chat reads before logging; a topic layer it does not mention is a private convention.',
  'IMP-450#src/domain/improvements/granularity.ts#1':
    'Classification is what makes a topic actionable rather than decorative, and `bestTopic` is the cross-category widening: same thread, one shared working file, no new id.',
  'IMP-450#src/domain/improvements/topics.ts#1':
    'The catalogue, the per-category fallback and the ledger index are the three pieces a fold-in lookup needs; removing any one leaves agents guessing which entry is the open thread.',
  'IMP-450#src/domain/improvements/types.ts#1':
    'An optional, typed topic is what lets a new entry correct a misleading category without touching the 422 entries that already landed.',
  'IMP-451#src/storage/__tests__/capturedIdeasStore.test.ts#1':
    'Without a stubbed IndexedDB factory, an OPFS root and a backing adapter the suite can only reach the localStorage fallback — which is exactly the state this file was in at 38% — and the "no store accepted it" and cap refusals are the two messages a user actually sees.',
  'IMP-451#src/storage/capturedIdeasStore.ts#1':
    'The purge-and-retry wrapper, the bounded list and the cap are the three protections that keep a captured idea either saved or honestly refused; dropping one turns a full device into a silent data loss.',
  'IMP-451#vitest.config.ts#1':
    'The newest entry pins the measured storage floor; older entries keep the shape token so the next ratchet edits one place. A floor is raised only in the commit that adds the tests earning it.',
  'IMP-452#src/hooks/__tests__/persistenceFailureReporting.test.tsx#1':
    'Eleven action suites stub the port, so only a real hook against a failing adapter executes the quota and generic arms; without this test either can regress silently.',
  'IMP-452#src/hooks/useWorkspaceStore.ts#1':
    'Every write failure in the app funnels through this one reporter, so its branches decide what the screen says and what diagnostics keeps; a broken arm turns a full device into a bare "Could not save".',
  'IMP-452#src/storage/__tests__/cloudAppFolderSync.test.ts#1':
    'The corrupted-entry and refused-write cases are the only tests that execute those two warnings; the success paths never touch them.',
  'IMP-452#src/storage/cloudAppFolderSync.ts#1':
    'A cloud state that cannot be read or written leaves "not connected" after a reload, which is a real failure; the two warnings are what tell the user and support why it happened.',
  'IMP-453#src/domain/__tests__/binder.test.ts#1':
    'The suite is the byte-identity proof for five option combinations, so it has to keep importing the entry point, the kinship summary and the dossier builder it actually exercises.',
  'IMP-453#src/domain/binder.ts#1':
    'The entry point stays the only door: the exporter registry, the backup archive and the sync/export path import `generateSpeciesBinderHtml` from here (IMP-220 pins it), so this file keeps the context derivation and the builder calls rather than the page templates.',
  'IMP-453#src/domain/binderSections.ts#1':
    'One page kind per builder is what gives a printable section a single owner; a template edited here must not reach into the cover certificate or the stylesheet, because those are the pages a breeder signs.',
  'IMP-454#src/domain/models.ts#1':
    'Both settings are optional and additive on purpose: an older build must round-trip a newer backup without dropping the flag that keeps Getting Started from re-prompting.',
  'IMP-454#src/domain/onboarding.ts#1':
    'This module is the only definition of "brand new" versus "somebody uses this"; a screen or a strip that re-implements it will drift from the prompt the user already answered.',
  'IMP-454#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'Emergency startup recovery is the last place that must not invent records: it runs when the database just failed, and the owner is about to be asked what to do.',
  'IMP-454#src/storage/sqliteRowWriters.ts#1':
    'The fields only survive a save and a restart if the writer emits them; the mapper alone would read a key nothing writes.',
  'IMP-454#src/storage/webSqliteAdapter.ts#1':
    'These are the automatic boot paths. One reintroduced sample seed fills a real breeder workspace with test animals on a crash, a private-browsing session or a corrupt database.',
  'IMP-455#AGENTS.md#1':
    'The rule has to carry the measurement that justifies it: without the wall clock the next reader is back to guessing that the suite cannot fit, and without the *not run* wording the honest fallback line disappears with it.',
  'IMP-456#src/app/pedigreeAppWiring.ts#1':
    'The wiring entry points that are still referenced must survive a future purge of this file.',
  'IMP-456#src/domain/routePaths.ts#1':
    'Both are live: `src/sw.ts` imports them for the landing redirect, so the audit kept them while deleting the alias beside them.',
  'IMP-456#src/engine/primitives/sanitization.ts#1':
    'The sanitizers callers actually use stay; removing the unused helper must not take the live ones with it.',
  'IMP-457#src/app/ports/cloudAppFolderSync.ts#1':
    'This file carries part of this slice; the pin is what stops a later refactor from dropping that part silently.',
  'IMP-457#src/components/SettingsAndSyncScreen.tsx#1':
    'Settings has to reach cloud sync through the `../app/ports/cloudAppFolderSync` door, so a later adapter swap never makes the screen import `storage/` directly.',
  'IMP-458#src/hooks/workspaceStore/syncStateSlice.tsx#1':
    'The handlers object is what keeps the callback list in one place; if the slice goes back to listing each callback in the value and the deps separately, the duplication returns.',
  'IMP-459#src/engine/storage/browserProbes.ts#1':
    'The helper is the one place that pairs untracking with closing; if it stops deleting from the active set first, a threw close leaves the connection tracked forever.',
  'IMP-460#src/domain/models.ts#1':
    'The overrides must stay spread last; a default placed after them would silently override the caller and change what the importer and hook write.',
  'IMP-461#src/engine/storage/trackedTransaction.ts#1':
    'The runner is the only place the transaction is tracked now; if that call disappears, nothing aborts or untracks these transactions and a save can hang on a stalled write.',
  'IMP-465#scripts/verify-improvements.ts#1':
    'The gate has to measure the tree itself and be the only way a cap moves, or the budget becomes a comment that drifts from the payload it describes.',
  'IMP-465#src/domain/improvements/README.md#1':
    'The folder README is what a chat reads before adding a field; a guard it does not mention is a surprise failure in somebody else’s commit.',
  'IMP-465#src/domain/improvements/registryBudget.ts#1':
    'The policy is what makes a new field a compile error, and the per-entry allowance is what separates one more fix from one more field on all of them; removing either returns the registry to runaway growth.',
  'IMP-466#src/domain/improvements/README.md#1':
    'The folder README is what a chat reads before logging; an explanation rule it does not state is a private convention that will be broken.',
  'IMP-466#src/domain/improvements/rationales.ts#1':
    'The map is the only home for an explanation after this row, so an entry whose key is missing leaves its invariant unexplained and the suite fails on it.',
  'IMP-466#src/domain/improvements/registryBudget.ts#1':
    'Zero inline bytes and zero dead keys are the ratchet that keeps the evacuation done; without the measure, the next inline rationale or orphan explanation is invisible again.',
  'IMP-467#IMPROVEMENTS.md#1':
    'The ledger itself is the proof: a regenerated file without Id lines or with the stale milestone section means the render was bypassed.',
  'IMP-467#src/domain/improvementRegistry.ts#1':
    'The renderer is the only place that decides what an id line looks like in both shapes; a second copy elsewhere would drift from the parser.',
  'IMP-467#src/domain/improvements/types.ts#1':
    'The field was never populated and its removal is what lets `Changed:` be a path list, so it must not creep back as a dead property.',
  'IMP-467#src/domain/ledgerContract.ts#1':
    'The contract owns the shape: if the Id line leaves the shape block or the parser, a new entry renders ungreppable again and nothing fails.',
  'IMP-468#src/domain/__tests__/granularity.test.ts#1':
    'The quiet-day case is exactly what the old audit reported as nothing; pinning it is what stops a later change from silently restoring the empty report.',
  'IMP-468#src/domain/improvements/granularity.ts#1':
    'The three halves are one behaviour: a quiet day is audited at its newest ledger day, the overlap set includes invariant paths, and a component or prompt tree resolves to a topic instead of the category default.',
  'IMP-469#src/components/GettingStartedScreen.tsx#1':
    'The three choices and the tier-budget gate are the screen’s whole purpose; losing the budget check hands a Tier 1 phone a sample herd it cannot hold.',
  'IMP-469#src/components/WipedStorageRecoveryModal.tsx#1':
    'Recovery must not hide a sample reload behind a “start fresh” label again: the two resets stay separate, plainly named actions.',
  'IMP-469#src/components/herd/herdSelectors.ts#1':
    'The Sample tab keeps its `isSampleTestingId` predicate in the shared filter pass, so sample-only records stay separable from the keeper herd.',
  'IMP-469#src/components/HerdScreen.tsx#1': "The check is one invariant of IMP-469 (`Getting Started And One-Click Sample Data`): these tokens (`isSampleTestingId(a.id)`, `speciesSampleRecordCount`, `Sample`) are what keep that promise in `src/components/HerdScreen.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-476#src/components/__tests__/importExportHubBackupRestore.render.test.tsx#1': "The check is one invariant of IMP-476 (`The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested`): these tokens (`pedigree-encrypted-v1`, `Sync Local Shared Folder`, `Blocked empty backup export`, `upload at most 50 per batch`) are what keep that promise in `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-476#src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx#1': "The check is one invariant of IMP-476 (`The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested`): these tokens (`emitAsyncErrorToast`, `High memory usage detected, clearing photo cache`, `Array buffer allocation failed`) are what keep that promise in `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-476#src/hooks/__tests__/idleMaintenanceEffect.test.tsx#1': "The check is one invariant of IMP-476 (`The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested`): these tokens (`Scheduled 30-day automatic backup`, `Background export canary verification could not read back probe.`, `falls back to a 3.5 s timer when the browser has no requestIdleCallback`) are what keep that promise in `src/hooks/__tests__/idleMaintenanceEffect.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-476#vitest.config.ts#1': "The check is one invariant of IMP-476 (`The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested`): these tokens (`'src/components/**': { statements: 66`, `branches: 59`, `lines: 68`) are what keep that promise in `vitest.config.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-484#src/features/document-export/printStagePresenters.ts#1': "The check is one invariant of IMP-484 (`The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser`): these tokens (`isUnsafePrintStageUrlAttribute`, `PRINT_STAGE_MAX_SANITIZE_PASSES`, `!value.startsWith('data:image/')`) are what keep that promise in `src/features/document-export/printStagePresenters.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-484#src/domain/importers/universalPedigreeImporter.ts#1': "The check is one invariant of IMP-484 (`The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser`): these tokens (`stripScriptAndStyleBlocks`, `.replace(/&amp;/gi, '&')`) are what keep that promise in `src/domain/importers/universalPedigreeImporter.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-484#src/components/PrintPreviewModal.tsx#1': "The check is one invariant of IMP-484 (`The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser`): these tokens (`isUnsafePrintStageUrlAttribute`) are what keep that promise in `src/components/PrintPreviewModal.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-484#src/domain/suggestionsBacklog.ts#1': "The check is one invariant of IMP-484 (`The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser`): these tokens (`<script\\b[^>]*>[\\s\\S]*?<\\/script\\s*>`) are what keep that promise in `src/domain/suggestionsBacklog.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-484#scripts/verify-indexability.ts#1': "The check is one invariant of IMP-484 (`The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser`): these tokens (`<\\/script\\s*>`) are what keep that promise in `scripts/verify-indexability.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/engine/primitives/randomToken.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken`, `getRandomValues`, `fallbackSequence`) are what keep that promise in `src/engine/primitives/randomToken.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/engine/primitives/genericSync.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(8)`) are what keep that promise in `src/engine/primitives/genericSync.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/engine/storage/crossTabSync.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(10)`) are what keep that promise in `src/engine/storage/crossTabSync.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/storage/crashLogger.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(4)`) are what keep that promise in `src/storage/crashLogger.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/domain/models.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(16)`) are what keep that promise in `src/domain/models.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/engine/bridge/platformBridge.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(6)`) are what keep that promise in `src/engine/bridge/platformBridge.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/engine/storage/opfsStream.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(5)`) are what keep that promise in `src/engine/storage/opfsStream.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/native/pedigreeBridge.ts#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(6)`) are what keep that promise in `src/native/pedigreeBridge.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-485#src/components/SpeciesDashboardScreen.tsx#1': "The check is one invariant of IMP-485 (`Tab, Session And Outbox Identifiers Come From The Platform CSPRNG`): these tokens (`randomHexToken(3)`) are what keep that promise in `src/components/SpeciesDashboardScreen.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-488#src/components/speciesDashboard/TaskCheckoffTray.tsx#1': "The check is one invariant of IMP-488 (`The Breeding Checkoff Stands On Its Own`): these tokens (`export function TaskQuickCheckoff`, `export function BirthCheckoffTray`, `Palpated +`, `Missed / False`, `Save &amp; Complete`) are what keep that promise in `src/components/speciesDashboard/TaskCheckoffTray.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-488#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-488 (`The Breeding Checkoff Stands On Its Own`): these tokens (`<TaskQuickCheckoff`, `<BirthCheckoffTray`, `onSubmit={(e) => {`, `setActiveBirthCheckoffTaskId(null)`) are what keep that promise in `src/components/SpeciesHubBlocks.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-488#src/components/__tests__/speciesDashboardHub.render.test.tsx#1': "The check is one invariant of IMP-488 (`The Breeding Checkoff Stands On Its Own`): these tokens (`Palpated +`, `Record ${species.birthEventLabel}`, `Save & Complete`) are what keep that promise in `src/components/__tests__/speciesDashboardHub.render.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-489#src/hooks/workspaceStore/storeFacades.ts#1': "The check is one invariant of IMP-489 (`The Hooks Floor Holds, And Four Untested Screens Speak For Themselves`): these tokens (`export const selectShellFacade`, `export const selectDataFacade`, `export type WorkspaceStoreFacadeCoverage`) are what keep that promise in `src/hooks/workspaceStore/storeFacades.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-489#src/hooks/__tests__/useKeyboardInset.test.ts#1': "The check is one invariant of IMP-489 (`The Hooks Floor Holds, And Four Untested Screens Speak For Themselves`): these tokens (`--kb-inset`, `publishes the covered height once mounted`, `renderHook`) are what keep that promise in `src/hooks/__tests__/useKeyboardInset.test.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-489#src/components/__tests__/DeviceCapabilityCard.test.tsx#1': "The check is one invariant of IMP-489 (`The Hooks Floor Holds, And Four Untested Screens Speak For Themselves`): these tokens (`Apply Recommended Low-Memory Settings`, `Reopen Device Capability Details`) are what keep that promise in `src/components/__tests__/DeviceCapabilityCard.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-489#src/components/__tests__/CloudAppFolderSyncPanel.test.tsx#1': "The check is one invariant of IMP-489 (`The Hooks Floor Holds, And Four Untested Screens Speak For Themselves`): these tokens (`Reset Circuit Breaker & Retry Sync`, `Clear Memory Token`) are what keep that promise in `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-489#src/utils/__tests__/webPdfActions.test.ts#1': "The check is one invariant of IMP-489 (`The Hooks Floor Holds, And Four Untested Screens Speak For Themselves`): these tokens (`rasterDataUrlToPdfJpeg`, `buildAndDownloadPdfDocument`) are what keep that promise in `src/utils/__tests__/webPdfActions.test.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-487#src/domain/__tests__/modularLayerArchitecture.test.ts#1': 'The expectation moved to the group line for the files the group covers, and it is stated here rather than the test inventing a second rule.',

  'IMP-491#src/components/speciesDashboard/TaskRowChrome.tsx#1': "The check is one invariant of IMP-491 (`The Chore Row's Calendar Trail Has Its Own Chrome`): these tokens (`export function TaskRowHeader`, `export function TaskRowActions`, `Opened from calendar (dismiss)`, `Add chore to system calendar (.ICS)`, `Delete chore`) are what keep that promise in `src/components/speciesDashboard/TaskRowChrome.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-491#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-491 (`The Chore Row's Calendar Trail Has Its Own Chrome`): these tokens (`<TaskRowHeader`, `<TaskRowActions`, `onDismissHighlight={() => store.setHighlightedTaskId(null)}`, `store.deleteTask(t.id)`) are what keep that promise in `src/components/SpeciesHubBlocks.tsx`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-491#src/components/__tests__/speciesDashboardHub.render.test.tsx#1': "The check is one invariant of IMP-491 (`The Chore Row's Calendar Trail Has Its Own Chrome`): these tokens (`Opened from calendar (dismiss)`, `Delete chore`) are what keep that promise in the hub render suite. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-492#src/components/speciesDashboard/SpeciesBreedingsBlock.tsx#1': "The check is one invariant of IMP-492 (`The Pairings Card Stands On Its Own`): the pairings block keeps its own component and labels so the species hub cannot re-inline the table and quietly lose the empty and active states. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-492#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-492 (`The Pairings Card Stands On Its Own`): the hub must keep rendering the extracted pairings block rather than its own copy, which is what the entry promises. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-492#src/components/__tests__/speciesDashboardHub.render.test.tsx#1': "The check is one invariant of IMP-492 (`The Pairings Card Stands On Its Own`): the visible `Active Pairings` heading is the render proof that the block reached the screen. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-469#src/domain/onboarding.ts#1':
    'These are the four decisions rows 3–7 add on top of IMP-454: how many sample rows remain, which species hold them, whether the sample herd fits the device, and what a finished setup writes.',
  'IMP-469#src/hooks/workspaceStore/useBackupFileTransfers.ts#1':
    'An import must replace the sample herd of every species it brings, inside the same write, and say so in the receipt — otherwise sample and real records mix silently.',
  'IMP-469#src/hooks/workspaceStore/useSpeciesDataActions.ts#1':
    'The global add/remove pair and the setup write are the only ways sample rows appear or disappear by choice; each stays one `replaceSnapshot` write so a partial setup or a half-removed herd cannot be observed.',
  'IMP-469#src/storage/webSqliteAdapter.ts#1':
    'Only an explicit `initialSeed: sample` may seed the sample herds; every automatic and reset path lands on the empty shell while `allowSeedFresh` keeps skipping the wiped-storage pause.',
  'IMP-470#.aider.conf.yml#1':
    'Aider must still load the two documents that carry the protocol; dropping the master prompt is only safe while those two remain in its read list.',
  'IMP-470#AGENTS.md#1':
    'The two pointers are what makes the trim safe: a rule moved out without a named destination is a rule deleted, and the pinned status and injection rules must survive the budget pass that moved everything else.',
  'IMP-470#scripts/verify-agent-config.ts#1':
    'These three checks are the fix for the instrument gap the audit named: a measured reading map, both Roo carriers in agreement, and the site files no other gate reads.',
  'IMP-475#src/domain/__tests__/syncAndExports.test.ts#1':
    'The suite has to keep exercising the public entry point on both sides of the split - parse in, export out - because a moved reader the test no longer reaches can silently diverge from the writer.',
  'IMP-475#src/domain/syncAndExports.ts#1':
    'The seven parse helpers stay reachable through the sync/export module: the exporter registry, the archive reader and the suite import them from there, so the split moved the bodies, not the public door.',
  'IMP-475#src/domain/workspaceBackupParsing.ts#1':
    'Every entity-family reader lives in the new module, and the vault-envelope refusal is part of that contract: a JSON file that is not this app\\\\\'s backup must fail here, before any record family is written.',
  'IMP-481#src/app/ports/incomingFile.tsx#1':
    'A dropped, undecodable incoming file must be named, because otherwise a share from another app looks like it succeeded.',
  'IMP-481#src/domain/importers/herdBossNormalization.ts#1':
    'One unreadable entry must be counted and reported without discarding the rest of the file; a silent skip turns a corrupt import into missing animals.',
  'IMP-481#src/engine/bridge/platformBridge.ts#1':
    'Each bridge failure carries its own code so diagnostics can tell an external URL refusal from a post failure from a teardown failure.',
  'IMP-481#src/engine/storage/opfsStream.ts#1':
    'The stream adapter reports read errors through its callback so the caller decides; dropping the error here loses the only signal that a chunk failed.',
  'IMP-481#src/hooks/__tests__/persistenceFailureReporting.test.tsx#1':
    'The test is the proof this path stays covered: it forces the scheduler throw and asserts the local write survives while the failure is reported.',
  'IMP-481#src/hooks/useWorkspaceStore.ts#1':
    'A full disk must surface as a message naming the action, not a silent no-op; the safeguard keeps the session usable while making the failed write visible.',
  'IMP-481#src/native/pedigreeBridge.ts#1':
    'An incoming-file listener that fails silently means the feature simply stops working; the code makes that visible in the diagnostics log.',
  'IMP-481#src/storage/localSyncChannels.ts#1':
    'A checkpoint that cannot be read is a resync, not a crash; logging it is what distinguishes a lost handle from a lost workspace.',
  'IMP-481#src/storage/opfsStorage.ts#1':
    'The backup read failure decides whether restore proceeds; a swallowed rejection would present an empty vault as a valid one.',
  'IMP-481#src/storage/reminderScheduler.ts#1':
    'A reminder that cannot be shown is user-visible data loss; logging the due reminder keeps the failure auditable.',
  'IMP-482#scripts/prerender.ts#1':
    'The crawl surface follows the switch only while prerender reads the visible set and prunes the copied sitemap; a rebuild of both lists by hand is how a hidden screen keeps its page.',
  'IMP-482#scripts/verify-module-hidability.ts#1':
    'The gate is what makes a new module declare a way out of the build; dropping the gaps call turns it into a stub-path linter.',
  'IMP-482#src/app/moduleSharedCode.ts#1':
    'The shared-code register is the honest half of "why is this code still here?"; without `keptBy` the gate cannot prove the statement, and the entry becomes an excuse.',
  'IMP-483#src/hooks/__tests__/collectionActions.test.tsx#1':
    'The suite exercises the composed facade, which is the only shape a screen uses; per-module tests would miss a missing delegation.',
  'IMP-483#src/hooks/workspaceStore/collectionBackupImportActions.ts#1':
    'Both import paths stay behind one hook so a screen can offer JSON and archive restore without knowing which reader runs.',
  'IMP-483#src/hooks/workspaceStore/collectionClientRegisterActions.ts#1':
    'Reservations and waitlist actions stay together here because they share the same client register state.',
  'IMP-483#src/hooks/workspaceStore/collectionCrmReminderActions.ts#1':
    'The reminder action is the CRM hook outward edge; keeping it here means one module owns task creation.',
  'IMP-483#src/hooks/workspaceStore/collectionFinanceActions.ts#1':
    'Ledger and youth-project actions keep their own module so a finance edit does not pull the whole collection surface into a chunk.',
  'IMP-483#src/hooks/workspaceStore/collectionJudgeNotebookActions.ts#1':
    'Judge club and expense actions belong with the notebook they edit; splitting them would duplicate the notebook lookup.',
  'IMP-483#src/hooks/workspaceStore/collectionLogActions.ts#1':
    'Wool and journal actions move together: both are append-only records edited from the same screen.',
  'IMP-483#src/hooks/workspaceStore/useCollectionActions.ts#1':
    'The facade is the only door: the dependency type and the per-domain hooks are what let a screen import actions without reaching into a store module.',
  'IMP-486#src/components/SpeciesHubBlocks.tsx#1':
    'The hub must mount the extracted form with the submit, category and priority handlers it owns; a prop dropped in the move makes Add Chore save the wrong field.',
  'IMP-486#src/components/__tests__/speciesDashboardHub.render.test.tsx#1':
    'The render test drives Add Chore through Save Chore, which is what proves the extracted form is still wired into the hub rather than merely imported.',
  'IMP-486#src/components/speciesDashboard/NewTaskForm.tsx#1':
    'The chore form is its own component now, and it only stays usable while it keeps the exported props interface, the category and priority lists, and the Save Chore action together.',
  'IMP-487#docs/AGENT_RULES_GENERATED_FILES.md#1':
    'A summary that does not say where the rule lives reads as a competing definition; the pointer is what keeps the three documents from drifting apart again.',
  'IMP-487#prompts/master_system_prompt.md#1':
    'The prompt named the series case but not the topic case, so an agent following the prompt alone would open a second id for work the README would have folded in.',
  'IMP-487#scripts/verify-improvements.ts#1':
    'The gate is where a person looks after a run; a duplicate report nothing prints is a helper nobody sees.',
  'IMP-487#src/domain/improvementRegistry.ts#1':
    'One definition is checked once and reported against every owner; without the grouping, 73 repeated checks read as 73 pieces of evidence and a fix to one copy cannot be found.',
  'IMP-487#src/domain/improvements/README.md#1':
    'The folder README is where someone writing an entry looks first, so it is the copy that has to be complete; the other two documents are summaries and say so.',
  'IMP-487#src/domain/improvements/entries/imp-233.ts#1':
    'IMP-233 renamed the same workspace vocabulary that IMP-231 carries; the marker stops a reader from treating the older description as a second decision.',
  'IMP-493#src/components/SpeciesHubBlocks.tsx#1':
    'The dashboard must mount the extracted header with the same view-mode and board handlers; an inline copy is how the tested toolbar and the shipped one drift.',
  'IMP-493#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1':
    'The render test proves the extracted header still shows its housing-mode control and Add Location action inside the hub.',
  'IMP-493#src/components/speciesDashboard/SpeciesCagesHeader.tsx#1':
    'The cages header and its toolbar are exported on their own so the housing view can be rendered without the hub, while every toggle and dialog flag stays with the screen.',
  'IMP-495#src/components/speciesDashboard/CageOccupantChips.tsx#1':
    'The occupant chips are exported on their own so a cage card can be rendered without the hub, while the busy flag and unassign call stay with the screen.',
  'IMP-494#src/domain/__tests__/backupArchive.test.ts#1': "The check is one invariant of IMP-494 (`The Backup Archive Proves Its Species Scope, Streaming And Photo Merge`): the suite must keep calling the buffered and streamed builders, keep the stray-photo folder path and the plain refusal sentence, so a rewrite cannot quietly drop the flows this entry claims. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-494#src/domain/backupArchive.ts#1': "The check is one invariant of IMP-494 (`The Backup Archive Proves Its Species Scope, Streaming And Photo Merge`): `mergePhotosOnlyIntoSnapshot` and `sliceUtf16Safe` are the two guards the suite exercises, and naming them here stops a refactor from deleting the behaviour and leaving the test green. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-499#src/components/speciesDashboard/CagesNewCageForm.tsx#1': "The check is one invariant of IMP-499 (`The New Location Form Stands Alone`): the extracted Add Location card keeps its feedlot/maintenance section and its Saving.../Save Location button, so the screen cannot re-inline the form and lose the busy state. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-499#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-499 (`The New Location Form Stands Alone`): the hub must pass the advanced-section flag and `submitCage` into the extracted form rather than owning a second copy of it. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-499#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-499 (`The New Location Form Stands Alone`): the visible `Add Location` control is the render proof that the form reached the screen. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-500#src/components/speciesDashboard/SpeciesShowsHeader.tsx#1': "The check is one invariant of IMP-500 (`The Shows Header Stands Alone`): the extracted shows header keeps its title-with-deadline sentence and the `Add Show` control, so the screen cannot re-inline the header and drop them. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-500#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-500 (`The Shows Header Stands Alone`): the hub must keep handing the add-show and reorder controls to the extracted header rather than rendering its own copy. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-500#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-500 (`The Shows Header Stands Alone`): the visible `Add Show` control is the render proof that the header reached the screen. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-501#src/engine/storage/trackedTransaction.ts#1': "The check is one invariant of IMP-501 (`The Sync Channels Leave Transaction Arms To One Runner`): the shared `RunTrackedTxOptions` contract and its `settleOnFailure` arm are what the channels hand their transaction to, so a channel cannot quietly re-open its own settle block. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-501#src/storage/__tests__/runTrackedTx.test.ts#1': "The check is one invariant of IMP-501 (`The Sync Channels Leave Transaction Arms To One Runner`): the runner suite pins the value delivered on complete, the phase it reports and the failure settle, which is the behaviour every channel now relies on. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-502#src/components/DialogShell.tsx#1': "The check is one invariant of IMP-502 (`Dialogs Share One Shell`): the shell keeps the shared focus/labelling/backdrop wiring that every dialog would otherwise repeat, so a new dialog cannot grow a second, divergent copy. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-503#src/components/__tests__/activeSpeciesDataFixture.ts#1': "The check is one invariant of IMP-503 (`The Component Suites Share One ActiveSpeciesData Builder`): `activeDataFrom` builds the fixture from a real snapshot, and `totalRecordCount` keeps its derivation, so the render suites cannot drift back to hand-copied literals. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-504#src/components/speciesDashboard/SpeciesCagesList.tsx#1': "The check is one invariant of IMP-504 (`The Cages List Body Moves Out`): the extracted list keeps its own row body and the `Assign animal to <cage>` label, so the screen cannot re-inline the board and lose the disclosure. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-504#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-504 (`The Cages List Body Moves Out`): the hub must keep rendering the extracted list rather than a second copy of the rows. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-504#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-504 (`The Cages List Body Moves Out`): the cage and show render suite is the proof that the extracted list reaches the screen. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-495#src/components/speciesDashboard/SpeciesCagesList.tsx#1': "The list body renders the extracted occupant chips, so the housing view keeps the unassign control after the split. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-498#scripts/audit-docs.ts#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `scripts/audit-docs.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-498#docs/documentation-audit.md#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `docs/documentation-audit.md`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-498#docs/README.md#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `docs/README.md`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-498#docs/agent/AGENT_READING_MAP.md#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `docs/agent/AGENT_READING_MAP.md`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-498#scripts/README.md#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `scripts/README.md`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-498#src/components/README.md#1': "The check is one invariant of IMP-498 (`Internal Docs Carry Both Halves, And The Gate Says So`): it names the tokens that keep that promise in `src/components/README.md`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-509#src/components/speciesDashboard/SpeciesFeedBlock.tsx#1': "The check is one invariant of IMP-509 (`The Feed Inventory Card Stands Alone`): it names the tokens that keep that promise in `src/components/speciesDashboard/SpeciesFeedBlock.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-509#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-509 (`The Feed Inventory Card Stands Alone`): it names the tokens that keep that promise in `src/components/SpeciesHubBlocks.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-509#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-509 (`The Feed Inventory Card Stands Alone`): it names the tokens that keep that promise in `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-510#src/components/speciesDashboard/SpeciesShowsList.tsx#1': "The check is one invariant of IMP-510 (`The Shows List Moves Out`): it names the tokens that keep that promise in `src/components/speciesDashboard/SpeciesShowsList.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-510#src/components/SpeciesHubBlocks.tsx#1': "The check is one invariant of IMP-510 (`The Shows List Moves Out`): it names the tokens that keep that promise in `src/components/SpeciesHubBlocks.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-510#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-510 (`The Shows List Moves Out`): it names the tokens that keep that promise in `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-511#src/components/speciesDashboard/SpeciesShowEditorHeader.tsx#1': "The check is one invariant of IMP-511 (`The Show Editor Header Stands Alone`): it names the tokens that keep that promise in `src/components/speciesDashboard/SpeciesShowEditorHeader.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-511#src/components/SpeciesDashboardScreen.tsx#1': "The check is one invariant of IMP-511 (`The Show Editor Header Stands Alone`): it names the tokens that keep that promise in `src/components/SpeciesDashboardScreen.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-511#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-511 (`The Show Editor Header Stands Alone`): it names the tokens that keep that promise in `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/storage/__tests__/archiveAndImportWorker.test.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/storage/__tests__/archiveAndImportWorker.test.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/storage/__tests__/archiveAndImportWorkerOpfs.test.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/storage/__tests__/archiveAndImportWorkerOpfs.test.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/components/__tests__/herdScreenStoreProps.test.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/components/__tests__/herdScreenStoreProps.test.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/components/__tests__/herdScreenPrintAndArchive.render.test.tsx#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/components/__tests__/herdScreenPrintAndArchive.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/storage/__tests__/webSqliteAdapterJsonFallbackCollections.test.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/storage/__tests__/webSqliteAdapterJsonFallbackCollections.test.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/storage/__tests__/support/collectionFixtures.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/storage/__tests__/support/collectionFixtures.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/components/__tests__/CalendarIntegrationModals.render.test.tsx#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/components/__tests__/CalendarIntegrationModals.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-490#src/app/__tests__/pedigreePdfActions.test.ts#1': "The check is one invariant of IMP-490 (`The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested`): it names the tokens that keep that promise in `src/app/__tests__/pedigreePdfActions.test.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-512#src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx#1': "The check is one invariant of IMP-512 (`The Show Withdrawal Warning Stands Alone`): it names the tokens that keep that promise in `src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-512#src/components/SpeciesDashboardScreen.tsx#1': "The check is one invariant of IMP-512 (`The Show Withdrawal Warning Stands Alone`): it names the tokens that keep that promise in `src/components/SpeciesDashboardScreen.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-512#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-512 (`The Show Withdrawal Warning Stands Alone`): it names the tokens that keep that promise in `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-513#src/components/speciesDashboard/SpeciesShowResultsEditor.tsx#1': "The check is one invariant of IMP-513 (`The Results Table Stands Alone`): it names the tokens that keep that promise in `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-513#src/components/SpeciesDashboardScreen.tsx#1': "The check is one invariant of IMP-513 (`The Results Table Stands Alone`): it names the tokens that keep that promise in `src/components/SpeciesDashboardScreen.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-513#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1': "The check is one invariant of IMP-513 (`The Results Table Stands Alone`): it names the tokens that keep that promise in `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, and it is evaluated with the entry rather than duplicated beside it.",
  "IMP-495#src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx#1": "The check is one invariant of IMP-495 (\"The Cage Occupant Chips Stand Alone\"): the tokens \"Housing view mode\" in src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-505#src/engine/bridge/platformBridge.ts#1": "The check is one invariant of IMP-505 (\"The Bridge Diagnostics Channel Reaches A Reader\"): the tokens \"public getDiagnosticEvents()\", \"public onDiagnostic(\", \"private emitDiagnostic(\" in src/engine/bridge/platformBridge.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-505#src/native/pedigreeBridge.ts#1": "The check is one invariant of IMP-505 (\"The Bridge Diagnostics Channel Reaches A Reader\"): the tokens \"const engineEvents = baseBridge?.getDiagnosticEvents?.() ?? [];\", \"unsubscribeEngine\" in src/native/pedigreeBridge.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-505#src/app/pedigreeAppWiring.ts#1": "The check is one invariant of IMP-505 (\"The Bridge Diagnostics Channel Reaches A Reader\"): the tokens \"bridgeDiagnosticsUnsubscribe\", \"category: 'runtime'\" in src/app/pedigreeAppWiring.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-505#src/app/__tests__/bridgeDiagnosticDelivery.test.ts#1": "The check is one invariant of IMP-505 (\"The Bridge Diagnostics Channel Reaches A Reader\"): the tokens \"forwards a bridge diagnostic into the crash log through the production adapter\", \"keeps recording when a listener throws\" in src/app/__tests__/bridgeDiagnosticDelivery.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-506#src/storage/opfsStorage.ts#1": "The check is one invariant of IMP-506 (\"Storage Failures Stop Reporting Into A Void\"): the tokens \"Vault index could not be parsed; rebuilding it from the backups directory\", \"reportLostOpfsRead(\" in src/storage/opfsStorage.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-506#src/hooks/workspaceStore/useSyncActions.ts#1": "The check is one invariant of IMP-506 (\"Storage Failures Stop Reporting Into A Void\"): the tokens \"reportPersistenceFailure('mirror the pre-upgrade backup into the OPFS vault', error)\" in src/hooks/workspaceStore/useSyncActions.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-506#src/storage/__tests__/opfsVaultCorruption.test.ts#1": "The check is one invariant of IMP-506 (\"Storage Failures Stop Reporting Into A Void\"): the tokens \"expect(ring).toContain('Vault index could not be parsed')\" in src/storage/__tests__/opfsVaultCorruption.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-506#src/hooks/__tests__/syncOrchestration.test.tsx#1": "The check is one invariant of IMP-506 (\"Storage Failures Stop Reporting Into A Void\"): the tokens \"'mirror the pre-upgrade backup into the OPFS vault'\" in src/hooks/__tests__/syncOrchestration.test.tsx are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/breeding.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'save breeding record'\", \"'recalculate post-birth chores'\" in src/hooks/__tests__/breeding.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/careLogActions.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"save Bench entry for\", \"'delete care log entry'\" in src/hooks/__tests__/careLogActions.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/taskAndCareLogWrites.test.tsx#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"Could not reschedule chore\", \"Could not escalate chores\" in src/hooks/__tests__/taskAndCareLogWrites.test.tsx are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/animalsCrud.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'archive animal(s)'\", \"'save New Doe'\" in src/hooks/__tests__/animalsCrud.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/entityAdapters.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'ignore conflict for a1'\" in src/hooks/__tests__/entityAdapters.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/photoMutations.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'update primary cover photo'\", \"'update photo caption'\" in src/hooks/__tests__/photoMutations.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/reservationSale.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'complete sale AGR-7'\" in src/hooks/__tests__/reservationSale.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/speciesDataActions.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'clear all animal data'\", \"'restore factory defaults'\" in src/hooks/__tests__/speciesDataActions.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/speciesProfileWrites.test.ts#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'save Rabbit memo pad'\", \"'remove Rabbit species'\" in src/hooks/__tests__/speciesProfileWrites.test.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-507#src/hooks/__tests__/syncOrchestration.test.tsx#1": "The check is one invariant of IMP-507 (\"Every Persistence Failure Path Has A Test That Produces It\"): the tokens \"'mirror the pre-upgrade backup into the OPFS vault'\" in src/hooks/__tests__/syncOrchestration.test.tsx are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-508#scripts/verify-silent-catches.ts#1": "The check is one invariant of IMP-508 (\"A Silent Catch Has To Write Down Its Reason\"): the tokens \"--write-baseline\", \"silent catch with no written reason\" in scripts/verify-silent-catches.ts are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-508#scripts/silent-catch-baseline.json#1": "The check is one invariant of IMP-508 (\"A Silent Catch Has To Write Down Its Reason\"): the tokens \"platformBridge.ts\" in scripts/silent-catch-baseline.json are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-508#package.json#1": "The check is one invariant of IMP-508 (\"A Silent Catch Has To Write Down Its Reason\"): the tokens \"verify:silent-catches\" in package.json are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-508#.github/workflows/ci.yml#1": "The check is one invariant of IMP-508 (\"A Silent Catch Has To Write Down Its Reason\"): the tokens \"verify:silent-catches\" in .github/workflows/ci.yml are what keep that promise, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-516#src/storage/storageProtection.ts#1': "The four rolling-backup exports and their retention cap are the contract the suite drives: rename one and the backup path disappears, so the entry names them.",
  'IMP-516#src/storage/__tests__/storageProtectionRollingBackups.test.ts#1': "The suite must keep running against a real IndexedDB factory and keep the retention and no-IndexedDB cases; the strings are the proof it was not reduced to a smoke test.",
  'IMP-514#src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx#1': "IMP-514: src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-514#src/components/speciesDashboard/SpeciesShowFooter.tsx#1': "IMP-514: src/components/speciesDashboard/SpeciesShowFooter.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-514#src/components/SpeciesDashboardScreen.tsx#1': "IMP-514: src/components/SpeciesDashboardScreen.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-520#src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts#1': "IMP-520: src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-521#src/hooks/__tests__/startupHydrationRecovery.test.ts#1': "IMP-521: src/hooks/__tests__/startupHydrationRecovery.test.ts carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-521#src/hooks/__tests__/backupSyncFolderActions.test.tsx#1': "IMP-521: src/hooks/__tests__/backupSyncFolderActions.test.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-522#scripts/verify-silent-catches.ts#1': "IMP-522: scripts/verify-silent-catches.ts carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-522#scripts/silent-catch-baseline.json#1': "IMP-522: scripts/silent-catch-baseline.json carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-522#docs/agent/SILENT_CATCH_REASONS.md#1': "IMP-522: docs/agent/SILENT_CATCH_REASONS.md carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-515#src/components/__tests__/pedigreeOcrScannerPanel.render.test.tsx#1':
    'The panel had 0.7 % of its lines run, so the review queue — the screen between a photo and the import — could break on progress, a page switch or slot editing and no suite would notice.',
  'IMP-515#src/engine/storage/__tests__/browserStorageAdapters.test.ts#1':
    'The three adapters are the only way bytes reach memory, IndexedDB or OPFS; the quota-retry and VersionError-reset arms are exactly where a write either survives or is lost, and none of them had ever run.',
  'IMP-524#src/domain/geneticsEngine.ts#1': "The provenance analysis, the sandbox evaluation and the hypothetical-animal builder are the three public answers this entry covers; a rename removes the surface the suite drives.",
  'IMP-524#src/domain/__tests__/geneticsEngineProvenance.test.ts#1': "The suite must keep pinning the parent credit, the X-chromosome rules and the sandbox refusal to invent a variety, which are the behaviours a breeder acts on.",
  'IMP-530#src/domain/geneticsEngine.ts#1': "The per-species classifiers, the preset builder and hidden-allele inference are the three public answers this entry covers; a rename removes the surface the suite drives.",
  'IMP-530#src/domain/__tests__/geneticsEngineTaxonomy.test.ts#1': "The suite must keep pinning the variety each species prints and the contradictions inference reports, not just that the functions return a string.",
  'IMP-543#src/domain/geneticsEngine.ts#1': "Provenance, the pairing simulator and the sandbox evaluation are the three public answers this entry covers; a rename removes the surface the suites drive.",
  'IMP-543#src/domain/__tests__/geneticsEngineProvenanceAutosomal.test.ts#1': "The suite must keep pinning which parent each allele is credited to and when a slot is reported as uncommitted, not just that a source string is returned.",
  'IMP-543#src/domain/__tests__/geneticsEnginePairingSimulation.test.ts#1': "The suite must keep the odds, the sex split and every lethal or sensory alert at the severity the screen shows.",
  'IMP-554#src/domain/geneticsEngine.ts#1': "The formatter, sandbox and inference exports are what this entry covers; renaming one removes the surface the suite drives.",
  'IMP-556#src/domain/geneticsEngine.ts#1': "The simulator and provenance exports are what this entry covers; renaming one removes the surface the suite drives.",
  'IMP-558#src/hooks/workspaceStore/useStartupHydration.ts#1': "The landing resolver, the loader and the hook are what this entry covers; renaming one removes the boot surface the suite drives.",
  'IMP-558#src/hooks/__tests__/startupHydrationRemainder.test.ts#1': "The suite must keep the deep-link sentences, the rolling-backup recovery message and the deferred tidy-up outcomes a boot produces.",
  'IMP-567#src/storage/pwaUpdateManager.ts#1': "The purge, the updater init and the status hook are what this entry covers; renaming one removes the surface the suite drives.",
  'IMP-567#src/storage/__tests__/pwaUpdateRemainder.test.ts#1': "The suite must keep the precache purge scoped to build caches, the unavailable answer and the offline focus guard.",
  'IMP-571#src/domain/geneticsEngine.ts#1': "The provenance analyser and the locus writer are the surface both suites drive; a rename removes it.",
  'IMP-571#src/components/PWAInstallButton.tsx#1': "The install button is the only surface that renders the prompt or the iOS guide; a rename orphans the dialog suite.",
  'IMP-571#src/domain/__tests__/geneticsEngineFinalArms.test.ts#1': "The suite must keep the sire/dam/kit credit for an inferred allele and the queen’s son proof.",
  'IMP-571#src/components/__tests__/pwaInstallDialog.render.test.tsx#1': "The suite must keep the iOS guide openable and closable by both buttons, and the empty render where no install path exists.",
  'IMP-556#src/domain/__tests__/geneticsEngineProvenanceRemainder.test.ts#1': "The suite must keep the last coat names, the tentative X-linked note and the parent/offspring proofs a breeder reads.",
  'IMP-554#src/domain/__tests__/geneticsEngineRemainder.test.ts#1': "The suite must keep the lethal/health alerts, the refusals that leave a shorthand untouched, and the parent-proved X fills.",
  'IMP-549#src/domain/geneticsEngine.ts#1': "The per-species classifiers are what this entry covers; a rename removes the surface the suite drives through the species spec.",
  'IMP-549#src/domain/__tests__/geneticsEngineSpeciesVarieties.test.ts#1': "The suite must keep naming every species' varieties and keep the chinchilla lethals and guinea-pig roan verdict ahead of the coat name.",
  'IMP-534#src/components/__tests__/printPreviewCopyFailure.render.test.tsx#1': "The render test must keep driving a failed clipboard copy through the print preview so the fallback the user is offered stays covered.",
  'IMP-534#src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx#1': "The render test must keep mounting the gallery with a failing photo hydration so the recovery path is pinned rather than mocked away.",
  'IMP-523#src/components/animalEditor/AnimalEditorPhotoSection.tsx#1': "IMP-523: src/components/animalEditor/AnimalEditorPhotoSection.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-523#src/components/animalEditor/AnimalEditorArchivePrompt.tsx#1': "IMP-523: src/components/animalEditor/AnimalEditorArchivePrompt.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-523#src/components/animalEditor/AnimalEditorSpeciesFields.tsx#1': "IMP-523: src/components/animalEditor/AnimalEditorSpeciesFields.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-523#src/components/AnimalEditorModal.tsx#1': "IMP-523: src/components/AnimalEditorModal.tsx carries the tokens this check names; the rule and its playbook stay in the entry.",
  'IMP-515#src/storage/__tests__/pedigreeOcrScanner.test.ts#1':
    'The scanner is the one path where a wrong engine choice silently degrades a keeper\'s scan: the fast native detector must win when it fills slots, the worker must be skipped then, and its throw and timeout must still leave a manual draft instead of an error page.',
  'IMP-515#src/storage/__tests__/storageProtection.test.ts#1':
    'Clock skew and manual offline mode change timestamps and what the app believes it can reach; the rolling-backup lifecycle is the copy that survives a quota failure, so its write/list/load/delete arms are what a restore depends on.',
  'IMP-515#src/storage/__tests__/webImageOptimizer.test.ts#1':
    'The optimizer decides what a phone uploads and what a backup stores; an inflated passthrough or a missing Compact retry costs storage the keeper cannot see, and only the byte-level arms prove neither happened.',
  'IMP-527#docs/README.md#1':
    "The check is one invariant of IMP-527 (`The Joints Get a Guide, and the Pages Say What Is True`): these tokens (`WIRING_GUIDE.md`, `205-key snapshot`) are what keep that promise in `docs/README.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-527#docs/WIRING_GUIDE.md#1':
    "The check is one invariant of IMP-527 (`The Joints Get a Guide, and the Pages Say What Is True`): these tokens (`## PART 1 — FOR HUMANS`, `## PART 2 — FOR AI / DEVELOPERS`, `### 4. Routes and module hiding`, `### 8. Importer and exporter registry`) are what keep that promise in `docs/WIRING_GUIDE.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-527#src/app/pedigreeAppWiring.ts#1':
    "The check is one invariant of IMP-527 (`The Joints Get a Guide, and the Pages Say What Is True`): these tokens (`Wiring: docs/WIRING_GUIDE.md § 1`) are what keep that promise in `src/app/pedigreeAppWiring.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-527#src/hooks/workspaceStore/README.md#1':
    "The check is one invariant of IMP-527 (`The Joints Get a Guide, and the Pages Say What Is True`): these tokens (`205-key public surface`, `1,726`) are what keep that promise in `src/hooks/workspaceStore/README.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-529#src/domain/importers/herdBossImporter.ts#1':
    'The importer is now a runner over named passes, so a failure names the pass that broke instead of one anonymous import body.',
  'IMP-529#src/domain/importers/herdBossRunState.ts#1':
    'Preparation moved to its own module so the tables can name the state it returns without importing the importer back; the exported type is what keeps both passes on one shape.',
  'IMP-531#.github/WORKFLOWS_GUIDE.md#1':
    "The check is one invariant of IMP-531 (`The Pages Around The App Say What Is True`): these tokens (`All 10 Workflows`, `Repository Operations`, `Manual only — press Run workflow`) are what keep that promise in `.github/WORKFLOWS_GUIDE.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-531#android-wrapper/README.md#1':
    "The check is one invariant of IMP-531 (`The Pages Around The App Say What Is True`): these tokens (`stage-web-assets.sh`, `Step 3: Package the thin Android APK shell`) are what keep that promise in `android-wrapper/README.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-531#docs/HUMAN_ACK.md#1':
    "The check is one invariant of IMP-531 (`The Pages Around The App Say What Is True`): these tokens (`prompts/preflight/uni/run/release-recovery.md`) are what keep that promise in `docs/HUMAN_ACK.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-486#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-486 (`The Add Chore Form Stands On Its Own`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-491#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-491 (`A Chore Row Owns Its Header And Buttons`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-493#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-493 (`The Cages Header And Toolbar Stand Alone`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-499#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-499 (`The New Location Form Stands Alone`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-500#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-500 (`The Shows Header Stands Alone`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-504#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-504 (`The Cages List Body Moves Out`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-510#src/components/SpeciesDashboardScreen.tsx#1":
    "The check is one invariant of IMP-510 (`The Shows List Moves Out`): the screen now mounts the hub block map, so `SpeciesHubBlocks`, `<SpeciesHubBlockMap` and `blockIds={orderedBlockIds}` keep the block rendered in the order the screen decides instead of a copy re-inlined beside it. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#.github/workflows/security-audit.yml#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): `npm audit --audit-level=high` must stay with a status the step actually checks, so a high-severity advisory fails the workflow instead of scrolling past in a log nobody reads. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#.github/workflows/ci.yml#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): `Missing dist/404.html` is the assertion that fails the build when the soft-404 page was not emitted, and `npm ci` keeps the installed tree the one the lockfile records. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#.github/workflows/deploy-pages.yml#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): the publish job refuses to upload a `dist` without `Missing dist/404.html` present, so a deep link to a removed route cannot land on a Pages site with no fallback page. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#.npmrc#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): `legacy-peer-deps=true`, `audit=false` and `fund=false` keep the install reproducible and quiet on every runner, which is what made the earlier failure look like a flaky audit rather than a real one. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#AGENTS.md#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): the line about `verify:reflow-browser` needing Chromium keeps the sweep from being run on a host where that gate can only fail for the missing browser. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-532#package.json#1":
    "The check is one invariant of IMP-532 (`The Security Audit, the Install and the 404 Assertion Can Fail`): `\"verify:build\"` stays as one script that runs the build and the post-build gates, so CI and a chat run the same sequence instead of a hand-picked subset. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-487#scripts/verify-inventory.ts#1': "The check is one invariant of IMP-487 (`One Group, One Fold-In Rule, A Hard Budget`): it names the tokens that keep that promise in `scripts/verify-inventory.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-542#src/domain/reportGenerators.ts#1': "The check is one invariant of IMP-542 (`Each Report Family Builds Its Own Body`): it names the tokens that keep that promise in `src/domain/reportGenerators.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-542#src/domain/reportGenerators/reports/rosterReports.ts#1': "The check is one invariant of IMP-542 (`Each Report Family Builds Its Own Body`): it names the tokens that keep that promise in `src/domain/reportGenerators/reports/rosterReports.ts`, and it is evaluated with the entry rather than duplicated beside it.",

  "IMP-544#AGENTS.md#1":
    "The check is one invariant of IMP-544 (`The `receipts` Trigger Opens A Reply With Its Evidence And Never Gates It`): `## Receipts`, `Trigger: `receipts``, the non-blocking line and the `Impact:` field keep the receipts instructions complete, and the forbidden old wording keeps a pasted reply from being restored as a gate. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-544#docs/RECEIPTS_SKILL.md#1":
    "The check is one invariant of IMP-544 (`The `receipts` Trigger Opens A Reply With Its Evidence And Never Gates It`): the generated markers and the `4. REPORT FIRST, ONCE` step keep the portable skill copy and the AGENTS.md section telling the same procedure, so publishing one cannot leave the other behind. It is evaluated with the entry and never added as a second copy of the same check.",
  "IMP-544#scripts/audit-docs.ts#1":
    "The check is one invariant of IMP-544 (`The `receipts` Trigger Opens A Reply With Its Evidence And Never Gates It`): the docs audit names the skill file, so renaming or deleting it is a reported finding instead of a skill nobody can find. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-531#sites/README.md#1':
    "The check is one invariant of IMP-531 (`The Pages Around The App Say What Is True`): these tokens (`## What each file does`, `npm run sites:stage`, `gitignored`) are what keep that promise in `sites/README.md`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-535#src/native/pedigreeBridgeDeadArms.test.ts#1':
    "The check is one invariant of IMP-535 (`The Native Bridge Failure Arms Actually Run`): the tokens `BACK_HANDLER_ERROR`, `IOS_SYNC_SNAPSHOT_FAILED`, `ANDROID_POST_MESSAGE_FAILED`, `WEB_SHARE_FALLBACK` in src/native/pedigreeBridgeDeadArms.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-536#src/engine/storage/__tests__/opfsStream.test.ts#1':
    "The check is one invariant of IMP-536 (`Storage, Sync And Worker Failure Arms Actually Run`): the tokens `QuotaExceededError during streamed OPFS write` in src/engine/storage/__tests__/opfsStream.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-536#src/storage/__tests__/archiveWorkerFallback.test.ts#1':
    "The check is one invariant of IMP-536 (`Storage, Sync And Worker Failure Arms Actually Run`): the tokens `Web Worker unavailable in this browser context` in src/storage/__tests__/archiveWorkerFallback.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-536#src/storage/__tests__/opfsDeadArms.test.ts#1':
    "The check is one invariant of IMP-536 (`Storage, Sync And Worker Failure Arms Actually Run`): the tokens `Could not list OPFS /backups vault entries safely`, `Failed writing OPFS recovery dump` in src/storage/__tests__/opfsDeadArms.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-537#scripts/README.md#1':
    "The check is one invariant of IMP-537 (`The Wiring Guide Cannot Drift Silently`): these tokens (``Wiring:` head pointer naming a section`, `does not resolve`) are what keep that promise in `scripts/README.md`. It is evaluated with the entry and never added as a second copy of the same check.",  'IMP-557#src/components/herd/herdSelectors.ts#1':
    'The filter counts, filter+sort pass, window slice, carrier maps and COI builder stay pure functions that take plain arrays and maps, so they can be tested without mounting a screen.',
  'IMP-537#scripts/audit-docs.ts#1':
    "The check is one invariant of IMP-537 (`The Wiring Guide Cannot Drift Silently`): these tokens (`Seven read-only checks`, `wiring-guide references`, `which ${WIRING_GUIDE} does not define`, `has no such heading`) are what keep that promise in `scripts/audit-docs.ts`. It is evaluated with the entry and never added as a second copy of the same check.",
  'IMP-538#.gitattributes#1':
    'Both files are generated and a conflict in either has one correct outcome — the larger measurement and the union of the two appends — so the attribute names that outcome instead of leaving it to whoever resolves the merge.',
  'IMP-538#.githooks/pre-push#1':
    'The tree that fails is the one nobody tested: `HEAD` and `origin/main` were each green alone, and the hook runs the gate chain on their merge before the push, which is the last moment the failure is cheap to fix.',
  'IMP-538#scripts/merge-chunk-budget.mjs#1':
    'A conflicted budget has exactly one safe resolution, so asking a person is the defect: every ceiling is compared upward, which makes max per key the only answer that cannot hide a regression, and `--write-budget` re-records the true number afterwards.',
  'IMP-540#src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx#1':
    "The herd workbench is tested through the store it actually reads, so a filter, sort or bulk action that stops reaching the rows fails here rather than in a breeder's hands.",
  'IMP-540#src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx#1':
    "Mounting the real print preview is what reaches the screen's option wiring, so photo hydration and the batch card options stay covered instead of being mocked away.",
  'IMP-540#src/components/__tests__/importExportHubModes.render.test.tsx#1':
    "The hub's destructive actions are tested through their confirmations, so an import or export that skips its warning is caught before it can overwrite a workspace.",
  'IMP-540#src/components/__tests__/printPreviewModes.render.test.tsx#1':
    'The printed document is asserted as text and as the accent-ink marker, so the script and link scrubbing cannot regress while the iframe internals change.',
  'IMP-540#src/domain/__tests__/sampleDataPurge.test.ts#1':
    'Every purge is asserted against a snapshot that carries a seeded row, a live row and a foreign-species row in every collection, because that is the only shape in which a wrong filter is visible.',
  'IMP-540#src/storage/__tests__/webSqliteAdapterDarkPaths.test.ts#1':
    "The JSON fallback is the arm that keeps the app usable when SQLite cannot start, so every collection is driven through it rather than trusting the primary engine's tests.",
  'IMP-541#src/App.tsx#1':
    'The entry file must mount the popover through one AppHeaderOverflowMenu element with a headerOverflowDeps object, which is what keeps src/App.tsx under the boot-entry lock.',
  "IMP-539#src/components/ShellModals.tsx#1": "The check is one invariant of IMP-539 (`The Shell Dialogs Live In ShellModals, Not The Boot-Locked App`): `export interface AppShellModalDeps {` and `export function AppShellModals({ deps }: { deps: AppShellModalDeps })` in src/components/ShellModals.tsx are the whole point of the move — one typed deps object and one component — so the dialogs cannot drift back into the boot-locked entry file.",
  "IMP-539#src/App.tsx#1": "The check is one invariant of IMP-539 (`The Shell Dialogs Live In ShellModals, Not The Boot-Locked App`): `<AppShellModals deps={shellModalDeps} />` in src/App.tsx proves the boot-locked entry renders one element and hands over one deps object, which is what keeps `src/App.tsx` small enough to stay under the boot-entry lock.",
  "IMP-533#src/components/SpeciesHubBlocks.tsx#1": "The check is one invariant of IMP-533 (`The Hub Block Map Is One Module Over One Typed Deps`): `export interface SpeciesHubBlockDeps {`, `export function SpeciesHubBlockMap({` and `} = deps;` in src/components/SpeciesHubBlocks.tsx are the contract that makes the move safe — one typed deps object and one destructure, so the body cannot quietly read a binding the screen never passed.",
  "IMP-533#src/components/SpeciesDashboardScreen.tsx#1": "The check is one invariant of IMP-533 (`The Hub Block Map Is One Module Over One Typed Deps`): `const hubBlockDeps: SpeciesHubBlockDeps = {` and `<SpeciesHubBlockMap deps={hubBlockDeps} blockIds={orderedBlockIds} />` in src/components/SpeciesDashboardScreen.tsx prove the screen hands over one typed deps object and renders one element, keeping the ordering in the screen where it belongs.",
  "IMP-525#src/components/animalEditor/AnimalEditorGeneticsSection.tsx#1": "The check is one invariant of IMP-525 (`The Animal Editor Genetics Leave, and the Form State Becomes One Reducer`): the tokens `export const AnimalEditorGeneticsSection`, `Hidden Genetic Traits, Carrier Disclosures &amp; Branch Clearances` and `setLocusInGenotypeString` in src/components/animalEditor/AnimalEditorGeneticsSection.tsx are what keep the genetics body out of the modal without losing a locus editor, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-525#src/components/animalEditor/useAnimalEditorForm.ts#1": "The check is one invariant of IMP-525 (`The Animal Editor Genetics Leave, and the Form State Becomes One Reducer`): the tokens `export function useAnimalEditorForm`, `case 'genotypeRaw':` and `buildAnimalEditorFormState` in src/components/animalEditor/useAnimalEditorForm.ts are what keep the form state in one reducer with the genotype action it needs, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-525#src/components/AnimalEditorModal.tsx#1": "The check is one invariant of IMP-525 (`The Animal Editor Genetics Leave, and the Form State Becomes One Reducer`): the tokens `<AnimalEditorGeneticsSection`, `useAnimalEditorForm({` and `const [stagedPhotos, setStagedPhotos]` in src/components/AnimalEditorModal.tsx are what keep the modal composing the extracted pieces rather than re-inlining them, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-517#src/domain/shareTargetIntake.ts#1": "The check is one invariant of IMP-517 (\"Share And Sanitiser Inputs Are Refused At The Parser, Not After It\"): the tokens \"isDeclaredShareBodyTooLarge\" and \"request.headers.get('content-length')\" in src/domain/shareTargetIntake.ts are what keep the promise that an oversized share is refused before its body is buffered, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-517#src/domain/importers/universalPedigreeImporter.ts#1": "The check is one invariant of IMP-517 (\"Share And Sanitiser Inputs Are Refused At The Parser, Not After It\"): the widened end-tag pattern in \"HTML_SCRIPT_BLOCK_RE\" is what keeps a script block whose end tag carries attributes from surviving the strip, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-517#src/components/SettingsAndSyncScreen.tsx#1": "The check is one invariant of IMP-517 (\"Share And Sanitiser Inputs Are Refused At The Parser, Not After It\"): the token \"safeBreederLogoDataUrl\" in src/components/SettingsAndSyncScreen.tsx is what keeps the workspace-logo sink behind the raster sanitiser, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  "IMP-517#src/domain/__tests__/healthReference.test.ts#1": "The check is one invariant of IMP-517 (\"Share And Sanitiser Inputs Are Refused At The Parser, Not After It\"): the token \"hostIsRabbitOrg\" in src/domain/__tests__/healthReference.test.ts is what keeps the restricted-host assertion a parsed-hostname comparison rather than a substring test, and the check is evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-541#src/components/ShellModals.tsx#1':
    'The header overflow popover must keep one typed deps object and one component in ShellModals, so the boot-locked entry file stays small and the popover cannot drift back into it.',
  'IMP-552#src/storage/webSqliteAdapter.ts#1':
    "The check is one invariant of IMP-552 (`The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers`): it names the three module imports and re-exports that keep every call site on the adapter path while the definitions live elsewhere; it is evaluated with the entry rather than duplicated beside it.",
  'IMP-552#src/storage/webSqlitePhotoReads.ts#1':
    "The check is one invariant of IMP-552 (`The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers`): it keeps the six photo readers parameterised on `db` and `fallbackSnapshot` instead of reaching back into the adapter class; it is evaluated with the entry rather than duplicated beside it.",
  'IMP-551#src/engine/storage/trackedTransaction.ts#1': "The runner is the one place a storage transaction is tracked and settled now: if `runTrackedTx` or its `errorMessage` option disappear, each site would be wiring `tx.oncomplete`/`onerror`/`onabort` by hand again and a failed write would report nothing.",
  'IMP-551#src/storage/crashLogger.ts#1': "The diagnostic logger is the sharpest case: its four transactions resolve on failure so logging never throws, and the only thing that still proves the fold is that each call goes through `runTrackedTx` with its own message.",
  'IMP-553#src/features/viewport/zoomFocalPoint.ts#1': "The shared focal-point sum is the whole point of the seam: if `computeZoomAnchor` or `computeZoomScrollTargets` disappear, both screens go back to hand-writing the projection and scroll placement that used to drift.",
  'IMP-553#src/components/printPreviewGestures.ts#1': "The preview's pinch and wheel wiring lives here now, so the modal cannot re-open its own listener block; the cleanup it returns is what stops a second attach from stacking handlers.",
  'IMP-553#src/components/PrintPreviewModal.tsx#1': "The modal must reach the extracted gestures through `attachPreviewPinchAndWheelListeners`; an inlined copy would put the wiring back in the 1,900-line component the extraction was meant to shrink.",
  'IMP-550#src/domain/importers/herdBossImporter.ts#1': "The check is one invariant of IMP-550 (`The HerdBoss Importer Is Its Entry, Its Vocabulary And Its Three Passes`): it names the tokens that keep that promise in `src/domain/importers/herdBossImporter.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-550#src/domain/importers/herdBossNormalization.ts#1': "The check is one invariant of IMP-550 (`The HerdBoss Importer Is Its Entry, Its Vocabulary And Its Three Passes`): it names the tokens that keep that promise in `src/domain/importers/herdBossNormalization.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-550#src/domain/importers/herdBossTables.ts#1': "The check is one invariant of IMP-550 (`The HerdBoss Importer Is Its Entry, Its Vocabulary And Its Three Passes`): it names the tokens that keep that promise in `src/domain/importers/herdBossTables.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-481#src/domain/importers/herdBossTables.ts#1': "The check is one invariant of IMP-481 (`One Unreadable Table Must Not Throw Away The Rest Of The Import`): it names the tokens that keep that promise in `src/domain/importers/herdBossTables.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-529#src/domain/importers/herdBossTables.ts#1': "The check is one invariant of IMP-529 (`Read The Importer Before The Passes Move`): it names the tokens that keep that promise in `src/domain/importers/herdBossTables.ts`, and it is evaluated with the entry rather than duplicated beside it.",
  'IMP-552#src/storage/webSqliteRuntime.ts#1':
    "The check is one invariant of IMP-552 (`The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers`): it keeps both `sql.js` imports dynamic and the single memoized `createSqlJsStatic` entry point, so the WASM chunk stays out of the boot graph; it is evaluated with the entry rather than duplicated beside it.",
  'IMP-552#src/storage/webSqliteSchema.ts#1':
    "The check is one invariant of IMP-552 (`The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers`): it keeps the schema version, the ALTER ladder and the migration entry points in the module that now owns migration order; it is evaluated with the entry rather than duplicated beside it.",
  'IMP-557#src/components/HerdScreen.tsx#1':
    'The screen keeps the same useMemo wrappers and dependency arrays over the extracted selectors, so hook order and re-render reuse are unchanged while the maths lives in a module.',
  'IMP-568#src/components/economics/EconomicsHeaderBar.tsx#1': 'The header keeps the four tabs and their selected state.',
  'IMP-568#src/components/economics/LedgerTab.tsx#1': 'The ledger tab keeps its KPIs, filters and table in one module.',
  'IMP-568#src/components/economics/ProcessingTab.tsx#1': 'The processing tab keeps its schedule alert and harvest list.',
  'IMP-568#src/components/economics/ProjectsTab.tsx#1': 'The projects tab keeps the project card and its feed drawer.',
  'IMP-568#src/components/economics/EconomicsModals.tsx#1': 'Every economics modal is declared once, in one overlay module.',
  'IMP-568#src/components/EconomicsLedgerScreen.tsx#1': 'The screen composes the five modules and keeps only state and handlers.',
  'IMP-559#src/components/herd/AnimalProfileView.tsx#1': 'The profile page renders bindings and never imports the screen.',
  'IMP-559#src/components/herd/HerdListCard.tsx#1': 'The list card, rows and empty state stay a props-typed module.',
  'IMP-559#src/components/herd/HerdBulkActionBar.tsx#1': 'The bulk bar keeps its labels and its store calls.',
  'IMP-559#src/components/herd/HerdCarrierFilter.tsx#1': 'The carrier finder keeps its six modes and labelled search.',
  'IMP-559#src/components/herd/HerdOverlays.tsx#1': 'Every overlay is declared once, with its lazy modal imports.',
  'IMP-559#src/components/HerdScreen.tsx#1': 'The screen composes the panels and keeps only state and handlers.',
  'IMP-555#src/storage/webSqliteAdapter.ts#1': "IMP-555's check: the adapter extends the extracted base class, keeps `withLockedWrite`, and leaves no `save*` body behind.",
  'IMP-555#src/storage/webSqliteEntityWrites.ts#1': "IMP-555's check: the entity writes, helpers and abstract lock surface live in the base class, which never imports the adapter.",

  'IMP-562#src/domain/__tests__/showClassAgeBrackets.test.ts#1':
    "The check is one invariant of IMP-562 (`Show Class Brackets Use Calendar Months And The Local Day`): the tokens `expect(bracketOn('2025-02-10', '2025-08-10')).toBe('Intermediate')`, `expect(bracketOn('2025-12-05', '2026-03-04')).toBe('Pre-Junior')` in src/domain/__tests__/showClassAgeBrackets.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-562#src/domain/showDocuments.ts#1':
    "The check is one invariant of IMP-562 (`Show Class Brackets Use Calendar Months And The Local Day`): the tokens `calendarMonthsBetweenIso(animal.birthDateIso, refDate)` in src/domain/showDocuments.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-562#src/domain/woolFiber.ts#1':
    "The check is one invariant of IMP-562 (`Show Class Brackets Use Calendar Months And The Local Day`): the tokens `export function calendarMonthsBetweenIso(`, `if (d2 < Math.min(d1, daysInTargetMonth)) months -= 1;` in src/domain/woolFiber.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-563#src/engine/storage/__tests__/portableBundleIntegrity.test.ts#1':
    "The check is one invariant of IMP-563 (`The Portable Bundle Fingerprint Binds The Entries, Not A Line Layout`): the tokens `cannot be spoofed by a value that imitates the line layout`, `still restores a backup exported under the legacy line layout`, `rejects an entry encoding it cannot decode instead of restoring the raw text` in src/engine/storage/__tests__/portableBundleIntegrity.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-563#src/engine/storage/resilientStorageAdapter.ts#1':
    "The check is one invariant of IMP-563 (`The Portable Bundle Fingerprint Binds The Entries, Not A Line Layout`): the tokens `.map((e) => [e.key, e.encoding, e.value])`, `function legacyCanonicalEntriesBytes(`, `Portable storage bundle entry count does not match its entries`, `entry.encoding === 'utf8' || entry.encoding === 'base64'` in src/engine/storage/resilientStorageAdapter.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#docs/knowledge/05-engine-features-app.md#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the token `the Google Calendar transport re-exported for the app` in docs/knowledge/05-engine-features-app.md keeps the corrected provenance in the knowledge chapter, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/app/README.md#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the token `gives it each task's event payload from \`@domain/calendarExport\`` in src/app/README.md keeps the corrected provenance — that file is the Google transport, not the ICS feature binding — evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/app/adminModuleReference.ts#1':
    'The hide note says the .ics builder code stays with the boot wiring that imports it, which is the only reason the code ships after the calendar screens are hidden.',
  'IMP-564#src/app/moduleSharedCode.ts#1':
    'The `ics-calendar` shared-code reason names the real caller, the task-to-feed adapter in the boot wiring, so the module chart stops claiming breeding and the scheduler call the feature.',
  'IMP-564#src/app/pedigreeAppWiring.ts#1':
    'The adapter is tested but no screen calls it, and the docblock says so, so the next reader does not mistake it for the feed the app ships.',
  'IMP-564#src/domain/__tests__/calendarExport.test.ts#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the token `folds the shipped task feed to the 75-octet cap` in src/domain/__tests__/calendarExport.test.ts keeps that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/domain/calendarExport.ts#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the token `foldIcsContentLines(lines).join` in src/domain/calendarExport.ts keeps that promise — the builder the hub card, Settings hand-off and hooks actually download folds too — evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/engine/codecs/textFormats.ts#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the tokens `export const ICS_MAX_CONTENT_LINE_OCTETS = 75;`, `export function foldIcsContentLines(lines: readonly string[]): string[]` in src/engine/codecs/textFormats.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/features/ics-calendar/__tests__/icsLineFolding.test.ts#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the tokens `expect(stamp).toBe('DTSTAMP:20261201T080000Z');`, `folds multi-byte text without splitting a code point` in src/features/ics-calendar/__tests__/icsLineFolding.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-564#src/features/ics-calendar/icsBuilder.ts#1':
    "The check is one invariant of IMP-564 (`Calendar Exports Fold Content Lines And Normalise An Offset Stamp`): the token `foldIcsContentLines(lines).join` in src/features/ics-calendar/icsBuilder.ts keeps that promise — the content-agnostic builder folds through the one engine helper instead of its own copy — evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-565#scripts/verify-contract-changelog.ts#1':
    "The check is one invariant of IMP-565 (`Two Gates That Reported PASS On A Real Violation Now Fail Closed`): the tokens `no changelog line carries the current snapshot fingerprint` in scripts/verify-contract-changelog.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-565#scripts/verify-facades.ts#1':
    "The check is one invariant of IMP-565 (`Two Gates That Reported PASS On A Real Violation Now Fail Closed`): the tokens `import\\s*\\(\\s*`, `require\\s*\\(\\s*` in scripts/verify-facades.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-565#src/domain/__tests__/gateScriptsFailClosed.test.ts#1':
    "The check is one invariant of IMP-565 (`Two Gates That Reported PASS On A Real Violation Now Fail Closed`): the tokens `verify:facades fails a component that reaches the store by dynamic import`, `verify:contract fails a snapshot change with no fingerprint in the changelog` in src/domain/__tests__/gateScriptsFailClosed.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-566#docs/knowledge/09-evaluation-and-review.md#1':
    "The evidence chapter is the record of what ran and what did not; both audience halves must stay.",
  'IMP-573#src/storage/pwaUpdateManager.ts#1': "The check and the registration init are the two seams this slice closes; a rename leaves them dark again.",
  'IMP-573#docs/agent/COVERAGE_DARK_LINES.md#1': "The note must keep the unreachable list and the reason each line cannot be reached, so the next agent re-measures none of them.",
  'IMP-573#vitest.config.ts#1': "The floors are the ratchet itself: they must stay derived from the measured run (measured − 1) rather than lowered when a slice is hard.",
  'IMP-573#src/storage/__tests__/pwaUpdateFinalSeams.test.ts#1': "The suite must keep the rejecting-update answer and the no-registration guard, the two quiet seams a user never sees.",
  'IMP-566#scripts/knowledge-base.ts#1':
    "The route table must read the deep-link allowlist and module status or it misdescribes who can open a route.",
  'IMP-566#src/app/devHmrClientStub.ts#1':
    "Dev CSS injection calls the HMR stub's updateStyle; a no-op there unstyled the preview while every gate stayed green, so the pin follows the stub text to the module that now owns it.",
  'IMP-569#src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts#1':
    "The check is one invariant of IMP-569 (`An Inch Mark In A Cell Stops Swallowing The Next Row`): the tokens `keeps every row when a value carries an inch mark`, `still reads a quoted delimiter and a doubled quote` in src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-569#src/features/csv-importer/csvParser.ts#1':
    "The check is one invariant of IMP-569 (`An Inch Mark In A Cell Stops Swallowing The Next Row`): the tokens `else if (ch === '\"' && currentCell === '') {` in src/features/csv-importer/csvParser.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-570#src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts#1':
    "The check is one invariant of IMP-570 (`Imported Numbers Read A Decimal Comma Instead Of Rescaling It`): the tokens `treats a comma as a decimal mark unless it groups three digits`, `rejects an unreadable number instead of importing a guess` in src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-570#src/features/csv-importer/csvImporter.ts#1':
    "The check is one invariant of IMP-570 (`Imported Numbers Read A Decimal Comma Instead Of Rescaling It`): the tokens `const n = parseCsvNumber(trimmed);` in src/features/csv-importer/csvImporter.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-570#src/features/csv-importer/csvParser.ts#1':
    "The check is one invariant of IMP-570 (`Imported Numbers Read A Decimal Comma Instead Of Rescaling It`): the tokens `export function parseCsvNumber(raw: string): number {`, `(,\\d{3})+(\\.\\d+)?$/.test(s)` in src/features/csv-importer/csvParser.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-574#src/components/JudgeNotebookScreen.tsx#1':
    'The shell mounts the panels and keeps every hook, state value, lock and dialog ref, which is what keeps the rendered element tree identical to the unsplit screen.',
  'IMP-574#src/components/judge/JudgeAssignmentModal.tsx#1':
    'The assignment editor owns its validation, its two-step delete and its dialog ref through `DialogShell`, so the show and bid rules have one owner.',
  'IMP-574#src/components/judge/JudgeClubModal.tsx#1':
    'The club editor owns its form state and validation, so a club-field change is one file and its own test.',
  'IMP-574#src/components/judge/JudgeClubsTab.tsx#1':
    'The club contacts table keeps its own Add control and empty state, so the section is reachable without the header.',
  'IMP-574#src/components/judge/JudgeContractsTab.tsx#1':
    'The contracts table keeps its agreement preview beside it, because the preview is the only readable form of the contract being marked.',
  'IMP-574#src/components/judge/JudgeExpenseModal.tsx#1':
    'The expense editor owns its amount parsing, reimbursable toggle and validation, so money rounding has a single place to change.',
  'IMP-574#src/components/judge/JudgeExpensesTab.tsx#1':
    'The expense table keeps its search, category filter, reimbursement toggle and mileage-log hand-off in one section.',
  'IMP-574#src/components/judge/JudgeHeader.tsx#1':
    'The header keeps the re-enable banner, the double-booking warning, the KPI strip and the tab bar in one file, so the notebook\'s opening surface cannot drift from the tabs it opens.',
  'IMP-574#src/components/judge/JudgePrintPreviews.tsx#1':
    'The printable previews stay out of the tables that trigger them, so a print-layout change cannot alter what the table renders on screen.',
  'IMP-574#src/components/judge/JudgeShowsTab.tsx#1':
    'The shows and bids table keeps its search, bid, contract and timeframe filters and its quick bid/contract actions together, so a filter change cannot half-apply.',
  'IMP-574#src/components/judge/judgeNotebookTypes.ts#1':
    'The section union and the three form states are types only, shared by the panels and the shell without importing either.',
  'IMP-574#src/components/judge/judgeStatusTone.ts#1':
    'The bid-status tint stays a pure switch, so a new status is one arm rather than a colour literal repeated in a card.',
  'IMP-575#src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts#1':
    "The check is one invariant of IMP-575 (`A Metadata-Only Save Keeps The Tag And Receipt Photo Previews`): the tokens `keeps both feed tag columns when a hydrated row comes back without images`, `keeps both receipt columns when a hydrated row comes back without images`, `still clears the image when both fields are absent, and when a tag photo is purged` in src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-575#src/storage/sqliteRowWriters.ts#1':
    "The check is one invariant of IMP-575 (`A Metadata-Only Save Keeps The Tag And Receipt Photo Previews`): the tokens `const thumbBlanked = f.tagPhotoThumbnailDataUrl === '';`, `if (!f.tagPhotoPurgedAtIso && (thumbBlanked || (!safePhoto && safeThumb))) {`, `'tag_photo_thumbnail_data_url',`, `if (thumbBlanked || (!safePhoto && safeThumb)) {` in src/storage/sqliteRowWriters.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-576#src/storage/__tests__/workerTimeoutRejectsJob.test.ts#1':
    "The check is one invariant of IMP-576 (`A Timed-Out Background Job Rejects Instead Of Hanging Forever`): the tokens `rejects the timed-out job with the timeout reason instead of leaving it pending`, `rejects every job in flight when one of them times out` in src/storage/__tests__/workerTimeoutRejectsJob.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-576#src/storage/offThreadWorkerClient.ts#1':
    "The check is one invariant of IMP-576 (`A Timed-Out Background Job Rejects Instead Of Hanging Forever`): the tokens `// Do NOT delete this job first`, `Archive operation timed out in background worker.` in src/storage/offThreadWorkerClient.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-577#docs/knowledge/01-system-overview.md#1':
    'The doctrine is the reason this module may reach the network at all, so the knowledge base keeps the distinction and names the calendar as its example.',
  'IMP-577#src/components/settings-sync/CalendarSection.tsx#1':
    'A build that carries a client must not ask for one, and the screen must say what a connection sends before the user presses the button that sends it.',
  'IMP-577#src/hooks/workspaceStore/useTaskCalendarActions.ts#1':
    'The silent attempt is reachable only from this click handler, so no launch or reload can start a network navigation on a device that is offline.',
  'IMP-577#src/utils/googleCalendarClient.ts#1':
    'The shipped client and the silent-retry gate are what make Connect a click; a forced consent screen or a settings-only client would put the key hunt back in the user hands.',
  'IMP-578#src/storage/__tests__/webSqlitePhotoReads.test.ts#1':
    "The check is one invariant of IMP-578 (`The Receipt Batch Reader Keeps One Id-Only Path`): the tokens `expect(prepare).not.toHaveBeenCalled();`, `The reader must answer` in src/storage/__tests__/webSqlitePhotoReads.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-578#src/storage/webSqlitePhotoReads.ts#1':
    "The check is one invariant of IMP-578 (`The Receipt Batch Reader Keeps One Id-Only Path`): the tokens `export async function loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb`, `if (!entryIds || entryIds.length === 0) return out;` in src/storage/webSqlitePhotoReads.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-579#src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts#1':
    "The check is one invariant of IMP-579 (`A Lightweight Read Refuses A Preview Over The Cap`): the tokens `drops a stored preview over the cap the hydration helper refuses`, `keeps a preview under the cap unchanged, and promotes an under-cap full image as before` in src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-579#src/storage/sqliteSnapshotReaders.ts#1':
    "The check is one invariant of IMP-579 (`A Lightweight Read Refuses A Preview Over The Cap`): the tokens `CASE WHEN (CASE WHEN length(thumbnail_data_url) > 0 THEN length(thumbnail_data_url) ELSE length(data_url) END) > ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}`, `'' AS data_url` in src/storage/sqliteSnapshotReaders.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-580#THIRD_PARTY_NOTICES.md#1':
    'The licence record is the written claim a reader relies on, so a manifest version it does not state is an unattributed vendored file.',
  'IMP-580#scripts/hidden-payload-manifest.ts#1':
    'A hash proves which bytes ship, not which upstream they came from; the package and version beside it are what make an older build with a valid hash fail review.',
  'IMP-580#scripts/knowledge-base.ts#1':
    'The hidden-payload table is where the exception is read; a row without its upstream leaves the reader unable to tell which package ships.',
  'IMP-580#scripts/verify-module-hidability.ts#1':
    'Provenance is audited only if the gate that proves a module can leave the build also compares the manifest with PAYLOAD_UPSTREAM and the licence notices.',
  'IMP-581#scripts/improvement-id.ts#1':
    "The check is one invariant of IMP-581 (`The Claim Gates Read The Newest Fetched Ref, Not A Frozen origin/main`): the tokens `'merge-base', '--is-ancestor'`, `the newer of the fetched main` in scripts/improvement-id.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-581#scripts/registry-entries.ts#1':
    "The check is one invariant of IMP-581 (`The Claim Gates Read The Newest Fetched Ref, Not A Frozen origin/main`): the tokens `function resolveRemoteTip`, `the newer of the refs that resolve` in scripts/registry-entries.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-582#src/components/__tests__/pedigreeScreenModes.render.test.tsx#1':
    "The pedigree workbench is read by a breeder deciding whether to breed, so the suite asserts the coefficient, the known-ancestor count and the generation controls the screen prints — not the chart's internals.",
  'IMP-582#src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx#1':
    "Settings is where a single wrong button erases a workspace, so every destructive path is asserted through its confirmation and through the store effect it leaves behind.",
  'IMP-582#src/domain/__tests__/dataHealthCheck.test.ts#1':
    "The health report tells an owner what is broken and what the repair will do, so every finding's code, count and sentence is asserted, and each repair is re-checked by the report that follows it.",
  'IMP-582#src/engine/primitives/__tests__/pdfDocumentExtractor.test.ts#1':
    "A PDF the app cannot read has to say why in the owner's words, so the refusals and the extracted page text are asserted rather than the parser's shapes.",
  'IMP-582#src/engine/storage/__tests__/opfsStream.test.ts#1':
    "The OPFS sink is the path a large export takes, so its chunk boundaries, close/abort arms and the error each failure surfaces are pinned where a caller would see them.",
  'IMP-582#src/storage/__tests__/feedTagOcr.test.ts#1':
    "The feed-tag reader decides what lands in the ledger, so the parsed lot, the confidence band and each fallback sentence are asserted instead of the engine's internal calls.",
  'IMP-583#src/storage/__tests__/logicalCounterMonotonic.test.ts#1':
    "The check is one invariant of IMP-583 (`A Logical Counter Never Reverses Under A Refused Storage Write`): the tokens `keeps an operation clear of the watermark a delta file already carried`, `hands out strictly increasing counters across refusal, recovery and no-storage` in src/storage/__tests__/logicalCounterMonotonic.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-583#src/storage/localSyncChannels.ts#1':
    "The check is one invariant of IMP-583 (`A Logical Counter Never Reverses Under A Refused Storage Write`): the tokens `const next = Math.max(candidate, lastIssuedLogicalCounter + 1);`, `let lastIssuedLogicalCounter = 0;` in src/storage/localSyncChannels.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-584#src/domain/__tests__/sameEntityOrderTransitive.test.ts#1':
    "The check is one invariant of IMP-584 (`The Same-Entity Operation Order Is One Total Key`): the tokens `does not cycle when revisions and rev-less operations are mixed`, `makes two devices converge on the highest revision whatever order they receive it in` in src/domain/__tests__/sameEntityOrderTransitive.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-584#src/engine/primitives/genericSync.ts#1':
    "The check is one invariant of IMP-584 (`The Same-Entity Operation Order Is One Total Key`): the tokens `const revA = revisionKey(a.record_rev);`, `function revisionKey(rev: unknown): number {` in src/engine/primitives/genericSync.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-585#scripts/merge-integrity.json#1':
    'The restored paths are what make the loss concrete: the gate can stay honest in a shallow clone only because it asks about the exact files a landing has already eaten.',
  'IMP-585#scripts/lib/merge-integrity.ts#1':
    'A merge that keeps one parent tree while recording the other deletes files nobody removed; the audit has to read both parents and the merge base, or the loss looks like an intended deletion.',
  'IMP-585#scripts/lib/merge-integrity.ts#2':
    'A merge can drop work without deleting anything: it keeps the branch copy of a file the other side changed, so the file is present, no delete diff names it, and the loss only shows up as a file that never gains the other side\u2019s edits. The leg asks `git diff` which of the one-sided changes the merge does not carry, and `regeneratedPaths` keeps rebuilt renders out of it.',
  'IMP-585#src/app/devHmrClientStub.ts#1':
    'Dev CSS injection calls `updateStyle` and `removeStyle`; a no-op there serves the whole preview unstyled while production stays correct.',
  'IMP-585#src/hooks/workspaceStore/useStartupHydration.ts#1':
    'A link into a screen this build will not open reads as broken unless startup says which screen it asked for, and an unknown parameter stays quiet.',
  'IMP-585#vite.config.ts#1':
    'The stub is served as a string, so the only way the tested text and the served text stay one thing is the constant the build imports from the module.',
  'IMP-586#src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts#1':
    "The check is one invariant of IMP-586 (`Repair Workspace Survives A Photo Row With No Timestamp`): the tokens `normalises the Cover Photo instead of throwing on the missing timestamp`, `leaves no auto-repairable issue behind on a snapshot that mixes every repairable kind` in src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-586#src/domain/dataHealthCheck.ts#1':
    "The check is one invariant of IMP-586 (`Repair Workspace Survives A Photo Row With No Timestamp`): the tokens `(Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||`, `safeStr(a.createdAt).localeCompare(safeStr(b.createdAt))` in src/domain/dataHealthCheck.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-587#docs/agent/FULL_SWEEP_RUNBOOK.md#1':
    "The sweep contract and the launcher were written in one commit, and the blanket 'never auto-fix' left the launcher's own ledger and reports with no legal writer, which is how a sweep came to lint a machine it never drove. Naming the record as output, and the probe as a pre-check rather than the run, is what keeps the rule honest without forbidding the run it describes.",
  'IMP-587#prompts/preflight/uni/scripts/preflight-log.mjs#1':
    "The plan is the sweep's read half: `trackOf` keeps the five release-track steps out of it, the retired set keeps a single-use step from being re-offered, and the branch+version key is the same one `sweepStatus` uses, so a plan can never disagree with the completeness verdict the release gate reads. `read_only` is the promise that makes re-reading it harmless mid-run.",
  'IMP-587#prompts/preflight/uni/scripts/sweep-status.mjs#1':
    "`completedStepIds` is the one branch+version filter the release gate already trusts; exporting it and the phase-ordered `planSteps` means the plan a sweep reads cannot drift from the verdict `--require-sweep` gives, and the release track stays out of both by the same `trackOf` rule.",
  'IMP-587#src/domain/__tests__/preflightPlan.test.ts#1':
    "Each assertion is one promise a sweep relies on: phase order (A before B), the release track never offered, a plan that writes nothing, and ai-studio refused at the logger when it reaches for a Phase B step — the bracket in the launcher is advice, and this is the gate that makes it hold in the ledger.",
  'IMP-588#src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts#1':
    "The check is one invariant of IMP-588 (`Date Arithmetic Refuses A Non-Finite Day Offset`): the tokens `returns an empty string instead of NaN-NaN-NaN`, `never hands a caller a string that is neither a real date nor empty` in src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-588#src/domain/models.ts#1':
    "The check is one invariant of IMP-588 (`Date Arithmetic Refuses A Non-Finite Day Offset`): the token `if (!Number.isFinite(daysOffset)) return '';` in src/domain/models.ts keeps that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-589#src/domain/__tests__/csvSelfExportRoundTrip.test.ts#1':
    'The round trip is the promise: export writes the herd, import reads it back, and the assertion names each disposition field and the exact gram value so a future column rename fails here rather than in a keeper’s records.',
  'IMP-589#src/domain/__tests__/postGitMergeHook.test.ts#1':
    'The fixture is the hook’s test double: every binary a render step starts must be stubbed and every path it stages must exist, or the suite goes red on a correct hook — which is how `main` carried a failing test after the owner-check render landed and two staged paths were added, until the fixture stubbed `node` and wrote every render.',
  'IMP-589#src/domain/__tests__/resilienceAndUniversalImport.test.ts#1':
    "The check is one invariant of IMP-589 (`CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote`): the token `refuses a quote left open at EOF` in src/domain/__tests__/resilienceAndUniversalImport.test.ts keeps that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-589#src/domain/importers/csvColumnMapper.ts#1':
    'One mapping per header is the whole contract of this file: the exporter writes `Registration_No`, `Weight_Grams` and the disposition columns, and a near-miss alias or a missing target field silently drops the keeper’s record instead of failing the import.',
  'IMP-589#src/domain/importers/universalPedigreeImporter.ts#1':
    'The CSV pass is where a mapped column becomes a record, so the exact-grams column must win over the rounded display text and every disposition value must reach both the created animal and the existing animal the importer merges into — filling only absent fields, so a placeholder ancestor is never invented into a sold animal.',
  'IMP-589#src/domain/models.ts#1':
    'A weight editor that can store `Infinity` breaks every consumer downstream — the formatter shows `Infinity`, JSON writes `null`, the CSV writes `Infinity` — so the gram parser must answer “unweighed” for a non-finite value exactly as it does for a negative one.',
  'IMP-589#src/engine/codecs/archiveAndCsvUtils.ts#1':
    "The check is one invariant of IMP-589 (`CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote`): the tokens `Spreadsheet table ends inside a quoted field opened on row`, `-?\\d{1,3}(?:,\\d{3})+` in src/engine/codecs/archiveAndCsvUtils.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-589#src/engine/codecs/archiveAndCsvUtils.ts#2':
    'Money and yes/no cells are the two shapes a spreadsheet writes and `Number()` reads wrong; keeping both here, pure and term-free, is what stops a third local copy of a money parser from drifting from this one again.',
  'IMP-589#src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts#1':
    "The check is one invariant of IMP-589 (`CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote`): the tokens `reads 1.234 as one point two three four`, `throws instead of importing a truncated field` in src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-589#src/features/csv-importer/csvParser.ts#1':
    "The check is one invariant of IMP-589 (`CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote`): the tokens `if (/^[+-]?\\d{1,3}(\\.\\d{3})+,\\d+$/.test(s))`, `ends inside a quoted field opened on row` in src/features/csv-importer/csvParser.ts keep that promise, evaluated with the entry rather than as a second copy of the same rule.",
  'IMP-590#src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts#1':
    'The two 403 bodies that used to read as quota failures are the red case, and the write fallback plus the scope deny are pinned beside them so the fix cannot be declared done by widening or narrowing the wrong branch.',
  'IMP-590#src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts#1':
    'A foreign protocol version and an unrelated kind are the red cases, and the kinds this app does speak, its delta files, bare arrays, acks and a real envelope round-trip are pinned as the behaviour that must not move.',
  'IMP-590#src/domain/cloudAppFolderSync.ts#1':
    'Only text that actually means the storage is full may pause cloud sync and schedule pruning, so the hint is `storage space` or `out of space` rather than any word containing "space".',
  'IMP-590#src/domain/p2pSyncProtocol.ts#1':
    'The domain layer names the one wire kind it speaks, so the engine check can stay generic while this protocol stays strict.',
  'IMP-590#src/engine/primitives/genericSync.ts#1':
    'A peer payload is applied under these rules, so a kind the caller did not list is refused instead of being read as this version — and a corrupt pairing code reports a pairing-code error rather than a JSON syntax error.',
  'IMP-591#src/domain/__tests__/calendarImpossibleDueDate.test.ts#1':
    'Month 13 and February 30 are the red cases on all three emitters, and the real leap day, the non-leap 28th, the year boundaries and the mixed list are pinned beside them so the guard cannot be satisfied by widening the filter.',
  'IMP-591#src/domain/calendarExport.ts#1':
    'A due date is written into DTSTART/DTEND as-is, so only a real calendar day may reach that line: the shape check stays, and a UTC round-trip proves the month and day exist.',
  'IMP-592#src/__tests__/serviceWorker.test.ts#1':
    'The worker is the only code that sees a share before the app boots, so the accepted share, the refused share and the 303 that still lands on the import hub are pinned through the real registered listener.',
  'IMP-592#src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx#1':
    'A refused upload, a refused caption and a refused delete must each tell the owner which file or photo failed, so the guard sentences and the callbacks they gate are pinned together.',
  'IMP-592#src/components/__tests__/clientCrmWorkflows.render.test.tsx#1':
    'The CRM is where a deposit and a pick order become a promise to a buyer, so each writer is asserted through the payload it saves and the sentence the owner reads, not through the form internals.',
  'IMP-592#src/components/__tests__/feedLedgerWorkflows.render.test.tsx#1':
    'The feed ledger is a regulatory record, so the OCR draft, the purged batch and the exported CSV are asserted through the values and file names the inspector would see.',
  'IMP-592#src/components/__tests__/herdScreenResiduals.render.test.tsx#1':
    'A deep link has to land on the tab and sort the breeder was sent to, and a health log has to compute the withdrawal date the breeder will actually wait out.',
  'IMP-592#src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx#1':
    'The panel produces figures that go on a tax return, so the annual deduction, the odometer-derivation refusal and the exported report are asserted as the printed money values.',
  'IMP-592#src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx#1':
    'An idea typed into the backlog must survive a refused save in the composer, and a copy that the clipboard blocks must say so instead of silently succeeding.',
  'IMP-592#src/domain/__tests__/syncOutboxMergeResolution.test.ts#1':
    'Two devices editing the same field is the only case that may raise a conflict row, so identical writes, same-device retries and far-apart edits are pinned as conflict-free beside the winning revision.',
  'IMP-592#src/storage/__tests__/webSqliteAdapterResiduals.test.ts#1':
    'The SQLite store must open over a vault, keep its JSON mirror and refuse bytes that are not its own, so the engine label, the restored mirror and the refused import are asserted together.',
  'IMP-593#src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx#1':
    'The calendar is how a breeder knows which doe is due and which chore is open, so the markers, the day inspector and the month navigation are asserted as the dates and counts on screen.',
  'IMP-593#src/components/__tests__/carrierTraitComboboxFlows.render.test.tsx#1':
    'A carrier flag that is hard to type is a flag that goes unrecorded, so selection, free text and the keyboard path are asserted through the value the form receives.',
  'IMP-593#src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx#1':
    'The sandbox exists to answer “what colour would this litter be”, so the printed coat name and genotype shorthand are asserted for the genotype the breeder typed.',
  'IMP-593#src/components/__tests__/facilityPenBoardFlows.render.test.tsx#1':
    'Pens decide who is where and when a cage is over capacity, so occupancy, the over-capacity confirmation and each assignment hand-off are asserted as the board shows them.',
  'IMP-593#src/components/__tests__/pairingComparisonMatrixFlows.render.test.tsx#1':
    'A pairing is chosen on its coefficient and its known ancestry, so the COI column, the risk label and the bottleneck row are asserted as the figures the breeder compares.',
  'IMP-593#src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx#1':
    'The directory is the only place the shipped prompts and the live folder scan meet, so a detected file, a removed file and a failing endpoint are each asserted as the status the reader sees.',
  'IMP-593#src/native/__tests__/pedigreeBridgePlatformCalls.test.ts#1':
    'The native shell is the only path to printing, the backup vault and the hardware back button, so each bridge call, its refusal and its web fallback are asserted through the adapter the app actually constructs.',
  'IMP-593#src/storage/__tests__/webSqliteAdapterResiduals2.test.ts#1':
    'Opening a file written by a different schema version is the difference between an empty workspace and a lost herd, so each version arm is asserted through the records the adapter reads back.',
  'IMP-593#src/utils/__tests__/webFileActionsBranches.test.ts#1':
    'An export must land somewhere the owner can find it, so the share outcome, the download fallback and the clipboard refusal are pinned as the result the caller reads.',
  'IMP-594#src/components/__tests__/benchScreenFlows.render.test.tsx#1':
    'The bench is used one-handed with an animal in the other, so each commit, the auto-advance and the over-capacity refusal are asserted as the status and saved record the breeder sees.',
  'IMP-594#src/components/__tests__/breedingScreenResiduals.render.test.tsx#1':
    'A breeding record becomes a litter, so the quick-typed dam, the shared carrier warning and the milestone restore are asserted as the dates and warnings the breeder signs off on.',
  'IMP-594#src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx#1':
    'Home is the first screen of the day, so its card order, agenda horizon and every alert are asserted as the cards and sentences the breeder acts on.',
  'IMP-594#src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx#1':
    'The notebook is a judge’s contract and billing record, so the signed and paid states, the agreement preview and the annual figures are asserted as the heading and totals a judge reads.',
  'IMP-594#src/components/__tests__/pedigreeScreenResiduals.render.test.tsx#1':
    'A printed pedigree is what a buyer keeps, so the portrait photos, the deeper ancestor sheet and the PDF hand-off are asserted as the document the breeder prints.',
  'IMP-594#src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx#1':
    'The dashboard is the species hub, so the reordered block payload, a chore link landing on its chore and the show-document preview are asserted as the state the breeder returns to.',
  'IMP-594#src/components/__tests__/speciesMemoScreenFlows.render.test.tsx#1':
    'A memo that silently fails to save is lost work, so the autosave, the explicit save and the preview’s formatting are asserted as the saved text and the status the owner reads.',
  'IMP-595#src/components/CalendarImportModal.tsx#1':
    'The review is where a keeper decides what is true, so the all-entries toggle and the confirmed-only match counters are asserted as the behaviour that keeps an unconfirmed guess out of the record.',
  'IMP-595#src/components/settings-sync/CalendarSection.tsx#1':
    'The codes are the only thing the importer cannot infer, so the settings section must name them and save through the one helper that keeps them unique.',
  'IMP-595#src/domain/calendarImportMatching.ts#1':
    'Hand-typed and dictated titles are the normal case, so the entry point, the tolerant verb set and the suggestion path must survive a misspelt verb and a near-miss name without dropping the entry.',
  'IMP-595#src/domain/calendarImportSample.ts#1':
    'A sample that cannot be walked end to end teaches nothing, so the four cases are generated from the keeper’s own herd and every one of them must stay reachable.',
  'IMP-595#src/domain/calendarImportSettings.ts#1':
    'Two species sharing a code would make every imported entry ambiguous, so the pattern, the upper-casing, the one-owner rule and the names the rest of the app already stores are the contract this file keeps.',
  'IMP-596#src/components/DevelopmentScreen.tsx#1':
    'The screen imports its workspaces from development/ and no longer carries their markup, which is what makes it a composition shell instead of the console itself.',
  'IMP-596#src/components/development/CapabilityMatrix.tsx#1':
    'The permanent non-closeable tier matrix keeps its data attribute and its comparison table, so the reference cannot be dropped from the console while the shell still compiles.',
  'IMP-596#src/components/development/ConsoleWorkspaceTabs.tsx#1':
    'The switcher keeps rendering a segmented control with its accessible label, so the four workspaces stay one navigable set rather than a row of loose buttons.',
  'IMP-596#src/components/development/DevelopmentHeader.tsx#1':
    'The header keeps the engine badge, the schema version, the back-to-settings control, the three hub links and the Open All Sections toggle in one place, so collapsing and reopening the console stays a single control.',
  'IMP-596#src/components/development/HostTelemetryStrip.tsx#1':
    'The telemetry strip keeps the tier assessment, storage headroom, database footprint and the network/update/outbox counters visible together; it is the first thing an operator reads when the console opens.',
  'IMP-596#src/components/development/LogsSupportWorkspace.tsx#1':
    'The logs workspace keeps the support panel, the validated manual trigger and the seeding tool together: recording a breadcrumb and reproducing the problem are one workflow.',
  'IMP-596#src/components/development/MaintenanceWorkspace.tsx#1':
    'The maintenance workspace keeps mounting the existing DestructiveResetLab rather than copying its phrase gates, so the armed-reset rules still have one owner.',
  'IMP-596#src/components/development/RuntimeSyncWorkspace.tsx#1':
    'The runtime workspace keeps the connectivity governor and everything it feeds — clock skew, update policy, the feature matrix, the live handles and the sync outbox — in one panel, so a sync report is not spread across files.',
  'IMP-596#src/components/development/StorageWorkspace.tsx#1':
    'The storage workspace keeps the quota pre-flight probe, the persistence lock, the OPFS inspector and canary, the prior-use sentinel and the collection footprint together, because they are read as one story about how much room the workspace really has.',
  'IMP-596#src/components/development/developmentTypes.ts#1':
    'The screen props and the live-handle snapshot type live here, not in the screen, so the panels can name their slices with Pick<> without importing the screen back into a cycle.',
  'IMP-596#src/components/development/runtimeBrowserMatrix.ts#1':
    'The fourteen-signal matrix stays a pure function of the probes, so a new signal is one row in one place rather than a second list inside the panel.',
  'IMP-597#src/components/SettingsAndSyncScreen.tsx#1':
    'The screen must stay a composition shell: it imports a panel and calls the hook, and never re-declares the state those panels read.',
  'IMP-597#src/components/settings-sync/AppearanceSection.tsx#1':
    'Appearance owns the palette, so the preset handler it calls is asserted on the panel rather than on the screen that renders it.',
  'IMP-597#src/components/settings-sync/BackupInstallShortcutsSection.tsx#1':
    'The install prompt only makes sense where the APK offer is rendered, so the copy is asserted on the panel that owns it.',
  'IMP-597#src/components/settings-sync/CalendarSection.tsx#1':
    'The calendar panel is the only door to the import modal, so the open-state binding is what the panel must keep.',
  'IMP-597#src/components/settings-sync/IdentitySection.tsx#1':
    'Identity owns the farm, contact and logo fields, so its exported component and its anchored section id are what the shell mounts.',
  'IMP-597#src/components/settings-sync/SettingsOverviewPanel.tsx#1':
    'The overview panel is the only door to the sections it lists, so its exported name, its title and its Open All control are what the shell composes.',
  'IMP-597#src/components/settings-sync/SpeciesStandardsSection.tsx#1':
    'The standards panel owns unit, depth and currency, so its exported component and one of its labels are asserted where those controls live.',
  'IMP-597#src/components/settings-sync/StorageMemorySection.tsx#1':
    'Storage keeps the quota, persistence and optimisation controls, and the OPFS binding is what makes those rows true, so both are asserted there.',
  'IMP-597#src/components/settings-sync/settingsSyncTypes.tsx#1':
    'The props interface and the subunit helpers moved out of the screen, so a re-adding of the split must keep them exported from the shared module the panels import.',
  'IMP-597#src/components/settings-sync/useSettingsSyncBindings.tsx#1':
    'The bindings hook is where every handler and probe now lives, so its export, its return type and one normalisation it performs are asserted together.',
  'IMP-598#src/domain/__tests__/backupArchiveBranches.test.ts#1':
    'An archive that opens successfully and restores the wrong herd is worse than one that refuses, so the validation, encryption-metadata, photo-entry and corrupt-archive arms are pinned on the contents and the refusal message.',
  'IMP-598#src/domain/__tests__/universalPedigreeImporterFlows.test.ts#1':
    'The universal importer is where an unfamiliar file becomes a herd, so each arm is asserted through the animals, parent links and warnings the keeper reads after the import rather than through the parsing helpers.',
  'IMP-598#src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts#1':
    'Every caller of these codecs reads the produced CSV or the archive entries back, so the quoting, BOM, line-ending and path-normalisation arms are pinned on the text that comes out.',
  'IMP-598#src/engine/__tests__/platformBridgeBranches.test.ts#1':
    'The same build runs in a browser and inside the native shell, so the capability and value a caller receives are asserted on each host shape, bridge present and bridge absent.',
  'IMP-598#src/hooks/__tests__/useBreedingResiduals.test.ts#1':
    'The breeder acts on the rows and dates this hook returns, so the pairing, due-date recalculation, litter and deletion arms are asserted on that returned API instead of on the store internals.',
  'IMP-598#src/storage/__tests__/crashLoggerBranches.test.ts#1':
    'A crash log is read by support and shipped in a backup, so the capture, redaction, rotation and storage-unavailable arms are pinned on the entry a reader gets and on nothing sensitive being written.',
  'IMP-598#src/storage/__tests__/localSyncChannelsBranches.test.ts#1':
    'A channel that closes badly strands a peer mid-sync, so the open/close, fan-out, unsupported-transport and teardown arms are pinned on the messages a peer receives and the state left behind.',
  'IMP-598#src/storage/__tests__/vetDocsFolderBranches.test.ts#1':
    'A vet document is evidence the keeper may need later, so the listing, missing-folder, name-collision and delete arms are pinned on what is listed and what remains after a delete.',
  'IMP-599#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt#1':
    'The bounded loop is the only thing standing between an exported-activity `content://` stream and an `OutOfMemoryError` or ANR, which `catch (Exception)` cannot intercept; `stream.readBytes()` must never come back.',
  'IMP-599#android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt#1':
    'The debug gate has to live at the panel entry point, because the 5-corner tap, the bridge message and the exported diagnostics shortcut all reach it.',
  'IMP-599#src/components/SchedulerGantt.tsx#1':
    'A derivation nobody displays protects nothing: the code has to be on screen beside the pairing controls for the two humans to compare.',
  'IMP-599#src/domain/p2pSyncProtocol.ts#1':
    'The verification code must stay derived from the fingerprints the handshake used, which is what makes a substituted pairing code show different strings on the two devices.',
  'IMP-599#src/domain/shareTargetIntake.ts#1':
    'The origin decision has to run before the body is read and before anything is parked, or a drive-by POST still reaches the restore prompt; the bounded body keeps a chunked upload from buffering past the cap.',
  'IMP-599#src/features/backup-vault/portableVault.ts#1':
    'Every archive reader goes through the pre-inflate caps; a raw `unzipSync` inflates a zip bomb before the checksum that would reject it ever runs.',
  'IMP-599#src/sw.ts#1':
    'The intake can only tell the OS share sheet from a cross-site page if the worker hands it its own origin; without this the refusal degrades to accepting everything.',
  'IMP-600#scripts/pre-merge-check.ts#1':
    'The render pass exists so the gates judge a mergeable tree; it must not also excuse a landing commit that carries the pre-merge render, so the stale paths are named instead of silently rebuilt.',
  'IMP-600#src/domain/__tests__/postGitMergeHook.test.ts#1':
    'The hook and the check are two halves of one hole — the hook must render the knowledge base and the check must refuse a tree without it — so the shell script is driven in a throwaway repository rather than asserted by reading it.',
  'IMP-601#src/components/ClientCrmScreen.tsx#1':
    'The screen builds one bindings object over the same state, locks and handlers, so React memo identity and re-renders are unchanged.',

  'IMP-601#src/components/client-crm/ClientCrmHeader.tsx#1':
    'Every KPI card and reminder row still renders from the same summary it did inline, so the header keeps showing counts and urgency exactly as before.',
  'IMP-601#src/components/client-crm/ClientsTab.tsx#1':
    'Directory cards still show the same contact preferences, tags and per-client counts, so the buyer list reads the same.',
  'IMP-601#src/components/client-crm/CompleteSaleDialog.tsx#1':
    'The hand-off dialog still carries the same active-withdrawal disclosure, so a medication warning is never lost.',
  'IMP-601#src/components/client-crm/CrmWorkspace.tsx#1':
    'The tabs, the CSV export names and the three filter selects still write the same state, so the workspace behaves the same behind a panel boundary.',
  'IMP-601#src/components/client-crm/ReservationsTab.tsx#1':
    'The reservation cards still use `evaluateReservationFinancials` for deposit coverage and balance, so money on each card is unchanged.',
  'IMP-601#src/components/client-crm/WaitlistTab.tsx#1':
    'The stock-match panel still calls `findWaitlistMatches` with the same animals, breedings and reservations, so suggestions match in one click.',
  'IMP-601#src/components/client-crm/crmSelectors.ts#1':
    'The pure filters keep the same predicates and ordering, so search and status filters select exactly the same rows.',
  'IMP-601#src/components/client-crm/crmTypes.ts#1':
    'The props, drafts and bindings carry the same shapes, so the panels receive exactly what the screen held inline.',
  'IMP-602#src/domain/__tests__/planClaims.test.ts#1':
    'The 24-hex case is the live one and the 25-hex case must stay undefined, so the test measures both spellings rather than asserting the pattern reads well.',
  'IMP-602#src/domain/planClaims.ts#1':
    'The parser is the only trust boundary a claim file crosses, and it promised a one-line reason while throwing a TypeError on a non-string branch; a 32-only branch pattern also retired the label/branch rule for every 24-hex chat id in this repo, so both are pinned here.',
  'IMP-603#src/domain/__tests__/calendarImportSettings.test.ts#1':
    'The stored spelling is the v1-backup one, so the test writes `rabbit` and saves `Rabbit` — the mismatch a restored workspace actually has.',
  'IMP-603#src/domain/calendarImportSettings.ts#1':
    'The reader normalises the species name and the writer did not, which is how a clear silently kept the old code; the two halves have to match on the same expression.',
  'IMP-604#src/domain/__tests__/planClaims.test.ts#1':
    'The fixture now carries the branch every real claim has, so the tests exercise the shape the CLI writes instead of one no chat ever produces.',
  'IMP-604#src/domain/planClaims.ts#1':
    'The check lives on the label shape rather than on the optional kind, because `kind` is written by whoever writes the file — a rule that only applies when the claim volunteers is not a rule.',
  'IMP-606#src/components/feed-ledger/FeedLedgerHeader.tsx#1':
    'The split leaves FeedLedgerHeader doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/FeedLedgerInventoryTab.tsx#1':
    'The split leaves FeedLedgerInventoryTab doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/FeedLedgerAllocationsTab.tsx#1':
    'The split leaves FeedLedgerAllocationsTab doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx#1':
    'The split leaves FeedLedgerBiosecurityTab doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/FeedLedgerBatchModal.tsx#1':
    'The split leaves FeedLedgerBatchModal doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx#1':
    'The split leaves FeedLedgerTagPhotoLightbox doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/feedLedgerTypes.ts#1':
    'The split leaves feedLedgerTypes doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/feed-ledger/useFeedLedgerBindings.tsx#1':
    'The split leaves useFeedLedgerBindings doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-606#src/components/FeedLedgerScreen.tsx#1':
    'The split leaves FeedLedgerScreen doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/usePedigreeScreenBindings.tsx#1':
    'The split leaves usePedigreeScreenBindings doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/usePedigreeScreenBindings.tsx#2':
    'The split leaves usePedigreeScreenBindings doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeControlsPanel.tsx#1':
    'The split leaves PedigreeControlsPanel doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeCanvas.tsx#1':
    'The split leaves PedigreeCanvas doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeBreadcrumb.tsx#1':
    'The split leaves PedigreeBreadcrumb doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeOffspringStrip.tsx#1':
    'The split leaves PedigreeOffspringStrip doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeFounderAnalytics.tsx#1':
    'The split leaves PedigreeFounderAnalytics doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeLinkParentDialog.tsx#1':
    'The split leaves PedigreeLinkParentDialog doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/BlankTemplatePrintPreview.tsx#1':
    'The split leaves BlankTemplatePrintPreview doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/pedigree/PedigreeEmptyState.tsx#1':
    'The split leaves PedigreeEmptyState doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-607#src/components/PedigreeScreen.tsx#1':
    'The split leaves PedigreeScreen doing the job it did inline, so the keeper sees the same screen before and after the decomposition.',
  'IMP-014#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-020#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-027#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-029#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-037#src/components/breeding/BreedingLabsPanels.tsx#1':
    'The split leaves BreedingLabsPanels doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-038#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-038#src/components/breeding/GeneticsBreakdownSection.tsx#1':
    'The split leaves GeneticsBreakdownSection doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-042#src/components/breeding/BreedingLabsPanels.tsx#1':
    'The split leaves BreedingLabsPanels doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-043#src/components/breeding/BreedingLabsPanels.tsx#1':
    'The split leaves BreedingLabsPanels doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-043#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-051#src/components/breeding/BreedingLabsPanels.tsx#1':
    'The split leaves BreedingLabsPanels doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/PairingLoggerSection.tsx#1':
    'The split leaves PairingLoggerSection doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/GeneticsBreakdownSection.tsx#1':
    'The split leaves GeneticsBreakdownSection doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/BreedingLabsPanels.tsx#1':
    'The split leaves BreedingLabsPanels doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/BreedingLedgerSection.tsx#1':
    'The split leaves BreedingLedgerSection doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/LitterOutcomeModal.tsx#1':
    'The split leaves LitterOutcomeModal doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/breeding/useBreedingBindings.tsx#1':
    'The split leaves useBreedingBindings doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-608#src/components/BreedingScreen.tsx#1':
    'The split leaves BreedingScreen doing the job it did inline, so the keeper sees the same behaviour before and after the decomposition.',
  'IMP-605#src/domain/__tests__/universalPedigreeImporterLifecycleColumns.test.ts#1':
    'The keeper’s own export carries the sold, culled and deceased record and the exact grams; reading the rounded label back instead would move the weight on every round trip.',

  'IMP-609#src/components/external-importer/ExternalImporterHeader.tsx#1':
    'The header is the one place the panel names the importer and its badge, so a swap of importer would be visible here first.',
  'IMP-609#src/components/external-importer/PlatformSpeciesSelector.tsx#1':
    'The combobox keeps the aria wiring and the option refs together, which is what makes keyboard traversal testable in one file.',
  'IMP-609#src/components/external-importer/ArchiveStagingSection.tsx#1':
    'The tray owns the file inputs and the template download, so it has to render before any archive exists and cannot be hidden behind the preview guard.',
  'IMP-609#src/components/external-importer/ImportPreviewSection.tsx#1':
    'The preview owns the summary and mounts the three review sections in order, so the parse still comes before mapping, review and commit.',
  'IMP-609#src/components/external-importer/ImportMappingSection.tsx#1':
    'The mapping section holds the live column mapper and its device caution, which is where the owner decides whether this import fits the host.',
  'IMP-609#src/components/external-importer/ImportReviewSection.tsx#1':
    'The review section carries the lifecycle list and the progress bar, so a staged archive is still readable before anything is written.',
  'IMP-609#src/components/external-importer/ImportCommitSection.tsx#1':
    'The commit bar is the only caller of the merge handler and the diagnostics inspector, so the write path is one file.',
  'IMP-609#src/components/external-importer/useExternalImporterBindings.tsx#1':
    'Every parser call, staged-archive state and merge handler lives in the bindings hook, so the panels stay presentational and the import sequence is one place.',
  'IMP-609#src/components/external-importer/externalImporterTypes.ts#1':
    'The props contract belongs beside the module set: the shell, the hook and the OCR hand-off all read the same interface.',
  'IMP-609#src/components/ExternalImporterPanel.tsx#1':
    'The shell re-exports nothing but mounts the sections, so a regression here is a mis-wired slice rather than moved markup.',
  'IMP-144#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'The hook now owns the panel body, so the unmount guard lives here and the assertion moved with the code.',
  'IMP-154#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'The diagnostics port is read inside the hook now, so the lazy import assertion belongs with the moved body.',
  'IMP-011#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'The registry module is imported lazily inside the hook, so the recovery log still renders the real registry without putting it in the boot payload.',
  'IMP-023#src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx#1':
    'The pruner card is where the footprint probe and the orphan sweep are called, so the pairing stays asserted with the code that runs it.',
  'IMP-061#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'The hook owns the panel body, so the quota pre-flight and the storage probes it asserts stayed with it.',
  'IMP-062#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'The hook owns the panel body, so the guard it asserts is still evaluated before every destructive action.',
  'IMP-347#src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx#1':
    'The recovery log renders the registry with lazy prose, so the lazy-load and markdown calls stay asserted where they run.',
  'IMP-011#src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx#1':
    'The recovery log is where the markdown and recovery-JSON builders run, so those calls stay asserted beside the button that triggers them.',
  'IMP-610#src/components/diagnostics/useDiagnosticsBindings.ts#1':
    'Every handler, probe, lock and reset-phrase gate stayed in this one hook, so the cards cannot acquire state or bypass a confirmation gate.',
  'IMP-610#src/components/diagnostics/DiagnosticsSupportExportCard.tsx#1':
    'The export card owns the bundle options and the send path; its Pick slice proves it still reads the bindings rather than a copy.',
  'IMP-610#src/components/diagnostics/DiagnosticsLogViewer.tsx#1':
    'The viewer keeps its three filters and expansion state on the bindings, so a moved row cannot lose its filter wiring.',
  'IMP-610#src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx#1':
    'The pruner is the only card that calls the footprint probe, so the probe stays reachable from the card that shows its result.',
  'IMP-610#src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx#1':
    'The health card still calls the scan and repair props directly; that is the behaviour the panel exists for.',
  'IMP-610#src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx#1':
    'The destructive cache purge keeps its typed confirmation phrase in the card, so the gate cannot be dropped by a later refactor.',
  'IMP-610#src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx#1':
    'The lazy registry import belongs to the recovery log that renders it, so the lazy-load boundary stays asserted where it now lives.',
  'IMP-610#src/components/DiagnosticsAndSupportPanel.tsx#1':
    'The shell is the only place that decides which group renders, so its invariant holds the composition rather than any moved markup.',
  'IMP-035#src/components/print-preview/BatchPrintPanel.tsx#1':
    'The batch bar must keep rendering the live layout switcher and its print option toggles.',
  'IMP-039#src/components/print-preview/PreviewToolbar.tsx#1':
    'The toolbar must keep the direct Download .PDF action next to the other export buttons.',
  'IMP-039#src/components/print-preview/PedigreeStylePanel.tsx#1':
    'The pedigree bar must keep the orientation toggle, the lbs.oz dot toggle and the breeder logo controls.',
  'IMP-040#src/components/print-preview/PedigreeStylePanel.tsx#1':
    'The pedigree bar must allow switching between Formal Certificate and Shareable Card and picking colour, border and layout presets.',
  'IMP-387#src/components/print-preview/PreviewStage.tsx#1':
    'Removing the sandbox puts every generated document back on the app origin with IndexedDB in reach of one escaping miss.',
  'IMP-611#src/components/PrintPreviewModal.tsx#1':
    'The shell must keep the controller object and the two exported file-action helpers: the helpers are the tested API and the controller is the only way a panel reads modal state.',
  'IMP-611#src/components/print-preview/printPreviewTypes.tsx#1':
    'Moving the props interface here is what lets panels take a Pick slice without importing the modal back; the three exports are the contract.',
  'IMP-611#src/components/print-preview/PreviewToolbar.tsx#1':
    'The toolbar is where an export starts, so the zoom and download controls must stay reachable from the title row.',
  'IMP-611#src/components/print-preview/PedigreeStylePanel.tsx#1':
    'The pedigree bar owns the format switch and the presets; losing it would silently drop the shareable-card export.',
  'IMP-611#src/components/print-preview/BinderOptionsPanel.tsx#1':
    'The binder bar holds the cover/signature and photo switches that decide what a printed binder contains.',
  'IMP-611#src/components/print-preview/BatchPrintPanel.tsx#1':
    'The batch bar resolves the layout spec itself, so the layout picker and the sheet options cannot drift apart.',
  'IMP-611#src/components/print-preview/PreviewNotices.tsx#1':
    'The notice rows, the file-action error and the blocked-print banner are the only feedback a failed export gives.',
  'IMP-611#src/components/print-preview/PreviewStage.tsx#1':
    'The stage is the sandboxed frame itself; without the srcDoc binding and the scroll containment the preview shows nothing usable.',
  'IMP-613#scripts/lib/merge-integrity.ts#1':
    'The two arms are the gate’s whole verdict on a lost landing — a kept pre-fix copy and an entry that no longer excuses anything — so the test runs both rather than trusting the file to keep them.',
  'IMP-613#src/domain/__tests__/mergeIntegrityAudit.test.ts#1':
    'The test’s first case is the shape that actually bit main: the other side never touched the file, the branch fixed it, and the merge kept the other copy with no conflict to resolve.',
  'IMP-614#scripts/lib/merge-integrity.ts#1':
    'The token pair is the whole fix: one proves the ref is resolved before the range is used, the other that the failure is spoken as a SKIP naming what could not be audited.',
  'IMP-614#src/domain/__tests__/mergeIntegrityAudit.test.ts#1':
    'The test name is the defect in one line — a ref that cannot be read must be named, not reported as a clean pass over zero merges.',
  'IMP-615#scripts/lib/merge-integrity.ts#1':
    'The pair pins both halves of the fix: the message names the unresolvable cutoff, and it states that the merge audit never ran — the difference between a skip and a pass.',
  'IMP-615#src/domain/__tests__/mergeIntegrityAudit.test.ts#1':
    'The test name is the contract it holds: a full clone with a cutoff that does not resolve must fail, not skip to a pass.',
  'IMP-616#scripts/lib/merge-integrity.ts#1':
    'The pair pins the diagnosis and its consequence: the message names the ancestry failure, and it states that no exemption is stale — which is the half whose absence produced the advice to delete live entries.',
  'IMP-616#src/domain/__tests__/mergeIntegrityAudit.test.ts#1':
    'The test name is the harm in one line: a ref older than the cutoff must not turn recorded exemptions into stale ones.',
  'IMP-617#scripts/lib/merge-integrity.ts#1':
    'The tokens pin the mechanism, not just the flag: every parsed listing asks for `-z` beside `--no-renames` and splits on the NUL, which is what keeps a path byte-exact end to end.',
  'IMP-617#src/domain/__tests__/mergeIntegrityAudit.test.ts#1':
    'The test name is the defect in one line: an accented filename must still show the fix its merge threw away.',
  'IMP-612#src/domain/calendarImportSettings.ts#1':
    'The refusal has to sit in the writer, because the component already warns and saves anyway — the domain call is the only place that sees both the edit and the existing map.',
  'IMP-612#src/domain/__tests__/calendarImportSettings.test.ts#1':
    'The test writes a v1-shaped map and saves a code held by the other species, which is the exact pair a keeper hits when a restored backup and the species page disagree on spelling.',
  'IMP-619#vitest.config.ts#1':
    'Partitioning into `node-shared`, `jsdom-shared`, `node-isolated`, and `jsdom-isolated` removes environment teardown churn without loosening isolation for stateful suites, while `maxWorkers` lets 4-core CI use all four cores.',
  'IMP-619#src/domain/__tests__/testFixtures.ts#1':
    'Reusing `makeCompactSampleSnapshot()` avoids constructing 1,988 records per test in suites that do not test dataset scale, preserving coverage while cutting jsdom/storage setup overhead.',
  'IMP-620#.nvmrc#1':
    'The major alone, never a patch: `actions/setup-node` resolves the newest 24.x on every run, so a runner patch release needs no commit and `verify:sweep-hygiene` compares this file with `engines.node`.',
  'IMP-620#package.json#1':
    '`engines.node` is the range `verify:sweep-hygiene` compares with `.nvmrc`, and the `@types/node` major is pinned to the same 24 so the typings cannot advertise APIs the declared runtime does not ship.',
  'IMP-623#src/domain/bootEntryLocks.ts#1':
    'The hashes have to stay in one file that outlives the improvement registry, so the lock keeps working after Part 2 deletes it; the three keys are the only boot/entry files.',
  'IMP-623#scripts/relock-boot.ts#1':
    'The relock tool must write the file that now owns the hashes: pointing it at the registry after the move would fail its own entry lookup and leave a boot edit unpinned.',
  'IMP-623#scripts/merge-train.ts#1':
    'The merge train runs on every queued branch, including ones cut before the registry retires, so the guard keeps a missing optional script from quarantining a branch that is otherwise green.',
  'IMP-623#docs/decisions/decisions.json#1':
    'The ledger is the file the gate reads and the version key is its schema marker, so a missing or reshaped ledger has to fail verify:decisions rather than pass as an empty list.',
  'IMP-623#package.json#1':
    'A gate that is not in the verify:gates chain is never run by a landing, which is exactly how a decision ledger would decay back into unread documentation.',
};
